import {mountChessAudio} from "/chess-audio.mjs?v=1";
import { Chessboard, COLOR, INPUT_EVENT_TYPE, BORDER_TYPE, mountBoardMoveSettings, getBoardMoveMode, MOVE_MODE_EVENT, MOVE_MODE_KEY, paintMoveSelection } from "/board-move-mode.mjs?v=1";
import { RightClickAnnotator } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/right-click-annotator/RightClickAnnotator.js";
import { MARKER_TYPE, Markers } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/markers/Markers.js";
import { PROMOTION_DIALOG_RESULT_TYPE, PromotionDialog } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/promotion-dialog/PromotionDialog.js";
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import { readPractice,practiceMessage,INITIAL_FEN } from "/practice-position.js?v=1";
import { Maia3 } from "https://esm.sh/maia3-js@0.2.0/web";

const el = document.getElementById("board");
const wrap = document.getElementById("board-wrap");
const status = document.getElementById("status");

// Vertrekmarkering uit bordtest v7: alleen het veld markeren waar de speler
// een eigen stuk oppakt. Geen legale-zettenmarkers of sleepanimatie.
function clearOrigin() {
    if (activeOrigin) activeOrigin.classList.remove("origin-active");
    activeOrigin = null;
}

wrap.addEventListener("mousedown", (event) => {
    const squareEl = event.target.closest?.("[data-square]");
    if (getBoardMoveMode()==="click" || !squareEl || !board || !gameStarted || botThinking ||
        chess.turn() !== playerColor || isGameOver()) return;

    const square = squareEl.getAttribute("data-square");
    const piece = chess.get(square);
    if (!piece || piece.color !== playerColor) return;

    clearOrigin();
    activeOrigin = wrap.querySelector(`.board [data-square="${square}"]`);
    activeOrigin?.classList.add("origin-active");
}, true);

window.addEventListener("mouseup", () => {
    // Geef de bordbibliotheek kort de tijd om de sleepactie af te handelen.
    window.setTimeout(clearOrigin, 80);
}, true);

const assetsUrl = "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/assets/";
const pieceIds = ["bp", "bn", "bb", "br", "bq", "bk", "wp", "wn", "wb", "wr", "wq", "wk"];
const CHECK_MARKER = { class: "marker-check-glow", slice: "markerSquare" };
// Maia-3 draait volledig in de browser van de bezoeker. Het 5M-model wordt
// pas geladen wanneer het openingsboek geen bruikbare zet meer heeft.
const BOT_CONFIGS = {
 tiemo:{"id":"tiemo","name":"Tiemo","internalElo":2000,"displayElo":2000,"useOpeningBook":true,"communityBookLimit":10,"openingBookFile":"tie_zz-opening-book.json","bookExponent":1,"avatarFile":"Tiemo.png","description":"Moderator","pgnName":"Tiemo","avatar":"T"},
 rens:{"id":"rens","name":"Rens","internalElo":1800,"displayElo":1800,"useOpeningBook":true,"communityBookLimit":10,"openingBookFile":"snertensoep-opening-book.json","bookExponent":1,"avatarFile":"Snertensoep.png","description":"Moderator","pgnName":"Rens","avatar":"S"},

 bob:{"id":"bob","name":"Bob","internalElo":700,"displayElo":700,"useOpeningBook":true,"communityBookLimit":4,"description":"","pgnName":"Bob","avatar":"B"},
 sophie:{"id":"sophie","name":"Sophie","internalElo":900,"displayElo":900,"useOpeningBook":true,"communityBookLimit":5,"description":"","pgnName":"Sophie","avatar":"S"},
 luna:{"id":"luna","name":"Luna","internalElo":1200,"displayElo":1200,"useOpeningBook":true,"communityBookLimit":7,"description":"","pgnName":"Luna","avatar":"L"},
 arthur:{"id":"arthur","name":"Arthur","internalElo":1600,"displayElo":1600,"useOpeningBook":true,"communityBookLimit":9,"description":"","pgnName":"Arthur","avatar":"A"},
 helena:{"id":"helena","name":"Helena","internalElo":2100,"displayElo":2100,"useOpeningBook":true,"communityBookLimit":12,"description":"","pgnName":"Helena","avatar":"H"},
 magnusson:{"id":"magnusson","name":"Magnusson","internalElo":2400,"displayElo":2400,"useOpeningBook":true,"communityBookLimit":16,"description":"","pgnName":"Magnusson","avatar":"M"},
 henk:{"id":"henk","name":"Henk","internalElo":1100,"displayElo":1100,"useOpeningBook":true,"communityBookLimit":4,"description":"","pgnName":"Henk","avatar":"H"},
 boris:{"id":"boris","name":"Boris","internalElo":1700,"displayElo":1700,"useOpeningBook":true,"communityBookLimit":5,"description":"","pgnName":"Boris","avatar":"B"},
 igor:{"id":"igor","name":"Igor","internalElo":1900,"displayElo":1900,"useOpeningBook":true,"communityBookLimit":6,"description":"","pgnName":"Igor","avatar":"I"},
 viktorija:{"id":"viktorija","name":"Viktorija","internalElo":2300,"displayElo":2300,"useOpeningBook":true,"communityBookLimit":7,"description":"","pgnName":"Viktorija","avatar":"V"},
 professor:{id:"professor",name:"Professor",internalElo:2500,displayElo:2500,useOpeningBook:true,communityBookLimit:15,openingBookFile:"frederik-opening-book.json",description:"",pgnName:"Professor",avatar:"P"},
 kevin:{id:"kevin",name:"Kevin",internalElo:800,displayElo:800,useOpeningBook:true,communityBookLimit:4,description:"",pgnName:"Kevin",avatar:"K"},
 queenie:{id:"queenie",name:"Queenie",internalElo:1400,displayElo:1400,useOpeningBook:false,communityBookLimit:1,description:"",pgnName:"Queenie",avatar:"Q"},
 romeo:{id:"romeo",name:"Romeo",internalElo:1300,displayElo:1300,useOpeningBook:true,communityBookLimit:10,openingBookFile:"romeo-opening-book.json",description:"",pgnName:"Romeo",avatar:"R"},
 frederik:{id:"frederik",name:"Frederik",internalElo:1800,displayElo:1800,useOpeningBook:true,communityBookLimit:15,openingBookFile:"frederik-opening-book.json",description:"",pgnName:"Frederik",avatar:"F"},
 fred:{id:"fred",name:"Fred",internalElo:600,displayElo:600,useOpeningBook:true,communityBookLimit:4,description:"",pgnName:"Fred",avatar:"F"},
 isabelle:{id:"isabelle",name:"Isabelle",internalElo:1000,displayElo:1000,useOpeningBook:true,communityBookLimit:6,description:"",pgnName:"Isabelle",avatar:"I"},
 celine:{id:"celine",name:"Celine",internalElo:1500,displayElo:1500,useOpeningBook:true,communityBookLimit:8,description:"",pgnName:"Celine",avatar:"C"},
 victor:{id:"victor",name:"Victor",internalElo:2000,displayElo:2000,useOpeningBook:true,communityBookLimit:12,description:"",pgnName:"Victor",avatar:"V"},
 dimitri:{id:"dimitri",name:"Dimitri",internalElo:2100,displayElo:2100,useOpeningBook:true,description:"",pgnName:"Dimitri",avatar:"D"},
 flippo:{id:"flippo",name:"Flippo",internalElo:null,displayElo:null,useOpeningBook:false,description:"",pgnName:"Flippo",avatar:"♞"},
 mario:{id:"mario",name:"Mario",internalElo:1400,displayElo:1600,useOpeningBook:true,description:"Agressieve speelstijl · Maia 3 + Stockfish 18 Lite",pgnName:"Mario",avatar:"M"},
 cassablanca:{id:"cassablanca",name:"Cassablanca",internalElo:1800,displayElo:2200,useOpeningBook:false,description:"De eindspelkunstenaar",pgnName:"Cassablanca",avatar:"C"}
};
// Keep character cards ordered by their public rating.
const characterGrid=document.querySelector(".category-characters .bot-grid");
if(characterGrid){
 const cards=Array.from(characterGrid.querySelectorAll("button.bot-card"));
 const rating=card=>BOT_CONFIGS[card.id.replace(/BotCard$/,"")]?.displayElo ?? Infinity;
 cards.sort((a,b)=>rating(a)-rating(b));
 for(const card of cards){
  const elo=rating(card), label=card.querySelector(".bot-rating");
  if(label && Number.isFinite(elo))label.textContent=elo+" Elo";
  characterGrid.appendChild(card);
 }
}
let activeBot=BOT_CONFIGS.dimitri;
let botElo=activeBot.internalElo;
let gameStarted = false;
let gameFinished = false;
let reviewIndex = null;
let endSoundPlayed = false;
let botMateAnimationPlayed = false;
let gameResultModalShown = false;
let botMateOverlay = null;
const startSound = new Audio(new URL("game-start.mp3", document.baseURI).href);
const endSound = new Audio(new URL("game-end.mp3", document.baseURI).href);
const moveSound = new Audio(new URL("move.mp3", document.baseURI).href);
const captureSound = new Audio(new URL("capture.mp3", document.baseURI).href);
const checkSound = new Audio(new URL("check.mp3", document.baseURI).href);
const castleSound = new Audio(new URL("castle.mp3", document.baseURI).href);
const SOUND_SETTING_KEY = "schaakkanaal-sound-enabled";
let soundEnabled = localStorage.getItem(SOUND_SETTING_KEY) !== "false";
const shadowToggle = document.getElementById("pieceShadowToggle");
const shadowKey = "schaakkanaal-piece-shadow-enabled";
try { shadowToggle.checked = localStorage.getItem(shadowKey) !== "false"; } catch { shadowToggle.checked = true; }
function applyPieceShadow() { document.getElementById("board-wrap").classList.toggle("piece-shadow", shadowToggle.checked); }
shadowToggle.addEventListener("change", () => { applyPieceShadow(); try { localStorage.setItem(shadowKey, String(shadowToggle.checked)); } catch {} });
applyPieceShadow();
const soundToggle = document.getElementById("soundToggle");
soundToggle.checked = soundEnabled;
soundToggle.addEventListener("change", () => {
    soundEnabled = soundToggle.checked;
    localStorage.setItem(SOUND_SETTING_KEY, String(soundEnabled));
});
startSound.preload = "auto";
endSound.preload = "auto";
for (const sound of [moveSound, captureSound, checkSound, castleSound]) sound.preload = "auto";
function playSound(audio) {
    if (!soundEnabled) return;
    try { audio.currentTime = 0; const result = audio.play(); if (result?.catch) result.catch(() => {}); }
    catch (error) { console.warn("Geluid kon niet worden afgespeeld:", error); }
}

const boardAudio = mountChessAudio({settings:document.getElementById("boardSettingsPopover"),enabled:()=>soundEnabled});
function playMoveSound(move, resultingPosition = chess) {
    if (boardAudio.playMinimal(move, resultingPosition)) return;
    if (resultingPosition.isCheck()) playSound(checkSound);
    else if (move?.flags?.includes("k") || move?.flags?.includes("q")) playSound(castleSound);
    else if (move?.captured) playSound(captureSound);
    else playSound(moveSound);
}

