(function () {
  "use strict";

  // Schaakkanaal stille laadbewaking — v1.1.0
  // Geen zichtbare overlay, animatie of vertraging. De browser toont direct
  // de juiste pagina-achtergrond terwijl stylesheets en overige inhoud laden.
  var startedAt = performance.now();
  var finished = document.readyState === "complete";

  function markReady() {
    if (finished) return;
    finished = true;
    document.documentElement.setAttribute("data-page-ready", "true");
    document.documentElement.setAttribute(
      "data-page-load-ms",
      String(Math.round(performance.now() - startedAt))
    );
  }

  if (finished) {
    document.documentElement.setAttribute("data-page-ready", "true");
  } else {
    window.addEventListener("load", markReady, { once: true });
  }
})();