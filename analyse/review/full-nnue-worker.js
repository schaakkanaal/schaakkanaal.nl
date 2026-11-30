const ENGINE_JS_URL="https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.js";
const WASM_URL="https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.wasm";
self.onmessage=function(event){
 const data=event.data;
 if(!data||data.type!=="init")return;
 self.Module={
  wasmBinary:new Uint8Array(data.wasmBinary),
  locateFile:function(path){return path.endsWith(".wasm")?WASM_URL:ENGINE_JS_URL;}
 };
 try{importScripts(ENGINE_JS_URL);}
 catch(error){self.postMessage("error: "+(error.message||String(error)));}
};