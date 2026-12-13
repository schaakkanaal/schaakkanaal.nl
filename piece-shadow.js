(() => {
 const key = "schaakkanaal-piece-shadow";
 const toggle = document.getElementById("pieceShadowToggle");
 if (!toggle) return;
 let enabled = true;
 try { enabled = localStorage.getItem(key) !== "off"; } catch {}
 const apply = () => document.documentElement.classList.toggle("piece-shadow-on", enabled);
 toggle.checked = enabled;
 apply();
 toggle.addEventListener("change", () => {
   enabled = toggle.checked;
   apply();
   try { localStorage.setItem(key, enabled ? "on" : "off"); } catch {}
 });
})();
