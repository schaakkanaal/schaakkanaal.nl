export const VERSION=1;
export const DAY=86400000;
export function localDay(date=new Date()){return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/DAY)}
export function dayLabel(day){return new Intl.DateTimeFormat("nl-NL",{dateStyle:"long",timeZone:"UTC"}).format(new Date(day*DAY))}
export function create(ids,day){if(!ids.length)throw Error("Geen opgaven");return {version:VERSION,bank:[...ids],set:[...ids],cycle:1,startDay:day,targetDays:28,phase:"train",results:[],history:[],active:null,restUntil:null}}
export function finish(s,day){if(s.phase!=="train"||!s.results.length)return false;
 if(s.cycle===1)s.set=s.results.map(r=>r.id);
 const duration=Math.max(1,day-s.startDay+1),count=s.results.length;
 s.history.push({cycle:s.cycle,count,days:duration,correct:s.results.filter(x=>x.correct).length,seconds:s.results.reduce((n,x)=>n+x.seconds,0),targetDays:s.targetDays});
 s.active=null;
 if(s.cycle>=7||(s.cycle>1&&duration===1)){s.phase="done";s.restUntil=null}
 else{s.phase="rest";s.restUntil=day+2}
 return true;
}
export function tick(s,day){if(s.phase==="rest"&&day>=s.restUntil){const prev=s.history.at(-1);s.cycle++;s.startDay=day;s.targetDays=Math.max(1,Math.ceil(prev.days/2));s.phase="train";s.restUntil=null;s.results=[];s.active=null;return true}
 if(s.phase==="train"&&s.cycle===1&&day>=s.startDay+s.targetDays&&s.results.length){return finish(s,Math.max(s.startDay,s.results.at(-1).day))}
 return false;
}
export function currentId(s){return s.phase==="train"?s.set[s.results.length]||null:null}
export function record(s,result,day){if(s.phase!=="train"||currentId(s)!==result.id)throw Error("Ongeldige opgavevolgorde");s.results.push({id:result.id,correct:!!result.correct,seconds:Math.max(0,Number(result.seconds)||0),day});s.active=null;if(s.results.length===s.set.length||(s.cycle===1&&day>=s.startDay+s.targetDays-1&&result.finishDay))finish(s,day)}
export function summary(s,day){const total=s.set.length,done=s.results.length,today=s.results.filter(x=>x.day===day).length;const daysLeft=Math.max(1,s.startDay+s.targetDays-day);const goal=today+Math.ceil(Math.max(0,total-done)/daysLeft);
 // Daily goal is fixed for the day using the number remaining at its start.
 const daily=Math.ceil(Math.max(0,total-done+today)/daysLeft);
 return {total,done,today,goal:Math.max(today,daily),daysLeft,correct:s.results.filter(x=>x.correct).length,seconds:s.results.reduce((n,x)=>n+x.seconds,0)};
}
export function valid(s,ids){return !!s&&s.version===VERSION&&JSON.stringify(s.bank)===JSON.stringify(ids)&&["train","rest","done"].includes(s.phase)&&Number.isInteger(s.cycle)&&s.cycle>=1&&s.cycle<=7&&Array.isArray(s.set)&&s.set.length>0&&s.set.every(id=>ids.includes(id))&&Array.isArray(s.results)&&s.results.every((r,i)=>r.id===s.set[i]&&Number.isFinite(r.seconds)&&Number.isInteger(r.day))&&Array.isArray(s.history)&&Number.isInteger(s.startDay)&&Number.isInteger(s.targetDays)&&s.targetDays>=1&&(!s.active||(s.active.id===currentId(s)&&Number.isInteger(s.active.step)&&s.active.step>=1&&Number.isFinite(s.active.seconds)))}
