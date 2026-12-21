import assert from "node:assert/strict";
import {CHECK_MARKER,checkedKingSquare,createCheckDisplay} from "./check-display.mjs";
class Node{
 constructor(tag){this.tag=tag;this.attrs={};this.children=[]}
 setAttribute(k,v){this.attrs[k]=v}
 appendChild(n){this.children.push(n)}
 insertBefore(n){this.children.unshift(n)}
 get firstChild(){return this.children[0]}
 querySelector(q){
  for(const n of this.children){
   if(q.startsWith("#")?n.attrs.id===q.slice(1):n.tag===q)return n;
   const deeper=n.querySelector(q);if(deeper)return deeper;
  }
  return null;
 }
}
globalThis.document={createElementNS:(ns,tag)=>new Node(tag)};
const el=new Node("div"),svg=new Node("svg");el.appendChild(svg);
const white={isCheck:()=>true,turn:()=>"w",board:()=>[[{type:"k",color:"w",square:"e1"},{type:"k",color:"b",square:"e8"}]],fen:()=>"white-in-check"};
const black={...white,turn:()=>"b",fen:()=>"black-in-check"};
const quiet={...white,isCheck:()=>false,fen:()=>"quiet"};
assert.equal(checkedKingSquare(white),"e1");
assert.equal(checkedKingSquare(black),"e8");
assert.equal(checkedKingSquare(quiet),null);
const manual={class:"marker-square",slice:"markerSquare"};
let markers=[{type:manual,square:"e1"}],pending=[];
const board={removeMarkers:type=>{markers=markers.filter(m=>m.type!==type)},addMarker:(type,square)=>markers.push({type,square}),setPosition:(fen,animate)=>new Promise(resolve=>pending.push({fen,animate,resolve}))};
const display=createCheckDisplay(board,el,"empty");
display.initial(white);
assert.equal(markers.length,2);
assert.equal(markers[1].square,"e1");
assert.deepEqual(svg.querySelector("#checkGlowGradient").children.map(n=>[n.attrs["stop-color"],n.attrs["stop-opacity"]]),[["#c92f2f","0.42"],["#d93636","0.24"],["#d93636","0"]]);
board.removeMarkers(manual);
assert.equal(markers.length,1);assert.equal(markers[0].type,CHECK_MARKER);
const review=display.show(black,true);
assert.equal(markers.length,0);
assert.deepEqual([pending[0].fen,pending[0].animate],["black-in-check",true]);
pending.shift().resolve();await review;
assert.equal(markers[0].square,"e8");
const unsynced=display.show(white);const paused=display.show(null);
const old=pending.shift(),newest=pending.shift();
assert.equal(newest.fen,"empty");
newest.resolve();await paused;old.resolve();await unsynced;assert.equal(markers.length,0);
const restore=display.show(white);pending.shift().resolve();await restore;
assert.equal(markers[0].square,"e1");
const clear=display.show(quiet);pending.shift().resolve();await clear;assert.equal(markers.length,0);
const destroyed=display.show(black);display.dispose();pending.shift().resolve();await destroyed;assert.equal(markers.length,0);
assert.equal(svg.querySelector("defs").children.length,1);
console.log("Checkmarkering: wit/zwart, originele gradient, annotaties apart, replay, pauze/hervat, verouderde render en destroy OK.");
