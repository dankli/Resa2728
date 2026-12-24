/**
 * Google Apps Script: publish selected Drive files to dankli/Resa2728.
 * Script properties (not client-side HTML!):
 * GITHUB_TOKEN, DRIVE_FOLDER_ID. Optional GITHUB_BRANCH (default main).
 * Run syncAwardRoutes on an hourly time-driven trigger; syncMapAssets manually.
 */
function syncAwardRoutes() {
  withSyncLock_(function () {
    var folder = getFolder_();
    var snapshot = JSON.parse(readUnique_(folder, 'award-routes.json').getBlob().getDataAsString('UTF-8'));
    if (snapshot.schemaVersion !== '1.0' || snapshot.snapshotStatus !== 'COMPLETE' || snapshot.isDemo !== false ||
        !snapshot.airports || !Array.isArray(snapshot.routes) || !Number.isFinite(Date.parse(snapshot.generatedAtUtc))) {
      throw new Error('Endast kompletta, icke-demo exporter med schema 1.0 publiceras.');
    }
    var safe = publicSnapshot_(snapshot);
    var bytes = Utilities.newBlob(JSON.stringify(safe, null, 2) + '\n', 'application/json').getBytes();
    publishFile_('award-routes.json', bytes, 'chore: refresh public award routes', safe.generatedAtUtc);
  });
}
function syncMapAssets() {
  withSyncLock_(function () {
    var folder = getFolder_();
    ['world-map.webp', 'decor.webp'].forEach(function (name) {
      publishFile_('assets/' + name, readUnique_(folder, name).getBlob().getBytes(), 'chore: update map asset');
    });
    ['award-routes.schema.json', 'map-projection.json'].forEach(function (name) {
      publishFile_(name, readUnique_(folder, name).getBlob().getBytes(), 'chore: update map metadata');
    });
  });
}
function withSyncLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Synkronisering pågår redan.');
  try { fn(); } finally { lock.releaseLock(); }
}
function getFolder_() {
  var id = PropertiesService.getScriptProperties().getProperty('DRIVE_FOLDER_ID');
  if (!id) throw new Error('DRIVE_FOLDER_ID saknas.');
  return DriveApp.getFolderById(id);
}
function readUnique_(folder, name) {
  var files = folder.getFilesByName(name);
  if (!files.hasNext()) throw new Error('Saknad Drive-fil: ' + name);
  var file = files.next();
  if (files.hasNext()) throw new Error('Flera Drive-filer heter ' + name + '.');
  return file;
}
// Explicit allowlists: never publish point balances, contact details, or new unreviewed fields.
// assumptions/source/tags are free-text fields intended for publication: keep private notes out of them.
function pick_(obj, fields) {
  if (!obj || typeof obj !== 'object') throw new Error('Ogiltigt dataobjekt.');
  var out = {}; fields.forEach(function (k) { if (Object.prototype.hasOwnProperty.call(obj, k)) out[k] = obj[k]; }); return out;
}
function publicSnapshot_(s) {
  var out = pick_(s, ['schemaVersion','generatedAtUtc','runId','isDemo','snapshotStatus']);
  if (s.target) out.target = pick_(s.target, ['outboundFrom','outboundTo','returnFrom','returnTo','passengers']);
  out.airports = {};
  Object.keys(s.airports).forEach(function (key) {
    var c = key.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(c)) throw new Error('Ogiltig flygplatskod.');
    var a = pick_(s.airports[key], ['name','country','lat','lon']);
    if (typeof a.name !== 'string') throw new Error('Flygplatsnamn saknas.');
    out.airports[c] = a;
  });
  var routes = new Map();
  s.routes.forEach(function (r) {
    if (!r || typeof r.id !== 'string' || !r.id.trim() || !Array.isArray(r.legs) || !r.legs.length || !r.price ||
        !Number.isFinite(Date.parse(r.observedAtUtc))) throw new Error('Ogiltig rutt.');
    var route = pick_(r, ['id','candidateType','inventoryState','observedAtUtc','source','tags','returnStatus']);
    route.id = route.id.trim();
    route.legs = r.legs.map(function (l) {
      if (['OUTBOUND','RETURN'].indexOf(l.direction) === -1 || !Array.isArray(l.segments) || !l.segments.length || !Array.isArray(l.groups)) throw new Error('Ogiltigt flygben.');
      var leg = pick_(l,['direction']);
      leg.segments = l.segments.map(function (seg) {
        var o = pick_(seg,['origin','destination','flightNumber','operatingCarrier','departureUtc','arrivalUtc','departureLocal','arrivalLocal','ticketType']);
        ['origin','destination'].forEach(function (k) {o[k]=String(o[k]).trim().toUpperCase();if (!/^[A-Z]{3}$/.test(o[k])) throw new Error('Ogiltig IATA-kod.');});
        return o;
      });
      leg.groups = l.groups.map(function (g) {return pick_(g,['passengers','cabinBySegment','observedAvailableSeats','voucherApplied']);});
      return leg;
    });
    route.price = pick_(r.price,['familyOneWayPoints','estimatedFamilyRoundTripPoints','verifiedFamilyRoundTripPoints','voucherCount','assumptions']);
    route.price.cashFees = (r.price.cashFees || []).map(function (f){return pick_(f,['amount','currency','kind','estimated']);});
    var old = routes.get(route.id);
    if (!old || Date.parse(route.observedAtUtc) >= Date.parse(old.observedAtUtc)) routes.set(route.id,route);
  });
  out.routes = Array.from(routes.values());
  return out;
}
function publishFile_(path, bytes, message, snapshotTime) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('GITHUB_TOKEN');
  var branch = props.getProperty('GITHUB_BRANCH') || 'main';
  if (!token) throw new Error('GITHUB_TOKEN saknas.');
  var url = 'https://api.github.com/repos/dankli/Resa2728/contents/' + path.split('/').map(encodeURIComponent).join('/');
  var headers = {'Authorization':'Bearer ' + token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
  var get = UrlFetchApp.fetch(url+'?ref='+encodeURIComponent(branch),{headers:headers,muteHttpExceptions:true});
  var status = get.getResponseCode(), payload = {message:message,content:Utilities.base64Encode(bytes),branch:branch};
  if (status === 200) {
    var current = JSON.parse(get.getContentText());
    var currentBytes = Utilities.base64Decode(current.content.replace(/\s/g,''));
    var digest = function (v) {return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,v));};
    if (digest(currentBytes) === digest(bytes)) return; // No redundant commits.
    if (snapshotTime) {
      var previous = JSON.parse(Utilities.newBlob(currentBytes).getDataAsString('UTF-8'));
      if (Date.parse(previous.generatedAtUtc) > Date.parse(snapshotTime)) throw new Error('En nyare ögonblicksbild finns redan i GitHub.');
    }
    payload.sha = current.sha; // GitHub rejects a concurrent divergent update.
  } else if (status !== 404) throw new Error('GitHub läsning HTTP ' + status);
  var put = UrlFetchApp.fetch(url,{method:'put',headers:headers,contentType:'application/json',payload:JSON.stringify(payload),muteHttpExceptions:true});
  var code = put.getResponseCode();
  if (code !== 200 && code !== 201) throw new Error('GitHub skrivning HTTP ' + code + '. Kontrollera behörighet/konflikt och kör om.');
}
