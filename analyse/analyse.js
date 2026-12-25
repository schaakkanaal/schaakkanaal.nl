import {mountChessAudio} from "/chess-audio.mjs?v=1";
import { Chessboard, COLOR, INPUT_EVENT_TYPE, BORDER_TYPE, mountBoardMoveSettings } from "/board-move-mode.mjs?v=2";
import { RightClickAnnotator } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/right-click-annotator/RightClickAnnotator.js";
import { MARKER_TYPE, Markers } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/markers/Markers.js";
import { PROMOTION_DIALOG_RESULT_TYPE, PromotionDialog } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/promotion-dialog/PromotionDialog.js";
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import { createOpeningRecognizer } from "./openings/opening-recognizer.js?v=0.1.0";
import { createPartyReviewController } from "./review/party-review.js?v=0.1.3";

import {openPractice,practiceMessage,validatePosition,INITIAL_FEN} from "/practice-position.js?v=1";
import {mountPositionEditor} from "./position-editor.js?v=1";
const boardElement = document.getElementById("board");
const wrap = document.getElementById("board-wrap");
const boardPanel = document.querySelector(".board-panel");
const boardStage = document.querySelector(".board-stage");
const statusElement = document.getElementById("analysisStatus");
const moveListElement = document.getElementById("moveList");
const moveCounterElement = document.getElementById("moveCounter");
const positionLabelElement = document.getElementById("positionLabel");
const moveCountLabelElement = document.getElementById("moveCountLabel");

const openingLabelElement = document.getElementById("openingLabel");
const openingEcoElement = document.getElementById("openingEco");
let openingRecognizer = null;
let openingDatabaseReady = false;

function updateOpeningDisplay() {
  if (!openingLabelElement) return;
  if (!openingDatabaseReady) {
    openingLabelElement.textContent = "Openingsherkenning laden…";
    return;
  }

  const opening = openingRecognizer?.recognize(moves.slice(0, currentPly), variationRoot.fen);
  if (!opening) {
    openingLabelElement.textContent = currentPly === 0 ? "Nog geen opening · speel een zet" : "Opening nog niet herkend";
    openingLabelElement.removeAttribute("title");
    if (openingEcoElement) openingEcoElement.textContent = "—";
    return;
  }

  openingLabelElement.textContent = opening.name;
  if (openingEcoElement) openingEcoElement.textContent = opening.eco;
  openingLabelElement.title = `ECO ${opening.eco} · herkend na ${opening.ply} halve zetten`;
}

createOpeningRecognizer()
  .then(recognizer => {
    openingRecognizer = recognizer;
    openingDatabaseReady = true;
    updateOpeningDisplay();
    console.info(`Schaakkanaal openingsherkenning geladen: ${recognizer.entryCount} openingen, ${recognizer.positionCount} stellingen.`);
  })
  .catch(error => {
    openingDatabaseReady = true;
    console.error("Openingsherkenning kon niet worden geladen:", error);
    if (openingLabelElement) openingLabelElement.textContent = "Openingsherkenning niet beschikbaar";
  });

const TRANSFER_KEY = "schaakkanaal-analysis-pgn";
const assetsUrl = "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/assets/";
const SOUND_SETTING_KEY = "schaakkanaal-sound-enabled";
let soundEnabled = localStorage.getItem(SOUND_SETTING_KEY) !== "false";
const shadowToggle=document.getElementById("pieceShadowToggle");
const shadowKey="schaakkanaal-piece-shadow-enabled";
try{shadowToggle.checked=localStorage.getItem(shadowKey)!=="false"}catch{shadowToggle.checked=true}
function applyPieceShadow(){document.getElementById("board").classList.toggle("piece-shadow",shadowToggle.checked)}
shadowToggle.addEventListener("change",()=>{applyPieceShadow();try{localStorage.setItem(shadowKey,String(shadowToggle.checked))}catch{}});
applyPieceShadow();
const soundToggle = document.getElementById("soundToggle");
soundToggle.checked = soundEnabled;
const REVIEW_MARKERS_SETTING_KEY = "schaakkanaal-review-markers-enabled";
const reviewMarkersToggle = document.getElementById("reviewMarkersToggle");
let reviewMarkersEnabled = localStorage.getItem(REVIEW_MARKERS_SETTING_KEY) !== "false";
reviewMarkersToggle.checked = reviewMarkersEnabled;
reviewMarkersToggle.addEventListener("change", () => {
  reviewMarkersEnabled = reviewMarkersToggle.checked;
  localStorage.setItem(REVIEW_MARKERS_SETTING_KEY, String(reviewMarkersEnabled));
  renderReviewBoardMarker();
});
soundToggle.addEventListener("change", () => {
  soundEnabled = soundToggle.checked;
  localStorage.setItem(SOUND_SETTING_KEY, String(soundEnabled));
});

// Dezelfde zetgeluiden als op Community Bots.
const moveSound = new Audio(new URL("../move.mp3", import.meta.url).href);
const captureSound = new Audio(new URL("../capture.mp3", import.meta.url).href);
const checkSound = new Audio(new URL("../check.mp3", import.meta.url).href);
const castleSound = new Audio(new URL("../castle.mp3", import.meta.url).href);
for (const sound of [moveSound, captureSound, checkSound, castleSound]) sound.preload = "auto";

function playSound(audio) {
  if (!soundEnabled) return;
  try {
    audio.currentTime = 0;
    const playback = audio.play();
    if (playback?.catch) playback.catch(() => {});
  } catch (error) {
    console.warn("Schaakgeluid kon niet worden afgespeeld:", error);
  }
}

const boardAudio = mountChessAudio({settings:document.getElementById("boardSettingsPopover"),enabled:()=>soundEnabled});
function playMoveSound(move, resultingPosition) {
    if (boardAudio.playMinimal(move, resultingPosition)) return;
  if (resultingPosition.isCheck()) playSound(checkSound);
  else if (move?.flags?.includes("k") || move?.flags?.includes("q")) playSound(castleSound);
  else if (move?.captured) playSound(captureSound);
  else playSound(moveSound);
}
let chess = new Chess();
let board;
let positions = [chess.fen()];
let startFen = chess.fen();
let variationRoot = { id: 0, move: null, fen: startFen, parent: null, children: [] };
let activeNode = variationRoot;
let nextVariationNodeId = 1;
let activePathNodes = [];
let pendingHumanMove = null;
let boardMoveInProgress = false;
let boardResizePending = false;
let moves = [];
let currentPly = 0;
let hasImportedPgn = false;
let orientation = COLOR.white;
let engineWorker = null;
let engineReady = false;
let engineEnabled = false;
let latestEngineFen = null;
let activeSearchFen = null;
let pendingEngineFen = null;
let engineSearchInProgress = false;
let engineStopRequested = false;
const allowedThemes = new Set(["classic-wood","tournament","anthracite","ocean","lavender","minimalist","mahogany","night","wood2","maple","maple2","canvas","green-plastic","bordeaux","ice-classic","ice-soft","walnut-deluxe","smoked-oak","natural-wood","emerald","slate","botanical","ruby","royal-blue"]);
const allowedPieceSets = new Set(["staunty","alpha","anarchy","cardinal","cburnett","chicago","fantasy","governor_bw","livius","signature","elegance","elegance-flat","harbard","merida"]);
const pieceIds = ["bp","bn","bb","br","bq","bk","wp","wn","wb","wr","wq","wk"];
const incomingStyle = new URLSearchParams(window.location.search);
function savedStyle(key){try{return localStorage.getItem(key)}catch{return null}}
const preferredTheme=savedStyle("schaakkanaal-board-theme")||incomingStyle.get("theme");
const preferredPieces=savedStyle("schaakkanaal-board-pieces")||incomingStyle.get("pieces");
let theme = allowedThemes.has(preferredTheme) ? preferredTheme : "classic-wood";
let pieces = allowedPieceSets.has(preferredPieces) ? preferredPieces : "cburnett";
let coordinateMode = "outside";
document.getElementById("theme").value = theme;
document.getElementById("pieceSet").value = pieces;

function setStatus(message, isError = false) {
  statusElement.textContent = message;
  statusElement.classList.toggle("error", isError);
}

const reviewResultsElement = document.getElementById("reviewResults");
const reviewImportCard = document.querySelector('.analysis-card.review-import-card');
const reviewHeadingElement = document.querySelector(".analysis-heading");
const reviewProgressElement = reviewResultsElement.querySelector(".review-progress");
const reviewProgressBar = document.getElementById("reviewProgressBar");
const reviewStatusElement = document.getElementById("reviewStatus");
const reviewSummaryElement = document.getElementById("reviewSummary");
const viewReviewResultButton = document.getElementById("viewReviewResultBtn");
const backToPgnButton = document.getElementById("backToPgnBtn");
let reviewHasResult = false;

const reviewViewToggleButton = document.getElementById("reviewViewToggleBtn");
const pgnViewToggleButton = document.getElementById("pgnViewToggleBtn");

function updateReviewViewToggle() {
  if (!reviewViewToggleButton) return;
  const showingResult = !reviewResultsElement.hidden;
  reviewViewToggleButton.hidden = !reviewHasResult && reviewResultsElement.hidden;
  const showEditorAction = showingResult;
  reviewViewToggleButton.innerHTML = showEditorAction
    ? '<span aria-hidden="true">←</span>'
    : '<span aria-hidden="true">→</span>';
  reviewViewToggleButton.setAttribute("aria-label", showEditorAction ? "Terug naar PGN-invoer" : "Bekijk analyseresultaat");
  reviewViewToggleButton.title = showEditorAction ? "Terug naar PGN-invoer" : "Bekijk analyseresultaat";
  if (pgnViewToggleButton) {
    pgnViewToggleButton.hidden = !reviewHasResult || !reviewResultsElement.hidden;
  }
}

