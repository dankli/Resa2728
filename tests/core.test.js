import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {greatCirclePaths,project} from '../geo.js';
import {normalizeSnapshot,activeNodes,slugFor} from '../data.js';
// Frozen public reference for regression tests: live exports change on each sync.
const fixture=JSON.parse(readFileSync(new URL('./fixtures/award-routes-reference.json',import.meta.url),'utf8'));
test('Plate Carrée corners and center',()=>{assert.deepEqual(project(-180,90),[0,0]);assert.deepEqual(project(180,-90),[3600,1800]);assert.deepEqual(project(0,0),[1800,900]);});
function checkPath(paths){for(const p of paths){const pts=[...p.matchAll(/[ML]([\d.-]+),([\d.-]+)/g)].map(m=>[Number(m[1]),Number(m[2])]);assert(pts.every(([x,y])=>x>=0&&x<=3600&&y>=0&&y<=1800));for(let i=1;i<pts.length;i++)assert(Math.abs(pts[i][0]-pts[i-1][0])<=1800);}}
test('antimeridian crossings in both directions with exact matching edge latitude',()=>{for(const [a,b] of [[{lat:20,lon:170},{lat:40,lon:-170}],[{lat:40,lon:-170},{lat:20,lon:170}]]){const p=greatCirclePaths(a,b);assert.equal(p.length,2);checkPath(p);const edgeA=p[0].split(' ').at(-1).slice(1).split(',').map(Number);const edgeB=p[1].split(' ')[0].slice(1).split(',').map(Number);assert.equal(Math.abs(edgeA[0]-edgeB[0]),3600);assert.equal(edgeA[1],edgeB[1]);}});
test('same point, antipodes and polar route are finite',()=>{assert.deepEqual(greatCirclePaths({lat:0,lon:0},{lat:0,lon:0}),[]);for(const [a,b] of [[{lat:0,lon:0},{lat:0,lon:180}],[{lat:80,lon:-170},{lat:85,lon:30}],[{lat:0,lon:180},{lat:0,lon:-170}]])checkPath(greatCirclePaths(a,b));});
test('real export normalizes, reimport is idempotent, newest duplicate wins and IATA is case-insensitive',()=>{const first=normalizeSnapshot(fixture);assert.equal(first.routes.size,41);const raw=structuredClone(fixture);const r=structuredClone(raw.routes[0]);r.observedAtUtc='2027-01-01T00:00:00Z';r.legs[0].segments[0].origin=r.legs[0].segments[0].origin.toLowerCase();raw.routes.push(...structuredClone(raw.routes),r);const n=normalizeSnapshot(raw);assert.equal(n.routes.size,first.routes.size);assert.equal(n.routes.get(r.id).observedAtUtc,r.observedAtUtc);assert.deepEqual([...activeNodes(n.routes.values(),n.airports).keys()].sort(),[...activeNodes(first.routes.values(),first.airports).keys()].sort());assert.equal(slugFor({name:'Göteborg'},'GOT'),'goteborg-got');});
test('public export excludes personal balance and invalid import rejected',()=>{assert(!('pointsBalance' in fixture.target));assert.throws(()=>normalizeSnapshot({...fixture,schemaVersion:'2.0'}));assert.throws(()=>normalizeSnapshot({...fixture,routes:[{}]}));});
test('airport labels avoid overlapping bounds even in a dense mobile viewport',async()=>{
  const {layoutAirportLabels}=await import('../geo.js');
  const points=[{code:'AAA',x:1800,y:900},{code:'BBB',x:1810,y:909},{code:'CCC',x:1790,y:910},{code:'DDD',x:1815,y:890}];
  for(const width of [340,1200]){
    const labels=[...layoutAirportLabels(points,width).values()].filter(p=>!p.hidden);
    assert.equal(labels.length,points.length);
    for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){const a=labels[i],b=labels[j];assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);}
  }
});
test('destination overview groups candidates without losing any rows, and separates reverse controls',async()=>{
  const {groupDestinations,destinationCode}=await import('../data.js');
  const rows=[...normalizeSnapshot(fixture).routes.values()];
  const grouped=groupDestinations(rows);
  assert.equal(grouped.length,new Set(rows.map(destinationCode)).size);
  assert.equal(grouped.reduce((n,g)=>n+g.routes.length,0),rows.length);
  assert.deepEqual(grouped.flatMap(g=>g.routes.map(r=>r.id)).sort(),rows.map(r=>r.id).sort());
  const mombasa=grouped.find(g=>g.code==='MBA');
  assert.equal(mombasa.routes.length,rows.filter(r=>destinationCode(r)==='MBA').length);
  assert.equal(mombasa.controlOnly,false);
  assert.deepEqual(grouped.filter(g=>g.controlOnly).map(g=>g.code).sort(),['AMS','CDG']);
  assert.equal(groupDestinations([]).length,0);
  const mixed=groupDestinations([{...mombasa.routes[0],tags:['REVERSE_CONTROL']},mombasa.routes[0]]);
  assert.equal(mixed.length,1);
  assert.equal(mixed[0].controlOnly,false);
});
test('every existing holiday destination has a complete country-matched guide',async()=>{
  const {GUIDES,guideFor,hotelBudgetSek}=await import('../guides.js');
  const {groupDestinations,countryName}=await import('../data.js');
  const snapshot=normalizeSnapshot(fixture);
  const groups=groupDestinations([...snapshot.routes.values()]).filter(g=>!g.controlOnly);
  assert.equal(groups.length,8);
  for(const {code} of groups){
    const g=guideFor(code.toLowerCase());
    assert.ok(g,code);
    assert.equal(g.country,snapshot.airports.get(code).country);
    assert.notEqual(countryName(g.country),'Land ej angivet');
    for(const k of ['name','intro','fit','temperature','duration','climate','priceLevel','cost','food','stay','nordic'])assert.ok(g[k]?.length,k+' '+code);
    assert.ok(g.activities.length>=3);
    assert.ok(g.sources.length>=3&&g.sources.every(s=>s[1].startsWith('https://')));
    assert.ok(g.hotel.averageUsd>0&&g.hotel.peakUsd>=g.hotel.averageUsd);
    assert.ok(hotelBudgetSek(g).average>0);
  }
  assert.equal(Object.keys(GUIDES).length,8);
  assert.equal(guideFor('xxx'),null);
  assert.deepEqual(hotelBudgetSek(guideFor('MBA')),{average:1020,peak:1900});
});
test('Nordic origin is distinguished from incomplete, reverse and unknown observations',async()=>{
  const {nordicStart}=await import('../data.js');const s=normalizeSnapshot(fixture);
  const rows=[...s.routes.values()];
  assert.equal(rows.filter(r=>nordicStart(r,s.airports).status==='nordic').length,0);
  const original=rows.find(r=>nordicStart(r,s.airports).status==='missing');
  assert.ok(original);
  const route=structuredClone(original);
  route.legs.find(l=>l.direction==='OUTBOUND').segments[0].origin='GOT';
  assert.deepEqual(nordicStart(route,s.airports),{status:'nordic',origin:'GOT'});
  route.legs.find(l=>l.direction==='OUTBOUND').segments[0].origin='TMP';
  s.airports.set('TMP',{country:'FI'});
  assert.equal(nordicStart(route,s.airports).status,'nordic');
  route.tags=['REVERSE_CONTROL'];assert.equal(nordicStart(route,s.airports).status,'reverse');
  route.tags=[];route.legs.forEach(l=>l.direction='RETURN');assert.equal(nordicStart(route,s.airports).status,'unknown');
});
test('comparison budget uses two rooms, equal stay duration and editable cash assumptions',async()=>{
  const {familyBudget,DEFAULT_BUDGET,boundBudget,comparisonProfile}=await import('../compare.js');
  const {guideFor}=await import('../guides.js');
  const b=familyBudget(guideFor('MBA'));
  assert.deepEqual(b,{basis:'peak',nights:14,hotelPerNight:1900,hotel:26600,meals:14000,activities:7000,extra:0,land:47600,flights:0,total:47600});
  assert.equal(familyBudget(guideFor('MBA'),{...DEFAULT_BUDGET,nights:10,hotelBasis:'average',meals:800,activities:0,flightCash:5000,extra:2000}).total,25200);
  assert.equal(familyBudget(null),null);
  assert.equal(boundBudget('nights',1000),30);assert.equal(boundBudget('meals',-1),0);assert.equal(boundBudget('extra',''),0);assert.equal(boundBudget('nights',''),14);
  assert.ok(comparisonProfile('MBA').beach>comparisonProfile('NBO').beach);
});
test('comparison counts distinct observed four-seat candidates, excludes reverse controls, never labels partial as Nordic',async()=>{
  const {awardEvidence}=await import('../compare.js');const {groupDestinations}=await import('../data.js');
  const snap=normalizeSnapshot(fixture);
  const groups=groupDestinations([...snap.routes.values()]).filter(g=>!g.controlOnly);
  const results=groups.map(g=>awardEvidence(g.routes,snap.airports));
  assert.equal(results.reduce((n,x)=>n+x.candidates,0),37);
  assert.equal(results.reduce((n,x)=>n+x.four,0),37);
  assert.equal(results.reduce((n,x)=>n+x.nordic,0),0);
  assert.equal(results.reduce((n,x)=>n+x.roundTrip,0),0);
  const mba=awardEvidence(groups.find(g=>g.code==='MBA').routes,snap.airports);
  assert.equal(mba.four,14);assert.ok(mba.premium>0&&mba.premium<=14);assert.equal(mba.roundTrip,0);
  const reverse=groupDestinations([...snap.routes.values()]).filter(g=>g.controlOnly).flatMap(g=>g.routes);
  assert.equal(awardEvidence(reverse,snap.airports).four,0);
});
test('comparison rejects unknown, stale, split and non-award seat evidence; verified round trip needs actual return',async()=>{
  const {fourSeatLeg,awardEvidence}=await import('../compare.js');
  const s=normalizeSnapshot(fixture),route=structuredClone([...s.routes.values()][0]);
  const leg=route.legs[0];
  assert.equal(fourSeatLeg(leg),true);
  const unknown=structuredClone(leg);unknown.groups[0].observedAvailableSeats=null;
  assert.equal(fourSeatLeg(unknown),false);
  const split=structuredClone(leg);split.groups=[{...split.groups[0],passengers:2},{...split.groups[0],passengers:2}];
  assert.equal(fourSeatLeg(split),false);
  const nonAward=structuredClone(leg);nonAward.segments[0].ticketType='FEEDER_HYPOTHESIS';
  assert.equal(fourSeatLeg(nonAward),false);
  const badCabin=structuredClone(leg);badCabin.groups[0].cabinBySegment=['UNKNOWN'];
  assert.equal(fourSeatLeg(badCabin),false);
  assert.equal(awardEvidence([{...route,inventoryState:'STALE'}],s.airports).four,0);
  route.tags=[];route.candidateType='THROUGH_AWARD_VERIFIED';
  leg.segments[0].origin='GOT';route.returnStatus='OBSERVED';
  assert.equal(awardEvidence([route],s.airports).throughNordic,1);
  assert.equal(awardEvidence([route],s.airports).roundTrip,0);
  route.legs.push({...structuredClone(leg),direction:'RETURN',segments:[{...leg.segments[0],origin:'ZNZ',destination:'GOT'}]});
  assert.equal(awardEvidence([route],s.airports).roundTrip,1);
  route.legs[1].groups[0].observedAvailableSeats=3;
  assert.equal(awardEvidence([route],s.airports).roundTrip,0);
});

