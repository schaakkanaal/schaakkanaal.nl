(() => {
  "use strict";
  const API="https://api.schaakkanaal.nl/memorial-api";
  const page=window.memorialPage;
  if(!page||page.signal.aborted||page.token!==(document.currentScript?.dataset.schaakNavigation||null))return;
  const anchor=document.getElementById("tributeAnchor"),root=document.getElementById("memorialGuestbook");
  if(!root)return;
  const $=id=>id==="tributeAnchor"?anchor:id==="memorialGuestbook"?root:root.querySelector("#"+id);
  const t=value=>window.memorialI18n?.t(value)||value;
  const book=$("memorialGuestbook"), form=$("tributeForm"), list=$("tributeList"), status=$("tributeStatus"), more=$("tributeMore"), compose=$("tributeCompose");
  if(!book||!form||!compose)return;
  const preview=new URLSearchParams(location.search).get("guestbook-preview")==="1";
  let previewState="loading",banner=null;
  function previewNotice(){
    if(!banner)return;
    const en=window.memorialI18n?.lang==="en";
    const states={
      loading:["Privévoorvertoning laden…","Loading private preview…"],
      ready:["Privévoorvertoning · uitsluitend fictieve testberichten. Niet zichtbaar voor bezoekers.","Private preview · fictional test tributes only. Not visible to visitors."],
      denied:["Privévoorvertoning niet beschikbaar. Log in bij het beheermenu en vernieuw deze pagina.","Private preview unavailable. Sign in to the admin menu and reload this page."]
    };
    banner.textContent=states[previewState][en?1:0];
  }
  if(preview){
    banner=document.createElement("p");banner.className="muted";banner.dataset.noTranslate="";
    banner.style.cssText="text-align:center;border:1px solid #9c8050;border-radius:8px;padding:12px;color:#e5c28e";
    book.querySelector(".tribute-heading").after(banner);previewNotice();
    book.hidden=false;form.querySelectorAll("input,textarea,button[type=submit]").forEach(x=>x.disabled=true);
  }

  const key="memorial-tribute-keys-v1";
  let keys={};if(!preview)try{keys=JSON.parse(localStorage.getItem(key)||"{}")||{}}catch{}
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(keys));return true;}catch{return false;}};
  let entries=[],founder={},cursor=null,enabled=!preview,loading=false,saving=false,composerOpen=false,editing=null,pendingToken=null,privateEntry=null;
  const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,"0")).join("");
  const message=code=>({invalid:"Vul een bericht in van maximaal 1.000 tekens, zonder links.",closed:"Er worden tijdelijk geen nieuwe berichten aangenomen.",not_found:"Bericht is niet gevonden of je bewerksleutel is ongeldig.",forbidden:"Bericht is niet gevonden of je bewerksleutel is ongeldig.",rate:"Even te veel verzoeken. Probeer het straks opnieuw."})[code]||"Er ging iets mis. Probeer het opnieuw.";
  function notice(value){status.textContent=t(value);}
  async function req(path,opts={}){
    if(preview){
      if(opts.method||opts.token||!/^\/tributes(?:\?|$)/.test(path))throw Error("forbidden");
      const q=path.includes("?")?"?"+path.split("?")[1]:"";
      const r=await fetch("https://api.schaakkanaal.nl/beheer/memorial/preview"+q,{credentials:"include",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
      if(!r.ok)throw Error("unavailable");
      const result=await r.json();if(result.preview!==true)throw Error("unavailable");return result;
    }
    const headers={};if(opts.data)headers["Content-Type"]="application/json";if(opts.token)headers.Authorization="Bearer "+opts.token;
    let r;try{r=await fetch(API+path,{method:opts.method||"GET",headers,body:opts.data?JSON.stringify(opts.data):undefined,credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(10000)});}catch{throw Error("unavailable")}
    if(r.status===429)throw Error("rate");
    const result=await r.json().catch(()=>({}));if(!r.ok)throw Error(result.error||"unavailable");return result;
  }
  function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
  function action(label,fn){const b=el("button",t(label));b.type="button";b.onclick=fn;return b;}
  function renderFounder(){
    const node=$("tributeFounder"),lang=window.memorialI18n?.lang||"nl";node.replaceChildren();
    const text=founder[lang]||founder[lang==="nl"?"en":"nl"];node.hidden=!text;if(!text)return;
    const message=el("p",text);message.dataset.noTranslate="";message.dir="auto";
    node.append(message,el("strong","Dimitri Okkerse"),el("small","Founder of Schaakkanaal"));
  }
  function card(item){
    const article=el("article",undefined,"tribute-card");
    const p=el("p",item.message);p.dataset.noTranslate="";p.dir="auto";const by=el("strong",item.name||t("Anoniem"));if(item.name)by.dataset.noTranslate="";
    by.dir="auto";const details=el("small",item.country||"");details.dataset.noTranslate="";details.dir="auto";const time=el("time",new Intl.DateTimeFormat(window.memorialI18n?.lang||"nl",{dateStyle:"medium"}).format(new Date(item.created*1000)));
    time.dateTime=new Date(item.created*1000).toISOString();
    article.append(p,by,details,time);
    if(keys[item.id]){
      const controls=el("div",undefined,"tribute-own-actions");
      controls.append(action("Bewerken",()=>beginEdit(item)),action("Verwijder bericht",()=>remove(item)),action("Bewerklink kopiëren",()=>copyLink(item)));article.append(controls);
    }
    return article;
  }
  function canCompose(){return preview?previewState==="ready":enabled||!!editing;}
  function updateComposer(){
    form.hidden=!composerOpen;
    compose.textContent=t(composerOpen?"Formulier sluiten":"Laat een eerbetoon achter");
    compose.setAttribute("aria-expanded",String(composerOpen));
    compose.disabled=saving||(!composerOpen&&!canCompose());
    $("tributeSubmit").disabled=preview||saving||(!enabled&&!editing);
    $("tributeCancel").disabled=saving;
    $("tributeClosed").hidden=preview||enabled||!!editing;
  }
  function showComposer(open,focus=false){
    composerOpen=open;updateComposer();
    if(focus){
      if(open&&!preview)form.elements.name.focus({preventScroll:true});
      else if(!open&&!compose.disabled)compose.focus({preventScroll:true});
    }
  }
  compose.onclick=()=>{if(!saving&&(composerOpen||canCompose()))showComposer(!composerOpen,true);};
  function render(){
    if(page.signal.aborted)return;
    previewNotice();
    renderFounder();list.replaceChildren();if(privateEntry&&!entries.some(x=>x.id===privateEntry.id))list.append(card(privateEntry));
    for(const entry of entries)list.append(card(entry));
    if(!entries.length&&!privateEntry&&(!preview||previewState==="ready"))list.append(el("p",t("Nog geen eerbetuigingen. Wees de eerste die een herinnering deelt."),"muted"));
    more.hidden=!cursor;more.disabled=loading;
    updateComposer();
  }
  async function load(append=false){
    if(loading||page.signal.aborted)return;loading=true;more.disabled=true;
    try{const data=await req("/tributes"+(append&&cursor?"?before="+encodeURIComponent(cursor):""));if(page.signal.aborted)return;const old=append?entries:[];entries=[...old,...data.items.filter(x=>!old.some(e=>e.id===x.id))];cursor=data.next;founder=data.founder||{};enabled=!preview&&!!data.enabled;if(preview)previewState="ready";book.hidden=false;render();
    }catch{if(preview){previewState="denied";previewNotice();updateComposer();}else if(!book.hidden)notice("De berichten konden niet worden geladen.");}
    finally{loading=false;more.disabled=false;}
  }
  function beginEdit(item){if(saving||preview)return;editing=item.id;form.elements.name.value=item.name;form.elements.country.value=item.country;form.elements.message.value=item.message;$("tributeSubmit").textContent=t("Opslaan");showComposer(true);render();form.scrollIntoView({behavior:"smooth",block:"center"});form.elements.message.focus();}
  function reset(){editing=null;pendingToken=null;form.reset();$("tributeSubmit").textContent=t("Plaats je bericht");showComposer(false,!saving);}
  async function remove(item){
    if(saving||preview||!confirm(t("Wil je je bericht definitief verwijderen?")))return;
    try{await req("/tributes/"+item.id,{method:"DELETE",token:keys[item.id]});delete keys[item.id];persist();entries=entries.filter(x=>x.id!==item.id);if(privateEntry?.id===item.id)privateEntry=null;if(editing===item.id)reset();render();notice("Bericht verwijderd.");}catch(e){notice(message(e.message));}
  }
  async function copyLink(item){
    const url=new URL(location.href);url.hash="tribute-edit="+item.id+"."+keys[item.id];
    try{await navigator.clipboard.writeText(url.href);notice("Bewerklink gekopieerd. Bewaar deze privé.");}catch{prompt(t("Bewerklink"),url.href);}
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();if(preview||saving||!composerOpen||!form.reportValidity()||(!enabled&&!editing)||$("tributeSubmit").disabled)return;
    const data={name:form.elements.name.value,country:form.elements.country.value,message:form.elements.message.value,website:form.elements.website.value};
    saving=true;updateComposer();
    try{
      if(editing){const item=await req("/tributes/"+editing,{method:"PATCH",token:keys[editing],data});entries=entries.map(x=>x.id===item.id?item:x);if(privateEntry?.id===item.id)privateEntry=item;reset();notice("Bericht aangepast.");}
      else{pendingToken||=token();data.token=pendingToken;const item=await req("/tributes",{method:"POST",data});keys[item.id]=pendingToken;const saved=persist();entries=[item,...entries.filter(x=>x.id!==item.id)];reset();notice("Bericht geplaatst.");if(!saved)privateEntry=item;}
      render();
    }catch(error){notice(message(error.message));}finally{saving=false;updateComposer();if(!composerOpen&&!compose.disabled)compose.focus({preventScroll:true});}
  });
  $("tributeCancel").onclick=()=>{if(!saving){reset();render();}};more.onclick=()=>load(true);
  document.addEventListener("memorial-language-change",render,{signal:page.signal});
  async function editLink(){
    if(page.signal.aborted)return;
    const match=location.hash.match(/^#tribute-edit=([a-f0-9]{32})\.([a-f0-9]{64})$/);
    if(!match)return;
    history.replaceState(null,"",location.pathname+location.search+"#memorialGuestbook");
    try{const item=await req("/tributes/"+match[1],{token:match[2]});keys[match[1]]=match[2];persist();if(page.signal.aborted)return;privateEntry=item;book.hidden=false;render();beginEdit(item);}catch(e){book.hidden=false;notice(message(e.message));}
  }
  // Load only when the visitor approaches the bottom, or uses a private edit link.
  const start=()=>{if(preview)load();else load().then(editLink);};
  if(preview||location.hash.startsWith("#tribute-edit="))start();
  else if("IntersectionObserver" in window){
    const target=$("tributeAnchor");const io=new IntersectionObserver(items=>{if(items.some(x=>x.isIntersecting)){io.disconnect();start();}},{rootMargin:"400px"});io.observe(target);page.signal.addEventListener("abort",()=>io.disconnect(),{once:true});
  }else start();
})();