function showReviewResult() {
  if (!reviewHasResult) return;
  reviewResultsElement.hidden = false;
  reviewImportCard.classList.remove("is-reviewing");
  reviewImportCard.classList.add("is-result-view");
  viewReviewResultButton.hidden = true;
  if (pgnViewToggleButton) pgnViewToggleButton.hidden = true;
  updateReviewViewToggle();
}

function showPgnEditor() {
  reviewResultsElement.hidden = true;
  reviewImportCard.classList.remove("is-reviewing", "is-result-view");
  viewReviewResultButton.hidden = true;
  updateReviewViewToggle();
}
const reviewController = createPartyReviewController(({ message, progress }) => {
  reviewStatusElement.textContent = message;
  reviewProgressBar.style.width = Math.max(0, Math.min(100, progress)) + "%";
  reviewProgressElement.setAttribute("aria-valuenow", String(Math.round(progress)));
});

let lastReviewedShareSignature = null;
let reviewGraph = null;
function renderPartyReview(report) {
  lastReviewedShareSignature = shareSignature(document.getElementById("pgnInput").value);
  try {
    const reviewed = new Chess();
    reviewed.loadPgn(document.getElementById("pgnInput").value);
    const tags = reviewed.getHeaders();
    for(const [color,tag] of [["White","Wit"],["Black","Zwart"]]){
      const score=document.getElementById("review"+color+"Accuracy");
      const metric=score.parentElement;
      const name=metric.querySelector("span");
      name.textContent=tags[color]&&tags[color]!=="?"?tags[color]:tag;
      let rating=metric.querySelector(".review-player-rating");
      if(!rating){rating=document.createElement("small");rating.className="review-player-rating";name.after(rating);}
      rating.textContent=tags[color+"Elo"]&&tags[color+"Elo"]!=="?"?tags[color+"Elo"]:"";
      rating.hidden=!rating.textContent;
      score.style.cssText="display:block;border-radius:8px;padding:8px;background:"+(color==="White"?"#f0ede5;color:#20252b":"#10151c;color:#f0ede5")+";border:2px solid "+((color==="White"&&tags.Result==="1-0")||(color==="Black"&&tags.Result==="0-1")?"#c7a364":"#526477");
    }
  } catch(error){console.warn("Review spelersgegevens:",error);}

  document.getElementById("reviewWhiteAccuracy").textContent =
    report.accuracy.byColor.w === null ? "—" : report.accuracy.byColor.w.toFixed(1);
  document.getElementById("reviewBlackAccuracy").textContent =
    report.accuracy.byColor.b === null ? "—" : report.accuracy.byColor.b.toFixed(1);

  const categories = [
    ["best", "Beste zet", "★"],
    ["excellent", "Uitstekend", "✚"],
    ["good", "Goed", "✓"],
    ["inaccuracy", "Onnauwkeurig", "!"],
    ["mistake", "Fout", "?"],
    ["blunder", "Blunder", "✕"]
  ];
  const counts = Object.fromEntries(["w", "b"].map(color => [
    color, Object.fromEntries(categories.map(([key]) => [key, 0]))
  ]));
  for (const row of report.rows) {
    if (counts[row.color] && Object.prototype.hasOwnProperty.call(counts[row.color], row.classification)) {
      counts[row.color][row.classification] += 1;
    }
  }
  // Koppel de classificaties uit de review aan de overeenkomstige zetten
  // in de hoofdvariant, zodat de zettenlijst dezelfde kleurcodering gebruikt.
  const reviewedMainline = getMainlinePath();
  reviewedMainline.forEach((node, index) => {
    node.reviewClassification = report.rows[index]?.classification || null;
  });
  renderMoveList();

  const target = document.getElementById("reviewClassificationRows");
  target.replaceChildren();
  for (const [key, label, symbol] of categories) {
    const item = document.createElement("div");
    item.className = "review-classification-row " + key;
    const name = document.createElement("span");
    name.className = "review-classification-name";
    name.textContent = label;
    const white = document.createElement("strong");
    white.className = "review-classification-value";
    white.textContent = String(counts.w[key]);
    const icon = document.createElement("span");
    icon.className = "review-classification-symbol";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = symbol;
    const black = document.createElement("strong");
    black.className = "review-classification-value";
    black.textContent = String(counts.b[key]);
    item.append(name, white, icon, black);
    target.append(item);
  }

  buildReviewGraph(report);
  reviewSummaryElement.hidden = false;
  reviewResultsElement.classList.add("is-complete");
  reviewHasResult = true;
  backToPgnButton.hidden = true;
  updateReviewViewToggle();
}

async function startPartyReview() {
  const pgn = document.getElementById("pgnInput").value.trim();
  if (!pgn) {
    setStatus("Plak eerst een PGN-partij of upload een PGN-bestand.", true);
    return;
  }
  if (reviewController.running) return;

  const reviewButton = document.getElementById("loadPgnBtn");
  const resumeLiveEngine = engineEnabled;
  if (resumeLiveEngine) stopEngine();

  reviewButton.disabled = true;
  reviewHasResult = false;
  viewReviewResultButton.hidden = true;
  reviewImportCard.classList.remove("is-result-view");
  backToPgnButton.hidden = true;
  reviewViewToggleButton.hidden = false;
  if (pgnViewToggleButton) pgnViewToggleButton.hidden = true;
  reviewResultsElement.hidden = false;
  reviewResultsElement.classList.remove("is-complete");
  reviewSummaryElement.hidden = true;
  reviewProgressBar.style.width = "0%";
  reviewProgressElement.setAttribute("aria-valuenow", "0");
  reviewStatusElement.textContent = "PGN wordt gecontroleerd…";
  reviewImportCard.classList.add("is-reviewing");
  reviewHeadingElement.classList.add("review-heading-hidden");
  updateReviewViewToggle();
  let reviewCompleted = false;

  try {
    if (!loadPgn(pgn, "PGN voor partijreview")) {
      throw new Error("Controleer de PGN-notatie en probeer het opnieuw.");
    }
    const report = await reviewController.review(pgn, 16);
    const resultViewWasOpen = !reviewResultsElement.hidden;
    renderPartyReview(report);
    showMainlinePosition(0, false);
    reviewImportCard.classList.remove("is-reviewing");
    reviewCompleted = true;
    window.SchaakkanaalStats?.track("analysis_completed");
    if (resultViewWasOpen) showReviewResult();
    else {
      reviewImportCard.classList.remove("is-result-view");
      reviewResultsElement.hidden = true;
      updateReviewViewToggle();
    }
    reviewStatusElement.textContent =
      "Review voltooid · " + report.moveCount + " zetten geanalyseerd met Stockfish 18 Full NNUE op diepte 16.";
    setStatus("Partijreview voltooid. Alle Full NNUE-berekeningen zijn lokaal op jouw computer uitgevoerd.");
  } catch (error) {
    console.error("Schaakkanaal Full NNUE partijreview:", error);
    reviewStatusElement.textContent = "Review niet voltooid: " + error.message;
    setStatus("Partijreview mislukt: " + error.message, true);
  } finally {
    reviewButton.disabled = false;
    if (!reviewCompleted) {
      reviewImportCard.classList.remove("is-reviewing", "is-result-view");
      reviewHeadingElement.classList.remove("review-heading-hidden");
      reviewViewToggleButton.hidden = true;
    }
    if (resumeLiveEngine) startEngine();
  }
}


function buildBoard() {
  if (board) board.destroy();
  board = new Chessboard(boardElement, {
    moveModeCanSelect:square=>!board?.isPromotionDialogShown?.()&&chess.get(square)?.color===chess.turn(),

    position: chess.fen(),
    orientation,
    assetsUrl,
    assetsCache: true,
    style: {
      aspectRatio: 1,
      showCoordinates: coordinateMode !== "off",
      borderType: BORDER_TYPE.frame,
      pieces: { file: new URL(`../pieces/png/${pieces}.svg`, document.baseURI).href }
    },
    extensions: [
      { class: Markers },
      { class: RightClickAnnotator },
      { class: PromotionDialog }
    ]
  });
  board.enableMoveInput(handleBoardInput);
  applyTheme();
  requestAnimationFrame(() => board?.resize());
}

function rebuildPositions() {
  // PGNs may describe a custom starting position with a [FEN] header.
  // Rebuild the move tree from that position instead of silently resetting to the standard start.
  const headers = chess.getHeaders();
  const fenHeader = Object.entries(headers).find(([key]) => key.toLowerCase() === "fen")?.[1];
  const replay = fenHeader ? new Chess(fenHeader) : new Chess();
  startFen = replay.fen();
  variationRoot = { id: 0, move: null, fen: startFen, parent: null, children: [] };
  activeNode = variationRoot;
  nextVariationNodeId = 1;
  let parent = variationRoot;
  const history = chess.history({ verbose: true });
  for (const move of history) {
    replay.move({ from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion } : {}) });
    const node = {
      id: nextVariationNodeId++,
      move,
      fen: replay.fen(),
      parent,
      children: [],
      isMainline: true
    };
    parent.children.push(node);
    parent = node;
  }
  selectVariationNode(parent, false);
}

