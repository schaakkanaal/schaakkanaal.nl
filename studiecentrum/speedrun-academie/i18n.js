(() => {
  "use strict";
  const pairs = [
    ["Community Muziek","Community Music"],["Kies een nummer","Choose a track"],["Positie in nummer","Track position"],["Vorig nummer","Previous track"],["Volgend nummer","Next track"],["Muziekvolume","Music volume"],["Jouw afspeellijst","Your playlist"],["Je afspeellijst is nog leeg. Voeg nummers toe op de muziekpagina.","Your playlist is empty. Add tracks on the music page."],["Naar Community Muziek","Go to Community Music"],["Afspeellijst laden…","Loading playlist…"],["Afspelen","Play"],["Verwijderen","Remove"],
    ["Terug naar Studiecentrum","Back to Study Centre"],["← Terug naar Studiecentrum","← Back to Study Centre"],
    ["♟ Oefen tegen bot","♟ Practice against a bot"],
    ["Terug naar Schaakkanaal","Back to Schaakkanaal"],
    ["Studiecentrum","Study centre"],["⛶ Focusmodus","⛶ Focus mode"],["✕ Focusmodus sluiten","✕ Exit focus mode"],
    ["Studiecentrum laden…","Study centre loading…"],["Verhouding video en bord","Video and board ratio"],["Sleep om de verhouding te wijzigen; dubbelklik om te herstellen","Drag to resize; double-click to reset"],
    ["Hier verschijnt de originele YouTube-video zodra een geverifieerde partij is gekoppeld.","Select a game to watch the original YouTube video."],["⛶ Video vergroten","⛶ Enlarge video"],["Bekijk op YouTube ↗","Watch on YouTube ↗"],["Originele partij ↗","Original game ↗"],
    ["De exacte starttijd van deze partij is niet beschikbaar; de video begint bij het begin.","The exact game start time is unavailable; the video starts from the beginning."],["Engine analyse · Stockfish 18","Engine analysis · Stockfish 18"],["Uit","Off"],["Aan","On"],["Stockfish 18 Lite · lokaal","Stockfish 18 Lite · local"],["Zet de engine aan voor live evaluatie en de drie beste zetten.","Enable the engine for live evaluation and the top three moves."],
    ["Speel zetten op het bord om bijpassende partijen en video’s van Dimitri te vinden.","Play moves on the board to find matching games and videos by Dimitri."],["Evaluatiebalk","Evaluation bar"],["Bordinstellingen","Board settings"],["Draai bord","Flip board"],["Bordthema","Board theme"],["Schaakstukken","Chess pieces"],["BORDTHEMA'S","BOARD THEMES"],["SCHAAKSTUKKEN","CHESS PIECES"],["Sluiten","Close"],
    ["Klassiek hout","Classic wood"],["Toernooi","Tournament"],["Antraciet","Anthracite"],["Oceaan","Ocean"],["Lavendel","Lavender"],["Minimalistisch","Minimalist"],["Mahonie","Mahogany"],["Nacht","Night"],["IJszee Classic","Ice sea classic"],["IJszee Soft","Ice sea soft"],
    ["Terug naar partij","Return to game"],["Kies schaakstuk","Choose a piece"],["Wissen","Erase"],["Leeg bord","Clear board"],["Partijenbibliotheek","Game library"],["Zoek opening, speler of serie","Search opening, player or series"],["Zoeken","Search"],["Speedrunserie","Speedrun series"],["Alle speedruns","All speedruns"],["Alle ratings","All ratings"],["Kleur van Dimitri","Dimitri's colour"],["Beide kleuren","Both colours"],["Dimitri: wit","Dimitri: white"],["Dimitri: zwart","Dimitri: black"],["Bibliotheek laden…","Loading library…"],
    ["Ongeldige stukset","Invalid piece set"],["Sprite-cache ontbreekt","Piece sprite cache missing"],["Originele YouTube-video","Original YouTube video"],["Partij naspelen · gebruik de navigatie onder het bord.","Replay the game using the controls below the board."],["Voor deze partij is nog geen betrouwbare videokoppeling beschikbaar. De volledige partij is wel naspeelbaar.","A reliable video link is not available for this game, but the full game can still be replayed."],["▶ Video bekijken","▶ Watch video"],["Engine gestopt","Engine stopped"],["Stockfish wordt gestart…","Starting Stockfish…"],["Engine kon niet starten.","Engine failed to start."],["Engine niet beschikbaar.","Engine unavailable."],
    ["Zoekmodus","Search mode"],["Motief zoeken","Pattern search"],["Studiemodus","Study mode"],["Motief zoeken gebruikt geen engine.","Pattern search does not use the engine."],["Stockfish analyseert…","Stockfish is analysing…"],["Open een passende partij om de engine te gebruiken.","Open a matching game to use the engine."],["Plaats de gewenste stukken; alle andere velden zijn vrij.","Place the desired pieces; all other squares are unconstrained."],["Speel zetten om partijen met deze stelling te vinden.","Play moves to find games with this position."],["Speel de partij na of onderzoek zelf varianten.","Replay the game or explore your own variations."],["Motief zoeken · gedeeltelijke stelling","Pattern search · partial position"],["Zoekmodus · vrije bordstelling","Search mode · free board position"],
    ["⋯ Meer","⋯ More"],["↓ PGN downloaden","↓ Download PGN"],["↗ Open in SchaakAnalyse","↗ Open in chess analysis"],["Partijoverdracht niet beschikbaar. Download de PGN en open deze in SchaakAnalyse.","Game transfer unavailable. Download the PGN and open it in chess analysis."],["Zoek deze stelling","Find this position"],["Volg video","Follow video"],["Beschikbaar zodra betrouwbare videotimestamps zijn gekoppeld","Available once reliable video timestamps are linked"],["Reset bord","Reset board"],["Plaats minimaal één stuk op het bord om te zoeken.","Place at least one piece on the board to search."],["Geen partijen met dit motief en deze filters.","No games match this pattern and these filters."],["Geen partijen bij deze stelling en filters.","No games match this position and these filters."],["Meer partijen tonen","Show more games"],["Halve zetten","Half-moves"],
    ["Witte koning","White king"],["Witte dame","White queen"],["Witte toren","White rook"],["Witte loper","White bishop"],["Wit paard","White knight"],["Witte pion","White pawn"],["Zwarte koning","Black king"],["Zwarte dame","Black queen"],["Zwarte toren","Black rook"],["Zwarte loper","Black bishop"],["Zwart paard","Black knight"],["Zwarte pion","Black pawn"],["Beginstelling","Starting position"],["Vorige zet","Previous move"],["Volgende zet","Next move"],["Laatste zet","Last move"],["Gebruik fullscreen in de YouTube-speler","Use fullscreen in the YouTube player"],
    ["Speedrun Academie","Speedrun Academy"],["Bekijk, bestudeer en analyseer de Rating Climb-partijen van Dimitri.","Watch, study and analyse Dimitri’s Rating Climb games."],["Proefversie","Preview"],["Rating tegenstander","Opponent rating"],["Ratingfilter: Elo van de tegenstander","Rating filter: opponent’s Elo"],["Alle resultaten","All results"],["Gewonnen","Won"],["Remise","Draw"],["Verloren","Lost"],["Resultaat","Result"],["Aflevering","Episode"],["Alle afleveringen","All episodes"],["Bibliotheek kon niet worden geladen. Vernieuw de pagina.","The library could not be loaded. Refresh the page."]
  ];
  const en = new Map(pairs), nl = new Map(pairs.map(([a,b])=>[b,a]));
  const pref = new URLSearchParams(location.search).get("lang");
  let saved;try{saved=localStorage.getItem("schaakkanaal-language")}catch{}
  let language = ["nl","en"].includes(pref)?pref:["nl","en"].includes(saved)?saved:((navigator.languages?.[0]||navigator.language||"en").toLowerCase().startsWith("nl")?"nl":"en");
  function translate(raw,lang=language){
    if(typeof raw!=="string")return raw;
    const value=raw.trim(); if(!value)return raw;
    let out=(lang==="en"?en:nl).get(value);
    if(out===undefined){
      if(lang==="en"){
        out=value.replace(/^(\d+) passende partij(?:en)? · (\d+) totaal( · laden…)?$/,(_,a,b,c)=>a+" matching "+(a==="1"?"game":"games")+" · "+b+" total"+(c?" · loading…":""))
        .replace(/^(\d+) partijen konden niet worden geladen\.$/,"$1 games could not be loaded.")
        .replace(/^Niet geladen: (.*)\. Vernieuw de pagina om opnieuw te proberen\.$/,"Could not load: $1. Refresh the page to retry.")
        .replace(/ · motief na zet (\d+) (wit|zwart) · /,(_,a,b)=>" · pattern after move "+a+" "+(b==="wit"?"white":"black")+" · ")
        .replace(/ · (\d+) zetten · /," · $1 moves · ").replace(/ · beginstelling · /," · starting position · ")
        .replace(/ · ▶ Bekijk partij$/," · ▶ View game").replace(/ · ▶ Video vanaf begin$/," · ▶ Video from start").replace(/ · Partij zonder video$/," · Game without video");
      }else{
        out=value.replace(/^(\d+) matching games? · (\d+) total( · loading…)?$/,(_,a,b,c)=>a+" passende "+(a==="1"?"partij":"partijen")+" · "+b+" totaal"+(c?" · laden…":""))
        .replace(/^(\d+) games could not be loaded\.$/,"$1 partijen konden niet worden geladen.")
        .replace(/^Could not load: (.*)\. Refresh the page to retry\.$/,"Niet geladen: $1. Vernieuw de pagina om opnieuw te proberen.")
        .replace(/ · pattern after move (\d+) (white|black) · /,(_,a,b)=>" · motief na zet "+a+" "+(b==="white"?"wit":"zwart")+" · ")
        .replace(/ · (\d+) moves · /," · $1 zetten · ").replace(/ · starting position · /," · beginstelling · ")
        .replace(/ · ▶ View game$/," · ▶ Bekijk partij").replace(/ · ▶ Video from start$/," · ▶ Video vanaf begin").replace(/ · Game without video$/," · Partij zonder video");
      }
    }
    return raw.replace(value,out);
  }
  const attrs=["title","aria-label","placeholder","alt"];
  const skip=el=>!el||el.closest("script,style,svg,[data-no-translate],.game-card strong,.game-card small:not(:last-child),.sgp-queue,.sgp-title[data-track]");
  function visit(node){
    if(node.nodeType===3){if(!skip(node.parentElement)){const next=translate(node.nodeValue);if(next!==node.nodeValue)node.nodeValue=next;}return;}
    if(node.nodeType!==1||skip(node))return;
    for(const a of attrs){const current=node.getAttribute(a);if(current){const next=translate(current);if(next!==current)node.setAttribute(a,next);}}
    for(const child of node.childNodes)visit(child);
  }
  function apply(){document.documentElement.lang=language;for(const b of document.querySelectorAll("[data-academy-lang]"))b.setAttribute("aria-pressed",String(b.dataset.academyLang===language));visit(document.body);}
  function set(lang){if(!["nl","en"].includes(lang))return;language=lang;try{localStorage.setItem("schaakkanaal-language",lang)}catch{}apply();document.dispatchEvent(new CustomEvent("academy-language-change",{detail:lang}));}
  window.academyI18n={t:translate,get lang(){return language},set};
  function init(){
    if(["nl","en"].includes(pref))try{localStorage.setItem("schaakkanaal-language",language)}catch{}
    document.querySelectorAll("[data-academy-lang]").forEach(b=>b.onclick=()=>set(b.dataset.academyLang));
    apply();
    const observer=new MutationObserver(records=>{for(const r of records){if(r.type==="characterData")visit(r.target);else if(r.type==="attributes")visit(r.target);else for(const node of r.addedNodes)visit(node);}});
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
    window.addEventListener("schaak:beforepagechange",()=>{observer.disconnect();delete window.academyI18n;},{once:true});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
