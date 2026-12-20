import {Chessboard,COLOR,INPUT_EVENT_TYPE,BORDER_TYPE} from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/Chessboard.js";
import {Chess} from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import {mountBoardPicker} from "/board-style-picker.js?v=11";
import {create,localDay,dayLabel,tick,currentId,record,summary,valid,TARGETS} from "./schedule.mjs?v=0.2.0";
import {categories,matching} from "./categories.mjs?v=0.1.6";
const params=new URLSearchParams(location.search),freeKey=params.get("vrij"),freeMode=freeKey!==null;
const $=id=>document.getElementById(id),root=$("woodpecker-root"),key="schaakkanaal.woodpecker.preview20.sim.v2";
const lifecycle=new AbortController();let board,game,puzzle,state=null,locked=true,finished=false,replaying=false,interval,clockAt=0,stopped=false,bank,byId,ids,saveWarning=false,resuming=false,advancing=false;
const storage=(k,fallback)=>{try{return localStorage.getItem(k)||fallback}catch{return fallback}};
function warning(message){$("error").textContent=message;$("error").hidden=false}
function save(){if(freeMode)return true;try{localStorage.setItem(key,JSON.stringify(state));return true}catch{if(!saveWarning){warning("Je browser kan de voortgang niet opslaan. Laat deze pagina open of sta lokale opslag toe.");saveWarning=true}return false}}
function uci(g,m){return g.move({from:m.slice(0,2),to:m.slice(2,4),...(m.length===5?{promotion:m[4]}:{})})}
function secondsText(n){n=Math.round(n||0);return Math.floor(n/60)+":"+String(n%60).padStart(2,"0")}
function feedback(text,type=""){$("feedback").textContent=text;$("feedback").className="feedback"+(type?" "+type:"")}
const EMPTY_BOARD="8/8/8/8/8/8/8/8 w - - 0 1";
const isPaused=()=>!!state?.active?.paused;
function accountClock(){if(!state?.active||isPaused()||finished||replaying||!clockAt)return;const now=performance.now();state.active.seconds+=Math.max(0,Math.min(5,(now-clockAt)/1000));clockAt=now}
function startClock(){clockAt=document.hidden||isPaused()?0:performance.now()}
function stopClock(){accountClock();clockAt=0}
function renderTimer(){if(state?.active){accountClock();$("timer").textContent=secondsText(state.active.seconds)}}
const trainingDay=()=>state?.simDay??localDay();
function metrics(){if(freeMode)return;const day=trainingDay(),m=summary(state,day);
 $("simDayLabel").textContent="Testdag "+(day-state.simStartDay+1)+" · "+dayLabel(day);
 $("nextDay").disabled=advancing||state.phase==="done";$("endFirstCycle").hidden=state.phase!=="train"||state.cycle!==1||!m.done;$("endFirstCycle").disabled=advancing;
 $("cycleMetric").textContent=state.cycle+" / "+TARGETS.length;$("cycleDeadline").textContent=state.phase==="rest"?"Rust tot "+dayLabel(state.restUntil):state.phase==="done"?"Voltooid":"Doel: "+state.targetDays+" dagen · "+m.daysLeft+" over";
 $("todayMetric").textContent=m.goal===null?String(m.today):m.today+" / "+m.goal;$("todayProgress").hidden=m.goal===null;$("todayProgress").max=Math.max(1,m.goal??1);$("todayProgress").value=m.today;
 $("setMetric").textContent=m.done+" / "+m.total;$("cycleProgress").max=Math.max(1,m.total);$("cycleProgress").value=m.done;
 $("accuracyMetric").textContent=m.done?Math.round(m.correct*100/m.done)+"%":"—";$("timeMetric").textContent=m.done?"Gemiddeld "+secondsText(m.seconds/m.done)+" per opgave":"Nog geen resultaten";
 $("historyBody").replaceChildren(...state.history.map(h=>{const tr=document.createElement("tr");for(const v of [h.cycle,h.count,h.days,Math.round(h.correct*100/h.count)+"%",secondsText(h.seconds/h.count)]){let td=document.createElement("td");td.textContent=v;tr.append(td)}return tr}));$("history").hidden=!state.history.length;$("resultsHint").hidden=!!state.history.length;
}
async function render(){if(!state){$("welcome").hidden=false;$("active").hidden=true;$("reset").hidden=true;return}
 $("welcome").hidden=true;$("active").hidden=false;$("reset").hidden=freeMode;
 if(!freeMode&&tick(state,trainingDay()))save();
 metrics();const exhausted=state.phase==="train"&&!currentId(state);$("bankExhausted").hidden=!exhausted;$("training").hidden=state.phase!=="train"||exhausted;$("rest").hidden=state.phase!=="rest";$("completed").hidden=state.phase!=="done";
 if(state.phase==="rest"){$("restText").textContent="Cyclus "+state.cycle+" is afgerond. Je begint op zijn vroegst op "+dayLabel(state.restUntil)+" aan cyclus "+(state.cycle+1)+".";return}
 if(state.phase==="done"){$("completionText").textContent="Je hebt "+state.set.length+" opgaven herhaald in "+state.history.length+" cycli. Hieronder staan je resultaten per cyclus.";return}
 if(exhausted){if(freeMode){$("bankExhausted").hidden=true;$("freeDone").hidden=false;$("freeResult").textContent=state.results.filter(r=>r.correct).length+" van "+state.results.length+" opgaven in één keer goed."}return;}
 await loadPuzzle();
}
const theme=$("theme"),pieces=$("pieceSet");
theme.value=storage("schaakkanaal-board-theme","classic-wood");if(!theme.value)theme.value="classic-wood";
pieces.value=storage("schaakkanaal-board-pieces","cburnett");if(!pieces.value)pieces.value="cburnett";
function applyTheme(){$("board-wrap").className="board theme-"+theme.value;$("board-wrap").classList.toggle("is-paused",isPaused());try{localStorage.setItem("schaakkanaal-board-theme",theme.value)}catch{}}
applyTheme();theme.onchange=applyTheme;
let pieceRequest=0,activePieces=pieces.value;
async function choosePieces(){if(!board)return;const n=++pieceRequest,v=pieces.value,url=location.origin+"/pieces/png/"+v+".svg";try{const response=await fetch(url);if(!response.ok)throw Error();const svg=await response.text(),parsed=new DOMParser().parseFromString(svg,"image/svg+xml");if(parsed.querySelector("parsererror")||!["wk","bk","wp","bp","wn","bn","wb","bb","wr","br","wq","bq"].every(id=>parsed.getElementById(id)))throw Error();if(n!==pieceRequest||stopped)return;const cache=document.getElementById("cm-chessboard-sprite");if(!cache)throw Error();cache.innerHTML=svg;board.props.style.pieces.file=url;board.view.redrawPieces();activePieces=v;try{localStorage.setItem("schaakkanaal-board-pieces",v)}catch{}}catch{if(n===pieceRequest){pieces.value=activePieces;$("settingsStatus").textContent="De stukset kon niet worden geladen."}}}
pieces.onchange=choosePieces;$("settingsToggle").onclick=()=>{$("settings").hidden=!$("settings").hidden;$("settingsToggle").setAttribute("aria-expanded",String(!$("settings").hidden))};
mountBoardPicker({settings:$("settings"),theme,pieces,onChoose:async(select)=>{if(select===pieces)await choosePieces();else applyTheme();},signal:lifecycle.signal});
function closeBoardSettings(){
 $("settings").hidden=true;$("settingsToggle").setAttribute("aria-expanded","false");
}
// The floating theme/piece chooser lives outside the settings element. Keep it
// open for clicks inside either panel; all other clicks close both.
document.addEventListener("click",event=>{
 if(!root?.isConnected||$("settings").hidden)return;
 const target=event.target;
 if($("settings").contains(target)||$("settingsToggle").contains(target)||target.closest?.(".sk-picker"))return;
 closeBoardSettings();
},{signal:lifecycle.signal});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!$("settings").hidden)closeBoardSettings()},{signal:lifecycle.signal});

