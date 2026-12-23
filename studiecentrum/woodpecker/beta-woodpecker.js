import { RightClickAnnotator } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/right-click-annotator/RightClickAnnotator.js";
import { MARKER_TYPE, Markers } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/markers/Markers.js";
import {mountChessAudio} from "/chess-audio.mjs?v=1";
import {Chessboard,COLOR,INPUT_EVENT_TYPE,BORDER_TYPE} from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/Chessboard.js";
import {Chess} from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import {mountBoardPicker} from "/board-style-picker.js?v=11";
import {create,localDay,dayLabel,tick,currentId,record,summary,valid,TARGETS,archiveCurrent} from "./schedule.mjs?v=0.2.1";
import {categories,matching} from "./categories.mjs?v=0.1.6";
import {api,ACCOUNT,VERSION,ProgressSync} from "./beta-progress.mjs?v=0.2.1";
import {createCheckDisplay} from "./check-display.mjs?v=0.3.2";
import {categoryName,createFreeNavigator,createFreeState} from "./beta-free.mjs?v=3";
const spaToken=new URL(import.meta.url).searchParams.get("spa");
if(document.getElementById("woodpecker-root")&&(!spaToken||spaToken===document.body.dataset.schaakNavigation)){
const params=new URLSearchParams(location.search),freeKey=params.get("vrij"),freeMode=freeKey!==null;let sync=null,account=null,freeNavigator=null,freePausePaint=null;
const nodes=new Map([...document.querySelectorAll("[id]")].map(node=>[node.id,node]));
const $=id=>nodes.get(id),root=$("woodpecker-root");
const lifecycle=new AbortController();let leaving=null;let board,game,puzzle,state=null,locked=true,finished=false,replaying=false,interval,clockAt=0,stopped=false,bank,byId,ids,saveWarning=false,resuming=false,advancing=false;
const storage=(k,fallback)=>{try{return localStorage.getItem(k)||fallback}catch{return fallback}};
const prefKey="schaakkanaal.woodpecker.ui.v1";
let prefs={size:100,focusSize:100,speed:false,volume:30,success:true,showTimer:false};
try{const p=JSON.parse(storage(prefKey,"{}"));if(p&&typeof p==="object")prefs={...prefs,...p}}catch{}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
prefs.size=clamp(Number(prefs.size)||100,55,100);prefs.focusSize=clamp(Number(prefs.focusSize)||100,55,100);
prefs.volume=Number.isFinite(Number(prefs.volume))?clamp(Number(prefs.volume),0,100):30;
prefs.showTimer=prefs.showTimer===true;prefs.speed=prefs.speed===true;prefs.success=prefs.success!==false;
function savePrefs(){try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{}}
let focus=false, autoTimer=0, reviewPly=1, reviewBusy=false, loading=false, audioContext, resizeFrame=0, dragStart=null, inputInProgress=false;
function resizeBoard(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{if(!inputInProgress&&!stopped&&board)board.view?.handleResize?.()})}
let currentSize=100;
function applySize(value,remember=true){const size=clamp(Number(value)||100,55,100);root.style.setProperty("--board-scale",String(size/100));currentSize=size;$("resizeHandle").setAttribute("aria-valuenow",String(size));if(remember){prefs[focus?"focusSize":"size"]=size;savePrefs()}resizeBoard()}
function setFocus(on){if(on&&$("training").hidden)return;focus=on;root.classList.toggle("focus-mode",on);$("focusToggle").setAttribute("aria-pressed",String(on));$("focusToggle").hidden=on;$("focusExit").hidden=!on;$("focusProgress").hidden=!on;closeBoardSettings();applySize(prefs[on?"focusSize":"size"],false);if(on)window.scrollTo({top:0,behavior:"instant"})}
$("focusToggle").onclick=()=>setFocus(true);$("focusExit").onclick=()=>setFocus(false);

