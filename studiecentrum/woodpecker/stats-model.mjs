// Read-only statistics. Missing historic detail stays unknown; never infer an individual result.
export function buildStats(state,bank){
 const byId=new Map(bank.map(p=>[p.id,p]));
 const cycles=[];
 for(let cycle=1;cycle<=5;cycle++){
  const historic=state.history.find(h=>h.cycle===cycle);
  const detail=Array.isArray(state.cycleResults?.[cycle])?state.cycleResults[cycle]:cycle===state.cycle?state.results:null;
  const rows=detail?.filter(r=>byId.has(r.id))||[];
  const aggregate=historic|| (rows.length?{cycle,count:rows.length,correct:rows.filter(r=>r.correct).length,seconds:rows.reduce((n,r)=>n+r.seconds,0),days:null}:null);
  if(!aggregate)continue;
  cycles.push({...aggregate,complete:!!historic,rows,detailKnown:rows.length===aggregate.count});
 }
 const attempts=cycles.reduce((n,c)=>n+c.count,0),correct=cycles.reduce((n,c)=>n+c.correct,0),seconds=cycles.reduce((n,c)=>n+c.seconds,0);
 const perPuzzle=new Map();
 for(const c of cycles)for(const r of c.rows){
  if(!perPuzzle.has(r.id))perPuzzle.set(r.id,{id:r.id,puzzle:byId.get(r.id),results:{}});
  perPuzzle.get(r.id).results[c.cycle]=r;
 }
 const puzzles=[...perPuzzle.values()].map(p=>{
  const entries=Object.entries(p.results).sort((a,b)=>a[0]-b[0]),errors=entries.filter(([,r])=>!r.correct).length;
  const last=entries.at(-1),prev=entries.at(-2);
  const recovered=errors>0&&last?.[1].correct&&prev?.[1].correct&&Number(last[0])-Number(prev[0])===1;
  return {...p,errors,recovered,repeat:errors>=2};
 });
 const attention=puzzles.filter(p=>p.errors>0).sort((a,b)=>Number(a.recovered)-Number(b.recovered)||b.errors-a.errors||a.id.localeCompare(b.id));
 const lastCompleted=cycles.filter(c=>c.complete).at(-1),first=cycles.find(c=>c.cycle===1&&c.complete);
 const speedChange=first&&lastCompleted&&lastCompleted.cycle>1&&first.count===lastCompleted.count&&first.seconds>0?100*(1-(lastCompleted.seconds/lastCompleted.count)/(first.seconds/first.count)):null;
 return {cycles,attempts,correct,seconds,attention,repeat:attention.filter(p=>p.repeat&&!p.recovered).length,recovered:attention.filter(p=>p.recovered).length,speedChange,missing:cycles.some(c=>!c.detailKnown),latest:cycles.at(-1)};
}
