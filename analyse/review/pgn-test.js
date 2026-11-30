import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import { reviewMove } from "./accuracy.js";

const $=id=>document.getElementById(id);
const workerUrl=new URL("../stockfish-18-lite-single.js",import.meta.url);
let worker=null,ready=false,queue=[],active=null;
const depth=12;
function setStatus(s){$("status").textContent=s}
function boot(){
 return new Promise((resolve,reject)=>{
  worker=new Worker(workerUrl,{type:"classic",name:"Schaakkanaal-GameReview"});
  const timer=setTimeout(()=>reject(new Error("Stockfish reageert niet. Vernieuw de pagina en probeer opnieuw.")),20000);
  worker.onerror=e=>{clearTimeout(timer);reject(new Error(e.message||"Stockfish workerfout"))};
  worker.onmessage=e=>{
   const line=String(e.data||"").trim();
   if(line==="uciok"){worker.postMessage("setoption name Threads value 1");worker.postMessage("setoption name Hash value 64");worker.postMessage("setoption name MultiPV value 1");worker.postMessage("isready")}
   else if(line==="readyok"){clearTimeout(timer);ready=true;resolve()}
   else if(active&&line.startsWith("info ")&&/\bscore cp (-?\d+)/.test(line)){active.score=Number(line.match(/\bscore cp (-?\d+)/)[1])}
   else if(active&&line.startsWith("info ")&&/\bscore mate (-?\d+)/.test(line)){active.score=Number(line.match(/\bscore mate (-?\d+)/)[1])>0?10000:-10000}
   else if(active&&line.startsWith("bestmove ")){const done=active;active=null;done.resolve(done.score??0)}
  };
  worker.postMessage("uci");
 });
}
function evaluate(fen){
 return new Promise((resolve,reject)=>{
  if(!worker||!ready)return reject(new Error("Stockfish is niet gereed."));
  active={resolve,reject,score:null};worker.postMessage("position fen "+fen);worker.postMessage("go depth "+depth);
 });
}
function scoreToWinChance(cp){return 100/(1+Math.exp(-0.00368208*cp))}
function fmt(n){return (n/100).toFixed(2)}
function label(s){return ({best:"Best",excellent:"Excellent",good:"Good",inaccuracy:"Inaccuracy",mistake:"Mistake",blunder:"Blunder"})[s]||s}
async function run(){
 const pgn=$("pgn").value.trim();if(!pgn){setStatus("Plak eerst een PGN of kies een bestand.");return}
 $("analyse").disabled=true;$("rows").innerHTML="";$("bar").style.width="0%";$("white").textContent="—";$("black").textContent="—";
 try{
  const game=new Chess();game.loadPgn(pgn);
  const history=game.history({verbose:true});
  if(!history.length)throw new Error("Deze PGN bevat geen zetten.");
  const replay=new Chess(),results=[];
  setStatus("Stockfish wordt gestart…");await boot();
  for(let i=0;i<history.length;i++){
   const move=history[i],beforeFen=replay.fen(),mover=replay.turn();
   setStatus("Analyseert zet "+(i+1)+" van "+history.length+" · zoekdiepte "+depth);
   const beforeRaw=await evaluate(beforeFen);
   const beforeCp=mover==="w"?beforeRaw:-beforeRaw;
   replay.move(move);const afterFen=replay.fen();
   const afterRaw=await evaluate(afterFen);
   const afterCp=mover==="w"?-afterRaw:afterRaw;
   const cpLoss=Math.max(0,beforeCp-afterCp);
   const review=reviewMove({beforeCentipawns:beforeCp,afterCentipawns:afterCp,centipawnLoss:cpLoss});
   results.push({move:move.san,color:mover,review,cpLoss,beforeCp,afterCp});
   const tr=document.createElement("tr");
   const vals=[(Math.floor(i/2)+1)+(mover==="w"?".":"..."),mover==="w"?"Wit":"Zwart",fmt(beforeCp),fmt(afterCp),String(Math.round(cpLoss)),review.winChanceLoss.toFixed(2)+" pp",review.accuracy.toFixed(1)+"%",label(review.classification)];
   vals.forEach((v,j)=>{const td=document.createElement("td");td.textContent=j===0?v+" "+move.san:v;if(j===7)td.className=review.classification==="blunder"||review.classification==="mistake"?"bad":"good";tr.appendChild(td)});$("rows").appendChild(tr);
   $("bar").style.width=((i+1)/history.length*100)+"%";
  }
  for(const color of ["w","b"]){const vals=results.filter(r=>r.color===color).map(r=>r.review.accuracy);const avg=vals.reduce((a,b)=>a+b,0)/Math.max(1,vals.length);$(color==="w"?"white":"black").textContent=avg.toFixed(1)+"%"}
  setStatus("Klaar! "+history.length+" zetten geanalyseerd. De engine draait lokaal op je computer.");
 }catch(e){console.error(e);setStatus("Analyse mislukt: "+e.message);$("rows").innerHTML='<tr><td colspan="8">Controleer de PGN en probeer opnieuw.</td></tr>'}
 finally{$("analyse").disabled=false;if(worker){worker.terminate();worker=null;ready=false;active=null}}
}
$("analyse").addEventListener("click",run);
$("file").addEventListener("change",async e=>{const f=e.target.files?.[0];if(f)$("pgn").value=await f.text()});
