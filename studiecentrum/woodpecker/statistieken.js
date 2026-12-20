import {buildStats} from "./stats-model.mjs?v=0.2.0";
import {valid} from "./schedule.mjs?v=0.2.1";
import {categories} from "./categories.mjs?v=0.1.6";
const root=document.getElementById("woodpecker-stats"),$=id=>root.querySelector("#"+id);
const key="schaakkanaal.woodpecker.preview20.sim.v2";
const fmt=n=>new Intl.NumberFormat("nl-NL").format(n);
const percentage=(a,b)=>b?Math.round(a/b*100)+"%":"—";
const duration=s=>{const n=Math.round(s);return n>=3600?Math.floor(n/3600)+"u "+Math.floor(n%3600/60)+"m":n>=60?Math.floor(n/60)+"m "+n%60+"s":n+"s"};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function bars(target,cycles,value,max,format){
 target.replaceChildren(...cycles.map(c=>{const row=el("div","stat-bar-row"),track=el("div","stat-bar-bg"),fill=el("div","stat-bar-fill");fill.style.width=Math.max(0,Math.min(100,100*value(c)/max))+"%";track.append(fill);row.append(el("span","", "C"+c.cycle+(c.complete?"":" · nu")),track,el("span","",format(c)));return row}));
}
const names=p=>categories.filter(c=>c[0]!=="all"&&c[2].some(t=>p.themes?.includes(t))).map(c=>c[1]);
async function render(){
 if(!root?.isConnected)return;
 try{
  const raw=localStorage.getItem(key);if(!raw){$("statsEmpty").hidden=false;return}
  const response=await fetch("./puzzles-preview-20.json?v=0.1.4");if(!response.ok)throw Error("Opgavenbestand niet beschikbaar");
  const bank=await response.json(),state=JSON.parse(raw);
  if(!valid(state,bank.map(p=>p.id)))throw Error("De opgeslagen voortgang is niet compatibel.");
  const d=buildStats(state,bank);if(!d.attempts){$("statsEmpty").hidden=false;return}
  $("statsContent").hidden=false;$("totalAttempts").textContent=fmt(d.attempts);$("totalTime").textContent=duration(d.seconds);$("totalCorrect").textContent=percentage(d.correct,d.attempts);
  $("speedChange").textContent=d.speedChange===null?"—":(d.speedChange>0?"−":d.speedChange<0?"+":"")+Math.round(Math.abs(d.speedChange))+"%";
  bars($("accuracyChart"),d.cycles,c=>c.correct/c.count*100,100,c=>percentage(c.correct,c.count));
  bars($("timeChart"),d.cycles,c=>c.seconds/c.count,Math.max(1,...d.cycles.map(c=>c.seconds/c.count)),c=>duration(c.seconds/c.count));
  $("cycleRows").replaceChildren(...d.cycles.map(c=>{const row=el("tr");for(const v of ["Cyclus "+c.cycle+(c.complete?"":" (lopend)"),fmt(c.count),c.days??"—",percentage(c.correct,c.count),duration(c.seconds/c.count)])row.append(el("td","",v));return row}));
  const last=d.cycles.filter(c=>c.rows.length).at(-1);
  if(last){$("motifRows").replaceChildren(...categories.slice(1).flatMap(c=>{const matching=last.rows.filter(r=>c[2].some(t=>bank.find(p=>p.id===r.id)?.themes?.includes(t)));if(!matching.length)return [];const correct=matching.filter(r=>r.correct).length,block=el("div","stats-motif"),head=el("div"),track=el("div","stat-bar-bg"),fill=el("div","stat-bar-fill");head.append(el("span","",c[1]),el("strong","",percentage(correct,matching.length)));fill.style.width=100*correct/matching.length+"%";track.append(fill);block.append(head,track,el("small","",correct+" / "+matching.length+" opgaven · cyclus "+last.cycle));return [block]}))}
  if(!$("motifRows").children.length)$("motifRows").textContent="Nog geen individuele resultaten beschikbaar.";
  $("errorCount").textContent=fmt(d.attention.length);$("repeatCount").textContent=fmt(d.repeat);$("recoveredCount").textContent=fmt(d.recovered);$("detailNotice").hidden=!d.missing;$("noAttention").hidden=!!d.attention.length;
  $("attentionRows").replaceChildren(...d.attention.map(p=>{const tr=el("tr"),name=el("td");name.append(el("strong","","Opgave "+(bank.findIndex(q=>q.id===p.id)+1)),el("small","",names(p.puzzle).join(" · ")||"Tactiek"));tr.append(name);for(let i=1;i<=5;i++){const r=p.results[i];const cell=el("td",r?r.correct?"result-ok":"result-wrong":"result-unknown",r?r.correct?"✓":"×":"—");cell.title=r?(r.correct?"In één keer goed":"Niet in één keer goed")+(r.revealed?" · oplossing bekeken":"")+(Number.isInteger(r.wrongMoves)?" · "+r.wrongMoves+" foutieve zetten":""):"Niet beschikbaar";tr.append(cell)}tr.append(el("td",p.recovered?"result-ok":"",p.recovered?"Overwonnen":p.repeat?"Herhaalde fout":"Aandachtspunt"));return tr}));
 }catch(e){$("statsError").textContent="Statistieken konden niet worden geladen: "+e.message;$("statsError").hidden=false}
}
render();
