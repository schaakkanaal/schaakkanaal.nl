import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
export const INITIAL_FEN=new Chess().fen();
const messages={
 invalid:["Ongeldige stelling. Controleer de stukken en instellingen.","Invalid position. Check the pieces and settings."],
 previous:["De koning van de kleur die niet aan zet is, mag niet schaak staan.","The king of the side not to move cannot be in check."],
 material:["Te veel stukken of pionnen voor één kleur.","Too many pieces or pawns for one side."],
 castle:["Rochaderechten vereisen een koning en toren op hun beginvelden.","Castling rights require a king and rook on their original squares."],
 ep:["Het en-passantveld klopt niet bij de stelling.","The en passant square does not match the position."],
 over:["Deze stelling is al beëindigd en kan niet worden uitgespeeld.","This position is already a finished game and cannot be played."]
};
export function practiceMessage(code){
 const lang=document.documentElement.lang==="en"?1:0;return (messages[code]||messages.invalid)[lang];
}
const fail=code=>{throw new Error(code)};
export function validatePosition(fen,{playable=false}={}){
 if(typeof fen!=="string"||fen.length>160||fen.trim().split(/\s+/).length!==6)fail("invalid");
 let chess;try{chess=new Chess(fen.trim())}catch{fail("invalid")}
 const [placement,turn,castling,ep,half,full]=fen.trim().split(/\s+/);
 if(!/^(?:-|K?Q?k?q?)$/.test(castling)||!/^\d+$/.test(half)||!/^\d+$/.test(full)||Number(full)<1||!Number.isSafeInteger(Number(full))||!Number.isSafeInteger(Number(half)))fail("invalid");
 const pieces=chess.board().flat().filter(Boolean);
 for(const color of ["w","b"]){
  const own=pieces.filter(p=>p.color===color);
  if(own.length>16||own.filter(p=>p.type==="p").length>8)fail("material");
  if(color!==turn&&chess.isAttacked(own.find(p=>p.type==="k").square,turn))fail("previous");
 }
 for(const [right,king,rook,color] of [["K","e1","h1","w"],["Q","e1","a1","w"],["k","e8","h8","b"],["q","e8","a8","b"]]){
  if(castling.includes(right)&&(chess.get(king)?.type!=="k"||chess.get(king)?.color!==color||chess.get(rook)?.type!=="r"||chess.get(rook)?.color!==color))fail("castle");
 }
 if(ep!=="-"){
  const file=ep[0],target=turn==="w"?"6":"3",pawn=turn==="w"?"5":"4",origin=turn==="w"?"7":"2";
  if(ep[1]!==target||chess.get(ep)||chess.get(file+origin)||chess.get(file+pawn)?.type!=="p"||chess.get(file+pawn)?.color===turn)fail("ep");
 }
 if(playable&&chess.isGameOver())fail("over");
 return chess;
}
const sources=new Set(["memorial","academy","analysis"]);
export function practiceURL(fen,source){
 const chess=validatePosition(fen,{playable:true});
 const params=new URLSearchParams({practice:chess.fen({forceEnpassantSquare:true})});
 if(sources.has(source))params.set("from",source);
 return "/communitybots.html?"+params.toString();
}
export function openPractice(fen,source){
 const url=practiceURL(fen,source);
 if(window.SchaakMusicPlayer?.navigate)window.SchaakMusicPlayer.navigate(url);else location.assign(url);
}
export function readPractice(search=location.search){
 const params=new URLSearchParams(search),raw=params.get("practice");
 if(raw===null)return null;
 const chess=validatePosition(raw,{playable:true});
 return {fen:chess.fen({forceEnpassantSquare:true}),source:sources.has(params.get("from"))?params.get("from"):null};
}
