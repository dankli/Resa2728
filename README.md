# Bonusjakten 27/28

En mobilanpassad, statisk reseguide för SAS EuroBonus vinterresa 20 december 2027 – 10 januari 2028. Fyra resenärer, två Amex 2-för-1 som kalkylantagande. Appen visar det publicerade observationsunderlaget – den söker inte live i SAS och reserverar inga platser.

## Kom igång

- GitHub Pages: **Settings → Pages → Build and deployment → Deploy from a branch → main → /(root) → Save**. Aktivera HTTPS när tillgängligt. Förväntad URL: https://dankli.github.io/Resa2728/
- Lokal utveckling: `python -m http.server 8000`, öppna http://localhost:8000. Ingen npm-installation eller byggprocess behövs.
- Ändringar i main publiceras automatiskt när Pages har aktiverats. Alla resursvägar är relativa, även under en projekt-subpath.
- `npm test` eller `node --test tests/*.test.js` kör kärntesterna (Node 18+).

## Struktur

```text
index.html
styles.css
app.js
geo.js
data.js
guides.js
compare.js
reachability.js
award-routes.json
award-routes.schema.json
map-projection.json
assets/
  world-map.webp
  decor.webp
scripts/
  drive-sync.gs
tests/
  core.test.js
package.json
.nojekyll
README.md
```