const handle=$("resizeHandle");
handle.addEventListener("pointerdown",e=>{if(e.button!==0)return;e.preventDefault();handle.setPointerCapture(e.pointerId);dragStart={x:e.clientX,y:e.clientY,size:currentSize,width:$("board-wrap").getBoundingClientRect().width};});
handle.addEventListener("pointermove",e=>{if(!dragStart||!handle.hasPointerCapture(e.pointerId))return;const delta=(e.clientX-dragStart.x+e.clientY-dragStart.y)/2;applySize(Math.round(dragStart.size+delta*dragStart.size/dragStart.width))});
for(const event of ["pointerup","pointercancel","lostpointercapture"])handle.addEventListener(event,()=>{dragStart=null});
handle.addEventListener("dblclick",()=>applySize(100));
handle.addEventListener("keydown",e=>{const delta=["ArrowRight","ArrowUp"].includes(e.key)?5:["ArrowLeft","ArrowDown"].includes(e.key)?-5:0;if(delta||e.key==="Home"||e.key==="End"){e.preventDefault();applySize(delta?currentSize+delta:e.key==="Home"?55:100)}});
window.addEventListener("resize",resizeBoard,{signal:lifecycle.signal});
applySize(prefs.size,false);
$("speedMode").checked=prefs.speed;$("speedMode").onchange=()=>{prefs.speed=$("speedMode").checked;savePrefs();cancelAuto();if(freeMode&&prefs.speed)scheduleAuto()};
$("moveVolume").value=prefs.volume;$("volumeValue").textContent=prefs.volume+"%";
$("moveVolume").oninput=e=>{prefs.volume=Number(e.target.value);$("volumeValue").textContent=prefs.volume+"%";savePrefs();boardAudio.setVolume(prefs.volume)};
$("showTimer").checked=prefs.showTimer;$("clockReadout").hidden=!prefs.showTimer;$("showTimer").onchange=()=>{prefs.showTimer=$("showTimer").checked;$("clockReadout").hidden=!prefs.showTimer;savePrefs()};
$("successSound").checked=prefs.success;$("successSound").onchange=()=>{prefs.success=$("successSound").checked;savePrefs()};
function audioAllowed(){return prefs.volume>0&&!document.hidden&&!isPaused()&&!stopped}
const boardAudio=mountChessAudio({settings:$("settings"),fallback:"minimal",enabled:audioAllowed,volume:()=>prefs.volume,signal:lifecycle.signal,wrap:true});
function moveSound(move,g){boardAudio.play(move,g)}
function unlockSound(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC&&(prefs.success||prefs.volume>0)){audioContext??=new AC();if(audioContext.state==="suspended")audioContext.resume().catch(()=>{})}}catch{}}
function successTone(){if(!prefs.success||document.hidden||!audioContext||audioContext.state!=="running")return;try{const t=audioContext.currentTime;for(const [i,hz] of [660,880].entries()){const o=audioContext.createOscillator(),g=audioContext.createGain(),start=t+i*.085;o.type="sine";o.frequency.value=hz;g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(.045,start+.025);g.gain.exponentialRampToValueAtTime(.0001,start+.18);o.connect(g);g.connect(audioContext.destination);o.start(start);o.stop(start+.19)}}catch{}}
root.addEventListener("pointerdown",unlockSound,{signal:lifecycle.signal});root.addEventListener("keydown",unlockSound,{signal:lifecycle.signal});
function cancelAuto(){clearTimeout(autoTimer);autoTimer=0}
// Keep the day's target fixed; extra practice reduces the following day's target.
function dailySummary(){const m=summary(state,trainingDay());return {...m,goal:m.goal===null?null:Math.ceil(Math.max(0,m.total-m.done+m.today)/m.daysLeft)}}
function dailyGoalReached(){if(freeMode||state?.phase!=="train")return false;const m=dailySummary();return m.goal!==null&&m.today>=m.goal}
let extraDay=null,goalInline=false;
function shouldOfferGoal(){return dailyGoalReached()&&extraDay!==trainingDay()&&!!currentId(state)}
function hideGoal(){$("dailyGoalPanel").hidden=true}
function updateGoalControls(){
 const busy=syncBlocked()||pendingBoard||replaying||reviewBusy||advancing||loading||resuming;
 $("goalContinue").disabled=busy;$("goalFinish").disabled=busy;
}
function showGoal(inline){
 goalInline=inline;
 const m=dailySummary();
 $("goalCount").textContent=m.today+" / "+m.goal;
 $(inline?"dailyGoalInline":"dailyGoalStandalone").append($("dailyGoalPanel"));
 $("dailyGoalPanel").hidden=false;
 if(inline)$("next").hidden=true;
 updateGoalControls();
}
$("goalFinish").onclick=async()=>{
 if(leaving||$("dailyGoalPanel").hidden||$("goalFinish").disabled)return;
 cancelAuto();loading=true;updateGoalControls();
 try{if(await flush())goTo("./")}
 catch(e){warning("De training kon niet worden afgesloten. Probeer opnieuw.")}
 finally{loading=false;updateGoalControls()}
};
$("goalContinue").onclick=async()=>{
 if(leaving||$("dailyGoalPanel").hidden||$("goalContinue").disabled||!dailyGoalReached())return;
 extraDay=trainingDay();
 if(goalInline){await goNext();return}
 loading=true;updateGoalControls();
 try{if(await flush())await render()}
 catch(e){warning("De training kon niet worden hervat. Probeer opnieuw.")}
 finally{loading=false;updateGoalControls()}
};
function scheduleAuto(){cancelAuto();if(stopped||syncBlocked()||!prefs.speed||!finished||!lastCorrect||(!freeMode&&!currentId(state))||dailyGoalReached()||document.hidden||replaying||reviewBusy)return;autoTimer=setTimeout(()=>{autoTimer=0;if(!document.hidden&&!pendingBoard&&!replaying&&!reviewBusy&&finished&&!advancing&&prefs.speed)goNext()},550)}
let lastCorrect=false;
function warning(message){$("error").textContent=message;$("error").hidden=false}
function reportSync(status,error){
 if(stopped)return;
 const labels={saving:"Voortgang opslaan…",saved:"Voortgang opgeslagen",halted:"Opslag gestopt"};
 $("syncStatus").textContent=labels[status];$("sessionNote").textContent=labels[status];$("syncStatus").dataset.status=status;$("sessionNote").dataset.status=status;
 if(status!=="halted")return;
 cancelAuto();stopClock();locked=true;
 for(const id of ["start","reset","next","solution","resume","nextDay","endFirstCycle","goalContinue","goalFinish"])$(id).disabled=true;
 $("reloadBeta").hidden=false;
 warning(error?.status===409?"Je account of voortgang is gewijzigd in een ander venster of op een ander apparaat. Ververs om de laatste opgeslagen stand te laden.":error?.status===401||error?.status===403?"Je sessie of cursusrecht is verlopen. Ga terug naar Mijn account.":"Opslaan is niet bevestigd. Ververs voor de laatste opgeslagen voortgang; niet-bevestigde zetten kunnen ontbreken.");
}
function save(){return freeMode?true:sync?.queue(state)??false}
async function flush(){return freeMode?true:sync?await sync.flush():false}
let completionBusy=false,completionShown="";
const completionKey=()=>"schaakkanaal.woodpecker.completion.v1."+account.id;
const completionReady=()=>!freeMode&&!stopped&&!document.hidden&&!pendingBoard&&!replaying&&!reviewBusy&&!syncBlocked()&&state?.phase==="done"&&state.history.length===TARGETS.length;
async function maybeShowCompletion(){
 if(completionBusy||!completionReady())return;
 const signature=JSON.stringify([state.simStartDay,state.startDay,state.history]);
 let seen=completionShown===signature;
 try{seen=seen||sessionStorage.getItem(completionKey())===signature}catch{}
 if(seen)return;
 const completedState=state;
 completionBusy=true;
 try{
  if(!await flush()||state!==completedState||!completionReady())return;
  const dialog=$("completionDialog");
  const format=n=>new Intl.NumberFormat("nl-NL").format(n);
  $("completionSet").textContent=format(state.set.length);
  $("completionAttempts").textContent=format(state.history.reduce((total,h)=>total+h.count,0));
  if(focus)setFocus(false);
  if(!dialog.open)dialog.showModal();
  completionShown=signature;
  try{sessionStorage.setItem(completionKey(),signature)}catch{}
 }finally{completionBusy=false}
}
$("completionClose").onclick=()=>$("completionDialog").close();
const syncBlocked=()=>stopped||!!leaving||(freeMode?!state:(!sync||sync.halted));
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
function metrics(){if(freeMode)return;const day=trainingDay(),m=dailySummary();
 $("simDayLabel").textContent="Testdag "+(day-state.simStartDay+1)+" · "+dayLabel(day);
 $("nextDay").disabled=advancing||state.phase==="done";$("endFirstCycle").hidden=state.phase!=="train"||state.cycle!==1||!m.done;$("endFirstCycle").disabled=advancing;
 const completeCount=state.history.length;
 $("cycleMetric").textContent=state.phase==="done"?"Alle cycli voltooid":"Cyclus "+state.cycle+" van "+TARGETS.length;
 $("cycleDeadline").textContent=state.phase==="rest"?"Rust tot "+dayLabel(state.restUntil):state.phase==="done"?"Training voltooid":"Dag "+Math.max(1,day-state.startDay+1)+" van "+state.targetDays;
 [...$("cycleRoute").children].forEach((el,i)=>{
  const done=i<completeCount,active=!done&&i===state.cycle-1&&state.phase==="train",next=!done&&state.phase==="rest"&&i===state.cycle;
  el.classList.toggle("done",done);el.classList.toggle("current",active);el.classList.toggle("up-next",next);
  el.querySelector(".route-circle").textContent=done?"✓":String(i+1);
  el.setAttribute("aria-label","Cyclus "+(i+1)+", "+TARGETS[i]+(TARGETS[i]===1?" dag, ":" dagen, ")+(done?"afgerond":active?"lopend":next?"volgende":"gepland"));
  if(active)el.setAttribute("aria-current","step");else el.removeAttribute("aria-current");
 });
 $("todayMetric").textContent=m.goal===null?String(m.today):m.today+" / "+m.goal;$("todayLabel").textContent=m.goal===null?"opgaven voltooid":"opgaven van je dagdoel";$("todayProgress").hidden=m.goal===null;$("todayProgress").max=Math.max(1,m.goal??1);$("todayProgress").value=m.today;
 $("setMetric").textContent=state.cycle===1&&state.phase==="train"?String(m.done):m.done+" / "+m.total;$("cycleProgressLabel").textContent=state.cycle===1&&state.phase==="train"?"opgaven in jouw set":"opgaven voltooid";$("cycleProgress").hidden=state.cycle===1&&state.phase==="train";$("cycleProgress").max=Math.max(1,m.total);$("cycleProgress").value=m.done;
}
async function render(){cancelAuto();hideGoal();if(!state){$("welcome").hidden=false;$("active").hidden=true;$("reset").hidden=true;return}
 $("welcome").hidden=true;$("active").hidden=false;$("reset").hidden=freeMode;
 if(!freeMode&&tick(state,trainingDay()))save();
 metrics();const exhausted=state.phase==="train"&&!currentId(state);$("bankExhausted").hidden=!exhausted;$("training").hidden=state.phase!=="train"||exhausted;$("rest").hidden=state.phase!=="rest";$("completed").hidden=state.phase!=="done";
 if($("training").hidden&&focus)setFocus(false);
 if(state.phase==="rest"){$("restText").textContent="Cyclus "+state.cycle+" is afgerond. Je begint op zijn vroegst op "+dayLabel(state.restUntil)+" aan cyclus "+(state.cycle+1)+".";return}
 if(state.phase==="done"){$("completionText").textContent="Je hebt "+state.set.length+" opgaven herhaald in "+state.history.length+" cycli. Bekijk je ontwikkeling bij Mijn statistieken.";await maybeShowCompletion();return}
 if(exhausted){if(freeMode){$("bankExhausted").hidden=true;$("freeDone").hidden=false;$("freeResult").textContent=state.results.filter(r=>r.correct).length+" van "+state.results.length+" opgaven in één keer goed."}return;}
 if(shouldOfferGoal()){if(focus)setFocus(false);$("training").hidden=true;stopClock();showGoal(false);return;}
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
document.addEventListener("keydown",event=>{if(event.key==="Escape"){if(!$("settings").hidden){event.preventDefault();closeBoardSettings()}else if(focus&&!event.target.closest?.(".sgp,.sk-picker")){event.preventDefault();setFocus(false)}}},{signal:lifecycle.signal});

function makeGame(p,step){const g=new Chess(p.fen);for(let i=0;i<step;i++)uci(g,p.moves[i]);return g}
let checkDisplay;
function clearAnnotations(){rightPress=null;board?.removeArrows();board?.removeMarkers(MARKER_TYPE.square)}
let rightPress = null;
$("board").addEventListener("contextmenu", event => event.preventDefault());
$("board").addEventListener("mousedown", event => {
  if (event.button !== 2 || !board || isPaused()) return;
  const square = event.target.closest?.("[data-square]")?.getAttribute("data-square");
  rightPress = square ? { x:event.clientX, y:event.clientY, square } : null;
});
$("board").addEventListener("mouseup", event => {
  if (event.button !== 2 || !rightPress || !board || isPaused()) return;
  const press = rightPress;
  rightPress = null;
  const distance = Math.hypot(event.clientX-press.x,event.clientY-press.y);
  const releaseSquare = event.target.closest?.("[data-square]")?.getAttribute("data-square");
  if (distance > 5 || releaseSquare !== press.square) return;
  const existing = board.getMarkers(MARKER_TYPE.square,press.square);
  if (existing.length) board.removeMarkers(MARKER_TYPE.square,press.square);
  else board.addMarker(MARKER_TYPE.square,press.square);
});
// Clear user annotations before the chessboard handles piece selection/drag.
// A normal click may not bubble after the board changes during move input.
$("board").addEventListener("pointerdown", event => {
  if (event.button === 0) clearAnnotations();
}, {capture:true,signal:lifecycle.signal});
async function loadPuzzle(){const id=currentId(state);if(!id)throw Error("Geen volgende opgave");puzzle=byId.get(id);if(!puzzle)throw Error("Opgave ontbreekt");locked=true;finished=false;replaying=false;lastCorrect=false;reviewPly=1;
 if(!state.active||state.active.id!==id||state.active.step>=puzzle.moves.length||state.active.step%2!==1){state.active={id,step:1,wrong:false,wrongMoves:0,seconds:0,paused:!freeMode&&document.hidden};save()}
 game=makeGame(puzzle,state.active.step);const orientation=game.turn()==="w"?COLOR.white:COLOR.black;
 if(!board){board=new Chessboard($("board"),{position:isPaused()?EMPTY_BOARD:game.fen(),orientation,assetsUrl:"https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/assets/",style:{borderType:BORDER_TYPE.frame,showCoordinates:true,pieces:{file:location.origin+"/pieces/png/"+pieces.value+".svg"}},extensions:[{class:Markers},{class:RightClickAnnotator}]});board.enableMoveInput(handleMove);checkDisplay=createCheckDisplay(board,$("board"),EMPTY_BOARD);checkDisplay.initial(isPaused()?null:game)}
 else{clearAnnotations();checkDisplay.clear();await board.setOrientation(orientation);await checkDisplay.show(isPaused()?null:game,false)}
 $("focusProgress").textContent=freeMode?"Vrije training":"Cyclus "+state.cycle+" van "+TARGETS.length;
 $("turn").textContent=game.turn()==="w"?"Wit aan zet":"Zwart aan zet";
 $("next").hidden=true;$("solution").hidden=false;$("solution").disabled=false;$("replay").hidden=true;$("solutionReview").hidden=true;$("solutionLine").hidden=true;$("source").hidden=true;
 renderGameInfo(puzzle);feedback("Vind de beste zet.");$("timer").textContent=secondsText(state.active.seconds);locked=isPaused();applyPauseUI();startClock();resizeBoard();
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
 cancelAuto();
 if(!state?.active||finished||isPaused())return;
 stopClock();state.active.paused=true;locked=true;pendingAttempt=null;
 applyPauseUI();save();
 if(board){clearAnnotations();if(!pendingBoard)board.cancelMoveInput?.();const paint=checkDisplay.show(null,false).catch(()=>{});if(freeMode)freePausePaint=paint}
}
async function resumeTraining(){
 if(syncBlocked()||!isPaused()||resuming||!board||document.hidden||pendingBoard||(freeMode&&loading))return;
 resuming=true;$("resume").disabled=true;
 try{
  if(freeMode&&freePausePaint){await freePausePaint;freePausePaint=null;if(document.hidden||stopped)return}
  await checkDisplay.show(game,false);
  if(document.hidden||stopped){if(!stopped)await checkDisplay.show(null,false);return}
  state.active.paused=false;locked=false;applyPauseUI();save();startClock();
 }catch(e){warning("De training kon niet worden hervat. Ververs de pagina.")}
 finally{resuming=false;$("resume").disabled=false}
}
$("pause").onclick=pauseTraining;$("resume").onclick=resumeTraining;

function syncBoard(replySound){setTimeout(async()=>{if(stopped)return;try{await checkDisplay.show(isPaused()?null:game,false);if(replySound)moveSound(replySound,game)}catch(e){warning("Het bord kon niet worden bijgewerkt.")}finally{pendingBoard=false;locked=syncBlocked()||finished||isPaused();$("next").disabled=syncBlocked();$("replay").disabled=false;updateReviewControls();resizeBoard();scheduleAuto();await maybeShowCompletion()}},180)}
let pendingAttempt=null;
function handleMove(e){
 if(syncBlocked())return false;
 if(e.type===INPUT_EVENT_TYPE.moveInputStarted){
  pendingAttempt=null;
  if(locked||isPaused()||finished||!game)return false;
  const from=e.squareFrom||e.square;
  inputInProgress=!!from&&game.moves({square:from,verbose:true}).length>0;return inputInProgress;
 }
 // Hovering over a square or dragging outside the board must not validate an attempt.
 if(e.type===INPUT_EVENT_TYPE.movingOverSquare)return;
 if(e.type===INPUT_EVENT_TYPE.moveInputCanceled){pendingAttempt=null;inputInProgress=false;resizeBoard();return false}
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
  inputInProgress=false;const attempt=pendingAttempt;pendingAttempt=null;resizeBoard();
  if(!attempt||locked||isPaused()||finished||!state.active||attempt.id!==puzzle.id||attempt.step!==state.active.step)return false;
  if(!attempt.correct){
   state.active.wrong=true;if(Number.isInteger(state.active.wrongMoves))state.active.wrongMoves++;accountClock();save();feedback("Dat is niet de oplossing van deze opgave. Probeer opnieuw.","bad");
   return false;
  }
  if(!e.legalMove)return false;
  locked=true;const played=uci(game,attempt.expected);moveSound(played,game);state.active.step++;let replySound=null;
  if(state.active.step<puzzle.moves.length){replySound=uci(game,puzzle.moves[state.active.step]);state.active.step++}
  pendingBoard=true;$("next").disabled=true;
  if(state.active.step>=puzzle.moves.length){complete(false)}else{save();feedback("Goed! Vind de volgende zet.","good")}
  syncBoard(replySound);return false;
 }
 return false;
}
function renderGameInfo(p){
 const info=p.game;$("gameInfo").hidden=!info||![info.white,info.black,info.date,info.event,info.tempo].some(Boolean);
 $("gamePlayers").textContent=info?[info.white,info.black].filter(Boolean).join(" – "):"";
 $("gameDetails").textContent=info?[info.date?new Intl.DateTimeFormat("nl-NL",{dateStyle:"long",timeZone:"UTC"}).format(new Date(info.date+"T00:00:00Z")):"",info.event,info.tempo].filter(Boolean).join(" · "):"";
 $("anecdoteBox").hidden=true;$("puzzleSource").hidden=true;$("moveComment").hidden=true;
}
function renderSolutionLine(p){
 const g=makeGame(p,1),buttons=[];
 for(let i=1;i<p.moves.length;i++){
  const num=g.fen().split(" ")[5],white=g.turn()==="w",m=uci(g,p.moves[i]);
  const san=m.san.replace(/^[KQRBN]/,c=>({K:"K",Q:"D",R:"T",B:"L",N:"P"})[c]).replace(/=[QRBN]/,c=>"="+({Q:"D",R:"T",B:"L",N:"P"})[c[1]]);
  const button=document.createElement("button");button.type="button";button.dataset.ply=String(i+1);button.textContent=(white?num+". ":i===1?num+"… ":"")+san;button.onclick=()=>showReview(i+1);buttons.push(button);
 }
 $("solutionLine").replaceChildren(...buttons);
}
function complete(revealed){stopClock();const active=state.active;finished=true;locked=true;const correct=!active.wrong&&!revealed;const elapsed=active.seconds;lastCorrect=correct;if(!revealed)successTone();
 record(state,{id:puzzle.id,correct,seconds:elapsed,wrongMoves:active.wrongMoves,revealed},trainingDay());save();metrics();applyPauseUI();
 feedback(revealed?"Oplossing bekeken":correct?"In één keer goed":"Opgave opgelost",revealed?"revealed":"good");
 $("timer").textContent=secondsText(elapsed);$("solution").hidden=true;$("next").hidden=false;$("next").textContent=freeMode||(state.phase==="train"&&currentId(state))?"Volgende opgave →":"Bekijk je resultaat →";$("source").href=puzzle.url;$("source").hidden=false;$("replay").hidden=false;renderSolutionLine(puzzle);$("solutionLine").hidden=false;$("solutionReview").hidden=false;
 reviewPly=revealed?1:puzzle.moves.length;updateReviewControls();
 const names=categories.filter(c=>c[0]!=="all"&&c[2].some(t=>puzzle.themes?.includes(t))).map(c=>c[1]);
 $("motif").textContent=names.length?"Motief: "+names.join(" · "):"";$("motif").hidden=!names.length;
 const descriptions={fork:"Een stuk valt tegelijkertijd meerdere doelen aan.",pin:"Een stuk kan niet of moeilijk bewegen doordat er een belangrijker doel achter staat.",discoveredAttack:"Door een stuk te verplaatsen wordt een aanval van een ander stuk geopend.",skewer:"Een waardevol stuk wordt aangevallen, waardoor het doel erachter kwetsbaar wordt.",removingDefender:"Een verdediger wordt afgeleid, geblokkeerd of weggenomen.",clearance:"Een zet maakt een noodzakelijke lijn of een veld vrij.",trappedPiece:"Een stuk heeft onvoldoende veilige vluchtvelden.",hangingPiece:"Een ongedekt stuk kan worden aangevallen of geslagen.",mate:"De combinatie leidt tot schaakmat.",defensiveMove:"Een nauwkeurige zet neutraliseert een dreiging.",sacrifice:"Materiaal wordt tijdelijk prijsgegeven voor een tactisch voordeel.",advancedPawn:"Een ver opgerukte vrijpion zorgt voor tactische dreigingen.",zugzwang:"De verplichting om te zetten verslechtert de stelling.",quietMove:"Een rustige zet creëert een dreiging zonder direct schaak te geven of te slaan."};
 const primary=categories.find(c=>c[0]!=="all"&&c[2].some(t=>puzzle.themes?.includes(t)));
 $("motifExplanation").textContent=primary?descriptions[primary[0]]||"":"";$("motifExplanation").hidden=!$("motifExplanation").textContent;
 const context=puzzle.context||((puzzle.themes||[]).includes("masterVsMaster")?"Uit een partij tussen titelhouders.":(puzzle.themes||[]).includes("master")?"Uit een partij met een titelhouder.":"");
 $("puzzleContext").textContent=typeof context==="string"?context:"";$("puzzleContext").hidden=!$("puzzleContext").textContent;
 $("anecdoteBox").hidden=!puzzle.anecdote;$("anecdote").textContent=puzzle.anecdote||"";
 $("anecdoteSource").hidden=!puzzle.anecdoteUrl;if(puzzle.anecdoteUrl)$("anecdoteSource").href=puzzle.anecdoteUrl;
 $("puzzleSource").hidden=!puzzle.game?.puzzleUrl;if(puzzle.game?.puzzleUrl)$("puzzleSource").href=puzzle.game.puzzleUrl;
 if(shouldOfferGoal()){feedback(revealed?"Oplossing bekeken.":correct?"In één keer goed!":"Goed opgelost.",revealed?"revealed":"good");showGoal(true);}
}
function updateReviewControls(){
 updateGoalControls();
 const busy=pendingBoard||replaying||reviewBusy;
 $("firstMove").disabled=$("prevMove").disabled=busy||reviewPly<=1;$("lastMove").disabled=$("nextMove").disabled=busy||reviewPly>=puzzle?.moves.length;
 for(const b of $("solutionLine").children){b.disabled=busy;const current=Number(b.dataset.ply)===reviewPly;b.classList.toggle("current",current);if(current)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current")}
 const comment=puzzle?.comments?.[String(reviewPly-1)]||"";$("moveComment").textContent=comment;$("moveComment").hidden=!comment;
 $("reviewStep").textContent="Zet "+Math.max(0,reviewPly-1)+" / "+Math.max(0,(puzzle?.moves.length||1)-1);
}
async function showReview(ply){if(!finished||replaying||pendingBoard||reviewBusy||stopped)return;cancelAuto();reviewBusy=true;updateReviewControls();$("next").disabled=true;$("replay").disabled=true;
 try{reviewPly=clamp(ply,1,puzzle.moves.length);await checkDisplay.show(makeGame(puzzle,reviewPly),false)}
 catch(e){warning("De variant kon niet worden getoond.")}
 finally{reviewBusy=false;$("next").disabled=false;$("replay").disabled=false;updateReviewControls()}
}
$("firstMove").onclick=()=>showReview(1);$("lastMove").onclick=()=>showReview(puzzle.moves.length);$("prevMove").onclick=()=>showReview(reviewPly-1);$("nextMove").onclick=()=>showReview(reviewPly+1);
async function replay(){if(leaving||replaying||stopped||pendingBoard||reviewBusy)return;cancelAuto();locked=true;replaying=true;$("next").disabled=true;$("replay").disabled=true;updateReviewControls();
 try{const playback=makeGame(puzzle,1);reviewPly=1;await checkDisplay.show(playback,false);updateReviewControls();for(let i=1;i<puzzle.moves.length;i++){await new Promise(r=>setTimeout(r,450));if(stopped||document.hidden)return;uci(playback,puzzle.moves[i]);reviewPly=i+1;await checkDisplay.show(playback,true);updateReviewControls()}}
 catch(e){warning("De variant kon niet worden afgespeeld.")}
 finally{replaying=false;$("next").disabled=syncBlocked();$("replay").disabled=false;updateReviewControls();await maybeShowCompletion()}
}
$("solution").onclick=async()=>{if(syncBlocked()||locked||isPaused()||finished)return;state.active.wrong=true;complete(true);await replay()};$("replay").onclick=replay;
async function goNext(){if(shouldOfferGoal()||syncBlocked()||replaying||pendingBoard||advancing||reviewBusy||loading||!finished)return;cancelAuto();loading=true;$("next").disabled=true;try{if(await flush()){
 if(freeMode){const random=$("randomMode").checked;state=createFreeState([freeNavigator.next(random)],localDay());$("trainingSubtitle").textContent=random?"Willekeurige opgaven":categoryName(freeKey)}
 await render()
 }}catch(e){warning("Training kon niet verdergaan: "+e.message);if(freeMode)$("reloadBeta").hidden=false}finally{loading=false;$("next").disabled=syncBlocked();updateGoalControls()}}
$("next").onclick=goNext;
$("solutionReview").addEventListener("pointerdown",cancelAuto);
document.addEventListener("keydown",e=>{if($("completionDialog").open||e.defaultPrevented||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!e.target||e.target.closest("button,input,select,textarea,a,[contenteditable=true],.sgp,.sk-picker")||$("training").hidden)return;
 if(e.key.toLowerCase()==="f"){e.preventDefault();setFocus(!focus)}
 else if(e.key==="Escape"&&focus&&$("settings").hidden){setFocus(false)}
 else if(e.code==="Space"&&!finished){e.preventDefault();isPaused()?resumeTraining():pauseTraining()}
 else if(e.key==="Enter"&&!$("next").hidden){e.preventDefault();goNext()}
 else if(finished&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();showReview(reviewPly+(e.key==="ArrowLeft"?-1:1))}
},{signal:lifecycle.signal});
async function advanceTestDay(endFirst=false){
 if(freeMode||syncBlocked()||account?.role!=="admin"||!state||advancing||replaying||pendingBoard||resuming||reviewBusy||loading||state.phase==="done")return;cancelAuto();
 // Retain a partly solved puzzle, but do not count time while transitioning days.
 advancing=true;$("nextDay").disabled=true;
 try{
  if(state.active&&!finished){pauseTraining();stopClock()}
  state.simDay=endFirst&&state.cycle===1&&state.phase==="train"&&state.results.length?state.startDay+TARGETS[0]:state.simDay+1;
  save();
  if(await flush())await render();
 }catch(e){warning("De testdag kon niet worden gewisseld: "+e.message)}
 finally{advancing=false;if(state)metrics();updateGoalControls()}
}
$("nextDay").onclick=()=>advanceTestDay();$("endFirstCycle").onclick=()=>advanceTestDay(true);
$("start").onclick=async()=>{if(freeMode||syncBlocked()||!ids||state)return;const day=localDay();state=create(ids,day);state.simStartDay=day;state.simDay=day;$("start").disabled=true;save();if(await flush())await render()};
$("reloadBeta").onclick=()=>location.reload();
window.addEventListener("schaak:account-logout",event=>{
 event.detail.waitUntil((async()=>{
  if(state?.active&&!finished)pauseTraining();
  return !sync||await flush();
 })());
},{signal:lifecycle.signal});
window.addEventListener("beforeunload",e=>{if(sync?.dirty&&!sync.halted){e.preventDefault();e.returnValue=""}},{signal:lifecycle.signal});
function goTo(url){const target=new URL(url,location.href);if(target.origin===location.origin&&window.SchaakMusicPlayer?.supportsPageLeave)window.SchaakMusicPlayer.navigate(target.href);else location.assign(target.href)}
function prepareLeave(){
 if(leaving)return leaving;
 leaving=(async()=>{
  if(pendingBoard||reviewBusy||advancing||loading||resuming||inputInProgress){warning("Wacht even tot de huidige handeling klaar is en probeer opnieuw.");return false}
  if(sync?.halted)return confirm("De laatste wijzigingen zijn niet bevestigd. Toch verder navigeren?");
  if(state?.active&&!finished)pauseTraining();
  if(!sync||await flush())return true;
  warning("Voortgang kon niet worden opgeslagen. Probeer opnieuw.");
  return false;
 })().finally(()=>{leaving=null});
 return leaving;
}
window.addEventListener("schaak:beforepageleave",event=>event.detail.waitUntil(prepareLeave()),{signal:lifecycle.signal});
for(const link of document.querySelectorAll("[data-beta-exit]"))link.addEventListener("click",async e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
 e.preventDefault();
 if(new URL(link.href,location.href).origin===location.origin&&window.SchaakMusicPlayer?.supportsPageLeave){goTo(link.href);return}
 if(await prepareLeave())goTo(link.href);
},{signal:lifecycle.signal});
$("reset").onclick=async()=>{if(freeMode||syncBlocked()||!confirm("Alle Woodpecker-voortgang van dit account wissen? Dit kan niet worden teruggedraaid."))return;
 cancelAuto();stopClock();locked=true;$("reset").disabled=true;
 if(!await flush())return;state=null;save();if(await flush()){try{sessionStorage.removeItem(completionKey())}catch{}location.reload()}
};
document.addEventListener("visibilitychange",()=>{
 if(document.hidden){cancelAuto();if(state?.active&&!finished){
  if(freeMode){stopClock();pendingAttempt=null;if(inputInProgress&&!pendingBoard)board?.cancelMoveInput?.();inputInProgress=false}
  else pauseTraining();
 }}else if(freeMode){if(state?.active&&!finished&&!isPaused())startClock();else if(finished)scheduleAuto()}
 else maybeShowCompletion()
},{signal:lifecycle.signal});
function cleanup(){if(stopped)return;cancelAuto();cancelAnimationFrame(resizeFrame);stopClock();if(state?.active&&!finished)state.active.paused=true;stopped=true;if(state)save();clearInterval(interval);lifecycle.abort();audioContext?.close().catch(()=>{});checkDisplay?.dispose();board?.destroy()}
window.addEventListener("pagehide",()=>{window.addEventListener("pageshow",e=>{if(e.persisted&&stopped)location.reload()},{once:true});cleanup()},{once:true,signal:lifecycle.signal});window.addEventListener("schaak:beforepagechange",cleanup,{once:true,signal:lifecycle.signal});
try{
 const session=await api("session");
 if(stopped)throw Error("page_left");
 account=session.user;
 if(!account?.id)throw Error("Geen geldig account");
 if(!session.courses?.some(c=>c.id==="woodpecker"))throw Object.assign(Error("Je hebt geen toegang tot Woodpecker."),{status:403});
 const progress=freeMode?null:await api("courses/woodpecker/progress");
 if(stopped)throw Error("page_left");
 if(!freeMode&&(progress.accountId!==account.id||progress.version!==VERSION||!Number.isSafeInteger(progress.revision)||progress.revision<0))throw Error("Account of voortgangsservice niet compatibel. Log opnieuw in of probeer later.");
 const manifest=await api("courses/woodpecker/manifest");
 if(stopped)throw Error("page_left");
 if(manifest.version!==VERSION||manifest.count!==1150)throw Error("Onverwachte cursusversie");
 bank=await api("courses/woodpecker/bank");
 if(stopped)throw Error("page_left");
 if(!Array.isArray(bank)||bank.length!==manifest.count)throw Error("Opgavenbestand ongeldig");
 ids=bank.map(p=>p.id);byId=new Map(bank.map(p=>[p.id,p]));
 if(byId.size!==ids.length)throw Error("Dubbele opgaven");
 if(freeMode){
  freeNavigator=createFreeNavigator(bank,freeKey,params.get("opgave"));
  state=createFreeState([freeNavigator.first],localDay());$("randomSwitch").hidden=false;$("randomMode").checked=false;
  const back="./inhoud.html?categorie="+encodeURIComponent(freeKey);
  $("trainingTitle").textContent="Vrije training";document.title="Vrije training | Schaakkanaal";
  $("trainingSubtitle").textContent=categoryName(freeKey);$("trainingBack").href=back;$("trainingBack").textContent="← Bekijk inhoud";$("trainingBrand").href=back;$("trainingBrand").setAttribute("aria-label","Terug naar de opgavenbibliotheek");$("trainingStats").hidden=true;
  $("daySimulator").hidden=true;$("metrics").hidden=true;$("dailyProgress").hidden=true;$("freeDoneLink").href=back;
  $("sessionNote").textContent="Vrije training telt niet mee voor je cursus.";$("syncStatus").textContent="Vrije sessie · niet opgeslagen";$("betaLoading").hidden=true;
 }else{
 const stored=progress.state;
 if(stored&&(!valid(stored,ids)||!Number.isInteger(stored.simDay)||!Number.isInteger(stored.simStartDay)||stored.simDay<stored.simStartDay))throw Error("Opgeslagen voortgang niet compatibel. Er is niets gewist.");
 sync=new ProgressSync({accountId:account.id,revision:progress.revision,state:stored,send:payload=>api("courses/woodpecker/progress",payload),report:reportSync});
 $("daySimulator").hidden=account.role!=="admin";
 $("betaLoading").hidden=true;reportSync("saved");
 if(stored){state=stored;if(state.active)state.active.paused=true;state.simDay=Math.max(state.simDay,localDay());save()}
 }
 await render();
 if(stopped)throw Error("page_left");
 let seconds=0;
 interval=setInterval(()=>{
  if(syncBlocked()||!state||document.hidden)return;
  if(!freeMode&&localDay()>state.simDay&&!pendingBoard&&!replaying&&!reviewBusy&&!advancing&&!loading){
   if(state.active&&!finished)pauseTraining();
   state.simDay=localDay();save();
   if(!finished||!$("dailyGoalPanel").hidden)render().catch(e=>warning(e.message));else metrics();
   return;
  }
  if(state.active&&!finished&&!isPaused()){renderTimer();if(!freeMode&&++seconds%15===0)save()}
  else if(!freeMode&&state.phase==="rest"&&trainingDay()>=state.restUntil&&!finished)render().catch(e=>warning(e.message));
 },1000)
}catch(e){
 if(!stopped){$("betaLoading").hidden=true;$("welcome").hidden=true;$("active").hidden=true;
 warning(e.status===401?"Log eerst in via Mijn account.":e.status===403?"Dit account heeft geen toegang tot Woodpecker.":"Training kon niet worden geladen: "+e.message);
 $("syncStatus").textContent="Niet verbonden";$("reloadBeta").hidden=false}
}



}
