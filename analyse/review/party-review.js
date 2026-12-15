import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import { reviewMove, calculateGameAccuracy } from "./accuracy.js?v=5";

const labels = Object.freeze({best:"Beste zet",excellent:"Uitstekend",good:"Goed",inaccuracy:"Onnauwkeurig",mistake:"Fout",blunder:"Blunder"});
const formatTime = ms => ms < 1000 ? Math.round(ms)+" ms" : (ms/1000).toFixed(2)+" s";

export function createPartyReviewController(onProgress = () => {}) {
  let worker=null, ready=false, active=null, running=false;
  const progress=(message,value=0)=>onProgress({message,progress:value});
  function stopWorker(){if(worker)worker.terminate();worker=null;ready=false;active=null;}
  function boot(){
    return new Promise((resolve,reject)=>{
      worker=new Worker(new URL("./full-nnue-uci-worker.js?v=0.3.4",import.meta.url),{type:"classic",name:"Schaakkanaal-Stockfish18-Full-Review"});
      const timer=setTimeout(()=>reject(new Error("Stockfish reageert niet binnen 3 minuten. Vernieuw de pagina en probeer opnieuw.")),180000);
      worker.onerror=e=>{clearTimeout(timer);const error=new Error(e.message||"Fout bij het laden van de Full NNUE-engine.");if(active){active.reject(error);active=null;}reject(error);};
      worker.onmessage=e=>{
        const line=String(e.data||"").trim();
        if(line==="uciok"){worker.postMessage("setoption name Threads value 1");worker.postMessage("setoption name Hash value 128");worker.postMessage("setoption name MultiPV value 1");worker.postMessage("isready");}
        else if(line==="readyok"){clearTimeout(timer);ready=true;resolve();}
        else if(active&&line.startsWith("info ")){
          const d=line.match(/\bdepth (\d+)/),cp=line.match(/\bscore cp (-?\d+)/),mate=line.match(/\bscore mate (-?\d+)/),tm=line.match(/\btime (\d+)/),nodes=line.match(/\bnodes (\d+)/),nps=line.match(/\bnps (\d+)/);
          if(d)active.depth=+d[1];if(cp)active.score=+cp[1];if(mate)active.score=Number(mate[1])>0?10000:-10000;if(tm)active.engineTime=+tm[1];if(nodes)active.nodes=+nodes[1];if(nps)active.nps=+nps[1];
        }else if(active&&line.startsWith("bestmove ")){const done=active;active=null;done.resolve(done);}
      };
      worker.postMessage("uci");
    });
  }
  function evaluate(fen,depth){
    return new Promise((resolve,reject)=>{
      if(!worker||!ready)return reject(new Error("Stockfish Full NNUE is niet gereed."));
      active={resolve,reject,score:0,depth:0,engineTime:0,nodes:0,nps:0};
      worker.postMessage("position fen "+fen);worker.postMessage("go depth "+depth);
    });
  }
  async function review(pgn,depth=16){
    if(running)throw new Error("Er loopt al een partijreview.");running=true;
    let history,initialFen,startColor;
    try{
      const game=new Chess();game.loadPgn(pgn);history=game.history({verbose:true});
      if(!history.length)throw new Error("De PGN bevat geen zetten.");
      const headers=game.getHeaders(),fenHeader=Object.entries(headers).find(([key])=>key.toLowerCase()==="fen")?.[1];
      initialFen=fenHeader?new Chess(fenHeader).fen():new Chess().fen();startColor=new Chess(initialFen).turn();
    }catch(error){running=false;throw new Error("PGN niet gelezen: "+error.message);}
    const startupStarted=performance.now();let startup=0;
    try{
      progress("Stockfish 18 Full NNUE wordt geladen en geïnitialiseerd…",0);await boot();startup=performance.now()-startupStarted;
      const replay=new Chess(initialFen),rows=[],whiteCentipawnsAfterMoves=[];
      progress("De beginstelling wordt geanalyseerd…",0);
      const initial=await evaluate(replay.fen(),depth);
      let whiteCp=replay.turn()==="w"?initial.score:-initial.score; // The initial position is represented by Lichess Cp.initial inside calculateGameAccuracy; this array must contain post-move evaluations only.
      const initialWhiteCp=whiteCp;
      const analysisStarted=performance.now();
      for(let i=0;i<history.length;i++){
        const move=history[i];replay.move({from:move.from,to:move.to,...(move.promotion?{promotion:move.promotion}:{})});
        progress("Full NNUE analyseert zet "+(i+1)+" van "+history.length+" · diepte "+depth,(i/history.length)*100);
        const started=performance.now(),result=await evaluate(replay.fen(),depth),elapsed=performance.now()-started;
        const afterWhiteCp=replay.turn()==="w"?result.score:-result.score;
        const beforePlayerCp=move.color==="w"?whiteCp:-whiteCp,afterPlayerCp=move.color==="w"?afterWhiteCp:-afterWhiteCp;
        const centipawnLoss=Math.max(0,beforePlayerCp-afterPlayerCp);
        const reviewed=reviewMove({beforeCentipawns:beforePlayerCp,afterCentipawns:afterPlayerCp,centipawnLoss});
        rows.push({move:Math.floor(i/2)+1+(move.color==="w"?". ":"... ")+move.san,color:move.color,whiteCp:afterWhiteCp,centipawnLoss,accuracy:reviewed.accuracy,classification:reviewed.classification,depth:result.depth,engineTime:result.engineTime||Math.round(elapsed),nodes:result.nodes,nps:result.nps});
        whiteCp=afterWhiteCp;whiteCentipawnsAfterMoves.push(whiteCp);progress("Full NNUE analyseert zet "+(i+1)+" van "+history.length,((i+1)/history.length)*100);
      }
      const analysis=performance.now()-analysisStarted;
      const accuracy=calculateGameAccuracy({whiteCentipawnsAfterMoves,startColor});
      progress("Partijreview afgerond.",100);
      return {rows,initialWhiteCp,accuracy,depth,startup,analysis,average:analysis/(history.length+1),moveCount:history.length,labels,formatTime};
    }finally{stopWorker();running=false;}
  }
  return {review,stop:stopWorker,get running(){return running;}};
}