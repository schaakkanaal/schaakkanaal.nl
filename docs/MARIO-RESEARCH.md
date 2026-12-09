# Mario-migratie — onderzoeksdossier

Laatst bijgewerkt: 2026-12-09

Actuele conclusie: zie onderaan **Doorbraak — 9 december 2026**. De eerdere stappen zijn historisch onderzoek.

## Doel

De bestaande Mario-bot betrouwbaar integreren in CommunityBots met:
- Maia 3
- Stockfish-verificatie
- ACAS Fusion
- Mario's eigen openingsboek

Bestaande bots, schaakborden, analysepagina en Stockfish Lite/NNUE-functionaliteit moeten beschermd blijven.

## Projectlocaties

- Werkende POC: `/var/www/acas-mario/`
- CommunityBots-project: `/home/dimitriokkerse/mario-site/`
- CommunityBots-bestand: `/home/dimitriokkerse/mario-site/dimitribot2.js`
- Website-repository werkmap: `~/schaakkanaal.nl`

## Bewezen uitgangssituatie

### Werkende POC

Bestand: `/var/www/acas-mario/acas-mario.js`

Relevante code:
```js
const ACAS_BASE = './assets/engines/Fusion/';
engine = new Worker(ACAS_BASE+'fusionWorker.js',{type:'module'});
```

De POC gebruikt dus de lokale `fusionWorker.js` als module-worker.

Aanwezige POC-onderdelen omvatten onder meer:
- `assets/engines/Fusion/fusionWorker.js`
- `assets/engines/Fusion/fusionEngine.js`
- `assets/engines/Fusion/stockfish.js`
- Maia 3-bestanden onder `assets/engines/Maia3/`
- `assets/engines/maiaEvaluation.js`

POC-versieconstante: `ACAS-MARIO-POC-20261202-1`

### CommunityBots

Bestand: `/home/dimitriokkerse/mario-site/dimitribot2.js`

Workerconfiguratie:
```js
const MARIO_ACAS_WORKER_URL = new URL(
  "/acas-mario/assets/engines/Fusion/fusionWorker.js",
  document.baseURI
);
marioWorker = new Worker(MARIO_ACAS_WORKER_URL, { type: "module" });
```

### Bereikbaarheidstest — 2026-12-04

Uitgevoerd met een uitsluitend lezende `curl`-aanvraag:

| Host | Pad | HTTP-resultaat |
|---|---|---:|
| `api.schaakkanaal.nl` | `/acas-mario/assets/engines/Fusion/fusionWorker.js` | 200 |
| `schaakkanaal.nl` | `/acas-mario/assets/engines/Fusion/fusionWorker.js` | 404 |

Dit is een **bewezen** verschil: het workerbestand is via het API-domein bereikbaar, maar niet via het hoofddomein.

## Belangrijke aanwijzing

CommunityBots draait op het hoofddomein en de root-relatieve worker-URL wordt daardoor op dat hoofddomein opgevraagd. De gecontroleerde URL geeft daar 404. Dit is een sterke, concrete kandidaat voor de gemelde workerstartfout.

Dit bewijst nog niet dat dit de enige foutoorzaak is. Ook moet een eventuele oplossing rekening houden met de browserbeveiliging voor module-workers: een worker moet aan de vereiste origin-beperkingen voldoen. Niet zonder test simpelweg een cross-origin API-URL in `new Worker()` zetten.

## Eerdere gemelde projectstatus (nog niet opnieuw onafhankelijk getest in deze sessie)

- POC-combinatie Maia 3 + Stockfish-verificatie + ACAS Fusion werkte eerder.
- Mario's openingsboek in CommunityBots bevatte 41.062 stellingen en 97.069 zetten.
- CommunityBots gaf: `ACAS Fusion kon niet worden gestart. Onbekende workerfout`.
- Een ontbrekend `maiaEvaluation.js` was eerder hersteld.
- POC gebruikt een vastgepinde/originele ACAS-worker; CommunityBots heeft een eigen integratie.

## Beschermingsafspraken

- Eerst uitsluitend lezen en vergelijken.
- Geen VPS-bestanden, Nginx-configuratie of live website wijzigen zonder expliciete afstemming.
- Dimitri-bot, Flippo-bot, schaakborden, analysepagina en Stockfish Lite/NNUE-functionaliteit ongemoeid laten.
- Kleine, controleerbare stappen.
- Alleen conclusies als bewezen markeren wanneer ze daadwerkelijk zijn gecontroleerd.
- Geen geheimen, wachtwoorden of privésleutels in dit dossier opnemen.