// Speel deze animatie uitsluitend af wanneer DimitriBot schaakmat is gezet.
// chess.turn() is na mat de kleur die mat staat; dat is niet de kleur van de speler.
function showBotMateAnimation() {
    if (botMateAnimationPlayed) return;
    botMateAnimationPlayed = true;

    if (!botMateOverlay) {
        const previousPosition = getComputedStyle(wrap).position;
        if (previousPosition === "static") wrap.style.position = "relative";

        botMateOverlay = document.createElement("div");
        botMateOverlay.setAttribute("role", "dialog");
        botMateOverlay.setAttribute("aria-label", "DimitriBot is schaakmat gezet");
        Object.assign(botMateOverlay.style, {
            position: "absolute",
            inset: "0",
            zIndex: "100",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "12px",
            boxSizing: "border-box",
            background: "rgba(0, 0, 0, 0.82)",
            borderRadius: "inherit",
            cursor: "pointer"
        });

        const video = document.createElement("video");
        video.src = new URL("Dimitri RLE.webm", document.baseURI).href;
        video.autoplay = true;
        video.playsInline = true;
        video.muted = true;
        video.preload = "auto";
        video.loop = false;
        Object.assign(video.style, {
            display: "block",
            maxWidth: "100%",
            maxHeight: "100%",
            width: "100%",
            height: "100%",
            objectFit: "contain",
            pointerEvents: "none"
        });

        botMateOverlay.appendChild(video);
        wrap.appendChild(botMateOverlay);

        const closeAnimation = () => {
            if (botMateOverlay) { botMateOverlay.hidden = true; botMateOverlay.style.display = "none"; }
            video.pause();
        };
        botMateOverlay.addEventListener("click", closeAnimation);
        video.addEventListener("ended", closeAnimation);
        video.addEventListener("error", () => {
            console.warn("DimitriBot-matanimatie kon niet worden geladen:", video.src);
            closeAnimation();
        });
    }

    botMateOverlay.hidden = false;
    botMateOverlay.style.display = "flex";
    const video = botMateOverlay.querySelector("video");
    video.currentTime = 0;
    const playback = video.play();
    if (playback?.catch) playback.catch(error => {
        console.warn("DimitriBot-matanimatie kon niet automatisch starten:", error);
        botMateOverlay.hidden = true;
        botMateOverlay.style.display = "none";
    });
}
let maia = null;
let maiaLoadPromise = null;

async function getMaia() {
    if (maia?.isLoaded()) return maia;
    if (!maiaLoadPromise) {
        maia = new Maia3({
            variant: "5m",
            temperature: 0.8,
            topK: 5,
            onProgress: (loaded, total) => {
                if (total > 0) status.textContent = `Maia laden… ${Math.round(loaded / total * 100)}%`;
            }
        });
        maiaLoadPromise = maia.load().then(() => {
            console.info("DimitriBot: Maia-3 5M geladen");
            return maia;
        }).catch(error => {
            maia = null;
            maiaLoadPromise = null;
            throw error;
        });
    }
    return maiaLoadPromise;
}

// Mario: browser-local Fusion bridge.
const FUSION_ORIGIN = "https://api.schaakkanaal.nl";
let fusionSession = null;
const fusionClosing = new Set();
const botDebug = new URLSearchParams(location.search).get("debug") === "1";
const botDebugEvents = [];
function botDiag(event, details = {}) {
    if (!botDebug) return;
    const entry = {time:new Date().toISOString(),event,...details};
    botDebugEvents.push(entry);
    if (botDebugEvents.length > 500) botDebugEvents.shift();
    console.info("[CommunityBots]",event,details);
}
if (botDebug) {
    window.communityBotsDebug = {
        snapshot:()=>({fusionActive:Number(!!fusionSession),fusionClosing:fusionClosing.size,events:botDebugEvents.slice()}),
        clear:()=>{botDebugEvents.length=0;}
    };
}
function stopMarioEngineSearch() {
    const session = fusionSession;
    if (!session) return;
    fusionSession = null;
    clearTimeout(session.timer);
    window.removeEventListener("message", session.listener);
    fusionClosing.add(session);
    botDiag("Fusion stop requested",{active:Number(!!fusionSession),closing:fusionClosing.size});
    const finish = confirmed => {
        clearTimeout(timeout);
        window.removeEventListener("message",ack);
        session.frame.remove();
        fusionClosing.delete(session);
        botDiag(confirmed?"Fusion stop acknowledged":"Fusion frame removed without acknowledgement",{active:Number(!!fusionSession),closing:fusionClosing.size});
    };
    const ack = event => {
        if (event.origin===FUSION_ORIGIN && event.source===session.frame.contentWindow && event.data?.type==="fusion-stopped") finish(true);
    };
    window.addEventListener("message",ack);
    const timeout=setTimeout(()=>finish(false),3000);
    session.frame.contentWindow?.postMessage({type:"fusion-stop"}, FUSION_ORIGIN);
    const error = new Error("Mario-engine afgesloten");
    session.rejectReady(error);
    session.pending?.reject(error);
}
function getMarioEngine() {
    if (fusionSession) return fusionSession.ready;
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "Fusion engine";
    const session = {frame, pending:null};
    fusionSession = session;
    const started=performance.now();
    botDiag("Fusion frame created",{active:1,closing:fusionClosing.size});
    session.ready = new Promise((resolve,reject) => {
        session.rejectReady = reject;
        session.listener = event => {
            if (fusionSession !== session || event.origin !== FUSION_ORIGIN || event.source !== frame.contentWindow) return;
            const {type,data} = event.data || {};
            if (type === "fusion-bridge-ready" && !session.initialized) {
                session.initialized = true;
                frame.contentWindow.postMessage({type:"fusion-init",config:{}},FUSION_ORIGIN);
            } else if (type === "fusion-ready") {
                clearTimeout(session.timer);
                botDiag("Fusion ready",{ms:Math.round(performance.now()-started)});
                resolve(session);
            } else if (type === "fusion-error") {
                botDiag("Fusion error",{message:String(data)});
                console.error("Mario Fusion:",data);
                stopMarioEngineSearch();
            } else if (type === "fusion-output") {
                if (botDebug && typeof data==="string" && /^(info string|bestmove)/.test(data)) botDiag("Fusion output",{message:data.slice(0,1000)});
            } else if (type === "fusion-bestmove" && session.pending && data?.requestId === session.pending.id) {
                const pending = session.pending;
                session.pending = null;
                clearTimeout(session.timer);
                botDiag("Fusion move",{move:data.move,ms:Math.round(performance.now()-pending.started)});
                pending.resolve(data.move);
            }
        };
        window.addEventListener("message",session.listener);
        session.timer = setTimeout(()=>stopMarioEngineSearch(),150000);
        frame.src = FUSION_ORIGIN+(activeBot.communityBookLimit?`/acas-mario/engine-bridge-${activeBot.id}.html?v=${activeBot.id==="queenie"?"queenie-clean-v3-20261212":"2.3.68"}`:activeBot.id==="dimitri"?"/acas-mario/engine-bridge-dimitri.html?v=2.3.66":activeBot.id==="cassablanca"?"/acas-mario/engine-bridge-cassablanca.html?v=2.3.64":"/acas-mario/engine-bridge-v02.html?v=2.3.58");
        document.body.append(frame);
    });
    return session.ready;
}
async function requestMarioEngineMove(fen, requestId) {
    const session = await getMarioEngine();
    if (requestId !== botRequestId || fusionSession !== session) return null;
    if (session.pending) throw new Error("Mario-engine is bezet");
    return new Promise((resolve,reject)=>{
        session.pending = {id:String(requestId),resolve,reject,started:performance.now()};
        botDiag("Fusion move requested",{requestId});
        session.timer = setTimeout(()=>stopMarioEngineSearch(),30000);
        session.frame.contentWindow.postMessage({type:"fusion-move",fen,depth:5,requestId:String(requestId)},FUSION_ORIGIN);
    });
}
window.addEventListener("pagehide",stopMarioEngineSearch);

// chess.js blijft de enige bron voor de spelstelling en zetgeschiedenis.
let practice=null,practiceError=null;
try{practice=readPractice()}catch(error){practiceError=error.message}
let gameStartFen=practice?.fen||INITIAL_FEN;
const chess = new Chess(gameStartFen);
let board;
let activeOrigin = null;
let orientation = COLOR.white;
function botStyle(id,key,fallback){try{const value=localStorage.getItem(key);return Array.from(document.getElementById(id).options).some(o=>o.value===value)?value:fallback}catch{return fallback}}
let theme = botStyle("theme","schaakkanaal-board-theme","classic-wood");
let pieces = botStyle("pieceSet","schaakkanaal-board-pieces","cburnett");
document.getElementById("theme").value=theme;
document.getElementById("pieceSet").value=pieces;
let coordinateMode = "outside";
let pieceLoadNumber = 0;
let playerColor = practice?chess.turn():"w";
let botThinking = false;
let botRequestId = 0;
let pendingHumanMove = null;

// Test 99: het persoonlijke openingsboek wordt in de browser geladen,
// net als in de bewezen oude DimitriBot. Een fout bij het laden blokkeert Maia niet.
let openingBook = {};
let openingBookReady = null;
function loadOpeningBook() {
 if (!openingBookReady) openingBookReady = fetch(new URL("openingbook.json", document.baseURI), {cache:"no-store"})
  .then(response => {if(!response.ok) throw new Error(`Openingboek HTTP ${response.status}`);return response.json();})
  .then(data => {openingBook=data&&typeof data==="object"?data:{};console.info("DimitriBot: openingsboek geladen",Object.keys(openingBook).length,"stellingen");})
  .catch(error => {openingBook={};console.warn("DimitriBot: openingsboek kon niet worden geladen; Maia wordt gebruikt",error);});
 return openingBookReady;
}

// Mario heeft een eigen repertoirebestand. Het grote JSON-bestand wordt in
// tekststukken geladen zodat GitHub en de browser geen enkele uploadlimiet raken.
let marioOpeningBook = null;
let marioOpeningBookReady = null;
async function loadMarioOpeningBook() {
    if (!marioOpeningBookReady) {
        marioOpeningBookReady = (async () => {
            const partNames = Array.from({ length: 19 }, (_, i) =>
                `part-${String(i + 1).padStart(2, "0")}.txt`
            );
            const parts = await Promise.all(partNames.map(async name => {
                const url = new URL(`mario-opening-book/${name}`, document.baseURI);
                const response = await fetch(url, { cache: "no-store" });
                if (!response.ok) throw new Error(`Mario-openingsboek: HTTP ${response.status} bij ${name}`);
                return response.text();
            }));
            const data = JSON.parse(parts.join(""));
            if (data?.format !== "schaakkanaal-mario-opening-book" ||
                data?.player !== "mariocheckmate40" ||
                !data.positions || typeof data.positions !== "object") {
                throw new Error("Mario-openingsboek heeft een onbekend formaat.");
            }
            marioOpeningBook = data;
            console.info("Mario: persoonlijk openingsboek geladen",
                Object.keys(data.positions).length, "stellingen",
                data.recorded_player_moves, "zetten");
        })().catch(error => {
            marioOpeningBook = null;
            console.warn("Mario-openingsboek kon niet worden geladen; ACAS Fusion neemt over.", error);
            return null;
        });
    }
    return marioOpeningBookReady;
}

