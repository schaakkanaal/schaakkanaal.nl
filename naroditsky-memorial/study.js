import {openPractice,practiceMessage,validatePosition} from "/practice-position.js?v=1";
import {Chessboard,COLOR,INPUT_EVENT_TYPE,BORDER_TYPE, mountBoardMoveSettings } from "/board-move-mode.mjs?v=2";
import {Chess} from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import {RightClickAnnotator} from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/right-click-annotator/RightClickAnnotator.js";
import {Markers,MARKER_TYPE} from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/markers/Markers.js";
import {mountBoardPicker} from "/board-style-picker.js?v=12-memorial";
const page=window.memorialPage;
if(page&&!page.signal.aborted&&page.token===new URL(import.meta.url).searchParams.get("spa")){
const $=id=>document.getElementById(id);
const signal=page.signal;
// The first verified game remains available if the library cannot be downloaded.
const demo={"id":"61454432179","title":"Danya – rockyMcmarley (598 – 433)","series":"Top Theory","rating":433,"danyaColor":"white","opening":"Nimzowitsch Defense","eco":"B00","pgn":"[Event \"Live Chess\"]\n[Site \"Chess.com\"]\n[Date \"2022.11.06\"]\n[Round \"-\"]\n[White \"FrankfurtAirport\"]\n[Black \"rockyMcmarley\"]\n[Result \"1-0\"]\n[ECO \"B00\"]\n[ECOUrl \"https://www.chess.com/openings/Nimzowitsch-Defense-2.d4-e6-3.Nf3\"]\n[WhiteElo \"598\"]\n[BlackElo \"433\"]\n[TimeControl \"900+10\"]\n[Link \"https://www.chess.com/game/live/61454432179\"]\n\n1. e4 e6 2. d4 Nc6 3. Nf3 d6 4. Nc3 Nf6 5. Bd3 h6 6. O-O b6 7. d5 exd5 8. exd5 Nb4 9. Bb5+ Bd7 10. Bxd7+ Qxd7 11. a3 Na6 12. Qe2+ Be7 13. Qxa6 b5 14. Qxb5 c6 15. Qxc6 Rc8 16. Qxd7+ Kxd7 17. Be3 Rc7 18. Nd4 Rb8 19. Rab1 Rc5 20. Nc6 Rxd5 21. Nxb8+ Ke6 22. Nxd5 Kxd5 23. Bxa7 Ke6 24. Rfe1+ Ne4 25. Rxe4+ Kf6 26. Nd7+ Kf5 27. Rxe7 Kg6 28. b4 d5 29. b5 f5 30. b6 d4 31. b7 f4 32. b8=Q Kg5 33. Qe5+ Kg4 34. Rxg7+ Kh4 35. Qxf4+ Kh5 36. Qg4# 1-0\n","gameUrl":"https://www.chess.com/game/live/61454432179","videoId":"J4WzTSR3hmo","start":10};
let game=new Chess(), positions=[], moves=[], ply=0, orientation=COLOR.white, worker=null, ready=false, running=false, searching=false, pending=null, activeFen=null;
const saved=(k,d)=>{try{return localStorage.getItem(k)||d}catch{return d}};
const theme=$("theme"),pieces=$("pieceSet");theme.value=saved("schaakkanaal-board-theme","classic-wood");if(!theme.value)theme.value="classic-wood";pieces.value=saved("schaakkanaal-board-pieces","cburnett");if(!pieces.value)pieces.value="cburnett";
const board=new Chessboard($("board"),{
    moveModeCanSelect:square=>mode!=="motif"&&game.get(square)?.color===game.turn(),
position:game.fen(),assetsUrl:"https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/assets/",style:{borderType:BORDER_TYPE.frame,showCoordinates:true,pieces:{file:location.origin+"/pieces/png/"+pieces.value+".svg"}},extensions:[{class:Markers},{class:RightClickAnnotator}]});
function applyTheme(){ $("board-wrap").className="board theme-"+theme.value;try{localStorage.setItem("schaakkanaal-board-theme",theme.value)}catch{}}
applyTheme();theme.onchange=applyTheme;let pieceRequest=0,activePieces=pieces.value;
async function choosePieces(){const n=++pieceRequest,v=pieces.value,url=location.origin+"/pieces/png/"+v+".svg";try{const response=await fetch(url,{signal});if(!response.ok)throw Error("HTTP "+response.status);const svg=await response.text();const parsed=new DOMParser().parseFromString(svg,"image/svg+xml");if(parsed.querySelector("parsererror")||!["wk","bk","wp","bp","wn","bn","wb","bb","wr","br","wq","bq"].every(id=>parsed.getElementById(id)))throw Error("Ongeldige stukset");if(signal.aborted||n!==pieceRequest)return;const cache=document.getElementById("cm-chessboard-sprite");if(!cache)throw Error("Sprite-cache ontbreekt");cache.innerHTML=svg;board.props.style.pieces.file=url;board.view.redrawPieces();activePieces=v;try{localStorage.setItem("schaakkanaal-board-pieces",v)}catch{}}catch(e){if(!signal.aborted&&n===pieceRequest){pieces.value=activePieces;$("styleStatus").textContent=e.message;}}}
pieces.onchange=choosePieces;$("boardSettingsToggle").onclick=()=>{$("boardSettingsPopover").hidden=!$("boardSettingsPopover").hidden;};

signal.addEventListener("abort",()=>{running=false;worker?.terminate();worker=null;board.destroy?.();},{once:true});
mountBoardMoveSettings($("boardSettingsPopover"),signal);
mountBoardPicker({settings:$("boardSettingsPopover"),theme,pieces,signal,onChoose:async(select)=>{if(select===pieces)await choosePieces();else applyTheme();}});
let selectedEntry=null;
function load(entry,withVideo=true){selectedEntry=entry;const source=new Chess();source.loadPgn(entry.pgn);moves=source.history({verbose:true});positions=[moves[0]?.before||source.fen(),...moves.map(m=>m.after)];orientation=entry.danyaColor==="black"?COLOR.black:COLOR.white;board.setOrientation(orientation);$("evalFill").parentElement.classList.toggle("flipped",orientation===COLOR.black);$("gameTitle").textContent=entry.title;$("video").replaceChildren();$("youtubeLink").hidden=true;const videoNote=$("videoStartNote");if(videoNote)videoNote.hidden=!(entry.videoId&&entry.start===null);const original=$("sourceGameLink");if(original){original.hidden=!entry.gameUrl;if(entry.gameUrl)original.href=entry.gameUrl;}if(withVideo&&entry.videoId&&/^[\w-]{11}$/.test(entry.videoId)){const frame=document.createElement("iframe");frame.src="https://www.youtube-nocookie.com/embed/"+entry.videoId+"?start="+(entry.start||0);frame.title="Originele YouTube-video";frame.allowFullscreen=true;frame.allow="fullscreen; encrypted-media; picture-in-picture";frame.style.cssText="width:100%;height:100%;border:0";$("video").style.padding="0";$("video").append(frame);$("youtubeLink").href="https://www.youtube.com/watch?v="+entry.videoId+(entry.start===null?"":"&t="+entry.start+"s");$("youtubeLink").hidden=false;}else{$("video").style.padding="20px";$("video").textContent=entry.videoId?"Partij naspelen · gebruik de navigatie onder het bord.":"Voor deze partij is nog geen betrouwbare videokoppeling beschikbaar. De volledige partij is wel naspeelbaar.";if(entry.videoId){const play=document.createElement("button");play.textContent="▶ Video bekijken";play.onclick=()=>{const n=studyPly;load(entry,true);studyPly=Math.min(n,positions.length-1);navigate(0);};$("video").append(play);}}show(0);studyHistory=positions.slice();studyPly=0;}
function show(n){ply=Math.max(0,Math.min(n,positions.length-1));game.load(positions[ply]);board.setPosition(game.fen());renderMoves();analyse();}
function renderMoves(){$("moves").replaceChildren();moves.forEach((m,i)=>{const b=document.createElement("button");b.textContent=(i%2===0?(Math.floor(i/2)+1)+". ":"")+m.san;b.className=i+1===ply?"active":"";b.onclick=()=>{studyHistory=positions.slice();studyPly=i+1;navigate(0);};$("moves").append(b);});}
function handleMove(e){if(mode==="motif")return false;if(e.type===INPUT_EVENT_TYPE.moveInputStarted)return game.get(e.square)?.color===game.turn();if(e.type===INPUT_EVENT_TYPE.validateMoveInput){try{game.move({from:e.squareFrom,to:e.squareTo,promotion:"q"});recordPosition();analyse();if(mode==="search")renderLibrary();return true;}catch{return false;}}return true;}
board.enableMoveInput(handleMove);
$("first").onclick=()=>show(0);$("prev").onclick=()=>show(ply-1);$("next").onclick=()=>show(ply+1);$("last").onclick=()=>show(positions.length-1);$("reset").onclick=()=>{studyHistory=positions.slice();studyPly=ply;navigate(0);};$("flip").onclick=()=>{orientation=orientation===COLOR.white?COLOR.black:COLOR.white;board.setOrientation(orientation);$("evalFill").parentElement.classList.toggle("flipped",orientation===COLOR.black);};
function send(s){worker?.postMessage(s);}
function analyse(){if(mode==="motif"||!running||!ready)return;pending=game.fen();if(searching){send("stop");return;}startPending();}
function startPending(){if(mode==="motif"||!pending||!running)return;activeFen=pending;pending=null;searching=true;send("position fen "+activeFen);send("go depth 14");}
$("engine").onclick=()=>{if(running){running=false;worker?.terminate();worker=null;ready=false;searching=false;pending=null;$("engine").setAttribute("aria-pressed","false");$("engine").textContent="Uit";$("engineLine").textContent="Engine gestopt";return;}try{worker=new Worker("/analyse/stockfish-18-lite-single.js");running=true;$("engine").setAttribute("aria-pressed","true");$("engine").textContent="Aan";$("engineLine").textContent="Stockfish wordt gestart…";worker.onerror=()=>{$("engineLine").textContent="Engine kon niet starten.";};worker.onmessage=e=>{for(const line of String(e.data).split("\n")){if(line==="uciok"){send("setoption name MultiPV value 3");send("setoption name Threads value 1");send("isready");}if(line==="readyok"){ready=true;analyse();}if(line.startsWith("bestmove")){searching=false;startPending();}if(mode!=="motif"&&!pending&&activeFen===game.fen()&&line.startsWith("info ")){const s=line.match(/score (cp|mate) (-?\d+)/),pv=line.match(/ pv (.+)/);const rank=Number(line.match(/multipv (\d+)/)?.[1]||1);if(s&&rank===1){const v=Number(s[2])*(game.turn()==="w"?1:-1);$("score").textContent=s[1]==="mate"?"M"+v:(v>0?"+":"")+(v/100).toFixed(2);$("evalNumber").textContent=$("score").textContent;$("evalFill").style.height=(s[1]==="mate"?(v>0?100:0):100/(1+Math.exp(-v/220)))+"%";}if(pv&&s){const v=Number(s[2])*(game.turn()==="w"?1:-1);const label=s[1]==="mate"?"M"+v:(v>0?"+":"")+(v/100).toFixed(2);let row=$("pv"+rank);if(!row){$("engineLine").replaceChildren();for(let i=1;i<=3;i++){const el=document.createElement("div");el.id="pv"+i;el.className="pv-row";$("engineLine").append(el);}row=$("pv"+rank);}const temp=new Chess(activeFen);const san=[];for(const u of pv[1].split(" ").slice(0,8)){try{san.push(temp.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san)}catch{break}}if(row){const n=document.createElement("span"),score=document.createElement("strong"),line=document.createElement("span");n.className="pv-rank";n.textContent=rank;score.className="pv-score";score.textContent=label;line.textContent=san.join(" ");row.replaceChildren(n,score,line);}}}}};send("uci");}catch(e){$("engineLine").textContent="Engine niet beschikbaar.";running=false;}};
let mode="search", lastSearchMode="search", searchFen=new Chess().fen(), studyFen=null; let searchHistory=[searchFen], searchPly=0, studyHistory=[], studyPly=0;
const controls=document.createElement("div");controls.className="toolbar mode-switch";controls.innerHTML='<button id="searchMode">Zoekmodus</button><button id="motifMode">Motief zoeken</button><button id="studyMode">Studiemodus</button>';
$("board").closest(".board-row").before(controls);
// A motif is a partial board pattern, not a legal chess position.
const motifPieces=new Map();
let motifPiece="N";
const motifModeActive=()=>mode==="motif";
const motifFilterActive=()=>mode==="motif"||(mode==="study"&&lastSearchMode==="motif");
const squareIndex=square=>(8-Number(square[1]))*8+square.charCodeAt(0)-97;
function flatPosition(fen){return fen.split(" ")[0].replace(/\//g,"").replace(/[1-8]/g,n=>".".repeat(Number(n)));}
function motifFen(){const ranks=[];for(let rank=8;rank>=1;rank--){let row="";for(const file of "abcdefgh")row+=motifPieces.get(file+rank)||".";ranks.push(row.replace(/\.+/g,empty=>String(empty.length)));}return ranks.join("/");}
function showMotif(){board.setPosition(motifFen());}
function editMotif(square){if(!/^[a-h][1-8]$/.test(square))return;if(motifPiece===null||motifPieces.get(square)===motifPiece)motifPieces.delete(square);else motifPieces.set(square,motifPiece);showMotif();renderLibrary();}
function toggleMotifInput(active){
  if(active){board.disableMoveInput();board.removeArrows();board.removeMarkers();pending=null;if(searching)send("stop");$("engine").disabled=true;$("engineLine").textContent="Motief zoeken gebruikt geen engine."; $("score").textContent="—";}
  else{board.enableMoveInput(handleMove);$("engine").disabled=false;$("engineLine").textContent=running?"Stockfish analyseert…":"Engine gestopt";}
}
function updateMode(){
 const motif=motifModeActive(),study=mode==="study";more.hidden=motif;downloadPgn.hidden=openAnalysis.hidden=!study||!selectedEntry;downloadPgn.style.display=openAnalysis.style.display=study&&selectedEntry?'':'none';if(more.hidden)more.open=false;
 fenImport.hidden=mode!=="search";if(fenImport.hidden&&fenDialog.open)fenDialog.close();
 $("searchMode").setAttribute("aria-pressed",String(mode==="search"));$("motifMode").setAttribute("aria-pressed",String(motif));$("studyMode").setAttribute("aria-pressed",String(study));
 $("findPosition").hidden=!study;$("followVideo").hidden=!study||$("followVideo").disabled;$("reset").hidden=!study||studyHistory.length===positions.length&&studyHistory.every((fen,i)=>fen===positions[i]);
 bottom.hidden=motif;actions.hidden=motif;motifTools.hidden=!motif;$("motifColor").hidden=!motifFilterActive();$("engine").disabled=motif;document.querySelector(".engine-off-hint").textContent=motif?"Open een passende partij om de engine te gebruiken.":"Zet de engine aan voor live evaluatie en de drie beste zetten.";document.querySelector(".eval").classList.toggle("motif-inactive",motif);$("board").classList.toggle("motif-editing",motif);
 document.querySelector(".position-hint").textContent=motif?"Plaats de gewenste stukken; alle andere velden zijn vrij.":mode==="search"?"Speel zetten of importeer een FEN om partijen met deze stelling te vinden.":"Speel de partij na of onderzoek zelf varianten.";
 $("gameTitle").textContent=motif?"Motief zoeken · gedeeltelijke stelling":mode==="search"?"Zoekmodus · vrije bordstelling":(selectedEntry||demo).title;
}
function switchMode(next,find=false){
 if(next===mode)return;
 const wasMotif=motifModeActive();
 if(mode==="search")searchFen=game.fen();
 else if(mode==="study"){studyFen=game.fen();if(find){searchFen=studyFen;searchHistory=[searchFen];searchPly=0;}}
 mode=next;if(next!=="study")lastSearchMode=next;
 if(wasMotif)toggleMotifInput(false);
 if(next==="motif"){toggleMotifInput(true);showMotif();}
 else if(next==="study"&&!studyFen){load(demo,true);studyFen=game.fen();}
 else{game.load(next==="search"?searchFen:studyFen);board.setPosition(game.fen());analyse();}
 updateMode();renderLibrary();updateNav();
}
const bottom=$("reset").parentElement;
const exportsRow=document.createElement("div");exportsRow.className="export-menu";const more=document.createElement("details");more.className="board-more";more.innerHTML="<summary>⋯ Meer</summary>";more.append(exportsRow);
const downloadPgn=document.createElement("button");downloadPgn.textContent="↓ PGN downloaden";
const openAnalysis=document.createElement("button");openAnalysis.textContent="↗ Open in SchaakAnalyse";
const practiceButton=document.createElement("button");practiceButton.type="button";practiceButton.textContent="♟ Oefen tegen bot";practiceButton.onclick=()=>{if(mode==="motif")return;try{openPractice(game.fen(),"memorial")}catch(error){alert(practiceMessage(error.message));}};
exportsRow.append(downloadPgn,openAnalysis,practiceButton);more.hidden=true;
downloadPgn.onclick=()=>{if(!selectedEntry)return;const url=URL.createObjectURL(new Blob([selectedEntry.pgn],{type:"application/x-chess-pgn"}));const a=document.createElement("a");a.href=url;a.download="naroditsky-"+selectedEntry.title.replace(/[^a-z0-9]+/gi,"-")+".pgn";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
openAnalysis.onclick=()=>{if(!selectedEntry)return;try{sessionStorage.setItem("schaakkanaal-analysis-pgn",selectedEntry.pgn);if(window.SchaakMusicPlayer)window.SchaakMusicPlayer.navigate("/analyse/");else location.href="/analyse/";}catch{alert(window.memorialI18n?.t("Partijoverdracht niet beschikbaar. Download de PGN en open deze in SchaakAnalyse.")||"Partijoverdracht niet beschikbaar. Download de PGN en open deze in SchaakAnalyse.");}};
const find=document.createElement("button");find.id="findPosition";find.textContent="Zoek deze stelling";bottom.append(find);
const follow=document.createElement("button");follow.id="followVideo";follow.textContent="Volg video";follow.disabled=true;follow.title="Beschikbaar zodra betrouwbare videotimestamps zijn gekoppeld";bottom.append(follow);
$("searchMode").onclick=()=>switchMode("search");$("motifMode").onclick=()=>switchMode("motif");$("studyMode").onclick=()=>switchMode("study");$("findPosition").onclick=()=>switchMode("search",true);
const resetSearch=document.createElement("button");resetSearch.textContent="Reset bord";bottom.prepend(resetSearch);resetSearch.onclick=()=>{if(mode==="search"){game.reset();searchFen=game.fen();searchHistory=[searchFen];searchPly=0;board.setPosition(game.fen());analyse();renderLibrary();updateNav();}else show(0);};
const key=fen=>fen.split(" ").slice(0,4).join(" ");
const library=[demo], positionIndex=new Map();
const knownGames=new Set([demo.id]);
let libraryStatus="loading", rejectedGames=0, failedSeries=[];
function indexEntry(entry){const c=new Chess();c.loadPgn(entry.pgn);const history=c.history({verbose:true});entry.moveCount=Math.ceil(history.length/2);const fens=[history[0]?.before||c.fen(),...history.map(m=>m.after)];entry.motifPositions=fens.map(flatPosition);const seen=new Set();fens.forEach((fen,ply)=>{const k=key(fen);if(seen.has(k))return;seen.add(k);if(!positionIndex.has(k))positionIndex.set(k,[]);positionIndex.get(k).push({entry,ply});});}
indexEntry(demo);
let visibleLimit=40, lastFilterKey="";
function renderLibrary(){const list=$("gameList");list.replaceChildren();const q=$("search").value.toLowerCase().trim(),s=$("series").value,r=$("rating").value;const motif=motifFilterActive(),color=$("motifColor").value,pattern=Array.from(motifPieces.entries(),([sq,piece])=>[squareIndex(sq),piece]).sort((a,b)=>a[0]-b[0]);const positionKey=motif?JSON.stringify([pattern,color]):key(mode==="search"?game.fen():searchFen),filterKey=JSON.stringify([q,s,r,motif,positionKey]);if(filterKey!==lastFilterKey){lastFilterKey=filterKey;visibleLimit=40;}const passes=e=>[e.title,e.series,e.opening,e.eco].join(" ").toLowerCase().includes(q)&&(!s||s===e.series)&&(r===""||(e.rating>=Number(r)&&(Number(r)===2000||e.rating<(Number(r)===0?1000:Number(r)+500))));let matches;if(motif){matches=[];if(pattern.length){for(const entry of library){if(!passes(entry)||(color&&entry.danyaColor!==color))continue;const ply=entry.motifPositions.findIndex(flat=>pattern.every(([index,piece])=>flat[index]===piece));if(ply!==-1)matches.push({entry,ply});}}}else matches=(positionIndex.get(positionKey)||[]).filter(({entry})=>passes(entry));const count=document.createElement("p");count.className="result-count";count.textContent=matches.length+" passende "+(matches.length===1?"partij":"partijen")+" · "+library.length+" totaal"+(libraryStatus==="loading"?" · laden…":"");list.append(count);if(libraryStatus==="error"||rejectedGames){const notice=document.createElement("p");notice.className="muted";notice.textContent=libraryStatus==="error"?"Niet geladen: "+failedSeries.join(", ")+". Vernieuw de pagina om opnieuw te proberen.":rejectedGames+" partijen konden niet worden geladen.";list.append(notice);}if(!matches.length&&libraryStatus!=="loading"){const empty=document.createElement("p");empty.textContent=motif&&!pattern.length?"Plaats minimaal één stuk op het bord om te zoeken.":motif?"Geen partijen met dit motief en deze filters.":"Geen partijen bij deze stelling en filters.";list.append(empty);}for(const {entry,ply:match} of matches.slice(0,visibleLimit)){const b=document.createElement("button");b.type="button";b.style.cssText="width:100%;text-align:left;white-space:normal;";b.className="game-card";const img=document.createElement("img");if(entry.videoId)img.src="https://i.ytimg.com/vi/"+entry.videoId+"/mqdefault.jpg";img.alt="";img.loading="lazy";img.onerror=()=>{img.style.visibility="hidden"};const details=document.createElement("span");const title=document.createElement("strong");title.textContent=entry.opening;const meta=document.createElement("small");meta.textContent=entry.title;const series=document.createElement("small");series.textContent=entry.series+" · "+(motif?(match===0?"beginstelling":"motief na zet "+Math.ceil(match/2)+(match%2?" wit":" zwart")):entry.moveCount+" zetten")+" · "+(entry.videoId?(entry.start===null?"▶ Video vanaf begin":"▶ Bekijk partij"):"Partij zonder video");details.append(title,meta,series);if(entry.videoId)b.append(img);b.append(details);b.onclick=()=>{if(mode==="search")searchFen=game.fen();const wasMotif=motifModeActive();if(mode!=="study")lastSearchMode=mode;mode="study";if(wasMotif)toggleMotifInput(false);load(entry,true);show(match);studyFen=game.fen();studyHistory=positions.slice();studyPly=match;updateMode();updateNav();};list.append(b);}if(matches.length>visibleLimit){const more=document.createElement("button");more.textContent="Meer partijen tonen";more.onclick=()=>{visibleLimit+=40;renderLibrary()};list.append(more);}}
for(const id of ["search","series","rating","motifColor"])$(id).addEventListener("input",renderLibrary);
$("studyMode").onclick=()=>{if(mode!=="study")switchMode("study");};
const navCount=document.createElement("span");navCount.className="nav-count";navCount.setAttribute("aria-label","Halve zetten");$("prev").after(navCount);
bottom.classList.add("board-nav");
const actions=document.createElement("div");actions.className="board-actions";bottom.after(actions);
for(const [el,label,icon] of [[resetSearch,"Reset bord","↺"],[find,"Zoek deze stelling","⌕"],[follow,"Volg video","▷"],[$("reset"),"Terug naar partij","↩"]]){el.textContent=icon;el.title=label;el.setAttribute("aria-label",label);actions.append(el);}
const fenImport=document.createElement("button");
fenImport.type="button";fenImport.id="fenImport";fenImport.textContent="FEN importeren";fenImport.hidden=true;fenImport.setAttribute("aria-haspopup","dialog");
const fenDialog=document.createElement("dialog");fenDialog.id="fenDialog";fenDialog.setAttribute("aria-labelledby","fenDialogTitle");
fenDialog.innerHTML='<form id="fenForm"><h3 id="fenDialogTitle">FEN importeren</h3><label for="fenInput">Plak een FEN-stelling</label><input id="fenInput" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200" required autofocus><p id="fenError" role="alert"></p><div class="fen-dialog-actions"><button type="button" id="fenCancel">Annuleren</button><button type="submit" class="fen-load">Stelling laden</button></div></form>';
actions.append(fenImport,more);actions.after(fenDialog);
const fenInput=$("fenInput"),fenError=$("fenError");
fenInput.setAttribute("aria-describedby","fenError");
function clearFenError(){fenError.textContent="";fenInput.removeAttribute("aria-invalid");}
fenInput.addEventListener("input",clearFenError);
fenImport.onclick=()=>{if(mode!=="search")return;more.open=false;fenInput.value="";clearFenError();fenDialog.showModal();fenInput.focus();};
$("fenCancel").onclick=()=>fenDialog.close();
$("fenForm").onsubmit=e=>{
 e.preventDefault();if(mode!=="search"){fenDialog.close();return;}
 let fen=fenInput.value.trim().replace(/\s+/g," ");
 if(fen.split(" ").length===4)fen+=" 0 1";
 let imported;
 try{imported=validatePosition(fen);}catch(error){fenError.textContent=practiceMessage(error.message);fenInput.setAttribute("aria-invalid","true");fenInput.focus();return;}
 searchHistory=[imported.fen()];searchPly=0;
 board.removeArrows();board.removeMarkers();
 navigate(0);fenDialog.close();
};
signal.addEventListener("abort",()=>{if(fenDialog.open)fenDialog.close();},{once:true});
const motifTools=$("motifTools");
const palette=$("motifPalette");
const pieceNames={K:"Witte koning",Q:"Witte dame",R:"Witte toren",B:"Witte loper",N:"Wit paard",P:"Witte pion",k:"Zwarte koning",q:"Zwarte dame",r:"Zwarte toren",b:"Zwarte loper",n:"Zwart paard",p:"Zwarte pion"};
const pieceSymbols={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
function chooseMotifPiece(piece){motifPiece=piece;for(const button of palette.querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.piece===piece));$("motifErase").setAttribute("aria-pressed",String(piece===null));}
for(const piece of "KQRBNPkqrbnp"){const button=document.createElement("button");button.type="button";button.dataset.piece=piece;button.textContent=pieceSymbols[piece];button.title=pieceNames[piece];button.setAttribute("aria-label",pieceNames[piece]);button.onclick=()=>chooseMotifPiece(piece);palette.append(button);}
$("motifErase").onclick=()=>chooseMotifPiece(null);$("motifClear").onclick=()=>{motifPieces.clear();showMotif();renderLibrary();};chooseMotifPiece("N");
for(const [id,label] of [["first","Beginstelling"],["prev","Vorige zet"],["next","Volgende zet"],["last","Laatste zet"]]){$(id).title=label;$(id).setAttribute("aria-label",label);}
document.addEventListener("pointerdown",e=>{if(!more.contains(e.target))more.open=false;},{signal});
document.addEventListener("keydown",e=>{if(e.key==="Escape")more.open=false;},{signal});
updateMode();renderLibrary();

function closeSettings(){ $("boardSettingsPopover").hidden=true; }
document.addEventListener("pointerdown",e=>{if(!e.target.closest(".board-tools,.sk-picker"))closeSettings();},{capture:true,signal});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSettings();},{signal});
window.addEventListener("blur",()=>{if(document.activeElement?.tagName==="IFRAME")closeSettings();},{signal});

let rightPress=null;const boardElement=$("board");
boardElement.addEventListener("contextmenu",e=>e.preventDefault());
boardElement.addEventListener("mousedown",e=>{if(e.button!==2||mode==="motif")return;const square=e.target.closest?.("[data-square]")?.getAttribute("data-square");rightPress=square?{x:e.clientX,y:e.clientY,square}:null;});
boardElement.addEventListener("mouseup",e=>{if(e.button!==2||!rightPress||mode==="motif")return;const p=rightPress;rightPress=null;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>5||e.target.closest?.("[data-square]")?.getAttribute("data-square")!==p.square)return;if(board.getMarkers(MARKER_TYPE.square,p.square).length)board.removeMarkers(MARKER_TYPE.square,p.square);else board.addMarker(MARKER_TYPE.square,p.square);});
boardElement.addEventListener("click",e=>{if(e.button!==0)return;if(mode==="motif"){const square=e.target.closest?.("[data-square]")?.getAttribute("data-square");if(square)editMotif(square);return;}board.removeArrows();board.removeMarkers();});

function recordPosition(){if(mode==="search"){searchHistory.splice(searchPly+1);searchHistory.push(game.fen());searchPly++;searchFen=game.fen();}else{if(!studyHistory.length){studyHistory=positions.slice();studyPly=ply;}if(studyHistory[studyPly+1]!==game.fen()){studyHistory.splice(studyPly+1);studyHistory.push(game.fen());}studyPly++;if(positions[studyPly]===game.fen()){ply=studyPly;studyHistory=positions.slice();}studyFen=game.fen();}updateNav();}
function updateNav(){if(mode==="motif")return;const h=mode==="search"?searchHistory:studyHistory,n=mode==="search"?searchPly:studyPly;$("first").disabled=$("prev").disabled=n<=0;$("next").disabled=$("last").disabled=n>=h.length-1;navCount.textContent=n+" / "+Math.max(0,h.length-1);$("reset").hidden=mode==="search"||studyHistory.length===positions.length&&studyHistory.every((fen,i)=>fen===positions[i]);}
function navigate(delta){if(mode==="motif")return;const h=mode==="search"?searchHistory:studyHistory;let n=mode==="search"?searchPly:studyPly;if(!h.length)return;n=Math.max(0,Math.min(h.length-1,n+delta));if(mode==="search"){searchPly=n;searchFen=h[n];}else{studyPly=n;studyFen=h[n];if(positions[n]===h[n]){ply=n;studyHistory=positions.slice();}}game.load(h[n]);board.setPosition(game.fen());analyse();if(mode==="search")renderLibrary();else renderMoves();updateNav();}
$("first").onclick=()=>navigate(-Infinity);$("prev").onclick=()=>navigate(-1);$("next").onclick=()=>navigate(1);$("last").onclick=()=>navigate(Infinity);
resetSearch.onclick=()=>{if(mode==="search"){searchHistory=[new Chess().fen()];searchPly=0;navigate(0);}else{studyHistory=positions.slice();studyPly=0;navigate(0);}};
let lastWheel=0;$("board").addEventListener("wheel",e=>{if(mode==="motif"||e.ctrlKey||!e.deltaY)return;e.preventDefault();if(performance.now()-lastWheel<120)return;lastWheel=performance.now();navigate(e.deltaY>0?1:-1);},{passive:false});
document.addEventListener("keydown",e=>{if(mode==="motif"||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.("input,textarea,select,button,[contenteditable],#focusDivider"))return;if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();navigate(e.key==="ArrowLeft"?-1:1);}},{signal});
updateNav();

 document.addEventListener("memorial-focus-change",e=>switchMode(e.detail?"study":lastSearchMode),{signal});


