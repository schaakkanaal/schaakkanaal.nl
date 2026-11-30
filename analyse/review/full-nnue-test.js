import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
const $=id=>document.getElementById(id);
const ENGINE_BASE="https://api.schaakkanaal.nl/stockfish-full/";
const WASM_URL=ENGINE_BASE+"stockfish-18-single.wasm";
const ENGINE_JS_URL=ENGINE_BASE+"stockfish-18-single.js";
let worker=null,ready=false,active=null;
function status(s){$("status").textContent=s}
function formatTime(ms){return ms<1000?ms.toFixed(0)+" ms":(ms/1000).toFixed(2)+" s"}
function makeWorker(){
 worker=new Worker("./full-nnue-worker.js?v=1",{name:"Schaakkanaal-Stockfish18-Full"});
 worker.onerror=e=>{status("Workerfout: "+(e.message||"onbekende fout"));$("start").disabled=false};
 worker.onmessage=e=>{
  const line=String(e.data||"");
  if(line==="uciok"){worker.postMessage("setoption name Threads value 1");worker.postMessage("setoption name Hash value 128");worker.postMessage("isready")}
  else if(line==="readyok"){ready=true;status("Full NNUE is geladen en klaar voor analyse.");$("engineState").textContent="Engine: gereed · 1 thread · 128 MB hash"}
  else if(active&&line.startsWith("info ")){
   const d=line.match(/\bdepth (\d+)/),cp=line.match(/\bscore cp (-?\d+)/),mate=line.match(/\bscore mate (-?\d+)/),time=line.match(/\btime (\d+)/),nodes=line.match(/\bnodes (\d+)/),nps=line.match(/\bnps (\d+)/);
   if(cp||mate)active.score=mate?(Number(mate[1])>0?10000:-10000):Number(cp[1]);
   if(d)active.depth=Number(d[1]);if(time)active.time=Number(time[1]);if(nodes)active.nodes=Number(nodes[1]);if(nps)active.nps=Number(nps[1]);
  }else if(active&&line.startsWith("bestmove ")){const done=active;active=null;done.resolve(done)}
 };
}
async function downloadWasm(){
 status("Downloadt Stockfish Full NNUE · ongeveer 108 MiB…");
 const response=await fetch(WASM_URL,{cache:"force-cache"});
 if(!response.ok)throw new Error("Download mislukt (HTTP "+response.status+").");
 const total=Number(response.headers.get("content-length"))||112992459;
 if(!response.body){const b=await response.arrayBuffer();$("bar").style.width="100%";return b}
 const reader=response.body.getReader(),chunks=[];let received=0,last=0;
 while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);received+=value.length;
  const pct=Math.min(100,received/total*100);$("bar").style.width=pct.toFixed(1)+"%";
  if(pct-last>=2){status("Downloadt Stockfish Full NNUE… "+(received/1048576).toFixed(1)+" / "+(total/1048576).toFixed(1)+" MiB");last=pct}
 }
 const out=new Uint8Array(received);let offset=0;for(const c of chunks){out.set(c,offset);offset+=c.length}
 return out.buffer;
}
function sendUci(command){return new Promise((resolve,reject)=>{if(!worker||!ready){reject(new Error("Engine is niet gereed."));return}active={resolve,reject,score:null,depth:0,time:0,nodes:0,nps:0};worker.postMessage(command);})}
async function evaluate(fen,depth){return new Promise((resolve,reject)=>{if(!worker||!ready)return reject(new Error("Engine niet gereed"));active={resolve,reject,score:null,depth:0,time:0,nodes:0,nps:0};worker.postMessage("position fen "+fen);worker.postMessage("go depth "+depth)})}
async function run(){
 const pgn=$("pgn").value.trim();if(!pgn){status("Plak eerst een PGN.");return}
 $("start").disabled=true;$("bar").style.width="0%";$("rows").innerHTML="";$("load").textContent=$("analysis").textContent=$("permove").textContent="—";
 const startLoad=performance.now();
 try{
  const game=new Chess();game.loadPgn(pgn);const history=game.history({verbose:true});if(!history.length)throw new Error("Deze PGN bevat geen zetten.");
  const wasm=await downloadWasm();status("Engine-worker wordt gestart…");
  makeWorker();
  const workerReady=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error("De engine reageert niet binnen 45 seconden.")),45000);const old=worker.onmessage;worker.onmessage=e=>{if(e.data==="uciok"||e.data==="readyok"){};old?.(e);if(e.data==="readyok"){clearTimeout(timeout);resolve()}}});
  worker.postMessage({type:"init",wasmBinary:wasm},[wasm]);
  const loadStart=performance.now();
  // The wrapper imports the engine after receiving the binary; wait for UCI readiness.
  await workerReady;
  $("load").textContent=formatTime(performance.now()-startLoad);
  const replay=new Chess(),rows=[];const depth=Number($("depth").value);const analysisStart=performance.now();
  for(let i=0;i<history.length;i++){
   replay.move(history[i]);status("Analyseert zet "+(i+1)+" van "+history.length+" · diepte "+depth);
   const result=await evaluate(replay.fen(),depth);
   const whiteCp=replay.turn()==="w"?result.score:-result.score;
   rows.push({move:Math.floor(i/2)+1+(history[i].color==="w"?".":"…"),color:history[i].color==="w"?"Wit":"Zwart",cp:whiteCp,depth:result.depth,time:result.time,nodes:result.nodes,nps:result.nps});
   $("bar").style.width=((i+1)/history.length*100).toFixed(1)+"%";
   $("rows").insertAdjacentHTML("beforeend","<tr><td>"+rows[i].move+"</td><td>"+rows[i].color+"</td><td>"+rows[i].cp+"</td><td>"+rows[i].depth+"</td><td>"+rows[i].time+" ms</td><td>"+rows[i].nodes.toLocaleString("nl-NL")+"</td><td>"+rows[i].nps.toLocaleString("nl-NL")+"</td></tr>");
  }
  const elapsed=performance.now()-analysisStart;$("analysis").textContent=formatTime(elapsed);$("permove").textContent=formatTime(elapsed/history.length);
  status("Klaar! "+history.length+" zetten geanalyseerd. De berekeningen zijn lokaal op je computer uitgevoerd.");
 }catch(e){console.error(e);status("Test mislukt: "+e.message);$("engineState").textContent="Engine: fout — "+e.message}
 finally{$("start").disabled=false;if(worker){worker.terminate();worker=null;ready=false;active=null}}
}
$("start").addEventListener("click",run);