const communityBookPromises = new Map();
function loadCommunityBook(){
 const file=activeBot.openingBookFile||"community-opening-book.json";
 if(!communityBookPromises.has(file)) communityBookPromises.set(file,fetch(new URL(file,document.baseURI)).then(r=>{if(!r.ok)throw Error("Opening book HTTP "+r.status);return r.json();}).then(d=>d.format==="schaakkanaal-community-opening-book-v1"?d.positions:null).catch(e=>{console.warn("Community openingsboek",e);communityBookPromises.delete(file);return null;}));
 return communityBookPromises.get(file);
}
function chooseCommunityBookMove(positions){
 const fen=chess.fen().split(" ");
 if(Number(fen[5])>activeBot.communityBookLimit)return null;
 const legal=new Set(chess.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||"")));
 const entry=positions?.[fen.slice(0,4).join(" ")]||positions?.[[...fen.slice(0,3),"-"].join(" ")]||[];
 const candidates=entry.filter(m=>legal.has(m[0])&&Number.isFinite(m[1])&&m[1]>0);
 let roll=Math.random()*candidates.reduce((n,m)=>n+Math.pow(m[1],activeBot.bookExponent??0.7),0);
 for(const m of candidates){roll-=Math.pow(m[1],activeBot.bookExponent??0.7);if(roll<0)return m[0];}
 return null;
}
function chooseMarioOpeningBookMove() {
    if (!marioOpeningBook) return null;
    const positionKey = chess.fen().split(" ").slice(0, 4).join(" ");
    const entry = marioOpeningBook.positions[positionKey];
    if (!entry || !Array.isArray(entry.moves)) return null;

    const legalMoves = new Set(chess.moves({ verbose: true }).map(move =>
        move.from + move.to + (move.promotion || "")
    ));
    const candidates = entry.moves.filter(move =>
        move && typeof move.uci === "string" &&
        legalMoves.has(move.uci) && Number.isFinite(Number(move.count)) &&
        Number(move.count) > 0
    );
    const totalWeight = candidates.reduce((sum, move) => sum + Number(move.count), 0);
    if (!candidates.length || totalWeight <= 0) return null;

    let roll = Math.random() * totalWeight;
    for (const move of candidates) {
        roll -= Number(move.count);
        if (roll < 0) return move.uci;
    }
    return candidates[candidates.length - 1].uci;
}

function chooseOpeningBookMove() {
    // De oude generator gebruikt alleen de stukplaatsing als sleutel.
    const positionKey = chess.fen().split(" ")[0];
    const storedMoves = openingBook[positionKey];
    if (!storedMoves || typeof storedMoves !== "object") return null;

    // Filter SAN-zetten tegen de actuele legale zettenlijst. Dit vangt ook
    // mogelijke sleutelbotsingen op doordat de boek-FEN geen beurt/rokaderechten bevat.
    const legalSanMoves = new Set(chess.moves());
    const candidates = [];
    let totalWeight = 0;
    for (const [san, rawWeight] of Object.entries(storedMoves)) {
        const weight = Number(rawWeight);
        if (legalSanMoves.has(san) && Number.isFinite(weight) && weight > 0) {
            candidates.push({ san, weight });
            totalWeight += weight;
        }
    }
    if (!candidates.length || totalWeight <= 0) return null;

    let roll = Math.random() * totalWeight;
    for (const candidate of candidates) {
        roll -= candidate.weight;
        if (roll < 0) return candidate.san;
    }
    return candidates[candidates.length - 1].san;
}

function isGameOver() {
    return chess.isGameOver();
}

function updateStatus() {
    if (chess.isCheckmate()) {
        status.textContent = `Schaakmat – ${chess.turn() === "w" ? "Zwart" : "Wit"} wint`;
    } else if (chess.isStalemate()) {
        status.textContent = "Patstelling – remise";
    } else if (chess.isThreefoldRepetition()) {
        status.textContent = "Drievoudige herhaling – remise mogelijk";
    } else if (chess.isInsufficientMaterial()) {
        status.textContent = "Onvoldoende materiaal – remise";
    } else if (chess.isDraw()) {
        status.textContent = "Remise";
    } else {
        const side = chess.turn() === "w" ? "Wit" : "Zwart";
        status.textContent = chess.isCheck() ? `Schaak – ${side} aan zet` : `${side} aan zet`;
    }
}

function showGameResultModal() {
    const modal = document.getElementById("gameResultModal");
    if (!modal || gameResultModalShown) return;
    const title = document.getElementById("gameResultTitle");
    const message = document.getElementById("gameResultMessage");

    if (chess.isCheckmate() && chess.turn() !== playerColor) {
        title.textContent = "U heeft gewonnen!";
        message.textContent = "U heeft gewonnen door schaakmat.";
    } else if (chess.isCheckmate() && chess.turn() === playerColor) {
        title.textContent = "U heeft verloren.";
        message.textContent = "U heeft verloren door schaakmat.";
    } else if (chess.isThreefoldRepetition()) {
        title.textContent = "Remise!";
        message.textContent = "Remise door herhaling.";
    } else if (chess.isStalemate()) {
        title.textContent = "Remise!";
        message.textContent = "Remise door patstelling.";
    } else if (chess.isDraw()) {
        title.textContent = "Remise!";
        message.textContent = chess.isInsufficientMaterial()
            ? "Remise door onvoldoende materiaal."
            : "De partij is in remise geëindigd.";
    } else {
        return;
    }

    gameResultModalShown = true;
    modal.hidden = false;
    document.getElementById("gameResultAnalyzeBtn").focus();
}

function hideGameResultModal() {
    const modal = document.getElementById("gameResultModal");
    if (modal) modal.hidden = true;
}

document.getElementById("gameResultCloseBtn").addEventListener("click", hideGameResultModal);
document.addEventListener("keydown", (event) => {
    const modal = document.getElementById("gameResultModal");
    if (event.key === "Escape" && modal && !modal.hidden) hideGameResultModal();
});

function updateGameStatus() {
    refreshGamePanel();
    if (!gameStarted) {
        status.textContent = "Kies een tegenstander en start een partij";
        return;
    }
    if (isGameOver() || gameFinished) {
        const result = getPgnResult();
        if (result !== "*") finishStatsGame(result === "1/2-1/2" ? "draw" : result === (playerColor === "w" ? "1-0" : "0-1") ? "win" : "loss");
        if (chess.isGameOver() && !gameFinished) chess.header("Result", getPgnResult());
        if (!endSoundPlayed) { playSound(endSound); endSoundPlayed = true; }
        if (activeBot.id==="dimitri" && chess.isCheckmate() && chess.turn() !== playerColor) {
            showBotMateAnimation();
        } else if (chess.isGameOver() && (chess.isDraw() || chess.isCheckmate())) {
            showGameResultModal();
        }
        updateStatus();
    } else {
        hideGameResultModal();
        if (botThinking) {
            status.textContent = `${activeBot.name} denkt na…`;
        } else if (chess.turn() !== playerColor) {
            status.textContent = `${activeBot.name} is aan zet`;
        } else {
            status.textContent = `Jij bent aan zet (${playerColor === "w" ? "wit" : "zwart"})`;
        }
    }
}

function getPgnResult() {
    if (gameFinished) return chess.header().Result || "*";
    if (chess.isCheckmate()) return chess.turn() === "w" ? "0-1" : "1-0";
    if (chess.isDraw()) return "1/2-1/2";
    return "*";
}

function refreshMaterial(){
 const top=document.getElementById("material-top"), bottom=document.getElementById("material-bottom");
 top.hidden=bottom.hidden=!gameStarted;
 if(!gameStarted){top.replaceChildren();bottom.replaceChildren();return;}
 const history=chess.history({verbose:true}).slice(0,reviewIndex??undefined);
 const replay=new Chess(gameStartFen), captured={w:[],b:[]}, values={p:1,n:3,b:3,r:5,q:9,k:0};
 // An imported FEN has no capture history. Infer the missing starting material
 // once, then add actual captures from the moves played in this exercise.
 if(gameStartFen!==INITIAL_FEN){
  const initialCounts={w:{p:8,n:2,b:2,r:2,q:1},b:{p:8,n:2,b:2,r:2,q:1}};
  for(const p of replay.board().flat())if(p&&p.type!=="k")initialCounts[p.color][p.type]--;
  for(const color of ["w","b"]){
   const opponent=color==="w"?"b":"w";
   for(const [type,missing] of Object.entries(initialCounts[opponent])){
    for(let i=0;i<missing;i++)captured[color].push(opponent+type);
   }
  }
 }
 for(const m of history){
  if(m.captured)captured[m.color].push((m.color==="w"?"b":"w")+m.captured);
  replay.move({from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})});
 }
 const totals={w:0,b:0};
 for(const p of replay.board().flat())if(p)totals[p.color]+=values[p.type];
 const ns="http://www.w3.org/2000/svg";
 for(const [node,color] of [[bottom,orientation===COLOR.white?"w":"b"],[top,orientation===COLOR.white?"b":"w"]]){
  const fragment=document.createDocumentFragment();
  for(const id of captured[color].sort((a,b)=>"pnbrqk".indexOf(a[1])-"pnbrqk".indexOf(b[1]))){
   const svg=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");
   svg.setAttribute("viewBox","0 0 40 40");svg.setAttribute("aria-hidden","true");
   use.setAttribute("href","#"+id);use.setAttributeNS("http://www.w3.org/1999/xlink","xlink:href","#"+id);
   svg.append(use);fragment.append(svg);
  }
  const diff=totals[color]-totals[color==="w"?"b":"w"];
  if(diff!==0){const score=document.createElement("span");score.className="material-score";score.textContent=(diff>0?"+":"")+diff;fragment.append(score);}
  node.replaceChildren(fragment);
  node.setAttribute("aria-label",(color==="w"?"Wit":"Zwart")+": "+captured[color].length+" geslagen stukken, materiaal "+diff);
 }
}
function refreshGamePanel() {
    refreshMaterial();
    const panel = document.getElementById("game-panel");
    if (!panel) return;
    const active = gameStarted;
    const analysisButton = document.getElementById("newAnalysisButton");
    panel.hidden = !active;
    syncPracticeNotice();
    document.getElementById("bot-gallery").hidden = active || !document.getElementById("bot-options").hidden;
    document.getElementById("bot-options").hidden = active || document.getElementById("bot-options").hidden;
    if (!active) {
        analysisButton.hidden = false;
        analysisButton.href = "/analyse/";
        analysisButton.innerHTML = '<span aria-hidden="true">♟</span> Nieuwe analyse';
        return;
    }

    const finished = gameFinished || chess.isGameOver();
    analysisButton.hidden = !finished;
    if (finished) {
        analysisButton.href = "#";
        analysisButton.innerHTML = '<span aria-hidden="true">♟</span> Analyseer';
    }
    const state = document.getElementById("game-state");
    state.textContent = finished ? "Partij beëindigd" : (botThinking ? `${activeBot.name} denkt na…` : "Partij bezig");
    state.classList.toggle("finished", finished);
    document.getElementById("resignBtn").disabled = finished;
    document.getElementById("restartBtn").disabled = false;

    const moves = chess.history();
    const pgn = chess.pgn({ maxWidth: 38, newline: "\n" });
    const navigation = document.getElementById("move-navigation");
    const isReviewAvailable = moves.length > 0;
    navigation.hidden = !isReviewAvailable;
    refreshReviewControls();
    document.getElementById("returnToGameBtn").hidden = !gameStarted;
    document.getElementById("pgn-display").textContent = pgn || "De zetten verschijnen hier automatisch…";
    document.getElementById("pgn-move-count").textContent = `${moves.length} ${moves.length === 1 ? "zet" : "zetten"}`;
    document.getElementById("downloadPgnBtn").disabled = !finished;
    document.getElementById("analyzePgnBtn").disabled = !finished || !isReviewAvailable;
    document.getElementById("pgn-help").textContent = finished
        ? "Analyseer de partij direct op Schaakkanaal of download het PGN-bestand."
        : "De notatie wordt automatisch bijgewerkt. Analyseren en downloaden kan na afloop.";
}

function getReviewPositions() {
    const replay = new Chess(gameStartFen);
    const positions = [replay.fen()];
    for (const move of chess.history({ verbose: true })) {
        replay.move({ from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion } : {}) });
        positions.push(replay.fen());
    }
    return positions;
}