function makeGame(p,step){const g=new Chess(p.fen);for(let i=0;i<step;i++)uci(g,p.moves[i]);return g}
async function loadPuzzle(){const id=currentId(state);if(!id)throw Error("Geen volgende opgave");puzzle=byId.get(id);if(!puzzle)throw Error("Opgave ontbreekt");locked=true;finished=false;replaying=false;
 if(!state.active||state.active.id!==id||state.active.step>=puzzle.moves.length||state.active.step%2!==1){state.active={id,step:1,wrong:false,seconds:0,paused:document.hidden};save()}
 game=makeGame(puzzle,state.active.step);const orientation=game.turn()==="w"?COLOR.white:COLOR.black;
 if(!board){board=new Chessboard($("board"),{position:isPaused()?EMPTY_BOARD:game.fen(),orientation,assetsUrl:"https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/assets/",style:{borderType:BORDER_TYPE.frame,showCoordinates:true,pieces:{file:location.origin+"/pieces/png/"+pieces.value+".svg"}}});board.enableMoveInput(handleMove)}
 else{await board.setOrientation(orientation);await board.setPosition(isPaused()?EMPTY_BOARD:game.fen(),false)}
 $("puzzleNumber").textContent="Opgave "+(state.results.length+1)+" van "+state.set.length;
 $("turn").textContent=game.turn()==="w"?"Wit aan zet":"Zwart aan zet";
 $("next").hidden=true;$("solution").hidden=false;$("solution").disabled=false;$("replay").hidden=true;$("solutionLine").hidden=true;$("source").hidden=true;
 feedback("Vind de beste zet.");$("timer").textContent=secondsText(state.active.seconds);locked=isPaused();applyPauseUI();startClock();
}
let pendingBoard=false;
function applyPauseUI(){
 const paused=isPaused(),active=!!state?.active&&!finished;
 $("board-wrap").classList.toggle("is-paused",paused);
 $("pauseOverlay").hidden=!paused;
 $("pause").hidden=!active||paused;
 $("solution").disabled=paused;
 $("settingsToggle").disabled=paused;
 if(paused){$("settings").hidden=true;$("settingsToggle").setAttribute("aria-expanded","false");$("timer").textContent=secondsText(state.active.seconds)}
}
function pauseTraining(){
 if(!state?.active||finished||isPaused())return;
 stopClock();state.active.paused=true;locked=true;pendingAttempt=null;
 applyPauseUI();save();
 if(board){if(!pendingBoard)board.cancelMoveInput?.();board.setPosition(EMPTY_BOARD,false).catch(()=>{})}
}
async function resumeTraining(){
 if(!isPaused()||resuming||!board||document.hidden||pendingBoard)return;
 resuming=true;$("resume").disabled=true;
 try{
  await board.setPosition(game.fen(),false);
  if(document.hidden||stopped){if(!stopped)await board.setPosition(EMPTY_BOARD,false);return}
  state.active.paused=false;locked=false;applyPauseUI();save();startClock();
 }catch(e){warning("De training kon niet worden hervat. Ververs de pagina.")}
 finally{resuming=false;$("resume").disabled=false}
}
$("pause").onclick=pauseTraining;$("resume").onclick=resumeTraining;

