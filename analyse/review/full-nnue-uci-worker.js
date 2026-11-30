// Dedicated Stockfish 18 Full NNUE worker — proof of concept v0.3.3.
// The existing Lite engine and its worker are not touched.

const FULL_NNUE_WORKER_VERSION = "0.3.3";
const FULL_NNUE_WASM_URL = "https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.wasm";

console.log("[Full NNUE worker] LOADED v" + FULL_NNUE_WORKER_VERSION);

// The Stockfish loader derives the WASM URL from this wrapper worker's URL.
// Rewrite WASM requests to the actual file hosted on the VPS.
const originalFetch = self.fetch.bind(self);
self.fetch = function (input, init) {
  let url = typeof input === "string" ? input : (input && input.url) || "";
  if (/\.wasm(?:$|[?#])/i.test(url)) {
    input = FULL_NNUE_WASM_URL;
  }
  return originalFetch(input, init);
};

if (self.XMLHttpRequest) {
  const originalOpen = self.XMLHttpRequest.prototype.open;
  self.XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    if (/\.wasm(?:$|[?#])/i.test(String(url))) {
      url = FULL_NNUE_WASM_URL;
    }
    return originalOpen.call(this, method, url, ...rest);
  };
}

importScripts("https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.js");
