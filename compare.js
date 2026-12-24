import {hotelBudgetSek} from './guides.js?v=1';
import {isReverseControl,nordicStart,timestamp} from './data.js?v=4';

// Editorial categories derived from the destination guides, not meteorological scores.
export const COMPARISON_PROFILES={
  MBA:{beach:3,beachText:'Mycket bra · Diani Beach',weather:'Varmt hav, skurar möjliga i december',activities:'Snorkling, strandliv, vattensport, safari',extraNote:'Safari och strandresort kan höja budgeten.'},
  ZNZ:{beach:3,beachText:'Mycket bra · Nungwi/Kendwa',weather:'Tropiskt varmt, korta regn, tidvatten',activities:'Snorkling, kryddgård, Stone Town, kitesurfing',extraNote:'Strandresort, båtutflykter och transfer kan höja budgeten.'},
  DAR:{beach:1,beachText:'Möjligt · strandhotell och öar',weather:'Varmt och fuktigt, möjliga skurar',activities:'Båttur till Bongoyo, shopping, restauranger',extraNote:'Bra som kort stopp; vidare resa till ö eller safari tillkommer.'},
  JRO:{beach:0,beachText:'Inte ett badresmål',weather:'Högland, svalare kvällar, skurar',activities:'Safari, Kilimanjaro, nationalparker',extraNote:'Stadshotellskalkyl – safari, parkavgifter, guide och lodger måste läggas till.'},
  NBO:{beach:0,beachText:'Inte ett badresmål',weather:'Milt höglandsklimat, svalare kvällar',activities:'Safari, giraffer, shopping, caféer',extraNote:'Safarientré, guide och vidare resa till kusten tillkommer.'},
  VFA:{beach:0,beachText:'Inte ett badresmål',weather:'Varmt, regnperiod, stigande vattenflöde',activities:'Victoriafallen, Zambezi, safari',extraNote:'Lodger, entréer och guidade naturupplevelser kan bli dyra.'},
  MRU:{beach:3,beachText:'Mycket bra · laguner och stränder',weather:'Varmt och fuktigt; cyklonsäsong',activities:'Snorkling, Chamarel, natur, shopping',extraNote:'Strandresort och jul-/nyårspaket kan kosta betydligt mer.'},
  DSS:{beach:2,beachText:'Bra · Petite Côte, svalare hav',weather:'Torr vintervärme, svalare kvällar',activities:'Strand, Somone, Bandia, Dakar',extraNote:'Hotellindex gäller hela Senegal, inte specifikt strandresorterna.'}
};
export const comparisonProfile=code=>COMPARISON_PROFILES[code]||null;
export const DEFAULT_BUDGET=Object.freeze({nights:14,hotelBasis:'peak',meals:1000,activities:500,flightCash:0,extra:0});
export const BUDGET_LIMITS=Object.freeze({nights:[1,30],meals:[0,20000],activities:[0,20000],flightCash:[0,300000],extra:[0,300000]});
export function boundBudget(key,value,fallback=DEFAULT_BUDGET[key]){
  if(!BUDGET_LIMITS[key])return fallback;
  const v=typeof value==='string'&&value.trim()===''?NaN:Number(value);
  if(!Number.isFinite(v)||value===null||value===undefined)return fallback;
  const [min,max]=BUDGET_LIMITS[key];return Math.min(max,Math.max(min,Math.round(v)));
}

// User-editable planning assumptions, not destination-specific vendor quotes.
export function familyBudget(guide,options={}){
  const budget=hotelBudgetSek(guide);
  if(!budget)return null;
  const nights=boundBudget('nights',options.nights),mealsPerDay=boundBudget('meals',options.meals);
  const activitiesPerDay=boundBudget('activities',options.activities);
  const flights=boundBudget('flightCash',options.flightCash),extra=boundBudget('extra',options.extra);
  const basis=options.hotelBasis==='average'?'average':'peak';
  const hotelPerNight=budget[basis],hotel=hotelPerNight*nights;
  // Same number of nights and budget-days for every destination; travel days outside this stay are excluded.
  const meals=mealsPerDay*nights,activities=activitiesPerDay*nights;
  const land=hotel+meals+activities+extra;
  return {basis,nights,hotelPerNight,hotel,meals,activities,extra,land,flights,total:land+flights};
}

const PREMIUM=new Set(['PREMIUM','BUSINESS','FIRST']),BUSINESS=new Set(['BUSINESS','FIRST']);
const KNOWN=new Set(['ECONOMY',...PREMIUM]);
function awardLeg(leg){
  return Boolean(leg?.segments?.length&&leg.segments.every((s,i)=>s.ticketType==='AWARD'&&(i===0||leg.segments[i-1].destination===s.origin)));
}
// Conservative: one group of four, known cabin on every segment, observed seats >= 4.
// Do not sum separate groups (which may share the same inventory), or combine days.
export function fourSeatLeg(leg,allowed=KNOWN){
  return awardLeg(leg)&&leg.groups.some(g=>Number.isInteger(g.passengers)&&g.passengers>=4&&Number.isInteger(g.observedAvailableSeats)&&g.observedAvailableSeats>=4&&Array.isArray(g.cabinBySegment)&&g.cabinBySegment.length===leg.segments.length&&g.cabinBySegment.every(c=>allowed.has(c)));
}
export function awardEvidence(routes,airports){
  const result={candidates:0,four:0,premium:0,business:0,nordic:0,throughNordic:0,roundTrip:0,latest:null};
  for(const r of routes){
    if(isReverseControl(r))continue;
    result.candidates++;
    if(r.inventoryState!=='AVAILABLE_OBSERVED')continue;
    const dep=r.legs.find(l=>l.direction==='OUTBOUND');
    if(!fourSeatLeg(dep))continue;
    result.four++;
    if(fourSeatLeg(dep,PREMIUM))result.premium++;
    if(fourSeatLeg(dep,BUSINESS))result.business++;
    if(timestamp(r.observedAtUtc)>timestamp(result.latest))result.latest=r.observedAtUtc;
    if(nordicStart(r,airports).status!=='nordic')continue;
    result.nordic++;
    if(r.candidateType!=='THROUGH_AWARD_VERIFIED'||r.tags?.includes('REGIONAL_SEGMENT'))continue;
    result.throughNordic++;
    const ret=r.legs.find(l=>l.direction==='RETURN');
    if(r.returnStatus==='OBSERVED'&&fourSeatLeg(ret)&&ret.segments.at(-1).destination===dep.segments[0].origin)result.roundTrip++;
  }
  return result;
}
