/* Dedicated Worker: Mario's weighted opening book in front of isolated Rodent V WASM.\n// The book is published separately on mario-opening-book-data. */
let pendingCommands = [];
let engineReady = false;
let bookReady = false;
let book = null;
let currentFenKey = null;

const START_FEN_KEY = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -";

console.log = (...args) => self.postMessage({ type: "stdout", line: args.map(String).join(" ") });
console.warn = (...args) => self.postMessage({ type: "warning", line: args.map(String).join(" ") });

self.onmessage = (event) => {
  const message = event.data;
  if (message && message.type === "command") sendCommand(String(message.command || ""));
};

function sendCommand(command) {
  const trimmed = command.trim();
  if (!trimmed) return;

  // Keep Rodent's internal board synchronized, but remember the same position
  // separately so we can consult Mario's book before every search.
  if (trimmed.startsWith("position ")) {
    currentFenKey = positionKeyFromUci(trimmed);
    queueEngineCommand(trimmed);
    return;
  }

  if (trimmed.startsWith("go ")) {
    const entry = bookReady && currentFenKey ? book?.positions?.[currentFenKey] : null;
    const selected = entry ? chooseWeightedMove(entry.moves) : null;
    if (selected) {
      self.postMessage({
        type: "stdout",
        line: "info string Mario openingsboek: " + selected.san + " (" + selected.count + "/" + entry.total + ")"
      });
      self.postMessage({ type: "stdout", line: "bestmove " + selected.uci });
      return;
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
  const parts = command.trim().split(/\\s+/);
  if (parts[1] === "startpos") return START_FEN_KEY;
  if (parts[1] !== "fen") return null;
  // UCI position fen contains six FEN fields, optionally followed by "moves".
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

async function startEngine() {
  try {
    const [bookResponse, wasmResponse] = await Promise.all([
      fetch("./mario-opening-book.json"),
      fetch("./rodent.wasm")
    ]);
    if (bookResponse.ok) {
      book = await bookResponse.json();
      bookReady = !!(book && book.format === "schaakkanaal-mario-opening-book" && book.positions);
      if (bookReady) {
        self.postMessage({
          type: "book-ready",
          positions: Object.keys(book.positions).length,
          plies: book.max_plies
        });
      }
    } else {
      self.postMessage({ type: "warning", line: "Mario openingsboek niet beschikbaar (HTTP " + bookResponse.status + "); Rodent draait zonder boek." });
    }
    if (!wasmResponse.ok) throw new Error("Could not load rodent.wasm: HTTP " + wasmResponse.status);

    importScripts("./wasm_exec.js");
    const go = new Go();
    const bytes = await wasmResponse.arrayBuffer();
    const result = await WebAssembly.instantiate(bytes, go.importObject);
    const runPromise = go.run(result.instance);
    while (typeof self.rodentSend !== "function") await new Promise((resolve) => setTimeout(resolve, 0));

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