## Volgende stap

Lees uitsluitend de relevante Nginx-configuratie voor `schaakkanaal.nl` en `api.schaakkanaal.nl` om vast te stellen hoe `/acas-mario/` wordt geserveerd en of een veilige same-origin oplossing mogelijk is. Nog niets wijzigen.

## Statuslabels

- **Bewezen** — direct uit code of een uitgevoerde test vastgesteld.
- **Aanwijzing** — plausibele verklaring die nog verder getest moet worden.
- **Onbekend** — nog niet onderzocht of onvoldoende gegevens.


## Nginx-inspectie — 2026-12-04

Dimitri voerde een alleen-lezende grep uit op:
`/etc/nginx/sites-enabled/` en `/etc/nginx/conf.d/`.

De screenshot toont treffers in `/etc/nginx/sites-enabled/default`:
- Rond regel 115 staat `server_name api.schaakkanaal.nl;`
- Rond regel 203 staat:
  ```nginx
  location ^~ /acas-mario/ {
      alias /var/www/acas-mario/;
      index index.html;
      add_header Access-Control-Allow-Origin "https://schaakkanaal.nl" always;
  }
  ```
- Rond regel 225 staat een HTTP-serverblok voor `api.schaakkanaal.nl` dat `return 404;` gebruikt.

Dit ondersteunt dat de POC-route via de API-host naar de map `/var/www/acas-mario/` wordt verwezen. De screenshot toont niet de volledige omliggende serverblokken en bewijst niet of er elders een vergelijkbare route op het hoofddomein bestaat.

**Belangrijk:** de CORS-header staat ingesteld voor de origin `https://schaakkanaal.nl`, maar dat betekent niet automatisch dat een module-worker vanaf een andere origin gestart mag worden. Een worker-URL met dezelfde origin als de CommunityBots-pagina blijft de veiligste onderzoekslijn.

## Bijgewerkte volgende stap

Lees de volledige relevante Nginx-configuratie rond de getoonde regels (bijvoorbeeld `sed -n '95,230p' /etc/nginx/sites-enabled/default`) om de serverblokken en locatie van de alias exact vast te stellen. Zoek daarna alleen-lezen waar het HTTPS-serverblok van `schaakkanaal.nl` staat en of daar al een route bestaat. Geen configuratie wijzigen of Nginx herladen.


## Volledige API-Nginx-serverconfiguratie — 2026-12-04

Dimitri heeft de regels 95–230 van `/etc/nginx/sites-enabled/default` uitgelezen.

Bevestigd in het HTTPS-serverblok van `api.schaakkanaal.nl`:
- `root /var/www/html;`
- `server_name api.schaakkanaal.nl;`
- `location /` gebruikt `try_files $uri $uri/ =404;`
- `location /stockfish-full/` heeft een alias naar `/var/www/stockfish-full/` en CORS-headers voor `https://schaakkanaal.nl`.
- API-proxyroutes bestaan onder meer voor `/api/`, `/move` en `/stats/`.
- De Mario-route is:
  ```nginx
  location ^~ /acas-mario/ {
      alias /var/www/acas-mario/;
      index index.html;
      add_header Access-Control-Allow-Origin "https://schaakkanaal.nl" always;
  }
  ```
- Het getoonde HTTP-serverblok voor `api.schaakkanaal.nl` stuurt HTTPS-verkeer af via Certbot-redirect en bevat verder `return 404;`.

De uitgelezen regels tonen het API-serverblok. Ze tonen niet de configuratie van het HTTPS-serverblok voor `schaakkanaal.nl`; dat moet nog apart worden gevonden.

## Volgende stap — hoofddomeinconfiguratie

Zoek alleen-lezen naar het serverblok voor `schaakkanaal.nl` in de ingeschakelde Nginx-configuratie, inclusief de bijbehorende bestandsnaam en regelnummers. Geen wijzigingen.


## Zoekactie naar hoofddomein — 2026-12-04

Dimitri zocht in `/etc/nginx/sites-enabled/` naar de exacte tekst `server_name schaakkanaal.nl`; dit gaf geen resultaat.

