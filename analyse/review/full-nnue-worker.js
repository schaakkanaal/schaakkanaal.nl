// Same-origin bootstrap worker for the Full NNUE experiment.
// Stockfish.js asks for a generic "stockfish.wasm" filename internally;
// map that request to the versioned Full NNUE binary hosted by the VPS.
var Module = {
  locateFile: function (path) {
    if (path.endsWith(".wasm")) {
      return "https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.wasm";
    }
    return "https://api.schaakkanaal.nl/stockfish-full/" + path;
  }
};
importScripts("https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.js");
