/* Dedicated Worker: Mario's weighted opening book in front of isolated Rodent V WASM. */
let pendingCommands = [];
let engineReady = false;
let bookReady = false;
let book = null;
let currentFenKey = null;
let bypassOpeningBook = false;

const START_FEN_KEY = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -";
const BOOK_URL = "./mario-opening-book.json?v=20261202-2";
const PERSONALITY_URL = "./mario-personality.txt?v=20261202-7";
let personalityCommands = [];

console.log = (...args) => self.postMessage({ type: "stdout", line: args.map(String).join(" ") });
console.warn = (...args) => self.postMessage({ type: "warning", line: args.map(String).join(" ") });

self.onmessage = (event) => {
  const message = event.data;
  if (message && message.type === "test-mode") { bypassOpeningBook = true; return; }
  if (message && message.type === "command") sendCommand(String(message.command || ""));
};

function sendCommand(command) {
  const trimmed = command.trim();
  if (!trimmed) return;

  if (trimmed === "isready") {
    for (const setting of personalityCommands) queueEngineCommand(setting);
    queueEngineCommand(trimmed);
    return;
  }

  if (trimmed.startsWith("position ")) {
    currentFenKey = positionKeyFromUci(trimmed);
    queueEngineCommand(trimmed);
    return;
  }

  if (trimmed.startsWith("go ")) {
    const entry = !bypassOpeningBook && bookReady && currentFenKey ? book?.positions?.[currentFenKey] : null;
    const selected = entry ? chooseWeightedMove(entry.moves) : null;
    if (selected) {
      self.postMessage({ type: "book-move", uci: selected.uci, san: selected.san, count: selected.count, total: entry.total, fen: currentFenKey });
      self.postMessage({ type: "stdout", line: "info string Mario openingsboek: " + selected.san + " (" + selected.count + "/" + entry.total + ")" });
      self.postMessage({ type: "stdout", line: "bestmove " + selected.uci });
      return;
    }
    if (bookReady && currentFenKey) {
      self.postMessage({ type: "stdout", line: "info string Geen Mario-boekzet voor deze stelling; Rodent neemt over." });
    }
    queueEngineCommand(trimmed);
    return;
  }

  queueEngineCommand(trimmed);
}

function queueEngineCommand(command) {
  if (typeof self.rodentSend === "function" && engineReady) self.rodentSend(command);
  else pendingCommands.push(command);
}

function positionKeyFromUci(command) {
  const parts = command.trim().split(/\s+/);
  if (parts[1] === "startpos") return START_FEN_KEY;
  if (parts[1] !== "fen") return null;
  const fenFields = parts.slice(2, 8);
  if (fenFields.length !== 6) return null;
  return fenFields.slice(0, 4).join(" ");
}

function chooseWeightedMove(moves) {
  if (!Array.isArray(moves) || !moves.length) return null;
  const total = moves.reduce((sum, move) => sum + Math.max(0, Number(move.count) || 0), 0);
  if (!total) return null;
  let roll = Math.random() * total;
  for (const move of moves) {
    roll -= Math.max(0, Number(move.count) || 0);
    if (roll < 0) return move;
  }
  return moves[moves.length - 1];
}

async function loadPersonality() {
  try {
    const response = await fetch(PERSONALITY_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status + " " + response.statusText);
    const raw = (await response.text()).replace(/^\uFEFF/, "");
    const allLines = raw.split(/\r\n|\n|\r/).map(line => line.trim());
    const commands = allLines.filter(line => line.startsWith("setoption name "));
    const ignored = allLines.filter(line => line && !line.startsWith(";") && !line.startsWith("setoption name "));
    self.postMessage({
      type: "personality-debug",
      chars: raw.length,
      lines: allLines.length,
      commands: commands.length,
      ignored: ignored.slice(0, 3)
    });
    if (!commands.length || ignored.length) {
      throw new Error("Profielcontrole: " + raw.length + " tekens, " + allLines.length +
        " regels, " + commands.length + " instellingen. Eerste onverwachte regel: " +
        (ignored[0] ? JSON.stringify(ignored[0].slice(0, 160)) : "geen instellingen gevonden"));
    }
    personalityCommands = commands;
    self.postMessage({ type: "personality-ready", count: commands.length });
  } catch (error) {
    self.postMessage({ type: "personality-error", message: error && error.message ? error.message : String(error) });
    throw error;
  }
}

async function loadOpeningBook() {
  try {
    self.postMessage({ type: "book-loading", url: BOOK_URL });
    const response = await fetch(BOOK_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status + " " + response.statusText);
    const raw = await response.text();
    self.postMessage({ type: "book-downloaded", bytes: raw.length });
    const parsed = JSON.parse(raw);
    if (parsed.format !== "schaakkanaal-mario-opening-book" || !parsed.positions || typeof parsed.positions !== "object") {
      throw new Error("JSON is bereikbaar, maar het bestandsformaat of de positions-index ontbreekt.");
    }
    book = parsed;
    bookReady = true;
    const startEntry = book.positions[START_FEN_KEY];
    self.postMessage({
      type: "book-ready",
      positions: Object.keys(book.positions).length,
      plies: book.max_plies,
      startMoves: startEntry ? startEntry.moves.length : 0,
      startTotal: startEntry ? startEntry.total : 0
    });
  } catch (error) {
    bookReady = false;
    book = null;
    self.postMessage({ type: "book-error", message: error && error.message ? error.message : String(error) });
  }
}

async function startEngine() {
  try {
    const bookPromise = loadOpeningBook();
    const personalityPromise = loadPersonality();
    const wasmResponse = await fetch("./rodent.wasm", { cache: "no-store" });
    if (!wasmResponse.ok) throw new Error("Could not load rodent.wasm: HTTP " + wasmResponse.status);

    importScripts("./wasm_exec.js");
    const go = new Go();
    go.argv = ["rodent-v", "alloptions"];
    const bytes = await wasmResponse.arrayBuffer();
    const result = await WebAssembly.instantiate(bytes, go.importObject);
    const runPromise = go.run(result.instance);
    while (typeof self.rodentSend !== "function") await new Promise((resolve) => setTimeout(resolve, 0));

    await Promise.all([bookPromise, personalityPromise]);
    engineReady = true;
    self.postMessage({ type: "ready" });
    for (const command of pendingCommands) self.rodentSend(command);
    pendingCommands = [];
    await runPromise;
    self.postMessage({ type: "exit" });
  } catch (error) {
    self.postMessage({ type: "error", message: error && error.stack ? error.stack : String(error) });
  }
}

startEngine();
