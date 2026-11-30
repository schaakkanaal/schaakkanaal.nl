import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
const $=id=>document.getElementById(id);
const ENGINE_BASE="https://api.schaakkanaal.nl/stockfish-full/";
const WASM_URL=ENGINE_BASE+"stockfish-18-single.wasm";
const ENGINE_JS_URL=ENGINE_BASE+"stockfish-18-single.js";
let worker=null,ready=false,active=null,workerBlobUrl=null;
function status(s){$("status").textContent=s}
function formatTime(ms){return ms<1000?ms.toFixed(0)+" ms":(ms/1000).toFixed(2)+" s"}
function makeWorker(){
 // The official Stockfish.js build detects worker mode and reads the WASM URL
 // from its worker URL hash. A same-origin Blob worker bootstraps the remote loader.
 const bootstrap='importScripts("'+ENGINE_JS_URL+'");';
 const blob=new Blob([bootstrap],{type:"text/javascript"});
 workerBlobUrl=URL.createObjectURL(blob);
 worker=new Worker(workerBlobUrl+"#"+encodeURIComponent(WASM_URL),{name:"Schaakkanaal-Stockfish18-Full"});
 worker.onerror=e=>{status("Workerfout: "+(e.message||"onbekende fout")+" (regel "+(e.lineno||"?")+")");$("engineState").textContent="Engine: workerfout";$("start").disabled=false};
 worker.onmessage=e=>{
  const line=String(e.data||"");
  if(line==="uciok"){worker.postMessage("setoption name Threads value 1");worker.postMessage("setoption name Hash value 128");worker.postMessage("isready")}
  else if(line==="readyok"){ready=true;status("Full NNUE is geladen en klaar voor analyse.");$("engineState").textContent="Engine: gereed · 1 thread · 128 MB hash"}
  else if(line.startsWith("info string")||line.startsWith("info WillOutput")){status(line)}
  else if(active&&line.startsWith("info ")){
   const d=line.match(/\\bdepth (\\d+)/),cp=line.match(/\\bscore cp (-?\\d+)/),mate=line.match(/\\bscore mate (-?\\d+)/),time=line.match(/\\btime (\\d+)/),nodes=line.match(/\\bnodes (\\d+)/),nps=line.match(/\\bnps (\\d+)/);
   if(cp||mate)active.score=mate?(Number(mate[1])>0?10000:-10000):Number(cp[1]);
   if(d)active.depth=Number(d[1]);if(time)active.time=Number(time[1]);if(nodes)active.nodes=Number(nodes[1]);if(nps)active.nps=Number(nps[1]);
  }else if(active&&line.startsWith("bestmove ")){const done=active;active=null;done.resolve(done)}
 };
 worker.postMessage("uci");
}
async function evaluate(fen,depth){return new Promise((resolve,reject)=>{if(!worker||!ready)return reject(new Error("Engine niet gereed"));active={resolve,reject,score:null,depth:0,time:0,nodes:0,nps:0};worker.postMessage("position fen "+fen);worker.postMessage("go depth "+depth)})}
async function run(){
 const pgn=$("pgn").value.trim();if(!pgn){status("Plak eerst een PGN.");return}
 $("start").disabled=true;$("bar").style.width="0%";$("rows").innerHTML="";$("load").textContent=$("analysis").textContent=$("permove").textContent="—";
 const startLoad=performance.now();
 try{
  const game=new Chess();game.loadPgn(pgn);const history=game.history({verbose:true});if(!history.length)throw new Error("Deze PGN bevat geen zetten.");
  status("Start Full NNUE-worker en laad de engine…");$("engineState").textContent="Engine: wordt geladen…";
  makeWorker();
  const readyStart=performance.now();
  await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error("De engine werd niet binnen 90 seconden gereed.")),90000);const check=()=>{if(ready){clearTimeout(timeout);resolve()}};const previous=worker.onmessage;worker.onmessage=e=>{previous(e);check()};worker.onerror=e=>{clearTimeout(timeout);reject(new Error(e.message||"Worker script error"))};});
  $("load").textContent=formatTime(performance.now()-startLoad);
  const replay=new Chess(),depth=Number($("depth").value),analysisStart=performance.now();
  for(let i=0;i<history.length;i++){
   replay.move(history[i]);status("Analyseert zet "+(i+1)+" van "+history.length+" · diepte "+depth);
   const result=await evaluate(replay.fen(),depth);
   const whiteCp=replay.turn()==="w"?result.score:-result.score;
   const moveLabel=Math.floor(i/2)+1+(history[i].color==="w"?".":"…");
   $("rows").insertAdjacentHTML("beforeend","<tr><td>"+moveLabel+"</td><td>"+(history[i].color==="w"?"Wit":"Zwart")+"</td><td>"+whiteCp+"</td><td>"+result.depth+"</td><td>"+result.time+" ms</td><td>"+result.nodes.toLocaleString("nl-NL")+"</td><td>"+result.nps.toLocaleString("nl-NL")+"</td></tr>");
   $("bar").style.width=((i+1)/history.length*100).toFixed(1)+"%";
  }
  const elapsed=performance.now()-analysisStart;$("analysis").textContent=formatTime(elapsed);$("permove").textContent=formatTime(elapsed/history.length);
  status("Klaar! "+history.length+" zetten geanalyseerd. De berekeningen zijn lokaal op je computer uitgevoerd.");
 }catch(e){console.error(e);status("Test mislukt: "+e.message);$("engineState").textContent="Engine: fout — "+e.message}
 finally{$("start").disabled=false;if(worker){worker.terminate();worker=null;ready=false;active=null}if(workerBlobUrl){URL.revokeObjectURL(workerBlobUrl);workerBlobUrl=null}}
}
$("start").addEventListener("click",run);