function refreshReviewControls(){
 refreshMaterial();
 const total=chess.history().length, index=reviewIndex??total;
 document.getElementById("firstMoveBtn").disabled=index===0;
 document.getElementById("previousMoveBtn").disabled=index===0;
 document.getElementById("nextMoveBtn").disabled=index>=total;
 document.getElementById("liveMoveBtn").disabled=reviewIndex===null;
 document.getElementById("move-navigation-position").textContent=reviewIndex===null?"Live · "+total:index+" / "+total;
}
function showReviewPosition(direction) {
    clearPremove();
 if(!gameStarted || pendingHumanMove || promotionPending) return;
 const history=chess.history({verbose:true}), total=history.length;
 const index=Math.max(0,Math.min((reviewIndex??total)+direction,total));
 if(index===(reviewIndex??total) && direction!==Infinity)return;
 reviewIndex=index===total?null:index;
 const replay=new Chess(gameStartFen);
 for(let i=0;i<index;i++){const m=history[i];replay.move({from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})});}
 if(index>0 && direction!==Infinity)playMoveSound(history[index-1],replay);
 const target=board, token=++reviewRenderToken;
 target.setPosition(replay.fen(),false).then(()=>{
  if(target!==board||token!==reviewRenderToken)return;
  updateCheckMarker();
 });
 refreshReviewControls();
}
let reviewRenderToken=0;
let promotionPending=false;
function renderLiveBotMove(){
 if(reviewIndex!==null)return Promise.resolve();
 return board.setPosition(chess.fen(),true);
}
function showGameSettings() {
    clearPremove();
    document.getElementById("game-panel").hidden = true;
    document.getElementById("bot-options").hidden = false;
    document.getElementById("returnToGameBtn").hidden = false;
    syncPracticeNotice();
}

function showGameAgain() {
    reviewIndex=null; ++reviewRenderToken;
    document.getElementById("bot-options").hidden = true;
    document.getElementById("game-panel").hidden = false;
    syncPracticeNotice();
    board.setPosition(chess.fen(), true).then(() => updateCheckMarker());
    updateGameStatus();
}

function setGameHeaders() {
    chess.header("Event", `CommunityBots – ${activeBot.name}`, "Site", "https://schaakkanaal.nl", "Date", new Date().toISOString().slice(0,10).replaceAll("-","."), "White", playerColor==="w"?"Speler":activeBot.pgnName, "Black", playerColor==="b"?"Speler":activeBot.pgnName, "Result","*");
    chess.header(playerColor==="w"?"BlackElo":"WhiteElo",String(botElo));
}

function resignGame() {
    clearPremove();
    if (!gameStarted || gameFinished || chess.isGameOver()) return;
    const result = playerColor === "w" ? "0-1" : "1-0";
    gameFinished = true;
    botRequestId++;
    stopMarioEngineSearch();
    botThinking = false;
    pendingHumanMove = null;
    chess.header("Result", result);
    updateGameStatus();
}

function restartGame() {
    if (!gameStarted) return;
    startGame();
}

function sendPgnToAnalysis() {
    if (!gameStarted || !(gameFinished || chess.isGameOver())) return;
    if (!chess.history().length) return;

    const result = getPgnResult();
    chess.header("Result", result);
    const pgn = chess.pgn({ maxWidth: 80, newline: "\n" });
    if (!pgn.trim()) return;

    try {
        // Same-tab navigation preserves sessionStorage for the analysis page.
        sessionStorage.setItem("schaakkanaal-analysis-pgn", pgn + "\n");
        if (window.SchaakMusicPlayer?.navigate) {
            window.SchaakMusicPlayer.navigate("/analyse/?review=1");
        } else {
            window.location.assign("/analyse/?review=1");
        }
    } catch (error) {
        console.error("PGN-overdracht naar SchaakAnalyse mislukt:", error);
        status.textContent = "De partij kon niet automatisch worden doorgestuurd. Download het PGN-bestand en upload het op de analysepagina.";
    }
}

function downloadPgn() {
    if (!gameStarted || !(gameFinished || chess.isGameOver())) return;
    const result = getPgnResult();
    chess.header("Result", result);
    const pgn = chess.pgn({ maxWidth: 80, newline: "\n" });
    const blob = new Blob([pgn + "\n"], { type: "application/x-chess-pgn;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeBot.pgnName}-${new Date().toISOString().slice(0,10)}.pgn`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function ensureCheckGlowGradient() {
    const svg = el.querySelector("svg");
    if (!svg || svg.querySelector("#checkGlowGradient")) return;
    const ns = "http://www.w3.org/2000/svg";
    let defs = svg.querySelector("defs");
    if (!defs) {
        defs = document.createElementNS(ns, "defs");
        svg.insertBefore(defs, svg.firstChild);
    }
    const gradient = document.createElementNS(ns, "radialGradient");
    gradient.setAttribute("id", "checkGlowGradient");
    gradient.setAttribute("cx", "50%");
    gradient.setAttribute("cy", "50%");
    gradient.setAttribute("r", "72%");
    [["0%", "#c92f2f", "0.42"], ["48%", "#d93636", "0.24"], ["100%", "#d93636", "0"]].forEach(([offset, color, opacity]) => {
        const stop = document.createElementNS(ns, "stop");
        stop.setAttribute("offset", offset);
        stop.setAttribute("stop-color", color);
        stop.setAttribute("stop-opacity", opacity);
        gradient.appendChild(stop);
    });
    defs.appendChild(gradient);
}

function updateCheckMarker() {
    if (!board) return;
    ensureCheckGlowGradient();
    board.removeMarkers(CHECK_MARKER);
    paintPremove();
    const position=reviewIndex===null?chess:new Chess(getReviewPositions()[reviewIndex]);
    if (!position.isCheck()) return;
    const checkedColor = position.turn();
    const king = position.board().flat().find(piece => piece && piece.type === "k" && piece.color === checkedColor);
    if (king) board.addMarker(CHECK_MARKER, king.square);
}

function syncPosition(animate = true) {
    return board.setPosition(chess.fen(), animate).then(() => {
        updateCheckMarker();
        updateGameStatus();
    });
}

function afterHumanMove() {
    updateCheckMarker();
    updateGameStatus();
    if (!isGameOver()) requestBotMove();
}

async function waitMinimumThinkTime(startTime) {
    const elapsed = Date.now() - startTime;
    const remaining = 2000 - elapsed;
    if (remaining > 0) {
        await new Promise(resolve => setTimeout(resolve, remaining));
    }
}

// Cassablanca: deliberately tiny repertoire, selected by exact move history.
function chooseCassablancaBookMove() {
    const h=chess.history();
    const weighted=entries=>{
        let roll=Math.random()*100;
        for(const [move,weight] of entries){roll-=weight;if(roll<0)return move;}
        return entries[entries.length-1][0];
    };
    const k=h.join(" ");
    if(k==="")return weighted([["d4",45],["e4",30],["Nf3",15],["c4",10]]);
    if(k==="e4")return weighted([["e5",35],["c6",30],["e6",25],["d6",10]]);
    if(k==="d4")return weighted([["d5",70],["Nf6",30]]);
    if(k==="e4 d6 d4")return "Nf6";
    if(k==="e4 d6 d4 Nf6 Nc3")return "e5";
    if(k==="d4 Nf6 c4")return Math.random()<1/3?"c5":"e6";
    if(k==="d4 Nf6 c4 c5 d5")return "e6";
    if(k==="d4 d5 c4")return Math.random()<4/7?"e6":"c6";
    if(k==="d4 Nf6 c4 e6 Nc3")return "Bb4";
    return null;
}

async function requestBotMove() {
    if (!gameStarted || botThinking || isGameOver() || chess.turn() === playerColor) return;

    const requestId = ++botRequestId;
    const thinkingStartedAt = Date.now();
    const fenAtRequest = chess.fen();
    botThinking = true;
    updateGameStatus();

    try {
        if (!practice && activeBot.id === "dimitri") {
            await loadOpeningBook();
            if(requestId!==botRequestId)return;
            if(chess.fen()!==fenAtRequest)throw new Error("Stelling gewijzigd tijdens laden openingsboek.");
            const bookSan=chooseOpeningBookMove();
            if(bookSan){
                await waitMinimumThinkTime(thinkingStartedAt);
                if(requestId!==botRequestId)return;
                const bookMove=chess.move(bookSan);
                if(bookMove){playMoveSound(bookMove);await renderLiveBotMove();updateCheckMarker();return;}
                console.warn("Boekzet ongeldig; Maia neemt over",bookSan);
            }
        }
        if (!practice && activeBot.id === "cassablanca") {
            const san=chooseCassablancaBookMove();
            const legal=chess.moves({verbose:true}).find(m=>m.san===san);
            if(legal){
                await waitMinimumThinkTime(thinkingStartedAt);
                if(requestId!==botRequestId)return;
                const move=chess.move(legal.san);
                playMoveSound(move);
                await renderLiveBotMove();
                updateCheckMarker();
                return;
            }
        }
        if (!practice && activeBot.id === "mario") {
            try {
                await loadMarioOpeningBook();
            } catch (bookError) {
                // Het repertoire is optioneel: bij een laadfout blijft Mario spelen via ACAS.
            }
            if (requestId !== botRequestId) return;
            if (chess.fen() !== fenAtRequest) throw new Error("Stelling gewijzigd tijdens laden Mario's openingsboek.");
            const bookUci = chooseMarioOpeningBookMove();
            if (bookUci) {
                await waitMinimumThinkTime(thinkingStartedAt);
                if (requestId !== botRequestId) return;
                const bookMove = chess.move({
                    from: bookUci.slice(0, 2),
                    to: bookUci.slice(2, 4),
                    ...(bookUci.length === 5 ? { promotion: bookUci[4] } : {})
                });
                if (bookMove) {
                    playMoveSound(bookMove);
                    await renderLiveBotMove();
                    updateCheckMarker();
                    botDiag("Opening book move",{bot:"mario",move:bookMove.san});
                    console.info("Mario: persoonlijke openingsboekzet", bookMove.san);
                    return;
                }
                console.warn("Mario-openingsboek bevatte een ongeldige zet; ACAS Fusion neemt over.", bookUci);
            }
        }

        // Queenie's opening signature is independent of the shared engine.
        if (!practice && activeBot.id === "queenie") {
            const fullmove = Number(fenAtRequest.split(" ")[5]);
            const home = fenAtRequest.split(" ")[1] === "w" ? "d1" : "d8";
            const alreadyDeveloped = chess.history({verbose:true}).some(m =>
                m.color === fenAtRequest.split(" ")[1] && m.piece === "q" && m.from === home);
            if (fullmove >= 2 && !alreadyDeveloped) {
                const candidates = chess.moves({verbose:true}).filter(m => {
                    if (m.piece !== "q" || m.from !== home) return false;
                    const trial = new Chess(fenAtRequest);
                    trial.move({from:m.from,to:m.to});
                    // Never deliberately leave the queen immediately capturable.
                    return !trial.moves({verbose:true}).some(reply => reply.to === m.to && reply.captured === "q");
                });
                if (candidates.length) {
                    const chosen = candidates[Math.floor(Math.random()*candidates.length)];
                    await waitMinimumThinkTime(thinkingStartedAt);
                    if (requestId !== botRequestId || chess.fen() !== fenAtRequest) return;
                    const move = chess.move({from:chosen.from,to:chosen.to});
                    if (move) {
                        playMoveSound(move);
                        await renderLiveBotMove();
                        updateCheckMarker();
                        botDiag("Queenie queen development",{move:move.san});
                        return;
                    }
                }
            }
        }

        if(!practice && activeBot.useOpeningBook && activeBot.communityBookLimit && Number(chess.fen().split(" ")[5])<=activeBot.communityBookLimit){
            const positions=await loadCommunityBook();
            if(requestId!==botRequestId)return;
            const uci=chooseCommunityBookMove(positions);
            if(uci){
                await new Promise(resolve=>setTimeout(resolve,300));
                if(requestId!==botRequestId)return;
                const move=chess.move({from:uci.slice(0,2),to:uci.slice(2,4),...(uci.length===5?{promotion:uci[4]}:{})});
                if(move){playMoveSound(move);await renderLiveBotMove();updateCheckMarker();botDiag("Opening book move",{bot:activeBot.id,move:move.san});return;}
            }
        }
        if (activeBot.communityBookLimit || activeBot.id === "mario" || activeBot.id === "cassablanca" || activeBot.id === "dimitri") {
            status.textContent = `${activeBot.name}: engine wordt geladen…`;
            const uci = await requestMarioEngineMove(fenAtRequest, requestId);
            if (requestId !== botRequestId) return;
            if (chess.fen() !== fenAtRequest) throw new Error("De stelling is tijdens het denken gewijzigd; Mario's zet is niet uitgevoerd.");
            if (typeof uci !== "string" || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) throw new Error(`ACAS Fusion gaf geen geldige zet terug: ${String(uci)}`);
            await waitMinimumThinkTime(thinkingStartedAt);
            if (requestId !== botRequestId) return;
            const marioMove = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), ...(uci.length === 5 ? { promotion: uci[4] } : {}) });
            if (!marioMove) throw new Error(`ACAS Fusion gaf een ongeldige zet: ${uci}`);
            playMoveSound(marioMove);
            await renderLiveBotMove();
            updateCheckMarker();
            console.info("Mario: ACAS-zet uitgevoerd", marioMove.san);
            return;
        }

        console.info(`${activeBot.name}: Maia-3 aanvragen`,fenAtRequest);
        status.textContent = "Maia wordt geladen…";
        const engine = await getMaia();
        if (requestId !== botRequestId) return;
        if (chess.fen() !== fenAtRequest) throw new Error("De stelling is tijdens het laden van Maia gewijzigd; zet niet uitgevoerd.");

        // Geef Maia de volledige partijgeschiedenis mee. Zo kan het model
        // gebruikmaken van de zetten die tot deze stelling hebben geleid.
        const priorMoves = chess.history({ verbose: true }).map(move =>
            move.from + move.to + (move.promotion || "")
        );
        const result = await engine.predict({
            fen: fenAtRequest,
            selfElo: botElo,
            priorMoves
        });

        await waitMinimumThinkTime(thinkingStartedAt);
        if (requestId !== botRequestId) return;
        if (chess.fen() !== fenAtRequest) throw new Error("De stelling is tijdens het denken gewijzigd; zet niet uitgevoerd.");

        const uci = result?.bestMove;
        if (typeof uci !== "string" || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) {
            throw new Error(`Maia gaf geen geldige zet terug: ${String(uci)}`);
        }

        const engineMove = chess.move({
            from: uci.slice(0, 2),
            to: uci.slice(2, 4),
            ...(uci.length === 5 ? { promotion: uci[4] } : {})
        });
        if (!engineMove) throw new Error(`Maia gaf een ongeldige zet: ${uci}`);
        playMoveSound(engineMove);

        await renderLiveBotMove();
        updateCheckMarker();
        console.info("DimitriBot: Maia-zet uitgevoerd", engineMove.san, result);
    } catch (error) {
        if (requestId === botRequestId) {
            console.error("DimitriBot Maia-fout:", error);
            status.textContent = `Maia-fout: ${error.message}`;
        }
    } finally {
        if (requestId === botRequestId) {
            botThinking = false;
            updateGameStatus();
            executePremove();
        }
    }
}