function selectVariationNode(node, withSound = true) {
  const mainline = getMainlinePath();
  const mainlineIndex = node === variationRoot ? 0 : mainline.indexOf(node) + 1;
  if (node === variationRoot || mainlineIndex > 0) {
    showMainlinePosition(mainlineIndex, withSound);
    return;
  }
  const path = [];
  for (let current = node; current && current !== variationRoot; current = current.parent) path.unshift(current);
  activePathNodes = path;
  activeNode = node;
  moves = path.map(item => item.move);
  positions = [variationRoot.fen, ...path.map(item => item.fen)];
  currentPly = path.length;
  renderMoveList();
  showPosition(currentPly, withSound);
}

function renderMoveList() {
  moveListElement.replaceChildren();
  if (!variationRoot.children.length) {
    const empty = document.createElement("li");
    empty.className = "empty-moves";
    empty.textContent = "Nog geen zetten geladen.";
    moveListElement.append(empty);
  } else {
    const appendLine = (parent, list, startingPly) => {
      let current = parent;
      let ply = startingPly;
      while (current.children.length) {
        if (current.children.length > 1) {
          for (const branch of current.children) {
            const branchRow = document.createElement("li");
            branchRow.className = "analysis-variation-branch";
            const branchButton = document.createElement("button");
            branchButton.type = "button";
            branchButton.className = "analysis-move-button" + (branch.reviewClassification ? " class-" + branch.reviewClassification : "");
            branchButton.textContent = moveLabel(branch.move, ply);
            branchButton.dataset.nodeId = String(branch.id);
            branchButton.classList.toggle("active", activeNode === branch);
            branchButton.addEventListener("click", () => selectVariationNode(branch));
            branchRow.append(branchButton);
            const branchList = document.createElement("ol");
            branchList.className = "analysis-variation-line";
            branchRow.append(branchList);
            appendLine(branch, branchList, ply + 1);
            list.append(branchRow);
          }
          return;
        }
        const next = current.children[0];
        const row = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "analysis-move-button" + (next.reviewClassification ? " class-" + next.reviewClassification : "");
        button.textContent = moveLabel(next.move, ply);
        button.dataset.nodeId = String(next.id);
        button.classList.toggle("active", activeNode === next);
        button.addEventListener("click", () => selectVariationNode(next));
        row.append(button);
        list.append(row);
        current = next;
        ply += 1;
      }
    };
    appendLine(variationRoot, moveListElement, 0);
  }
  moveCountLabelElement.textContent = `${moves.length} ${moves.length === 1 ? "zet" : "zetten"}`;
}

function moveLabel(move, ply) {
  const moveNumber = Math.floor(ply / 2) + 1;
  return ply % 2 === 0 ? `${moveNumber}. ${move.san}` : `${moveNumber}... ${move.san}`;
}

const REVIEW_MARKER_STYLES = {
  best: { symbol: "★", color: "#78bd43" },
  excellent: { symbol: "+", color: "#45b96b" },
  good: { symbol: "✓", color: "#91bd70" },
  inaccuracy: { symbol: "!", color: "#e9b91d" },
  mistake: { symbol: "?", color: "#f18a3d" },
  blunder: { symbol: "×", color: "#ed5b5b" }
};

function renderReviewBoardMarker() {
  const layer = board?.view?.markersTopLayer;
  if (!layer) return;
  layer.querySelector(".review-move-classification-marker")?.remove();
  if (!reviewMarkersEnabled || !activeNode || activeNode === variationRoot || !activeNode.reviewClassification) return;
  const style = REVIEW_MARKER_STYLES[activeNode.reviewClassification];
  const square = activeNode.move?.to;
  if (!style || !square) return;

  const view = board.view;
  const point = view.squareToPoint(square);
  const size = Math.max(14, view.squareWidth * 0.29);
  const radius = size / 2;
  const x = point.x + view.squareWidth - radius * 0.18;
  const y = point.y + radius * 0.18;
  const ns = "http://www.w3.org/2000/svg";
  const group = document.createElementNS(ns, "g");
  group.setAttribute("class", "review-move-classification-marker");
  group.setAttribute("pointer-events", "none");
  const circle = document.createElementNS(ns, "circle");
  circle.setAttribute("cx", String(x));
  circle.setAttribute("cy", String(y));
  circle.setAttribute("r", String(radius));
  circle.setAttribute("fill", style.color);
  circle.setAttribute("stroke", "rgba(255,255,255,.9)");
  circle.setAttribute("stroke-width", String(Math.max(1, size * 0.055)));
  const text = document.createElementNS(ns, "text");
  text.setAttribute("x", String(x));
  text.setAttribute("y", String(y + size * 0.34));
  text.setAttribute("text-anchor", "middle");
  text.setAttribute("font-family", "Arial, sans-serif");
  text.setAttribute("font-size", String(size * (style.symbol === "★" ? 0.82 : 0.9)));
  text.setAttribute("font-weight", "800");
  text.setAttribute("fill", "#fff");
  text.textContent = style.symbol;
  group.append(circle, text);
  layer.appendChild(group);
}

function showPosition(ply, withSound = false) {
  const previousPly = currentPly;
  currentPly = Math.max(0, Math.min(ply, positions.length - 1));
  activeNode = currentPly === 0 ? variationRoot : activePathNodes[currentPly - 1];
  if (withSound && currentPly !== previousPly) {
    const soundPly = Math.max(currentPly, previousPly);
    const traversedMove = moves[soundPly - 1];
    if (traversedMove) playMoveSound(traversedMove, new Chess(positions[soundPly]));
  }
  const fen = positions[currentPly];
  chess = new Chess(fen);
  board.setPosition(fen, true);
  renderReviewBoardMarker();
  moveCounterElement.textContent = `${currentPly} / ${positions.length - 1}`;
  positionLabelElement.textContent = currentPly === 0 ? "Startpositie" : `Na ${currentPly} ${currentPly === 1 ? "zet" : "zetten"}`;
  updateOpeningDisplay();
  document.getElementById("firstMoveBtn").disabled = currentPly === 0;
  document.getElementById("previousMoveBtn").disabled = currentPly === 0;
  document.getElementById("nextMoveBtn").disabled = currentPly >= positions.length - 1;
  document.getElementById("lastMoveBtn").disabled = currentPly >= positions.length - 1;
  moveListElement.querySelectorAll(".analysis-move-button").forEach(button => {
    button.classList.toggle("active", Number(button.dataset.nodeId) === activeNode.id);
  });
  updateReviewGraph();
  if (engineEnabled) requestEngineAnalysis(fen);
}

function handlePromotion(event) {
  const position = new Chess(positions[currentPly]);
  const promotions = position.moves({ square: event.squareFrom, verbose: true })
    .filter(move => move.to === event.squareTo && move.promotion);
  if (!promotions.length) return false;
  const movingColor = position.turn() === "w" ? COLOR.white : COLOR.black;
  event.chessboard.showPromotionDialog(event.squareTo, movingColor, result => {
    if (result.type === PROMOTION_DIALOG_RESULT_TYPE.pieceSelected) {
      const promotion = result.piece.charAt(1);
      applyUserMove({ from: event.squareFrom, to: event.squareTo, promotion });
    } else {
      event.chessboard.setPosition(positions[currentPly], true);
    }
  });
  return true;
}

function applyUserMove(moveData) {
  const position = new Chess(positions[currentPly]);
  let move;
  try { move = position.move(moveData); } catch (_) { move = null; }
  if (!move) return false;

  playMoveSound(move, position);

  // Voeg de zet toe als voortzetting van de geselecteerde positie.
  // Bestaande hoofdzetten en andere varianten blijven onaangeroerd.
  const existing = activeNode.children.find(child =>
    child.move.from === move.from &&
    child.move.to === move.to &&
    child.move.promotion === move.promotion
  );
  if (existing) {
    selectVariationNode(existing, false);
  } else {
    const node = {
      id: nextVariationNodeId++,
      move,
      fen: position.fen(),
      parent: activeNode,
      children: [],
      isMainline: false
    };
    activeNode.children.push(node);
    selectVariationNode(node, false);
  }
  chess = position;
  setStatus(`Zet ${move.san} toegevoegd als ${activeNode.parent.children.length > 1 ? "variant" : "voortzetting"}. De oorspronkelijke zetten zijn behouden.`);
  return true;
}

function handleBoardInput(event) {
  if (event.type === INPUT_EVENT_TYPE.moveInputStarted) {
    boardMoveInProgress = true;
    pendingHumanMove = null;
    const position = new Chess(positions[currentPly]);
    return position.moves({ square: event.squareFrom, verbose: true }).length > 0;
  }
  if (event.type === INPUT_EVENT_TYPE.movingOverSquare) return;
  if (event.type === INPUT_EVENT_TYPE.validateMoveInput) {
    const position = new Chess(positions[currentPly]);
    const candidates = position.moves({ square: event.squareFrom, verbose: true })
      .filter(move => move.to === event.squareTo);
    if (!candidates.length) return false;
    if (candidates.some(move => move.promotion)) return handlePromotion(event);
    pendingHumanMove = { from: event.squareFrom, to: event.squareTo };
    return true;
  }
  if (event.type === INPUT_EVENT_TYPE.moveInputFinished) {
    boardMoveInProgress = false;
    if (boardResizePending) {
      boardResizePending = false;
      requestAnimationFrame(() => board?.resize());
    }
    const moveData = pendingHumanMove;
    pendingHumanMove = null;
    // Only commit a move that the board reports as legal.
    if (event.legalMove && moveData) applyUserMove(moveData);
    return false;
  }
  return false;
}