Een ruimere zoekactie naar `schaakkanaal.nl` vond alleen vermeldingen in `/etc/nginx/sites-enabled/default`:
- `server_name api.schaakkanaal.nl;`
- CORS-headers met origin `https://schaakkanaal.nl`
- Certificaatpaden voor `api.schaakkanaal.nl`
- HTTP-redirect/serverblok voor `api.schaakkanaal.nl`

**Conclusie:** in de doorzochte map is geen expliciete `server_name schaakkanaal.nl` gevonden. Dit bewijst niet dat de hoofdwebsite niet door Nginx wordt geserveerd; mogelijk staat de configuratie elders, gebruikt ze een andere naam/notatie, of is de site anders ingericht.

## Volgende stap

Bekijk alleen de inhoud van `/etc/nginx/sites-enabled/` met `ls -la` om vast te stellen welke configuratiebestanden of symlinks actief zijn. Nog geen wijzigingen.


## Actieve Nginx-sites — 2026-12-04

Dimitri voerde `ls -la /etc/nginx/sites-enabled/` uit.

Resultaat toont:
- Alleen de symlink `default -> /etc/nginx/sites-available/default`.
- Geen andere bestanden of symlinks in `sites-enabled`.

In combinatie met de eerdere zoekactie is bevestigd dat de enige ingeschakelde Nginx-site de configuratie `default` is, en dat daarin de zichtbare servernaam `api.schaakkanaal.nl` is. De eerdere zoekactie vond geen expliciete `server_name schaakkanaal.nl`.

Nog niet vastgesteld hoe het hoofddomein `schaakkanaal.nl` wordt afgehandeld. Niet aannemen dat Nginx het hoofddomein serveert of dat er geen andere proxy/CDN/webserver tussen zit.

## Volgende stap

Lees de volledige inhoud van `/etc/nginx/sites-available/default` om te controleren of de eerder bekeken regels alle relevante serverblokken omvatten. Nog geen wijzigingen.


## Volledige Nginx-configuratie — 2026-12-04

Dimitri heeft `sudo cat /etc/nginx/sites-available/default` uitgelezen. De volledige actieve configuratie bevat drie serverblokken:

1. HTTP default-server op poort 80:
   - `listen 80 default_server;`
   - `server_name _;`
   - `root /var/www/html;`
   - `location /` gebruikt `try_files $uri $uri/ =404;`

2. HTTPS-server voor `api.schaakkanaal.nl`:
   - `root /var/www/html;`
   - `server_name api.schaakkanaal.nl;`
   - `location /` gebruikt `try_files $uri $uri/ =404;`
   - bestaande proxy-routes voor `/api/`, `/move`, `/stats/`
   - `/stockfish-full/` alias naar `/var/www/stockfish-full/`
   - `/acas-mario/` alias naar `/var/www/acas-mario/`
   - TLS-certificaatpaden voor `api.schaakkanaal.nl`

3. HTTP-server voor `api.schaakkanaal.nl`:
   - Certbot-redirectvoorwaarde naar HTTPS
   - `return 404;` als fallback

Er is geen HTTPS-serverblok met `server_name schaakkanaal.nl` in dit volledige bestand. De enige ingeschakelde site is de symlink `default`.

**Conclusie:** deze Nginx-configuratie bedient expliciet het API-domein en een algemene HTTP-defaultserver, maar toont geen expliciete virtuele host voor het hoofddomein. We weten daarom nog niet of het hoofddomein via een andere infrastructuur/CDN/proxy wordt bediend, of dat het via een andere route bij deze VPS aankomt. Niet aannemen dat de hoofdwebsite door dit Nginx-bestand wordt geserveerd.

## Volgende stap

Vergelijk uitsluitend de HTTP-responsheaders van `https://schaakkanaal.nl/` en `https://api.schaakkanaal.nl/` met `curl -sSI` om aanwijzingen te krijgen over de afhandeling van beide hosts. Dit is alleen-lezen. Geen configuratie aanpassen.


## Domeinvergelijking en waarschijnlijke hoofdoorzaak — 2026-12-04

Dimitri voerde `curl -sSI` uit op beide domeinen.

Waargenomen headers:
- `https://schaakkanaal.nl/` → HTTP/2 200, `server: GitHub.com`. Dit bevestigt dat de hoofdpagina via GitHub Pages wordt geleverd.
- `https://api.schaakkanaal.nl/` → HTTP/1.1 200, `Server: nginx/1.24.0 (Ubuntu)`. Dit bevestigt dat het API-domein via Nginx op de VPS wordt geleverd.

