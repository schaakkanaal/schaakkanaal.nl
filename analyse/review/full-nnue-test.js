import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import { reviewMove, calculateGameAccuracy } from "./accuracy.js?v=4";

const $=id=>document.getElementById(id);
const WASM_URL="https://api.schaakkanaal.nl/stockfish-full/stockfish-18-single.wasm";
const workerUrl=new URL("./stockfish-full-worker.js",import.meta.url);
workerUrl.hash=encodeURIComponent(WASM_URL);
let worker=null,ready=false,active=null,lastResults=[],depth=16;
const labels={best:"Best",excellent:"Excellent",good:"Goed",inaccuracy:"Onnauwkeurig",mistake:"Fout",blunder:"Blunder"};
const classes=["best","excellent","good","inaccuracy","mistake","blunder"];
function setStatus(s){$("status").textContent=s}
function boot(){
 return new Promise((resolve,reject)=>{
  worker=new Worker(workerUrl,{type:"classic",name:"Schaakkanaal-Stockfish18-Full"});
  const timer=setTimeout(()=>reject(new Error("Stockfish Full reageert niet binnen 3 minuten. Controleer de netwerkverbinding en vernieuw de pagina.")),180000);
  worker.onerror=e=>{clearTimeout(timer);reject(new Error(e.message||"Stockfish workerfout"))};
  worker.onmessage=e=>{
   const line=String(e.data||"").trim();
   if(line==="uciok"){worker.postMessage("setoption name Threads value 1");worker.postMessage("setoption name Hash value 128");worker.postMessage("setoption name MultiPV value 1");worker.postMessage("isready")}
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
  if(!worker||!ready)return reject(new Error("Stockfish Full is niet gereed."));
  active={resolve,reject,score:null};worker.postMessage("position fen "+fen);worker.postMessage("go depth "+depth);
 });
}
function fmt(n){return (n/100).toFixed(2)}
function cellFor(r){
 if(!r)return '<span class="empty">—</span>';
 const name=labels[r.review.classification]||r.review.classification;
 return '<span class="move">'+r.move+'</span><span class="tag '+r.review.classification+'">'+name+'</span><span class="pct">'+r.review.accuracy.toFixed(1)+'%</span>';
}
function render(results,gameAccuracy){
 const white=results.filter(r=>r.color==="w"),black=results.filter(r=>r.color==="b");
 for(const [color,arr] of [["w",white],["b",black]]){
  const avg=gameAccuracy.byColor[color];
  $(color==="w"?"white":"black").textContent=avg===null?"—":avg.toFixed(1)+"%";
  const counts=Object.fromEntries(classes.map(c=>[c,arr.filter(r=>r.review.classification===c).length]));
  $("counts-"+color).innerHTML=classes.map(c=>'<span class="count '+c+'">'+labels[c]+' <b>'+counts[c]+'</b></span>').join("");
 }
 const rows=[];
 for(let i=0;i<Math.max(white.length,black.length);i++){
  const w=white[i],b=black[i];
  rows.push('<tr><th>'+(i+1)+'.</th><td>'+cellFor(w)+'</td><td>'+cellFor(b)+'</td></tr>');
 }
 $("rows").innerHTML=rows.join("");
 $("report").hidden=false;$("copy").disabled=false;
}
function reportText(results){
 const lines=["Schaakkanaal Game Review – Stockfish 18 Full NNUE","Engine: Stockfish 18 Full single-threaded","WASM: "+WASM_URL,"Zoekdiepte: "+depth,"Zet | Kleur | Evaluatie vóór | Evaluatie na | Verlies cp | Winstkansverlies pp | Nauwkeurigheid | Beoordeling"];
 for(const r of results)lines.push([r.fullMove+(r.color==="w"?".":"..."),r.color==="w"?"Wit":"Zwart",fmt(r.beforeCp),fmt(r.afterCp),Math.round(r.cpLoss),r.review.winChanceLoss.toFixed(2),r.review.accuracy.toFixed(1)+"%",labels[r.review.classification]].join(" | "));
 for(const c of ["w","b"]){const a=results.filter(r=>r.color===c);const avg=a.length?a.reduce((s,r)=>s+r.review.accuracy,0)/a.length:0;lines.push((c==="w"?"Wit":"Zwart")+" gemiddelde zetnauwkeurigheid (niet de partijscores): "+avg.toFixed(1)+"%");}
 return lines.join("\n");
}
async function copyReport(){
 const text=reportText(lastResults);
 try{await navigator.clipboard.writeText(text);setStatus("Testrapport gekopieerd. Plak het hier in de chat.");}
 catch{const ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();setStatus(ok?"Testrapport gekopieerd. Plak het hier in de chat.":"Kopiëren lukte niet; selecteer de tabel en kopieer handmatig.");}
}
async function run(){
 const pgn=$("pgn").value.trim();if(!pgn){setStatus("Plak eerst een PGN of kies een bestand.");return}
 depth=Number($("depth").value);
 if(![16,18].includes(depth)){setStatus("Ongeldige zoekdiepte.");return}
 $("analyse").disabled=true;$("copy").disabled=true;$("report").hidden=true;$("bar").style.width="0%";$("white").textContent="—";$("black").textContent="—";
 try{
  const game=new Chess();game.loadPgn(pgn);
  const history=game.history({verbose:true});
  if(!history.length)throw new Error("Deze PGN bevat geen zetten.");
  const replay=new Chess(),results=[],whiteCentipawnsAfterMoves=[];
  setStatus("Stockfish 18 Full wordt gestart en klaargemaakt…");await boot();
  for(let i=0;i<history.length;i++){
   const move=history[i];replay.move(move);
   setStatus("Full NNUE analyseert zet "+(i+1)+" van "+history.length+" · zoekdiepte "+depth);
   const afterRaw=await evaluate(replay.fen());
   const afterWhiteCp=replay.turn()==="w"?afterRaw:-afterRaw;
   const beforeWhiteCp=i===0?15:whiteCentipawnsAfterMoves[i-1];
   const beforeCentipawns=move.color==="w"?beforeWhiteCp:-beforeWhiteCp;
   const afterCentipawns=move.color==="w"?afterWhiteCp:-afterWhiteCp;
   const cpLoss=Math.max(0,beforeCentipawns-afterCentipawns);
   const review=reviewMove({beforeCentipawns,afterCentipawns,centipawnLoss:cpLoss});
   whiteCentipawnsAfterMoves.push(afterWhiteCp);
   results.push({move:move.san,color:move.color,fullMove:Math.floor(i/2)+1,review,cpLoss,beforeCp:beforeCentipawns,afterCp:afterCentipawns});
   $("bar").style.width=((i+1)/history.length*100)+"%";
  }
  const gameAccuracy=calculateGameAccuracy({whiteCentipawnsAfterMoves,startColor:history[0].color});
  for(let i=0;i<results.length;i++)results[i].review.accuracy=gameAccuracy.moveAccuracies[i];
  lastResults=results;render(results,gameAccuracy);
  setStatus("Klaar! "+history.length+" zetten geanalyseerd met Stockfish 18 Full op zoekdiepte "+depth+". De engine draaide lokaal op je computer.");
 }catch(e){console.error(e);setStatus("Analyse mislukt: "+e.message);}
 finally{$("analyse").disabled=false;if(worker){worker.terminate();worker=null;ready=false;active=null}}
}
$("analyse").addEventListener("click",run);
$("copy").addEventListener("click",copyReport);
$("file").addEventListener("change",async e=>{const f=e.target.files?.[0];if(f)$("pgn").value=await f.text()});
