/*
 * Schaakkanaal shared move-input preference.
 * Adapter for cm-chessboard 8.15.8. The native combined mode is unchanged.
 * The only private-library hooks are the two VisualMoveInput pointer handlers
 * and the existing ChessboardView callback bridge, covered by browser tests.
 */
import {Chessboard as NativeChessboard, COLOR, INPUT_EVENT_TYPE, BORDER_TYPE} from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/Chessboard.js";
export {COLOR, INPUT_EVENT_TYPE, BORDER_TYPE};

export const MOVE_MODE_KEY="schaakkanaal-board-move-mode";
export const MOVE_MODE_EVENT="schaak:board-move-mode";
const modes=new Set(["drag","both","click"]);
let memoryMode="both";
export function getBoardMoveMode(){try{const saved=localStorage.getItem(MOVE_MODE_KEY);if(modes.has(saved))return saved;}catch{}return memoryMode;}
export function setBoardMoveMode(value){if(!modes.has(value))return;memoryMode=value;try{localStorage.setItem(MOVE_MODE_KEY,value)}catch{}window.dispatchEvent(new CustomEvent(MOVE_MODE_EVENT,{detail:{mode:value}}));}
function onModeChange(callback,signal){
 window.addEventListener(MOVE_MODE_EVENT,()=>callback(getBoardMoveMode()),{signal});
 window.addEventListener("storage",e=>{if(e.key===MOVE_MODE_KEY||e.key===null){if(!modes.has(e.newValue))memoryMode="both";callback(getBoardMoveMode());}},{signal});
}
const words={nl:["Manier van zetten","Stukken slepen","Klikken en slepen","Klikken"],en:["Move input","Drag pieces","Click and drag","Click"]};
export function mountBoardMoveSettings(settings,signal){
 if(!settings||settings.querySelector("[data-sk-move-mode]"))return;
 const controller=new AbortController(),life=controller.signal;
 const label=document.createElement("label"),select=document.createElement("select");
 label.htmlFor=select.id="boardMoveMode";
 label.setAttribute("data-no-translate","");select.setAttribute("data-no-translate","");select.setAttribute("data-sk-move-mode","");
 for(const mode of ["drag","both","click"]){const option=document.createElement("option");option.value=mode;select.append(option);}
 function translate(){const text=words[document.documentElement.lang.toLowerCase().startsWith("en")?"en":"nl"];label.textContent=text[0];[...select.options].forEach((option,i)=>option.textContent=text[i+1]);}
 // Keep the sound control at the top in training/study menus, where it is
 // mounted separately. Leave the existing sound and shadow rows untouched.
 const soundRow=settings.querySelector("#studySoundToggle")?.closest("label")||settings.querySelector(".volume-setting");
 if(soundRow?.parentElement===settings)settings.prepend(soundRow);
 // Place the move mode after the sound-set selector, before coordinates
 // or any training-specific options/status.
 const anchor=settings.querySelector('label[for="coordinateMode"]')||settings.querySelector("#successSound")?.closest("label")||settings.querySelector("#styleStatus")||settings.querySelector("#settingsStatus");
 settings.insertBefore(label,anchor||null);settings.insertBefore(select,anchor||null);translate();select.value=getBoardMoveMode();
 select.addEventListener("change",()=>setBoardMoveMode(select.value),{signal:life});
 onModeChange(value=>{select.value=value},life);
 const observer=new MutationObserver(translate);observer.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
 window.addEventListener("schaak:languagechange",translate,{signal:life});
 const cleanup=()=>{controller.abort();observer.disconnect();};
 signal?.addEventListener("abort",cleanup,{once:true});
 window.addEventListener("schaak:beforepagechange",cleanup,{once:true,signal:life});
}

