(() => {
    "use strict";
    const $ = id => document.getElementById("memorial-" + id);
    const panel = document.getElementById("panel-memorial");
    if (!panel) return;
    let cursor = null, items = [], selected = new Set(), busy = false, settingsLoaded = false;
    const status = text => { $("status").textContent = text; };
    const node = (tag, text) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; return n; };
    const button = (text, fn) => { const b = node("button", text); b.type = "button"; b.onclick = fn; return b; };
    async function api(path, data) {
        const r = await fetch("/beheer/memorial/api/" + path, {
            method: data ? "POST" : "GET",
            headers: data ? {"Content-Type": "application/json"} : {},
            body: data ? JSON.stringify(data) : undefined,
            cache: "no-store",
            credentials: "same-origin",
            signal: AbortSignal.timeout(12000)
        });
        if (r.redirected || !r.headers.get("Content-Type")?.includes("application/json")) throw Error("Sessie verlopen of server niet bereikbaar; vernieuw het beheerscherm.");
        if (!r.ok) throw Error("HTTP " + r.status);
        return r.json();
    }
    function render() {
        const root = $("items");
        root.replaceChildren();
        for (const x of items) {
            const card = node("article"); card.className = "memorial-card";
            const label = node("label"), check = node("input");
            check.type = "checkbox"; check.checked = selected.has(x.id);
            check.onchange = () => check.checked ? selected.add(x.id) : selected.delete(x.id);
            label.append(check, document.createTextNode((x.is_test ? " TEST · " : " ") + (x.hidden ? "Verborgen" : x.reviewed ? "Gecontroleerd" : "Nieuw")));
            const msg = node("p", x.message); msg.dir = "auto";
            const author = node("strong", x.name || "Anoniem"); author.dir = "auto";
            const meta = node("small", [x.country, new Date(x.created * 1000).toLocaleString("nl")].filter(Boolean).join(" · ")); meta.dir = "auto";
            const controls = node("div"); controls.className = "memorial-row";
            controls.append(button("Gecontroleerd", () => act("review", [x.id])), button(x.hidden ? "Herstellen" : "Verbergen", () => act(x.hidden ? "restore" : "hide", [x.id])), button("Verwijderen", () => act("delete", [x.id])));
            controls.lastChild.className = "memorial-danger";
            card.append(label, msg, author, meta, controls);
            root.append(card);
        }
        if (!items.length) root.append(node("p", "Geen berichten."));
        $("more").hidden = !cursor;
    }
    async function load(append = false) {
        if (busy) return;
        busy = true;
        $("more").disabled = true;
        $("filter").disabled = true;
        try {
            const q = new URLSearchParams({filter: $("filter").value});
            if (append && cursor) q.set("before", cursor);
            const d = await api("list?" + q);
            items = append ? [...items, ...d.items.filter(x => !items.some(y => y.id === x.id))] : d.items;
            cursor = d.next;
            if (!append) selected.clear();
            if (!settingsLoaded) {
                $("enabled").checked = d.enabled;
                $("nl").value = d.founder.nl; $("en").value = d.founder.en;
                for (const name of ["enabled", "nl", "en", "save"]) $(name).disabled = false;
                settingsLoaded = true;
            }
            const count = $("counts"); count.replaceChildren();
            const testing = $("filter").value === "test" && d.test_counts;
            const metrics = testing ? [
                [d.counts.all, "Echte berichten"],
                [d.test_counts.new, "Nieuw (test)"],
                [d.test_counts.reviewed, "Gecontroleerd (test)"],
                [d.test_counts.hidden, "Verborgen (test)"],
                [d.test_counts.all, "Testberichten"]
            ] : [
                [d.counts.all, "Echte berichten"],
                [d.counts.new, "Nieuw"],
                [d.counts.reviewed, "Gecontroleerd"],
                [d.counts.hidden, "Verborgen"],
                [d.counts.test, "Testberichten"]
            ];
            for (const [value, label] of metrics) {
                const c = node("div"); c.append(node("strong", String(value)), node("span", label)); count.append(c);
            }
            render();
        } catch (e) { status("Laden mislukt: " + e.message); }
        finally { busy = false; $("more").disabled = false; $("filter").disabled = false; }
    }
    async function act(action, ids) {
        if (!ids.length || busy) return;
        if (ids.length > 100) { status("Selecteer maximaal 100 berichten per actie."); return; }
        if (action === "delete" && !confirm("Deze geselecteerde berichten definitief verwijderen?")) return;
        try { await api("action", {action, ids}); status("Opgeslagen."); await load(); }
        catch (e) { status("Actie mislukt: " + e.message); }
    }
    $("filter").onchange = () => load();
    $("refresh").onclick = () => load();
    $("more").onclick = () => load(true);
    $("select").onclick = () => { for (const x of items) selected.add(x.id); render(); };
    panel.querySelectorAll("[data-memorial-bulk]").forEach(b => b.onclick = () => act(b.dataset.memorialBulk, [...selected]));
    $("settings").onsubmit = async e => {
        e.preventDefault();
        if (!settingsLoaded) return;
        $("save").disabled = true;
        try { await api("settings", {enabled: $("enabled").checked, nl: $("nl").value, en: $("en").value}); status("Instellingen opgeslagen."); }
        catch (e) { status("Opslaan mislukt: " + e.message); }
        finally { $("save").disabled = false; }
    };
    async function test(action) {
        if (busy) return;
        if (action === "clear" && !confirm("Alleen de fictieve testberichten wissen?")) return;
        $("generate").disabled = $("clear").disabled = true;
        try { const r = await api("test", {action}); $("filter").value = "test"; await load(); status(action === "generate" ? r.test + " fictieve testberichten gegenereerd." : "Testberichten gewist."); }
        catch (e) { status("Testactie mislukt: " + e.message); }
        finally { $("generate").disabled = $("clear").disabled = false; }
    }
    $("generate").onclick = () => test("generate");
    $("clear").onclick = () => test("clear");
    const previewLink = node("a", "Bekijk privévoorvertoning op de Memorial");
    previewLink.href = "https://schaakkanaal.nl/naroditsky-memorial/?guestbook-preview=1#tributeAnchor";
    previewLink.target = "_blank"; previewLink.rel = "noopener";
    $("clear").parentElement.append(previewLink);
    // Match the existing admin navigation. No background requests on other tabs.
    function activate() { if (!panel.hidden) load(); }
    new MutationObserver(activate).observe(panel, {attributes: true, attributeFilter: ["hidden"]});
    document.querySelectorAll('[data-panel="memorial"]').forEach(b => b.addEventListener("click", () => queueMicrotask(activate)));
    activate();
})();