function syncBoard(){setTimeout(async()=>{if(stopped)return;try{await board.setPosition(isPaused()?EMPTY_BOARD:game.fen(),false)}finally{pendingBoard=false;locked=finished||isPaused();$("next").disabled=false}},120)}
let pendingAttempt=null;
function handleMove(e){
 if(e.type===INPUT_EVENT_TYPE.moveInputStarted){
  pendingAttempt=null;
  if(locked||isPaused()||finished||!game)return false;
  const from=e.squareFrom||e.square;
  return !!from&&game.moves({square:from,verbose:true}).length>0;
 }
 // Hovering over a square or dragging outside the board must not validate an attempt.
 if(e.type===INPUT_EVENT_TYPE.movingOverSquare)return;
 if(e.type===INPUT_EVENT_TYPE.moveInputCanceled){pendingAttempt=null;return false}
 if(e.type===INPUT_EVENT_TYPE.validateMoveInput){
  pendingAttempt=null;
  if(locked||isPaused()||finished||!state.active)return false;
  const from=e.squareFrom,to=e.squareTo,expected=puzzle.moves[state.active.step];
  if(!from||!to||from===to||!expected)return false;
  const candidates=game.moves({square:from,verbose:true}).filter(m=>m.to===to);
  if(!candidates.length)return false; // cm-chessboard returns illegal drops without feedback or penalty.
  const correct=from+to===expected.slice(0,4);
  pendingAttempt={id:puzzle.id,step:state.active.step,expected,correct};
  // Keep the board unchanged for legal but incorrect puzzle attempts; score after input is finished.
  if(correct)e.animate=false;
  return correct;
 }
 if(e.type===INPUT_EVENT_TYPE.moveInputFinished){
  const attempt=pendingAttempt;pendingAttempt=null;
  if(!attempt||locked||isPaused()||finished||!state.active||attempt.id!==puzzle.id||attempt.step!==state.active.step)return false;
  if(!attempt.correct){
   state.active.wrong=true;accountClock();save();feedback("Dat is niet de oplossing van deze opgave. Probeer opnieuw.","bad");
   return false;
  }
  if(!e.legalMove)return false;
  locked=true;uci(game,attempt.expected);state.active.step++;
  if(state.active.step<puzzle.moves.length){uci(game,puzzle.moves[state.active.step]);state.active.step++}
  pendingBoard=true;$("next").disabled=true;
  if(state.active.step>=puzzle.moves.length){complete(false)}else{save();feedback("Goed! Vind de volgende zet.","good")}
  syncBoard();return false;
 }
 return false;
}
function solutionText(p){const g=makeGame(p,1),san=[];for(let i=1;i<p.moves.length;i++)san.push(uci(g,p.moves[i]).san);return san.join(" · ")}
function complete(revealed){stopClock();const active=state.active;finished=true;locked=true;const correct=!active.wrong&&!revealed;const elapsed=active.seconds;
 record(state,{id:puzzle.id,correct,seconds:elapsed},trainingDay());save();metrics();applyPauseUI();
 feedback(revealed?"Bekijk de oplossing en onthoud het patroon.":correct?"Uitstekend! Opgave in één keer goed.":"Goed opgelost. Blijf het patroon trainen.",revealed?"":"good");
 $("timer").textContent=secondsText(elapsed);$("solution").hidden=true;$("next").hidden=false;$("next").textContent=state.phase==="train"&&currentId(state)?"Volgende opgave →":"Bekijk je resultaat →";$("source").href=puzzle.url;$("source").hidden=false;$("replay").hidden=false;$("solutionLine").textContent=solutionText(puzzle);$("solutionLine").hidden=false;
}
async function replay(){if(replaying||stopped)return;locked=true;replaying=true;$("next").disabled=true;$("replay").disabled=true;
 const playback=makeGame(puzzle,1);await board.setPosition(playback.fen(),false);for(let i=1;i<puzzle.moves.length;i++){await new Promise(r=>setTimeout(r,450));if(stopped)return;uci(playback,puzzle.moves[i]);await board.setPosition(playback.fen(),true)}game=playback;replaying=false;$("next").disabled=false;$("replay").disabled=false;}
