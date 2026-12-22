import {categories} from "./categories.mjs?v=0.1.6";
import {api,ACCOUNT,VERSION} from "./beta-progress.mjs?v=0.2.1";
import {categoryName,filterPuzzles,catalogLink,validateCatalog} from "./beta-free.mjs?v=2";
const spaToken=new URL(import.meta.url).searchParams.get("spa");
if(document.getElementById("catalog-count")&&(!spaToken||spaToken===document.body.dataset.schaakNavigation)){
const nodes=new Map([...document.querySelectorAll("[id]")].map(node=>[node.id,node]));const $=id=>nodes.get(id),lifecycle=new AbortController();
const pageSize=48;
let bank=null,selected="all",page=0,request=0;
function clear(){
 bank=null;$("practice-category").hidden=true;$("catalog-pages").hidden=true;
 $("category-list").replaceChildren();$("puzzle-list").replaceChildren();
}
function render(){
 const items=filterPuzzles(bank,selected),totalPages=Math.max(1,Math.ceil(items.length/pageSize));
 page=Math.min(page,totalPages-1);
 $("catalog-count").textContent=categoryName(selected)+" · "+items.length.toLocaleString("nl-NL")+" van "+bank.length.toLocaleString("nl-NL")+" opgaven";
 $("practice-category").hidden=!items.length;$("practice-category").href=catalogLink(selected);$("practice-category").textContent=selected==="all"?"Oefen alle opgaven →":"Oefen categorie →";
 $("category-list").replaceChildren(...categories.filter(c=>filterPuzzles(bank,c[0]).length).map(c=>{
  const b=document.createElement("button");b.type="button";b.className="category-btn";b.textContent=c[1]+" ("+filterPuzzles(bank,c[0]).length+")";b.setAttribute("aria-pressed",String(c[0]===selected));
  b.onclick=()=>{selected=c[0];page=0;const url=new URL(location.href);url.searchParams.set("categorie",selected);history.replaceState(null,"",url);render();$("category-list").querySelector('[aria-pressed="true"]')?.focus()};return b;
 }));
 const indices=new Map(bank.map((p,i)=>[p.id,i+1]));
 $("puzzle-list").replaceChildren(...items.slice(page*pageSize,(page+1)*pageSize).map(p=>{
  const a=document.createElement("a");a.className="puzzle-card";a.href=catalogLink(selected,p.id);
  const title=document.createElement("strong"),small=document.createElement("small"),arrow=document.createElement("span");
  title.textContent="Opgave "+indices.get(p.id);small.textContent=p.difficulty+" · Lichess "+p.rating;arrow.textContent="→";a.append(title,small,arrow);return a;
 }));
 $("catalog-pages").hidden=totalPages<=1;$("catalog-prev").disabled=page===0;$("catalog-next").disabled=page>=totalPages-1;
 $("catalog-page").textContent="Pagina "+(page+1)+" van "+totalPages;
}
$("catalog-prev").onclick=()=>{if(bank&&page>0){page--;render()}};
$("catalog-next").onclick=()=>{if(bank&&page+1<Math.ceil(filterPuzzles(bank,selected).length/pageSize)){page++;render()}};
async function load(){
 const n=++request;clear();$("catalog-error").hidden=true;$("catalog-count").textContent="Opgaven laden…";
 try{
  const data=await api("courses/woodpecker/catalog");if(n!==request)return;
  bank=validateCatalog(data,VERSION);
  const key=new URLSearchParams(location.search).get("categorie");selected=categoryName(key)?key:"all";page=0;render();
 }catch(e){
  if(n!==request)return;clear();
  if(e.status===401){location.replace(ACCOUNT+"?view=login");return}
  if(e.status===403){location.replace("../");return}
  $("catalog-count").textContent="Opgaven niet beschikbaar";$("catalog-error").hidden=false;$("catalog-error").textContent="De opgaven konden niet worden geladen. Vernieuw de pagina.";
 }
}
window.addEventListener("pagehide",()=>{request++;clear()},{signal:lifecycle.signal});
window.addEventListener("pageshow",e=>{if(e.persisted)load()},{signal:lifecycle.signal});
window.addEventListener("schaak:beforepagechange",()=>{request++;clear();lifecycle.abort()},{once:true,signal:lifecycle.signal});
load();

}
