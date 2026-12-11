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
      if (token) payload.developer_token = token;
    } catch { return; }

    if (
      eventName === "music_listen_time" &&
      Number.isInteger(extra.duration_seconds) &&
      extra.duration_seconds >= 1 &&
      extra.duration_seconds <= 300
    ) {
      payload.duration_seconds = extra.duration_seconds;
    }

    fetch(API_URL, {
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
})();