Eerder vastgesteld:
- `https://api.schaakkanaal.nl/acas-mario/assets/engines/Fusion/fusionWorker.js` → HTTP 200.
- `https://schaakkanaal.nl/acas-mario/assets/engines/Fusion/fusionWorker.js` → HTTP 404.
- In `/home/dimitriokkerse/mario-site/dimitribot2.js` wordt de worker-URL momenteel opgebouwd met:
  ```js
  const MARIO_ACAS_WORKER_URL = new URL(
      "/acas-mario/assets/engines/Fusion/fusionWorker.js",
      document.baseURI
  );
  ```

**Sterke werkhypothese:** op CommunityBots (hoofddomein) resolveert deze relatieve-basis-URL naar `https://schaakkanaal.nl/acas-mario/assets/engines/Fusion/fusionWorker.js`, waar de worker 404 geeft. De werkende testomgeving gebruikt daarentegen het API-domein, waar het bestand 200 geeft. Dit verklaart waarschijnlijk de fout bij het starten van ACAS Fusion.

**Belangrijke browserbeperking:** module-workers moeten same-origin met het document zijn. Alleen de URL in de code veranderen naar `https://api.schaakkanaal.nl/...` is daarom niet zonder meer een geldige oplossing; een cross-origin module-worker kan door de browser worden geweigerd. CORS-headers maken dat niet automatisch toegestaan.

## Nog te onderzoeken vóór een wijziging

1. Controleer in de browserconsole/netwerklog van CommunityBots de exacte worker-request en foutmelding, zodat de feitelijke URL en browserblokkade bevestigd zijn.
2. Onderzoek een same-origin manier om de worker en alle bijbehorende module-imports te leveren vanaf `schaakkanaal.nl`. Omdat de site via GitHub Pages draait, kan Nginx op de VPS niet zomaar een route op dat hoofddomein toevoegen. Mogelijke architectuurkeuzes moeten eerst worden onderzocht.
3. Behoud de testpagina op `api.schaakkanaal.nl/acas-mario/` als bewezen referentie.
4. Geen code, GitHub Pages-instellingen, Nginx-configuratie of live bestanden wijzigen totdat de oplossing en impact duidelijk zijn.


## ACAS-worker importketen — 2026-12-04

Dimitri heeft op de VPS de imports in `/var/www/acas-mario/assets/engines/Fusion/fusionWorker.js` gecontroleerd.

Gevonden regels:
```js
import FusionEngine from './FusionEngine.js';
...
new URL(import.meta.url)
```

Dit bevestigt dat de worker ten minste een directe relatieve module-afhankelijkheid heeft: `FusionEngine.js` in dezelfde map. De code gebruikt daarnaast de eigen module-URL als basis voor een URL-constructie.

Nog niet vastgesteld:
- Welke verdere imports `FusionEngine.js` heeft.
- Of en hoe WASM-bestanden of andere assets worden geladen.
- Of de browserfout in CommunityBots uitsluitend door de 404 van de worker komt of ook door een volgende ontbrekende afhankelijkheid.

Volgende alleen-lezen stap: inspecteer de imports en URL/WASM-verwijzingen in `/var/www/acas-mario/assets/engines/Fusion/FusionEngine.js`. Geen wijzigingen.


## Correctie bestandsnaam FusionEngine — 2026-12-04

De worker-import die Dimitri eerder liet zien is exact:
```js
import FusionEngine from './fusionEngine.js';
```

De daaropvolgende grep-opdracht zocht per ongeluk naar `FusionEngine.js` met een hoofdletter F en gaf daarom `No such file or directory`. Linux-bestandssystemen zijn hoofdlettergevoelig. Dit resultaat bewijst dus niet dat de dependency ontbreekt; de zoekopdracht gebruikte een andere bestandsnaam.

Volgende stap: controleer met `ls -la` welke exacte bestandsnaam in de Fusion-map staat, of zoek met de correcte kleine f. Alleen lezen.


## FusionEngine.js succesvol gevonden — 2026-12-04

Na correctie van de hoofdlettergevoelige bestandsnaam heeft Dimitri de juiste file uitgelezen:
`/var/www/acas-mario/assets/engines/Fusion/fusionEngine.js`.

De grep-uitvoer toont deze imports:
```js
import { Chess } from '../libraries/chessjs/chess.js';
import Stockfish from './stockfish.js';
import { defaultOptions, optionLines, setOption } from './options.js';
import { readPosition, readGo, readInfo } from './protocol.js';
import { blendMoves, objectiveRoot } from './blend.js';
import { moveFeatures } from './personality.js';
import { createSeed, individualStyle, isValidated } from './identity.js';
```
Verder toont de uitvoer een dynamische import:
```js
import('./Neural/neural.js')
```

