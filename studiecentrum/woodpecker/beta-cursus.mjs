import {api,ACCOUNT} from "./beta-progress.mjs?v=0.2.1";
const $=id=>document.getElementById(id);
let serial=0;
async function load(){
 const n=++serial;
 $("course-menu").hidden=true;$("course-status").hidden=false;$("course-status").textContent="Cursus laden…";
 try{
  const data=await api("courses/woodpecker/progress");
  if(n!==serial)return;
  const s=data.state;
  $("homeTrainingTitle").textContent=s?.phase==="done"?"Training voltooid":s?"Hervat training":"Start Woodpecker";
  $("homeTrainingAction").textContent=s?.phase==="done"?"Bekijk voltooiing":s?"Verder trainen":"Start training";
  $("homeProgress").hidden=!s;
  if(s){
   $("homeProgressText").textContent=s.phase==="done"?"Alle vijf cycli voltooid":s.phase==="rest"?"Cyclus "+s.cycle+" afgerond · rustdag":"Cyclus "+s.cycle+" · "+s.results.length+" opgaven voltooid";
   const bar=$("homeProgressBar");bar.max=5;bar.value=Math.min(5,s.history.length+(s.phase==="train"&&s.cycle>1?s.results.length/Math.max(1,s.set.length):0));
  }
  $("course-status").hidden=true;$("course-menu").hidden=false;
 }catch(e){
  if(n!==serial)return;
  if(e.status===401){location.replace(ACCOUNT+"?view=login");return}
  if(e.status===403){location.replace("../beta-dashboard.html");return}
  $("course-status").textContent="De cursus kon niet worden geladen. Vernieuw de pagina om opnieuw te proberen.";
 }
}
window.addEventListener("pageshow",e=>{if(e.persisted)load()});
window.addEventListener("pagehide",()=>{serial++;$("course-menu").hidden=true});
load();