$("solution").onclick=async()=>{if(locked||isPaused()||finished)return;state.active.wrong=true;complete(true);await replay()};$("replay").onclick=replay;
$("next").onclick=()=>{if(replaying||pendingBoard||advancing)return;render().catch(e=>warning("Training kon niet verdergaan: "+e.message))};
async function advanceTestDay(endFirst=false){
 if(!state||advancing||replaying||pendingBoard||resuming||state.phase==="done")return;
 // Retain a partly solved puzzle, but do not count time while transitioning days.
 advancing=true;$("nextDay").disabled=true;
 try{
  if(state.active&&!finished){pauseTraining();stopClock()}
  state.simDay=endFirst&&state.cycle===1&&state.phase==="train"&&state.results.length?state.startDay+TARGETS[0]:state.simDay+1;
  save();
  await render();
 }catch(e){warning("De testdag kon niet worden gewisseld: "+e.message)}
 finally{advancing=false;if(state)metrics()}
}
$("nextDay").onclick=()=>advanceTestDay();$("endFirstCycle").onclick=()=>advanceTestDay(true);
$("start").onclick=async()=>{if(!ids||state)return;const day=localDay();state=create(ids,day);state.simStartDay=day;state.simDay=day;save();await render()};
$("reset").onclick=()=>{if(!confirm("Alle lokaal opgeslagen voortgang wissen en opnieuw beginnen?"))return;stopClock();try{localStorage.removeItem(key)}catch{}state=null;location.reload()};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state?.active&&!finished)pauseTraining();},{signal:lifecycle.signal});
function cleanup(){if(stopped)return;stopClock();if(state?.active&&!finished)state.active.paused=true;stopped=true;if(state)save();clearInterval(interval);lifecycle.abort();board?.destroy()}
window.addEventListener("pagehide",cleanup,{once:true});window.addEventListener("pageshow",e=>{if(e.persisted&&stopped)location.reload()});window.addEventListener("schaak:beforepagechange",cleanup,{once:true});
try{const response=await fetch(freeMode?"./puzzles.json?v=0.1.6":"./puzzles-preview-20.json?v=0.1.4",{signal:lifecycle.signal});if(!response.ok)throw Error("Opgaven niet beschikbaar");bank=await response.json();if(freeMode){bank=matching(bank,freeKey);const selected=params.get("opgave");if(selected){bank=bank.filter(p=>p.id===selected)}}ids=bank.map(p=>p.id);byId=new Map(bank.map(p=>[p.id,p]));if(!ids.length||byId.size!==ids.length||(!freeMode&&ids.length!==20))throw Error("Opgavenbestand ongeldig");if(freeMode){const day=localDay();state=create(ids,day);state.simStartDay=day;state.simDay=day;$("daySimulator").hidden=true;$("metrics").hidden=true;$("courseResults").hidden=true;$("trainingSubtitle").textContent="Vrije training · "+categories.find(c=>c[0]===freeKey)[1];$("sessionNote").textContent="Vrij oefenen heeft geen invloed op je Woodpecker-voortgang.";$("woodpecker-root").querySelectorAll(".topbar a").forEach(a=>a.href="./inhoud.html?categorie="+encodeURIComponent(freeKey));$("woodpecker-root").querySelector(".heading>a").textContent="← Bekijk inhoud"}const raw=freeMode?"":storage(key,"");if(raw){const parsed=JSON.parse(raw);if(!valid(parsed,ids)||!Number.isInteger(parsed.simDay)||!Number.isInteger(parsed.simStartDay)||parsed.simDay<parsed.simStartDay){warning("De opgeslagen voortgang is niet compatibel met deze proefversie. Reset de training om opnieuw te beginnen.");$("reset").hidden=false;throw Error("Ongeldige opgeslagen voortgang")}state=parsed}await render();let seconds=0;interval=setInterval(()=>{if(state?.active&&!finished&&!isPaused()&&!document.hidden){renderTimer();if(++seconds%5===0)save()}else if(state?.phase==="rest"&&!document.hidden&&trainingDay()>=state.restUntil&&!finished)render().catch(e=>warning(e.message))},1000)}catch(e){if(!stopped){warning("Training kon niet worden geladen: "+e.message);$("reset").hidden=freeMode||!storage(key,"")}}
