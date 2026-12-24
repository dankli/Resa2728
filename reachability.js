import {isReverseControl,nordicStart,timestamp} from './data.js?v=4';
import {fourSeatLeg,awardEvidence} from './compare.js?v=1';

const EUROPE=new Set('AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GI GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM UA VA XK'.split(' '));
const EUROPE_HUBS=new Set('AMS CDG ORY BRU LHR LGW MAN FRA MUC DUS BER HAM ZRH GVA VIE MAD BCN LIS OPO FCO MXP LIN WAW PRG BUD ATH HEL ARN CPH OSL GOT KEF IST SAW'.split(' '));
const SOUTHEAST_ASIA=new Set('BN KH ID LA MY MM PH SG TH TL VN'.split(' '));
export const isSoutheastAsia=country=>SOUTHEAST_ASIA.has(String(country??'').toUpperCase());
export const CONNECTION_MIN_HOURS=2,CONNECTION_MAX_HOURS=72,MAX_ROUTE_PARTS=3,MAX_JOURNEY_HOURS=168;
const HOUR=3600000;
const PREMIUM=new Set(['PREMIUM','BUSINESS','FIRST']),BUSINESS=new Set(['BUSINESS','FIRST']);
const outbound=r=>r.legs.find(l=>l.direction==='OUTBOUND');
export function originKind(route,airports){
  const n=nordicStart(route,airports);
  if(n.status==='reverse'||!n.origin)return null;
  if(n.status==='nordic')return 'nordic';
  const country=String(airports.get(n.origin)?.country??'').toUpperCase();
  // Include Istanbul as a European aviation gateway; do not classify all of Turkey/Russia as Europe.
  if(EUROPE.has(country)||['IST','SAW','SVO','DME','VKO','LED'].includes(n.origin)||(!country&&EUROPE_HUBS.has(n.origin)))return 'europe';
  return null;
}
function usable(route){
  if(isReverseControl(route)||route.inventoryState!=='AVAILABLE_OBSERVED')return null;
  const leg=outbound(route);
  if(!fourSeatLeg(leg))return null;
  let prior=0;
  for(const segment of leg.segments){
    const d=timestamp(segment.departureUtc),a=timestamp(segment.arrivalUtc);
    if(!d||!a||a<=d||d<prior)return null;
    prior=a;
  }
  const first=leg.segments[0],last=leg.segments.at(-1);
  return {route,origin:first.origin,destination:last.destination,start:timestamp(first.departureUtc),end:timestamp(last.arrivalUtc),airports:[first.origin,...leg.segments.map(s=>s.destination)]};
}
function better(a,b){
  if(!b)return true;
  if(a.kind!==b.kind)return a.kind==='nordic';
  if(a.parts.length!==b.parts.length)return a.parts.length<b.parts.length;
  return a.end-a.start<b.end-b.start;
}
function startInWindow(part,target){
  const d=outbound(part.route).segments[0],day=(d.departureLocal||d.departureUtc||'').slice(0,10);
  return (!target?.outboundFrom||day>=target.outboundFrom)&&(!target?.outboundTo||day<=target.outboundTo);
}
/** One representative observed outbound path per terminal route id.
 * Independent observations are never promoted to THROUGH_AWARD_VERIFIED.
 * Establish same-airport chronological connections only; no guessed feeders.
 */
export function reachablePaths(routes,airports,target={}){
  const usableParts=routes.map(usable).filter(Boolean),byOrigin=new Map(),best=new Map();
  for(const part of usableParts){
    if(!byOrigin.has(part.origin))byOrigin.set(part.origin,[]);
    byOrigin.get(part.origin).push(part);
  }
  for(const parts of byOrigin.values())parts.sort((a,b)=>a.start-b.start);
  let frontier=new Map();
  for(const p of usableParts){
    const kind=originKind(p.route,airports);
    if(!kind||!startInWindow(p,target)||p.end-p.start>MAX_JOURNEY_HOURS*HOUR)continue;
    const path={kind,origin:p.origin,start:p.start,end:p.end,parts:[p.route],airports:p.airports};
    frontier.set(p.route.id,path);best.set(p.route.id,path);
  }
  for(let depth=2;depth<=MAX_ROUTE_PARTS&&frontier.size;depth++){
    const next=new Map();
    for(const path of frontier.values()){
      const endAirport=path.airports.at(-1);
      for(const p of byOrigin.get(endAirport)||[]){
        const wait=p.start-path.end;
        if(wait<CONNECTION_MIN_HOURS*HOUR)continue;
        if(wait>CONNECTION_MAX_HOURS*HOUR)break;
        if(p.end-path.start>MAX_JOURNEY_HOURS*HOUR||path.parts.some(r=>r.id===p.route.id)||p.airports.slice(1).some(c=>path.airports.includes(c)))continue;
        const candidate={kind:path.kind,origin:path.origin,start:path.start,end:p.end,parts:[...path.parts,p.route],airports:[...path.airports,...p.airports.slice(1)]};
        if(better(candidate,next.get(p.route.id)))next.set(p.route.id,candidate);
        if(better(candidate,best.get(p.route.id)))best.set(p.route.id,candidate);
      }
    }
    frontier=next;
  }
  return best;
}
export function pathRows(rows,paths){
  const included=new Map();
  for(const r of rows)for(const part of paths.get(r.id)?.parts||[])included.set(part.id,part);
  return [...included.values()];
}
export function pathEvidence(rows,paths,airports){
  const direct=awardEvidence(rows,airports),result={...direct,ec:0,nordic:0,premium:0,business:0,chains:0,latest:null};
  for(const route of rows){
    const path=paths.get(route.id);if(!path)continue;
    if(path.kind==='nordic')result.nordic++;else result.ec++;
    if(path.parts.length>1)result.chains++;
    const oldest=Math.min(...path.parts.map(r=>timestamp(r.observedAtUtc)));
    if(oldest>timestamp(result.latest))result.latest=new Date(oldest).toISOString();
    if(path.parts.every(r=>fourSeatLeg(outbound(r),PREMIUM)))result.premium++;
    if(path.parts.every(r=>fourSeatLeg(outbound(r),BUSINESS)))result.business++;
  }
  return result;
}
