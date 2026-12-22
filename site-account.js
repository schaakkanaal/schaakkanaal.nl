(() => {
 "use strict";
 if(window.SchaakAccount){window.SchaakAccount.mount();return;}
 const API="https://api.schaakkanaal.nl/study/v1/";
 let current=null,serial=0,lastCheck=0,signingOut=false;
 const q=(root,selector)=>root.querySelector(selector);
 const words={nl:{login:"Inloggen",account:"Mijn account",study:"Studiecentrum",logout:"Uitloggen",error:"Uitloggen is niet gelukt. Probeer opnieuw.",save:"Voortgang kon niet worden opgeslagen. Je bent nog ingelogd."},en:{login:"Sign in",account:"My account",study:"Study Centre",logout:"Sign out",error:"Sign-out failed. Try again.",save:"Progress could not be saved. You are still signed in."}};
 const copy=()=>words[document.documentElement.lang.toLowerCase().startsWith("en")?"en":"nl"];
 function translate(root){const t=copy();for(const [attr,label] of [["login",t.login],["label",t.account],["profile",t.account],["study",t.study],["logout",t.logout]])q(root,"[data-account-"+attr+"]").textContent=label}
 function close(root,focus=false){const toggle=q(root,"[data-account-toggle]");q(root,"[data-account-menu], .sk-account-menu").hidden=true;toggle.setAttribute("aria-expanded","false");if(focus&&!toggle.hidden)toggle.focus()}
 function show(root,signedIn){q(root,"[data-account-login]").hidden=signedIn;q(root,"[data-account-toggle]").hidden=!signedIn;if(!signedIn)close(root)}
 function message(root,value){const status=q(root,"[data-account-status]");status.textContent=value;status.hidden=!value}
 async function mount(force=false){
  const root=document.querySelector("[data-sk-account]");
  if(!root){current=null;serial++;return}
  translate(root);
  if(root===current&&!force)return;
  current=root;const id=++serial;lastCheck=Date.now();close(root);
  try{
   const response=await fetch(API+"session",{credentials:"include",cache:"no-store",signal:AbortSignal.timeout(7000)});
   if(id!==serial||!root.isConnected)return;
   if(response.status===401){show(root,false);return}
   if(!response.ok)return;
   const data=await response.json();
   if(id===serial&&root.isConnected)show(root,!!data.user?.id);
  }catch{/* The page remains freely usable; the login link is the fallback. */}
 }
 async function logout(root){
  if(signingOut)return;
  signingOut=true;const button=q(root,"[data-account-logout]");button.disabled=true;message(root,"");
  try{
   const pending=[];
   window.dispatchEvent(new CustomEvent("schaak:account-logout",{detail:{waitUntil:promise=>pending.push(Promise.resolve(promise))}}));
   if((await Promise.all(pending)).some(ok=>ok===false)){message(root,copy().save);return}
   const r=await fetch(API+"logout",{method:"POST",credentials:"include",cache:"no-store",headers:{"Content-Type":"application/json","X-Study-Request":"1"},body:"{}",signal:AbortSignal.timeout(10000)});
   if(!r.ok)throw Error("logout_failed");
   const result=await r.json();if(!result.ok)throw Error("logout_failed");
   serial++;if(current){show(current,false);message(current,"")}
   try{channel?.postMessage("logout")}catch{}
   if(location.pathname.startsWith("/studiecentrum/"))location.assign("/");
  }catch{message(root,copy().error)}
  finally{button.disabled=false;signingOut=false}
 }
 let channel=null;try{channel=new BroadcastChannel("schaakkanaal-account");channel.onmessage=e=>{if(e.data==="logout"){mount(true)}}}catch{}
 document.addEventListener("click",event=>{
  const root=current;if(!root||!root.isConnected)return;
  if(event.target.closest("[data-account-toggle]")&&root.contains(event.target)){
   const toggle=q(root,"[data-account-toggle]"),menu=q(root,".sk-account-menu"),open=menu.hidden;
   menu.hidden=!open;toggle.setAttribute("aria-expanded",String(open));message(root,"");return
  }
  if(event.target.closest("[data-account-logout]")&&root.contains(event.target)){logout(root);return}
  if(!root.contains(event.target))close(root);
 });
 document.addEventListener("keydown",event=>{if(event.key==="Escape"&&current&&!q(current,".sk-account-menu").hidden){event.preventDefault();close(current,true)}});
 window.addEventListener("schaak:pagechange",()=>mount());
 window.addEventListener("schaak:languagechange",()=>{if(current)translate(current)});
 window.addEventListener("pageshow",e=>{if(e.persisted)mount(true)});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-lastCheck>30000)mount(true)});
 window.SchaakAccount={mount};mount();
})();