function loadPgn(pgn, source = "PGN") {
  try {
    const candidate = new Chess();
    candidate.loadPgn(pgn);
    hasImportedPgn = true;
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

function resetAnalysis(fen=INITIAL_FEN) {
  // Start opnieuw met een leeg, vrij analysebord. Bewaar alleen weergave- en geluidsvoorkeuren.
  chess = new Chess(fen);
  hasImportedPgn = false;
  startFen = chess.fen();
  positions = [startFen];
  moves = [];
  variationRoot = { id: 0, move: null, fen: startFen, parent: null, children: [] };
  activeNode = variationRoot;
  activePathNodes = [];
  nextVariationNodeId = 1;
  pendingHumanMove = null;
  currentPly = 0;

  document.getElementById("pgnInput").value = "";
  document.getElementById("pgnFile").value = "";
  document.getElementById("fenInput").value = "";
  reviewResultsElement.hidden = true;
  reviewSummaryElement.hidden = true;
  reviewHasResult = false;
  reviewViewToggleButton.hidden = true;
  if (pgnViewToggleButton) pgnViewToggleButton.hidden = true;
  viewReviewResultButton.hidden = true;
  backToPgnButton.hidden = true;
  reviewImportCard.classList.remove("is-reviewing", "is-result-view");
  reviewHeadingElement.classList.remove("review-heading-hidden");
  reviewProgressBar.style.width = "0%";
  reviewStatusElement.textContent = "Klaar om de partij te analyseren.";

  // Een nieuw bordobject verwijdert ook pijlen en andere tijdelijke markeringen.
  buildBoard();
  renderMoveList();
  showPosition(0);
  if(fen===INITIAL_FEN)setStatus("Nieuwe analyse gestart. Het bord is leeg en klaar voor gebruik.");
  else{document.getElementById("fenInput").value=fen;setStatus("Stelling geladen.");}
}

const resetDialog = document.getElementById("resetConfirmDialog");
const resetButton = document.getElementById("resetAnalysisBtn");
const cancelResetButton = document.getElementById("cancelResetBtn");
const confirmResetButton = document.getElementById("confirmResetBtn");

function closeResetDialog() {
  resetDialog.hidden = true;
  resetButton.focus();
}

resetButton.addEventListener("click", () => {
  resetDialog.hidden = false;
  cancelResetButton.focus();
});
cancelResetButton.addEventListener("click", closeResetDialog);
confirmResetButton.addEventListener("click", () => {
  closeResetDialog();
  resetAnalysis();
});
resetDialog.addEventListener("click", event => {
  if (event.target === resetDialog) closeResetDialog();
});
resetDialog.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    event.preventDefault();
    closeResetDialog();
  }
});

document.getElementById("loadPgnBtn").addEventListener("click", startPartyReview);
viewReviewResultButton.addEventListener("click", showReviewResult);
backToPgnButton.addEventListener("click", showPgnEditor);
pgnViewToggleButton.addEventListener("click", showReviewResult);
reviewViewToggleButton.addEventListener("click", () => {
  if (!reviewResultsElement.hidden) showPgnEditor();
  else if (reviewHasResult) showReviewResult();
});
document.getElementById("pgnInput").addEventListener("input", () => {
  if (!reviewHasResult) return;
  reviewHasResult = false;
  reviewViewToggleButton.hidden = true;
  if (pgnViewToggleButton) pgnViewToggleButton.hidden = true;
  viewReviewResultButton.hidden = true;
});

document.getElementById("pgnFile").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  loadPgn(await file.text(), file.name);
  event.target.value = "";
});

function applySetup(fen){
  if(reviewController.running){setStatus("Sluit eerst de lopende partijreview af.",true);return;}
  resetAnalysis(fen);
}
document.getElementById("loadFenBtn").addEventListener("click", () => {
  try{const c=validatePosition(document.getElementById("fenInput").value.trim());applySetup(c.fen({forceEnpassantSquare:true}));}
  catch(error){setStatus(practiceMessage(error.message),true);}
});
const editor=mountPositionEditor({getFen:()=>positions[currentPly]||chess.fen(),onApply:applySetup,onPractice:fen=>openPractice(fen,"analysis")});
document.getElementById("positionEditorBtn").onclick=()=>{if(reviewController.running){setStatus("Sluit eerst de lopende partijreview af.",true);return;}editor.open();};
document.getElementById("practiceCurrentBtn").onclick=()=>{if(reviewController.running){setStatus("Sluit eerst de lopende partijreview af.",true);return;}try{openPractice(positions[currentPly]||chess.fen(),"analysis")}catch(error){alert(practiceMessage(error.message));}};

function getMainlinePath() {
  // Bouw de hoofdpartij altijd vanaf de PGN-root op. De huidige selectie
  // (ook een variant) mag nooit bepalen welke lijn de navigatiepijlen volgen.
  const path = [];
  let node = variationRoot;

  while (node?.children.length) {
    let next = node.children.find(child => child.isMainline);

    // Bij een vrije analyse zonder geïmporteerde PGN is de enige gespeelde
    // voortzetting de hoofdlijn. Na PGN-import volgen we uitsluitend de
    // expliciet gemarkeerde oorspronkelijke zetten.
    if (!next && !hasImportedPgn && node.children.length === 1) {
      next = node.children[0];
    }

    if (!next) break;
    path.push(next);
    node = next;
  }

  return path;
}

function showMainlinePosition(ply, withSound = true) {
  const path = getMainlinePath();
  const targetPly = Math.max(0, Math.min(ply, path.length));
  // Laat showPosition de oude currentPly zien, zodat het verschil bekend is
  // en het juiste zetgeluid bij navigeren kan worden afgespeeld.
  activePathNodes = path;
  moves = path.map(node => node.move);
  positions = [variationRoot.fen, ...path.map(node => node.fen)];
  renderMoveList();
  showPosition(targetPly, withSound);
}

document.getElementById("firstMoveBtn").addEventListener("click", () => showMainlinePosition(0));
document.getElementById("previousMoveBtn").addEventListener("click", () => showMainlinePosition(currentPly - 1));
document.getElementById("nextMoveBtn").addEventListener("click", () => showMainlinePosition(currentPly + 1));
document.getElementById("lastMoveBtn").addEventListener("click", () => showMainlinePosition(getMainlinePath().length));
let pieceLoadNumber = 0;
async function switchPieceSet(nextSet) {
  if (!allowedPieceSets.has(nextSet)) return;
  const requestNumber = ++pieceLoadNumber;
  const spriteUrl = new URL(`../pieces/png/${nextSet}.svg`, document.baseURI).href;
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
    try{localStorage.setItem("schaakkanaal-board-pieces",pieces)}catch{}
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
  wrap.classList.remove("theme-classic-wood","theme-tournament","theme-anthracite","theme-ocean","theme-lavender","theme-minimalist","theme-mahogany","theme-night","theme-wood2","theme-maple","theme-maple2","theme-canvas","theme-green-plastic","theme-bordeaux","theme-ice-classic","theme-ice-soft","theme-walnut-deluxe","theme-smoked-oak","theme-natural-wood","theme-emerald","theme-slate","theme-botanical","theme-ruby","theme-royal-blue");
  wrap.classList.add(`theme-${theme}`);
}

document.getElementById("boardSettingsToggle").addEventListener("click", () => {
  const panel = document.getElementById("boardSettingsPopover");
  const isOpen = !panel.hidden;
  panel.hidden = isOpen;
  document.getElementById("boardSettingsToggle").setAttribute("aria-expanded", String(!isOpen));
});
document.addEventListener("click", event => {
  if(!boardElement.isConnected)return;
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
  try{localStorage.setItem("schaakkanaal-board-theme",theme)}catch{}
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
  board.setOrientation(orientation).then(() => renderReviewBoardMarker());
  updateEvaluationBar(engineLinesData.get(1)?.score || "0.00");
});


