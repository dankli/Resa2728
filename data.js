export const code = value => typeof value==='string'?value.trim().toUpperCase():'';
const validCode = v => /^[A-Z]{3}$/.test(code(v));
const finiteRange=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
export const hasCoordinates = a => a&&finiteRange(a.lat,-90,90)&&finiteRange(a.lon,-180,180);
export const segments = route => route.legs.flatMap(leg=>leg.segments);
export const destinationCode = route => {
  const leg=route.legs.find(l=>l.direction==='OUTBOUND') || route.legs[0];
  return leg.direction==='RETURN'?leg.segments[0].origin:leg.segments.at(-1).destination;
};
export const slugFor=(airport,iata)=> (airport?.name||iata).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+iata.toLowerCase();
export const timestamp = value => Number.isFinite(Date.parse(value))?Date.parse(value):0;
export function normalizeSnapshot(raw){
  if(!raw || raw.schemaVersion!=='1.0'||!raw.airports||Array.isArray(raw.airports)||typeof raw.airports!=='object'||!Array.isArray(raw.routes)||!['COMPLETE','PARTIAL','FAILED'].includes(raw.snapshotStatus)||typeof raw.generatedAtUtc!=='string'||!timestamp(raw.generatedAtUtc))throw Error('Filen måste vara en giltig award-routes.json (schema 1.0).');
  const airports=new Map(), routes=new Map();
  for(const [iata,a] of Object.entries(raw.airports)){
    if(!validCode(iata)||!a||typeof a.name!=='string')throw Error('Ogiltig flygplats i JSON-filen.');
    const k=code(iata);const normalized={...a,code:k};
    if(!airports.has(k)||hasCoordinates(normalized))airports.set(k,normalized);
  }
  for(const r of raw.routes){
    if(!r||typeof r.id!=='string'||!r.id.trim()||!Array.isArray(r.legs)||!r.legs.length||!r.price||typeof r.price!=='object')throw Error('En rutt saknar id, ben eller prisobjekt.');
    const legs=r.legs.map(l=>{
      if(!l||!['OUTBOUND','RETURN'].includes(l.direction)||!Array.isArray(l.segments)||!l.segments.length||!Array.isArray(l.groups))throw Error('Ogiltigt flygben: '+r.id);
      return {...l,segments:l.segments.map(s=>{
        if(!s||!validCode(s.origin)||!validCode(s.destination))throw Error('Ogiltig IATA-kod: '+r.id);
        return {...s,origin:code(s.origin),destination:code(s.destination)};
      })};
    });
    const normalized={...r,id:r.id.trim(),legs};
    const old=routes.get(normalized.id);
    if(!old||timestamp(normalized.observedAtUtc)>=timestamp(old.observedAtUtc))routes.set(normalized.id,normalized);
  }
  return {meta:raw,airports,routes};
}
export function activeNodes(routes,airports){
  const nodes=new Map();
  for(const route of routes)for(const s of segments(route))for(const c of [s.origin,s.destination]){
    const k=code(c);const a=airports.get(k);if(hasCoordinates(a))nodes.set(k,a);
  }
  return nodes;
}

// Group an already filtered/sorted list without dropping any observations.
// Control-only destinations are rendered separately from potential holiday stops.
export const isReverseControl = route => Array.isArray(route.tags)&&route.tags.includes('REVERSE_CONTROL');
export function groupDestinations(routes){
  const groups=new Map();
  for(const route of routes){
    const c=destinationCode(route);
    if(!groups.has(c))groups.set(c,{code:c,routes:[],controlOnly:true});
    const group=groups.get(c);
    group.routes.push(route);
    if(!isReverseControl(route))group.controlOnly=false;
  }
  return [...groups.values()];
}

// An origin is a planning fact, not proof of a through award or available return.
export const NORDIC_COUNTRIES=new Set(['SE','DK','NO','FI','IS']);
export const NORDIC_HUBS=['GOT','ARN','CPH','OSL','HEL','KEF'];
const regionNames=new Intl.DisplayNames(['sv'],{type:'region'});
export function countryName(region){
  const value=String(region??'').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(value)?regionNames.of(value):'Land ej angivet';
}
export function nordicStart(route,airports){
  if(isReverseControl(route))return {status:'reverse',origin:null};
  const leg=route.legs.find(l=>l.direction==='OUTBOUND');
  const origin=leg?.segments[0]?.origin;
  if(!origin)return {status:'unknown',origin:null};
  const country=airports.get(origin)?.country;
  if(NORDIC_COUNTRIES.has(String(country??'').toUpperCase())||NORDIC_HUBS.includes(origin))return {status:'nordic',origin};
  return {status:country?'missing':'unknown',origin};
}
