import { INITIAL_FEN,validatePosition,practiceMessage } from "/practice-position.js?v=1";
const squareNames=Array.from({length:64},(_,i)=>"abcdefgh"[i%8]+(8-Math.floor(i/8)));
const letters="PNBRQKpnbrqk";
const names={P:["Witte pion","White pawn"],N:["Wit paard","White knight"],B:["Witte loper","White bishop"],R:["Witte toren","White rook"],Q:["Witte dame","White queen"],K:["Witte koning","White king"],p:["Zwarte pion","Black pawn"],n:["Zwart paard","Black knight"],b:["Zwarte loper","Black bishop"],r:["Zwarte toren","Black rook"],q:["Zwarte dame","Black queen"],k:["Zwarte koning","Black king"]};
const label=(p)=>names[p]?.[document.documentElement.lang==="en"?1:0]||"";
const sprite=p=>{const svg=document.createElementNS("http://www.w3.org/2000/svg","svg"),use=document.createElementNS(svg.namespaceURI,"use");svg.setAttribute("viewBox","0 0 40 40");svg.setAttribute("aria-hidden","true");use.setAttribute("href","/pieces/png/cburnett.svg#"+(p===p.toUpperCase()?"w":"b")+p.toLowerCase());svg.append(use);return svg};
export function mountPositionEditor({getFen,onApply,onPractice}){
 const dialog=document.getElementById("positionEditor");
 const $=id=>dialog.querySelector("#"+id), board=$("editorBoard"), palette=$("editorPalette"), turn=$("editorTurn"), error=$("editorError");
 const castles=Array.from(dialog.querySelectorAll("[data-castle]"));
 let map=new Map(),tool=null,origin=null,ep="-",half="0",full="1",original=INITIAL_FEN;
 function setFen(fen){
  const [placement,side,rights,e,h,f]=fen.split(" ");map=new Map();let i=0;
  for(const char of placement.replaceAll("/","")){if(/[1-8]/.test(char))i+=Number(char);else map.set(squareNames[i++],char);}
  turn.value=side;for(const c of castles)c.checked=rights.includes(c.dataset.castle);
  ep=e;half=h;full=f;origin=null;tool=null;render();
 }
 function fen(){
  const rows=[];for(let rank=8;rank>0;rank--){let row="",empty=0;for(const f of "abcdefgh"){const p=map.get(f+rank);if(p){if(empty)row+=empty;empty=0;row+=p}else empty++;}if(empty)row+=empty;rows.push(row);}
  return rows.join("/")+" "+turn.value+" "+(castles.filter(c=>c.checked).map(c=>c.dataset.castle).join("")||"-")+" "+ep+" "+half+" "+full;
 }
 function changed(){ep="-";half="0";full="1";for(const c of castles){const [k,r,king,rook]=({K:["e1","h1","K","R"],Q:["e1","a1","K","R"],k:["e8","h8","k","r"],q:["e8","a8","k","r"]})[c.dataset.castle];if(map.get(k)!==king||map.get(r)!==rook)c.checked=false;}render()}
 function place(s,p){if(p==="erase")map.delete(s);else if(letters.includes(p))map.set(s,p);origin=null;changed()}
 function move(from,to){const p=map.get(from);if(p&&from!==to){map.delete(from);map.set(to,p);changed()}origin=null;render()}
 function render(){
  const keyboardFocus=document.activeElement?.dataset.square;
  for(const b of board.children){const p=map.get(b.dataset.square);b.replaceChildren();if(p)b.append(sprite(p));b.setAttribute("aria-label",b.dataset.square+(p?" · "+label(p):""));b.draggable=!!p;b.classList.toggle("selected",origin===b.dataset.square);if(keyboardFocus===b.dataset.square)b.focus({preventScroll:true});}
  for(const b of palette.children)b.setAttribute("aria-pressed",String(b.dataset.tool===tool));
  error.textContent="";
 }
 for(const s of squareNames){
  const b=document.createElement("button");b.type="button";b.dataset.square=s;b.className=(("abcdefgh".indexOf(s[0])+Number(s[1]))%2?"dark":"light");
  b.onclick=()=>{if(tool){place(s,tool);return;}if(origin){if(origin===s){origin=null;render()}else move(origin,s);}else if(map.has(s)){origin=s;render()}};
  b.oncontextmenu=e=>{e.preventDefault();place(s,"erase")};
  b.ondragstart=e=>{if(!map.has(s)){e.preventDefault();return;}e.dataTransfer.setData("text/plain","square:"+s)};
  b.ondragover=e=>e.preventDefault();
  b.ondrop=e=>{e.preventDefault();const d=e.dataTransfer.getData("text/plain");if(/^square:[a-h][1-8]$/.test(d))move(d.slice(7),s);else if(/^piece:[PNBRQKpnbrqk]$/.test(d))place(s,d.slice(6));};
  board.append(b);
 }
 for(const p of [...letters,"erase"]){
  const b=document.createElement("button");b.type="button";b.dataset.tool=p;b.setAttribute("aria-label",p==="erase"?"Wissen":label(p));b.title=p==="erase"?"Wissen":label(p);
  if(p==="erase")b.textContent="×";else {b.append(sprite(p));b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData("text/plain","piece:"+p);}
  b.onclick=()=>{tool=tool===p?null:p;origin=null;render()};palette.append(b);
 }
 $("editorClear").onclick=()=>setFen("8/8/8/8/8/8/8/8 w - - 0 1");$("editorInitial").onclick=()=>setFen(INITIAL_FEN);$("editorCurrent").onclick=()=>setFen(original);
 turn.onchange=()=>{ep="-";half="0";full="1";error.textContent=""};for(const c of castles)c.onchange=()=>error.textContent="";
 function finish(practice){
  try{const c=validatePosition(fen(),{playable:practice});const result=c.fen({forceEnpassantSquare:true});if(practice){onPractice(result);dialog.close()}else {onApply(result);dialog.close()}}
  catch(e){error.textContent=practiceMessage(e.message);}
 }
 $("editorApply").onclick=()=>finish(false);$("editorPractice").onclick=()=>finish(true);$("editorCancel").onclick=()=>dialog.close();
 return {open(){original=getFen();setFen(original);for(const b of palette.children){const p=b.dataset.tool;if(p!=="erase"){b.title=label(p);b.setAttribute("aria-label",label(p))}}dialog.showModal();}};
}
