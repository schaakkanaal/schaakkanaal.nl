// Dedicated UCI worker for the Full NNUE proof-of-concept.
// Keep the existing Lite engine and its worker untouched.

const FULL_NNUE_WORKER_VERSION = "0.3.1";
const FULL_NNUE_WASM_URL = "https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.wasm";

console.log("[Full NNUE worker] version", FULL_NNUE_WORKER_VERSION);

// Configure both Emscripten path mechanisms before loading Stockfish.
// Some Stockfish.js builds use wasmBinaryFile rather than locateFile.
self.Module = self.Module || {};
self.Module.wasmBinaryFile = FULL_NNUE_WASM_URL;
self.Module.locateFile = function (path) {
  if (path.endsWith(".wasm")) return FULL_NNUE_WASM_URL;
  return "https://api.schaakkanaal.nl/stockfish-full/" + path;
};

importScripts("https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.js");
