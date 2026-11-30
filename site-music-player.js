/* Schaakkanaal persistent music player
 * Shared audio instance + lightweight same-origin page navigation.
 * Each page opts in with <div id="siteMusicPlayerSlot"></div>.
 */
(() => {
  if (window.SchaakMusicPlayer) return;
  const STORE = "schaakkanaal-site-music-v2";
  const SHELL_VERSION = "v0.2.0-test";
  const audio = new Audio();
  audio.preload = "metadata";
  audio.volume = 0.8;
  const state = { library: [], queue: [], currentId: null, shuffle: false, repeat: false, expanded: false };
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
      .sgp-list-toggle{white-space:nowrap}.sgp-count{font-size:10px;color:#ffd27a}.sgp button[aria-pressed="true"]{color:#ffd27a;background:#ffffff18}
      .sgp-panel{position:absolute;right:0;top:calc(100% + 8px);width:min(330px,calc(100vw - 24px));max-height:55vh;overflow:auto;padding:13px;border:1px solid #536a7d;border-top:2px solid #e8ad43;border-radius:12px;background:#0d2031;box-shadow:0 12px 30px #0009}
      .sgp-panel-head{display:flex;justify-content:space-between;align-items:center;color:#ffd27a}.sgp-queue{list-style:none;padding:0;margin:10px 0}.sgp-queue li{display:flex;gap:6px;align-items:center;padding:7px 2px;border-bottom:1px solid #ffffff18}.sgp-queue li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sgp-queue li.active span{color:#ffd27a}.sgp-empty{color:#aabaca;font-size:11px}.sgp-link{color:#ffd27a;font-size:11px}
      .sgp-progress{display:flex;align-items:center;gap:5px;font-size:9px;color:#b8c6d2}.sgp-progress input{width:70px;accent-color:#e8ad43}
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
    root.querySelector(".sgp-panel").hidden=!state.expanded;
    root.querySelector('[data-act="shuffle"]').setAttribute("aria-pressed",String(state.shuffle));
    root.querySelector('[data-act="repeat"]').setAttribute("aria-pressed",String(state.repeat));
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
      root.innerHTML=`<div class="sgp-main"><div class="sgp-meta"><strong class="sgp-title">Community Muziek</strong><span class="sgp-artist">Kies een nummer</span></div><div class="sgp-progress"><span class="sgp-current">0:00</span><input class="sgp-seek" type="range" min="0" max="1000" value="0" aria-label="Positie in nummer"><span class="sgp-duration">0:00</span></div><button data-act="previous" title="Vorig nummer" aria-label="Vorig nummer">⏮</button><button class="sgp-play" data-act="toggle" aria-label="Afspelen">▶</button><button data-act="next" title="Volgend nummer" aria-label="Volgend nummer">⏭</button><button class="sgp-list-toggle" data-act="expand" aria-label="Afspeellijst">☷ <span class="sgp-count">0</span></button></div><div class="sgp-panel" hidden><div class="sgp-panel-head"><strong>Jouw afspeellijst</strong><div><button data-act="shuffle" aria-label="Shuffle" title="Shuffle">🔀</button><button data-act="repeat" aria-label="Herhalen" title="Herhalen">🔁</button><button data-act="close">×</button></div></div><ol class="sgp-queue"></ol><p class="sgp-empty">Je afspeellijst is nog leeg. Voeg nummers toe op de muziekpagina.</p><a class="sgp-link" href="/muziek.html">Naar Community Muziek</a></div>`;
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
  // Test-shell navigation is enabled only on the isolated test pages.
  const SHELL_PATHS = new Set(["/test-home.html", "/test-muziek.html"]);
  let navigationBusy = false;
  // Always use a full browser navigation. The old DOM-swapping SPA implementation
  // is intentionally removed because it could leave destination pages without styles.
  async function navigate(url, options={}) {
    const target=new URL(url,location.href);
    if(target.origin!==location.origin || !SHELL_PATHS.has(target.pathname)){location.assign(target.href);return;}
    if(navigationBusy)return;
    navigationBusy=true;
    try {
      const response=await fetch(target.href,{credentials:"same-origin"});
      if(!response.ok)throw new Error("Testpagina kon niet worden geladen");
      const parsed=new DOMParser().parseFromString(await response.text(),"text/html");
      parsed.querySelectorAll("[src],[href]").forEach(el=>{
        const attr=el.hasAttribute("src")?"src":"href", value=el.getAttribute(attr);
        if(value&&!value.startsWith("#")&&!/^(?:[a-z]+:|\\/\\/)/i.test(value))el.setAttribute(attr,new URL(value,target.href).href);
      });
      window.dispatchEvent(new Event("schaak:pagehide"));
      const root=$("#schaakGlobalPlayer");
      document.title=parsed.title||document.title;
      document.head.querySelectorAll('link[rel="stylesheet"]:not([href*="site-music-player.css"]),style[data-page-style]').forEach(n=>n.remove());
      parsed.head.querySelectorAll('link[rel="stylesheet"],style').forEach(n=>{const c=n.cloneNode(true);if(c.tagName==="STYLE")c.dataset.pageStyle="true";document.head.appendChild(c);});
      document.body.className=parsed.body.className;
      document.body.innerHTML=parsed.body.innerHTML;
      const slot=$("#siteMusicPlayerSlot");
      if(root&&slot)slot.append(root);
      for(const old of Array.from(document.body.querySelectorAll("script"))){
        if(old.src&&old.src.includes("site-music-player.js")){old.remove();continue;}
        if(old.type==="module"||old.src)continue;
        const fresh=document.createElement("script");fresh.textContent=old.textContent;old.replaceWith(fresh);
      }
      if(!options.popstate)history.pushState({musicShell:SHELL_VERSION},"",target.href);
      window.scrollTo(0,0);render();
    } catch(error){console.warn("Testnavigatie mislukt; gewone paginalading wordt gebruikt.",error);location.assign(target.href);}
    finally{navigationBusy=false;}
  }
  // Tijdelijk native browsernavigatie gebruiken. Zo wordt iedere pagina volledig
  // geladen met zijn eigen stylesheets; de SPA-wissel is uitgeschakeld tot die veilig
  // opnieuw kan worden opgebouwd. De playlist blijft bewaard via localStorage.
  document.addEventListener("click",async e=>{
    const control=e.target.closest("#schaakGlobalPlayer [data-act]");
    if(control){
      const action=control.dataset.act;
      if(action==="toggle"){if(audio.paused){if(!audio.src){const first=state.queue[0]||state.library[0]?.id;if(first!=null)await playId(first);}else await audio.play().catch(err=>console.warn(err));}else audio.pause();}
      if(action==="previous")previous();
      if(action==="next")next();
      if(action==="expand"){state.expanded=!state.expanded;render();}
      if(action==="close"){state.expanded=false;render();}
      if(action==="shuffle"){state.shuffle=!state.shuffle;persist();render();}
      if(action==="repeat"){state.repeat=!state.repeat;persist();render();}
      return;
    }
    const link=e.target.closest("a[href]");
    if(link&&!e.defaultPrevented&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&(!link.target||link.target==="_self")&&!link.hasAttribute("download")){
      const target=new URL(link.href,location.href);
      if(target.origin===location.origin&&SHELL_PATHS.has(target.pathname)){e.preventDefault();navigate(target.href);return;}
    }
    const player=$("#schaakGlobalPlayer");
    if(state.expanded&&player&&!player.contains(e.target)){state.expanded=false;render();}
  });
  document.addEventListener("input",e=>{if(e.target.matches("#schaakGlobalPlayer .sgp-seek")&&Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(e.target.value)/1000;});
  audio.addEventListener("play",render);audio.addEventListener("pause",render);audio.addEventListener("loadedmetadata",render);audio.addEventListener("timeupdate",()=>{const r=$("#schaakGlobalPlayer");if(r){r.querySelector(".sgp-current").textContent=fmt(audio.currentTime);r.querySelector(".sgp-duration").textContent=fmt(audio.duration);}});
  audio.addEventListener("ended",next);
  window.addEventListener("popstate",()=>{if(SHELL_PATHS.has(location.pathname))navigate(location.href,{popstate:true});});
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

  window.SchaakMusicPlayer={audio,setLibrary,setQueue,playSong,playId,addToQueue(id){id=String(id);if(!state.queue.includes(id))state.queue.push(id);persist();render();},removeFromQueue,getQueue:()=>state.queue.slice(),getCurrentId:()=>state.currentId,isPlaying:()=>!audio.paused,pause:()=>audio.pause(),resume:()=>audio.play(),setShuffle(v){state.shuffle=!!v;persist();},setRepeat(v){state.repeat=!!v;persist();},render,navigate};
  mount();
  loadSavedPlaylistOnStartup();
  window.addEventListener("DOMContentLoaded",mount);
})();
