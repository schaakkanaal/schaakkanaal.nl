(() => {
  "use strict";
  // Share the central site preference without changing global translations.
  const entries = Array.from(document.querySelectorAll("[data-en]"), el => ({el, nl:el.textContent,en:el.dataset.en}));
  function translate() { const en=document.documentElement.lang === "en"; for (const entry of entries) entry.el.textContent=en?entry.en:entry.nl; }
  const observer = new MutationObserver(translate);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  const counts = document.getElementById("academy-counts");
  const lifecycle = new AbortController();
  window.addEventListener("schaak:beforepagechange",()=>{observer.disconnect();lifecycle.abort();},{once:true});
  translate();
  // Counts come from the same data source as the academy, not duplicated constants.
  fetch("./speedrun-academie/games.json?v=0.1.7",{signal:lifecycle.signal})
    .then(response => { if (!response.ok) throw new Error("Academy data unavailable"); return response.json(); })
    .then(games => {
      if(!counts?.isConnected || !Array.isArray(games)) return;
      const linked=games.filter(game=>game.videoId);
      document.getElementById("game-count").textContent=String(games.length);
      document.getElementById("episode-count").textContent=String(new Set(linked.map(game=>game.videoId)).size);
      document.getElementById("academy-counts").hidden=false;
    }).catch(()=>{ /* The module remains available if the counts cannot be loaded. */ });
})();
