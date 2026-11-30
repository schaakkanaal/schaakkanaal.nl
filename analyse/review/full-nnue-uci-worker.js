// Dedicated UCI worker for the Full NNUE proof-of-concept.
// Keep the existing Lite engine and its worker untouched.

// Emscripten reads the global Module configuration while the Stockfish
// loader is evaluated. Use self.Module explicitly in this classic worker.
self.Module = self.Module || {};
self.Module.locateFile = function (path) {
  if (path.endsWith(".wasm")) {
    return "https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.wasm";
  }
  return "https://api.schaakkanaal.nl/stockfish-full/" + path;
};

importScripts("https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.js");
