import {createMinimalSounds,soundEventForMove} from "./minimal-sounds.mjs?v=1";
import {Chessboard,COLOR,INPUT_EVENT_TYPE,BORDER_TYPE} from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/Chessboard.js";
import {Chess} from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import {mountBoardPicker} from "/board-style-picker.js?v=11";
import {create,localDay,dayLabel,tick,currentId,record,summary,valid,TARGETS} from "./schedule.mjs?v=0.2.0";
import {categories,matching} from "./categories.mjs?v=0.1.6";
const params=new URLSearchParams(location.search),freeKey=params.get("vrij"),freeMode=freeKey!==null;
const $=id=>document.getElementById(id),root=$("woodpecker-root"),key="schaakkanaal.woodpecker.preview20.sim.v2";
const lifecycle=new AbortController();let board,game,puzzle,state=null,locked=true,finished=false,replaying=false,interval,clockAt=0,stopped=false,bank,byId,ids,saveWarning=false,resuming=false,advancing=false;
const storage=(k,fallback)=>{try{return localStorage.getItem(k)||fallback}catch{return fallback}};
const prefKey="schaakkanaal.woodpecker.ui.v1";
let prefs={size:100,focusSize:100,speed:false,volume:30,success:true};
try{const p=JSON.parse(storage(prefKey,"{}"));if(p&&typeof p==="object")prefs={...prefs,...p}}catch{}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
prefs.size=clamp(Number(prefs.size)||100,55,100);prefs.focusSize=clamp(Number(prefs.focusSize)||100,55,100);
prefs.volume=Number.isFinite(Number(prefs.volume))?clamp(Number(prefs.volume),0,100):30;
prefs.speed=prefs.speed===true;prefs.success=prefs.success!==false;
function savePrefs(){try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{}}
let focus=false, autoTimer=0, reviewPly=1, reviewBusy=false, loading=false, audioContext, minimalSounds, resizeFrame=0, dragStart=null, inputInProgress=false;
function resizeBoard(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{if(!inputInProgress&&!stopped&&board)board.view?.handleResize?.()})}
function applySize(value,remember=true){const size=clamp(Number(value)||100,55,100);root.style.setProperty("--board-scale",String(size/100));$("boardSize").value=size;if(remember){prefs[focus?"focusSize":"size"]=size;savePrefs()}resizeBoard()}
function setFocus(on){if(on&&$("training").hidden)return;focus=on;root.classList.toggle("focus-mode",on);$("focusToggle").setAttribute("aria-pressed",String(on));$("focusToggle").hidden=on;$("focusExit").hidden=!on;$("focusProgress").hidden=!on;closeBoardSettings();applySize(prefs[on?"focusSize":"size"],false);if(on)window.scrollTo({top:0,behavior:"instant"})}
$("focusToggle").onclick=()=>setFocus(true);$("focusExit").onclick=()=>setFocus(false);
$("boardSize").oninput=e=>applySize(e.target.value);$("resetSize").onclick=()=>applySize(100);
const handle=$("resizeHandle");
handle.addEventListener("pointerdown",e=>{if(e.button!==0)return;e.preventDefault();handle.setPointerCapture(e.pointerId);dragStart={x:e.clientX,y:e.clientY,size:Number($("boardSize").value),width:$("board-wrap").getBoundingClientRect().width};});
handle.addEventListener("pointermove",e=>{if(!dragStart||!handle.hasPointerCapture(e.pointerId))return;const delta=(e.clientX-dragStart.x+e.clientY-dragStart.y)/2;applySize(Math.round(dragStart.size+delta*dragStart.size/dragStart.width))});
for(const event of ["pointerup","pointercancel","lostpointercapture"])handle.addEventListener(event,()=>{dragStart=null});
window.addEventListener("resize",resizeBoard,{signal:lifecycle.signal});
applySize(prefs.size,false);
$("speedMode").checked=prefs.speed;$("speedMode").onchange=()=>{prefs.speed=$("speedMode").checked;savePrefs();cancelAuto()};
$("moveVolume").value=prefs.volume;$("volumeValue").textContent=prefs.volume+"%";
$("moveVolume").oninput=e=>{prefs.volume=Number(e.target.value);$("volumeValue").textContent=prefs.volume+"%";savePrefs();minimalSounds?.setVolume(prefs.volume)};
$("successSound").checked=prefs.success;$("successSound").onchange=()=>{prefs.success=$("successSound").checked;savePrefs()};
function audioAllowed(){return prefs.volume>0&&!document.hidden&&!isPaused()&&!stopped}
function moveSound(move,g){
 if(!audioAllowed())return;
 try{
  unlockSound();
  if(!audioContext)return;
  const event=soundEventForMove(move,g.isCheck());
  const play=()=>{if(!audioAllowed()||audioContext.state!=="running")return;minimalSounds??=createMinimalSounds(audioContext);minimalSounds.play(event,prefs.volume)};
  if(audioContext.state==="running")play();else audioContext.resume().then(play).catch(()=>{});
 }catch{}
}
function unlockSound(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC&&(prefs.success||prefs.volume>0)){audioContext??=new AC();if(audioContext.state==="suspended")audioContext.resume().catch(()=>{})}}catch{}}
function successTone(){if(!prefs.success||document.hidden||!audioContext||audioContext.state!=="running")return;try{const t=audioContext.currentTime;for(const [i,hz] of [660,880].entries()){const o=audioContext.createOscillator(),g=audioContext.createGain(),start=t+i*.085;o.type="sine";o.frequency.value=hz;g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(.045,start+.025);g.gain.exponentialRampToValueAtTime(.0001,start+.18);o.connect(g);g.connect(audioContext.destination);o.start(start);o.stop(start+.19)}}catch{}}
root.addEventListener("pointerdown",unlockSound,{signal:lifecycle.signal});root.addEventListener("keydown",unlockSound,{signal:lifecycle.signal});
function cancelAuto(){clearTimeout(autoTimer);autoTimer=0}
function dailyGoalReached(){if(freeMode||state.phase!=="train")return false;const m=summary(state,trainingDay());return m.goal!==null&&m.today>=m.goal}
function scheduleAuto(){cancelAuto();if(!prefs.speed||!finished||!lastCorrect||!currentId(state)||dailyGoalReached()||document.hidden||replaying||reviewBusy)return;autoTimer=setTimeout(()=>{autoTimer=0;if(!document.hidden&&!pendingBoard&&!replaying&&!reviewBusy&&finished&&!advancing&&prefs.speed)goNext()},550)}
let lastCorrect=false;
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
async function render(){cancelAuto();if(!state){$("welcome").hidden=false;$("active").hidden=true;$("reset").hidden=true;return}
 $("welcome").hidden=true;$("active").hidden=false;$("reset").hidden=freeMode;
 if(!freeMode&&tick(state,trainingDay()))save();
 metrics();const exhausted=state.phase==="train"&&!currentId(state);$("bankExhausted").hidden=!exhausted;$("training").hidden=state.phase!=="train"||exhausted;$("rest").hidden=state.phase!=="rest";$("completed").hidden=state.phase!=="done";
 if($("training").hidden&&focus)setFocus(false);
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
document.addEventListener("keydown",event=>{if(event.key==="Escape"){if(!$("settings").hidden){event.preventDefault();closeBoardSettings()}else if(focus&&!event.target.closest?.(".sgp,.sk-picker")){event.preventDefault();setFocus(false)}}},{signal:lifecycle.signal});

function makeGame(p,step){const g=new Chess(p.fen);for(let i=0;i<step;i++)uci(g,p.moves[i]);return g}
async function loadPuzzle(){const id=currentId(state);if(!id)throw Error("Geen volgende opgave");puzzle=byId.get(id);if(!puzzle)throw Error("Opgave ontbreekt");locked=true;finished=false;replaying=false;lastCorrect=false;reviewPly=1;
 if(!state.active||state.active.id!==id||state.active.step>=puzzle.moves.length||state.active.step%2!==1){state.active={id,step:1,wrong:false,seconds:0,paused:document.hidden};save()}
 game=makeGame(puzzle,state.active.step);const orientation=game.turn()==="w"?COLOR.white:COLOR.black;
 if(!board){board=new Chessboard($("board"),{position:isPaused()?EMPTY_BOARD:game.fen(),orientation,assetsUrl:"https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/assets/",style:{borderType:BORDER_TYPE.frame,showCoordinates:true,pieces:{file:location.origin+"/pieces/png/"+pieces.value+".svg"}}});board.enableMoveInput(handleMove)}
 else{await board.setOrientation(orientation);await board.setPosition(isPaused()?EMPTY_BOARD:game.fen(),false)}
 $("puzzleNumber").textContent="Opgave "+(state.results.length+1)+" van "+state.set.length;
 $("focusProgress").textContent=freeMode?$("puzzleNumber").textContent:"Cyclus "+state.cycle+" / "+TARGETS.length+" · "+$("puzzleNumber").textContent;
 $("turn").textContent=game.turn()==="w"?"Wit aan zet":"Zwart aan zet";
 $("next").hidden=true;$("solution").hidden=false;$("solution").disabled=false;$("replay").hidden=true;$("solutionReview").hidden=true;$("solutionLine").hidden=true;$("source").hidden=true;
 feedback("Vind de beste zet.");$("timer").textContent=secondsText(state.active.seconds);locked=isPaused();applyPauseUI();startClock();resizeBoard();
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

function syncBoard(replySound){setTimeout(async()=>{if(stopped)return;try{await board.setPosition(isPaused()?EMPTY_BOARD:game.fen(),false);if(replySound)moveSound(replySound,game)}catch(e){warning("Het bord kon niet worden bijgewerkt.")}finally{pendingBoard=false;locked=finished||isPaused();$("next").disabled=false;$("replay").disabled=false;updateReviewControls();resizeBoard();scheduleAuto()}},180)}
let pendingAttempt=null;
function handleMove(e){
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
   state.active.wrong=true;accountClock();save();feedback("Dat is niet de oplossing van deze opgave. Probeer opnieuw.","bad");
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
function solutionText(p){const g=makeGame(p,1),san=[];for(let i=1;i<p.moves.length;i++)san.push(uci(g,p.moves[i]).san);return san.join(" · ")}
function complete(revealed){stopClock();const active=state.active;finished=true;locked=true;const correct=!active.wrong&&!revealed;const elapsed=active.seconds;lastCorrect=correct;if(!revealed)successTone();
 record(state,{id:puzzle.id,correct,seconds:elapsed},trainingDay());save();metrics();applyPauseUI();
 feedback(revealed?"Bekijk de oplossing en onthoud het patroon.":correct?"Uitstekend! Opgave in één keer goed.":"Goed opgelost. Blijf het patroon trainen.",revealed?"":"good");
 $("timer").textContent=secondsText(elapsed);$("solution").hidden=true;$("next").hidden=false;$("next").textContent=state.phase==="train"&&currentId(state)?"Volgende opgave →":"Bekijk je resultaat →";$("source").href=puzzle.url;$("source").hidden=false;$("replay").hidden=false;$("solutionLine").textContent=solutionText(puzzle);$("solutionLine").hidden=false;$("solutionReview").hidden=false;
 reviewPly=revealed?1:puzzle.moves.length;updateReviewControls();
 const names=categories.filter(c=>c[0]!=="all"&&c[2].some(t=>puzzle.themes?.includes(t))).map(c=>c[1]);
 $("motif").textContent=names.length?"Motief: "+names.join(" · "):"";$("motif").hidden=!names.length;
 const context=puzzle.context||((puzzle.themes||[]).includes("masterVsMaster")?"Uit een partij tussen titelhouders.":(puzzle.themes||[]).includes("master")?"Uit een partij met een titelhouder.":"");
 $("puzzleContext").textContent=typeof context==="string"?context:"";$("puzzleContext").hidden=!$("puzzleContext").textContent;
 if(dailyGoalReached())feedback((revealed?"Oplossing bekeken.":correct?"In één keer goed!":"Goed opgelost.")+" Je dagdoel is bereikt. Je kunt verder oefenen of stoppen.",revealed?"":"good");
}
function updateReviewControls(){
 const busy=pendingBoard||replaying||reviewBusy;
 $("prevMove").disabled=busy||reviewPly<=1;$("nextMove").disabled=busy||reviewPly>=puzzle?.moves.length;
 $("reviewStep").textContent="Zet "+Math.max(0,reviewPly-1)+" / "+Math.max(0,(puzzle?.moves.length||1)-1);
}
async function showReview(ply){if(!finished||replaying||pendingBoard||reviewBusy||stopped)return;cancelAuto();reviewBusy=true;updateReviewControls();$("next").disabled=true;$("replay").disabled=true;
 try{reviewPly=clamp(ply,1,puzzle.moves.length);await board.setPosition(makeGame(puzzle,reviewPly).fen(),false)}
 catch(e){warning("De variant kon niet worden getoond.")}
 finally{reviewBusy=false;$("next").disabled=false;$("replay").disabled=false;updateReviewControls()}
}
$("prevMove").onclick=()=>showReview(reviewPly-1);$("nextMove").onclick=()=>showReview(reviewPly+1);
async function replay(){if(replaying||stopped||pendingBoard||reviewBusy)return;cancelAuto();locked=true;replaying=true;$("next").disabled=true;$("replay").disabled=true;updateReviewControls();
 try{const playback=makeGame(puzzle,1);reviewPly=1;await board.setPosition(playback.fen(),false);updateReviewControls();for(let i=1;i<puzzle.moves.length;i++){await new Promise(r=>setTimeout(r,450));if(stopped||document.hidden)return;uci(playback,puzzle.moves[i]);reviewPly=i+1;await board.setPosition(playback.fen(),true);updateReviewControls()}}
 catch(e){warning("De variant kon niet worden afgespeeld.")}
 finally{replaying=false;$("next").disabled=false;$("replay").disabled=false;updateReviewControls()}
}
$("solution").onclick=async()=>{if(locked||isPaused()||finished)return;state.active.wrong=true;complete(true);await replay()};$("replay").onclick=replay;
async function goNext(){if(replaying||pendingBoard||advancing||reviewBusy||loading||!finished)return;cancelAuto();loading=true;$("next").disabled=true;try{await render()}catch(e){warning("Training kon niet verdergaan: "+e.message)}finally{loading=false;$("next").disabled=false}}
$("next").onclick=goNext;
$("solutionReview").addEventListener("pointerdown",cancelAuto);
document.addEventListener("keydown",e=>{if(e.defaultPrevented||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!e.target||e.target.closest("button,input,select,textarea,a,[contenteditable=true],.sgp,.sk-picker")||$("training").hidden)return;
 if(e.key.toLowerCase()==="f"){e.preventDefault();setFocus(!focus)}
 else if(e.key==="Escape"&&focus&&$("settings").hidden){setFocus(false)}
 else if(e.code==="Space"&&!finished){e.preventDefault();isPaused()?resumeTraining():pauseTraining()}
 else if(e.key==="Enter"&&!$("next").hidden){e.preventDefault();goNext()}
 else if(finished&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();showReview(reviewPly+(e.key==="ArrowLeft"?-1:1))}
},{signal:lifecycle.signal});
async function advanceTestDay(endFirst=false){
 if(!state||advancing||replaying||pendingBoard||resuming||reviewBusy||loading||state.phase==="done")return;cancelAuto();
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
document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAuto();if(state?.active&&!finished)pauseTraining();}},{signal:lifecycle.signal});
function cleanup(){if(stopped)return;cancelAuto();cancelAnimationFrame(resizeFrame);stopClock();if(state?.active&&!finished)state.active.paused=true;stopped=true;if(state)save();clearInterval(interval);lifecycle.abort();audioContext?.close().catch(()=>{});board?.destroy()}
window.addEventListener("pagehide",cleanup,{once:true});window.addEventListener("pageshow",e=>{if(e.persisted&&stopped)location.reload()});window.addEventListener("schaak:beforepagechange",cleanup,{once:true});
try{const response=await fetch(freeMode?"./puzzles.json?v=0.1.6":"./puzzles-preview-20.json?v=0.1.4",{signal:lifecycle.signal});if(!response.ok)throw Error("Opgaven niet beschikbaar");bank=await response.json();if(freeMode){bank=matching(bank,freeKey);const selected=params.get("opgave");if(selected){bank=bank.filter(p=>p.id===selected)}}ids=bank.map(p=>p.id);byId=new Map(bank.map(p=>[p.id,p]));if(!ids.length||byId.size!==ids.length||(!freeMode&&ids.length!==20))throw Error("Opgavenbestand ongeldig");if(freeMode){const day=localDay();state=create(ids,day);state.simStartDay=day;state.simDay=day;$("daySimulator").hidden=true;$("metrics").hidden=true;$("courseResults").hidden=true;$("trainingSubtitle").textContent="Vrije training · "+categories.find(c=>c[0]===freeKey)[1];$("sessionNote").textContent="Vrij oefenen heeft geen invloed op je Woodpecker-voortgang.";$("woodpecker-root").querySelectorAll(".topbar a").forEach(a=>a.href="./inhoud.html?categorie="+encodeURIComponent(freeKey));$("woodpecker-root").querySelector(".heading>a").textContent="← Bekijk inhoud"}const raw=freeMode?"":storage(key,"");if(raw){const parsed=JSON.parse(raw);if(!valid(parsed,ids)||!Number.isInteger(parsed.simDay)||!Number.isInteger(parsed.simStartDay)||parsed.simDay<parsed.simStartDay){warning("De opgeslagen voortgang is niet compatibel met deze proefversie. Reset de training om opnieuw te beginnen.");$("reset").hidden=false;throw Error("Ongeldige opgeslagen voortgang")}state=parsed}await render();let seconds=0;interval=setInterval(()=>{if(state?.active&&!finished&&!isPaused()&&!document.hidden){renderTimer();if(++seconds%5===0)save()}else if(state?.phase==="rest"&&!document.hidden&&trainingDay()>=state.restUntil&&!finished)render().catch(e=>warning(e.message))},1000)}catch(e){if(!stopped){warning("Training kon niet worden geladen: "+e.message);$("reset").hidden=freeMode||!storage(key,"")}}
