import {categories,matching} from "./categories.mjs?v=0.1.6";
const $=id=>document.getElementById(id);
try{
 const r=await fetch("./puzzles.json?v=0.1.6");if(!r.ok)throw Error();const bank=await r.json();let selected=categories.some(c=>c[0]===new URLSearchParams(location.search).get("categorie"))?new URLSearchParams(location.search).get("categorie"):"all";
 function render(){
 const cat=categories.find(c=>c[0]===selected),items=matching(bank,selected);$("catalog-count").textContent=cat[1]+" · "+items.length+" van "+bank.length+" opgaven";
 $("practice-category").hidden=!items.length;$("practice-category").href="./training.html?v=0.1.6&vrij="+encodeURIComponent(selected);
 $("category-list").replaceChildren(...categories.filter(c=>matching(bank,c[0]).length).map(c=>{const b=document.createElement("button");b.type="button";b.className="category-btn";b.textContent=c[1]+" ("+matching(bank,c[0]).length+")";b.setAttribute("aria-pressed",String(c[0]===selected));b.onclick=()=>{selected=c[0];render()};return b}));
 $("puzzle-list").replaceChildren(...items.map(p=>{const a=document.createElement("a");a.className="puzzle-card";a.href="./training.html?v=0.1.6&vrij="+encodeURIComponent(selected)+"&opgave="+encodeURIComponent(p.id);const strong=document.createElement("strong");strong.textContent="Opgave "+(bank.indexOf(p)+1);const small=document.createElement("small");small.textContent="Lichess-rating "+p.rating;const arrow=document.createElement("span");arrow.textContent="→";a.append(strong,small,arrow);return a}));
 }render();
}catch{$("catalog-error").hidden=false;$("catalog-error").textContent="De opgaven konden niet worden geladen."}