// Stockfish 18 Lite Single draait volledig lokaal in de browser.
const engineToggle = document.getElementById("engineToggle");
const engineState = document.getElementById("engineState");
const engineDepth = document.getElementById("engineDepth");
const engineSearchDepthSelect = document.getElementById("engineSearchDepth");
const ENGINE_DEPTH_KEY = "schaakkanaal-engine-search-depth";
const allowedEngineDepths = new Set([10, 12, 14, 16, 18]);
let engineSearchDepth = Number(localStorage.getItem(ENGINE_DEPTH_KEY) || 14);
if (!allowedEngineDepths.has(engineSearchDepth)) engineSearchDepth = 14;
engineSearchDepthSelect.value = String(engineSearchDepth);
engineSearchDepthSelect.addEventListener("change", event => {
  const nextDepth = Number(event.target.value);
  if (!allowedEngineDepths.has(nextDepth)) return;
  engineSearchDepth = nextDepth;
  localStorage.setItem(ENGINE_DEPTH_KEY, String(engineSearchDepth));
  if (engineEnabled) requestEngineAnalysis(positions[currentPly]);
});
const engineLines = [1,2,3].map(n => ({
  score: document.getElementById(`engineScore${n}`),
  pv: document.getElementById(`enginePv${n}`)
}));
let engineLinesData = new Map();
const evaluationBar = document.getElementById("evaluationBar");
const evaluationBarWhite = document.getElementById("evaluationBarWhite");
const evaluationBarBlack = document.getElementById("evaluationBarBlack");
const evaluationBarWhiteLabel = document.getElementById("evaluationBarWhiteLabel");
const evaluationBarLabels = document.getElementById("evaluationBarLabels");
function updateEvaluationBar(scoreText) {
  const raw = String(scoreText);
  const isMate = raw.startsWith("#");
  let numeric = isMate ? (raw.startsWith("#-") ? -99 : 99) : Number.parseFloat(raw.replace(",","."));
  if (!Number.isFinite(numeric)) numeric = 0;
  // Niet-lineaire, symmetrische schaal: kleine voordelen blijven zichtbaar,
  // terwijl een grote voorsprong (zoals -5.00) vrijwel de hele balk inneemt.
  const clamped = Math.max(-10,Math.min(10,numeric));
  const whitePercent = isMate ? (numeric > 0 ? 100 : 0) : 100 / (1 + Math.pow(10, -clamped / 4));
  evaluationBarWhite.style.height = whitePercent + "%";
  evaluationBar.classList.toggle("orientation-black", orientation === COLOR.black);
  evaluationBarLabels.classList.toggle("orientation-black", orientation === COLOR.black);
  const whiteText = raw === "—" ? "—" : (raw.startsWith("#") ? (raw.startsWith("#-") ? "Mat" : raw) : (numeric > 0 ? "+" : "") + numeric.toFixed(2));
  const blackText = raw === "—" ? "—" : (raw.startsWith("#") ? (raw.startsWith("#-") ? raw : "Mat") : (numeric > 0 ? "-" : numeric < 0 ? "+" : "") + Math.abs(numeric).toFixed(2));
  evaluationBarWhiteLabel.textContent = whiteText;
  evaluationBarBlack.textContent = blackText;
  const side = numeric > 0 ? "wit staat beter" : numeric < 0 ? "zwart staat beter" : "gelijkspel";
  evaluationBar.setAttribute("aria-label", "Stellingsevaluatie: " + side + ", " + raw);
}


