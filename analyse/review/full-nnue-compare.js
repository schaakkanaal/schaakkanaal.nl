import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";

const $=id=>document.getElementById(id);
const FULL_BASE="https://api.schaakkanaal.nl/stockfish-full/";
const FULL_JS=FULL_BASE+"stockfish-18-single.js";
const FULL_WASM=FULL_BASE+"stockfish-18-single.wasm";
const LITE_URL=new URL("../stockfish-18-lite-single.js",import.meta.url);
const labels={best:"Best",excellent:"Excellent",good:"Goed",inaccuracy:"Onnauwkeurig",mistake:"Fout",blunder:"Blunder"};
const classes=["best","excellent","good","inaccuracy","mistake","blunder"];
let lastReport="";

function setStatus(s){$("status").textContent=s}
function fmtTime(ms){return ms<1000?ms.toFixed(0)+" ms":(ms/1000).toFixed(2)+" s"}
function winPercent(cp){
 const bounded=Math.max(-1000,Math.min(1000,cp));
 return 50+50*(2/(1+Math.exp(-0.00368208*bounded))-1);
}
function moveAccuracy(before,after){
 if(after>=before)return 100;
 const loss=before-after;
 return Math.max(0,Math.min(100,103.1668100711649*Math.exp(-0.04354415386753951*loss)-3.166924740191411+1));
}
function stddev(a){const m=a.reduce((s,x)=>s+x,0)/a.length;return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/a.length)}
function harmonic(a){if(!a.length)return null;if(a.some(x=>x<=0))return 0;return a.length/a.reduce((s,x)=>s+1/x,0)}
function gameAccuracy(whiteCps,startColor){
 const wins=whiteCps.map(winPercent),moveCount=whiteCps.length-1;
 const windowSize=Math.max(2,Math.min(8,Math.floor((wins.length-1)/10)));
 const windows=[];
 const first=wins.slice(0,windowSize);
 for(let i=0;i<Math.max(0,Math.min(windowSize,wins.length)-2);i++)windows.push(first);
 for(let i=0;i<=wins.length-windowSize;i++)windows.push(wins.slice(i,i+windowSize));
 const by={w:[],b:[]},moveAcc=[];
 for(let i=0;i<moveCount;i++){
  const color=((i%2===0)===(startColor==="w"))?"w":"b";
  const beforeWhite=wins[i],afterWhite=wins[i+1];
  const before=color==="w"?beforeWhite:100-beforeWhite;
  const after=color==="w"?afterWhite:100-afterWhite;
  const accuracy=moveAccuracy(before,after);
  const weight=Math.max(.5,Math.min(12,stddev(windows[i])));
  by[color].push({accuracy,weight});
  moveAcc.push(accuracy);
 }
 const result={};
 for(const c of ["w","b"]){
  const entries=by[c];
  if(!entries.length){result[c]=null;continue}
  const weighted=entries.reduce((s,x)=>s+x.accuracy*x.weight,0)/entries.reduce((s,x)=>s+x.weight,0);
  result[c]=(weighted+harmonic(entries.map(x=>x.accuracy)))/2;
 }
 return {byColor:result,moveAccuracies:moveAcc};
}
function classify(cpLoss,wcLoss){
 if(cpLoss<=10)return "best";
 if(wcLoss<2)return "excellent";
 if(wcLoss<5)return "good";
 if(wcLoss<10)return "inaccuracy";
 if(wcLoss<20)return "mistake";
 return "blunder";
}
function makeEngine(kind){
 let worker,blobUrl=null,ready=false,active=null;
 const start=performance.now();
 return new Promise((resolve,reject)=>{
  const fail=e=>{cleanup();reject(e instanceof Error?e:new Error(e?.message||"Engine-workerfout"))};
  const cleanup=()=>{if(worker)worker.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl)};
  if(kind==="full"){
   const blob=new Blob(['importScripts("'+FULL_JS+'");'],{type:"text/javascript"});
   blobUrl=URL.createObjectURL(blob);
   worker=new Worker(blobUrl+"#"+encodeURIComponent(FULL_WASM)+",worker",{name:"Schaakkanaal-Full-NNUE"});
  }else{
   worker=new Worker(LITE_URL,{type:"classic",name:"Schaakkanaal-Stockfish-Lite"});
  }
  const timer=setTimeout(()=>fail(new Error(kind.toUpperCase()+" reageert niet binnen 90 seconden.")),90000);
  worker.onerror=e=>{clearTimeout(timer);fail(e)};
  worker.onmessage=e=>{
   const line=String(e.data||"").trim();
   if(line==="uciok"){
    worker.postMessage("setoption name Threads value 1");
    worker.postMessage("setoption name Hash value "+(kind==="full"?128:64));
    worker.postMessage("setoption name MultiPV value 1");
    worker.postMessage("isready");
   }else if(line==="readyok"){
    ready=true;clearTimeout(timer);
    resolve({
     kind,loadMs:performance.now()-start,
     evaluate(fen,depth){return new Promise((res,rej)=>{
      if(!ready)return rej(new Error("Engine niet gereed"));
      active={resolve:res,score:null};
      worker.postMessage("position fen "+fen);
      worker.postMessage("go depth "+depth);
     })},
     close(){ready=false;cleanup()}
    });
   }else if(active&&line.startsWith("info ")){
    const cp=line.match(/\bscore cp (-?\d+)/),mate=line.match(/\bscore mate (-?\d+)/);
    if(cp)active.score=Number(cp[1]);
    if(mate)active.score=Number(mate[1])>0?10000:-10000;
   }else if(active&&line.startsWith("bestmove ")){
    const done=active;active=null;done.resolve(done.score??0);
   }
  };
  worker.postMessage("uci");
 });
}
function makePositions(pgn){
 const game=new Chess();game.loadPgn(pgn);
 const history=game.history({verbose:true});
 if(!history.length)throw new Error("Deze PGN bevat geen zetten.");
 const replay=new Chess(),positions=[{fen:replay.fen(),move:null,color:null}];
 for(const move of history){replay.move(move);positions.push({fen:replay.fen(),move:move.san,color:move.color,fullMove:Math.floor(positions.length/2)+1})}
 return {history,positions,startColor:history[0].color};
}
function buildMoveRows(history,whiteCps){
 const rows=[];
 for(let i=0;i<history.length;i++){
  const move=history[i],before=whiteCps[i],after=whiteCps[i+1];
  const beforeCp=move.color==="w"?before:-before,afterCp=move.color==="w"?after:-after;
  const cpLoss=Math.max(0,beforeCp-afterCp);
  const wcBefore=move.color==="w"?winPercent(before):100-winPercent(before);
  const wcAfter=move.color==="w"?winPercent(after):100-winPercent(after);
  const wcLoss=Math.max(0,wcBefore-wcAfter);
  rows.push({move:move.san,color:move.color,fullMove:Math.floor(i/2)+1,cpBefore:beforeCp,cpAfter:afterCp,cpLoss,wcLoss,accuracy:moveAccuracy(wcBefore,wcAfter),classification:classify(cpLoss,wcLoss)});
 }
 return rows;
}
function renderEngine(prefix,label,result,history){
 const game=gameAccuracy(result.whiteCps,result.startColor);
 const moves=buildMoveRows(history,result.whiteCps);
 $(prefix+"white").textContent=game.byColor.w===null?"—":game.byColor.w.toFixed(1)+"%";
 $(prefix+"black").textContent=game.byColor.b===null?"—":game.byColor.b.toFixed(1)+"%";
 const count=Object.fromEntries(classes.map(c=>[c,moves.filter(m=>m.color==="w"&&m.classification===c).length]));
 const countB=Object.fromEntries(classes.map(c=>[c,moves.filter(m=>m.color==="b"&&m.classification===c).length]));
 $("counts-"+prefix+"w").innerHTML=classes.map(c=>'<span class="count '+c+'">'+labels[c]+' <b>'+count[c]+'</b></span>').join("");
 $("counts-"+prefix+"b").innerHTML=classes.map(c=>'<span class="count '+c+'">'+labels[c]+' <b>'+countB[c]+'</b></span>').join("");
 $(prefix+"load").textContent=fmtTime(result.loadMs);
 $(prefix+"analysis").textContent=fmtTime(result.analysisMs);
 $(prefix+"avg").textContent=fmtTime(result.analysisMs/result.whiteCps.length);
 return moves;
}
function cell(m){
 if(!m)return '<span class="empty">—</span>';
 return '<span class="move">'+m.move+'</span> <span class="tag '+m.classification+'">'+labels[m.classification]+'</span> <span class="pct">'+m.accuracy.toFixed(1)+'%</span>';
}
async function run(){
 const pgn=$("pgn").value.trim();
 if(!pgn){setStatus("Plak eerst een PGN.");return}
 const depth=Number($("depth").value);
 $("start").disabled=true;$("results").hidden=true;$("rows").innerHTML="";
 $("bar").style.width="0%";lastReport="";
 try{
  const {history,positions,startColor}=makePositions(pgn);
  const outputs={};
  for(const kind of ["full","lite"]){
   setStatus((kind==="full"?"Full NNUE":"Stockfish Lite")+" wordt gestart…");
   const engine=await makeEngine(kind);
   const started=performance.now(),whiteCps=[];
   try{
    for(let i=0;i<positions.length;i++){
     setStatus((kind==="full"?"Full NNUE":"Lite")+" analyseert positie "+(i+1)+" van "+positions.length+" · diepte "+depth);
     const raw=await engine.evaluate(positions[i].fen,depth);
     const sideToMove= i===0 ? "w" : (i%2===1?"b":"w");
     // UCI scores are from the side-to-move perspective; convert to White's perspective.
     whiteCps.push(sideToMove==="w"?raw:-raw);
     const total=positions.length*2,done=(kind==="full"?0:positions.length)+i+1;
     $("bar").style.width=(done/total*100).toFixed(1)+"%";
    }
   }finally{engine.close()}
   outputs[kind]={whiteCps,startColor,loadMs:engine.loadMs,analysisMs:performance.now()-started};
   setStatus((kind==="full"?"Full NNUE":"Lite")+" klaar. "+(kind==="full"?"Nu volgt Lite…":"Rapport wordt opgebouwd…"));
  }
  const fullMoves=renderEngine("full","Full NNUE",outputs.full,history);
  const liteMoves=renderEngine("lite","Lite",outputs.lite,history);
  $("rows").innerHTML=history.map((m,i)=>{
   const label=Math.floor(i/2)+1+(m.color==="w"?".":"…");
   return '<tr><th>'+label+'</th><td>'+cell(fullMoves[i])+'</td><td>'+cell(liteMoves[i])+'</td><td>'+fullMoves[i].cpLoss+'</td><td>'+liteMoves[i].cpLoss+'</td></tr>';
  }).join("");
  $("results").hidden=false;
  const lines=["Schaakkanaal – Full NNUE vs Lite","Zoekdiepte: "+depth,"Full NNUE: laden "+fmtTime(outputs.full.loadMs)+", analyse "+fmtTime(outputs.full.analysisMs),"Lite: laden "+fmtTime(outputs.lite.loadMs)+", analyse "+fmtTime(outputs.lite.analysisMs),"Engine | Wit nauwkeurigheid | Zwart nauwkeurigheid","Full NNUE | "+$("fullwhite").textContent+" | "+$("fullblack").textContent,"Lite | "+$("litewhite").textContent+" | "+$("liteblack").textContent,"Zet | Kleur | Full NNUE accuracy/classificatie | Lite accuracy/classificatie | Full cp-verlies | Lite cp-verlies"];
  history.forEach((m,i)=>lines.push([Math.floor(i/2)+1+(m.color==="w"?".":"..."),m.color==="w"?"Wit":"Zwart",fullMoves[i].accuracy.toFixed(1)+"% / "+labels[fullMoves[i].classification],liteMoves[i].accuracy.toFixed(1)+"% / "+labels[liteMoves[i].classification],fullMoves[i].cpLoss,liteMoves[i].cpLoss].join(" | ")));
  lastReport=lines.join("\n");$("copy").disabled=false;
  setStatus("Klaar! Beide engines hebben "+history.length+" zetten op diepte "+depth+" geanalyseerd. Alle berekeningen gebeurden lokaal in je browser.");
 }catch(e){console.error(e);setStatus("Test mislukt: "+e.message)}
 finally{$("start").disabled=false}
}
$("start").addEventListener("click",run);
$("copy").addEventListener("click",async()=>{
 if(!lastReport)return;
 try{await navigator.clipboard.writeText(lastReport);setStatus("Vergelijkingsrapport gekopieerd. Plak het hier in de chat.")}
 catch{const ta=document.createElement("textarea");ta.value=lastReport;document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();setStatus(ok?"Rapport gekopieerd.":"Kopiëren lukte niet; selecteer de tabel handmatig.")}
});
