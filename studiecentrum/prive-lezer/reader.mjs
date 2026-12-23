import {Chess} from "/assets/engines/libraries/chessjs/chess-1-beta-8.js";
const API="https://api.schaakkanaal.nl/study/v1/private-reader";
const $=id=>document.getElementById(id);
let book=null, page=0, active=null, ply=0, flipped=false, game=null, request=0, resumePage=0;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const error=msg=>{$("reader").hidden=true;$("status").hidden=false;$("status").textContent=msg;};
function clear(){request++;book=null;active=null;game=null;$("reader").hidden=true;$("text").replaceChildren();$("board").replaceChildren();$("line").replaceChildren();$("title").textContent="";$("author").textContent="";$("game").textContent="";$("turn").textContent="";$("page").replaceChildren();}
function transform(data){
 if(data.schema!==1||typeof data.title!=="string"||typeof data.author!=="string"||!Array.isArray(data.pages)||!data.pages.length||!data.lines||!data.diagrams)throw Error("Invalid schema");
 for(const [id,line] of Object.entries(data.lines)){
  const g=new Chess(line.fen);line.positions=[g.fen()];line.san=[];
  for(const token of line.moves){const m=g.move(token.replace(/[!?]+$/,""));if(!m)throw Error("Invalid move");line.positions.push(g.fen());line.san.push(m.san);}
 }
 for(const d of Object.values(data.diagrams)){const line=data.lines[d.line];if(!line||!line.positions[d.ply])throw Error("Invalid diagram");}
 return data;
}
function draw(){
 if(!active)return;const data=book.lines[active];game=new Chess(data.positions[ply]);
 const board=$("board");board.replaceChildren();let files="abcdefgh",ranks="87654321";
 if(flipped){files=[...files].reverse().join("");ranks=[...ranks].reverse().join("");}
 for(const [ri,r] of [...ranks].entries())for(const [fi,f] of [...files].entries()){
  const square=f+r,piece=game.get(square),s=el("div",undefined,"square "+((ri+fi)%2?"dark":"light"));s.setAttribute("aria-label",square+(piece?" "+piece.color+" "+piece.type:""));
  if(piece){const img=el("img");img.src="/pieces/png/signature/"+piece.color+piece.type+".png";img.alt="";s.append(img);}
  if(ri===7)s.append(el("span",f,"coord"));if(fi===0)s.append(el("span",r,"coord rank"));board.append(s);
 }
 $("game").textContent=data.title;$("turn").textContent=(game.turn()==="w"?"Wit":"Zwart")+" aan zet · "+game.fen().split(" ")[5];
 $("first").disabled=$("back").disabled=ply===0;$("next").disabled=$("last").disabled=ply===data.moves.length;
 $("line").replaceChildren(...data.moves.map((m,i)=>moveButton(active,i,true)));
 document.querySelectorAll("button.move").forEach(b=>b.classList.toggle("active",b.dataset.line===active&&Number(b.dataset.ply)===ply));
}
function choose(line,p){if(!book?.lines[line])return;active=line;ply=Math.min(Math.max(0,p),book.lines[line].moves.length);draw();}
function moveButton(id,i,small=false){
 const l=book.lines[id],parts=l.positions[i].split(" "),num=parts[5],label=num+(parts[1]==="b"?"… ":". ")+l.moves[i];
 const b=el("button",label,"move");b.type="button";b.dataset.line=id;b.dataset.ply=String(i+1);b.onclick=()=>choose(id,i+1);if(small&&active===id&&ply===i+1)b.classList.add("active");return b;
}
function textBlock(text,tag="p"){
 const p=el(tag);let from=0;const pat=/\{\{([\w-]+)(?::(\d+):(\d+))?\}\}/g;for(const m of text.matchAll(pat)){
  p.append(document.createTextNode(text.slice(from,m.index)));from=m.index+m[0].length;
  if(m[2]!==undefined){const l=book.lines[m[1]],start=Number(m[2]),end=Number(m[3]);if(!l||start>=end||end>l.moves.length)throw Error("Invalid reference");for(let i=start;i<end;i++){p.append(moveButton(m[1],i));p.append(document.createTextNode(" "));}}
  else{const d=book.diagrams[m[1]];if(!d)throw Error("Invalid reference");const b=el("button",undefined,"diagram");b.type="button";const mini=el("span",undefined,"mini-board");const g=new Chess(d.fen||book.lines[d.line].positions[d.ply]);for(const [r,rank] of [..."87654321"].entries())for(const [f,file] of [..."abcdefgh"].entries()){const square=file+rank,cell=el("span",undefined,"mini-square "+((r+f)%2?"dark":"light"));const piece=g.get(square);if(piece){const img=el("img");img.src="/pieces/png/signature/"+piece.color+piece.type+".png";img.alt="";cell.append(img)}mini.append(cell)}b.append(mini,el("span",d.label,"diagram-label"));b.onclick=()=>choose(d.line,d.ply);p.append(b);}
 }
 p.append(document.createTextNode(text.slice(from)));return p;
}
function showPage(n){page=Math.max(0,Math.min(n,book.pages.length-1));resumePage=page;const p=book.pages[page];$("page").value=String(page);
 $("text").replaceChildren(...p.blocks.map(b=>textBlock(b.text,b.type==="heading"?"h2":b.type==="subheading"?"h3":"p")));
 for(const id of ["prev-page","bottom-prev"])$(id).disabled=page===0;for(const id of ["next-page","bottom-next"])$(id).disabled=page===book.pages.length-1;
 const d=book.diagrams[p.diagram];if(d)choose(d.line,d.ply);window.scrollTo(0,0);
}
async function load(){clear();const n=request;error("Toegang controleren…");
 try{const r=await fetch(API,{credentials:"include",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
  if(n!==request)return;if(r.status===401||r.status===403){error("Deze persoonlijke lezer is uitsluitend toegankelijk voor het bevoegde account.");return}
  if(!r.ok)throw Error("Unavailable");const data=await r.json();if(n!==request)return;book=transform(data);
  $("title").textContent=book.title;$("author").textContent=book.author;
  $("page").replaceChildren(...book.pages.map((p,i)=>{const o=el("option","Pagina "+p.number);o.value=String(i);return o}));showPage(resumePage);$("status").hidden=true;$("reader").hidden=false;
 }catch(e){if(n===request){clear();error("De persoonlijke lezer is nog niet beschikbaar.")}}
}
$("page").onchange=()=>showPage(Number($("page").value));for(const id of ["prev-page","bottom-prev"])$(id).onclick=()=>showPage(page-1);for(const id of ["next-page","bottom-next"])$(id).onclick=()=>showPage(page+1);
$("first").onclick=$("reset").onclick=()=>choose(active,0);$("back").onclick=()=>choose(active,ply-1);$("next").onclick=()=>choose(active,ply+1);$("last").onclick=()=>choose(active,book.lines[active].moves.length);$("flip").onclick=()=>{flipped=!flipped;draw()};
document.addEventListener("keydown",e=>{if(!book||["SELECT","BUTTON","INPUT","TEXTAREA"].includes(document.activeElement?.tagName))return;if(e.key==="ArrowLeft")choose(active,ply-1);if(e.key==="ArrowRight")choose(active,ply+1);});
window.addEventListener("pagehide",clear);window.addEventListener("pageshow",e=>{if(e.persisted)load()});document.addEventListener("visibilitychange",()=>{if(document.hidden)clear();else load()});
try{const channel=new BroadcastChannel("schaakkanaal-account");channel.onmessage=e=>{if(e.data==="logout"){clear();error("Je bent uitgelogd.")}}}catch{}
load();
