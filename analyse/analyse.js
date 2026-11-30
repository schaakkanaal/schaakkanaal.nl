import { Chessboard, COLOR, BORDER_TYPE } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/Chessboard.js";
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";

const boardElement = document.getElementById("board");
const wrap = document.getElementById("board-wrap");
const boardPanel = document.querySelector(".board-panel");
const boardStage = document.querySelector(".board-stage");
const statusElement = document.getElementById("analysisStatus");
const moveListElement = document.getElementById("moveList");
const moveCounterElement = document.getElementById("moveCounter");
const positionLabelElement = document.getElementById("positionLabel");
const moveCountLabelElement = document.getElementById("moveCountLabel");

const TRANSFER_KEY = "schaakkanaal-analysis-pgn";
const assetsUrl = "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/assets/";
let chess = new Chess();
let board;
let positions = [chess.fen()];
let moves = [];
let currentPly = 0;
let orientation = COLOR.white;
const allowedThemes = new Set(["classic-wood","tournament","anthracite","ocean","lavender","minimalist","mahogany","night"]);
const allowedPieceSets = new Set(["staunty","alpha","anarchy","cardinal","cburnett","chicago","fantasy","governor_bw","livius","pixel_neon"]);
const pieceIds = ["bp","bn","bb","br","bq","bk","wp","wn","wb","wr","wq","wk"];
const incomingStyle = new URLSearchParams(window.location.search);
let theme = allowedThemes.has(incomingStyle.get("theme")) ? incomingStyle.get("theme") : "classic-wood";
let pieces = allowedPieceSets.has(incomingStyle.get("pieces")) ? incomingStyle.get("pieces") : "cburnett";
let coordinateMode = "outside";
document.getElementById("theme").value = theme;
document.getElementById("pieceSet").value = pieces;

function setStatus(message, isError = false) {
  statusElement.textContent = message;
  statusElement.classList.toggle("error", isError);
}

function buildBoard() {
  if (board) board.destroy();
  board = new Chessboard(boardElement, {
    position: chess.fen(),
    orientation,
    assetsUrl,
    assetsCache: true,
    style: {
      aspectRatio: 1,
      showCoordinates: coordinateMode !== "off",
      borderType: BORDER_TYPE.frame,
      pieces: { file: new URL(`../pieces/${pieces}.svg`, document.baseURI).href }
    }
  });
  applyTheme();
  requestAnimationFrame(() => board?.resize());
}

function rebuildPositions() {
  const replay = new Chess();
  positions = [replay.fen()];
  moves = chess.history({ verbose: true });
  for (const move of moves) {
    replay.move({ from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion } : {}) });
    positions.push(replay.fen());
  }
  currentPly = positions.length - 1;
  renderMoveList();
  showPosition(currentPly);
}

function renderMoveList() {
  moveListElement.replaceChildren();
  if (!moves.length) {
    const empty = document.createElement("li");
    empty.className = "empty-moves";
    empty.textContent = "Nog geen zetten geladen.";
    moveListElement.append(empty);
  } else {
    for (let i = 0; i < moves.length; i += 2) {
      const row = document.createElement("li");
      const white = moves[i];
      const black = moves[i + 1];
      row.textContent = `${Math.floor(i / 2) + 1}. ${white.san}${black ? "   " + black.san : ""}`;
      row.dataset.ply = String(i + (black ? 2 : 1));
      row.addEventListener("click", () => showPosition(Number(row.dataset.ply)));
      moveListElement.append(row);
    }
  }
  moveCountLabelElement.textContent = `${moves.length} ${moves.length === 1 ? "zet" : "zetten"}`;
}

function showPosition(ply) {
  currentPly = Math.max(0, Math.min(ply, positions.length - 1));
  const fen = positions[currentPly];
  board.setPosition(fen, true);
  moveCounterElement.textContent = `${currentPly} / ${positions.length - 1}`;
  positionLabelElement.textContent = currentPly === 0 ? "Startpositie" : `Na ${currentPly} ${currentPly === 1 ? "zet" : "zetten"}`;
  document.getElementById("firstMoveBtn").disabled = currentPly === 0;
  document.getElementById("previousMoveBtn").disabled = currentPly === 0;
  document.getElementById("nextMoveBtn").disabled = currentPly >= positions.length - 1;
  document.getElementById("lastMoveBtn").disabled = currentPly >= positions.length - 1;
  [...moveListElement.children].forEach((item) => {
    item.classList.toggle("active", Number(item.dataset.ply) === currentPly);
  });
}

function loadPgn(pgn, source = "PGN") {
  try {
    const candidate = new Chess();
    candidate.loadPgn(pgn);
    chess = candidate;
    rebuildPositions();
    document.getElementById("pgnInput").value = pgn;
    setStatus(`${source} geladen: ${moves.length} zetten.`);
    return true;
  } catch (error) {
    setStatus(`PGN kon niet worden gelezen: ${error.message}`, true);
    return false;
  }
}

document.getElementById("loadPgnBtn").addEventListener("click", () => {
  const pgn = document.getElementById("pgnInput").value.trim();
  if (!pgn) return setStatus("Plak eerst een PGN-partij in het tekstveld.", true);
  loadPgn(pgn);
});

document.getElementById("pgnFile").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  loadPgn(await file.text(), file.name);
  event.target.value = "";
});

document.getElementById("loadFenBtn").addEventListener("click", () => {
  const fen = document.getElementById("fenInput").value.trim();
  try {
    const candidate = new Chess(fen);
    chess = candidate;
    positions = [candidate.fen()];
    moves = [];
    currentPly = 0;
    renderMoveList();
    showPosition(0);
    setStatus("FEN-stelling geladen.");
  } catch (error) {
    setStatus(`FEN kon niet worden gelezen: ${error.message}`, true);
  }
});