Dit is de zichtbare directe afhankelijkhedenlijst van FusionEngine. De grep-opdracht zocht ook naar `.wasm`, maar in de getoonde uitvoer staat geen WASM-verwijzing. Dat sluit indirecte of anders opgebouwde WASM-/assetlading niet uit.

Volgende stap: inventariseer de bestanden en submappen in de Fusion-map, zodat we de daadwerkelijke aanwezigheid en hoofdletterspelling van deze afhankelijkheden kunnen controleren. Alleen lezen.


## Inventarisatie Fusion-map — 2026-12-04

Dimitri heeft alle gewone bestanden tot maximaal twee mapniveaus onder `/var/www/acas-mario/assets/engines/Fusion` opgesomd.

Aanwezig volgens de uitvoer:
- `fusionWorker.js`
- `fusionEngine.js`
- `stockfish.js`
- `options.js`
- `identity.js`
- `blend.js`
- `personality.js`
- `protocol.js`
- `README.md`
- Submap `Neural/` met:
  - `maia_rapid.onnx`
  - `meangirl.onnx`
  - `neural.js`

Dit bevestigt dat de directe Fusion-modules en de Neural-bestanden die in de inventaris vallen aanwezig zijn in de testomgeving. De inventarisatie bewijst nog niet dat de imports onderling correct laden of dat alle bestanden op de CommunityBots-origin beschikbaar zijn.

Let op: `fusionEngine.js` importeert ook `../libraries/chessjs/chess.js`. Dit pad ligt buiten de doorzochte Fusion-map en is dus niet door deze `find`-opdracht gecontroleerd.

Volgende kleine stap: lees alleen de import-/URL-/fetch-verwijzingen in `Neural/neural.js` om te bepalen of er nog externe afhankelijkheden zijn. Geen wijzigingen.


## Neural-module import — 2026-12-04

Dimitri heeft de verwijzingen in `/var/www/acas-mario/assets/engines/Fusion/Neural/neural.js` gecontroleerd.

De getoonde uitvoer bevat één import:
```js
import MaiaEngine from '../../../Maia3/maiaEngine.js';
```

Vanaf de map `/assets/engines/Fusion/Neural/` verwijst dit relatieve pad naar `/assets/Maia3/maiaEngine.js` (drie niveaus omhoog naar `/assets`, daarna `Maia3/maiaEngine.js`).

Dit is een belangrijke dependency buiten de Fusion-map. De eerdere inventarisatie van alleen `/assets/engines/Fusion/` heeft deze Maia3-map dus niet meegenomen. De grep-uitvoer toont geen andere imports, URL-, fetch-, ONNX- of WASM-verwijzingen in `neural.js` die aan het zoekpatroon voldoen; dit sluit andere dynamische of indirecte laadmechanismen niet volledig uit.

Volgende stap: controleer alleen-lezen of het doelbestand `/var/www/acas-mario/assets/Maia3/maiaEngine.js` bestaat. Geen wijzigingen.


## Concrete relatieve-pad-afwijking Maia3 — 2026-12-04

De VPS-uitvoer van Dimitri toont:
- Import in `/var/www/acas-mario/assets/engines/Fusion/Neural/neural.js`:
  `../../../Maia3/maiaEngine.js`
- Bestand werkelijk aanwezig op:
  `/var/www/acas-mario/assets/engines/Maia3/maiaEngine.js`

Resolutie vanaf `/assets/engines/Fusion/Neural/`:
- `../../../Maia3/maiaEngine.js` wijst naar `/assets/Maia3/maiaEngine.js` (niet de gevonden locatie).
- `../../Maia3/maiaEngine.js` zou wijzen naar `/assets/engines/Maia3/maiaEngine.js`.

Dit is een concrete relatieve-pad-mismatch in de huidige testomgevingbestanden. Nog niet bewezen is of deze dynamische import daadwerkelijk wordt uitgevoerd tijdens het starten van ACAS in CommunityBots, of dat deze mismatch de gemelde workerfout veroorzaakt. Er is niets aangepast.

Volgende stap: inspecteer alleen-lezen de context rond de dynamische import in `fusionEngine.js` om te bepalen wanneer `Neural/neural.js` wordt geladen. Daarna vergelijken we de overeenkomstige bestanden van de werkende testpagina en CommunityBots.


