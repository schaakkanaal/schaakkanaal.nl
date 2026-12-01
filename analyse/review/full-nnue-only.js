import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import { reviewMove, calculateGameAccuracy } from "./accuracy.js?v=4";

const $=id=>document.getElementById(id);
const labels={best:"Best",excellent:"Excellent",good:"Goed",inaccuracy:"Onnauwkeurig",mistake:"Fout",blunder:"Blunder"};
let worker=null,ready=false,active=null,lastReport="";
const timeFmt=ms=>ms<1000?Math.round(ms)+" ms":(ms/1000).toFixed(2)+" s";
function status(s){$("status").textContent=s}
function stop(){if(worker)worker.terminate();worker=null;ready=false;active=null}
function boot(){
 return new Promise((resolve,reject)=>{
  worker=new Worker(new URL("./full-nnue-uci-worker.js?v=0.3.4",import.meta.url),{type:"classic",name:"Schaakkanaal-Stockfish18-Full"});
  const timer=setTimeout(()=>reject(new Error("Stockfish reageert niet binnen 3 minuten. Vernieuw de pagina en probeer opnieuw.")),180000);
  worker.onerror=e=>{clearTimeout(timer);reject(new Error(e.message||"Fout bij het laden van de engine-worker."))};
  worker.onmessage=e=>{
   const line=String(e.data||"").trim();
   if(line.startsWith("id name "))$("engine").textContent="Engine: "+line.slice(8);
   if(line==="uciok"){
    worker.postMessage("setoption name Threads value 1");
    worker.postMessage("setoption name Hash value 128");
    worker.postMessage("setoption name MultiPV value 1");
    worker.postMessage("isready");
   }else if(line==="readyok"){clearTimeout(timer);ready=true;resolve()}
   else if(active&&line.startsWith("info ")){
    const d=line.match(/\bdepth (\d+)/),cp=line.match(/\bscore cp (-?\d+)/),mate=line.match(/\bscore mate (-?\d+)/);
    const tm=line.match(/\btime (\d+)/),nodes=line.match(/\bnodes (\d+)/),nps=line.match(/\bnps (\d+)/);
    if(d)active.depth=+d[1];
    if(cp)active.score=+cp[1];
    if(mate)active.score=Number(mate[1])>0?10000:-10000;
    if(tm)active.engineTime=+tm[1];
    if(nodes)active.nodes=+nodes[1];
    if(nps)active.nps=+nps[1];
   }else if(active&&line.startsWith("bestmove ")){const done=active;active=null;done.resolve(done)}
  };
  worker.postMessage("uci");
 });
}
function evaluate(fen,searchCommand){
 return new Promise((resolve,reject)=>{
  if(!worker||!ready)return reject(new Error("Stockfish is niet gereed."));
  active={resolve,reject,score:0,depth:0,engineTime:0,nodes:0,nps:0};
  worker.postMessage("position fen "+fen);
  worker.postMessage(searchCommand);
 });
}
function render(rows,accuracy){
 const html=rows.map((r,i)=>'<tr><td>'+r.move+'</td><td>'+(r.color==="w"?"Wit":"Zwart")+'</td><td>'+r.whiteCp+'</td><td>'+r.cpLoss+'</td><td>'+accuracy.moveAccuracies[i].toFixed(1)+'%</td><td><span class="tag '+r.review.classification+'">'+labels[r.review.classification]+'</span></td><td>'+r.depth+'</td><td>'+r.engineTime+' ms</td><td>'+r.nodes.toLocaleString("nl-NL")+'</td><td>'+r.nps.toLocaleString("nl-NL")+'</td></tr>').join("");
 $("rows").innerHTML=html;
 $("white").textContent=accuracy.byColor.w===null?"—":accuracy.byColor.w.toFixed(1)+"%";
 $("black").textContent=accuracy.byColor.b===null?"—":accuracy.byColor.b.toFixed(1)+"%";
}
function makeReport(rows,accuracy,settingLabel,startup,analysis){
 const lines=["Schaakkanaal – Stockfish 18 Full NNUE (alleen Full)","Zoekinstelling: "+settingLabel,
 "Engine laden + starten: "+timeFmt(startup),"Partijanalyse: "+timeFmt(analysis),
 "Wit partijnauwkeurigheid: "+(accuracy.byColor.w===null?"—":accuracy.byColor.w.toFixed(1)+"%"),
 "Zwart partijnauwkeurigheid: "+(accuracy.byColor.b===null?"—":accuracy.byColor.b.toFixed(1)+"%"),
 "Zet | Kleur | Evaluatie wit-perspectief cp | Verlies cp | Zetnauwkeurigheid | Classificatie | Diepte | Engine-tijd ms | Nodes | NPS"];
 for(let i=0;i<rows.length;i++){const r=rows[i];lines.push([r.move,r.color==="w"?"Wit":"Zwart",r.whiteCp,r.cpLoss,accuracy.moveAccuracies[i].toFixed(1)+"%",labels[r.review.classification],r.depth,r.engineTime,r.nodes,r.nps].join(" | "))}
 return lines.join("\n");
}
async function run(){
 const pgn=$("pgn").value.trim();if(!pgn){status("Plak eerst een PGN.");return}
 const setting=$("depth").value;
 const searchCommand=setting==="nodes"?"go nodes 1000000":"go depth "+Number(setting);
 const settingLabel=setting==="nodes"?"1.000.000 nodes per stelling":"diepte "+setting;
 let history;
 let initialFen;
 try{
  const game=new Chess();
  game.loadPgn(pgn);
  history=game.history({verbose:true});
  if(!history.length)throw new Error("De PGN bevat geen zetten.");
  const headers=game.getHeaders();
  const fenHeader=Object.entries(headers).find(([key])=>key.toLowerCase()==="fen")?.[1];
  initialFen=fenHeader?new Chess(fenHeader).fen():new Chess().fen();
 }
 catch(e){status("PGN niet gelezen: "+e.message);return}
 $("start").disabled=true;$("copy").disabled=true;$("bar").style.width="0%";
 $("rows").innerHTML="";for(const id of ["startup","analysis","average","white","black"])$(id).textContent="…";
 const bootStart=performance.now();let startup=0;
 try{
  status("Stockfish 18 Full NNUE wordt geladen en geïnitialiseerd…");
  await boot();startup=performance.now()-bootStart;$("startup").textContent=timeFmt(startup);
  const replay=new Chess(initialFen),rows=[],whiteCps=[];
  status("Analyseert de beginstelling…");
  const initial=await evaluate(replay.fen(),searchCommand);
  let whiteCp=replay.turn()==="w"?initial.score:-initial.score;
  whiteCps.push(whiteCp);
  const analysisStart=performance.now();
  for(let i=0;i<history.length;i++){
   const move=history[i];replay.move(move);
   status("Full NNUE analyseert zet "+(i+1)+" van "+history.length+" · "+settingLabel);
   const started=performance.now(),result=await evaluate(replay.fen(),searchCommand),elapsed=performance.now()-started;
   const afterWhiteCp=replay.turn()==="w"?result.score:-result.score;
   const beforePlayerCp=move.color==="w"?whiteCp:-whiteCp;
   const afterPlayerCp=move.color==="w"?afterWhiteCp:-afterWhiteCp;
   const cpLoss=Math.max(0,beforePlayerCp-afterPlayerCp);
   const review=reviewMove({beforeCentipawns:beforePlayerCp,afterCentipawns:afterPlayerCp,centipawnLoss:cpLoss});
   rows.push({move:Math.floor(i/2)+1+(move.color==="w"?".":"...")+move.san,color:move.color,whiteCp:afterWhiteCp,cpLoss,review,depth:result.depth,engineTime:result.engineTime||Math.round(elapsed),nodes:result.nodes,nps:result.nps});
   whiteCp=afterWhiteCp;whiteCps.push(whiteCp);
   $("bar").style.width=((i+1)/history.length*100)+"%";
  }
  const analysis=performance.now()-analysisStart;
  const accuracy=calculateGameAccuracy({whiteCentipawnsAfterMoves:whiteCps.slice(1),startColor:new Chess(initialFen).turn()});
  $("analysis").textContent=timeFmt(analysis);$("average").textContent=timeFmt(analysis/(history.length+1));
  render(rows,accuracy);lastReport=makeReport(rows,accuracy,settingLabel,startup,analysis);$("copy").disabled=false;
  status("Klaar: "+history.length+" zetten plus de beginstelling geanalyseerd. Alle berekeningen gebeurden lokaal op jouw computer.");
 }catch(e){console.error(e);status("Test mislukt: "+e.message)}
 finally{stop();$("start").disabled=false}
}
$("start").addEventListener("click",run);
$("copy").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText(lastReport);status("Meetrapport gekopieerd. Plak het hier in de chat.")}
 catch{const ta=document.createElement("textarea");ta.value=lastReport;document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();status(ok?"Meetrapport gekopieerd. Plak het hier in de chat.":"Kopiëren lukte niet; probeer handmatig te kopiëren.")}
});