document.getElementById("firstMoveBtn").addEventListener("click", () => showPosition(0));
document.getElementById("previousMoveBtn").addEventListener("click", () => showPosition(currentPly - 1));
document.getElementById("nextMoveBtn").addEventListener("click", () => showPosition(currentPly + 1));
document.getElementById("lastMoveBtn").addEventListener("click", () => showPosition(positions.length - 1));
let pieceLoadNumber = 0;
async function switchPieceSet(nextSet) {
  if (!allowedPieceSets.has(nextSet)) return;
  const requestNumber = ++pieceLoadNumber;
  const spriteUrl = new URL(`../pieces/${nextSet}.svg`, document.baseURI).href;
  setStatus(`${nextSet} wordt geladen…`);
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
    setStatus(`Stukken gewijzigd naar ${nextSet}.`);
  } catch (error) {
    if (requestNumber !== pieceLoadNumber) return;
    document.getElementById("pieceSet").value = pieces;
    setStatus(`Wisselen mislukt: ${error.message}`, true);
    console.error("SchaakAnalyse stukset:", error);
  }
}

function applyTheme() {
  const wrap = document.getElementById("board-wrap");
  wrap.classList.remove("theme-classic-wood","theme-tournament","theme-anthracite","theme-ocean","theme-lavender","theme-minimalist","theme-mahogany","theme-night");
  wrap.classList.add(`theme-${theme}`);
}

document.getElementById("boardSettingsToggle").addEventListener("click", () => {
  const panel = document.getElementById("boardSettingsPopover");
  const isOpen = !panel.hidden;
  panel.hidden = isOpen;
  document.getElementById("boardSettingsToggle").setAttribute("aria-expanded", String(!isOpen));
});
document.addEventListener("click", event => {
  const panel = document.getElementById("boardSettingsPopover");
  const toggle = document.getElementById("boardSettingsToggle");
  if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) {
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
  }
});
document.getElementById("theme").addEventListener("change", event => {
  theme = event.target.value;
  applyTheme();
});
document.getElementById("pieceSet").addEventListener("change", event => {
  switchPieceSet(event.target.value);
});
document.getElementById("coordinateMode").addEventListener("change", event => {
  coordinateMode = event.target.value;
  buildBoard();
  showPosition(currentPly);
});

document.getElementById("flipBtn").addEventListener("click", () => {
  orientation = orientation === COLOR.white ? COLOR.black : COLOR.white;
  board.setOrientation(orientation);
});

buildBoard();
renderMoveList();
showPosition(0);



// Sleepbare bordgrootte, overgenomen uit Community Bots.
const resizeHandle = document.getElementById("board-resize-handle");
let manuallyResizedBoardWidth = null;

function getBoardMaxWidth() {
  if (!boardStage) return 720;
  const style = getComputedStyle(boardStage);
  const padding = (parseFloat(style.paddingLeft)||0)+(parseFloat(style.paddingRight)||0);
  const availableWidth = Math.max(0, boardStage.clientWidth - padding - 54);
  const availableHeight = Math.max(0, window.innerHeight * 0.82);
  return Math.min(availableWidth, availableHeight, 1100);
}
function syncBoardLayout() {
  if (!wrap) return;
  if (manuallyResizedBoardWidth !== null) {
    const maxWidth = getBoardMaxWidth();
    const minWidth = Math.min(240,maxWidth);
    manuallyResizedBoardWidth = Math.max(minWidth,Math.min(manuallyResizedBoardWidth,maxWidth));
    wrap.style.setProperty("width",`${manuallyResizedBoardWidth}px`,"important");
  }
  board?.resize();
}
const boardResizeObserver = new ResizeObserver(() => requestAnimationFrame(syncBoardLayout));
boardResizeObserver.observe(boardStage);
window.addEventListener("resize",syncBoardLayout);
if (resizeHandle) {
  let startX=0,startWidth=0;
  resizeHandle.addEventListener("pointerdown",event=>{
    event.preventDefault();
    startX=event.clientX;
    startWidth=wrap.getBoundingClientRect().width;
    resizeHandle.setPointerCapture(event.pointerId);
  });
  resizeHandle.addEventListener("pointermove",event=>{
    if(!resizeHandle.hasPointerCapture(event.pointerId))return;
    const maxWidth=getBoardMaxWidth();
    const minWidth=Math.min(240,maxWidth);
    const nextWidth=Math.max(minWidth,Math.min(startWidth+event.clientX-startX,maxWidth));
    manuallyResizedBoardWidth=nextWidth;
    wrap.style.setProperty("width",`${nextWidth}px`,"important");
    wrap.style.height="";
    syncBoardLayout();
  });
  const finishResize=event=>{
    if(resizeHandle.hasPointerCapture(event.pointerId))resizeHandle.releasePointerCapture(event.pointerId);
  };
  resizeHandle.addEventListener("pointerup",finishResize);
  resizeHandle.addEventListener("pointercancel",finishResize);
}

// Ontvangt later automatisch de partij die vanuit Community Bots wordt doorgestuurd.
try {
  const transferredPgn = sessionStorage.getItem(TRANSFER_KEY);
  if (transferredPgn) {
    sessionStorage.removeItem(TRANSFER_KEY);
    loadPgn(transferredPgn, "Partij uit Community Bots");
  }
} catch (error) {
  console.warn("Partijoverdracht niet beschikbaar:", error);
}