## Context dynamische Neural-import en padcorrectie — 2026-12-04

Dimitri liet regels 15–45 van `/var/www/acas-mario/assets/engines/Fusion/fusionEngine.js` zien. De constructor start direct:
```js
this.neural = import('./Neural/neural.js').then(async ({ default: Neural }) => {
    if(this.closed) return null;
    const neural = new Neural(message => this.report(message));
    this.neuralEngine = neural;
    await neural.ready;
    return neural;
}).catch(error => {
    this.neuralError = error;
    this.report(`Maia 3 initialization unavailable; suggestions paused: ${error.message}`);
    return null;
});
```
Daarmee is vastgesteld dat de dynamische Neural-import bij initialisatie van FusionEngine wordt gestart. Een fout in de daaropvolgende Maia-import wordt opgevangen en gerapporteerd; op basis van dit fragment alleen is niet bewezen dat dit de worker-start zelf afbreekt.

### Correctie relatieve padberekening
Eerdere dossiernotitie noemde het verwachte pad verkeerd. Vanuit `/assets/engines/Fusion/Neural/neural.js`:
- `../../../Maia3/maiaEngine.js` resolveert naar `/assets/Maia3/maiaEngine.js`.
- Het aangetroffen bestand staat op `/assets/engines/Maia3/maiaEngine.js`.
- Het relatieve pad dat naar het aangetroffen bestand resolveert is `../../Maia3/maiaEngine.js`.

De mismatch is reëel in de getoonde bestanden. Niet aanpassen tijdens deze onderzoeksfase.



## GitHub-integratiecheck en herstelplan — 2026-12-04

Herinspectie van de actuele `main`-branch (niet de oudere VPS-kopie) leverde op:
- CommunityBots gebruikt `/assets/engines/Fusion/fusionWorker-cdn.js`, een same-origin wrapper die daarna de vastgepinde upstream ACAS-worker via jsDelivr importeert.
- De lokale `/assets/engines/Fusion/fusionWorker.js` en de volledige lokale afhankelijkheden zijn aanwezig in de repository.
- De lokale Fusion-keten heeft correcte paden: `fusionEngine.js` importeert `../libraries/chessjs/chess.js`; `stockfish.js` maakt de Stockfish-worker via `../stockfish-18-lite-single/`; `Neural/neural.js` importeert `../../Maia3/maiaEngine.js`; MaiaEngine verwijst naar het lokale Maia3-model via `new URL('./model/maia3_simplified.onnx', import.meta.url)`.
- De Mario-tegel in `communitybots.html` staat verborgen met het HTML-attribuut `hidden`; er is geen JavaScript dat die tegel vanzelf weer zichtbaar maakt.
- De scriptcacheversie in de HTML (`2.3.43`) loopt achter op de footer (`2.3.45`).
- De bestaande Mario CI-workflow verwachtte nog versie `2.3.43` en de lokale worker, terwijl main inmiddels de CDN-wrapper gebruikte. De controle was dus niet meer in lijn met de actuele integratie.

Op basis hiervan is een gecontroleerde herstelbranch aangemaakt: `mario-live-restore-20261204`. Voorgestelde wijziging op die branch: gebruik de aanwezige lokale same-origin Fusion-worker, maak de Mario-tegel zichtbaar, bump CommunityBots/cacheversie naar `2.3.46`, en actualiseer de CI-controles zodat ze de lokale worker- en Maia-afhankelijkheden controleren. Dit is nog geen live-deployment; eerst worden de branchwijzigingen en CI gecontroleerd.

Belangrijke nuance: de 404 van `/acas-mario/` op het hoofddomein verklaart de huidige main-code niet rechtstreeks, omdat main niet langer dat pad gebruikt. De worker-/origin-hypothese uit eerdere notities moet daarom als achterhaald worden beschouwd voor de actuele GitHub-versie.


## Doorbraak — 9 december 2026: iframe-bridge en WebGPU

**Actuele status:** CommunityBots 2.3.57 werkt in diagnostische modus. Mario is nog niet officieel gelanceerd. De onderstaande bevindingen vervangen de eerdere open onderzoeksvragen; historische notities blijven behouden.

### Architectuur en oplossing van de workerproblematiek