const texturedPalettes={wood2:["#e3cfad","#8c714d"],maple:["#eccea3","#a66b40"],maple2:["#eccea3","#a66b40"],canvas:["#dce2eb","#63758d"],"green-plastic":["#e4edcf","#527e46"],"ice-classic":["#e3eff4","#709db5"],"ice-soft":["#e5e9ec","#9db6c2"],"walnut-deluxe":["#eadabc","#795435"],"smoked-oak":["#d2bb9a","#80694f"],"natural-wood":["#f0d7b3","#b48d62"],emerald:["#e3e5d6","#548574"],slate:["#d9dcdf","#858e97"],botanical:["#eee8d7","#9ba88a"],ruby:["#f0dfd6","#b36b70"],"royal-blue":["#e5e2d5","#647fa9"]};
const ns="http://www.w3.org/2000/svg";
export function paintMoveSelection(element,square,klass="sk-click-selection"){
 const old=element.querySelector("."+klass);
 if(!square||!(/^[a-h][1-8]$/).test(square)){old?.remove();return;}
 const field=element.querySelector('.board .square[data-square="'+square+'"]');
 if(!field){old?.remove();return;}
 const themeElement=element.closest('[class*="theme-"]');
 const theme=[...(themeElement?.classList||[])].find(c=>c.startsWith("theme-"))?.slice(6);
 const otherClass=field.classList.contains("white")?"black":"white";
 const other=element.querySelector(".board .square."+otherClass);
 let color=other?getComputedStyle(other).fill:"#bd946d";
 const palette=texturedPalettes[theme];
 if(palette)color=palette[otherClass==="black"?1:0];
 if(color.startsWith("url"))color=otherClass==="black"?"#8b7359":"#f0e2c7";
 const attrs={x:field.getAttribute("x"),y:field.getAttribute("y"),width:field.getAttribute("width"),height:field.getAttribute("height"),fill:color,"fill-opacity":".3","pointer-events":"none","aria-hidden":"true","data-selected":square};
 if(old&&Object.entries(attrs).every(([k,v])=>old.getAttribute(k)===String(v)))return;
 const mark=old??document.createElementNS(ns,"rect");mark.setAttribute("class",klass);
 for(const [k,v] of Object.entries(attrs))mark.setAttribute(k,v);
 if(!old)field.after(mark);
}
const threshold=4;
const inputEnabled=(board,color)=>board.state&&(color==="w"?board.state.inputWhiteEnabled:board.state.inputBlackEnabled);
class MoveModeController{
 constructor(board,canSelect){
  this.board=board;this.context=board.context;this.canSelect=canSelect;this.mode=getBoardMoveMode();this.selected=null;this.gesture=null;this.life=new AbortController();const signal=this.life.signal;
  const visual=board.view.visualMoveInput, nativeDown=visual.onPointerDown, nativeUp=visual.onPointerUp;
  // Do not change the default native click/drag interaction at all.
  visual.onPointerDown=function(e){if(board.moveModeController?.mode==="click")return;return nativeDown.call(this,e);};
  visual.onPointerUp=function(e){
   if(board.moveModeController?.mode==="drag"&&this.moveInputState==="pieceClickedThreshold"){
    // Same cancellation/reset path used by cm-chessboard; a tap cannot arm clickTo.
    this.moveInputCanceledCallback(this.fromSquare,null,"dragOnlyTap");
    this.setMoveInputState("reset");return;
   }
   return nativeUp.call(this,e);
  };
  this.applyVisualMode();
  onModeChange(value=>{
   if(value===this.mode)return;
   this.clear();board.cancelMoveInput();this.mode=value;this.applyVisualMode();
  },signal);
  this.context.addEventListener("pointerdown",e=>this.down(e),{signal});
  window.addEventListener("pointermove",e=>this.move(e),{signal});
  window.addEventListener("pointerup",e=>this.up(e),{signal});
  window.addEventListener("pointercancel",()=>{this.gesture=null;},{signal});
  window.addEventListener("blur",()=>{this.gesture=null;this.clear();},{signal});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)this.clear();},{signal});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")this.clear();},{signal});
  this.observer=new MutationObserver(()=>{if(this.selected)this.refresh();});
  this.observer.observe(this.context,{childList:true,subtree:true});
  // Themes are applied to the wrapper, outside of the actual SVG.
  const wrapper=this.context.parentElement;
  this.themeObserver=new MutationObserver(()=>this.refresh());
  if(wrapper)this.themeObserver.observe(wrapper,{attributes:true,attributeFilter:["class"]});
 }
 applyVisualMode(){
  this.context.classList.toggle("sk-click-only",this.mode==="click");
  this.context.dataset.moveMode=this.mode;
  // touch-action only on the interactive board, not the surrounding page.
  if(this.mode==="click"){this.oldTouchAction=this.context.style.touchAction;this.context.style.touchAction="none";}
  else if(this.oldTouchAction!==undefined){this.context.style.touchAction=this.oldTouchAction;this.oldTouchAction=undefined;}
 }
 eligible(square){
  if(!this.board.state||!square||this.board.isPromotionDialogShown?.())return false;
  const piece=this.board.getPiece(square);
  if(!piece||!inputEnabled(this.board,piece[0]))return false;
  return this.canSelect?!!this.canSelect(square):true;
 }
 clear(){this.selected=null;this.gesture=null;this.refresh();}
 refresh(){paintMoveSelection(this.context,this.mode==="click"?this.selected:null);}
 squareAt(x,y){const square=document.elementFromPoint(x,y)?.closest?.("[data-square]");return square&&this.context.contains(square)?square.getAttribute("data-square"):null;}
 down(e){
  if(this.mode!=="click"||e.button!==0||!e.isPrimary||!this.board.isMoveInputEnabled()||this.board.isPromotionDialogShown?.())return;
  const square=this.squareAt(e.clientX,e.clientY);if(!square)return;
  this.gesture={id:e.pointerId,x:e.clientX,y:e.clientY,square,moved:false};
 }
 move(e){const g=this.gesture;if(g&&g.id===e.pointerId&&(Math.abs(e.clientX-g.x)>threshold||Math.abs(e.clientY-g.y)>threshold))g.moved=true;}
 up(e){
  const g=this.gesture;if(!g||g.id!==e.pointerId)return;this.gesture=null;
  if(this.mode!=="click"||!this.board.isMoveInputEnabled()||this.board.isPromotionDialogShown?.())return;
  const square=this.squareAt(e.clientX,e.clientY);
  if(g.moved||square!==g.square||Math.abs(e.clientX-g.x)>threshold||Math.abs(e.clientY-g.y)>threshold)return;
  this.tap(square);
 }
 tap(square){
  if(this.selected&&!this.eligible(this.selected))this.clear();
  if(square===this.selected){this.clear();return;}
  if(this.eligible(square)){this.selected=square;this.refresh();return;}
  const from=this.selected;if(!from||!square)return;
  const b=this.board,v=b.view;
  // The actual attempt uses exactly the page's native validation/finished
  // callbacks. In particular Woodpecker must receive finish(false) for a
  // *legal but incorrect* answer, and promotion stays in its own dialog.
  let legal=false,started=false;
  try{
   started=!!v.moveInputStartedCallback(from);
   if(started)legal=!!v.validateMoveInputCallback(from,square);
   if(legal){
    this.clear();
    const animate=b.state.moveInputAnimate!==false;
    b.movePiece(from,square,animate).catch(error=>console.error("Board move:",error));
   }
  }finally{
   // Native finish is a microtask after the board model has moved.
   queueMicrotask(()=>{if(b.state&&b.view)v.moveInputFinishedCallback(from,square,legal);});
  }
 }
 destroy(){
  this.clear();this.life.abort();this.observer.disconnect();this.themeObserver.disconnect();
  this.context.classList.remove("sk-click-only");delete this.context.dataset.moveMode;
  if(this.oldTouchAction!==undefined)this.context.style.touchAction=this.oldTouchAction;
 }
}
export class Chessboard extends NativeChessboard{
 constructor(element,props={}){
  const {moveModeCanSelect,...boardProps}=props;
  super(element,boardProps);
  this.moveModeController=new MoveModeController(this,moveModeCanSelect);
 }
 // Existing analysis resize controls call resize(); 8.15.8 exposes the view resize method.
 resize(){this.view?.handleResize?.();}
 setPosition(...args){this.moveModeController?.clear();return super.setPosition(...args);}
 setPiece(...args){this.moveModeController?.clear();return super.setPiece(...args);}
 setOrientation(...args){this.moveModeController?.clear();return super.setOrientation(...args);}
 disableMoveInput(){this.moveModeController?.clear();return super.disableMoveInput();}
 cancelMoveInput(){this.moveModeController?.clear();return super.cancelMoveInput();}
 destroy(){this.moveModeController?.destroy();this.moveModeController=null;return super.destroy();}
}
