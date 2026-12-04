# Mario-migratie — onderzoeksdossier

Laatst bijgewerkt: 2026-12-04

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
