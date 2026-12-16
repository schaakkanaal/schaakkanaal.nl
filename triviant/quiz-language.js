/* Locale overlay; keeps the original question, answer order, and all IDs authoritative. */
(() => {
  "use strict";
  const getLanguage = () => {
    if (window.schaakLanguage) return window.schaakLanguage.lang;
    const url = new URLSearchParams(location.search).get("lang");
    if (url === "nl" || url === "en") return url;
    try {
      const saved = localStorage.getItem("schaakkanaal-language") || localStorage.getItem("memorial-language");
      if (saved === "nl" || saved === "en") return saved;
    } catch {}
    return /^nl/i.test(navigator.languages?.[0] || navigator.language || "") ? "nl" : "en";
  };
  function fingerprint(q) {
    const s = JSON.stringify([q[1],q[2],q[4],q[3]]);
    let hash = 2166136261;
    for (let i=0;i<s.length;i++) hash=Math.imul(hash^s.charCodeAt(i),16777619)>>>0;
    return hash.toString(16).padStart(8,"0");
  }
  let bank = null, loading = null;
  async function load() {
    if (bank) return bank;
    if (loading) return loading;
    loading = fetch("./questions-en.json?v=20261216-2").then(response => {
      if (!response.ok) throw new Error("English questions unavailable");
      return response.json();
    }).then(data=>{
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid English question bank");
      bank=data;return bank;
    }).finally(()=>{loading=null});
    return loading;
  }
  function translation(q) {
    if (!bank || !Object.hasOwn(bank,q[7])) return null;
    const row=bank[q[7]];
    if (!Array.isArray(row) || row.length!==4 || row[0]!==fingerprint(q) || typeof row[1]!=="string" || !row[1].trim() ||
        !Array.isArray(row[2]) || row[2].length!==q[2].length || !row[2].every(v=>typeof v==="string"&&v.trim()) ||
        new Set(row[2]).size!==row[2].length || typeof row[3]!=="string" || !row[3].trim()) return null;
    return row;
  }
  const value = (q,field,english) => {
    if (!english) return q[field];
    const localized=translation(q);
    if (!localized) throw new Error("Missing or stale English translation: "+q[7]);
    return localized[field===1?1:field===2?2:3];
  };
  const supported = q => !!translation(q);
  const complete = questions => questions.length>0&&questions.every(supported);
  window.TriviantLanguage = Object.freeze({getLanguage,load,translation,value,supported,complete});
})();
