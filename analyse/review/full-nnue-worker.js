// Same-origin bootstrap worker for the Full NNUE experiment.
// The large engine and its WASM data are served by the VPS; calculations stay in this browser worker.
var Module = {
  locateFile: function (path) {
    return "https://api.schaakkanaal.nl/stockfish-full/" + path;
  }
};
importScripts("https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.js");
