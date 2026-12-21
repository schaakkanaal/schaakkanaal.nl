(() => {
  "use strict";
  const page=window.memorialPage;
  if(!page||page.signal.aborted||page.token!==(document.currentScript?.dataset.schaakNavigation||null))return;
  const pairs = [
    ["FEN importeren","Import FEN"],["Plak een FEN-stelling","Paste a FEN position"],["Stelling laden","Load position"],
    ["Speel zetten of importeer een FEN om partijen met deze stelling te vinden.","Play moves or import a FEN to find games with this position."],
    ["♟ Oefen tegen bot","♟ Practice against a bot"],
    ["Terug naar Schaakkanaal","Back to Schaakkanaal"],["Portret van Daniel Naroditsky","Portrait of Daniel Naroditsky"],
    ["9 november 1995 – 19 oktober 2025","9 November 1995 – 19 October 2025"],["Studiecentrum","Study centre"],["⛶ Focusmodus","⛶ Focus mode"],["✕ Focusmodus sluiten","✕ Exit focus mode"],
    ["Technische proefopstelling · geen partij van Danya","Study centre loading…"],["Verhouding video en bord","Video and board ratio"],["Sleep om de verhouding te wijzigen; dubbelklik om te herstellen","Drag to resize; double-click to reset"],
    ["Hier verschijnt de originele YouTube-video zodra een geverifieerde partij is gekoppeld.","Select a game to watch the original YouTube video."],["⛶ Video vergroten","⛶ Enlarge video"],["Bekijk op YouTube ↗","Watch on YouTube ↗"],["Originele partij ↗","Original game ↗"],
    ["De exacte starttijd van deze partij is niet beschikbaar; de video begint bij het begin.","The exact game start time is unavailable; the video starts from the beginning."],["Engine analyse · Stockfish 18","Engine analysis · Stockfish 18"],["Uit","Off"],["Aan","On"],["Stockfish 18 Lite · lokaal","Stockfish 18 Lite · local"],["Zet de engine aan voor live evaluatie en de drie beste zetten.","Enable the engine for live evaluation and the top three moves."],
    ["Speel zetten op het bord om bijpassende partijen en video’s van Danya te vinden.","Play moves on the board to find matching games and videos by Danya."],["Evaluatiebalk","Evaluation bar"],["Bordinstellingen","Board settings"],["Draai bord","Flip board"],["Bordthema","Board theme"],["Schaakstukken","Chess pieces"],["BORDTHEMA'S","BOARD THEMES"],["SCHAAKSTUKKEN","CHESS PIECES"],["Sluiten","Close"],
    ["Klassiek hout","Classic wood"],["Toernooi","Tournament"],["Antraciet","Anthracite"],["Oceaan","Ocean"],["Lavendel","Lavender"],["Minimalistisch","Minimalist"],["Mahonie","Mahogany"],["Nacht","Night"],["IJszee Classic","Ice sea classic"],["IJszee Soft","Ice sea soft"],
    ["Terug naar partij","Return to game"],["Kies schaakstuk","Choose a piece"],["Wissen","Erase"],["Leeg bord","Clear board"],["Partijenbibliotheek","Game library"],["Zoek opening, speler of serie","Search opening, player or series"],["Zoeken","Search"],["Speedrunserie","Speedrun series"],["Alle speedruns","All speedruns"],["Alle ratings","All ratings"],["Kleur van Danya","Danya's colour"],["Danya: beide kleuren","Danya: both colours"],["Danya: wit","Danya: white"],["Danya: zwart","Danya: black"],["Bibliotheek laden…","Loading library…"],
    ["Een blijvende plek voor Danya's schaakkennis","A lasting home for Danya’s chess knowledge"],["Dit onafhankelijke eerbetoon is in ontwikkeling. Het doel is om zijn instructieve partijen te verbinden met de originele video's en interactieve schaakanalyse.","This independent tribute connects his instructive games with the original videos and interactive chess analysis."],["De bibliotheek blijft gratis toegankelijk, zonder verplichte registratie, advertenties op deze pagina of winstoogmerk. Eventuele inkomsten uit het project worden volledig gedoneerd aan een goed doel of schaakinitiatief.","The library remains free to access, with no required registration, advertising on this page or profit motive. Any proceeds from this project will be donated in full to a charity or chess initiative."],
    ["Over het project","About this project"],["Met dank aan","With thanks to"],["(micshafes) voor het verzamelen en koppelen van de speedrunpartijen. Bron:","(micshafes) for compiling and linking the speedrun games. Source:"],["open-sourceproject","open-source project"],[". De partijen komen oorspronkelijk van Chess.com; de video’s worden afgespeeld via het originele YouTube-kanaal van Daniel Naroditsky.",". The games originally come from Chess.com; the videos are embedded from Daniel Naroditsky’s original YouTube channel."],["Een community in beweging.","A community in motion."],["Tempo is goed.","Tempo is good."],["Licenties & Credits","Licences & credits"],["Privacy & cookies","Privacy & cookies"],
    ["Ongeldige stukset","Invalid piece set"],["Sprite-cache ontbreekt","Piece sprite cache missing"],["Originele YouTube-video","Original YouTube video"],["Partij naspelen · gebruik de navigatie onder het bord.","Replay the game using the controls below the board."],["Voor deze partij is nog geen betrouwbare videokoppeling beschikbaar. De volledige partij is wel naspeelbaar.","A reliable video link is not available for this game, but the full game can still be replayed."],["▶ Video bekijken","▶ Watch video"],["Engine gestopt","Engine stopped"],["Stockfish wordt gestart…","Starting Stockfish…"],["Engine kon niet starten.","Engine failed to start."],["Engine niet beschikbaar.","Engine unavailable."],
    ["Zoekmodus","Search mode"],["Motief zoeken","Pattern search"],["Studiemodus","Study mode"],["Motief zoeken gebruikt geen engine.","Pattern search does not use the engine."],["Stockfish analyseert…","Stockfish is analysing…"],["Open een passende partij om de engine te gebruiken.","Open a matching game to use the engine."],["Plaats de gewenste stukken; alle andere velden zijn vrij.","Place the desired pieces; all other squares are unconstrained."],["Speel zetten om partijen met deze stelling te vinden.","Play moves to find games with this position."],["Speel de partij na of onderzoek zelf varianten.","Replay the game or explore your own variations."],["Motief zoeken · gedeeltelijke stelling","Pattern search · partial position"],["Zoekmodus · vrije bordstelling","Search mode · free board position"],
    ["⋯ Meer","⋯ More"],["↓ PGN downloaden","↓ Download PGN"],["↗ Open in SchaakAnalyse","↗ Open in chess analysis"],["Partijoverdracht niet beschikbaar. Download de PGN en open deze in SchaakAnalyse.","Game transfer unavailable. Download the PGN and open it in chess analysis."],["Zoek deze stelling","Find this position"],["Volg video","Follow video"],["Beschikbaar zodra betrouwbare videotimestamps zijn gekoppeld","Available once reliable video timestamps are linked"],["Reset bord","Reset board"],["Plaats minimaal één stuk op het bord om te zoeken.","Place at least one piece on the board to search."],["Geen partijen met dit motief en deze filters.","No games match this pattern and these filters."],["Geen partijen bij deze stelling en filters.","No games match this position and these filters."],["Meer partijen tonen","Show more games"],["Halve zetten","Half-moves"],
    ["Witte koning","White king"],["Witte dame","White queen"],["Witte toren","White rook"],["Witte loper","White bishop"],["Wit paard","White knight"],["Witte pion","White pawn"],["Zwarte koning","Black king"],["Zwarte dame","Black queen"],["Zwarte toren","Black rook"],["Zwarte loper","Black bishop"],["Zwart paard","Black knight"],["Zwarte pion","Black pawn"],["Beginstelling","Starting position"],["Vorige zet","Previous move"],["Volgende zet","Next move"],["Laatste zet","Last move"],["Gebruik fullscreen in de YouTube-speler","Use fullscreen in the YouTube player"],
    ["Community Muziek","Community Music"],["Kies een nummer","Choose a track"],["Positie in nummer","Track position"],["Vorig nummer","Previous track"],["Afspelen","Play"],["Volgend nummer","Next track"],["Muziekvolume","Music volume"],["Afspeellijst","Playlist"],["Jouw afspeellijst","Your playlist"],["Je afspeellijst is nog leeg. Voeg nummers toe op de muziekpagina.","Your playlist is empty. Add tracks on the music page."],["Naar Community Muziek","Go to Community Music"],["Nummer","Track"],["Verwijderen","Remove"],["Afspeellijst laden…","Loading playlist…"],["Muziekbibliotheek niet beschikbaar","Music library unavailable"],
    ["Laat een eerbetoon achter","Leave a tribute"],["Formulier sluiten","Close form"],["Schrijf een persoonlijke herinnering aan Daniel. Berichten worden direct gepubliceerd en achteraf gemodereerd.","Share a personal memory of Daniel. Tributes are published immediately and moderated afterwards."],["Naam (optioneel)","Name (optional)"],["Land (optioneel)","Country (optional)"],["Jouw bericht","Your tribute"],["Plaats je bericht","Post tribute"],["Meer eerbetuigingen tonen","Show more tributes"],["Geen persoonlijke contactgegevens of links. Je kunt je eigen bericht later aanpassen of verwijderen met deze browser.","No personal contact details or links. You can edit or remove your own tribute later in this browser."],["Eerbetuigingen laden…","Loading tributes…"],["Nog geen eerbetuigingen. Wees de eerste die een herinnering deelt.","No tributes yet. Be the first to share a memory."],["Anoniem","Anonymous"],["Bewerken","Edit"],["Verwijder bericht","Delete tribute"],["Opslaan","Save"],["Annuleren","Cancel"],["Bewerklink kopiëren","Copy edit link"],["Bewerklink gekopieerd. Bewaar deze privé.","Edit link copied. Keep it private."],["Bericht geplaatst.","Tribute posted."],["Bericht aangepast.","Tribute updated."],["Bericht verwijderd.","Tribute deleted."],["Er ging iets mis. Probeer het opnieuw.","Something went wrong. Please try again."],["Er worden tijdelijk geen nieuwe berichten aangenomen.","New tributes are temporarily closed."],["Even te veel verzoeken. Probeer het straks opnieuw.","Too many requests. Please try again shortly."],["Vul een bericht in van maximaal 1.000 tekens, zonder links.","Enter a tribute of up to 1,000 characters, without links."],["Bericht is niet gevonden of je bewerksleutel is ongeldig.","Tribute not found or your edit key is invalid."],["Founder of Schaakkanaal","Founder of Schaakkanaal"],["Wil je je bericht definitief verwijderen?","Permanently delete your tribute?"],["Bewerklink","Edit link"],["Eerbetuigingen","Tributes"],["Herdenkingsboek","Memorial guestbook"],["De berichten konden niet worden geladen.","The tributes could not be loaded."]
  ];
  const en = new Map(pairs), nl = new Map(pairs.map(([a,b])=>[b,a]));
  const pref = new URLSearchParams(location.search).get("lang");
  let saved;try{saved=localStorage.getItem("schaakkanaal-language")||localStorage.getItem("memorial-language")}catch{}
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
  function apply(){document.documentElement.lang=language;for(const b of document.querySelectorAll("[data-memorial-lang]"))b.setAttribute("aria-pressed",String(b.dataset.memorialLang===language));visit(document.body);}
  function set(lang){if(!["nl","en"].includes(lang))return;language=lang;try{localStorage.setItem("memorial-language",lang);localStorage.setItem("schaakkanaal-language",lang)}catch{}apply();document.dispatchEvent(new CustomEvent("memorial-language-change",{detail:lang}));}
  const api={t:translate,get lang(){return language},set};
  window.memorialI18n=api;
  page.signal.addEventListener("abort",()=>{if(window.memorialI18n===api)delete window.memorialI18n;},{once:true});
  function init(){
    if(["nl","en"].includes(pref))try{localStorage.setItem("schaakkanaal-language",language)}catch{}
    document.querySelectorAll("[data-memorial-lang]").forEach(b=>b.onclick=()=>set(b.dataset.memorialLang));
    apply();
    const observer=new MutationObserver(records=>{for(const r of records){if(r.type==="characterData")visit(r.target);else if(r.type==="attributes")visit(r.target);else for(const node of r.addedNodes)visit(node);}});
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
    page.signal.addEventListener("abort",()=>observer.disconnect(),{once:true});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
