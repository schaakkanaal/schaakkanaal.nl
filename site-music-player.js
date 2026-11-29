(function () {
  if (window.SchaakMusicPlayer) return;

  const STORAGE = "schaakkanaal-music-player-v1";
  const audio = new Audio();
  audio.preload = "metadata";
  audio.volume = 0.8;
  const state = {
    library: [],
    queue: [],
    currentId: null,
    shuffle: false,
    repeat: false,
    expanded: false,
    page: location.pathname
  };
  let analyser = null, audioContext = null, sourceNode = null, raf = 0;
  let bars = [];

  function readSaved() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) || "{}");
      if (Array.isArray(saved.queue)) state.queue = saved.queue.map(String);
      if (saved.currentId != null) state.currentId = String(saved.currentId);
      if (typeof saved.volume === "number") audio.volume = Math.max(0, Math.min(1, saved.volume));
      state.shuffle = !!saved.shuffle;
      state.repeat = !!saved.repeat;
    } catch (_) {}
  }
  function save() {
    try {
      localStorage.setItem(STORAGE, JSON.stringify({
        queue: state.queue, currentId: state.currentId,
        volume: audio.volume, shuffle: state.shuffle, repeat: state.repeat
      }));
    } catch (_) {}
  }
  function track(id) { return state.library.find(item => String(item.id) === String(id)); }
  function fmt(value) {
    if (!Number.isFinite(value)) return "0:00";
    return Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0");
  }
  function markup() {
    const root = document.createElement("section");
    root.id = "schaakGlobalPlayer";
    root.className = "sgp";
    root.innerHTML = `
      <div class="sgp-main">
        <div class="sgp-art" aria-hidden="true">♫</div>
        <div class="sgp-track"><strong class="sgp-title">Community Muziek</strong><span class="sgp-artist">Nog niets wordt afgespeeld</span></div>
        <div class="sgp-eq" aria-hidden="true">${Array.from({length:24},()=>'<i></i>').join("")}</div>
        <div class="sgp-time"><span class="sgp-current">0:00</span><input class="sgp-seek" type="range" min="0" max="1000" value="0" aria-label="Positie in nummer"><span class="sgp-duration">0:00</span></div>
        <div class="sgp-controls">
          <button type="button" data-action="previous" aria-label="Vorig nummer" title="Vorig nummer">⏮</button>
          <button type="button" class="sgp-play" data-action="toggle" aria-label="Afspelen">▶</button>
          <button type="button" data-action="next" aria-label="Volgend nummer" title="Volgend nummer">⏭</button>
        </div>
        <button type="button" class="sgp-list-toggle" data-action="expand" aria-label="Toon afspeellijst" title="Afspeellijst">☷ <span class="sgp-count">0</span></button>
      </div>
      <div class="sgp-panel" hidden>
        <div class="sgp-panel-head"><strong>Jouw afspeellijst</strong><div><button type="button" data-action="shuffle">🔀</button><button type="button" data-action="repeat">🔁</button><button type="button" data-action="close" aria-label="Sluiten">×</button></div></div>
        <ol class="sgp-queue"></ol>
        <p class="sgp-empty">Je afspeellijst is nog leeg. Voeg nummers toe op de muziekpagina.</p>
        <a class="sgp-library-link" href="muziek.html">♫ Naar Community Muziek</a>
      </div>`;
    return root;
  }
  function styles() {
    if (document.getElementById("sgpStyles")) return;
    const style = document.createElement("style");
    style.id = "sgpStyles";
    style.textContent = `
      body{padding-bottom:105px!important}
      .sgp{position:fixed;z-index:2147483000;left:clamp(10px,3vw,42px);right:clamp(10px,3vw,42px);bottom:12px;color:#f4f7fa;font:14px Arial,Segoe UI,sans-serif}
      .sgp-main,.sgp-panel{background:linear-gradient(115deg,rgba(17,42,63,.98),rgba(7,21,34,.99));border:1px solid #49647a;border-top:2px solid #e8ad43;border-radius:15px;box-shadow:0 12px 36px #0008;backdrop-filter:blur(16px)}
      .sgp-main{min-height:68px;padding:9px 14px;display:grid;grid-template-columns:46px minmax(110px,1fr) minmax(90px,1fr) minmax(140px,1.3fr) auto auto;gap:14px;align-items:center}
      .sgp-art{width:44px;height:44px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(145deg,#29465f,#102438);border:1px solid #8a682e;color:#ffd27a;font-size:25px}
      .sgp-track{min-width:0;display:grid;gap:3px}.sgp-track strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sgp-track span{font-size:11px;color:#aabaca;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .sgp-eq{height:34px;display:flex;align-items:center;justify-content:center;gap:3px}.sgp-eq i{width:3px;height:3px;border-radius:4px;background:linear-gradient(#ffe39a,#d99024);box-shadow:0 0 7px #e8ad4355}
      .sgp-time{display:grid;grid-template-columns:34px minmax(30px,1fr) 34px;gap:7px;align-items:center;color:#b9c8d5;font-size:11px;font-variant-numeric:tabular-nums}.sgp input{width:100%;accent-color:#e8ad43}
      .sgp-controls{display:flex;align-items:center;gap:6px}.sgp button{cursor:pointer;color:#e8eff5;background:transparent;border:0;border-radius:8px;padding:7px;font-size:17px}.sgp button:hover{background:#ffffff16;color:#ffd27a}.sgp .sgp-play{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#ffd27a,#d99424);color:#142332;font-size:17px}
      .sgp-list-toggle{white-space:nowrap}.sgp-count{font-size:11px;color:#ffd27a}
      .sgp-panel{position:absolute;right:0;bottom:80px;width:min(380px,calc(100vw - 24px));max-height:min(65vh,480px);overflow:auto;padding:15px}
      .sgp-panel-head{display:flex;justify-content:space-between;align-items:center;color:#ffd27a}.sgp-panel-head button{font-size:18px}.sgp-queue{list-style:none;padding:0;margin:12px 0}.sgp-queue li{display:flex;align-items:center;gap:8px;padding:8px 3px;border-bottom:1px solid #ffffff18}.sgp-queue li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sgp-queue li button{font-size:14px;padding:5px}.sgp-queue li.active span{color:#ffd27a}.sgp-empty{color:#aabaca;font-size:12px}.sgp-library-link{display:inline-block;color:#ffd27a;font-size:12px;text-decoration:none}
      .sgp.is-playing .sgp-play{color:#142332}.sgp:not(.is-playing) .sgp-eq i{height:3px!important;opacity:.5}
      @media(max-width:720px){body{padding-bottom:128px!important}.sgp{left:7px;right:7px;bottom:7px}.sgp-main{grid-template-columns:38px minmax(70px,1fr) auto auto;gap:7px;padding:8px}.sgp-art{width:36px;height:36px}.sgp-eq{display:none}.sgp-time{grid-column:1/-1;grid-row:2}.sgp-controls{grid-column:3;grid-row:1}.sgp-list-toggle{grid-column:4;grid-row:1}.sgp .sgp-play{width:36px;height:36px}}
      @media(prefers-reduced-motion:reduce){.sgp *{scroll-behavior:auto!important}}
    `;
    document.head.appendChild(style);
  }
  function ensureUI() {
    styles();
    if (!document.getElementById("schaakGlobalPlayer")) document.body.appendChild(markup());
    render();
  }
  function render() {
    const root = document.getElementById("schaakGlobalPlayer");
    if (!root) return;
    const current = track(state.currentId);
    root.querySelector(".sgp-title").textContent = current?.title || "Community Muziek";
    root.querySelector(".sgp-artist").textContent = current?.artist || (audio.src ? "Schaakkanaal" : "Nog niets wordt afgespeeld");
    root.querySelector(".sgp-count").textContent = String(state.queue.length);
    root.querySelector(".sgp-play").textContent = audio.paused ? "▶" : "Ⅱ";
    root.classList.toggle("is-playing", !audio.paused && !!audio.src);
    root.querySelector(".sgp-current").textContent = fmt(audio.currentTime);
    root.querySelector(".sgp-duration").textContent = fmt(audio.duration);
    root.querySelector(".sgp-seek").value = audio.duration ? String(Math.round(audio.currentTime / audio.duration * 1000)) : "0";
    root.querySelector(".sgp-panel").hidden = !state.expanded;
    root.querySelector(".sgp-empty").hidden = state.queue.length > 0;
    const list = root.querySelector(".sgp-queue");
    list.replaceChildren();
    state.queue.forEach((id, index) => {
      const song = track(id);
      const li = document.createElement("li");
      if (String(id) === String(state.currentId)) li.classList.add("active");
      const label = document.createElement("span");
      label.textContent = (song?.title || "Nummer") + (song?.artist ? " · " + song.artist : "");
      const play = document.createElement("button");
      play.textContent = "▶"; play.title = "Speel nummer";
      play.addEventListener("click", () => playId(id));
      const remove = document.createElement("button");
      remove.textContent = "×"; remove.title = "Verwijder nummer";
      remove.addEventListener("click", () => removeFromQueue(id));
      li.append(label, play, remove);
      list.appendChild(li);
    });
  }
  function setLibrary(songs) {
    state.library = Array.isArray(songs) ? songs : [];
    state.queue = state.queue.filter(id => track(id));
    save(); render();
  }
  function setQueue(ids) {
    state.queue = Array.isArray(ids) ? ids.map(String).filter(id => track(id)) : [];
    save(); render();
  }
  async function playSong(song, options = {}) {
    if (!song || !song.filename) return;
    state.currentId = String(song.id);
    if (Array.isArray(options.queue)) state.queue = options.queue.map(String);
    if (options.addToQueue && !state.queue.includes(String(song.id))) state.queue.push(String(song.id));
    audio.src = "muziek/" + encodeURIComponent(song.filename);
    audio.load();
    save(); render();
    try { await audio.play(); }
    catch (error) { console.warn("Muziek afspelen mislukt:", error); }
  }
  async function playId(id) {
    const song = track(id);
    if (!song) return;
    await playSong(song);
  }
  function removeFromQueue(id) {
    state.queue = state.queue.filter(item => item !== String(id));
    save(); render();
  }
  function next() {
    if (!state.queue.length) return;
    let index = state.queue.indexOf(String(state.currentId));
    if (state.shuffle && state.queue.length > 1) {
      let nextIndex = index;
      while (nextIndex === index) nextIndex = Math.floor(Math.random() * state.queue.length);
      playId(state.queue[nextIndex]); return;
    }
    if (index < 0) index = -1;
    if (index + 1 < state.queue.length) playId(state.queue[index + 1]);
    else if (state.repeat) playId(state.queue[0]);
  }
  function previous() {
    if (audio.currentTime > 3) { audio.currentTime = 0; render(); return; }
    const index = state.queue.indexOf(String(state.currentId));
    if (index > 0) playId(state.queue[index - 1]);
    else audio.currentTime = 0;
  }
  function navigate(url, push = true) {
    const target = new URL(url, location.href);
    if (target.origin !== location.origin) return;
    const current = new URL(location.href);
    if (target.pathname === current.pathname && target.search === current.search && target.hash) {
      history.pushState({}, "", target.href);
      document.querySelector(target.hash)?.scrollIntoView({behavior:"smooth"});
      return;
    }
    fetch(target.href, {headers:{"X-Requested-With":"SchaakMusicPlayer"}})
      .then(response => { if (!response.ok) throw new Error("Pagina laden mislukt"); return response.text(); })
      .then(html => {
        const parsed = new DOMParser().parseFromString(html, "text/html");
        const oldRoot = document.getElementById("schaakGlobalPlayer");
        const oldStyle = document.getElementById("sgpStyles");
        document.title = parsed.title || document.title;
        document.head.replaceChildren(...Array.from(parsed.head.childNodes).map(node => node.cloneNode(true)));
        if (oldStyle) document.head.appendChild(oldStyle);
        const scripts = Array.from(parsed.body.querySelectorAll("script"));
        const nodes = Array.from(parsed.body.childNodes).filter(node => node.nodeName !== "SCRIPT");
        document.body.replaceChildren(...nodes.map(node => node.cloneNode(true)));
        if (oldRoot) document.body.appendChild(oldRoot); else ensureUI();
        scripts.forEach(oldScript => {
          const script = document.createElement("script");
          for (const attr of oldScript.attributes) script.setAttribute(attr.name, attr.value);
          script.textContent = oldScript.textContent;
          document.body.appendChild(script);
        });
        if (push) history.pushState({}, "", target.href);
        state.page = location.pathname;
        if (target.hash) setTimeout(() => document.querySelector(target.hash)?.scrollIntoView(), 40);
        else window.scrollTo(0, 0);
        window.dispatchEvent(new CustomEvent("schaak:pagechange", {detail:{url:target.href}}));
        render();
      })
      .catch(error => { console.warn(error); location.href = target.href; });
  }
  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute("download")) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.protocol !== "http:" && url.protocol !== "https:" || url.pathname === location.pathname && url.hash) return;
    event.preventDefault(); navigate(url.href, true);
  });
  window.addEventListener("popstate", () => navigate(location.href, false));
  audio.addEventListener("play", render);
  audio.addEventListener("pause", render);
  audio.addEventListener("timeupdate", () => {
    const root = document.getElementById("schaakGlobalPlayer");
    if (root) {
      root.querySelector(".sgp-current").textContent = fmt(audio.currentTime);
      root.querySelector(".sgp-seek").value = audio.duration ? String(Math.round(audio.currentTime / audio.duration * 1000)) : "0";
    }
  });
  audio.addEventListener("loadedmetadata", render);
  audio.addEventListener("ended", next);
  document.addEventListener("click", event => {
    const button = event.target.closest("#schaakGlobalPlayer [data-action]");
    if (!button) return;
    switch (button.dataset.action) {
      case "toggle": audio.paused ? audio.play().catch(()=>{}) : audio.pause(); break;
      case "previous": previous(); break;
      case "next": next(); break;
      case "expand": state.expanded = !state.expanded; render(); break;
      case "close": state.expanded = false; render(); break;
      case "shuffle": state.shuffle = !state.shuffle; save(); button.style.color = state.shuffle ? "#ffd27a" : ""; break;
      case "repeat": state.repeat = !state.repeat; save(); button.style.color = state.repeat ? "#ffd27a" : ""; break;
    }
  });
  document.addEventListener("input", event => {
    if (event.target.matches("#schaakGlobalPlayer .sgp-seek") && Number.isFinite(audio.duration)) audio.currentTime = audio.duration * Number(event.target.value) / 1000;
  });
  readSaved();
  ensureUI();
  window.SchaakMusicPlayer = {
    audio, setLibrary, setQueue, playSong, playId, addToQueue(id) {
      id=String(id); if(!state.queue.includes(id)) state.queue.push(id); save(); render();
    }, removeFromQueue, getQueue:()=>state.queue.slice(), getCurrentId:()=>state.currentId,
    isPlaying:()=>!audio.paused, pause:()=>audio.pause(), resume:()=>audio.play(),
    setShuffle:value=>{state.shuffle=!!value;save();}, setRepeat:value=>{state.repeat=!!value;save();},
    render, navigate
  };
})();