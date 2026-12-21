import assert from "node:assert/strict";
import {create} from "./schedule.mjs";
const byId=new Map();
class Element{
 constructor(){this.attrs={};this.hidden=true;this.children=[];this.style={};this.textContent="";this.isConnected=true}
 setAttribute(key,value){this.attrs[key]=String(value)}
 querySelector(id){return get(id.slice(1))}
 append(...x){this.children.push(...x)}
 replaceChildren(...x){this.children=[...x];this.textContent=""}
}
function get(id){if(!byId.has(id))byId.set(id,new Element());return byId.get(id)}
let listeners={};
globalThis.document={getElementById:get,createElement:()=>new Element(),createElementNS:()=>new Element(),addEventListener:(k,fn)=>listeners[k]=fn,hidden:false};
globalThis.window={addEventListener(){}};
const ids=Array.from({length:1150},(_,i)=>"p"+i),state=create(ids,21000);
state.results=[{id:ids[0],correct:true,seconds:10,day:21000},{id:ids[1],correct:false,seconds:20,day:21000}];
const bank=ids.map(id=>({id,categoryKeys:["fork"],difficulty:"Eenvoudig"}));
let mode="success",calls=[];
globalThis.fetch=async url=>{
 calls.push(url);
 const path=url.split("/study/v1/")[1];let data,status=200;
 if(path==="session"){
  if(mode==="login"){status=401;data={error:"authentication_required"}}
  else data={user:{id:"a"},courses:mode==="denied"?[]:[{id:"woodpecker"}]};
 }else if(path.endsWith("/progress"))data={accountId:mode==="switched"?"b":"a",version:"woodpecker-v1",revision:1,state:mode==="empty"?null:state};
 else if(path.endsWith("/catalog"))data={version:"woodpecker-v1",puzzles:bank};
 else throw Error("Onverwachte aanvraag: "+path);
 return {ok:status===200,status,json:async()=>data}
};
await import("./beta-statistieken.js");
const settle=()=>new Promise(r=>setTimeout(r,15));
await settle();
assert.equal(get("statsContent").hidden,false);
assert.equal(get("totalAttempts").textContent,"2");
assert.equal(get("totalCorrect").textContent,"50%");
assert.equal(get("errorCount").textContent,"1");
assert.equal(get("motifRows").children.length,1);
assert.equal(get("cycleJourney").children.length,5);
assert.equal(get("cycleJourney").children[0].className,"cycle-current");
assert.equal(get("cycleJourney").children[0].attrs["aria-current"],"step");
assert.equal(get("cycleJourney").children[1].className,"cycle-future");
assert.equal(get("accuracyChart").children[0].children.filter(x=>x.attrs.class==="chart-point").length,1);
assert.equal(get("speedChange").hidden,true);
assert.equal(get("attentionPreview").children.length,1);
assert.equal(get("avgTime").textContent,"15,0 s");
state.history=[{cycle:1,count:2,days:28,correct:1,seconds:30,targetDays:28}];
state.cycleResults={"1":state.results};
state.set=ids.slice(0,2);state.phase="train";state.cycle=2;state.targetDays=14;state.startDay=21030;
state.results=[{id:ids[0],correct:true,seconds:5,day:21030}];
document.hidden=true;listeners.visibilitychange();document.hidden=false;listeners.visibilitychange();await settle();
assert.equal(get("statsContent").hidden,false);
assert.equal(get("cycleJourney").children[0].className,"cycle-done");
assert.equal(get("cycleJourney").children[1].className,"cycle-current");
assert.equal(get("accuracyChart").children[0].children.filter(x=>x.attrs.class==="chart-series chart-provisional").length,1);
assert.equal(get("speedChange").hidden,true);
state.phase="rest";state.restUntil=21032;
state.results.push({id:ids[1],correct:true,seconds:7,day:21030});
state.history.push({cycle:2,count:2,days:1,correct:2,seconds:12,targetDays:14});
state.cycleResults["2"]=state.results;
document.hidden=true;listeners.visibilitychange();document.hidden=false;listeners.visibilitychange();await settle();
assert.equal(get("cycleJourney").children[1].className,"cycle-done");
assert.equal(get("cycleJourney").children[2].className,"cycle-next");
assert.equal(get("speedChange").hidden,false);
assert.equal(get("speedChange").textContent,"60% sneller dan cyclus 1");
assert.ok(calls.every(x=>!x.endsWith("/bank")));
for(const next of ["empty","denied","login","switched"]){
 mode=next;
 document.hidden=true;listeners.visibilitychange();
 assert.equal(get("statsContent").hidden,true);
 document.hidden=false;listeners.visibilitychange();await settle();
 assert.equal(get("statsContent").hidden,true);
 if(next==="empty")assert.equal(get("statsEmpty").hidden,false);
 else assert.equal(get("statsError").hidden,false);
}
console.log("Statistieken: persoonlijke resultaten, motieven, foutoverzicht, geen resultaten, verboden/uitgelogd/verkeerd account OK.");

