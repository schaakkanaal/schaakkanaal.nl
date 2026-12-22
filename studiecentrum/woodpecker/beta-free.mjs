import {categories} from "./categories.mjs?v=0.1.6";
import {create} from "./schedule.mjs?v=0.2.1";
export const categoryName=key=>categories.find(c=>c[0]===key)?.[1];
export function filterPuzzles(bank,key){
 if(!categoryName(key))throw Error("Onbekend tactisch motief.");
 return key==="all"?bank:bank.filter(p=>p.categoryKeys.includes(key));
}
export function selectPuzzles(bank,key,puzzleId=null){
 const items=filterPuzzles(bank,key);
 const selected=puzzleId===null?items:items.filter(p=>p.id===puzzleId);
 if(!selected.length)throw Error("Geen opgaven gevonden voor deze selectie.");
 return selected;
}
export function createFreeState(ids,day){
 const state=create(ids,day);
 state.simStartDay=day;state.simDay=day;
 return state;
}
export function catalogLink(key,id=null){
 const params=new URLSearchParams({vrij:key});
 if(id!==null)params.set("opgave",id);
 return "./beta-training.html?"+params;
}
export function validateCatalog(data,version){
 if(data?.version!==version||!Array.isArray(data.puzzles)||!data.puzzles.length)throw Error("Ongeldige opgavenbibliotheek.");
 const ids=new Set();
 for(const p of data.puzzles){
  if(typeof p.id!=="string"||!p.id||ids.has(p.id)||!Number.isFinite(p.rating)||typeof p.difficulty!=="string"||!Array.isArray(p.categoryKeys)||p.categoryKeys.some(k=>k==="all"||!categoryName(k)))throw Error("Ongeldige opgavenmetadata.");
  ids.add(p.id);
 }
 return data.puzzles;
}
