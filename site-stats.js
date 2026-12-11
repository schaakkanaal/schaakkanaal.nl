(() => {
  "use strict";

  const API_URL = "https://api.schaakkanaal.nl/stats/track";
  const VISITOR_KEY = "schaakkanaal_stats_session_id";

  function getVisitorId() {
    try {
      let id = sessionStorage.getItem(VISITOR_KEY);
      if (!id) {
        id = crypto.randomUUID();
        sessionStorage.setItem(VISITOR_KEY, id);
      }
      return id;
    } catch {
      return crypto.randomUUID();
    }
  }

  const visitorId = getVisitorId();
  function developerVisitorId() {
    const key = "schaakkanaal_stats_dev_v2";
    const now = Date.now();
    let record;
    try { record = JSON.parse(localStorage.getItem(key)); } catch {}
    if (!record || typeof record.id !== "string" ||
        !Number.isFinite(record.expires) || record.expires <= now) {
      record = { id: crypto.randomUUID(), expires: now + 90 * 86400000 };
      localStorage.setItem(key, JSON.stringify(record));
    }
    return record.id;
  }

  function track(eventName, extra = {}) {
    try {
      if (localStorage.getItem("schaakkanaal_stats_disabled") === "1") return;
    } catch { return; }
    const payload = {
      event: eventName,
      visitor_id: visitorId,
      page: window.location.pathname
    };

    try {
      const token = localStorage.getItem("schaakkanaal_stats_developer");
      if (token) {
        payload.developer_token = token;
        payload.visitor_id = developerVisitorId();
        payload.measurement_version = 2;
      }
    } catch { return; }

    if (
      (eventName === "music_listen_time" || eventName === "page_active_time") &&
      Number.isInteger(extra.duration_seconds) &&
      extra.duration_seconds >= 1 &&
      extra.duration_seconds <= 300
    ) {
      payload.duration_seconds = extra.duration_seconds;
    }

    if (eventName === "bot_detail_started" || eventName === "bot_detail_finished") {
      if (!payload.developer_token) return;
      payload.bot_name = extra.bot_name;
      payload.game_id = extra.game_id;
      if (eventName === "bot_detail_finished") {
        payload.game_result = extra.game_result;
        payload.duration_seconds = extra.duration_seconds;
      }
    }

    return fetch(API_URL, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {
      // Analytics mag de website nooit hinderen als de meetserver niet bereikbaar is.
    });
  }

  window.SchaakkanaalStats = { track };
  track("page_view");

  try {
    if (!localStorage.getItem("schaakkanaal_stats_developer")) return;
    let lastActivity = performance.now();
    let previous = lastActivity;
    let active = 0;
    function tick() {
      const now = performance.now();
      const elapsed = now - previous;
      previous = now;
      if (document.visibilityState === "visible" && document.hasFocus() &&
          now - lastActivity <= 120000 && elapsed <= 2000) {
        active += elapsed;
      }
      if (active >= 30000) flush();
    }
    function flush() {
      const seconds = Math.min(30, Math.floor(active / 1000));
      active = 0;
      if (seconds > 0) track("page_active_time", {duration_seconds: seconds});
    }
    for (const event of ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"]) {
      window.addEventListener(event, () => { lastActivity = performance.now(); }, {passive:true});
    }
    document.addEventListener("visibilitychange", () => {
      previous = performance.now();
      if (document.hidden) flush();
    });
    window.addEventListener("blur", () => { previous = performance.now(); flush(); });
    window.addEventListener("focus", () => { previous = lastActivity = performance.now(); });
    window.addEventListener("pagehide", flush);
    setInterval(tick, 1000);
  } catch {}

})();