- `index.html`: semantisk HTML, responsiv kartvy och filter.
- `app.js`: hash-navigering (#destination/<slug>), presentation, filtrering, sortering och lokal JSON-import.
- `geo.js`: WGS84 Plate Carrée (3600 × 1800), storcirkelinterpolation, exakt datumlinjeklyvning.
- `data.js`: normalisering med Map, senaste observation vinner vid dubbletter på route.id, flygplatskoder normaliseras till versaler.
- `guides.js`: redaktionella vinterguider per IATA, med land, klimat, familjeanpassade aktiviteter och källhänvisningar.
- `compare.js`: ren jämförelselogik för redaktionella badbedömningar, familjekalkyl och konservativ platsevidens.
- `award-routes.json`: publicerad ögonblicksbild enligt schema 1.0, utan personlig poängbalans.
- `assets/`: originalassets från Drive. Baskarta 3600 × 1800; dekor 1774 × 887. Båda renderas exakt 2:1 med SVG viewBox 0 0 3600 1800, utan crop eller offset. Kartdekor kan stängas av.
- `#static-routes-layer`: unika observerade segment i aktuellt urval; `#live-nodes-layer`: unika aktiva flygplatser med koordinater. Rutter utan koordinater finns kvar i listan.
- `tests/`: projektion, datumlinjen, polarfall, deduplicering och grundvalidering.
- `scripts/drive-sync.gs`: valfri serverbaserad Drive → GitHub-synk.

Kartgeometri: Natural Earth 1:110m land polygons (public domain). Illustration och dekorlagret från projektets egna resurser. Cinzel/Lora laddas från Google Fonts, med lokala serif-fallbacks. Den handillustrerade antika kartan är inspiration, inte geografisk baskarta (ingen säker pixelregistrering).

## Data och tolkning

Drive är primär källa för ögonblicksbilder; GitHub innehåller en publik kopia. Det senast publicerade underlaget laddas automatiskt med `fetch` över HTTPS. Lokal import ersätter ögonblicksbilden i minnet, utan uppladdning till GitHub eller Drive. En ny import av samma fil skapar inga dubbletter. Filväljaren har inget accept-attribut. Filimport är reservväg, inte huvudflöde.

Observerat är inte samma sak som bokningsbart nu. Kandidattyp, observationstid, returstatus, kabiner, antal platser och kalkylantaganden kommer från exporten. Regionala delben får aldrig presenteras som en hel resa från Norden. Zonpriser (260k Östafrika, 360k Södra Afrika, 380k Sydostasien) är indikativa planeringsvärden enligt briefen, inte verifierade priser. Exportens sökfönster kan vara snävare än appens övergripande vinterperiod.

## Automatisk synk från Drive (valfri)

1. Skapa ett fristående projekt på https://script.google.com/ och klistra in `scripts/drive-sync.gs`.
2. Skapa en **fine-grained PAT** på GitHub: https://github.com/settings/personal-access-tokens/new. Välj bara detta repo under Repository access, och **Contents: Read and write**. Välj kort giltighetstid och rotera vid behov. Ingen admin- eller workflow-behörighet behövs.
3. I Apps Script **Project Settings → Script properties**:
   - `GITHUB_TOKEN`: din PAT (hemlig; lägg aldrig i repo, webbläsare, logg eller chat).
   - `DRIVE_FOLDER_ID`: ID för mappen **LifeOS/SAS-Jul-2027-Webbkarta** (delen efter /folders/ i Drive-URL).
   - `GITHUB_BRANCH`: `main` (valfri).
4. Kör `syncAwardRoutes` manuellt första gången och godkänn Googles behörighetsdialog. Kontrollera GitHub-commit och Pages-publicering.
5. Under **Triggers** skapar du en tidsbaserad trigger för `syncAwardRoutes`, exempelvis varje timme efter LifeOS-exporten. Om LifeOS-dispatchern redan styr publicering, välj endast en synkväg så att du inte får dubbla jobb. `syncMapAssets` körs manuellt vid ändringar av kartfiler.
6. Skriptet hoppar över identiska filer, stoppar vid ofullständig/demo/misslyckad export och äldre datum, samt använder GitHub-filens SHA som samtidighetsskydd. Det ändrar inte originalfilen i Drive. Första synken kan formatera om JSON.

**OBS: repot och GitHub Pages är publika.** Skriptet använder fältallowlist och tar bort `target.pointsBalance`. Lägg inga bokningskoder, personnamn, privata anteckningar, credentials eller annat känsligt i publicerade fält (även fria textfält som assumptions, tags, source och runId). Script properties är för projektets ägare/redigerare; dela inte projektet med obehöriga. GitHub Pages har ingen privat familjeinloggning här.

## Antigravity

Hämta alltid senaste main före ändringar. Ändra UI-/kartfiler utan att skriva över award-routes.json från äldre lokal kopia. Kör tester och öppna appen via lokal HTTP-server. Skicka kodändringar i egen branch/PR; datasync uppdaterar main oberoende av UI-utveckling.

### Destinationsöversikt

Översikten grupperar filtrerade observationer per destinations-IATA. Varje resmål visas en gång med antal kandidater; välj kortet för alla detaljrutter. Omvända kontrollrutter med egna destinationer visas i en separat utfällbar sektion. Prisindikationen på destinationskortet visas endast vid jämförbart omfång (regionalt delben, långdistansdel eller genomgående). Inga observationer tas bort från exporten.


### Vinterguider och nordisk start

`guides.js` är fristående från export/synk. De åtta aktuella potentiella slutresmålen har reseguider; nya destinationer utan guide får en tydlig platshållare. Land visas med svenskt namn, och resmålens namn kan skilja sig från den faktiska flygplatsens namn. Tidigare hash-länkar fungerar fortfarande. Guiden visas före flygdetaljerna och påverkas inte av filter för kabin eller ruttstatus.

Hotellindikatorer är breda historiska genomsnitt och högsäsongs-/decemberreferenser från respektive källsida, inte priser för julen 2027/28. Omräkningen använder den fasta planeringskursen 10 SEK/USD och två rum. Det är inte en komplett familjebudget, all-inclusive-pris eller garanterat pris på en viss hotellstandard. Safari, transfers, måltider och högtidstillägg kan förändra kostnaden kraftigt. Klimat är säsongsnormer, inte väderprognoser. Varje guide länkar till sina källor.

Utgångspunkt är Norden (GOT prioriteras, även ARN, CPH, OSL, HEL och andra nordiska flygplatser). `nordicStart` kontrollerar första segmentet på observerad utresa mot nordiska länder/flygplatskoder. Avsaknad av nordisk start visas som en saknad anslutning eller okänd start; inga ej observerade segment ritas på kartan. En observerad nordisk start innebär inte att genomgående biljett är bokningsbar. Omvända kontroller är inte hemreseförslag. 


### Jämför resmål

Öppna `#compare` för att jämföra alla potentiella slutresmål i det aktuella underlaget oberoende av flygfiltren. Välj en kortlista, sortera efter badmöjligheter, kalkyl, bonusobservationer eller namn. Nya slutresmål utan guide visas med saknat klimat-/prisunderlag; omvända kontroller ingår inte.

Standardkalkylen använder lika 14 nätter/budgetdagar, två hotellrum (högsäsongs-/decemberreferens från guiden, 10 SEK/USD), 1 000 kr/dag för hela familjens mat och dryck, 500 kr/dag för aktiviteter och lokala transporter samt 0 kr flygreserv och extra tillval. Dessa är redigerbara **schabloner**, inte lokala offerter eller individuellt uppmätta familjekostnader. Safari, lodger, inträden, flygskatter och jul-/nyårstillägg kan kräva stora extra belopp. Välj genomsnitt eller högsäsong, ändra antalet nätter och använd separat tillval per resmål. När flygreserven är noll visas landbudget utan flyg. En flygreserv är en uppskattning, inte ett flygpris. Ingen personlig budget sparas eller skickas.

Platsevidens är antal unika ruttobservationer (inte antal flyg eller sannolikhet): `AVAILABLE_OBSERVED` med sammanhängande award-segment och minst en grupp där både begärda passagerare och observerade platser är >= 4, samt känd kabin på varje segment. Premium+ avser endast Premium/Business/First genom hela den observerade utresan; Business/First visas som delmängd. Separata grupper adderas inte, då de kan dela inventarie. Omvända kontroller, gamla observationer märkta STALE och okända platser räknas inte som fyra. Nordisk start kräver faktiskt observerat första utresesegment från Norden. Genomgående från Norden kräver också rätt kandidatklass; verifierad t/r kräver dessutom observerat hemreseben med fyra platser och retur till ursprunglig flygplats. Inga kontroller av realtidsplatser eller voucher görs.


### Visa bara nåbara resmål

`reachability.js` filtrerar hela appen (karta, filter, destinationsvy och jämförelse). Källexporten bevaras oförändrad. Resmål måste ha en observerad utresa med minst fyra platser i en grupp per award-ben, från en nordisk eller europeisk flygplats. Det får också vara en möjlig kedja av upp till tre observerade ruttposter, med samma flygplats vid byten, 2–72 timmars anslutning och högst sju dygn från start till ankomst. Första avgången ska ligga i exportens utresedatumfönster. Kedjor är inte verifierade genomgående biljetter, och visas med ett representativt ruttalternativ per terminal ruttpost; nordisk start prioriteras. Priser på kedjans sista delben får inte tolkas som hela resans poängpris.

Omvända kontrollrutter, otillgängliga och STALE-markerade observationer, saknade avgångs-/ankomsttider och okänd kapacitet exkluderas. Inga hypotetiska anslutningar ritas. För resmål utan nåbar väg visas inte reseguider eller kalkyler i normalvyn; de finns kvar i koden. Alla världsdelar är möjliga, med en särskild Sydostasien-markering när en destination i regionen tillkommer. Ett nytt resmål utan källbaserad guide visas om det är nåbart, med tydligt saknat guideunderlag. Ingen livekontroll eller ny sökning mot SAS görs i appen.