GitHub Pages levert het hoofddomein; Nginx levert het API-domein. De directe worker-integratie bleek niet betrouwbaar. De gekozen oplossing is een verborgen iframe op de API-origin, met de module-worker en alle afhankelijkheden op diezelfde origin. De hoofdwebsite communiceert via postMessage; de browser doet het rekenwerk, de VPS serveert bestanden.

- Bridge: /var/www/acas-mario/engine-bridge-v02.html
- URL: https://api.schaakkanaal.nl/acas-mario/engine-bridge-v02.html
- Worker: ./assets/engines/Fusion/fusionWorker.js (type module)
- Frontend: dimitribot2.js en communitybots.html op main; oude VPS-werkkopie mario-site is niet de bron van waarheid.
- Test: https://schaakkanaal.nl/communitybots.html?debug=1 (verborgen tegel, geen toegangsbeveiliging).
- Bridge test v0.2: fusion-bridge-test-v02.html, commit 21a0b74368673a36564108eedbde92e7d8145b6e; twaalf legale halfzetten en afsluitbevestiging.
- Frontend JS commit 1b980aeefedf92f729254e4cddc783b4322a15df; HTML commit 989b993359c3f83d9afbe06a08357bf7a2fcf58e.

Protocol: bridge meldt fusion-bridge-ready (0.2); parent stuurt fusion-init met config; bridge meldt fusion-ready. fusion-move bevat FEN, depth en requestId; fusion-bestmove retourneert requestId en move. Origin en bronvenster worden gecontroleerd. De frontend valideert de zet en actuele stelling. fusion-stop beëindigt de worker; fusion-stopped bevestigt afsluiting. De frontend verwijdert het iframe na bevestiging of na drie seconden zonder bevestiging. Init-timeout 150 s, zet-timeout 30 s. De bridge wordt pas gestart wanneer het persoonlijke openingsboek geen zet meer heeft.

### MIME-probleem: oorzaak, misleidende eerste test en definitieve fix

De CPU-fallback werkte, maar WebGPU kon ort.webgpu.bundle.min.mjs niet als JavaScript-module laden: Nginx retourneerde application/octet-stream. In /etc/nginx/mime.types stond alleen js bij application/javascript; mjs ontbrak. De tweede types-definitie in nginx -T bleek uitsluitend bij /stockfish-full/ te horen en is bewust ongemoeid gelaten.

Uitgevoerde wijziging op de VPS:

```bash
sudo cp /etc/nginx/mime.types /etc/nginx/mime.types.backup-20261209
sudo sed -i 's/application\/javascript[[:space:]]*js;/application\/javascript                           js mjs;/' /etc/nginx/mime.types
sudo nginx -t && sudo systemctl reload nginx
```

De eerste onmiddellijke curl gaf nog het oude type. Waarschijnlijk was de controle te snel na reload; dit is niet onafhankelijk bewezen. Geen tweede configuratiewijziging uitgevoerd. Latere lokale én publieke controle gaven HTTP 200 en Content-Type: application/javascript:

```bash
curl -sI --resolve api.schaakkanaal.nl:443:127.0.0.1 https://api.schaakkanaal.nl/acas-mario/assets/engines/lc0/dist/ort.webgpu.bundle.min.mjs
curl -sI https://api.schaakkanaal.nl/acas-mario/assets/engines/lc0/dist/ort.webgpu.bundle.min.mjs
```

CORS voor https://schaakkanaal.nl bleef behouden. Browser hard refresh en nieuwe partij bevestigden "Fusion: Maia 3 inference backend: webgpu". Windows powerPreference- en ONNX node-assignment-waarschuwingen bleven zichtbaar, maar blokkeerden de zetten niet. Geen verdere fix hiervoor nodig op basis van deze tests.

### Praktijktests en beperkingen

- CPU-test: 22/22 enginezetten uitgevoerd, twee initialisaties circa 3 seconden, afsluitbevestiging en wisselen naar Flippo.
- GPU-test: 21/21 enginezetten uitgevoerd; initialisatie 5069 ms, eerste zet 1540 ms, volgende twintig zetten 104–155 ms (circa 124 ms gemiddeld). Verschillende partijen, geen gecontroleerde benchmark.
- Stabiliteitstest: Mario GPU actief, drie zetten uitgevoerd, stop requested active=0 closing=1, stop acknowledged active=0 closing=0; Flippo tien zetten; Mario opnieuw gestart met WebGPU.
- Logbestanden in de onderzoekschat: schaakkanaal.nl-1796816876767.log, schaakkanaal.nl-1796817567774.log, schaakkanaal.nl-1796818009723.log.
- Diagnostiek: window.communityBotsDebug.snapshot() toont fusionActive, fusionClosing en events. Afsluitbevestiging bewijst niet zelfstandig dat alle GPU-resources zijn vrijgegeven. Volledige partij tot mat/remise, afzonderlijke rematch, snelle overlappende starts en langdurig geheugengebruik blijven te testen.

