import {api,VERSION} from "./beta-progress.mjs?v=0.2.1";
import {buildStats} from "./stats-model.mjs?v=0.2.0";
import {valid} from "./schedule.mjs?v=0.2.1";
import {categories} from "./categories.mjs?v=0.1.6";
const spaToken=new URL(import.meta.url).searchParams.get("spa");
if(document.getElementById("woodpecker-stats")&&(!spaToken||spaToken===document.body.dataset.schaakNavigation)){
const root=document.getElementById("woodpecker-stats"),$=id=>root.querySelector("#"+id);
let generation=0;const lifecycle=new AbortController();
const fmt=n=>new Intl.NumberFormat("nl-NL").format(n);
const percentage=(a,b)=>b?Math.round(a/b*100)+"%":"—";
const duration=s=>{const n=Math.round(s);return n>=3600?Math.floor(n/3600)+"u "+Math.floor(n%3600/60)+"m":n>=60?Math.floor(n/60)+"m "+n%60+"s":n+"s"};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const avg=s=>s>=60?duration(s):new Intl.NumberFormat("nl-NL",{minimumFractionDigits:1,maximumFractionDigits:1}).format(s)+" s";
function renderJourney(state){
 const completed=new Set(state.history.map(h=>h.cycle)),targets=[28,14,7,3,1];
 const steps=targets.map((days,index)=>{
  const cycle=index+1,done=completed.has(cycle),current=state.phase==="train"&&state.cycle===cycle,next=state.phase==="rest"&&state.cycle+1===cycle;
  const item=el("li",done?"cycle-done":current?"cycle-current":next?"cycle-next":"cycle-future");
  if(current)item.setAttribute("aria-current","step");
  const marker=el("span","growth-circle",done?"✓":String(cycle));
  marker.setAttribute("aria-hidden","true");
  item.append(marker,el("strong","","Cyclus "+cycle),el("small","",days+(days===1?" dag":" dagen")),el("span","growth-step-status",done?"Afgerond":current?"Lopend":next?"Volgende":"Gepland"));
  return item;
 });
 $("cycleJourney").replaceChildren(...steps);
 $("cycleStatus").textContent=state.phase==="done"?"Alle cycli voltooid":state.phase==="rest"?"Rustdag na cyclus "+state.cycle:"Cyclus "+state.cycle+(Number.isInteger(state.simDay)?" · dag "+Math.max(1,state.simDay-state.startDay+1):" · lopend");
}
const SVG_NS="http://www.w3.org/2000/svg";
function svgEl(tag,attrs={},label){
 const node=document.createElementNS(SVG_NS,tag);
 for(const [name,value] of Object.entries(attrs))node.setAttribute(name,String(value));
 if(label!==undefined)node.textContent=label;
 return node;
}
function chart(target,cycles,metric){
 const accuracy=metric==="accuracy",value=c=>accuracy?100*c.correct/c.count:c.seconds/c.count;
 const maxValue=Math.max(1,...cycles.map(value)),max=accuracy?100:Math.ceil(maxValue/Math.pow(10,Math.floor(Math.log10(maxValue))))*Math.pow(10,Math.floor(Math.log10(maxValue)));
 const W=420,H=155,left=39,right=20,top=13,bottom=121;
 const x=cycle=>left+(W-left-right)*(cycle-1)/4,y=v=>accuracy?bottom-(bottom-top)*Math.min(max,Math.max(0,v))/max:top+(bottom-top)*Math.min(max,Math.max(0,v))/max;
 const format=v=>accuracy?Math.round(v)+"%":avg(v);
 const chart=svgEl("svg",{viewBox:"0 0 "+W+" "+H,role:"img","aria-label":(accuracy?"Nauwkeurigheid":"Gemiddelde oplostijd (hoger is sneller)")+" per cyclus: "+cycles.map(c=>"cyclus "+c.cycle+" "+format(value(c))+(c.complete?"":" (lopend)")).join(", "),class:accuracy?"growth-svg accuracy":"growth-svg timing"});
 chart.append(svgEl("title",{},accuracy?"In één keer goed per cyclus":"Gemiddelde oplostijd per cyclus"));
 for(const fraction of [0,.5,1]){
  const v=max*fraction,py=y(v);
  chart.append(svgEl("line",{x1:left,y1:py,x2:W-right,y2:py,class:"chart-grid"}));
  chart.append(svgEl("text",{x:left-7,y:py+4,"text-anchor":"end",class:"chart-axis"},accuracy?Math.round(v)+"%":v>=120?v>=3600?Math.round(v/360)/10+"u":Math.round(v/6)/10+"m":new Intl.NumberFormat("nl-NL",{maximumFractionDigits:1}).format(v)+"s"));
 }
 for(let cycle=1;cycle<=5;cycle++)chart.append(svgEl("text",{x:x(cycle),y:H-11,"text-anchor":"middle",class:"chart-axis"},"C"+cycle));
 for(let i=1;i<cycles.length;i++){
  const a=cycles[i-1],b=cycles[i];
  if(a.cycle+1===b.cycle)chart.append(svgEl("line",{x1:x(a.cycle),y1:y(value(a)),x2:x(b.cycle),y2:y(value(b)),class:"chart-series"+(b.complete?"":" chart-provisional")}));
 }
 for(const c of cycles){
  const px=x(c.cycle),py=y(value(c));
  const point=svgEl("circle",{cx:px,cy:py,r:4.5,class:"chart-point"+(c.complete?" chart-complete":"")});
  point.append(svgEl("title",{},"Cyclus "+c.cycle+": "+format(value(c))+(c.complete?"":" (lopend)")));
  chart.append(point);
 }
 target.replaceChildren(chart);
}
const names=p=>categories.filter(c=>c[0]!=="all"&&p?.categoryKeys?.includes(c[0])).map(c=>c[1]);
async function render(){
 if(!root?.isConnected)return;
 const request=++generation;
 $("statsContent").hidden=true;$("statsEmpty").hidden=true;$("statsError").hidden=true;$("statsAccount").hidden=true;$("statsLoading").hidden=false;
 try{
  const session=await api("session");
  if(!session.user?.id||!session.courses?.some(c=>c.id==="woodpecker"))throw Object.assign(Error("Je hebt geen toegang tot Woodpecker."),{status:403});
  const progress=await api("courses/woodpecker/progress");
  if(progress.accountId!==session.user.id||progress.version!==VERSION)throw Error("Je account of cursusversie is gewijzigd. Ververs de pagina.");
  if(request!==generation)return;
  const state=progress.state;
  if(!state){$("statsLoading").hidden=true;$("statsEmpty").hidden=false;return}
  const catalog=await api("courses/woodpecker/catalog");
  if(request!==generation)return;
  if(catalog.version!==VERSION||!Array.isArray(catalog.puzzles)||catalog.puzzles.length!==1150)throw Error("Onverwachte puzzelcatalogus.");
  const bank=catalog.puzzles,byId=new Map(bank.map(p=>[p.id,p]));
  if(byId.size!==bank.length||!valid(state,bank.map(p=>p.id)))throw Error("De opgeslagen voortgang is niet compatibel.");
  $("statsLoading").hidden=true;
  const d=buildStats(state,bank);if(!d.attempts){$("statsEmpty").hidden=false;return}
  $("statsContent").hidden=false;$("totalAttempts").textContent=fmt(d.attempts);$("totalTime").textContent=duration(d.seconds);$("totalCorrect").textContent=percentage(d.correct,d.attempts);
  renderJourney(state);
  $("avgTime").textContent=avg(d.seconds/d.attempts);
  const latest=d.cycles.at(-1);
  $("latestAccuracy").textContent=percentage(latest.correct,latest.count);
  $("latestTime").textContent=avg(latest.seconds/latest.count);
  $("speedChange").hidden=d.speedChange===null;
  $("speedChange").textContent=d.speedChange===null?"":d.speedChange===0?"Zelfde gemiddelde tijd als cyclus 1":Math.round(Math.abs(d.speedChange))+"% "+(d.speedChange>0?"kortere":"langere")+" oplostijd dan cyclus 1";
  chart($("accuracyChart"),d.cycles,"accuracy");chart($("timeChart"),d.cycles,"time");
  $("cycleRows").replaceChildren(...d.cycles.map(c=>{const row=el("tr");for(const v of ["Cyclus "+c.cycle+(c.complete?"":" (lopend)"),fmt(c.count),c.days??"—",percentage(c.correct,c.count),duration(c.seconds/c.count)])row.append(el("td","",v));return row}));
  const last=d.cycles.filter(c=>c.rows.length).at(-1);
  $("motifCycle").textContent=last?"Cyclus "+last.cycle:"";$("motifRows").replaceChildren();if(last){$("motifRows").replaceChildren(...categories.slice(1).flatMap(c=>{const matching=last.rows.filter(r=>byId.get(r.id)?.categoryKeys?.includes(c[0]));if(!matching.length)return [];const correct=matching.filter(r=>r.correct).length,block=el("div","stats-motif"),head=el("div"),track=el("div","stat-bar-bg"),fill=el("div","stat-bar-fill");head.append(el("span","",c[1]),el("strong","",percentage(correct,matching.length)));const rate=correct/matching.length;fill.style.width=100*rate+"%";fill.className="stat-bar-fill "+(matching.length<5?"growth-neutral":rate>=.85?"growth-positive":rate>=.65?"growth-mixed":"growth-negative");track.append(fill);block.append(head,track,el("small","",correct+" / "+matching.length+" opgaven"));return [block]}))}
  if(!$("motifRows").children.length)$("motifRows").textContent="Nog geen individuele resultaten beschikbaar.";
  $("errorCount").textContent=fmt(d.attention.length);
  const counts=[];if(d.repeat)counts.push(fmt(d.repeat)+" herhaalde fouten");if(d.recovered)counts.push(fmt(d.recovered)+" overwonnen");
  $("attentionSummary").textContent=counts.join(" · ");$("attentionSummary").hidden=!counts.length;
  $("detailNotice").hidden=!d.missing;$("noAttention").hidden=!!d.attention.length;$("attentionDetails").hidden=!d.attention.length;
  const ordinal=new Map(bank.map((p,i)=>[p.id,i+1]));
  $("attentionPreview").replaceChildren(...d.attention.slice(0,4).map(p=>{
   const row=el("div","growth-error-row"),info=el("div",""),marks=el("div","growth-error-marks");
   info.append(el("strong","","Opgave "+ordinal.get(p.id)),el("small","",names(p.puzzle).join(" · ")||"Tactiek"));
   for(let i=1;i<=5;i++){const result=p.results[i],mark=el("span",result?result.correct?"result-ok":"result-wrong":"result-unknown",result?result.correct?"✓":"×":"–");mark.setAttribute("aria-label","Cyclus "+i+": "+(result?result.correct?"foutloos":"fout":"geen resultaat"));marks.append(mark)}
   row.append(info,marks);return row;
  }));
  $("attentionRows").replaceChildren(...d.attention.map(p=>{const tr=el("tr"),name=el("td");name.append(el("strong","","Opgave "+(ordinal.get(p.id))),el("small","",names(p.puzzle).join(" · ")||"Tactiek"));tr.append(name);for(let i=1;i<=5;i++){const r=p.results[i];const cell=el("td",r?r.correct?"result-ok":"result-wrong":"result-unknown",r?r.correct?"✓":"×":"—");cell.title=r?(r.correct?"In één keer goed":"Niet in één keer goed")+(r.revealed?" · oplossing bekeken":"")+(Number.isInteger(r.wrongMoves)?" · "+r.wrongMoves+" foutieve zetten":""):"Niet beschikbaar";tr.append(cell)}tr.append(el("td",p.recovered?"result-ok":"",p.recovered?"Overwonnen":p.repeat?"Herhaalde fout":"Aandachtspunt"));return tr}));
 }catch(e){if(request!==generation)return;$("statsContent").hidden=true;$("statsLoading").hidden=true;$("statsError").textContent=e.status===401?"Log eerst in via Mijn account.":e.status===403?"Dit account heeft geen toegang tot Woodpecker.":"Statistieken konden niet worden geladen: "+e.message;$("statsError").hidden=false;$("statsAccount").hidden=false}
}
document.addEventListener("visibilitychange",()=>{if(document.hidden){generation++;$("statsContent").hidden=true;$("statsEmpty").hidden=true}else render()},{signal:lifecycle.signal});
window.addEventListener("pageshow",e=>{if(e.persisted)render()},{signal:lifecycle.signal});
window.addEventListener("schaak:beforepagechange",()=>{generation++;lifecycle.abort()},{once:true,signal:lifecycle.signal});
render();



}
