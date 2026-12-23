import {api,ACCOUNT} from "./woodpecker/beta-progress.mjs?v=0.2.1";
const $=id=>document.getElementById(id);
let request=0;
function hideReader(){if($("private-reader"))$("private-reader").hidden=true;if($("strategie"))$("strategie").hidden=false;}
async function checkReader(n){
 try{const response=await fetch("https://api.schaakkanaal.nl/study/v1/private-reader/access",{credentials:"include",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
 if(n===request&&response.status===204&&$("private-reader")?.isConnected){$("private-reader").hidden=false;$("strategie").hidden=true;}
 }catch{/* Leave the existing strategic course tile unchanged. */}
}

async function load(){
 const n=++request;hideReader();
 $("dashboard-modules").hidden=true;$("my-account").hidden=true;
 $("dashboard-status").hidden=false;$("dashboard-status").textContent="Account laden…";
 try{
  const data=await api("session");
  if(n!==request)return;
  if(!data.user||!Array.isArray(data.courses))throw Error("Invalid session");
  const allowed=data.courses.some(c=>c.id==="woodpecker");
  $("woodpecker").hidden=!allowed;$("woodpecker-locked").hidden=allowed;
  $("my-account").hidden=false;$("dashboard-modules").hidden=false;$("dashboard-status").hidden=true;void checkReader(n);
 }catch(e){
  if(n!==request)return;
  if(e.status===401){location.replace(ACCOUNT+"?view=login");return}
  $("dashboard-status").textContent="Het account kon niet worden geladen. Vernieuw de pagina om opnieuw te proberen.";
 }
}
window.addEventListener("pageshow",e=>{if(e.persisted)load()});
window.addEventListener("pagehide",()=>{request++;hideReader();for(const id of ["dashboard-modules","my-account"]){const el=$(id);if(el)el.hidden=true;}});
window.addEventListener("schaak:beforepagechange",()=>{request++;},{once:true});
load();