test('current published export stays compatible and has no personal points balance',async()=>{
  const {groupDestinations}=await import('../data.js');
  const {awardEvidence}=await import('../compare.js');
  const raw=JSON.parse(readFileSync(new URL('../award-routes.json',import.meta.url),'utf8'));
  assert.equal(raw.snapshotStatus,'COMPLETE');
  assert.equal(raw.isDemo,false);
  assert.ok(!('pointsBalance' in (raw.target||{})));
  const snapshot=normalizeSnapshot(raw);
  assert.equal(snapshot.routes.size,raw.routes.length);
  for(const g of groupDestinations([...snapshot.routes.values()])){
    const e=awardEvidence(g.routes,snapshot.airports);
    assert.ok(e.roundTrip<=e.throughNordic&&e.throughNordic<=e.nordic&&e.nordic<=e.four&&e.four<=e.candidates);
    assert.ok(e.business<=e.premium&&e.premium<=e.four);
  }
});
test('reachable routes exclude unavailable European gateways, isolated legs and reverse controls',async()=>{
  const {reachablePaths,pathRows}=await import('../reachability.js');
  const snap=normalizeSnapshot(fixture);
  const rows=[...snap.routes.values()];
  const dss=rows.find(r=>r.legs[0].segments[0].origin==='LIS');
  const disabled=rows.map(r=>r.legs[0].segments[0].origin==='CDG'?{...r,inventoryState:'UNAVAILABLE_OBSERVED'}:r);
  const paths=reachablePaths(disabled,snap.airports,fixture.target);
  assert.deepEqual([...paths.keys()],[dss.id]);
  assert.equal(pathRows(disabled.filter(r=>paths.has(r.id)),paths).length,1);
  assert.equal(reachablePaths(disabled.map(r=>({...r,inventoryState:'UNAVAILABLE_OBSERVED'})),snap.airports,fixture.target).size,0);
});
test('reachable routes can combine chronological observed award legs and admit new Southeast Asia destinations',async()=>{
  const {reachablePaths,pathRows,pathEvidence,isSoutheastAsia}=await import('../reachability.js');
  const airports=new Map([['GOT',{country:'SE'}],['CDG',{country:'FR'}],['BKK',{country:'TH'}],['HKT',{country:'TH'}],['SIN',{country:'SG'}],['NBO',{country:'KE'}]]);
  function r(id,origin,destination,departureUtc,arrivalUtc,cabin='BUSINESS',seats=4){
    return {id,tags:[],inventoryState:'AVAILABLE_OBSERVED',candidateType:'UNVERIFIED',returnStatus:'UNKNOWN',observedAtUtc:'2026-12-24T08:00:00Z',legs:[{direction:'OUTBOUND',segments:[{origin,destination,departureUtc,arrivalUtc,ticketType:'AWARD'}],groups:[{passengers:4,cabinBySegment:[cabin],observedAvailableSeats:seats}]}]};
  }
  const first=r('a','CDG','BKK','2027-12-20T10:00:00Z','2027-12-20T22:00:00Z');
  const onward=r('b','BKK','HKT','2027-12-21T02:00:00Z','2027-12-21T03:00:00Z','ECONOMY');
  const tooSoon=r('c','BKK','SIN','2027-12-20T22:30:00Z','2027-12-21T01:00:00Z');
  const tooLate=r('d','BKK','HKT','2027-12-25T02:00:00Z','2027-12-25T03:00:00Z');
  const notEnough=r('e','BKK','HKT','2027-12-21T03:00:00Z','2027-12-21T04:00:00Z','BUSINESS',3);
  const wrongAirport=r('f','NBO','HKT','2027-12-21T03:00:00Z','2027-12-21T04:00:00Z');
  const reverse={...r('g','CDG','SIN','2027-12-20T10:00:00Z','2027-12-20T22:00:00Z'),tags:['REVERSE_CONTROL']};
  const feeder=r('h','GOT','CDG','2027-12-20T05:00:00Z','2027-12-20T07:00:00Z','PREMIUM');
  const rows=[first,onward,tooSoon,tooLate,notEnough,wrongAirport,reverse,feeder];
  const p=reachablePaths(rows,airports,{outboundFrom:'2027-12-20',outboundTo:'2027-12-23'});
  assert.deepEqual([...p.keys()].sort(),['a','b','h']);
  assert.deepEqual(p.get('b').airports,['GOT','CDG','BKK','HKT']);
  assert.equal(p.get('b').kind,'nordic');
  assert.deepEqual(pathRows([onward],p).map(r=>r.id),['h','a','b']);
  const e=pathEvidence([onward],p,airports);
  assert.equal(e.nordic,1);assert.equal(e.premium,0);assert.equal(e.chains,1);assert.equal(e.throughNordic,0);assert.equal(e.roundTrip,0);
  assert.equal(isSoutheastAsia('TH'),true);assert.equal(isSoutheastAsia('KE'),false);
  assert.equal(reachablePaths([{...first,inventoryState:'UNAVAILABLE_OBSERVED'},onward],airports).size,0);
});
