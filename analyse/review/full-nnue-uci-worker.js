// Dedicated UCI worker for the Full NNUE accuracy experiment.
// Keep the existing full-nnue-worker.js protocol untouched.
var Module = {
  locateFile: function (path) {
    if (path.endsWith(".wasm")) return "https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.wasm";
    return "https://api.schaakkanaal.nl/stockfish-full/" + path;
  }
};
importScripts("https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.js");
