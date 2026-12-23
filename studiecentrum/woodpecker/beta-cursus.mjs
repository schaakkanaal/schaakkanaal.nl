import {api,ACCOUNT,VERSION} from "./beta-progress.mjs?v=0.2.1";
import {localDay,dayLabel,tick} from "./schedule.mjs?v=0.2.1";
const spaToken=new URL(import.meta.url).searchParams.get("spa");
if(document.getElementById("course-status")&&(!spaToken||spaToken===document.body.dataset.schaakNavigation)){
const nodes=new Map([...document.querySelectorAll("[id]")].map(node=>[node.id,node]));const $=id=>nodes.get(id),lifecycle=new AbortController();
let serial=0,snapshot=null,resetting=false;
function status(message=""){
 $("reset-status").textContent=message;
 $("reset-status").hidden=!message;
}
function redirectError(e){
 if(e.status===401){location.replace(ACCOUNT+"?view=login");return true}
 if(e.status===403){location.replace("../");return true}
 return false;
}
function render(data){
 if(!data?.accountId||data.version!==VERSION||!Number.isSafeInteger(data.revision)||data.revision<0||!("state" in data))throw Error("Ongeldige voortgang");
 // Preview the same calendar transition as training, without saving or changing the reset snapshot.
 const s=data.state?{...data.state,history:[...data.state.history],cycleResults:{...data.state.cycleResults}}:null;
 const today=localDay(),day=Math.max(today,Number.isInteger(s?.simDay)?s.simDay:today);
 if(s)tick(s,day);
 $("homeCycleStatus").hidden=!s;
 $("homeCycleLabel").textContent=s?(s.phase==="done"?"Cursus voltooid":"Cyclus "+s.cycle):"";
 $("homeDayLabel").textContent=s?(s.phase==="done"?"5 / 5 cycli":s.phase==="rest"?"Rust tot "+dayLabel(s.restUntil):"Dag "+Math.max(1,day-s.startDay+1)+" / "+s.targetDays):"";
 $("homeTrainingTitle").textContent=s?.phase==="done"?"Training voltooid":s?"Hervat training":"Start Woodpecker";
 $("homeTrainingAction").textContent=s?.phase==="done"?"Bekijk voltooiing":s?"Verder trainen":"Start training";
 $("homeProgress").hidden=!s;
 if(s){
  $("homeProgressText").textContent=s.phase==="done"?"Alle vijf cycli voltooid":s.phase==="rest"?"Cyclus "+s.cycle+" afgerond":s.results.length+" opgaven voltooid";
  const bar=$("homeProgressBar");bar.max=5;bar.value=Math.min(5,s.history.length+(s.phase==="train"&&s.cycle>1?s.results.length/Math.max(1,s.set.length):0));
 }else{$("homeProgressText").textContent="";$("homeProgressBar").value=0}
 snapshot=data;
 $("course-reset-controls").hidden=!s;
 $("course-reset").disabled=false;
 $("course-status").hidden=true;$("course-menu").hidden=false;
}
function dialogBusy(busy){
 resetting=busy;$("reset-cancel").disabled=busy;$("reset-confirm").disabled=busy;$("course-reset").disabled=busy;
 $("reset-dialog-status").textContent=busy?"Voortgang wissen…":"";
}
function closeDialog(){if($("reset-dialog").open)$("reset-dialog").close()}
async function load(message=""){
 const n=++serial;snapshot=null;dialogBusy(false);closeDialog();
 $("course-reset-controls").hidden=true;$("course-menu").hidden=true;$("course-status").hidden=false;$("course-status").textContent="Cursus laden…";status(message);
 try{
  const data=await api("courses/woodpecker/progress");
  if(n!==serial)return;render(data);
 }catch(e){
  if(n!==serial)return;
  if(redirectError(e))return;
  $("course-status").textContent="De cursus kon niet worden geladen. Vernieuw de pagina om opnieuw te proberen.";
 }
}
$("course-reset").onclick=()=>{
 if(resetting||!snapshot?.state||$("reset-dialog").open)return;
 dialogBusy(false);$("reset-dialog").showModal();$("reset-cancel").focus();
};
$("reset-cancel").onclick=()=>{if(!resetting){closeDialog();$("course-reset").focus()}};
$("reset-dialog").addEventListener("cancel",e=>{if(resetting)e.preventDefault()});
$("reset-confirm").onclick=async()=>{
 if(resetting||!snapshot?.state||!$("reset-dialog").open)return;
 const n=serial,{accountId,version,revision}=snapshot;
 dialogBusy(true);status();
 try{
  const data=await api("courses/woodpecker/progress",{accountId,version,revision,state:null});
  if(n!==serial)return;
  if(data?.accountId!==accountId||data.version!==version||data.revision!==revision+1)throw Error("Reset niet bevestigd");
  closeDialog();dialogBusy(false);render({...data,state:null});
  status("Je voortgang is gewist. Je kunt nu opnieuw beginnen.");
  $("course-menu").querySelector(".training-card")?.focus();
 }catch(e){
  if(n!==serial)return;
  closeDialog();dialogBusy(false);snapshot=null;$("course-reset-controls").hidden=true;
  if(redirectError(e))return;
  // Never retry a destructive write with a newer revision or another account.
  await load(e.status===409?"Je voortgang of account is intussen gewijzigd. De reset is geweigerd. Controleer je actuele voortgang.":"Het wissen is niet bevestigd. De actuele voortgang wordt opnieuw geladen; controleer het resultaat.");
 }
};
function dispose(){serial++;snapshot=null;closeDialog();$("course-menu").hidden=true;$("course-reset-controls").hidden=true}
window.addEventListener("pageshow",e=>{if(e.persisted)load()},{signal:lifecycle.signal});
window.addEventListener("pagehide",dispose,{signal:lifecycle.signal});
window.addEventListener("schaak:beforepageleave",e=>{if(resetting)e.detail.waitUntil(false)},{signal:lifecycle.signal});
window.addEventListener("schaak:beforepagechange",()=>{dispose();lifecycle.abort()},{once:true,signal:lifecycle.signal});
load();

}
