import {project,greatCirclePaths,layoutAirportLabels} from './geo.js?v=2';
import {normalizeSnapshot,activeNodes,segments,destinationCode,slugFor,timestamp,groupDestinations,isReverseControl,countryName} from './data.js?v=4';
import {guideFor,hotelBudgetSek,GUIDE_AS_OF,SEK_PER_USD} from './guides.js?v=1';
import {comparisonProfile,familyBudget,DEFAULT_BUDGET,boundBudget} from './compare.js?v=1';
import {reachablePaths,pathRows,pathEvidence,isSoutheastAsia} from './reachability.js?v=1';
const $=id=>document.getElementById(id);
const controls=['search','destination','cabin','candidate','sort'];
const labels={
  OBSERVED_CHAIN:'Möjlig kedja',THROUGH_AWARD_VERIFIED:'Genomgående verifierad',LONG_HAUL_ONLY:'Endast långdistans',FEEDER_ADD_ON_HYPOTHESIS:'Feeder-hypotes',SPLIT_PNR_TCP_ONLY:'Delade bokningar',SEPARATE_TICKET:'Separat biljett',UNVERIFIED:'Ej verifierad',REGIONAL_SEGMENT:'Regionalt delben',
  AVAILABLE_OBSERVED:'Tillgång observerad',UNAVAILABLE_OBSERVED:'Ingen tillgång observerad',OUTSIDE_OBSERVED_HORIZON:'Utanför observationsperiod',STALE:'Inaktuell observation',NOT_CHECKED:'Ej kontrollerad',ERROR:'Kontrollfel',
  OBSERVED:'Retur observerad',NOT_OPEN_YET:'Retur ej öppnad',UNKNOWN:'Retur okänd',NOT_FOUND:'Retur ej funnen',
  ECONOMY:'Economy',PREMIUM:'Premium',BUSINESS:'Business',FIRST:'First',
  AWARD:'Bonusbiljett',FEEDER_HYPOTHESIS:'Feeder-hypotes',UNKNOWN_TICKET:'Okänd biljett',OUTBOUND:'Utresa',RETURN:'Hemresa'
};
const label=v=>labels[v]||v||'Okänt';
const fmt=n=>Number.isFinite(n)?new Intl.NumberFormat('sv-SE').format(n)+' p':'—';
const date=v=>timestamp(v)?new Intl.DateTimeFormat('sv-SE',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'}).format(new Date(v))+' UTC':'Okänd tid';
const localDate=(local,utc)=>local?local.slice(0,16).replace('T',' ')+' lokalt':date(utc);
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const svg=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
let snapshot=null, destinations=new Map(), reachable=new Map(), zoom=1, pendingRequest=0;
const rawRoutes=()=>snapshot?[...snapshot.routes.values()]:[];
const all=()=>rawRoutes().filter(r=>reachable.has(r.id));
const pathFor=r=>reachable.get(r.id);
const pathParts=r=>pathFor(r)?.parts||[r];
const region=c=>isSoutheastAsia(guideFor(c)?.country||airport(c)?.country)?'Sydostasien':'';
const countryCodeLabel=c=>country(c)+' · '+c+(region(c)?' · '+region(c):'');
const airport=c=>snapshot?.airports.get(c);
const name=c=>guideFor(c)?.name||airport(c)?.name||c;
const country=c=>countryName(guideFor(c)?.country||airport(c)?.country);
const place=c=>name(c)+' ('+c+')';
const money=n=>new Intl.NumberFormat('sv-SE',{maximumFractionDigits:0}).format(n)+' kr';
const routeCategory=r=>pathFor(r)?.parts.length>1?'OBSERVED_CHAIN':(r.tags||[]).includes('REGIONAL_SEGMENT')?'REGIONAL_SEGMENT':r.candidateType;
const dest=r=>destinationCode(r);
const slug=c=>slugFor({name:name(c)},c);
const verified=r=>r.candidateType==='THROUGH_AWARD_VERIFIED'&&pathFor(r)?.parts.length===1;
const slugCode=()=>{let value;try{value=decodeURIComponent(location.hash.slice(1));}catch{return '';}if(!value.startsWith('destination/'))return '';return [...destinations.keys()].find(c=>slug(c)===value.slice(12)||slugFor(airport(c),c)===value.slice(12))||'';};
function navigate(c){$('destination').value=c;const hash=c?'#destination/'+encodeURIComponent(slug(c)):'#';if(location.hash===hash||(!c&&!location.hash))render();else location.hash=hash;}
function refreshDestinations(){
  destinations=new Map();
  const groups=groupDestinations(all());
  for(const group of groups)destinations.set(group.code,group.routes.length);
  const options=[new Option('Alla destinationer','')];
  for(const [title,controlOnly] of [['Potentiella resmål',false],['Omvända kontroller',true]]){
    const subset=groups.filter(g=>g.controlOnly===controlOnly).sort((a,b)=>name(a.code).localeCompare(name(b.code),'sv'));
    if(!subset.length)continue;
    const optgroup=el('optgroup');optgroup.label=title;
    for(const {code:c} of subset)optgroup.append(new Option(name(c)+' · '+country(c)+' ('+c+')'+(region(c)?' · '+region(c):''),c));
    options.push(optgroup);
  }
  $('destination').replaceChildren(...options);$('destination').value=slugCode();
  if(location.hash.startsWith('#destination/')&&!$('destination').value)history.replaceState(null,'',location.pathname+location.search+'#');
}
function filtered(){
  const s=$('search').value.trim().toLocaleLowerCase('sv'),d=$('destination').value, cabin=$('cabin').value, category=$('candidate').value;
  const rows=all().filter(r=>{
    if(d&&dest(r)!==d)return false;
    if(category&&routeCategory(r)!==category&&!(category==='UNVERIFIED'&&r.candidateType==='UNVERIFIED'))return false;
    if(cabin&&!pathParts(r).some(part=>part.legs.some(l=>l.groups.some(g=>Array.isArray(g.cabinBySegment)&&g.cabinBySegment.includes(cabin)))))return false;
    if(!s)return true;
    const words=[r.id,r.source,r.candidateType,region(dest(r)),...(r.tags||[]),...pathParts(r).flatMap(segments).flatMap(v=>[v.origin,name(v.origin),airport(v.origin)?.name,country(v.origin),v.destination,name(v.destination),airport(v.destination)?.name,country(v.destination),v.flightNumber,v.operatingCarrier])].filter(Boolean).join(' ').toLocaleLowerCase('sv');
    return s.split(/\s+/).every(w=>words.includes(w));
  });
  const getPoints=r=>Number.isFinite(r.price.familyOneWayPoints)?r.price.familyOneWayPoints:Infinity;
  const first=r=>pathFor(r)?new Date(pathFor(r).start).toISOString():segments(r)[0].departureUtc;
  const compare={
    newest:(a,b)=>timestamp(b.observedAtUtc)-timestamp(a.observedAtUtc),
    points:(a,b)=>getPoints(a)-getPoints(b),
    destination:(a,b)=>name(dest(a)).localeCompare(name(dest(b)),'sv'),
    departure:(a,b)=>(timestamp(first(a))||Infinity)-(timestamp(first(b))||Infinity)
  }[$('sort').value];
  return rows.sort((a,b)=>(compare(a,b)||0)||a.id.localeCompare(b.id));
}
function showMap(rows){
  rows=pathRows(rows,reachable);
  const routesLayer=$('static-routes-layer'),nodesLayer=$('live-nodes-layer');routesLayer.replaceChildren();nodesLayer.replaceChildren();
  const nodes=activeNodes(rows,snapshot?.airports||new Map()),edges=new Map(),selected=$('destination').value;
  let missing=0;
  for(const r of rows)for(const s of segments(r)){
    const a=nodes.get(s.origin),b=nodes.get(s.destination);
    if(!a||!b){missing++;continue;}
    const key=[s.origin,s.destination].sort().join('-');
    if(!edges.has(key))edges.set(key,{a,b,selected:false});
    if(selected)edges.get(key).selected=true;
  }
  for(const {a,b,selected} of edges.values())for(const d of greatCirclePaths(a,b)){
    const p=svg('path',{d,class:'route-arc'+(selected?' selected':''),'aria-hidden':'true'});routesLayer.append(p);
  }
  const points=[...nodes].map(([c,a])=>{const [x,y]=project(a.lon,a.lat);return {code:c,x,y};});
  points.sort((a,b)=>Number(b.code===selected)-Number(a.code===selected)||a.code.localeCompare(b.code));
  const positions=layoutAirportLabels(points,$('map-viewport').getBoundingClientRect().width);
  for(const {code:c,x,y} of points){
    const a=nodes.get(c),pos=positions.get(c);
    const g=svg('g',{class:'airport-node'+(selected===c?' selected':''),transform:`translate(${x},${y})`,tabindex:'0',role:'button','aria-label':name(c)+' ('+c+')'});
    const title=svg('title',{});title.textContent=name(c)+' ('+c+')';g.append(title);
    if(!pos.hidden){
      if(pos.leader)g.append(svg('line',{class:'label-leader',x1:0,y1:0,x2:pos.x+pos.w/2-x,y2:pos.y+pos.h/2-y}));
      const text=svg('text',{x:pos.x-x,y:pos.baseline-y,style:'font-size:'+pos.font+'px;stroke-width:'+pos.font*.19+'px'});text.textContent=c;g.append(text);
    }
    g.append(svg('circle',{r:pos.radius*2.8,opacity:'0'}));g.append(svg('circle',{r:pos.radius}));
    const pick=()=>{if(destinations.has(c)){$('search').value='';navigate(c);}else{$('search').value=c;navigate('');}};
    g.addEventListener('click',pick);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick();}});
    nodesLayer.append(g);
  }
  $('airport-count').textContent=nodes.size;
  $('map-status').textContent=missing?`${edges.size} unika sträckor · ${missing} segment kan inte ritas eftersom koordinater saknas.`:`${edges.size} unika sträckor · ${nodes.size} flygplatser i aktuellt urval.`;
}
function pill(text,cls=''){return el('span','pill '+cls,text);}
function priceItem(text,v){const box=el('div','price-item');box.append(el('span','',text),el('strong','',fmt(v)));return box;}
function makeCard(r){
  const c=dest(r),path=pathFor(r),category=routeCategory(r),card=el('article','route-card'),head=el('div','route-top'),titles=el('div');
  titles.append(el('h3','',name(c)+' · '+country(c)+' ('+c+')'),el('p','route-kicker',path?.airports.join(' → ')||r.legs.map(l=>[l.segments[0].origin,...l.segments.map(s=>s.destination)].join(' → ')).join(' / ')));
  const jump=el('a','jump','Visa på kartan');jump.href='#destination/'+encodeURIComponent(slug(c));jump.addEventListener('click',()=>{$('search').value='';$('destination').value=c;render()});titles.append(jump);head.append(titles,pill(label(category),verified(r)?'verified':'warning'));card.append(head);
  const status=el('div','pills');status.append(pill(label(r.inventoryState),r.inventoryState==='AVAILABLE_OBSERVED'?'verified':'warning'),pill(label(r.returnStatus)));
  if(category!==r.candidateType)status.append(pill((category==='OBSERVED_CHAIN'?'Sista delbenet: ':'')+label(r.candidateType),'warning'));
  const tags={'REVERSE_CONTROL':'Omvänd kontroll – ej returförslag','NEEDS_FEEDER':'Feeder saknas','NEEDS_ZONE_PRICE_CHECK':'Zonpris ej verifierat','DRY_CARRIER':'Alkoholfritt flygbolag'};
  for(const tag of r.tags||[])if(tags[tag])status.append(pill(tags[tag],'warning'));
  card.append(status);
  const first=r.legs[0].segments[0];
  card.append(el('p','',localDate(first.departureLocal,first.departureUtc)+' · '+r.legs.map(l=>l.groups.map(g=>`${g.passengers??'?' } res · ${(g.cabinBySegment||[]).map(label).join(' / ')}`).join(' + ')).join(' · ')));
  const price=el('div','route-price');
  price.append(priceItem('Enkel, familj',r.price.familyOneWayPoints));
  if(Number.isFinite(r.price.verifiedFamilyRoundTripPoints))price.append(priceItem('Verifierat t/r',r.price.verifiedFamilyRoundTripPoints));
  else price.append(priceItem('Indikativt t/r',r.price.estimatedFamilyRoundTripPoints));
  card.append(price);
  if(path?.parts.length>1)card.append(el('p','route-kicker','Priset gäller endast det sista observerade delbenet, inte hela kedjan.'));
  if(category==='REGIONAL_SEGMENT')card.append(el('p','route-kicker','Endast detta regionala delben – inte pris för hela resan från Norden.'));
  else if(!verified(r))card.append(el('p','route-kicker','Anslutningar och genomgående biljett måste verifieras.'));
  card.append(el('p','nordic-route-note',nordicNote([r])));
  if(path?.parts.length>1){
    const chain=el('details','reach-chain');chain.append(el('summary','','Observerade anslutningar från '+path.origin));
    chain.append(el('p','route-kicker','Separata observationer, inte en verifierad sammanhängande biljett. Kontrollera tillgänglighet, bytestid, bagage och biljettvillkor.'));
    for(const part of path.parts.slice(0,-1)){
      const leg=part.legs.find(l=>l.direction==='OUTBOUND');
      for(const seg of leg.segments)chain.append(el('p','',seg.origin+' → '+seg.destination+' · '+(seg.flightNumber||'Flygnr okänt')+' · '+localDate(seg.departureLocal,seg.departureUtc)+' – '+localDate(seg.arrivalLocal,seg.arrivalUtc)));
      chain.append(el('p','route-kicker','Observerat '+date(part.observedAtUtc)));
    }
    card.append(chain);
  }
  const details=el('details'),summary=el('summary','','Flygdetaljer & prisvillkor');details.append(summary);
  for(const l of r.legs){
    details.append(el('p','',label(l.direction)));
    const list=el('ul');
    for(const s of l.segments)list.append(el('li','',`${name(s.origin)} (${s.origin}) → ${name(s.destination)} (${s.destination}) · ${s.flightNumber||'Flygnr okänt'} · ${s.operatingCarrier||'Operatör okänd'} · ${localDate(s.departureLocal,s.departureUtc)} – ${localDate(s.arrivalLocal,s.arrivalUtc)} · ${label(s.ticketType)}`));
    details.append(list);
    for(const g of l.groups)details.append(el('p','route-kicker',`${g.passengers??'?'} resenärer · observerade platser: ${g.observedAvailableSeats??'okänt'} · voucher: ${g.voucherApplied===true?'enligt underlaget tillämpad':g.voucherApplied===false?'ej tillämpad':'ej verifierad'}`));
  }
  if(Array.isArray(r.price.assumptions)&&r.price.assumptions.length){const list=el('ul');for(const a of r.price.assumptions)list.append(el('li','',String(a)));details.append(list);}
  if(Array.isArray(r.price.cashFees)&&r.price.cashFees.length){details.append(el('p','',r.price.cashFees.map(f=>`${f.amount} ${f.currency} (${f.kind}${f.estimated?', uppskattat':''})`).join(' · ')));}
  details.append(el('p','route-kicker','Observerat '+date(r.observedAtUtc)+' · Källa: '+(r.source||'okänd')));
  card.append(details);return card;
}
function makeDestinationCard(group){
  const {code:c,routes,controlOnly}=group,card=el('article','route-card destination-card');
  card.dataset.destination=c;card.dataset.candidateCount=routes.length;
  const primary=controlOnly?routes:routes.filter(r=>!isReverseControl(r));
  const head=el('div','destination-card-heading'),titles=el('div');
  titles.append(el('p','destination-code',countryCodeLabel(c)),el('h3','',name(c)));
  const count=el('div','destination-count'),number=el('strong','',String(routes.length));
  count.append(number,el('span','',routes.length===1?'kandidat':'kandidater'));
  head.append(titles,count);card.append(head);
  const cabins=[...new Set(primary.flatMap(r=>pathParts(r).flatMap(p=>p.legs.flatMap(l=>l.groups.flatMap(g=>g.cabinBySegment||[])))))];
  const cabinRow=el('div','pills');for(const c of ['FIRST','BUSINESS','PREMIUM','ECONOMY','UNKNOWN'])if(cabins.includes(c))cabinRow.append(pill(label(c)));
  if(cabinRow.childElementCount)card.append(cabinRow);
  const regional=primary.filter(r=>routeCategory(r)==='REGIONAL_SEGMENT').length;
  const chains=primary.filter(r=>routeCategory(r)==='OBSERVED_CHAIN').length;
  const complete=primary.filter(verified).length;
  const longhaul=primary.filter(r=>routeCategory(r)==='LONG_HAUL_ONLY').length;
  const warnings=controlOnly?'Omvänd ruttkontroll – inte ett returförslag.':[
    complete?complete+' genomgående verifierade':'',
    longhaul?longhaul+' långdistanskandidater':'',
    regional?regional+' regionala delben':'',
    chains?chains+' möjliga kedjor':'',
    primary.length-complete-longhaul-regional-chains>0?(primary.length-complete-longhaul-regional-chains)+' övriga kandidater':'',
    routes.length>primary.length?(routes.length-primary.length)+' omvända kontroller':''
  ].filter(Boolean).join(' · ');
  card.append(el('p','destination-description',warnings));
  const guide=controlOnly?null:guideFor(c);
  if(guide){
    const preview=el('div','guide-preview');
    preview.append(el('p','guide-fit',guide.fit),el('p','guide-preview-climate',guide.temperature+' · '+guide.priceLevel+' prisläge'));
    const budget=hotelBudgetSek(guide);
    preview.append(el('p','guide-preview-budget',money(budget.average)+' / natt, två rum (hotellindex)'));
    card.append(preview);
  }
  if(!controlOnly)card.append(el('p','nordic-route-note',nordicNote(primary)));
  // Only give a price when all candidates shown have a comparable scope.
  // Regional fares must never masquerade as a family trip from Sweden.
  if(!controlOnly){
    const scope=regional===primary.length?'Regionalt delben, familj enkel':longhaul===primary.length?'Långdistansdel, familj enkel':complete===primary.length?'Genomgående, familj enkel':null;
    const known=primary.map(r=>r.price.familyOneWayPoints).filter(Number.isFinite);
    if(scope&&known.length){const line=el('div','destination-price');line.append(el('span','',scope),el('strong','','Från '+fmt(Math.min(...known))));card.append(line);}
  }
  const action=el('a','destination-open',guide?'Reseguide & '+routes.length+' flygalternativ':routes.length===1?'Visa flygalternativ':'Visa '+routes.length+' flygalternativ');
  action.href='#destination/'+encodeURIComponent(slug(c));
  action.setAttribute('aria-label',action.textContent+' till '+name(c));
  action.addEventListener('click',e=>{
    e.preventDefault();navigate(c);
    // For first-time and repeated navigation, keep the results in view on mobile.
    $('explore-heading').scrollIntoView({block:'start'});
  });
  card.append(action);return card;
}
function nordicNote(routes){
  const paths=routes.map(pathFor).filter(Boolean);
  if(!paths.length)return 'Ingen observerad väg från Norden eller Europa med fyra platser.';
  const nordic=[...new Set(paths.filter(p=>p.kind==='nordic').map(p=>p.origin))],europe=[...new Set(paths.filter(p=>p.kind==='europe').map(p=>p.origin))];
  let notes=[];
  if(nordic.length)notes.push('Observerad väg från Norden: '+nordic.map(place).join(', '));
  if(europe.length)notes.push('Observerad väg från Europa: '+europe.map(place).join(', ')+' (nordisk anslutning ej observerad)');
  if(paths.some(p=>p.parts.length>1))notes.push('Möjliga kedjor av delsträckor – separat bokningskontroll krävs');
  return notes.join('. ')+'. Retur måste kontrolleras.';
}
function guideSection(title,content){
  const section=el('section','guide-section');
  section.append(el('h4','',title));
  for(const item of content)section.append(typeof item==='string'?el('p','',item):item);
  return section;
}
function renderGuide(selected,routes){
  const panel=$('travel-guide');panel.replaceChildren();panel.hidden=true;
  if(!selected)return;
  const primary=routes.filter(r=>!isReverseControl(r));
  if(!primary.length)return;
  const g=guideFor(selected);
  panel.hidden=false;
  if(!g){panel.append(el('h3','','Reseguide · '+country(selected)),el('p','','Reseguide för detta nya resmål är ännu inte framtagen.'),el('p','nordic-route-note',nordicNote(primary)));return;}
  const title=el('h3','',g.name+' · Reseguide');title.id='travel-guide-heading';
  const facts=el('div','guide-facts');
  for(const [label,value] of [['Jul & nyår',g.temperature],['Resans karaktär',g.fit],['Prisläge',g.priceLevel],['Förslag på vistelse',g.duration]]){
    const fact=el('div');fact.append(el('span','',label),el('strong','',value));facts.append(fact);
  }
  panel.append(title,el('p','guide-intro',g.intro),facts);
  const budget=hotelBudgetSek(g),prices=el('div','guide-hotel-prices');
  for(const [label,value] of [['Genomsnitt',budget.average],[g.hotel.peakLabel==='december'?'Decemberreferens':'Högsäsongsreferens',budget.peak]]){
    const box=el('div');box.append(el('span','',label),el('strong','',money(value)),el('small','','per natt för två rum'));prices.append(box);
  }
  const list=el('ul','guide-activities');
  for(const item of g.activities)list.append(el('li','',item));
  const grid=el('div','guide-grid');
  grid.append(
    guideSection('Klimat över jul & nyår',[g.climate,'Historisk väderbild – inte en prognos för 2027/28.']),
    guideSection('Prisläge & familjebudget',[prices,g.hotel.basis+'. Omräknat med planeringskurs '+SEK_PER_USD+' kr/USD. Historiska hotellindikatorer, inte offerter eller prisintervall för julen 2027.',g.cost]),
    guideSection('Matkultur',[g.food]),
    guideSection('Att göra med tonåringar',[list]),
    guideSection('Boende & bästa områden',[g.stay]),
    guideSection('Resa från Norden',[g.nordic,el('p','nordic-route-note',nordicNote(primary))])
  );
  const sources=el('details','guide-sources'),sourceList=el('ul');
  sources.append(el('summary','','Källor & underlag · '+GUIDE_AS_OF));
  for(const [label,url] of g.sources){
    const li=el('li'),a=el('a','',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);sourceList.append(li);
  }
  sources.append(sourceList);
  panel.append(grid,sources);
}
// Comparison is independent of route filters and works against the current snapshot.
let compareSelection=null,budgetOptions={...DEFAULT_BUDGET},extras=new Map();
const compareMode=()=>location.hash==='#compare';
function compareMetric(label,value,note){
  const box=el('div','compare-metric');box.append(el('span','',label),el('strong','',value));
  if(note)box.append(el('small','',note));return box;
}
function budgetLine(label,value){
  const row=el('div','budget-line');row.append(el('span','',label),el('strong','',money(value)));return row;
}
function compareCard(item){
  const {code:c,guide,profile,budget,evidence,group}=item;
  const card=el('article','compare-card');card.dataset.destination=c;
  const head=el('div','compare-card-header');
  head.append(el('p','destination-code',countryCodeLabel(c)),el('h4','',name(c)));
  if(guide)head.append(el('p','compare-fit',guide.fit));
  card.append(head);
  const climate=el('div','compare-climate');
  climate.append(compareMetric('Klimat jul & nyår',guide?.temperature||'Ej bedömt',profile?.weather||''),compareMetric('Badmöjligheter',profile?.beachText||'Ej bedömt'));
  card.append(climate);
  const activities=el('div','compare-experience');
  activities.append(el('h5','','Aktiviteter & vistelse'),el('p','',profile?.activities||guide?.activities?.slice(0,2).join(' ')||'Guide saknas.'),el('p','compare-duration',guide?.duration||'Vistelse ej bedömd'));
  card.append(activities);
  const budgetBox=el('div','compare-budget');
  budgetBox.append(el('h5','','Familjekalkyl'),el('p','compare-price-level',guide?'Prisläge: '+guide.priceLevel:'Hotellunderlag saknas'));
  if(budget){
    const total=el('div','compare-total');
    total.append(el('span','',budget.flights?'Land + flygreserv':'Landbudget (utan flyg)'),el('strong','',money(budget.total)),el('small','',budget.nights+' nätter · 4 personer · 2 rum'));
    budgetBox.append(total);
    const detail=el('details','budget-breakdown');
    detail.append(el('summary','','Visa kostnadsdelar'),el('p','compare-budget-note',guide.hotel.basis+' · '+(budget.basis==='peak'?(guide.hotel.peakLabel==='december'?'decemberreferens':'högsäsongsreferens'):'historiskt genomsnitt')+' · planeringskurs '+SEK_PER_USD+' kr/USD.'),budgetLine('Hotell · '+money(budget.hotelPerNight)+'/natt',budget.hotel),budgetLine('Mat & dryck',budget.meals),budgetLine('Aktiviteter & lokal transport',budget.activities),budgetLine('Extra tillval',budget.extra),budgetLine('Flygreserv',budget.flights));
    budgetBox.append(detail);
    const label=el('label','extra-budget');label.append(el('span','','Extra tillval, kr totalt'));
    const input=el('input');input.type='number';input.min='0';input.max='300000';input.step='100';input.inputMode='numeric';input.value=String(extras.get(c)||0);input.setAttribute('aria-label','Extra tillval för '+name(c));
    input.addEventListener('change',()=>{extras.set(c,boundBudget('extra',input.value));renderComparison();});
    label.append(input);budgetBox.append(label);
    const note=profile?.extraNote||'Större utflykter och särskilda hotelltillägg behöver egen budget.';
    budgetBox.append(el('p','compare-budget-note',note+' '+(budget.flights?'Flygreserven är ditt antagande, inte verifierat flygpris.':'Flygskatter och flyg ingår inte.')));
  }else budgetBox.append(el('p','compare-budget-note','Ingen beloppskalkyl förrän hotellunderlag har lagts in.'));
  card.append(budgetBox);
  const flights=el('div','compare-flights');
  flights.append(el('h5','','Fyra bonusplatser · observerat'));
  const metrics=el('div','compare-seat-grid');
  metrics.append(compareMetric('Vägar från Europa/Norden',String(evidence.four),'4 platser på varje observerad del'),compareMetric('Premium+',String(evidence.premium),'varav '+evidence.business+' Business/First'),compareMetric('Från Norden',String(evidence.nordic),evidence.ec+' från övriga Europa'),compareMetric('Verifierad t/r från Norden',String(evidence.roundTrip),'4 på ut- och hemresa'));
  flights.append(metrics);
  if(evidence.latest)flights.append(el('p','compare-observed','Senaste kompletta platsevidens: '+date(evidence.latest)));
  flights.append(el('p','nordic-route-note',nordicNote(group.routes)));
  card.append(flights);
  const action=el('a','destination-open','Reseguide & flygalternativ');action.href='#destination/'+encodeURIComponent(slug(c));
  action.setAttribute('aria-label','Reseguide & flygalternativ till '+name(c));
  action.addEventListener('click',e=>{e.preventDefault();for(const k of ['search','cabin','candidate'])$(k).value='';navigate(c);});
  card.append(action);return card;
}
function renderComparison(){
  const groups=groupDestinations(all()).filter(g=>!g.controlOnly).sort((a,b)=>name(a.code).localeCompare(name(b.code),'sv'));
  const selection=compareSelection||new Set(groups.map(g=>g.code));
  const selected=groups.filter(g=>selection.has(g.code));
  const choices=$('compare-choices');choices.replaceChildren();
  for(const g of groups){
    const choice=el('label','compare-choice'),input=el('input');input.type='checkbox';input.checked=selection.has(g.code);input.value=g.code;
    input.addEventListener('change',()=>{compareSelection=new Set(selection);if(input.checked)compareSelection.add(g.code);else compareSelection.delete(g.code);renderComparison();$('compare-choices').querySelector('input[value="'+g.code+'"]')?.focus({preventScroll:true});});
    choice.append(input,el('span','',name(g.code)));choices.append(choice);
  }
  $('compare-data-status').textContent=snapshot?'Underlag: '+date(snapshot.meta.generatedAtUtc)+(snapshot.meta.isDemo?' · DEMO':'')+(snapshot.meta.snapshotStatus==='PARTIAL'?' · Delvis export':snapshot.meta.snapshotStatus==='FAILED'?' · Misslyckad export':'')+' · Endast resmål med observerad utresa från Norden/Europa, oberoende av flygfiltren.':'Inväntar ruttunderlag.';
  $('budget-summary').textContent='Budgetantaganden · '+budgetOptions.nights+' nätter · '+money(budgetOptions.meals+budgetOptions.activities)+'/dag utöver hotell';
  $('compare-count').textContent=selected.length+' av '+groups.length+' resmål';
  const items=selected.map(group=>{const c=group.code,guide=guideFor(c);return{code:c,guide,group,profile:comparisonProfile(c),budget:familyBudget(guide,{...budgetOptions,extra:extras.get(c)||0}),evidence:pathEvidence(group.routes,reachable,snapshot?.airports||new Map())};});
  const budgetValue=x=>x.budget?.total??Infinity;
  const sort={
    beach:(a,b)=>(b.profile?.beach??-1)-(a.profile?.beach??-1)||budgetValue(a)-budgetValue(b),
    budget:(a,b)=>budgetValue(a)-budgetValue(b),
    seats:(a,b)=>b.evidence.roundTrip-a.evidence.roundTrip||b.evidence.throughNordic-a.evidence.throughNordic||b.evidence.nordic-a.evidence.nordic||b.evidence.premium-a.evidence.premium||b.evidence.four-a.evidence.four,
    name:()=>0
  }[$('compare-sort').value]||(()=>0);
  items.sort((a,b)=>sort(a,b)||name(a.code).localeCompare(name(b.code),'sv'));
  $('compare-cards').replaceChildren(...(items.length?items.map(compareCard):[el('div','empty',groups.length?'Välj ett eller flera resmål ovan.':'Inga resmål med fyra observerade platser från Norden/Europa just nu.')]));
}
function render(){
  const comparing=compareMode();
  $('compare').hidden=!comparing;$('route-browser').hidden=comparing;
  $('view-destinations').toggleAttribute('aria-current',!comparing);$('view-compare').toggleAttribute('aria-current',comparing);
  if(comparing)$('view-compare').setAttribute('aria-current','page');else $('view-destinations').setAttribute('aria-current','page');
  const r=all(),rows=comparing?r:filtered(),selected=$('destination').value;
  const groups=groupDestinations(rows),holiday=groups.filter(g=>!g.controlOnly),control=groups.filter(g=>g.controlOnly);
  $('route-count').textContent=r.length;
  $('verified-count').textContent=r.filter(verified).length;
  const originCount=r.filter(x=>pathFor(x)?.kind==='nordic').length;
  $('nordic-status').textContent=snapshot?(r.length?r.length+' observerade vägar med fyra platser: '+originCount+' från Norden och '+(r.length-originCount)+' från övriga Europa. '+(rawRoutes().length-r.length)+' övriga observationer visas inte. Retur och biljett måste kontrolleras.':'Inga resmål med fyra observerade bonusplatser från Norden eller Europa i detta underlag.'):'Avresevägar kontrolleras när underlaget har laddats.';
  $('destination-count').textContent=groupDestinations(r).filter(g=>!g.controlOnly).length;
  $('result-count').textContent=selected
    ?`Visar ${rows.length} av ${destinations.get(selected)||0} kandidater till ${name(selected)}`
    :`${holiday.length} resmål · ${holiday.reduce((n,g)=>n+g.routes.length,0)} kandidater`+(control.length?` · ${control.reduce((n,g)=>n+g.routes.length,0)} omvända kontroller`:'');
  const banner=$('destination-summary');banner.replaceChildren();banner.hidden=!selected;
  if(selected){
    banner.className='destination-banner';
    const top=el('div','destination-banner-top'),back=el('button','text-button','← Alla resmål');
    back.type='button';back.addEventListener('click',()=>navigate(''));
    top.append(el('h3','',name(selected)+' · '+country(selected)+' ('+selected+')'),back);
    banner.append(top,el('p','',`${destinations.get(selected)||0} kandidater i underlaget. Observerad utresa från Norden eller Europa. Tillgänglighet och eventuell retur måste kontrolleras.`));
  }
  renderGuide(selected,r.filter(x=>dest(x)===selected));
  $('flight-heading').hidden=!selected;
  const overview=$('routes'),controlPanel=$('control-panel'),controlGrid=$('control-routes');
  overview.replaceChildren(...(rows.length?(selected?rows.map(makeCard):holiday.map(makeDestinationCard)):[el('div','empty',snapshot?(r.length?'Inga träffar för de valda filtren.':'Inga resmål med fyra observerade bonusplatser från Norden eller Europa just nu. Regionala delsträckor sparas i underlaget men visas inte förrän anslutningen finns.'):'Inget ruttunderlag laddat. Importera JSON eller försök uppdatera.')]));
  controlPanel.hidden=Boolean(selected)||!control.length;
  controlGrid.replaceChildren(...(selected?[]:control.map(makeDestinationCard)));
  $('control-count').textContent=`Omvända kontroller (${control.length} orter, ${control.reduce((n,g)=>n+g.routes.length,0)} kandidater)`;
  if(!selected&&!holiday.length&&control.length)controlPanel.open=true;
  if(comparing)renderComparison();
  showMap(rows);
}
function install(raw,source){
  const newSnapshot=normalizeSnapshot(raw);
  if(raw.snapshotStatus==='FAILED'&&snapshot)throw Error('Misslyckad ögonblicksbild – föregående underlag behålls.');
  snapshot=newSnapshot;compareSelection=null;reachable=reachablePaths([...snapshot.routes.values()],snapshot.airports,raw.target);refreshDestinations();
  const t=raw.target||{};
  $('data-status').textContent=`${source} · ${raw.isDemo?'DEMO · ':''}${raw.snapshotStatus==='COMPLETE'?'Komplett export':raw.snapshotStatus==='PARTIAL'?'Delvis export':'Misslyckad export'} · ${date(raw.generatedAtUtc)}`+(t.outboundFrom&&t.returnTo?` · sökfönster ${t.outboundFrom}–${t.returnTo}`:'')+'. Ingen liveförfrågan till SAS.';
  render();
}
async function reload(){
  const request=++pendingRequest;
  $('reload').disabled=true;
  $('import-status').textContent='';
  try{
    const response=await fetch('./award-routes.json',{cache:'no-store'});
    if(!response.ok)throw Error('HTTP '+response.status);
    const raw=await response.json();if(request===pendingRequest)install(raw,'Publicerat underlag');
  }catch(e){if(request===pendingRequest)$('import-status').textContent='Kunde inte läsa publicerat underlag. '+e.message+(snapshot?' Föregående underlag behålls.':' Använd HTTPS eller importera lokalt.');}
  finally{$('reload').disabled=false;}
}
$('import-file').addEventListener('change',async e=>{
  const file=e.target.files?.[0];if(!file)return;const request=++pendingRequest;
  try{
    if(file.size>10*1024*1024)throw Error('Filen är större än 10 MB.');
    const raw=JSON.parse(await file.text());if(request!==pendingRequest)return;
    install(raw,'Lokal import');$('import-status').textContent='Importerad: '+file.name+' · '+snapshot.routes.size+' unika rutter. Filen stannar i webbläsaren.';
  }catch(e){if(request===pendingRequest)$('import-status').textContent='Import misslyckades: '+e.message+' Föregående underlag behålls.';}finally{e.target.value='';}
});
$('reload').addEventListener('click',reload);
for(const key of controls){
  $(key).addEventListener(key==='search'?'input':'change',()=>key==='destination'?navigate($('destination').value):render());
}
window.addEventListener('hashchange',()=>{$('destination').value=slugCode();render();if(compareMode()||$('destination').value)$('explore-heading').scrollIntoView({block:'start'});});
$('compare-all').addEventListener('click',()=>{compareSelection=null;renderComparison();});
$('compare-none').addEventListener('click',()=>{compareSelection=new Set();renderComparison();});
$('compare-sort').addEventListener('change',renderComparison);
for(const key of ['nights','meals','activities','flightCash']){
  $('budget-'+key).addEventListener('change',e=>{budgetOptions[key]=boundBudget(key,e.target.value,budgetOptions[key]);e.target.value=String(budgetOptions[key]);renderComparison();});
}
$('budget-hotel').addEventListener('change',e=>{budgetOptions.hotelBasis=e.target.value;renderComparison();});
$('budget-reset').addEventListener('click',()=>{
  budgetOptions={...DEFAULT_BUDGET};extras.clear();
  for(const k of ['nights','meals','activities','flightCash'])$('budget-'+k).value=String(budgetOptions[k]);
  $('budget-hotel').value=budgetOptions.hotelBasis;renderComparison();
});
$('clear-filters').addEventListener('click',()=>{for(const key of controls)$(key).value=key==='sort'?'newest':'';navigate('');render();});
$('decor-toggle').addEventListener('change',e=>{$('map-viewport').dataset.decor=e.target.checked?'on':'off';});
function setZoom(z){
  const scroll=$('map-scroll'),old=$('map-viewport').getBoundingClientRect();const cx=(scroll.scrollLeft+scroll.clientWidth/2)/old.width,cy=(scroll.scrollTop+scroll.clientHeight/2)/old.height;
  zoom=Math.min(4,Math.max(1,z));$('map-viewport').style.width=(zoom*100)+'%';$('zoom-reset').textContent=Math.round(zoom*100)+'%';
  const rect=$('map-viewport').getBoundingClientRect();scroll.scrollLeft=cx*rect.width-scroll.clientWidth/2;scroll.scrollTop=cy*rect.height-scroll.clientHeight/2;
  $('zoom-out').disabled=zoom===1;$('zoom-in').disabled=zoom===4;
}
$('zoom-in').addEventListener('click',()=>setZoom(zoom+.5));$('zoom-out').addEventListener('click',()=>setZoom(zoom-.5));$('zoom-reset').addEventListener('click',()=>setZoom(1));
let oldWidth=0;
const resizeObserver=new ResizeObserver(entries=>{const width=entries[0].contentRect.width;if(Math.abs(width-oldWidth)>.5){oldWidth=width;if(snapshot)showMap(compareMode()?all():filtered());}});
resizeObserver.observe($('map-viewport'));
setZoom(1);reload().then(()=>{if(compareMode())$('explore-heading').scrollIntoView({block:'start'});});
