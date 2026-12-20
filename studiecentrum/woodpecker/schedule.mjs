export const VERSION=2;
export const TARGETS=Object.freeze([28,14,7,3,1]);
export const DAY=86400000;
export function localDay(date=new Date()){return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/DAY)}
export function dayLabel(day){return new Intl.DateTimeFormat("nl-NL",{dateStyle:"long",timeZone:"UTC"}).format(new Date(day*DAY))}
export function create(ids,day){if(!ids.length)throw Error("Geen opgaven");return {version:VERSION,bank:[...ids],set:[...ids],cycle:1,startDay:day,targetDays:TARGETS[0],phase:"train",results:[],history:[],cycleResults:{},active:null,restUntil:null}}
// Keep individual results, without changing the existing v2 storage contract.
export function archiveCurrent(s){
 if(!s.results.length)return false;
 if(!s.cycleResults||typeof s.cycleResults!=="object"||Array.isArray(s.cycleResults))s.cycleResults={};
 if(Array.isArray(s.cycleResults[s.cycle]))return false;
 s.cycleResults[s.cycle]=s.results.map(r=>({...r}));
 return true;
}
export function finish(s,day){if(s.phase!=="train"||!s.results.length)return false;
 if(s.cycle===1){if(day<s.startDay+TARGETS[0]-1)return false;s.set=s.results.map(r=>r.id)}
 else if(s.results.length!==s.set.length)return false;
 const duration=Math.max(1,day-s.startDay+1),count=s.results.length;
 s.history.push({cycle:s.cycle,count,days:duration,correct:s.results.filter(x=>x.correct).length,seconds:s.results.reduce((n,x)=>n+x.seconds,0),targetDays:s.targetDays});
 archiveCurrent(s);
 s.active=null;
 if(s.cycle===TARGETS.length){s.phase="done";s.restUntil=null}
 else{s.phase="rest";s.restUntil=day+2}
 return true;
}
export function tick(s,day){
 let changed=false;
 if(s.phase==="train"&&s.cycle===1&&day>=s.startDay+TARGETS[0]){
  if(s.results.length){changed=finish(s,s.startDay+TARGETS[0]-1)}
  else{s.startDay=day;s.active=null;return true}
 }
 if(s.phase==="rest"&&day>=s.restUntil){archiveCurrent(s);s.cycle++;s.startDay=day;s.targetDays=TARGETS[s.cycle-1];s.phase="train";s.restUntil=null;s.results=[];s.active=null;return true}
 return changed;
}
export function currentId(s){return s.phase==="train"?s.set[s.results.length]||null:null}
export function record(s,result,day){if(s.phase!=="train"||currentId(s)!==result.id||(s.cycle===1&&day>=s.startDay+TARGETS[0]))throw Error("Ongeldige opgavevolgorde");s.results.push({id:result.id,correct:!!result.correct,seconds:Math.max(0,Number(result.seconds)||0),day,...(Number.isInteger(result.wrongMoves)&&result.wrongMoves>=0?{wrongMoves:result.wrongMoves}:{}),...(typeof result.revealed==="boolean"?{revealed:result.revealed}:{})});s.active=null;if(s.cycle>1&&s.results.length===s.set.length)finish(s,day)}
export function summary(s,day){const total=s.set.length,done=s.results.length,today=s.results.filter(x=>x.day===day).length;const daysLeft=Math.max(1,s.startDay+s.targetDays-day);const daily=Math.ceil(Math.max(0,total-done+today)/daysLeft);
 return {total,done,today,goal:s.cycle===1?null:Math.max(today,daily),daysLeft,correct:s.results.filter(x=>x.correct).length,seconds:s.results.reduce((n,x)=>n+x.seconds,0)};
}
export function valid(s,ids){return !!s&&s.version===VERSION&&JSON.stringify(s.bank)===JSON.stringify(ids)&&["train","rest","done"].includes(s.phase)&&Number.isInteger(s.cycle)&&s.cycle>=1&&s.cycle<=TARGETS.length&&Array.isArray(s.set)&&s.set.length>0&&s.set.every(id=>ids.includes(id))&&Array.isArray(s.results)&&s.results.every((r,i)=>r.id===s.set[i]&&Number.isFinite(r.seconds)&&Number.isInteger(r.day))&&Array.isArray(s.history)&&Number.isInteger(s.startDay)&&s.targetDays===TARGETS[s.cycle-1]&&(!s.active||(s.active.id===currentId(s)&&Number.isInteger(s.active.step)&&s.active.step>=1&&Number.isFinite(s.active.seconds)))}
