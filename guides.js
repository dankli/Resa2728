// Editorial destination guides, independent of the award availability snapshot.
// Hotel benchmarks are published broad-market room averages, not live offers.
export const GUIDE_AS_OF='2026-12-24';
export const SEK_PER_USD=10;
export const GUIDES={
  MBA:{
    name:'Mombasa & Diani Beach',country:'KE',fit:'Strandsemester med möjlighet till safari',temperature:'Ca 32 °C dagtid',duration:'10–14 nätter vid kusten',
    intro:'En varm jul vid Indiska oceanen med palmer, ljusa sandstränder och swahilikultur. Diani söder om Mombasa är ett bra förstaval om bad och resortliv ska dominera; kombinera gärna med ett kort safariäventyr.',
    climate:'Högsommarvärme och varmt hav. December kan fortfarande ge korta regnskurar; januari brukar vara torrare. Normalt omkring 32 °C på dagen. Luftfuktigheten är hög.',
    priceLevel:'Låg–medel',hotel:{averageUsd:51,peakUsd:95,basis:'Mombasa, bred hotellmix',peakLabel:'högsäsong'},
    cost:'Lokala restauranger kan vara prisvärda, medan strandresorter, transfers och safari kan dra upp totalsumman rejält. Räkna med jul-/nyårstillägg och eventuella obligatoriska galamiddagar.',
    food:'Swahilikök med kokos, grillad fisk, kyckling, pilau, biryani och mahamri (kokosbröd). Bra möjligheter att välja milda rätter och etablerade restauranger.',
    activities:['Bada och prova vattensport vid Diani Beach.','Kort guidad snorkeltur till revet när väder och tidvatten tillåter.','Haller Park och Fort Jesus för ett avbrott från poolen.','Safari i Tsavo som separat utflykt med övernattning – inte en snabb strandaktivitet.'],
    stay:'Diani för resortliv och strand; Nyali eller Bamburi om ni vill bo närmare Mombasa. Sök två anslutande rum eller familjesvit, frukost, bra pool och strandläge. Kontrollera faktisk transfer från MBA.',
    nordic:'Sök långdistans från GOT, ARN, CPH, OSL eller HEL till Nairobi, eller andra genomgående vägar till MBA. Kontrollera att alla fyra får plats och att anslutningen till Mombasa verkligen kan utfärdas.',
    sources:[['Hotellstatistik','https://www.budgetyourtrip.com/kenya/mombasa'],['Klimatnormaler (WMO)','https://worldweather.wmo.int/en/city.html?cityId=520'],['Kenyas kust och stränder','https://tourkenya.go.ke/marine-beach-tourism-in-kenya/'],['Swahilikök','https://magicalkenya.com/experience/swahili-dishes/']]
  },
  ZNZ:{
    name:'Zanzibar',country:'TZ',fit:'Tropiskt bad & öliv',temperature:'Ca 31 °C dagtid',duration:'10–14 nätter på ön',
    intro:'En klassisk tropisk vinterresa med turkost vatten, korallrev och lokala kryddor. Ön passar familjen som vill byta av lata pooldagar med kortare utflykter och bra mat.',
    climate:'Varmt och fuktigt med omkring 30–32 °C dagtid. De korta regnen kan dröja kvar i december; januari brukar vara något torrare. Tidvatten påverkar badmöjligheterna, särskilt längs östkusten.',
    priceLevel:'Medel',hotel:{averageUsd:78,peakUsd:146,basis:'Zanzibar, bred hotellmix',peakLabel:'högsäsong'},
    cost:'Lokala restauranger och enklare pensionat är ofta billigare än internationella strandresorter. Budgetera separat för båtturer, transfer, eventuella lokala avgifter och högtidstillägg.',
    food:'Kokosbaserade curryrätter, färsk fisk, räkor, pilau, chapati och kryddor från ön. Restauranger i större strandorter har även internationella och milda alternativ.',
    activities:['Nungwi och Kendwa för strandbad och avkoppling.','Kort snorkel- eller båttur i lugna förhållanden.','Stone Town med historia, restauranger och kryddhandel.','Jozani-skogen med röda colobusapor eller ett besök på en kryddgård.','Kitesurfing i Paje för aktiva tonåringar med lämplig instruktör.'],
    stay:'Nungwi/Kendwa för mer badvänligt strandliv; Paje/Jambiani för kitesurfing och tidvattenlandskap. Välj gärna ett strandhotell med stor pool och två rum; en natt i Stone Town är ett alternativ.',
    nordic:'Sök hela vägen från nordisk flygplats till ZNZ, alternativt via Nairobi eller Dar es Salaam. Resor med färja eller separat flygbiljett behöver egen tidsmarginal.',
    sources:[['Hotellstatistik','https://www.budgetyourtrip.com/hotels/tanzania/zanzibar-148730'],['Tanzanias klimatmyndighet','https://meteo.go.tz/uploads/documents/sw-1758111343-Tanzania%20Climate%20Statement%202024.pdf'],['Zanzibar – officiell destinationsguide','https://www.visittanzania.org/destinations-in-tanzania/zanzibar-island/'],['Mat i Tanzania','https://www.lonelyplanet.com/articles/what-to-eat-and-drink-in-tanzania']]
  },
  DAR:{
    name:'Dar es Salaam',country:'TZ',fit:'Kuststad & utflykter',temperature:'Ca 30–33 °C dagtid',duration:'2–4 nätter, sedan ö eller safari',
    intro:'En livlig kuststad med restauranger, marknader och närliggande öar. Ett bra stopp på väg mot Zanzibar eller safari, men mindre självklart som ren tvåveckors badsemester.',
    climate:'Tropisk kustvärme, fukt och möjlighet till korta regnskurar kring december. Januari är normalt torrare. Varmt både dag och kväll.',
    priceLevel:'Låg–medel',hotel:{averageUsd:53,peakUsd:99,basis:'Dar es Salaam, bred hotellmix',peakLabel:'högsäsong'},
    cost:'Stadshotell och lokala måltider kan vara relativt överkomliga. Restauranger vid havet, strandresorter, chaufför och öutflykter kostar mer. Trafiken kan påverka transferkostnader och tid.',
    food:'Swahilimat med fisk, kokos, pilau, grillat kött och chipsi mayai (potatisomelett). Masaki och Oyster Bay har många internationella restauranger.',
    activities:['Halvdagsutflykt med båt till Bongoyo eller närliggande marinreservat om förhållandena passar.','Nationalmuseum och stadens historia.','Restauranger, shopping och en lugn dag vid hotellpoolen.','Fortsätt till Zanzibar för en längre strandvistelse.'],
    stay:'Masaki/Oyster Bay för restauranger och stadsliv, Mbezi Beach för resortbetonat boende. Prioritera pool och planera flygplats-/färjetransfer med marginal.',
    nordic:'Sök hela vägen till DAR från Norden. Nairobi–Dar es Salaam kan vara ett anslutningsben, men säger inget om tillgången på den interkontinentala resan eller returen.',
    sources:[['Hotellstatistik','https://www.budgetyourtrip.com/hotels/tanzania/dar-es-salaam-160263'],['Tanzanias klimatmyndighet','https://meteo.go.tz/uploads/documents/sw-1758111343-Tanzania%20Climate%20Statement%202024.pdf'],['Dar es Salaam','https://www.visittanzania.org/destinations-in-tanzania/dar-es-salaam-city/'],['Marinreservat','https://www.visittanzania.org/destinations-in-tanzania/dar-es-salaam-marine-reserve/'],['Mat i Tanzania','https://www.lonelyplanet.com/articles/what-to-eat-and-drink-in-tanzania']]
  },
  JRO:{
    name:'Arusha & Kilimanjaro',country:'TZ',fit:'Safari & natur',temperature:'Varma dagar, svalare kvällar',duration:'3–5 nätter safari, därefter strand',
    intro:'Kilimanjaro International är inkörsporten till Arusha och norra Tanzanias safariparker. Ett minnesvärt äventyr för tonåringar, men inte en strandsemester i sig.',
    climate:'Arusha ligger på höglandet och har betydligt svalare morgnar och kvällar än kusten. December kan ge regnskurar; januari brukar bli torrare. Vädret varierar med höjd och park.',
    priceLevel:'Högt för safari',hotel:{averageUsd:57,peakUsd:106,basis:'Arusha stad, inte safarilodger',peakLabel:'högsäsong'},
    cost:'Stadshotellet är bara en liten del av safaribudgeten. Parkavgifter, privat guide, fyrhjulsdrift, måltider och lodge kan göra safari avsevärt dyrare. Be om familjepris inklusive samtliga avgifter.',
    food:'Ugali, grillat kött, kokos- och grönsaksrätter, chipsi mayai samt internationella menyer på lodger. Fullpension är ett praktiskt val under safari.',
    activities:['Arusha National Park för en första safaridag.','Tarangire och Ngorongoro på en planerad flerdagarssafari.','Utsikt mot Kilimanjaro när molnen lättar.','Avsluta med pool och strand på Zanzibar eller Kenyas kust.'],
    stay:'En natt i Arusha före safari, sedan lodger eller tältläger med familjerum och fullpension. Undvik att försöka göra alla parker som dagsturer från samma stadshotell.',
    nordic:'Sök nordisk avgång till JRO eller via Nairobi. Låt safari och vidareflyg få egna realistiska tidsmarginaler. Kilimanjaro-flygplatsen ligger utanför Arusha.',
    sources:[['Hotellstatistik för Arusha','https://www.budgetyourtrip.com/hotels/kenya/arusha-161325'],['Klimat i Tanzania','https://www.visittanzania.org/tanzania-fast-facts/climate/'],['Arusha National Park','https://www.visittanzania.org/destinations-in-tanzania/arusha-national-park/'],['Mat i Tanzania','https://www.lonelyplanet.com/articles/what-to-eat-and-drink-in-tanzania']]
  },
  NBO:{
    name:'Nairobi',country:'KE',fit:'Storstad & safari',temperature:'Milt varmt höglandsklimat',duration:'2–4 nätter före strand eller safari',
    intro:'I Nairobi möts modern storstad, caféer och vilda djur. Perfekt som ett par upplevelserika dagar på väg mot Indiska oceanen – särskilt om bonusflygen går via NBO.',
    climate:'Höglandsklimat med varma, ofta runt 25 °C milda dagar och kyligare kvällar. December kan ge de sista korta regnen; januari är ofta torrare. Inte tropisk strandvärme.',
    priceLevel:'Låg–medel',hotel:{averageUsd:47,peakUsd:88,basis:'Nairobi, bred hotellmix',peakLabel:'högsäsong'},
    cost:'Bra spridning mellan enklare hotell och exklusiva internationella kedjor. Safari och guidade naturbesök tillkommer; be om pris för fyra inklusive entréer och transport.',
    food:'Nyama choma (grillat kött), ugali, chapati och samosas. Nairobi har dessutom ett brett utbud av moderna caféer, indiska och internationella restauranger.',
    activities:['Halv- eller heldagssafari i Nairobi National Park.','Giraffe Centre och naturupplevelser.','Museum, shopping och caféer i Westlands.','Vidare till Diani, Mombasa eller Zanzibar för bad.'],
    stay:'Karen om ni vill ha grönare miljö nära flera besöksmål, Westlands för restauranger och shopping. Välj hotell med pool och ordnad transport snarare än att förlita er på korta avstånd i trafiken.',
    nordic:'Sök från GOT, ARN, CPH, OSL och HEL med olika europeiska hubbar. I underlaget kan en resa börja i Paris; den nordiska anslutningen måste kontrolleras separat.',
    sources:[['Hotellstatistik','https://www.budgetyourtrip.com/hotels/kenya/nairobi-184745'],['Klimatnormaler','https://www.timeanddate.com/weather/kenya/nairobi/climate'],['Nairobi National Park','https://tic.magicalkenya.com/listing/nairobi-national-park/'],['Kenya Tourism Board – Nairobi','https://magicalkenya.com/wp-content/uploads/2024/10/48HoursInNairobiBrochure.pdf']]
  },
  VFA:{
    name:'Victoriafallen',country:'ZW',fit:'Natur & äventyr',temperature:'Varmt, ca 25–35 °C',duration:'3–4 nätter',
    intro:'Ett av Afrikas stora naturäventyr med vattenfallen, Zambezi och djurliv. Passar som en spektakulär delresa före eller efter en längre strandvistelse.',
    climate:'December–januari ligger i den varma regnperioden. Växlande sol och kraftiga skurar är möjliga. Vattenflödet brukar stiga under perioden, men når normalt sitt maximum senare på våren.',
    priceLevel:'Högt',hotel:{averageUsd:210,peakUsd:260,basis:'Victoria Falls, Expedia – hotellstatistik',peakLabel:'december'},
    cost:'Hotell och lodger ligger relativt högt, och guidade aktiviteter, nationalparksentré och transporter kan bli en stor del av budgeten. Prioritera några välvalda upplevelser.',
    food:'Sadza (majsgröt), grytor, grillat kött och flodfisk; hotell och restauranger i turistområdet har ofta internationella menyer.',
    activities:['Guidad promenad längs Victoriafallen på Zimbabwes sida.','Solnedgångstur på Zambezi med etablerad arrangör.','Safari i Zambezi National Park.','Lugn dag vid lodgens pool mellan upplevelserna.'],
    stay:'Victoria Falls town för restauranger och nära fallen; en riverside-lodge för naturkänsla. Två rum eller familjesvit med pool. Undvik att bygga hela tvåveckorsresan på detta relativt kostsamma stopp.',
    nordic:'Sök hela vägen från Norden till VFA via ett tillgängligt nav, till exempel Nairobi om ruttunderlaget visar det. Kontrollera separata lokala transporter och gräns-/inreseregler om ni kombinerar med Zambia.',
    sources:[['Hotellstatistik, Expedia','https://www.expedia.com/Victoria-Falls-Hotels.d3699.Travel-Guide-Hotels'],['ZimParks – vattenfallens årstidsvariation','https://www.zimparks.org.zw/wp-content/uploads/2024/07/Zambezi-Victoria-Falls-GMP_April_2024-Final.pdf'],['Natur och utflykter','https://www.wetlandscop15.gov.zw/service/field-trips-and-excursions/'],['Destinationsguide','https://www.flyairlink.com/en-zm/explore/zimbabwe/victoria-falls']]
  },
  MRU:{
    name:'Mauritius',country:'MU',fit:'Resortliv, strand & natur',temperature:'Ca 28–33 °C vid kusten',duration:'10–14 nätter',
    intro:'En grön tropisk ö med laguner, berg, vattenfall och en spännande mix av matkulturer. En stark kandidat för en längre familjesemester, om väderrisken och priset är acceptabla.',
    climate:'Varmt och fuktigt sommarväder i december–januari, med tropiska skurar. Perioden ligger i den officiella cyklonsäsongen (november till mitten av maj); det är en säsongsrisk, inte en prognos för resan.',
    priceLevel:'Medel–högt',hotel:{averageUsd:113,peakUsd:211,basis:'Mauritius, bred hotellmix på ön',peakLabel:'högsäsong'},
    cost:'Semesterlägenheter och lokala restauranger kan hålla nere kostnaden. Strandresorter med halvpension, familjesviter och jul-/nyårspaket kan ligga betydligt över jämförelsepriset.',
    food:'Kreolska curryrätter, dholl puri, biryani, kinesiska nudelrätter och fisk. Många milda och internationella alternativ – särskilt bra för en familj med olika smak.',
    activities:['Strand- och lagunbad vid Flic en Flac eller på nordkusten.','Kort snorkeltur i lugnt väder.','Chamarel och utsikter över Black River Gorges.','Grand Baie för restauranger och shopping, Port Louis för mat och stadsliv.'],
    stay:'Flic en Flac på västkusten för strand och restauranger, Grand Baie för mer liv eller Belle Mare för resort. Boka gärna flexibelt, med pool och två rum eller lägenhet.',
    nordic:'Sök genomgående alternativ till MRU från nordiska flygplatser; Nairobi–Mauritius är bara ett av möjliga delben. Flygplatsen ligger på sydöstra ön, inte i Port Louis.',
    sources:[['Hotellstatistik','https://www.budgetyourtrip.com/hotels/mauritius-MU'],['Mauritius meteorologiska tjänst','https://metservice.intnet.mu/climate-services/climate-of-mauritius.php'],['Officiell cyklonsäsong','https://metservice.intnet.mu/pdfs/technical-note-on-cyclone-season.pdf'],['Mauritius – väder','https://mauritiusnow.com/mauritius-weather/'],['Mauritisk matkultur','https://mauritiusnow.com/blog/things-to-do/mauritian-food/']]
  },
  DSS:{
    name:'Dakar & Petite Côte',country:'SN',fit:'Torr vintervärme & strand',temperature:'Ca 25–27 °C dagtid i Dakar',duration:'7–14 nätter vid kusten',
    intro:'Ett annorlunda julalternativ med atlantiska stränder, senegalesisk matkultur och torr vinterluft. Flygplats DSS vid Diass är inkörsporten till både Dakar och badorterna på Petite Côte.',
    climate:'December och januari är normalt torra och relativt behagligt varma. Dakar har ungefär 25–27 °C dagtid; kvällar och Atlantbad kan kännas svalare än vid Indiska oceanen. Torra dammiga vindar kan förekomma.',
    priceLevel:'Medel',hotel:{averageUsd:66,peakUsd:123,basis:'Senegal, landsgenomsnitt – inte Saly-specifikt',peakLabel:'högsäsong'},
    cost:'Lokala måltider och enklare hotell kan vara prisvärda jämfört med nordiska priser. Resorter, privata transfers och aktiviteter bör prissättas separat. Hotellindikatorn gäller hela landet, inte strandsorterna.',
    food:'Ceebu jën (ris och fisk), yassa med citron och lök, mafé med jordnötssås samt bissap. Beställ mildare varianter vid behov; välj etablerade restauranger.',
    activities:['Bada och koppla av vid Saly eller Pointe Sarène.','Somone-lagunen med natur och fågelupplevelser.','Bandia-reservatet som guidad naturutflykt.','Dakar och Gorée för historia, mat och stadsliv.'],
    stay:'Saly för resorter, pool och restauranger; Somone för ett lugnare läge eller Pointe Sarène för resortsemester. Kombinera eventuellt med två nätter i Dakar.',
    nordic:'Sök från Norden till Dakar/DSS via lämpligt europeiskt nav. Underlaget innehåller Lissabon–Dakar; tillgång från Norden och retur måste hittas och verifieras.',
    sources:[['Hotellstatistik, Senegal','https://www.budgetyourtrip.com/hotels/senegal-SN'],['Klimatnormaler Dakar (WMO)','https://worldweather.wmo.int/en/city.html?cityId=244'],['Petite Côte – Senegals turistministerium','https://mcat.gouv.sn/service/small-coast-and-the-center/'],['Senegalesisk gastronomi','https://ambsenegal.qa/en/senegal/gastronomie']]
  }
};
export const guideFor=code=>GUIDES[String(code??'').trim().toUpperCase()]||null;
export function hotelBudgetSek(guide,rooms=2,sekPerUsd=SEK_PER_USD){
  if(!guide?.hotel)return null;
  return {average:Math.round(guide.hotel.averageUsd*rooms*sekPerUsd),peak:Math.round(guide.hotel.peakUsd*rooms*sekPerUsd)};
}