function handlePromotion(event) {
    const promotions = chess.moves({ square: event.squareFrom, verbose: true })
        .filter(move => move.to === event.squareTo && move.promotion);
    if (!promotions.length) return false;

    const movingColor = chess.turn() === "w" ? COLOR.white : COLOR.black;
    promotionPending=true;
    event.chessboard.showPromotionDialog(event.squareTo, movingColor, result => {
        promotionPending=false;
        if (result.type === PROMOTION_DIALOG_RESULT_TYPE.pieceSelected) {
            const promotion = result.piece.charAt(1);
            const move = chess.move({ from: event.squareFrom, to: event.squareTo, promotion });
            if (move) { playMoveSound(move); syncPosition(true).then(afterHumanMove); }
        } else {
            event.chessboard.setPosition(chess.fen(), true);
            updateCheckMarker();
            updateGameStatus();
        }
    });
    return true;
}

// Experimental single premove. Never mutate the game before the bot finishes.
let queuedPremove=null, premoveOrigin=null, premovePointer=null, premoveGesture=null;
function paintPremove(){
 for(const square of wrap.querySelectorAll(".premove-glow"))square.classList.remove("premove-glow");
 const mode=getBoardMoveMode();
 paintMoveSelection(el,mode==="click"&&!queuedPremove?premoveOrigin:null,"sk-premove-selection");
 // A queued premove retains its distinct red preview; a drag-only tap
 // never leaves a selection, while a click-only origin uses the board theme.
 const origin=queuedPremove?.from??(mode==="both"?premoveOrigin:null);
 for(const square of [origin,queuedPremove?.to]){
  if(square)wrap.querySelector('.board [data-square="'+square+'"]')?.classList.add("premove-glow");
 }
 // Pure SVG preview, independent of chess.js and board position.
 for(const hidden of wrap.querySelectorAll(".premove-covered"))hidden.classList.remove("premove-covered");
 for(const ghost of wrap.querySelectorAll(".premove-ghost"))ghost.remove();
 if(!queuedPremove)return;
 const target=wrap.querySelector('.board [data-square="'+queuedPremove.to+'"]');
 const piece=chess.get(queuedPremove.from);
 if(!target||!piece||!target.ownerSVGElement)return;
 const bounds=target.getBBox();
 const ns="http://www.w3.org/2000/svg";
 const ghost=document.createElementNS(ns,"svg");
 ghost.setAttribute("class","premove-ghost");
 ghost.setAttribute("x",bounds.x);ghost.setAttribute("y",bounds.y);
 ghost.setAttribute("width",bounds.width);ghost.setAttribute("height",bounds.height);
 ghost.setAttribute("viewBox","0 0 40 40");
 ghost.setAttribute("aria-hidden","true");
 const use=document.createElementNS(ns,"use");
 const id="#"+piece.color+piece.type;
 use.setAttribute("href",id);use.setAttributeNS("http://www.w3.org/1999/xlink","xlink:href",id);
 ghost.append(use);
 target.parentNode.append(ghost);
 // Hide only the rendered piece at the destination, never the game state.
 for(const rendered of wrap.querySelectorAll(`.pieces [data-square="${queuedPremove.to}"], .piece[data-square="${queuedPremove.to}"]`)){
  rendered.classList.add("premove-covered");
 }
}
function clearPremove(){queuedPremove=null;premoveOrigin=null;premovePointer=null;premoveGesture=null;paintPremove();}
function canQueuePremove(){return gameStarted&&!gameFinished&&!isGameOver()&&reviewIndex===null&&botThinking&&chess.turn()!==playerColor;}
function premoveSquare(event){const field=document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-square]");return field&&el.contains(field)?field.getAttribute("data-square"):null;}
function queuePremoveTo(square){queuedPremove={from:premoveOrigin,to:square};premoveOrigin=null;premovePointer=null;premoveGesture=null;paintPremove();}
el.addEventListener("pointerdown",event=>{
 if(event.button===2){clearPremove();return;}
 if(event.button!==0||!event.isPrimary||!canQueuePremove())return;
 const square=premoveSquare(event);
 if(!square)return;
 event.preventDefault();event.stopImmediatePropagation();
 const piece=chess.get(square),mode=getBoardMoveMode();
 if(mode==="click"){
  premoveGesture={id:event.pointerId,square,x:event.clientX,y:event.clientY,moved:false,mode};return;
 }
 if(mode==="both"&&premoveOrigin&&square!==premoveOrigin){queuePremoveTo(square);return;}
 clearPremove();
 if(piece?.color===playerColor){
  premoveOrigin=square;premovePointer=event.pointerId;
  if(mode==="drag")premoveGesture={id:event.pointerId,square,x:event.clientX,y:event.clientY,moved:false,mode};
  paintPremove();
 }
},true);
window.addEventListener("pointermove",event=>{
 const g=premoveGesture;if(g?.id===event.pointerId&&(Math.abs(event.clientX-g.x)>4||Math.abs(event.clientY-g.y)>4))g.moved=true;
},true);
window.addEventListener("pointerup",event=>{
 const g=premoveGesture;
 if(g?.id===event.pointerId){
  premoveGesture=null;premovePointer=null;
  if(!canQueuePremove()||getBoardMoveMode()!==g.mode){clearPremove();return;}
  const square=premoveSquare(event),moved=g.moved||Math.abs(event.clientX-g.x)>4||Math.abs(event.clientY-g.y)>4;
  if(g.mode==="drag"){
   if(moved&&square&&premoveOrigin&&square!==premoveOrigin)queuePremoveTo(square);else clearPremove();
  }else if(!moved&&square===g.square){
   if(square===premoveOrigin){clearPremove();return;}
   if(chess.get(square)?.color===playerColor){clearPremove();premoveOrigin=square;paintPremove();}
   else if(premoveOrigin)queuePremoveTo(square);
   else clearPremove();
  }
  return;
 }
 if(premovePointer!==event.pointerId)return;
 premovePointer=null;
 if(!canQueuePremove()){clearPremove();return;}
 const square=premoveSquare(event);
 if(square&&premoveOrigin&&square!==premoveOrigin)queuePremoveTo(square);
},true);
window.addEventListener("pointercancel",clearPremove);
window.addEventListener(MOVE_MODE_EVENT,()=>{if(el.isConnected){clearPremove();clearOrigin();}});
window.addEventListener("storage",event=>{if(el.isConnected&&(event.key===MOVE_MODE_KEY||event.key===null)){clearPremove();clearOrigin();}});
function executePremove(){
 const move=queuedPremove;clearPremove();
 if(!move||!gameStarted||gameFinished||isGameOver()||reviewIndex!==null||chess.turn()!==playerColor)return;
 const legal=chess.moves({square:move.from,verbose:true}).find(m=>m.to===move.to&&(!m.promotion||m.promotion==="q"));
 if(!legal)return;
 const played=chess.move({from:legal.from,to:legal.to,...(legal.promotion?{promotion:legal.promotion}:{})});
 if(played){playMoveSound(played);syncPosition(true).then(afterHumanMove).catch(console.error);}
}
function inputHandler(event) {
    if (!gameStarted || reviewIndex!==null) return false;
    // De engine krijgt exclusief de beurt; invoer van de speler wordt dan geweigerd.
    if (botThinking || chess.turn() !== playerColor || isGameOver()) return false;
    if (event.type === INPUT_EVENT_TYPE.movingOverSquare) return;

    if (event.type !== INPUT_EVENT_TYPE.moveInputFinished) {
        event.chessboard.removeLegalMovesMarkers?.();
    }

    if (event.type === INPUT_EVENT_TYPE.moveInputStarted) {
        const legalMoves = chess.moves({ square: event.squareFrom, verbose: true });

        // Mogelijke zetten blijven intern beschikbaar, maar worden niet op het bord gemarkeerd.
        return legalMoves.length > 0;
    }

    if (event.type === INPUT_EVENT_TYPE.validateMoveInput) {
        const candidates = chess.moves({ square: event.squareFrom, verbose: true })
            .filter(move => move.to === event.squareTo);
        if (!candidates.length) return false;
        if (candidates.some(move => move.promotion)) return handlePromotion(event);

        // Belangrijk: de spelstand wordt pas bijgewerkt bij moveInputFinished.
        // Zo wachten we niet op de interne moveInputProcess-promise van het bord.
        pendingHumanMove = { from: event.squareFrom, to: event.squareTo };
        return true;
    }

    if (event.type === INPUT_EVENT_TYPE.moveInputFinished) {
        const moveData = pendingHumanMove;
        pendingHumanMove = null;
        if (event.legalMove && moveData) {
            const move = chess.move(moveData);
            if (move) {
                playMoveSound(move);
                syncPosition(true).then(afterHumanMove).catch(error => {
                    console.error("Bord synchroniseren mislukt:", error);
                    status.textContent = `Bordfout: ${error.message}`;
                });
            }
        }
        return false;
    }
    return false;
}

