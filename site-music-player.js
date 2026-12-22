/* Schaakkanaal persistent music player
 * Shared audio instance + lightweight same-origin page navigation.
 * Each page opts in with <div id="siteMusicPlayerSlot"></div>.
 */
(() => {
  if (window.SchaakMusicPlayer) return;
  const STORE = "schaakkanaal-site-music-v2";
  const audio = new Audio();
  audio.preload = "metadata";
  audio.volume = 0.8;
  const state = { library: [], queue: [], currentId: null, shuffle: false, repeat: false, expanded: false };

  // Count actual playback time and send it in small, reliable batches.
  let musicStartedAt = null;
  let musicAccumulatedMs = 0;
  let musicFlushTimer = null;

  function sendAccumulatedMusicTime() {
    const stats = window.SchaakkanaalStats;
    if (!stats || typeof stats.track !== "function") return;

    while (musicAccumulatedMs >= 1000) {
      const seconds = Math.min(300, Math.floor(musicAccumulatedMs / 1000));
      musicAccumulatedMs -= seconds * 1000;
      stats.track("music_listen_time", { duration_seconds: seconds });
    }
  }

  function flushMusicTime() {
    if (musicStartedAt !== null) {
      const now = Date.now();
      musicAccumulatedMs += Math.max(0, now - musicStartedAt);
      musicStartedAt = now;
    }
    sendAccumulatedMusicTime();
  }

  function startMusicTimer() {
    if (musicStartedAt !== null) return;
    musicStartedAt = Date.now();
    if (musicFlushTimer === null) {
      musicFlushTimer = setInterval(flushMusicTime, 30000);
    }
  }

  function stopMusicTimer() {
    if (musicStartedAt !== null) {
      musicAccumulatedMs += Math.max(0, Date.now() - musicStartedAt);
      musicStartedAt = null;
    }
    if (musicFlushTimer !== null) {
      clearInterval(musicFlushTimer);
      musicFlushTimer = null;
    }
    sendAccumulatedMusicTime();
  }

  const $ = (selector) => document.querySelector(selector);
  const fmt = (n) => Number.isFinite(n) ? Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2,"0") : "0:00";
  const song = (id) => state.library.find(item => String(item.id) === String(id));
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify({library:state.library,queue:state.queue,currentId:state.currentId,volume:audio.volume,shuffle:state.shuffle,repeat:state.repeat})); } catch (_) {}
  }
  function restore() {
    try {
      const s=JSON.parse(localStorage.getItem(STORE)||"{}");
      if(Array.isArray(s.library)) state.library=s.library;
      if(Array.isArray(s.queue)) state.queue=s.queue.map(String);
      if(s.currentId!=null) state.currentId=String(s.currentId);
      if(Number.isFinite(s.volume)) audio.volume=Math.max(0,Math.min(1,s.volume));
      state.shuffle=!!s.shuffle; state.repeat=!!s.repeat;
    } catch (_) {}
  }
  function buildUI() {
    if ($("#sgpStyles")) return;
    const style=document.createElement("style"); style.id="sgpStyles";
    style.textContent=`
      .sgp{position:relative;z-index:50;color:#edf3f8;font:13px Arial,sans-serif}
      .sgp-main{display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid #536a7d;border-top:2px solid #e8ad43;border-radius:12px;background:linear-gradient(125deg,#142c40,#091725);box-shadow:0 7px 22px #0005;min-width:250px;max-width:430px}
      .sgp-meta{display:grid;gap:2px;min-width:75px;flex:1}.sgp-title{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}.sgp-artist{font-size:10px;color:#aabaca;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
      .sgp button{border:0;background:transparent;color:#eaf0f5;border-radius:7px;padding:6px;cursor:pointer;font-size:15px}.sgp button:hover{background:#ffffff18;color:#ffd27a}
      .sgp .sgp-play{width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#ffd27a,#d99424);color:#152637;font-weight:bold}
      .sgp-list-toggle{white-space:nowrap}.sgp-count{font-size:10px;color:#ffd27a}
      .sgp-panel{position:absolute;right:0;top:calc(100% + 8px);width:min(330px,calc(100vw - 24px));max-height:55vh;overflow:auto;padding:13px;border:1px solid #536a7d;border-top:2px solid #e8ad43;border-radius:12px;background:#0d2031;box-shadow:0 12px 30px #0009}
      .sgp-panel-head{display:flex;justify-content:space-between;align-items:center;color:#ffd27a}.sgp-queue{list-style:none;padding:0;margin:10px 0}.sgp-queue li{display:flex;gap:6px;align-items:center;padding:7px 2px;border-bottom:1px solid #ffffff18}.sgp-queue li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sgp-queue li.active span{color:#ffd27a}.sgp-empty{color:#aabaca;font-size:11px}.sgp-link{color:#ffd27a;font-size:11px}
      .sgp-progress{display:flex;align-items:center;gap:5px;font-size:9px;color:#b8c6d2}.sgp-progress input{width:70px;accent-color:#e8ad43}
      .sgp-volume{position:relative;display:flex;align-items:center;flex:none;color:#ffd27a}.sgp-volume svg{width:17px;height:17px;display:block}.sgp-volume-popup{display:none;position:absolute;top:100%;left:50%;transform:translateX(-50%);padding-top:8px;z-index:60}.sgp-volume:hover .sgp-volume-popup,.sgp-volume:has(:focus-visible) .sgp-volume-popup,.sgp-volume.open .sgp-volume-popup{display:block}.sgp-volume-inner{display:flex;flex-direction:column;align-items:center;gap:6px;padding:9px 7px;border:1px solid #536a7d;border-radius:9px;background:#0d2031;box-shadow:0 6px 16px #0007}.sgp-volume input{writing-mode:vertical-lr;direction:rtl;width:22px!important;height:90px!important;min-width:0!important;margin:0!important;padding:0!important;accent-color:#e8ad43;cursor:pointer;background:transparent!important;border:0!important}.sgp-volume-value{font-size:10px;color:#ffd27a}
      @media(max-width:850px){.sgp-main{min-width:0;max-width:100%;gap:3px;padding:5px 7px}.sgp-meta{max-width:100px}.sgp-title,.sgp-artist{max-width:100px}.sgp-progress{display:none}}
    `;
    document.head.appendChild(style);
  }
  function render() {
    const root=$("#schaakGlobalPlayer"); if(!root) return;
    const current=song(state.currentId);
    root.querySelector(".sgp-title").textContent=current?.title||"Community Muziek";
    root.querySelector(".sgp-artist").textContent=current?.artist||(audio.src?"Schaakkanaal":"Kies een nummer");
    root.querySelector(".sgp-count").textContent=String(state.queue.length);
    root.querySelector(".sgp-play").textContent=audio.paused?"▶":"Ⅱ";
    root.querySelector(".sgp-current").textContent=fmt(audio.currentTime);
    root.querySelector(".sgp-duration").textContent=fmt(audio.duration);
    const seek=root.querySelector(".sgp-seek"); if(document.activeElement!==seek) seek.value=audio.duration?String(Math.round(audio.currentTime/audio.duration*1000)):"0";
    const volume=root.querySelector(".sgp-volume-slider");if(volume&&document.activeElement!==volume)volume.value=String(Math.round(audio.volume*100));
    root.querySelector(".sgp-volume-value").textContent=Math.round(audio.volume*100)+"%";
    root.querySelector(".sgp-panel").hidden=!state.expanded;
    root.querySelector(".sgp-empty").hidden=state.queue.length>0;
    const list=root.querySelector(".sgp-queue"); list.replaceChildren();
    state.queue.forEach((id)=>{
      const s=song(id),li=document.createElement("li"); if(String(id)===String(state.currentId))li.classList.add("active");
      const label=document.createElement("span"); label.textContent=s?.title||"Nummer";
      const play=document.createElement("button"); play.textContent="▶"; play.title="Afspelen"; play.onclick=()=>playId(id);
      const remove=document.createElement("button"); remove.textContent="×"; remove.title="Verwijderen"; remove.onclick=()=>removeFromQueue(id);
      li.append(label,play,remove); list.append(li);
    });
  }
  function mount() {
    buildUI();
    const slot=$("#siteMusicPlayerSlot");
    if(!slot)return;
    let root=$("#schaakGlobalPlayer");
    if(!root){
      root=document.createElement("section"); root.id="schaakGlobalPlayer"; root.className="sgp";
      root.innerHTML=`<div class="sgp-main"><div class="sgp-meta"><strong class="sgp-title">Community Muziek</strong><span class="sgp-artist">Kies een nummer</span></div><div class="sgp-progress"><span class="sgp-current">0:00</span><input class="sgp-seek" type="range" min="0" max="1000" value="0" aria-label="Positie in nummer"><span class="sgp-duration">0:00</span></div><button data-act="previous" title="Vorig nummer" aria-label="Vorig nummer">⏮</button><button class="sgp-play" data-act="toggle" aria-label="Afspelen">▶</button><button data-act="next" title="Volgend nummer" aria-label="Volgend nummer">⏭</button><div class="sgp-volume"><button type="button" class="sgp-volume-toggle" aria-label="Muziekvolume" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg></button><div class="sgp-volume-popup"><div class="sgp-volume-inner"><span class="sgp-volume-value">80%</span><input class="sgp-volume-slider" type="range" min="0" max="100" step="1" value="80" aria-label="Muziekvolume"></div></div></div><button class="sgp-list-toggle" data-act="expand" aria-label="Afspeellijst">☷ <span class="sgp-count">0</span></button></div><div class="sgp-panel" hidden><div class="sgp-panel-head"><strong>Jouw afspeellijst</strong><div><button data-act="shuffle">🔀</button><button data-act="repeat">🔁</button><button data-act="close">×</button></div></div><ol class="sgp-queue"></ol><p class="sgp-empty">Je afspeellijst is nog leeg. Voeg nummers toe op de muziekpagina.</p><a class="sgp-link" href="/muziek.html">Naar Community Muziek</a></div>`;
    }
    if(root.parentElement!==slot)slot.append(root);
    render();
  }
  function setLibrary(items){state.library=Array.isArray(items)?items:[];state.queue=state.queue.filter(id=>song(id));persist();render();}
  function setQueue(ids){state.queue=Array.isArray(ids)?ids.map(String).filter(id=>song(id)):[];persist();render();}
  async function playSong(item,opts={}){
    if(!item?.filename)return;
    state.currentId=String(item.id);
    if(Array.isArray(opts.queue))state.queue=opts.queue.map(String);
    if(opts.addToQueue&&!state.queue.includes(state.currentId))state.queue.push(state.currentId);
    const src=new URL("/muziek/"+encodeURIComponent(item.filename),location.origin).href;
    if(audio.src!==src){audio.src=src;audio.load();}
    persist();render();
    try{await audio.play();}catch(e){console.warn("Afspelen mislukt",e);}
  }
  async function playId(id){const s=song(id);if(s)await playSong(s);}
  function removeFromQueue(id){state.queue=state.queue.filter(x=>x!==String(id));persist();render();}
  function next(){
    if(!state.queue.length)return;
    const i=state.queue.indexOf(String(state.currentId));
    if(state.shuffle&&state.queue.length>1){let n=i;while(n===i)n=Math.floor(Math.random()*state.queue.length);playId(state.queue[n]);}
    else if(i+1<state.queue.length)playId(state.queue[i+1]);
    else if(state.repeat)playId(state.queue[0]);
  }
  function previous(){if(audio.currentTime>3){audio.currentTime=0;return;}const i=state.queue.indexOf(String(state.currentId));if(i>0)playId(state.queue[i-1]);else audio.currentTime=0;}
  const SPA_PATHS = new Set(["/", "/index.html", "/muziek.html", "/communitybots.html", "/taal.html", "/analyse/", "/analyse/index.html", "/Toernooi-resultaten/", "/Toernooi-resultaten/index.html", "/contact/", "/contact/index.html", "/triviant/", "/triviant/index.html", "/naroditsky-memorial/", "/naroditsky-memorial/index.html", "/studiecentrum/", "/studiecentrum/index.html", "/studiecentrum/speedrun-academie/", "/studiecentrum/speedrun-academie/index.html", "/studiecentrum/woodpecker/", "/studiecentrum/woodpecker/index.html", "/studiecentrum/woodpecker/training.html", "/studiecentrum/woodpecker/statistieken.html", "/studiecentrum/woodpecker/inhoud.html", "/studiecentrum/woodpecker/uitleg.html", "/studiecentrum/woodpecker/wetenschap.html", "/studiecentrum/woodpecker/samenstelling.html"]);
  let navigationSequence=0, renderedURL=location.href;
  const scrollToHash=hash=>{try{document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();}catch{}};
  function navigate(url,push=true){
    const target=new URL(url,location.href);
    const sequence=++navigationSequence, spaToken=Date.now()+"-"+sequence;
    if(target.origin!==location.origin || !SPA_PATHS.has(target.pathname)){location.href=target.href;return;}
    const current=new URL(renderedURL);
    if(target.pathname===current.pathname&&target.search===current.search&&target.hash){if(push)history.pushState({}, "",target.href);renderedURL=target.href;scrollToHash(target.hash);return;}
    fetch(target.href,{headers:{"X-Requested-With":"SchaakMusicPlayer"},cache:target.pathname.startsWith("/studiecentrum/")?"no-cache":"default"}).then(r=>{if(!r.ok)throw Error("Pagina laden mislukt");return r.text();}).then(async source=>{
      if(sequence!==navigationSequence)return;
      const parsed=new DOMParser().parseFromString(source,"text/html");
      const pending=[];
      window.dispatchEvent(new CustomEvent("schaak:beforepageleave",{detail:{url:target.href,waitUntil:promise=>pending.push(Promise.resolve(promise))}}));
      let allowed=false;
      try{allowed=(await Promise.all(pending)).every(result=>result!==false)}catch(error){console.warn("Veilig navigeren mislukt",error)}
      if(sequence!==navigationSequence)return;
      if(!allowed){if(!push&&location.href!==renderedURL)history.pushState({},"",renderedURL);return;}
      window.dispatchEvent(new CustomEvent("schaak:beforepagechange",{detail:{url:target.href}}));
      // Resolve relative assets against the destination page, not the page being left.
      const base=parsed.createElement("base");base.href=target.href;parsed.head.prepend(base);
      const root=$("#schaakGlobalPlayer"),style=$("#sgpStyles");
      document.title=parsed.title||document.title;
      const headNodes=[...parsed.head.childNodes].filter(n=>!(n.nodeType===1&&n.tagName==="SCRIPT"));
      document.head.replaceChildren(...headNodes.map(n=>n.cloneNode(true)));
      if(style)document.head.append(style);
      const scripts=[...parsed.body.querySelectorAll("script")];
      const bodyNodes=[...parsed.body.childNodes].filter(n=>!(n.nodeType===1&&n.tagName==="SCRIPT")&&!(n.nodeType===1&&n.id==="schaakGlobalPlayer"));
      document.body.className = parsed.body.className;
      document.body.dataset.schaakNavigation=spaToken;
      document.body.replaceChildren(...bodyNodes.map(n=>n.cloneNode(true)));
      if(root){const slot=$("#siteMusicPlayerSlot");if(slot)slot.append(root);}
      if(push)history.pushState({}, "",target.href);
      renderedURL=target.href;
      const loadScript=old=>new Promise((resolve,reject)=>{
        if(sequence!==navigationSequence){resolve();return;}
        const s=document.createElement("script");
        [...old.attributes].forEach(a=>s.setAttribute(a.name,a.value));
        s.dataset.schaakNavigation=spaToken;
        const src=old.getAttribute("src");
        if(src){
          const u=new URL(src,target.href);
          if(old.type==="module")u.searchParams.set("spa",spaToken);
          else s.async=false;
          s.src=u.href;
        }else s.textContent=old.textContent;
        if(src||old.type==="module"){s.onload=resolve;s.onerror=reject;}
        document.body.append(s);
        if(!src&&old.type!=="module")resolve();
      });
      if(target.pathname.startsWith("/triviant/")||target.pathname.startsWith("/naroditsky-memorial/")||target.pathname.startsWith("/studiecentrum/")){scripts.reduce((p,old)=>p.then(()=>loadScript(old)),Promise.resolve()).catch(e=>console.warn("Spelscript laden mislukt",e));}else{scripts.forEach(old=>loadScript(old).catch(e=>console.warn("Script laden mislukt",e)));}
      mount();
      window.dispatchEvent(new CustomEvent("schaak:pagechange",{detail:{url:target.href}}));
      if(target.hash)setTimeout(()=>{if(sequence===navigationSequence)scrollToHash(target.hash);},40);else window.scrollTo(0,0);
    }).catch(e=>{if(sequence===navigationSequence){console.warn("Navigatie via speler mislukt",e);if(new URL(renderedURL).pathname==="/studiecentrum/woodpecker/training.html"){if(!push&&location.href!==renderedURL)history.pushState({},"",renderedURL);alert("Pagina kon niet worden geladen. Probeer opnieuw.");}else location.href=target.href;}});
  }
  document.addEventListener("click",e=>{
    const player=$("#schaakGlobalPlayer");
    if(state.expanded&&player&&!player.contains(e.target)){state.expanded=false;render();}
    const vol=player?.querySelector(".sgp-volume");if(vol){const toggle=vol.querySelector(".sgp-volume-toggle");if(e.target.closest(".sgp-volume-toggle")){const open=vol.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open));return;}if(!vol.contains(e.target)){vol.classList.remove("open");toggle.setAttribute("aria-expanded","false");}}
    const action=e.target.closest("#schaakGlobalPlayer [data-act]");
    if(action){e.preventDefault();switch(action.dataset.act){case"toggle":if(audio.paused){if(!audio.src&&state.currentId)playId(state.currentId);else if(audio.src)audio.play().catch(e=>console.warn("Afspelen mislukt",e));else if(state.queue.length)playId(state.queue[0]);}else audio.pause();break;case"previous":previous();break;case"next":next();break;case"expand":state.expanded=!state.expanded;render();break;case"close":state.expanded=false;render();break;case"shuffle":state.shuffle=!state.shuffle;persist();break;case"repeat":state.repeat=!state.repeat;persist();break;}return;}
    const link=e.target.closest("a[href]");
    if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||link.target||link.hasAttribute("download"))return;
    const u=new URL(link.href,location.href);
    if(u.origin!==location.origin||u.protocol!=="http:"&&u.protocol!=="https:"||!SPA_PATHS.has(u.pathname)||u.pathname===location.pathname&&u.hash)return;
    e.preventDefault();navigate(u.href,true);
  });
  document.addEventListener("input",e=>{if(e.target.matches("#schaakGlobalPlayer .sgp-volume-slider")){audio.volume=Math.max(0,Math.min(1,Number(e.target.value)/100));e.target.closest(".sgp-volume").querySelector(".sgp-volume-value").textContent=Math.round(audio.volume*100)+"%";persist();return;}if(e.target.matches("#schaakGlobalPlayer .sgp-seek")&&Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(e.target.value)/1000;});
  window.addEventListener("popstate",()=>navigate(location.href,false));
  audio.addEventListener("volumechange",()=>{persist();const value=$("#schaakGlobalPlayer .sgp-volume-value");if(value)value.textContent=Math.round(audio.volume*100)+"%";const slider=$("#schaakGlobalPlayer .sgp-volume-slider");if(slider&&document.activeElement!==slider)slider.value=String(Math.round(audio.volume*100));});
  audio.addEventListener("play",render);audio.addEventListener("pause",()=>{stopMusicTimer();render();});audio.addEventListener("loadedmetadata",render);audio.addEventListener("timeupdate",()=>{const r=$("#schaakGlobalPlayer");if(r){r.querySelector(".sgp-current").textContent=fmt(audio.currentTime);r.querySelector(".sgp-duration").textContent=fmt(audio.duration);const seek=r.querySelector(".sgp-seek");if(seek&&document.activeElement!==seek)seek.value=audio.duration?String(Math.round(audio.currentTime/audio.duration*1000)):"0";}});
  audio.addEventListener("playing",startMusicTimer);
  audio.addEventListener("waiting",stopMusicTimer);
  audio.addEventListener("ended",()=>{stopMusicTimer();next();});
  audio.addEventListener("error",stopMusicTimer);
  window.addEventListener("pagehide",stopMusicTimer);
  window.addEventListener("pageshow",()=>{if(!audio.paused&&!audio.ended)startMusicTimer();});
  restore();

  // Load the saved Community Muziek playlist on page startup.
  // This lets the homepage show the user's playlist before visiting muziek.html.
  async function loadSavedPlaylistOnStartup() {
    const savedIds = (() => {
      try {
        const value = JSON.parse(localStorage.getItem("schaakkanaal-community-playlist") || "[]");
        return Array.isArray(value) ? value.map(String) : [];
      } catch (_) {
        return [];
      }
    })();
    if (!savedIds.length) { render(); return; }

    const title = $("#schaakGlobalPlayer .sgp-artist");
    if (title && !state.library.length) title.textContent = "Afspeellijst laden…";
    try {
      const response = await fetch("https://api.schaakkanaal.nl/api/songs");
      if (!response.ok) throw new Error("Muziekbibliotheek niet beschikbaar");
      const items = await response.json();
      if (!Array.isArray(items)) throw new Error("Ongeldige muziekbibliotheek");
      setLibrary(items);
      setQueue(savedIds);
      render();
    } catch (error) {
      console.warn("Opgeslagen afspeellijst kon niet automatisch worden geladen:", error);
      // Keep any previously restored playlist visible if the API is temporarily unavailable.
      render();
    }
  }

  window.SchaakMusicPlayer={supportsPageLeave:true,audio,setLibrary,setQueue,playSong,playId,addToQueue(id){id=String(id);if(!state.queue.includes(id))state.queue.push(id);persist();render();},removeFromQueue,getQueue:()=>state.queue.slice(),getCurrentId:()=>state.currentId,isPlaying:()=>!audio.paused,pause:()=>audio.pause(),resume:()=>audio.play(),setShuffle(v){state.shuffle=!!v;persist();},setRepeat(v){state.repeat=!!v;persist();},render,navigate};
  mount();
  loadSavedPlaylistOnStartup();
  window.addEventListener("DOMContentLoaded",mount);
})();