### Werkende configuratie

Maia 3 + Stockfish 18 Lite + ACAS Fusion Aggressive, depth 5. UCI_Elo 1700, Enemy_Elo 1700, zichtbaar 1600; Personality Strength 180, Stockfish Weight 10, Human Plausibility 85, Tactical Safety false, Max Centipawn Loss 150, Maia Temperature 160, Candidate Moves 24, MultiPV 1, Randomness 0, Personal Variation 20, Maia Wait 10000. Persoonlijk boek: 41.062 stellingen en 97.069 zetten. Dimitri ervaart de bot als sterk en agressief; 1400 intern is een toekomstig experiment, geen gemeten Elo of reeds uitgevoerde wijziging.

### Herstelpunt

- GitHub: backup/mario-stable-2.3.57, vanaf commit 989b993359c3f83d9afbe06a08357bf7a2fcf58e.
- VPS: ~/backups/mario-stable-20261209.tar.gz, 147 MB, root-eigendom en modus 600; map modus 700.
- Archief bevat var/www/acas-mario en etc/nginx. gzip -t geslaagd. Archief kan gevoelige configuratie bevatten: niet publiek delen. Geen extern herstelpunt of hersteltest bevestigd. Bij herstel eerst selectief uitpakken en vergelijken; niet blind alle Nginx-configuratie overschrijven.

### Licenties en vervolg

Licentiepagina 1.0.6 (commit 0ec4d0dfdcd81f21ab55edd347300457e6431183) documenteert ACAS GPLv3, Maia3 upstream AGPLv3 en overige componenten. Exacte modelredistributierechten en corresponderende Stockfish-buildbron zijn nog niet volledig vastgesteld; AGPL-aanname is geen bewijs van toestemming. Vóór officiële lancering openstaande punten afhandelen. Eerst herstelpunt behouden, dan Elo-test, avatar en presentatie; daarna eventueel een beheeromgeving voor meerdere configureerbare bots.

**Onderzoeksles:** controleer eerst origin, HTTP-status en Content-Type; test vervolgens de volledige browserketen. Een werkende losse POC is geen bewijs van werkende integratie. Vermijd wijzigingen aan bestaande bots en analysefunctionaliteit.

## Elo-experiment — CommunityBots 2.3.58

Dimitri bevestigde de VPS-wijziging in engine-bridge-v02.html: UCI_Elo en Enemy_Elo beide van 1700 naar 1400. Zichtbare rating blijft 1600; overige instellingen ongewijzigd. Vooraf is een kopie van de bridge met Elo 1700 in ~/backups gemaakt volgens de uitgevoerde instructie. De frontend gebruikt nu de bridge-URL met ?v=2.3.58; HTML en scriptcacheversie zijn verhoogd. Commits 1debf13c7f45e6d3b331307d6d76b290d12d553b en 142e3b15b4b830d8934d469089b1a25926bdff91. Praktijktest en effectieve speelsterkte nog niet vastgesteld. Later afzonderlijk experimenteren met Enemy_Elo, met identieke stellingen en overige instellingen constant.

## Publicatie — 2.3.59, 9 december 2026

Dimitri keurde het speelgedrag met beide Elo-waarden 1400 goed: herkenbaar agressief, grote maar afstrafbare fouten. Geen objectieve ratingmeting. Originele goedgekeurde Mario en Manley-avatar hersteld uit communitybots.html op commit d338d11714341e3955dbf8b4e1f51c6f4bfe792d. Debugbeperking verwijderd, publieke tegel beschikbaar, frontendmetadata internalElo gecorrigeerd naar 1400. Bridgeconfiguratie en cache-URL 2.3.58 behouden. Publicatiecommits 4edc535ace9af76f9ce66cbd47667e95c66d5c55 en 0813f8d1036eb5cd4cc389fa466328267572a3b8. GitHub Pages browsercontrole nog nodig. Eerder beschreven open licentievragen blijven open; publicatie is geen bewijs van volledige licentiecompliance.