function build() {
    clearPremove();
    clearOrigin();
    if (board) board.destroy();
    board = new Chessboard(el, {
    moveModeCanSelect:square=>gameStarted&&!gameFinished&&reviewIndex===null&&!promotionPending&&!botThinking&&!isGameOver()&&chess.turn()===playerColor&&chess.get(square)?.color===playerColor,

        position: reviewIndex===null?chess.fen():getReviewPositions()[reviewIndex],
        orientation,
        assetsUrl,
        assetsCache: true,
        style: {
            aspectRatio: 1,
            showCoordinates: coordinateMode !== "off",
            borderType: BORDER_TYPE.frame,
            pieces: { file: new URL(`pieces/png/${pieces}.svg`, document.baseURI).href }
        },
        extensions: [
            { class: Markers },
            { class: RightClickAnnotator },
            { class: PromotionDialog }
        ]
    });
    board.enableMoveInput(inputHandler);
    applyTheme();
    updateCheckMarker();
    updateGameStatus();
}

function applyTheme() {
    wrap.classList.remove("theme-classic-wood", "theme-tournament", "theme-anthracite", "theme-ocean", "theme-lavender", "theme-minimalist", "theme-mahogany", "theme-night","theme-wood2","theme-maple","theme-maple2","theme-canvas","theme-green-plastic","theme-bordeaux","theme-ice-classic","theme-ice-soft","theme-walnut-deluxe","theme-smoked-oak","theme-natural-wood","theme-emerald","theme-slate","theme-botanical","theme-ruby","theme-royal-blue");
    wrap.classList.add(`theme-${theme}`);
}