function setEngineState(message, error = false) {
  engineState.textContent = message;
  engineState.classList.toggle("error", error);
}
function formatEngineScore(line, fen) {
  const mate = line.match(/\bscore mate (-?\d+)/);
  if (mate) {
    const blackToMove = new Chess(fen).turn() === "b";
    const distance = Number(mate[1]);
    if (distance === 0) return blackToMove ? "#0" : "#-0";
    return `#${distance * (blackToMove ? -1 : 1)}`;
  }
  const cp = line.match(/\bscore cp (-?\d+)/);
  if (!cp) return "—";
  let value = Number(cp[1]) / 100;
  try {
    if (new Chess(fen).turn() === "b") value *= -1;
  } catch (_) {}
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}`;
}
function formatPv(fen, uciPv) {
  try {
    const replay = new Chess(fen);
    const san = [];
    for (const uci of uciPv.trim().split(/\s+/).slice(0, 9)) {
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) break;
      const move = replay.move({
        from: uci.slice(0,2), to: uci.slice(2,4),
        ...(uci[4] ? {promotion:uci[4]} : {})
      });
      if (!move) break;
      san.push(move.san);
    }
    return san.join(" ") || "Variatie wordt berekend…";
  } catch (_) { return "Variatie wordt berekend…"; }
}
function renderEngineLines() {
  for (let n=1;n<=3;n++) {
    const data=engineLinesData.get(n);
    engineLines[n-1].score.textContent=data?.score || "—";
    engineLines[n-1].pv.textContent=data?.pv || (n===1 ? "Analyseren…" : "—");
  }
  updateEvaluationBar(engineLinesData.get(1)?.score || "0.00");
}
function startEngine() {
  if (engineWorker) return;
  engineToggle.checked = true;
  engineLinesData.clear();
  renderEngineLines();
  engineDepth.textContent = "…";
  setEngineState("Stockfish wordt gestart…");
  try {
    const workerUrl = new URL("./stockfish-18-lite-single.js", import.meta.url);
    engineWorker = new Worker(workerUrl, {type:"classic",name:"Schaakkanaal-Stockfish"});
    engineWorker.onerror = (event) => {
      console.error("Stockfish worker error:",event.message,event.filename,event.lineno);
      engineEnabled=false; engineReady=false;
      pendingEngineFen=null; engineSearchInProgress=false; engineStopRequested=false; activeSearchFen=null;
      engineWorker?.terminate(); engineWorker=null;
      engineToggle.checked=false;
      setEngineState("Stockfish startte niet: "+(event.message||"workerfout"),true);
    };
    engineWorker.onmessage = (event) => {
      const line=String(event.data||"").trim();
      if(line==="uciok") {
        engineWorker.postMessage("setoption name Threads value 1");
        engineWorker.postMessage("setoption name Hash value 64");
        engineWorker.postMessage("setoption name MultiPV value 3");
        engineWorker.postMessage("isready");
      } else if(line==="readyok") {
        engineReady=true; engineEnabled=true;
        setEngineState("Engine actief · analyse op je eigen computer");
        requestEngineAnalysis(positions[currentPly]);
      } else if(line.startsWith("bestmove ")) {
        engineSearchInProgress = false;
        engineStopRequested = false;
        activeSearchFen = null;
        if (engineEnabled && pendingEngineFen) {
          const nextFen = pendingEngineFen;
          pendingEngineFen = null;
          startQueuedEngineSearch(nextFen);
        }
      } else if(line.startsWith("info ")) {
        if (!engineSearchInProgress || pendingEngineFen || !activeSearchFen) return;
        const depth=line.match(/\bdepth (\d+)/);
        const multipv=line.match(/\bmultipv (\d+)/);
        const pv=line.match(/\bpv (.+)$/);
        const index=multipv ? Number(multipv[1]) : 1;
        if(depth) engineDepth.textContent=depth[1];
        if(pv && index>=1 && index<=3) {
          engineLinesData.set(index,{
            score:formatEngineScore(line,latestEngineFen),
            pv:formatPv(latestEngineFen,pv[1])
          });
          renderEngineLines();
        }
      }
    };
    engineWorker.postMessage("uci");
  } catch(error) {
    console.error("Stockfish start:",error);
    engineWorker=null; engineEnabled=false; engineReady=false;
    engineToggle.checked=false;
    setEngineState("Engine starten is mislukt: "+error.message,true);
  }
}
function startQueuedEngineSearch(fen) {
  if (!engineWorker || !engineReady || !engineEnabled || !fen) return;
  activeSearchFen = fen;
  latestEngineFen = fen;
  engineSearchInProgress = true;
  engineStopRequested = false;
  engineLinesData.clear();
  renderEngineLines();
  engineDepth.textContent = "…";
  engineWorker.postMessage(`position fen ${fen}`);
  engineWorker.postMessage(`go depth ${engineSearchDepth}`);
}

function requestEngineAnalysis(fen) {
  if (!engineWorker || !engineReady || !engineEnabled || !fen) return;
  // Bewaar alleen de meest recente positie. Bij snel navigeren worden
  // tussenliggende posities bewust overgeslagen.
  pendingEngineFen = fen;
  engineLinesData.clear();
  renderEngineLines();
  engineDepth.textContent = "…";

  if (engineSearchInProgress) {
    if (!engineStopRequested) {
      engineStopRequested = true;
      engineWorker.postMessage("stop");
    }
    return;
  }

  const nextFen = pendingEngineFen;
  pendingEngineFen = null;
  startQueuedEngineSearch(nextFen);
}
function stopEngine() {
  engineEnabled=false; engineReady=false;
  pendingEngineFen=null; engineSearchInProgress=false; engineStopRequested=false; activeSearchFen=null;
  if(engineWorker) {
    try {engineWorker.postMessage("quit");} catch(_){}
    engineWorker.terminate(); engineWorker=null;
  }
  engineToggle.checked=false;
  engineDepth.textContent="—";
  engineLinesData.clear(); renderEngineLines();
  setEngineState("Engine staat uit.");
}
engineToggle.addEventListener("change",()=>engineToggle.checked ? startEngine() : stopEngine());

buildBoard();
renderMoveList();
showPosition(0);
startEngine();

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
  if(!boardElement.isConnected)return;
  if (!wrap) return;
  if (manuallyResizedBoardWidth !== null) {
    const maxWidth = getBoardMaxWidth();
    const minWidth = Math.min(240,maxWidth);
    manuallyResizedBoardWidth = Math.max(minWidth,Math.min(manuallyResizedBoardWidth,maxWidth));
    wrap.style.setProperty("width",`${manuallyResizedBoardWidth}px`,"important");
  }
  if (boardMoveInProgress) boardResizePending = true;
  else {
    board?.resize();
    renderReviewBoardMarker();
  }
}
const boardResizeObserver = new ResizeObserver(() => requestAnimationFrame(syncBoardLayout));
boardResizeObserver.observe(boardStage);
window.addEventListener("resize",syncBoardLayout);
window.addEventListener("schaak:beforepagechange",()=>{boardResizeObserver.disconnect();window.removeEventListener("resize",syncBoardLayout);if(engineEnabled)stopEngine();board?.destroy?.();},{once:true});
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

// Ontvangt automatisch de partij vanuit Community Bots en start desgewenst direct de review.
let transferredPgnLoaded = false;
try {
  const transferredPgn = sessionStorage.getItem(TRANSFER_KEY);
  if (transferredPgn) {
    sessionStorage.removeItem(TRANSFER_KEY);
    transferredPgnLoaded = loadPgn(transferredPgn, "Partij uit Community Bots");
  }
} catch (error) {
  console.warn("Partijoverdracht niet beschikbaar:", error);
}
const autoReviewRequested = new URLSearchParams(window.location.search).get("review") === "1";
if (transferredPgnLoaded && autoReviewRequested) {
  startPartyReview();
}


// Analysatieannotaties: dezelfde bediening als Community Bots.
// Rechtermuisknop slepen = pijl; korte rechtermuisknopklik = veldcirkel.
// Linkermuisknop op het bord wist alle annotaties.
let rightPress = null;
boardElement.addEventListener("contextmenu", event => event.preventDefault());
boardElement.addEventListener("mousedown", event => {
  if (event.button !== 2) return;
  const square = event.target.closest?.("[data-square]")?.getAttribute("data-square");
  rightPress = square ? { x:event.clientX, y:event.clientY, square } : null;
});
boardElement.addEventListener("mouseup", event => {
  if (event.button !== 2 || !rightPress) return;
  const press = rightPress;
  rightPress = null;
  const distance = Math.hypot(event.clientX-press.x,event.clientY-press.y);
  const releaseSquare = event.target.closest?.("[data-square]")?.getAttribute("data-square");
  if (distance > 5 || releaseSquare !== press.square) return;
  const existing = board.getMarkers(MARKER_TYPE.square,press.square);
  if (existing.length) board.removeMarkers(MARKER_TYPE.square,press.square);
  else board.addMarker(MARKER_TYPE.square,press.square);
});
boardElement.addEventListener("click", event => {
  if (event.button === 0) {
    board.removeArrows();
    board.removeMarkers();
  }
});

import {mountBoardPicker} from "/board-style-picker.js?v=11";
mountBoardMoveSettings(document.getElementById("boardSettingsPopover"));
mountBoardPicker({settings:document.getElementById("boardSettingsPopover"),theme:document.getElementById("theme"),pieces:document.getElementById("pieceSet"),onChoose:async(select,value)=>{if(select.id==="pieceSet")await switchPieceSet(value);else select.dispatchEvent(new Event("change",{bubbles:true}))}});


/* Stateless party sharing, v0.2.74 */
const shareDialog = document.createElement("dialog");
shareDialog.style.cssText="width:min(580px,92vw);max-height:85vh;overflow:auto;background:#172838;color:#edf2f7;border:1px solid #536478;border-radius:14px;padding:22px;box-shadow:0 12px 60px #0009";
shareDialog.innerHTML=`<form method="dialog" style="float:right"><button class="secondary" aria-label="Sluiten">×</button></form><h2>Partij delen</h2><div id="shareFields" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"></div><label for="sharePgn">PGN-notatie</label><textarea id="sharePgn" rows="9" style="width:100%;box-sizing:border-box"></textarea><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px"><button type="button" class="primary" id="shareLink">Kopieer partijlink</button><button type="button" class="secondary" id="shareCopy">Kopieer PGN</button><button type="button" class="secondary" id="shareDownload">Download PGN</button><button type="button" class="secondary" id="shareFen">Kopieer FEN</button></div><p id="shareStatus" role="status" aria-live="polite"></p>`;
document.body.append(shareDialog);
const shareText=shareDialog.querySelector("#sharePgn"), shareStatus=shareDialog.querySelector("#shareStatus");
const shareTags={White:"Wit",Black:"Zwart",WhiteElo:"Rating wit",BlackElo:"Rating zwart",Event:"Evenement",Date:"Datum",Result:"Resultaat"};
const shareInputs={};
for(const [tag,label] of Object.entries(shareTags)){
 const el=document.createElement("label");el.textContent=label;
 const input=document.createElement("input");input.style.cssText="display:block;width:100%;box-sizing:border-box;margin:4px 0 8px";el.append(input);shareDialog.querySelector("#shareFields").append(el);shareInputs[tag]=input;
 input.addEventListener("input",()=>{const value=input.value.replace(/["\\\r\n]/g," ");const re=new RegExp('^\\['+tag+' "[^"]*"\\]','m');const line="["+tag+' "'+value+'"]';shareText.value=re.test(shareText.value)?shareText.value.replace(re,()=>line):line+"\n"+shareText.value;});
}
function syncShareFields(){for(const [tag,input] of Object.entries(shareInputs)){const line=shareText.value.split("\n").find(x=>x.startsWith("["+tag+' "'));input.value=line?line.slice(tag.length+3,-2):"";}}
shareText.addEventListener("input",syncShareFields);
function openShare(){
 shareText.value=document.getElementById("pgnInput").value.trim()||chess.pgn();
 syncShareFields();shareStatus.textContent="";shareDialog.showModal();
}
async function shareCopy(value){try{await navigator.clipboard.writeText(value);shareStatus.textContent="✓ Succesvol gekopieerd. Klaar om te delen!";}catch{shareStatus.textContent="Kopiëren mislukt. Selecteer de tekst handmatig.";}}
function checkedSharePgn(){const p=shareText.value.trim();if(!p)throw new Error("Geen PGN beschikbaar.");const c=new Chess();c.loadPgn(p);return p;}
shareDialog.querySelector("#shareCopy").onclick=()=>{try{shareCopy(checkedSharePgn());}catch(e){shareStatus.textContent=e.message;}};
shareDialog.querySelector("#shareFen").onclick=()=>shareCopy(positions[currentPly]||chess.fen());
shareDialog.querySelector("#shareDownload").onclick=()=>{try{const u=URL.createObjectURL(new Blob([checkedSharePgn()],{type:"application/x-chess-pgn"}));const a=document.createElement("a");a.href=u;a.download="partij.pgn";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){shareStatus.textContent=e.message;}};
shareDialog.querySelector("#shareLink").onclick=async()=>{try{const p=checkedSharePgn();const bytes=new TextEncoder().encode(p);const compressed=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());let binary="";for(const b of compressed)binary+=String.fromCharCode(b);const url=new URL(location.pathname,location.origin);url.hash="game="+btoa(binary).split("+").join("-").split("/").join("_").replace(/=+$/,"");if(url.href.length>8000)throw new Error("Deze partijlink is te lang. Deel de PGN als bestand.");await shareCopy(url.href);}catch(e){shareStatus.textContent=e.message;}};
for(const [id,anchor,full] of [["shareAnalysisBtn","resetAnalysisBtn",false],["shareReviewBtn","reviewClassificationRows",true]]){const target=document.getElementById(anchor);if(!target)continue;const b=document.createElement("button");b.id=id;b.type="button";b.className=full?"primary full-button":"secondary";b.textContent=full?"↗ Deel je partij":"↗ Delen";b.style.cssText=full?"width:100%;margin-top:14px":"color:#e3c18b;border-color:#b78a40";b.onclick=openShare;target.insertAdjacentElement("afterend",b);}
(async()=>{if(!location.hash.startsWith("#game="))return;try{const encoded=location.hash.slice(6);if(encoded.length>8000)throw new Error("Partijlink te lang.");const raw=atob(encoded.replace(/-/g,"+").replace(/_/g,"/"));const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();let total=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>250000){await reader.cancel();throw new Error("PGN te groot.");}chunks.push(value);}const pgn=await new Blob(chunks).text();if(loadPgn(pgn,"Gedeelde partij"))showPgnEditor();}catch(e){setStatus("Gedeelde partij kon niet worden geopend: "+e.message,true);}})();

/* Local performance card */
const cardPanel=document.createElement("section");
cardPanel.style.cssText="min-width:0";
cardPanel.innerHTML='<label>Voorvertoning prestatiekaart</label><select id="shareCardStyle"><option value="classic">Klassiek</option><option value="board">Met schaakbord</option></select><canvas id="shareCanvas" width="1200" height="630" style="width:100%;height:auto;border-radius:10px;margin:10px 0"></canvas><button type="button" class="primary" id="sharePng">Download prestatiekaart (PNG)</button><p style="font-size:12px">De persoonlijke klikbare linkpreview volgt later. Je kunt nu de afbeelding en partijlink afzonderlijk delen.</p>';
const shareLayout=document.createElement("div");shareLayout.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:18px";
const fields=shareDialog.querySelector("#shareFields");const pgnLabel=shareDialog.querySelector('label[for="sharePgn"]');const left=document.createElement("div");
fields.before(shareLayout);left.append(fields,pgnLabel,shareText);shareLayout.append(left,cardPanel);
shareDialog.style.width="min(980px,92vw)";
const tabs=document.createElement("div");tabs.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0";
shareLayout.before(tabs);
const cardCanvas=cardPanel.querySelector("canvas"),ctx=cardCanvas.getContext("2d");
const logo=new Image();logo.src="/logowit.png";
let shareReviewedSignature=null;
function shareSignature(pgn){try{const c=new Chess();c.loadPgn(pgn);const h=c.history({verbose:true});return (h[0]?.before||c.fen())+"|"+h.map(m=>m.from+m.to+(m.promotion||"")).join(" ");}catch{return null;}}
function drawShareCard(){
 const signature=shareSignature(shareText.value);
 const valid=signature&&signature===shareReviewedSignature;
 const w=valid?document.getElementById("reviewWhiteAccuracy").textContent:"—",b=valid?document.getElementById("reviewBlackAccuracy").textContent:"—";
 const boardMode=cardPanel.querySelector("select").value==="board";
 const g=ctx.createLinearGradient(0,0,1200,630);g.addColorStop(0,"#101e2c");g.addColorStop(1,"#24394c");ctx.fillStyle=g;ctx.fillRect(0,0,1200,630);
 ctx.strokeStyle="#b78a40";ctx.lineWidth=3;ctx.strokeRect(22,22,1156,586);
 function txt(t,x,y,size,color="#edf2f7",max=500){ctx.font="600 "+size+"px system-ui";ctx.fillStyle=color;ctx.textAlign="center";ctx.fillText(String(t),x,y,max);}
 txt(valid?"PARTIJREVIEW":"SCHAAKPARTIJ",600,88,32,"#e3c18b");
 const xs=boardMode?[180,1020]:[300,900];
 for(const [i,tag,score] of [[0,"White",w],[1,"Black",b]]){const x=xs[i];txt(shareInputs[tag].value|| (i?"Zwart":"Wit"),x,boardMode?190:205,36,"#edf2f7",boardMode?290:470);txt(shareInputs[tag+"Elo"].value||"",x,boardMode?230:250,24,"#b4c3d0");const bw=boardMode?260:350,bh=boardMode?100:145,by=boardMode?245:260;ctx.beginPath();ctx.roundRect(x-bw/2,by,bw,bh,18);ctx.fillStyle="#101e2c";ctx.fill();ctx.strokeStyle="#526477";ctx.lineWidth=2;ctx.stroke();txt(score==="—"?score:score+"%",x,boardMode?325:370,boardMode?66:100,i?"#edf2f7":"#a6d68a");txt(valid?"Nauwkeurigheid":i?"Zwart":"Wit",x,boardMode?375:440,22,"#b4c3d0");}
 if(boardMode){try{const c=new Chess(positions[currentPly]||chess.fen());const glyph={p:"♟",n:"♞",b:"♝",r:"♜",q:"♛",k:"♚"};c.board().forEach((row,y)=>row.forEach((p,x)=>{const a=440+x*40,d=125+y*40;ctx.fillStyle=(x+y)%2?"#b98d68":"#efdbb5";ctx.fillRect(a,d,40,40);if(p){ctx.font="35px serif";ctx.textAlign="center";ctx.fillStyle=p.color==="w"?"#fff":"#171717";ctx.strokeStyle="#171717";ctx.lineWidth=1;ctx.strokeText(glyph[p.type],a+20,d+32);ctx.fillText(glyph[p.type],a+20,d+32);}}));}catch{}}
 txt(shareInputs.Result.value||"*",600,boardMode?490:310,40,"#e3c18b");
 txt("Schaakkanaal.nl",600,565,24,"#e3c18b");
 if(logo.complete&&logo.naturalWidth){const h=85,ww=h*logo.naturalWidth/logo.naturalHeight;ctx.drawImage(logo,48,510,ww,h);}
}
logo.onload=drawShareCard;
shareDialog.addEventListener("input",drawShareCard);cardPanel.querySelector("select").onchange=drawShareCard;
cardPanel.querySelector("#sharePng").onclick=()=>{try{checkedSharePgn();drawShareCard();cardCanvas.toBlob(blob=>{if(!blob){shareStatus.textContent="Export mislukt.";return;}const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="schaakkanaal-prestatiekaart.png";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);shareStatus.textContent="Prestatiekaart gedownload.";});}catch(e){shareStatus.textContent=e.message;}};
function shareTab(mode){cardPanel.hidden=mode!=="card";left.hidden=mode==="gif";shareText.hidden=mode==="card";pgnLabel.hidden=mode==="card";fields.hidden=mode==="pgn";for(const b of tabs.children)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));}
for(const [mode,label] of [["card","Delen"],["pgn","PGN / FEN"],["gif","GIF maken"]]){const b=document.createElement("button");b.type="button";b.className="secondary";b.dataset.mode=mode;b.textContent=label;b.onclick=()=>shareTab(mode);tabs.append(b);}
for(const id of ["shareAnalysisBtn","shareReviewBtn"]){const b=document.getElementById(id);if(b)b.onclick=()=>{openShare();shareReviewedSignature=reviewHasResult?lastReviewedShareSignature:null;shareTab("card");drawShareCard();};}

for(const input of Object.values(shareInputs)){input.style.cssText+=";background:#101e2c;color:#edf2f7;border:1px solid #536478;border-radius:6px;padding:8px;font:inherit;min-height:34px";}
const shareCss=document.createElement("style");shareCss.textContent='dialog button[aria-pressed="true"]{border-color:#b78a40!important;color:#e3c18b!important;background:#293b4b!important}';document.head.append(shareCss);

/* Clickable classic performance card, v0.2.76 */
const shareApi="https://api.schaakkanaal.nl/share/";
const classicPreview=document.createElement("img");
classicPreview.alt="Prestatiekaart";
classicPreview.style.cssText="width:100%;height:auto;border-radius:10px;margin:10px 0";
cardCanvas.before(classicPreview);
cardPanel.querySelector("select").hidden=true;
cardPanel.querySelector("p").textContent="Deel de link in Discord. De ontvanger kan de partij direct openen.";
const shareCardButton=cardPanel.querySelector("#sharePng");
shareCardButton.textContent="Kopieer partijlink";
cardCanvas.hidden=true;
function shareCardParams(){
 const valid=shareReviewedSignature && shareSignature(shareText.value)===shareReviewedSignature;
 const p=new URLSearchParams();
 for(const [k,t] of Object.entries({white:"White",black:"Black",we:"WhiteElo",be:"BlackElo",result:"Result"}))p.set(k,shareInputs[t].value.slice(0,k==="white"||k==="black"?60:10));
 if(valid)for(const [k,id] of [["wa","reviewWhiteAccuracy"],["ba","reviewBlackAccuracy"]])p.set(k,document.getElementById(id).textContent.trim().replace("%","").replace(",","."));
 return p;
}
let previewTimer;
function refreshClassicPreview(){
 clearTimeout(previewTimer);
 if(cardPanel.hidden||!shareDialog.open)return;
 previewTimer=setTimeout(()=>{classicPreview.src=shareApi+"card.png?"+shareCardParams();},350);
}
shareDialog.addEventListener("input",refreshClassicPreview);
tabs.addEventListener("click",refreshClassicPreview);
for(const id of ["shareAnalysisBtn","shareReviewBtn"])document.getElementById(id)?.addEventListener("click",refreshClassicPreview);
async function createShortShare(button){
 if(button.disabled)return;
 button.disabled=true;
 shareStatus.textContent="Deellink maken…";
 try{
 const pgn=checkedSharePgn();
 const params=shareCardParams();
 const bytes=new TextEncoder().encode(pgn);
 if(bytes.length>250000)throw new Error("PGN te groot.");
 const compressed=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
 let binary="";for(const b of compressed)binary+=String.fromCharCode(b);
 const game=btoa(binary).split("+").join("-").split("/").join("_").replace(/=+$/,"");
 if(game.length>7000)throw new Error("Deze partij is te groot. Deel de PGN als bestand.");
 const response=await fetch("https://share.schaakkanaal.nl/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...Object.fromEntries(params),game})});
 if(!response.ok)throw new Error(response.status===429?"Even wachten en opnieuw proberen.":"Deellink maken mislukt ("+response.status+").");
 const {url}=await response.json();
 if(typeof url!=="string"||!/^https:\/\/share\.schaakkanaal\.nl\/[A-Za-z0-9]{8}$/.test(url))throw new Error("Ongeldige deellink.");
 await shareCopy(url);
 const link=document.createElement("input");link.readOnly=true;link.value=url;link.style.cssText="width:100%;margin-top:8px";link.onclick=()=>link.select();shareStatus.append(document.createElement("br"),link);
 }catch(e){shareStatus.textContent=e.message;}finally{button.disabled=false;}
}
shareCardButton.onclick=()=>createShortShare(shareCardButton);
const shortLinkButton=shareDialog.querySelector("#shareLink");
shortLinkButton.onclick=()=>createShortShare(shortLinkButton);
cardPanel.querySelector("p").textContent="Deel je kaart via Discord, WhatsApp of andere platforms. Oudere links kunnen vervallen zodra de opslaglimiet is bereikt.";
const shareNotice=document.createElement("p");
shareNotice.style.cssText="font-size:12px;color:#b4c3d0";
shareNotice.textContent="Bij het maken van een deellink wordt je partij opgeslagen. Maximaal 50.000 gedeelde partijen worden bewaard; de oudste links kunnen vervallen.";
shareStatus.before(shareNotice);

/* Share dialog redesign v0.2.79 */
const shareDesign=document.createElement("style");
shareDesign.textContent=`
dialog:has(#shareFields){padding:26px!important;color-scheme:dark}
#shareFields{gap:14px!important}
#shareFields .share-player{background:#101e2c;border:1px solid #34495c;border-radius:12px;padding:14px;min-width:0}
#shareFields label{display:block;color:#b4c3d0;font-size:12px}
#shareFields input{margin:6px 0 12px!important;padding:10px!important;min-height:40px!important;font-size:14px!important;border-radius:8px!important}
#shareFields input:focus{outline:2px solid #c7a364;outline-offset:1px}
#shareFields .share-player-title{display:flex;align-items:center;gap:8px;font-weight:700;margin-bottom:14px;color:#edf2f7}
#shareFields .share-player-title i{width:13px;height:13px;border-radius:3px;border:1px solid #8394a5}
.share-modern-tabs{border-bottom:1px solid #415366;gap:18px!important;margin-bottom:20px!important}
.share-modern-tabs button{background:transparent!important;border:0!important;border-radius:0!important;padding:10px 4px!important;color:#aabaca!important}
.share-modern-tabs button[aria-pressed=true]{background:transparent!important;border-bottom:2px solid #c7a364!important;color:#e3c18b!important}
#sharePng,#shareLink{width:100%;min-height:42px}
#shareStatus input{background:#101e2c;color:#edf2f7;border:1px solid #536478;border-radius:8px;padding:10px;box-sizing:border-box;font:inherit}
#shareStatus .share-copy-row{display:flex;align-items:center;gap:8px;margin-top:8px}
#shareStatus .share-copy-row input{flex:1;min-width:0;margin:0!important}
`;
document.head.append(shareDesign);
tabs.classList.add("share-modern-tabs");
for(const [tag,title,color] of [["White","Wit","#f0ede5"],["Black","Zwart","#10151c"]]){
 const group=document.createElement("section");group.className="share-player";
 const heading=document.createElement("div");heading.className="share-player-title";
 const square=document.createElement("i");square.style.background=color;heading.append(square,document.createTextNode(title));
 const name=shareInputs[tag].parentElement,rating=shareInputs[tag+"Elo"].parentElement;
 name.firstChild.textContent="Spelersnaam";rating.firstChild.textContent="Rating";
 group.append(heading,name,rating);fields.append(group);
}
fields.append(shareInputs.Event.parentElement,shareInputs.Date.parentElement);
shareInputs.Result.parentElement.hidden=true;
const dateOriginal=shareInputs.Date;
const datePicker=document.createElement("input");datePicker.type="date";datePicker.setAttribute("aria-label","Partijdatum");datePicker.style.cssText=dateOriginal.style.cssText;
dateOriginal.hidden=true;dateOriginal.style.display="none";dateOriginal.after(datePicker);
function syncShareDate(){const v=dateOriginal.value;datePicker.value=/^\d{4}\.\d{2}\.\d{2}$/.test(v)?v.replaceAll(".","-"):"";}
datePicker.addEventListener("input",()=>{dateOriginal.value=datePicker.value?datePicker.value.replaceAll("-","."):"????.??.??";dateOriginal.dispatchEvent(new Event("input",{bubbles:true}));});
shareText.addEventListener("input",syncShareDate);
for(const id of ["shareAnalysisBtn","shareReviewBtn"])document.getElementById(id)?.addEventListener("click",syncShareDate);
const actionRow=shortLinkButton.parentElement;
function syncShareActions(){
 const mode=tabs.querySelector('[aria-pressed="true"]')?.dataset.mode;
 shortLinkButton.hidden=true;
 shareNotice.hidden=mode==="pgn";
 for(const id of ["shareCopy","shareDownload","shareFen"])shareDialog.querySelector("#"+id).hidden=mode!=="pgn";
 actionRow.hidden=mode!=="pgn";actionRow.style.display=mode==="pgn"?"flex":"none";shareNotice.hidden=mode!=="card";
}
tabs.addEventListener("click",syncShareActions);
for(const id of ["shareAnalysisBtn","shareReviewBtn"])document.getElementById(id)?.addEventListener("click",syncShareActions);
cardPanel.querySelector("p").textContent="Deel je prestatiekaart via Discord, WhatsApp of andere platforms.";
const shareStatusObserver=new MutationObserver(()=>{
 const input=shareStatus.querySelector(":scope > input");
 if(!input)return;
 const row=document.createElement("div");row.className="share-copy-row";
 const copy=document.createElement("button");copy.type="button";copy.className="secondary";copy.textContent="Kopiëren";
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(input.value);copy.textContent="Gekopieerd ✓";}catch{input.select();}};
 input.before(row);row.append(input,copy);
});
shareStatusObserver.observe(shareStatus,{childList:true});

function buildReviewGraph(report){
 const root=variationRoot,nodes=[root,...getMainlinePath()];
 const values=[report.initialWhiteCp,...report.rows.map(r=>r.whiteCp)];
 if(values.some(v=>!Number.isFinite(v)))return;
 document.getElementById("reviewGraph")?.remove();
 const panel=document.createElement("section");panel.id="reviewGraph";
 panel.innerHTML='<div class="review-graph-heading"><strong>Partijverloop</strong><span></span></div><svg viewBox="0 0 320 112" role="slider" tabindex="0" aria-label="Partijverloop, gebruik pijltjestoetsen" aria-valuemin="0"></svg><div class="review-graph-detail"></div>';
 reviewSummaryElement.prepend(panel);
 const svg=panel.querySelector("svg"), detail=panel.querySelector(".review-graph-detail"),score=panel.querySelector(".review-graph-heading span");
 const ns="http://www.w3.org/2000/svg";
 const el=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);return e;};
 const x=i=>4+312*i/(values.length-1),y=v=>50-46*Math.tanh(v/300);
 el("rect",{x:4,y:4,width:312,height:92,rx:4,fill:"#10151c"});
 for(const h of [27,73])el("line",{x1:4,x2:316,y1:h,y2:h,stroke:"#536477",opacity:".25"});
 el("path",{d:"M4 96 L"+values.map((v,i)=>x(i)+" "+y(v)).join(" L")+" L316 96 Z",fill:"#eae6dc"});
 el("line",{x1:4,x2:316,y1:50,y2:50,stroke:"#8795a4","stroke-dasharray":"3 3"});
 el("polyline",{points:values.map((v,i)=>x(i)+","+y(v)).join(" "),fill:"none",stroke:"#c7a364","stroke-width":1.3});
 report.rows.forEach((r,i)=>{const c={inaccuracy:"#e7c04e",mistake:"#e6a25d",blunder:"#e36e6e"}[r.classification];if(c)el("circle",{cx:x(i+1),cy:y(values[i+1]),r:2.5,fill:c,stroke:"#172838","stroke-width":.6});});
 for(let j=0;j<=4;j++){const i=Math.round(j*(values.length-1)/4);const t=el("text",{x:x(i),y:109,fill:"#aabaca","font-size":9,"text-anchor":j===0?"start":j===4?"end":"middle"});t.textContent=i===0?"0":Math.ceil(i/2);}
 const cursor=el("line",{y1:4,y2:96,stroke:"#c7a364","stroke-width":1.5});
 const dot=el("circle",{r:3.5,fill:"#c7a364",stroke:"#fff"});
 const format=v=>Math.abs(v)>=10000?(v>0?"+M":"−M"):(v>0?"+":"")+(v/100).toFixed(2);
 const label=i=>i===0?"Beginstelling":report.rows[i-1].move;
 const display=i=>{cursor.setAttribute("x1",x(i));cursor.setAttribute("x2",x(i));dot.setAttribute("cx",x(i));dot.setAttribute("cy",y(values[i]));score.textContent=format(values[i]);detail.textContent=label(i)+" · "+format(values[i]);svg.setAttribute("aria-valuenow",i);svg.setAttribute("aria-valuetext",detail.textContent);};
 const at=e=>{const b=svg.getBoundingClientRect();return Math.max(0,Math.min(values.length-1,Math.round(((e.clientX-b.left)/b.width*320-4)/312*(values.length-1))));};
 svg.setAttribute("aria-valuemax",values.length-1);
 svg.addEventListener("pointermove",e=>{const i=at(e);detail.textContent=label(i)+" · "+format(values[i]);});
 svg.addEventListener("pointerleave",updateReviewGraph);
 svg.addEventListener("click",e=>{if(variationRoot===root)showMainlinePosition(at(e),false);});
 svg.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)||variationRoot!==root)return;e.preventDefault();const i=Math.max(0,nodes.indexOf(activeNode));selectVariationNode(nodes[e.key==="Home"?0:e.key==="End"?nodes.length-1:Math.max(0,Math.min(nodes.length-1,i+(e.key==="ArrowRight"?1:-1)))],false);});
 reviewGraph={root,nodes,display,panel,detail,cursor,dot,score};updateReviewGraph();
}
function updateReviewGraph(){
 if(!reviewGraph)return;
 const g=reviewGraph;
 if(g.root!==variationRoot){g.panel.remove();reviewGraph=null;return;}
 const i=g.nodes.indexOf(activeNode);
 g.cursor.style.display=g.dot.style.display=i<0?"none":"";
 if(i>=0)g.display(i);else{g.score.textContent="—";g.detail.textContent="Zijvariant";}
}

shareText.style.cssText+=";background:#101e2c;color:#edf2f7;border:1px solid #536478;border-radius:8px;padding:12px;line-height:1.5;box-sizing:border-box;width:100%;";

let gifUI=null;
function syncGifTab(){
 const active=tabs.querySelector('[aria-pressed="true"]')?.dataset.mode==="gif";
 if(!active){gifUI?.stop();if(gifUI)gifUI.panel.hidden=true;return;}
 if(!gifUI){import("./gif-maker.js?v=3").then(m=>{if(!gifUI)gifUI=m.createGifMaker({Chess,dialog:shareDialog,anchor:shareLayout,themeOptions:document.getElementById("theme"),pieceOptions:document.getElementById("pieceSet")});syncGifTab();}).catch(e=>shareStatus.textContent=e.message);return;}
 gifUI.panel.hidden=false;gifUI.load(shareText.value,theme,pieces,orientation,Object.fromEntries(Object.entries(shareInputs).map(([k,v])=>[k,v.value])));
}
tabs.addEventListener("click",syncGifTab);
shareDialog.addEventListener("close",()=>gifUI?.stop());
for(const id of ["shareAnalysisBtn","shareReviewBtn"])document.getElementById(id)?.addEventListener("click",syncGifTab);

