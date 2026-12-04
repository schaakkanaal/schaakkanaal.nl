(function () {
  "use strict";

  // Schaakkanaal sitebrede laadscherm — v1.0.0
  // De preloader observeert alleen het laden; hij blokkeert of vertraagt geen resources.
  var ready = document.readyState === "complete";
  var overlay = null;
  var messageTimer = null;\n  var longMessageTimer = null;

  var css = document.createElement("style");
  css.textContent = [
    "#sk-preloader{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:24px;background:rgba(5,14,24,.66);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .42s ease,visibility .42s ease;color:#f4f6f8;font-family:Arial,Helvetica,sans-serif}",
    "#sk-preloader.sk-visible{opacity:1;visibility:visible;pointer-events:auto}",
    "#sk-preloader.sk-leaving{opacity:0;visibility:hidden;pointer-events:none}",
    "#sk-preloader .sk-content{display:flex;flex-direction:column;align-items:center;gap:13px;text-align:center;max-width:340px}",
    "#sk-preloader .sk-knight{font-family:Georgia,serif;font-size:66px;line-height:1;color:#e8ad43;text-shadow:0 0 24px rgba(232,173,67,.38);animation:sk-knight-breathe 1.8s ease-in-out infinite}",
    "#sk-preloader .sk-title{font-size:15px;font-weight:600;letter-spacing:.35px;color:#f4f6f8}",
    "#sk-preloader .sk-detail{min-height:20px;font-size:12px;line-height:1.55;color:#c3ced8}",
    "@keyframes sk-knight-breathe{0%,100%{transform:translateY(0) scale(1);opacity:.88}50%{transform:translateY(-4px) scale(1.045);opacity:1}}",
    "@media(prefers-reduced-motion:reduce){#sk-preloader .sk-knight{animation:none}#sk-preloader{transition:none}}"
  ].join("\n");
  document.head.appendChild(css);

  function createOverlay() {
    if (overlay || ready) return;
    overlay = document.createElement("div");
    overlay.id = "sk-preloader";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "polite");
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = '<div class="sk-content"><div class="sk-knight" aria-hidden="true">♞</div><div class="sk-title">Even geduld...</div><div class="sk-detail" id="sk-preloader-detail"></div></div>';
    document.body.appendChild(overlay);
    window.requestAnimationFrame(function () {
      if (!ready && overlay) {
        overlay.classList.add("sk-visible");
        overlay.setAttribute("aria-hidden", "false");
      }
    });
    messageTimer = window.setTimeout(function () {
      if (!ready || !overlay) return;
      var detail = document.getElementById("sk-preloader-detail");
      if (detail) detail.textContent = "Het laden duurt iets langer dan verwacht. Bedankt voor je geduld.";
    }, 15000);
  }

  function markReady() {
    ready = true;
    if (messageTimer) window.clearTimeout(messageTimer);\n    if (longMessageTimer) window.clearTimeout(longMessageTimer);
    if (!overlay) return;
    overlay.classList.remove("sk-visible");
    overlay.classList.add("sk-leaving");
    overlay.setAttribute("aria-hidden", "true");
    window.setTimeout(function () {
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      overlay = null;
    }, 480);
  }

  window.setTimeout(createOverlay, 3000);\n  longMessageTimer = window.setTimeout(function () {\n    if (ready || !overlay) return;\n    var detail = document.getElementById("sk-preloader-detail");\n    if (detail) detail.textContent = "Het laden duurt iets langer dan verwacht. Bedankt voor je geduld.";\n  }, 15000);
  if (!ready) window.addEventListener("load", markReady, { once: true });
})();
