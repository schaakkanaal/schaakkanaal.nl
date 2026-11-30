import { Chessboard, COLOR, BORDER_TYPE } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/Chessboard.js";
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";

const boardElement = document.getElementById("board");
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
let theme = "classic-wood";
let pieces = "cburnett";
let coordinateMode = "outside";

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
  pieces = event.target.value;
  buildBoard();
  showPosition(currentPly);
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
