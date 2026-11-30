import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
const $=id=>document.getElementById(id);
let worker=null,ready=false,active=null,lastReport="";
const timeFmt=ms=>ms<1000?Math.round(ms)+" ms":(ms/1000).toFixed(2)+" s";
function status(s){$("status").textContent=s}
function stop(){if(worker)worker.terminate();worker=null;ready=false;active=null}
function boot(){
 return new Promise((resolve,reject)=>{
  worker=new Worker(new URL("./stockfish-18-single.js",import.meta.url),{type:"classic",name:"Schaakkanaal-Stockfish18-Full"});
  const timer=setTimeout(()=>reject(new Error("Stockfish reageert niet binnen 3 minuten. Controleer de verbinding en vernieuw de pagina.")),180000);
  worker.onerror=e=>{clearTimeout(timer);reject(new Error(e.message||"Fout bij het laden van de engine-worker."))};
  worker.onmessage=e=>{
   const line=String(e.data||"").trim();
   if(line.startsWith("id name "))$("engine").textContent="Engine: "+line.slice(8);
   if(line==="uciok"){worker.postMessage("setoption name Threads value 1");worker.postMessage("setoption name Hash value 64");worker.postMessage("setoption name MultiPV value 1");worker.postMessage("isready")}
   else if(line==="readyok"){clearTimeout(timer);ready=true;resolve()}
   else if(active&&line.startsWith("info ")){
    const d=line.match(/\bdepth (\d+)/),cp=line.match(/\bscore cp (-?\d+)/),mate=line.match(/\bscore mate (-?\d+)/);
    const tm=line.match(/\btime (\d+)/),nodes=line.match(/\bnodes (\d+)/),nps=line.match(/\bnps (\d+)/);
    if(d)active.depth=+d[1];if(cp)active.score=+cp[1];if(mate)active.score=+mate[1]>0?10000:-10000;
    if(tm)active.engineTime=+tm[1];if(nodes)active.nodes=+nodes[1];if(nps)active.nps=+nps[1];
   }else if(active&&line.startsWith("bestmove ")){const done=active;active=null;done.resolve(done)}
  };
  worker.postMessage("uci");
 });
}
function evaluate(fen,depth){
 return new Promise((resolve,reject)=>{
  if(!worker||!ready)return reject(new Error("Stockfish is niet gereed."));
  active={resolve,reject,score:0,depth:0,engineTime:0,nodes:0,nps:0};
  worker.postMessage("position fen "+fen);worker.postMessage("go depth "+depth);
 });
}
function makeReport(rows,depth,startup,analysis){
 const lines=["Schaakkanaal – Stockfish 18 Full NNUE","Zoekdiepte: "+depth,"Engine opstarttijd (inclusief WASM laden): "+timeFmt(startup),"Partijanalyse: "+timeFmt(analysis),"Zet | Kleur | Evaluatie wit-perspectief (cp) | Bereikte diepte | Engine-tijd ms | Nodes | NPS"];
 for(const r of rows)lines.push([r.move,r.color==="w"?"Wit":"Zwart",r.whiteCp,r.depth,r.engineTime,r.nodes,r.nps].join(" | "));
 return lines.join("\n");
}
async function run(){
 const pgn=$("pgn").value.trim();if(!pgn){status("Plak eerst een PGN.");return}
 const depth=Number($("depth").value);let history;
 try{const game=new Chess();game.loadPgn(pgn);history=game.history({verbose:true});if(!history.length)throw new Error("De PGN bevat geen zetten.");}
 catch(e){status("PGN niet gelezen: "+e.message);return}
 $("start").disabled=true;$("copy").disabled=true;$("bar").style.width="0%";$("rows").innerHTML="";
 for(const id of ["startup","analysis","average"])$(id).textContent="…";
 $("engine").textContent="Engine: initialiseren";const bootStart=performance.now();let startup=0;const rows=[];
 try{
  status("Stockfish 18 Full wordt geladen en geïnitialiseerd. Eerste keer kan dit even duren…");
  await boot();startup=performance.now()-bootStart;$("startup").textContent=timeFmt(startup);
  const replay=new Chess(),analysisStart=performance.now();
  for(let i=0;i<history.length;i++){
   const move=history[i];replay.move(move);status("Analyseert zet "+(i+1)+" van "+history.length+" · diepte "+depth);
   const started=performance.now(),r=await evaluate(replay.fen(),depth),elapsed=performance.now()-started;
   const whiteCp=replay.turn()==="w"?r.score:-r.score;
   const row={move:Math.floor(i/2)+1+(move.color==="w"?".":"...")+move.san,color:move.color,whiteCp,depth:r.depth,engineTime:r.engineTime||Math.round(elapsed),nodes:r.nodes,nps:r.nps};
   rows.push(row);
   $("rows").insertAdjacentHTML("beforeend","<tr><td>"+row.move+"</td><td>"+(move.color==="w"?"Wit":"Zwart")+"</td><td>"+whiteCp+"</td><td>"+row.depth+"</td><td>"+row.engineTime+" ms</td><td>"+row.nodes.toLocaleString("nl-NL")+"</td><td>"+row.nps.toLocaleString("nl-NL")+"</td></tr>");
   $("bar").style.width=((i+1)/history.length*100)+"%";
  }
  const analysis=performance.now()-analysisStart;$("analysis").textContent=timeFmt(analysis);$("average").textContent=timeFmt(analysis/rows.length);
  lastReport=makeReport(rows,depth,startup,analysis);$("copy").disabled=false;
  status("Klaar: "+rows.length+" zetten geanalyseerd. De berekeningen zijn lokaal op jouw computer uitgevoerd.");
 }catch(e){console.error(e);status("Test mislukt: "+e.message)}
 finally{stop();$("start").disabled=false}
}
$("start").addEventListener("click",run);
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(lastReport);status("Meetrapport gekopieerd. Plak het hier in de chat.")}catch{status("Kopiëren lukte niet. Probeer het nogmaals via de browser.")}});