async function switchPieceSet(nextSet) {
    const requestNumber = ++pieceLoadNumber;
    const spriteUrl = new URL(`pieces/png/${nextSet}.svg`, document.baseURI).href;
    status.textContent = `${nextSet} wordt geladen…`;
    try {
        const response = await fetch(spriteUrl, { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const svgText = await response.text();
        const parsed = new DOMParser().parseFromString(svgText, "image/svg+xml");
        if (parsed.querySelector("parsererror")) throw new Error("Het SVG-bestand is ongeldig.");
        const missing = pieceIds.filter(id => !parsed.getElementById(id));
        if (missing.length) throw new Error("Ontbrekende stukken: " + missing.join(", "));
        if (requestNumber !== pieceLoadNumber) return;
        const spriteCache = document.getElementById("cm-chessboard-sprite");
        if (!spriteCache) throw new Error("De interne sprite-cache is niet gevonden.");
        spriteCache.innerHTML = svgText;
        board.props.style.pieces.file = spriteUrl;
        board.view.redrawPieces();
        pieces = nextSet;
        try{localStorage.setItem('schaakkanaal-board-pieces',pieces)}catch{}
        updateGameStatus();
    } catch (error) {
        if (requestNumber !== pieceLoadNumber) return;
        status.textContent = `Wisselen mislukt: ${error.message}`;
        document.getElementById("pieceSet").value = pieces;
        console.error("DimitriBot stukset:", error);
    }
}

let statsGame = null;
function finishStatsGame(result) {
    if (!statsGame) return;
    const g = statsGame;
    statsGame = null;
    const extra = {bot_name:g.bot_name, game_id:g.game_id, game_result:result,
        duration_seconds:Math.min(86400,Math.max(0,Math.round((performance.now()-g.started)/1000)))};
    window.SchaakkanaalStats?.track("bot_detail_finished", extra);
}
window.addEventListener("pagehide", e => { if (!e.persisted) finishStatsGame("abandoned"); });

function startGame() {
    clearPremove();
    finishStatsGame("abandoned");
    botRequestId++;
    stopMarioEngineSearch();
    botThinking = false;
    pendingHumanMove = null;
    playerColor=document.getElementById("playerColor").value;
    botElo=(activeBot.internalElo!==null)?activeBot.internalElo:(Number(document.getElementById("botStrength").value)||1500);
    orientation=playerColor==="w"?COLOR.white:COLOR.black;
    document.getElementById("gameBotName").textContent=activeBot.name;
    setBotAvatar(document.getElementById("gameBotAvatar"), activeBot.id);
    document.getElementById("game-elo-label").textContent=`Elo ${activeBot.displayElo??botElo}`;
    document.getElementById("game-strength-label").textContent="";
    endSoundPlayed = false;
    gameFinished = false;
    reviewIndex = null;
    botMateAnimationPlayed = false;
    gameResultModalShown = false;
    hideGameResultModal();
    if (botMateOverlay) { botMateOverlay.hidden = true; botMateOverlay.style.display = "none"; }
    gameStarted = true;
    window.SchaakkanaalStats?.track("bot_game_started");
    try {
        if (localStorage.getItem("schaakkanaal_stats_disabled") !== "1") {
            statsGame = {bot_name:activeBot.name, game_id:crypto.randomUUID(), started:performance.now()};
            window.SchaakkanaalStats?.track("bot_detail_started", statsGame);
        }
    } catch {}
    reviewIndex=null; promotionPending=false; ++reviewRenderToken;
    gameStartFen=practice?.fen||INITIAL_FEN;
    chess.load(gameStartFen);
    setGameHeaders();
    document.getElementById("bot-gallery").hidden = true;
    document.getElementById("bot-options").hidden = true;
    document.getElementById("game-panel").hidden = false;
    build();
    refreshGamePanel();
    playSound(startSound);
    if (chess.turn() !== playerColor) requestBotMove();
}

function returnToBotGallery() {
    document.getElementById("bot-options").hidden = true;
    resetToStartingPosition();
    document.getElementById("returnToGameBtn").hidden = true;
    document.getElementById("bot-gallery").hidden = false;
    syncPracticeNotice();
    status.textContent = "Kies een tegenstander";
}

function resetToStartingPosition() {
    clearPremove();
    finishStatsGame("abandoned");
    botRequestId++;
    stopMarioEngineSearch();
    botThinking = false;
    pendingHumanMove = null;
    gameStarted = false;
    gameFinished = false;
    endSoundPlayed = false;
    botMateAnimationPlayed = false;
    if (botMateOverlay) { botMateOverlay.hidden = true; botMateOverlay.style.display = "none"; }
    reviewIndex=null; promotionPending=false; ++reviewRenderToken;
    gameStartFen=practice?.fen||INITIAL_FEN;
    chess.load(gameStartFen);
    orientation = practice&&document.getElementById("playerColor").value==="b"?COLOR.black:COLOR.white;
    build();
    status.textContent = "Kies een tegenstander en start een partij";
}

function syncPracticeNotice(){
 const notice=document.getElementById("practiceNotice");
 if(notice)notice.hidden=(!practice&&!practiceError)||(gameStarted&&!document.getElementById("game-panel").hidden);
}
const practiceNotice=document.getElementById("practiceNotice");
if(practiceNotice&&(practice||practiceError)){
 practiceNotice.hidden=false;
 if(practice){
  document.getElementById("practiceTurn").textContent=chess.turn()==="w"?"Wit aan zet":"Zwart aan zet";
  document.getElementById("playerColor").value=chess.turn();
  orientation=chess.turn()==="w"?COLOR.white:COLOR.black;syncColorChoice();
 }else{
  document.getElementById("practiceTurn").textContent=practiceMessage(practiceError);
  document.getElementById("practiceNoticeTitle").textContent="Stelling niet beschikbaar";
 }
 document.getElementById("practiceNormal").onclick=()=>{
  if(gameStarted&&!gameFinished&&!chess.isGameOver()&&!confirm(document.documentElement.lang==="en"?"End this game and return to the starting position?":"Stop deze partij en terug naar de beginstelling?"))return;
  practice=null;practiceError=null;const url=new URL(location.href);url.searchParams.delete("practice");url.searchParams.delete("from");history.replaceState(history.state,"",url);
  practiceNotice.hidden=true;returnToBotGallery();refreshGamePanel();
 };
}
build();
status.textContent = "Kies een tegenstander en start een partij";
refreshGamePanel();

function setBotAvatar(target, botId) {
    target.replaceChildren();
    target.classList.toggle("flippo-avatar", botId === "flippo");
    target.classList.toggle("mario-avatar", botId === "mario" || botId === "cassablanca" || !!BOT_CONFIGS[botId]?.communityBookLimit);
    if(BOT_CONFIGS[botId]?.communityBookLimit){const img=document.createElement("img");img.src=BOT_CONFIGS[botId].avatarFile||BOT_CONFIGS[botId].name+".png";img.alt=BOT_CONFIGS[botId].name;target.append(img);return;}
    if(botId==="cassablanca"){const img=document.createElement("img");img.src="cassablanca-avatar.jpg?v=2.3.64";img.alt="Cassablanca";target.append(img);return;}
    if (botId === "mario") {
        const source = document.querySelector("#marioBotCard .bot-image img");
        if (source) {
            const image = source.cloneNode(true);
            image.alt = "Mario en Manley";
            target.appendChild(image);
        } else {
            target.textContent = "M";
        }
    } else if (botId === "dimitri") {
        const source = document.querySelector("#dimitriBotCard .bot-image img");
        if (source) {
            const image = source.cloneNode(true);
            image.alt = "Dimitri";
            target.appendChild(image);
        } else {
            target.textContent = "D";
        }
    } else {
        target.textContent = "♞";
    }
}

const characterProfiles={
 tiemo:{"title":"De dynamische tacticus","quote":"Geef mijn stukken de ruimte en de tactiek volgt vanzelf.","bio":"Tiemo opent bij voorkeur met 1.e4 en houdt van dynamische stellingen. Zijn speelstijl kenmerkt zich door tactische scherpte, actief stukkenspel en een solide eindspel.","values":[70,80,60,80,60,60]},
 rens:{"title":"De tactische strateeg","quote":"Waarom beginnen met een pion als je ook een paard hebt?","bio":"Rens, ook wel bekend als Snertensoep, speelt ontzettend graag 1.Pf3. Hij is altijd op zoek naar leuke tactiekjes en combineert dat met positioneel spel. In het eindspel valt er voor Rens nog wat winst te behalen.","values":[70,80,70,60,50,70]},

 bob:{"title":"De enthousiaste beginner","quote":"Gewoon lekker schaken!","bio":"Bob is nog niet zo lang aan het schaken, maar speelt met ontzettend veel plezier. Hij ontdekt iedere partij weer iets nieuws. Soms zelfs dat zijn dame al drie zetten aangevallen staat.","values":[60,55,45,45,50,45]},
 sophie:{"title":"De rustige denker","quote":"Eerst denken, dan zetten.","bio":"Sophie houdt van overzichtelijke stellingen en neemt liever geen onnodige risico's. Ze verliest liever een pion dan haar geduld.","values":[45,50,60,55,55,60]},
 luna:{"title":"De nieuwsgierige ontdekker","quote":"Wat zou er gebeuren als ik dit speel?","bio":"Voor Luna is iedere schaakpartij een experiment. Ze probeert graag nieuwe ideeën uit. Of die ideeën ook goed zijn, ontdekt ze meestal tijdens de partij.","values":[55,65,55,50,45,50]},
 arthur:{"title":"De praktische clubschaker","quote":"Waarom moeilijk doen als het makkelijk kan?","bio":"Arthur is een typische clubschaker. Een kop koffie, een schaakbord en een gezellige tegenstander. Hij houdt van logisch schaak en heeft weinig behoefte aan ingewikkelde theorie.","values":[55,60,65,60,65,55]},
 helena:{"title":"De beheerste concurrent","quote":"Geduld is ook een wapen.","bio":"Helena speelt beheerst en laat zich niet snel uit haar concentratie brengen. Ze heeft geen uitgesproken specialiteit, maar is op vrijwel alle onderdelen van het schaken gevaarlijk.","values":[65,70,75,70,60,75]},
 magnusson:{"title":"De complete schaker","quote":"Elke stelling biedt mogelijkheden.","bio":"Magnusson heeft jarenlang gewerkt aan alle aspecten van zijn spel. Hij hoeft niet spectaculair te winnen. Een klein voordeeltje op zet twaalf is voor hem soms al voldoende.","values":[80,85,90,90,85,85]},
 henk:{"title":"De kampioen van de afruil","quote":"Met minder stukken kun je ook minder stukken verliezen.","bio":"Henk komt al tientallen jaren op de schaakclub. Van ingewikkelde stellingen moet hij niets hebben. Het liefst ruilt hij alles af, zodat hij rustig zijn kopje koffie kan opdrinken tijdens het eindspel.","values":[25,40,55,75,98,65]},
 boris:{"title":"De pionnenmaarschalk","quote":"Een pion die stilstaat, is een pion die niets doet.","bio":"Boris houdt van ruimte, oprukkende pionnen en een tegenstander die steeds minder bewegingsvrijheid heeft. Achteruitgaan staat niet in zijn woordenboek.","values":[95,70,80,55,25,40]},
 igor:{"title":"De onneembare vesting","quote":"Aanvallen? Waarom? Jij moet toch winnen?","bio":"Igor heeft alle tijd van de wereld. Hij bouwt zijn verdediging zorgvuldig op en wacht geduldig totdat zijn tegenstander zichzelf in de problemen brengt.","values":[15,65,85,75,60,98]},
 viktorija:{"title":"De tactische roofvogel","quote":"Weet je zeker dat die pion gedekt staat?","bio":"Viktorija ziet combinaties waar anderen alleen maar stukken zien. Ze voelt zich uitstekend thuis in ingewikkelde stellingen. Een rustige partij vindt ze eigenlijk maar zonde van haar tijd.","values":[85,98,70,75,40,70]},
 professor:{"title":"De arrogante openingsspecialist","quote":"Ik heb nooit eindspelen gestudeerd. Dat hoeft ook niet. Ik versla je al in de opening.","bio":"Professor heeft zijn hele leven besteed aan het bestuderen van openingstheorie. Hij kent talloze varianten en voelt zich superieur aan vrijwel iedere tegenstander. Maar wie zijn openingsvoorbereiding overleeft en het eindspel bereikt, ontdekt al snel dat de professor lang niet alles weet.","values":[60,95,95,30,25,80]},
 kevin:{"title":"De fanatieke aanvalsschaker","quote":"HE SACRIFICES THE ROOOOOOOK!","bio":"Kevin kijkt iets te veel naar GothamChess. Hij droomt van spectaculaire offers, koningsaanvallen en briljante zetten. Helaas is zijn enthousiasme vaak groter dan zijn rekenvermogen. Zodra de dames van het bord verdwijnen, begint hij zich af te vragen waarom hij eigenlijk nog speelt.","values":[95,65,25,15,40,20]},
 queenie:{"title":"De dame op avontuur","quote":"Waarom zou ik mijn sterkste stuk thuislaten?","bio":"Queenie vertrouwt blind op haar dame. Waar andere schakers rustig hun paarden en lopers ontwikkelen, stuurt zij haar dame het liefst direct op avontuur. Soms briljant, soms volkomen onverantwoord.","values":[90,85,35,65,15,45]},
 romeo:{"title":"De romantische gambietspeler","quote":"Een pion is een kleine prijs voor een beetje romantiek.","bio":"Romeo offert graag materiaal voor initiatief en avontuur. Hij houdt van open lijnen, snelle aanvallen en verrassende gambieten. Overleef je zijn aanval, dan liggen er kansen in het eindspel.","values":[95,80,40,30,15,35]},
 frederik:{"title":"De klassieke meester","quote":"Beheers het centrum, ontwikkel je stukken en de rest volgt vanzelf.","bio":"Frederik gelooft in klassieke openingsprincipes, gezonde stellingen en actief stukspel. Hij kent zijn theorie, maar vertrouwt daarna op zijn positionele inzicht.","values":[45,65,90,60,55,80]},
 fred:{"title":"De eeuwige optimist","quote":"Een pion offeren? Ik was hem gewoon vergeten.","bio":"Fred speelt spontaan, ziet graag aanvalskansen en vergeet soms zijn eigen stukken te verdedigen.","values":[70,30,20,20,35,15]},
 isabelle:{title:"De voorzichtige denker",quote:"Een goede verdediging is ook een vorm van aanval.",bio:"Isabelle ontwikkelt rustig haar stukken, houdt van veilige stellingen en neemt liever te weinig dan te veel risico. Soms laat ze daardoor mooie aanvalskansen liggen.",values:[25,40,60,45,70,80]},
 celine:{"title":"De creatieve clubschaker","quote":"Een beetje risico maakt het leven leuker.","bio":"Celine houdt van actieve stukken en initiatief. Ze ziet overal mogelijkheden en is soms iets te optimistisch.","values":[80,70,55,50,40,45]},
 victor:{"title":"De veelzijdige allrounder","quote":"Een goede stelling speelt zichzelf niet.","bio":"Victor speelt veelzijdig en evenwichtig, met een lichte voorkeur voor actief stukkenspel.","values":[65,75,80,75,60,75]},
 flippo:{title:"Maia 3",quote:"Kies zelf je speelsterkte.",bio:"Flippo is een gewone Maia 3-bot zonder aangepaste persoonlijkheid. Kies zelf de gewenste rating.",values:null},
 dimitri:{title:"De positionele strateeg",quote:"Je hebt nog twintig legale zetten, maar geen enkele goede.",bio:"Dimitri speelt geduldig, houdt van gezonde pionnenstructuren en beperkt stap voor stap de mogelijkheden van zijn tegenstander. Hij bouwt druk op en probeert kleine voordelen in het eindspel te verzilveren.",values:[35,65,98,90,70,85]},
 mario:{title:"De chaoskunstenaar",quote:"Ik haat symmetrie. Omarm de chaos.",bio:"Mario zoekt onbalans, initiatief en tactische kansen. Hij durft risico te nemen en maakt van rustige stellingen graag een gevecht.",values:[98,85,40,45,20,35]},
 cassablanca:{title:"De eindspelkunstenaar",quote:"Je hebt de opening gewonnen. Gefeliciteerd. Nu begint de partij.",bio:"Cassablanca verdedigt geduldig en ruilt graag stukken af. In de opening is hij kwetsbaar, maar naarmate het bord leger wordt, komt zijn ware talent naar boven. Zelfs met twee pionnen meer ben je nog lang niet veilig.",values:[15,45,85,98,95,90]}
};
function renderCharacter(id){
 const el=document.getElementById("botCharacter"),p=characterProfiles[id];
 el.hidden=!p;el.replaceChildren();
 document.getElementById("bot-options").classList.toggle("has-character",!!p);
 if(!p)return;
 if(!p.values){el.innerHTML='<h3>'+p.title+'</h3><p>'+p.bio+'</p>';return;}
 const axes=["Agressiviteit","Tactiek","Positioneel","Eindspel","Afruilen","Verdediging"];
 const point=(i,r)=>[180+90*r*Math.sin(i*Math.PI/3),125-90*r*Math.cos(i*Math.PI/3)];
 const poly=r=>axes.map((_,i)=>point(i,r).join(",")).join(" ");
 const coords=p.values.map((v,i)=>point(i,v/100).join(",")).join(" ");
 el.innerHTML='<div class="character-copy"><h3>'+p.title+'</h3>'+(p.quote?'<blockquote>“'+p.quote+'”</blockquote>':'')+'<p>'+p.bio+'</p></div><div class="character-chart"><svg viewBox="0 0 360 250" role="img" aria-label="Indicatief speelkarakter: '+axes.map((a,i)=>a+' '+p.values[i]).join(", ")+'">'+[.2,.4,.6,.8,1].map(r=>'<polygon points="'+poly(r)+'" fill="none" stroke="#8293a8" stroke-opacity=".35"/>').join("")+axes.map((a,i)=>{const [x,y]=point(i,1),[tx,ty]=point(i,1.25);return '<line x1="180" y1="125" x2="'+x+'" y2="'+y+'" stroke="#8293a8" stroke-opacity=".35"/><text x="'+tx+'" y="'+(ty+4)+'" text-anchor="middle" fill="currentColor" font-size="17">'+a+'</text>';}).join("")+'<polygon class="character-shape" points="'+coords+'" fill="#c6a15b" fill-opacity=".25" stroke="#d8b66c" stroke-width="2.5"/>'+p.values.map((v,i)=>{const [x,y]=point(i,v/100);return '<circle cx="'+x+'" cy="'+y+'" r="3" fill="#d8b66c"/>';}).join("")+'</svg></div>';
}
function selectBot(id){
 botDiag("Bot selected",{id});
 activeBot=BOT_CONFIGS[id];
 document.getElementById("bot-gallery").hidden=true;
 document.getElementById("bot-options").hidden=false;
 document.getElementById("selectedBotName").textContent=activeBot.name;
 document.getElementById("selectedBotElo").textContent=activeBot.displayElo==null?"Instelbare Elo":`${activeBot.displayElo} Elo`;
 document.getElementById("selectedBotDescription").textContent="";
 setBotAvatar(document.getElementById("selectedBotAvatar"), id);
  renderCharacter(id);
 const fixedStrength = activeBot.internalElo!==null;
 document.getElementById("botStrengthControl").hidden=fixedStrength;
 document.getElementById("bot-options").classList.toggle("fixed-bot",fixedStrength);
 document.querySelector("#bot-options .bot-options-scroll").scrollTop=0;
 syncColorChoice();
 if (!gameStarted || gameFinished || chess.isGameOver()) { orientation=document.getElementById("playerColor").value==="w"?COLOR.white:COLOR.black; board.setOrientation(orientation); refreshMaterial(); }
 status.textContent=`${activeBot.name} geselecteerd – stel je partij in`;
}
document.getElementById("tiemoBotCard").addEventListener("click",()=>selectBot("tiemo"));
document.getElementById("rensBotCard").addEventListener("click",()=>selectBot("rens"));
document.getElementById("dimitriBotCard").addEventListener("click",()=>selectBot("dimitri"));
document.getElementById("flippoBotCard").addEventListener("click",()=>selectBot("flippo"));
document.getElementById("marioBotCard").addEventListener("click",()=>selectBot("mario"));
document.getElementById("cassablancaBotCard").addEventListener("click",()=>selectBot("cassablanca"));
document.getElementById("bobBotCard")?.addEventListener("click",()=>selectBot("bob"));
document.getElementById("sophieBotCard")?.addEventListener("click",()=>selectBot("sophie"));
document.getElementById("lunaBotCard")?.addEventListener("click",()=>selectBot("luna"));
document.getElementById("arthurBotCard")?.addEventListener("click",()=>selectBot("arthur"));
document.getElementById("helenaBotCard")?.addEventListener("click",()=>selectBot("helena"));
document.getElementById("magnussonBotCard")?.addEventListener("click",()=>selectBot("magnusson"));
document.getElementById("henkBotCard")?.addEventListener("click",()=>selectBot("henk"));
document.getElementById("borisBotCard")?.addEventListener("click",()=>selectBot("boris"));
document.getElementById("igorBotCard")?.addEventListener("click",()=>selectBot("igor"));
document.getElementById("viktorijaBotCard")?.addEventListener("click",()=>selectBot("viktorija"));
document.getElementById("professorBotCard")?.addEventListener("click",()=>selectBot("professor"));
document.getElementById("kevinBotCard")?.addEventListener("click",()=>selectBot("kevin"));
document.getElementById("queenieBotCard")?.addEventListener("click",()=>selectBot("queenie"));
document.getElementById("romeoBotCard")?.addEventListener("click",()=>selectBot("romeo"));
document.getElementById("frederikBotCard")?.addEventListener("click",()=>selectBot("frederik"));
document.getElementById("fredBotCard")?.addEventListener("click",()=>selectBot("fred"));
document.getElementById("isabelleBotCard")?.addEventListener("click",()=>selectBot("isabelle"));
document.getElementById("celineBotCard")?.addEventListener("click",()=>selectBot("celine"));
document.getElementById("victorBotCard")?.addEventListener("click",()=>selectBot("victor"));
document.getElementById("backToBotsBtn").addEventListener("click", returnToBotGallery);
document.getElementById("backToSettingsBtn").addEventListener("click", showGameSettings);
document.getElementById("returnToGameBtn").addEventListener("click", showGameAgain);
document.getElementById("firstMoveBtn").addEventListener("click",()=>showReviewPosition(-Infinity));
document.getElementById("liveMoveBtn").addEventListener("click",()=>showReviewPosition(Infinity));
document.addEventListener("keydown",event=>{
 if(!gameStarted || document.getElementById("game-panel").hidden || !document.getElementById("gameResultModal").hidden || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest?.("input,textarea,select,[contenteditable=true]"))return;
 if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();showReviewPosition(event.key==="ArrowLeft"?-1:1);}
});
document.getElementById("previousMoveBtn").addEventListener("click", () => showReviewPosition(-1));
document.getElementById("nextMoveBtn").addEventListener("click", () => showReviewPosition(1));
function syncColorChoice() {
 const value=document.getElementById("playerColor").value;
 document.querySelectorAll("[data-player-color]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.playerColor===value)));
}
document.querySelectorAll("[data-player-color]").forEach(button=>button.addEventListener("click",()=>{
 document.getElementById("playerColor").value=button.dataset.playerColor;
 syncColorChoice();
 if (!gameStarted || gameFinished || chess.isGameOver()) {
  orientation=button.dataset.playerColor==="w"?COLOR.white:COLOR.black;
  board.setOrientation(orientation); refreshMaterial();
 }
}));
document.getElementById("startGameBtn").addEventListener("click", startGame);
document.getElementById("resignBtn").addEventListener("click", resignGame);
document.getElementById("restartBtn").addEventListener("click", restartGame);
document.getElementById("downloadPgnBtn").addEventListener("click", downloadPgn);
document.getElementById("analyzePgnBtn").addEventListener("click", sendPgnToAnalysis);
document.getElementById("gameResultAnalyzeBtn").addEventListener("click", sendPgnToAnalysis);
document.getElementById("gameResultRematchBtn").addEventListener("click", () => {
    hideGameResultModal();
    startGame();
});
document.getElementById("gameResultNewBotBtn").addEventListener("click", () => {
    hideGameResultModal();
    resetToStartingPosition();
    returnToBotGallery();
    refreshGamePanel();
});

document.getElementById("newAnalysisButton").addEventListener("click", event => {
    if (!gameStarted) return;
    if (!(gameFinished || chess.isGameOver())) { event.preventDefault(); return; }
    event.preventDefault();
    sendPgnToAnalysis();
});
document.getElementById("flipBtn").addEventListener("click", () => {
    orientation = orientation === COLOR.white ? COLOR.black : COLOR.white;
    board.setOrientation(orientation); refreshMaterial();
});
document.getElementById("theme").addEventListener("change", event => {
    theme = event.target.value;
    applyTheme();
    try{localStorage.setItem('schaakkanaal-board-theme',theme)}catch{}
});
document.getElementById("pieceSet").addEventListener("change", event => switchPieceSet(event.target.value));
document.getElementById("coordinateMode").addEventListener("change", event => {
    coordinateMode = event.target.value;
    build();
});
document.getElementById("showEvaluation").addEventListener("change", event => {
    const note = document.getElementById("evaluationNote");
    if (note) note.hidden = !event.target.checked;
});
document.getElementById("boardSettingsToggle").addEventListener("click", () => {
    const panel = document.getElementById("boardSettingsPopover");
    const isOpen = !panel.hidden;
    panel.hidden = isOpen;
    document.getElementById("boardSettingsToggle").setAttribute("aria-expanded", String(!isOpen));
});
document.addEventListener("click", event => {
    if(!wrap.isConnected)return;
    const popover = document.getElementById("boardSettingsPopover");
    const toggle = document.getElementById("boardSettingsToggle");
    if (!popover.hidden && !popover.contains(event.target) && !toggle.contains(event.target)) {
        popover.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
    }
});

// Annotaties: herstel de bediening uit Test 81.
// Rechtermuisknop kort klikken = cirkel; slepen = pijl (RightClickAnnotator).
// Linkermuisknop op het bord = alle annotaties wissen.
let rightPress = null;
el.addEventListener("contextmenu", event => event.preventDefault());
el.addEventListener("mousedown", event => {
    if (event.button !== 2) return;
    const squareElement = event.target.closest?.("[data-square]");
    const square = squareElement?.getAttribute("data-square");
    rightPress = square ? { x: event.clientX, y: event.clientY, square } : null;
});
el.addEventListener("mouseup", event => {
    if (event.button !== 2 || !rightPress) return;
    const press = rightPress;
    rightPress = null;
    const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    const releaseSquare = event.target.closest?.("[data-square]")?.getAttribute("data-square");
    if (distance > 5 || releaseSquare !== press.square) return;

    const existing = board.getMarkers(MARKER_TYPE.square, press.square);
    if (existing.length) board.removeMarkers(MARKER_TYPE.square, press.square);
    else board.addMarker(MARKER_TYPE.square, press.square);
});
el.addEventListener("click", event => {
    if (event.button === 0) {
        board.removeArrows();
        board.removeMarkers();
        updateCheckMarker();
        // Bewust geen status-update: annotaties wissen mag de enginebeurt niet wijzigen.
    }
});

const boardPanel = document.querySelector(".board-panel");
const boardToolbar = document.querySelector(".board-toolbar");
const sidePanel = document.querySelector(".side-panel");
const resizeHandle = document.getElementById("board-resize-handle");
let manuallyResizedBoardWidth = null;

function getBoardMaxWidth() {
    if (!wrap?.parentElement) return 900;
    const parent = wrap.parentElement;
    const style = getComputedStyle(parent);
    const horizontalPadding =
        (parseFloat(style.paddingLeft) || 0) +
        (parseFloat(style.paddingRight) || 0);
    const availableWidth = Math.max(0, parent.clientWidth - horizontalPadding);
    // Dezelfde 72vh-grens als in CSS, zodat het bord ook op lagere laptopschermen
    // bij het openen en na een schermresize comfortabel in beeld blijft.
    const availableHeight = Math.max(0, window.innerHeight * 0.82);
    return Math.min(availableWidth, availableHeight, 1100);
}

function syncBoardLayout() {
    if(!wrap.isConnected)return;
    if (!wrap) return;

    // Alleen een handmatig gekozen formaat wordt als inline maat vastgezet.
    // Zonder handmatige keuze regelt CSS de automatische schaal op basis van
    // beschikbare kolombreedte én browserhoogte.
    if (manuallyResizedBoardWidth !== null) {
        const maxWidth = getBoardMaxWidth();
        const minWidth = Math.min(240, maxWidth);
        manuallyResizedBoardWidth = Math.max(minWidth, Math.min(manuallyResizedBoardWidth, maxWidth));
        wrap.style.setProperty("width", `${manuallyResizedBoardWidth}px`, "important");
        wrap.style.height = "";
    }

    const liveWidth = `${wrap.getBoundingClientRect().width}px`;
    if (boardPanel) boardPanel.style.setProperty("--board-live-width", liveWidth);
    const liveHeight = `${wrap.getBoundingClientRect().height}px`;
    if (sidePanel && window.innerWidth > 900) {
        sidePanel.style.setProperty("--board-live-height", liveHeight);
        sidePanel.style.height = liveHeight;
    } else if (sidePanel) {
        sidePanel.style.height = "";
    }
    if (boardToolbar) boardToolbar.style.width = liveWidth;
    // cm-chessboard 8.x schaalt zelf via zijn responsive gedrag.
}

const resizeObserver = new ResizeObserver(() => {
    // De observer reageert op de bordcontainer; requestAnimationFrame voorkomt
    // dat cm-chessboard tijdens dezelfde layoutpass meerdere keren resizet.
    requestAnimationFrame(syncBoardLayout);
});
resizeObserver.observe(wrap);
requestAnimationFrame(syncBoardLayout);
window.addEventListener("resize", syncBoardLayout);
window.addEventListener("schaak:beforepagechange",()=>{finishStatsGame("abandoned");gameStarted=false;++botRequestId;stopMarioEngineSearch();resizeObserver.disconnect();window.removeEventListener("resize",syncBoardLayout);board?.destroy?.();},{once:true});

// Handmatig vergroten/verkleinen blijft beschikbaar. Het gekozen formaat wordt
// begrensd door de actuele kolombreedte, schermhoogte en maximale bordmaat.
if (resizeHandle) {
    let startX = 0;
    let startWidth = 0;

    resizeHandle.addEventListener("pointerdown", event => {
        event.preventDefault();
        startX = event.clientX;
        startWidth = wrap.getBoundingClientRect().width;
        resizeHandle.setPointerCapture(event.pointerId);
    });

    resizeHandle.addEventListener("pointermove", event => {
        if (!resizeHandle.hasPointerCapture(event.pointerId)) return;

        const maxWidth = getBoardMaxWidth();
        const minWidth = Math.min(240, maxWidth);
        const nextWidth = Math.max(minWidth, Math.min(startWidth + event.clientX - startX, maxWidth));
        manuallyResizedBoardWidth = nextWidth;
        wrap.style.setProperty("width", `${nextWidth}px`, "important");
        wrap.style.height = "";
        syncBoardLayout();
    });

    const finishResize = event => {
        if (resizeHandle.hasPointerCapture(event.pointerId)) {
            resizeHandle.releasePointerCapture(event.pointerId);
        }
    };
    resizeHandle.addEventListener("pointerup", finishResize);
    resizeHandle.addEventListener("pointercancel", finishResize);
}

import {mountBoardPicker} from "/board-style-picker.js?v=11";
mountBoardMoveSettings(document.getElementById("boardSettingsPopover"));
mountBoardPicker({settings:document.getElementById("boardSettingsPopover"),theme:document.getElementById("theme"),pieces:document.getElementById("pieceSet"),onChoose:async(select,value)=>{if(select.id==="pieceSet")await switchPieceSet(value);else select.dispatchEvent(new Event("change",{bubbles:true}))}});