// Load independent static series files in parallel; index in small batches to keep the board responsive.
const seriesFiles=[["top-theory","Top Theory"],["back-to-3000","Back to 3000"],["beginner-to-master","Beginner to Master"],["develop-your-instincts","Develop Your Instincts"],["master-class","Master Class"],["sensei-speedrun","Sensei Speedrun"]];
async function loadLibrary(){
  const downloads=seriesFiles.map(async ([file,series])=>{
    try{
      const response=await fetch(new URL("./"+file+".json?v="+(file==="top-theory"?"0.4.22":"0.4.23"),import.meta.url),{signal});
      if(!response.ok)throw Error("HTTP "+response.status);
      const records=await response.json();
      if(!Array.isArray(records))throw Error("Ongeldige bibliotheek");
      return {series,records};
    }catch(error){return {series,error};}
  });
  for(const download of downloads){
    const {series,records,error}=await download;
    if(signal.aborted)return;
    if(error){failedSeries.push(series);console.warn("Memorial: serie laden mislukt",series,error);continue;}
    for(let i=0;i<records.length;i++){
      if(signal.aborted)return;
      const entry=records[i];
      try{
        if(!entry||!/^\d+$/.test(entry.id)||typeof entry.pgn!=="string"||typeof entry.title!=="string"||typeof entry.opening!=="string"||entry.series!==series||!Number.isFinite(entry.rating)||!["white","black"].includes(entry.danyaColor)||entry.gameUrl!=="https://www.chess.com/game/live/"+entry.id||entry.videoId!==null&&(!/^[\w-]{11}$/.test(entry.videoId)||entry.start!==null&&(!Number.isInteger(entry.start)||entry.start<0)))throw Error("Ongeldige partij");
        if(!knownGames.has(entry.id)){indexEntry(entry);library.push(entry);knownGames.add(entry.id);}
      }catch(error){rejectedGames++;console.warn("Memorial: overgeslagen partij",entry?.id,error);}
      if((i+1)%6===0)await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(signal.aborted)return;
    renderLibrary();
  }
  libraryStatus=failedSeries.length?"error":"ready";
  renderLibrary();
}
loadLibrary();

}
