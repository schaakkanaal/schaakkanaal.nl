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
// Free practice follows the catalogue from the chosen puzzle, independently of course data.
// Random mode samples the entire bank without replacement until every puzzle has been seen.
export function createFreeNavigator(bank,key,puzzleId=null,random=Math.random){
 const category=filterPuzzles(bank,key).map(p=>p.id),all=bank.map(p=>p.id);
 if(!category.length)throw Error("Geen opgaven gevonden voor deze selectie.");
 let cursor=puzzleId===null?0:category.indexOf(puzzleId);
 if(cursor<0)throw Error("Geen opgaven gevonden voor deze selectie.");
 let current=category[cursor];const first=current,seen=new Set([current]);
 return {first,next(useRandom=false){
  if(useRandom){
   let available=all.filter(id=>!seen.has(id));
   if(!available.length){seen.clear();seen.add(current);available=all.filter(id=>id!==current)}
   if(available.length)current=available[Math.floor(random()*available.length)];
  }else{
   cursor=(cursor+1)%category.length;
   if(category.length>1&&category[cursor]===current)cursor=(cursor+1)%category.length;
   current=category[cursor];
  }
  seen.add(current);return current;
 }};
}
export function createFreeState(ids,day){
 const state=create(ids,day);
 state.simStartDay=day;state.simDay=day;
 return state;
}
export function catalogLink(key,id=null){
 const params=new URLSearchParams({vrij:key});
 if(id!==null)params.set("opgave",id);
 return "./training.html?"+params;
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
