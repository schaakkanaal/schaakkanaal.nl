(() => {
  "use strict";
  if (window.schaakLanguage) { window.schaakLanguage.refresh(); return; }
  const translations = new Map([
    ["Meer dan 45 nummers, ontstaan binnen onze eigen community. Van schaaklied tot regelrechte oorwurm.","Over 45 tracks created within our community. From chess songs to absolute earworms."],
  ["Nieuw · Gratis beschikbaar","New · Available for free"],
  ["Schaakkanaal Studiecentrum","Schaakkanaal Study Centre"],
  ["Train je tactiek met Woodpecker, bestudeer partijen in de Speedrun Academie en volg je persoonlijke voortgang.","Train your tactics with Woodpecker, study games in the Speedrun Academy and track your personal progress."],
  ["Ontdek het Studiecentrum","Explore the Study Centre"],
  ["Een plek voor gerichte schaakstudie, interactieve lessen en verdieping.","A place for focused chess study, interactive lessons and deeper learning."],
  ["Binnenkort beschikbaar","Coming soon"],
  ["Het Studiecentrum is in ontwikkeling. Zodra het klaar is, kun je hier met je eigen account inloggen.","The Study Centre is under development. Once it is ready, you will be able to sign in with your own account."],
  ["Auteursrecht Schaakkanaal","Schaakkanaal copyright"],
  ["Copyright © 2026 Dimitri Okkerse – Schaakkanaal.nl. Alle rechten voorbehouden voor zover wettelijk beschermd.","Copyright © 2026 Dimitri Okkerse – Schaakkanaal.nl. All rights reserved to the extent protected by law."],
  ["Voor de eigen auteursrechtelijk beschermde broncode, teksten, grafische ontwerpen, huisstijl en overige creatieve onderdelen geeft Schaakkanaal geen algemene open-sourcelicentie. Het zonder toestemming verveelvoudigen, openbaar maken, verspreiden of presenteren als eigen werk is niet toegestaan, behoudens wettelijke uitzonderingen, bestaande licenties en toepasselijke GitHub-gebruiksvoorwaarden.","Schaakkanaal grants no general open-source licence for its own copyright-protected source code, texts, graphic designs, visual identity or other creative elements. Reproduction, publication, distribution or presentation as one's own work without permission is not permitted, subject to statutory exceptions, existing licences and applicable GitHub terms."],
  ["De openbare GitHub-repository is geen toestemming om het platform als geheel te herpubliceren of commercieel te exploiteren. Onderdelen van derden blijven onder hun eigen licenties vallen; deze verklaring beperkt de rechten die die licenties verlenen niet.","The public GitHub repository does not grant permission to republish or commercially exploit the platform as a whole. Third-party components remain subject to their own licences; this notice does not restrict rights granted by those licences."],
  ["Auteursrechtverklaring op GitHub","Copyright notice on GitHub"],
  ["Voor toestemming of vragen over hergebruik:","For permission or questions about reuse:"],
["Ongeldige stelling. Controleer de stukken en instellingen.","Invalid position. Check the pieces and settings."],
["De koning van de kleur die niet aan zet is, mag niet schaak staan.","The king of the side not to move cannot be in check."],
["Te veel stukken of pionnen voor één kleur.","Too many pieces or pawns for one side."],
["Rochaderechten vereisen een koning en toren op hun beginvelden.","Castling rights require a king and rook on their original squares."],
["Het en-passantveld klopt niet bij de stelling.","The en passant square does not match the position."],
["Deze stelling is al beëindigd en kan niet worden uitgespeeld.","This position is already a finished game and cannot be played."],
  ["Oefen vanuit deze stelling","Practise from this position"],
  ["Gewone beginstelling","Standard starting position"],
  ["Stelling niet beschikbaar","Position unavailable"],
  ["Stelling opzetten","Set up position"],
  ["Oefen tegen bot","Practise against a bot"],
  ["♟ Oefen tegen bot","♟ Practice against a bot"],
  ["Leeg bord","Clear board"],
  ["Beginstelling","Starting position"],
  ["Huidige stelling","Current position"],
  ["Plaats stukken met een klik of sleep ze naar het bord. Rechtsklik om te wissen.","Click or drag pieces onto the board. Right-click to remove."],
  ["Wie is aan zet?","Side to move"],
  ["Rochaderechten","Castling rights"],
  ["O-O wit","O-O White"],
  ["O-O-O wit","O-O-O White"],
  ["O-O zwart","O-O Black"],
  ["O-O-O zwart","O-O-O Black"],
  ["Analyseer stelling","Analyse position"],
  ["Stelling geladen.","Position loaded."],
  ["Wit aan zet","White to move"],
  ["Zwart aan zet","Black to move"],
  ["Sluit eerst de lopende partijreview af.","Wait for the game review to finish first."],
  ["Een blijvende plek om van Daniel te leren, zijn partijen te bestuderen en hem te herinneren.", "A lasting place to learn from Daniel, study his games and remember him."],
  ["Bezoek het Memorial Studiecentrum", "Visit the Memorial Study Centre"],
  [
    "Terug naar Schaakkanaal",
    "Back to Schaakkanaal"
  ],
  [
    "Portret van Daniel Naroditsky",
    "Portrait of Daniel Naroditsky"
  ],
  [
    "9 november 1995 – 19 oktober 2025",
    "9 November 1995 – 19 October 2025"
  ],
  [
    "Studiecentrum",
    "Study centre"
  ],
  [
    "⛶ Focusmodus",
    "⛶ Focus mode"
  ],
  [
    "✕ Focusmodus sluiten",
    "✕ Exit focus mode"
  ],
  [
    "Technische proefopstelling · geen partij van Danya",
    "Study centre loading…"
  ],
  [
    "Verhouding video en bord",
    "Video and board ratio"
  ],
  [
    "Sleep om de verhouding te wijzigen; dubbelklik om te herstellen",
    "Drag to resize; double-click to reset"
  ],
  [
    "Hier verschijnt de originele YouTube-video zodra een geverifieerde partij is gekoppeld.",
    "Select a game to watch the original YouTube video."
  ],
  [
    "⛶ Video vergroten",
    "⛶ Enlarge video"
  ],
  [
    "Bekijk op YouTube ↗",
    "Watch on YouTube ↗"
  ],
  [
    "Originele partij ↗",
    "Original game ↗"
  ],
  [
    "De exacte starttijd van deze partij is niet beschikbaar; de video begint bij het begin.",
    "The exact game start time is unavailable; the video starts from the beginning."
  ],
  [
    "Engine analyse · Stockfish 18",
    "Engine analysis · Stockfish 18"
  ],
  [
    "Uit",
    "Off"
  ],
  [
    "Aan",
    "On"
  ],
  [
    "Stockfish 18 Lite · lokaal",
    "Stockfish 18 Lite · local"
  ],
  [
    "Zet de engine aan voor live evaluatie en de drie beste zetten.",
    "Enable the engine for live evaluation and the top three moves."
  ],
  [
    "Speel zetten op het bord om bijpassende partijen en video’s van Danya te vinden.",
    "Play moves on the board to find matching games and videos by Danya."
  ],
  [
    "Evaluatiebalk",
    "Evaluation bar"
  ],
  [
    "Bordinstellingen",
    "Board settings"
  ],
  [
    "Draai bord",
    "Flip board"
  ],
  [
    "Bordthema",
    "Board theme"
  ],
  [
    "Schaakstukken",
    "Chess pieces"
  ],
  [
    "BORDTHEMA'S",
    "BOARD THEMES"
  ],
  [
    "SCHAAKSTUKKEN",
    "CHESS PIECES"
  ],
  [
    "Sluiten",
    "Close"
  ],
  [
    "Klassiek hout",
    "Classic wood"
  ],
  [
    "Toernooi",
    "Tournament"
  ],
  [
    "Antraciet",
    "Anthracite"
  ],
  [
    "Oceaan",
    "Ocean"
  ],
  [
    "Lavendel",
    "Lavender"
  ],
  [
    "Minimalistisch",
    "Minimalist"
  ],
  [
    "Mahonie",
    "Mahogany"
  ],
  [
    "Nacht",
    "Night"
  ],
  [
    "IJszee Classic",
    "Ice sea classic"
  ],
  [
    "IJszee Soft",
    "Ice sea soft"
  ],
  [
    "Terug naar partij",
    "Back to game"
  ],
  [
    "Kies schaakstuk",
    "Choose a piece"
  ],
  [
    "Wissen",
    "Erase"
  ],
  [
    "Leeg bord",
    "Clear board"
  ],
  [
    "Partijenbibliotheek",
    "Game library"
  ],
  [
    "Zoek opening, speler of serie",
    "Search opening, player or series"
  ],
  [
    "Zoeken",
    "Search"
  ],
  [
    "Speedrunserie",
    "Speedrun series"
  ],
  [
    "Alle speedruns",
    "All speedruns"
  ],
  [
    "Alle ratings",
    "All ratings"
  ],
  [
    "Kleur van Danya",
    "Danya's colour"
  ],
  [
    "Danya: beide kleuren",
    "Danya: both colours"
  ],
  [
    "Danya: wit",
    "Danya: white"
  ],
  [
    "Danya: zwart",
    "Danya: black"
  ],
  [
    "Bibliotheek laden…",
    "Loading library…"
  ],
  [
    "Een blijvende plek voor Danya's schaakkennis",
    "A lasting home for Danya’s chess knowledge"
  ],
  [
    "Dit onafhankelijke eerbetoon is in ontwikkeling. Het doel is om zijn instructieve partijen te verbinden met de originele video's en interactieve schaakanalyse.",
    "This independent tribute connects his instructive games with the original videos and interactive chess analysis."
  ],
  [
    "De bibliotheek blijft gratis toegankelijk, zonder verplichte registratie, advertenties op deze pagina of winstoogmerk. Eventuele inkomsten uit het project worden volledig gedoneerd aan een goed doel of schaakinitiatief.",
    "The library remains free to access, with no required registration, advertising on this page or profit motive. Any proceeds from this project will be donated in full to a charity or chess initiative."
  ],
  [
    "Over het project",
    "About this project"
  ],
  [
    "Met dank aan",
    "With thanks to"
  ],
  [
    "(micshafes) voor het verzamelen en koppelen van de speedrunpartijen. Bron:",
    "(micshafes) for compiling and linking the speedrun games. Source:"
  ],
  [
    "open-sourceproject",
    "open-source project"
  ],
  [
    ". De partijen komen oorspronkelijk van Chess.com; de video’s worden afgespeeld via het originele YouTube-kanaal van Daniel Naroditsky.",
    ". The games originally come from Chess.com; the videos are embedded from Daniel Naroditsky’s original YouTube channel."
  ],
  [
    "Een community in beweging.",
    "A community in motion."
  ],
  [
    "Tempo is goed.",
    "Tempo is good."
  ],
  [
    "Licenties & Credits",
    "Licences & credits"
  ],
  [
    "Privacy & cookies",
    "Privacy & cookies"
  ],
  [
    "Ongeldige stukset",
    "Invalid piece set"
  ],
  [
    "Sprite-cache ontbreekt",
    "Piece sprite cache missing"
  ],
  [
    "Originele YouTube-video",
    "Original YouTube video"
  ],
  [
    "Partij naspelen · gebruik de navigatie onder het bord.",
    "Replay the game using the controls below the board."
  ],
  [
    "Voor deze partij is nog geen betrouwbare videokoppeling beschikbaar. De volledige partij is wel naspeelbaar.",
    "A reliable video link is not available for this game, but the full game can still be replayed."
  ],
  [
    "▶ Video bekijken",
    "▶ Watch video"
  ],
  [
    "Engine gestopt",
    "Engine stopped"
  ],
  [
    "Stockfish wordt gestart…",
    "Starting Stockfish…"
  ],
  [
    "Engine kon niet starten.",
    "Engine failed to start."
  ],
  [
    "Engine niet beschikbaar.",
    "Engine unavailable."
  ],
  [
    "Zoekmodus",
    "Search mode"
  ],
  [
    "Motief zoeken",
    "Pattern search"
  ],
  [
    "Studiemodus",
    "Study mode"
  ],
  [
    "Motief zoeken gebruikt geen engine.",
    "Pattern search does not use the engine."
  ],
  [
    "Stockfish analyseert…",
    "Stockfish is analysing…"
  ],
  [
    "Open een passende partij om de engine te gebruiken.",
    "Open a matching game to use the engine."
  ],
  [
    "Plaats de gewenste stukken; alle andere velden zijn vrij.",
    "Place the desired pieces; all other squares are unconstrained."
  ],
  [
    "Speel zetten om partijen met deze stelling te vinden.",
    "Play moves to find games with this position."
  ],
  [
    "Speel de partij na of onderzoek zelf varianten.",
    "Replay the game or explore your own variations."
  ],
  [
    "Motief zoeken · gedeeltelijke stelling",
    "Pattern search · partial position"
  ],
  [
    "Zoekmodus · vrije bordstelling",
    "Search mode · free board position"
  ],
  [
    "⋯ Meer",
    "⋯ More"
  ],
  [
    "↓ PGN downloaden",
    "↓ Download PGN"
  ],
  [
    "↗ Open in SchaakAnalyse",
    "↗ Open in chess analysis"
  ],
  [
    "Partijoverdracht niet beschikbaar. Download de PGN en open deze in SchaakAnalyse.",
    "Game transfer unavailable. Download the PGN and open it in chess analysis."
  ],
  [
    "Zoek deze stelling",
    "Find this position"
  ],
  [
    "Volg video",
    "Follow video"
  ],
  [
    "Beschikbaar zodra betrouwbare videotimestamps zijn gekoppeld",
    "Available once reliable video timestamps are linked"
  ],
  [
    "Reset bord",
    "Reset board"
  ],
  [
    "Plaats minimaal één stuk op het bord om te zoeken.",
    "Place at least one piece on the board to search."
  ],
  [
    "Geen partijen met dit motief en deze filters.",
    "No games match this pattern and these filters."
  ],
  [
    "Geen partijen bij deze stelling en filters.",
    "No games match this position and these filters."
  ],
  [
    "Meer partijen tonen",
    "Show more games"
  ],
  [
    "Halve zetten",
    "Half-moves"
  ],
  [
    "Witte koning",
    "White king"
  ],
  [
    "Witte dame",
    "White queen"
  ],
  [
    "Witte toren",
    "White rook"
  ],
  [
    "Witte loper",
    "White bishop"
  ],
  [
    "Wit paard",
    "White knight"
  ],
  [
    "Witte pion",
    "White pawn"
  ],
  [
    "Zwarte koning",
    "Black king"
  ],
  [
    "Zwarte dame",
    "Black queen"
  ],
  [
    "Zwarte toren",
    "Black rook"
  ],
  [
    "Zwarte loper",
    "Black bishop"
  ],
  [
    "Zwart paard",
    "Black knight"
  ],
  [
    "Zwarte pion",
    "Black pawn"
  ],
  [
    "Beginstelling",
    "Starting position"
  ],
  [
    "Vorige zet",
    "Previous move"
  ],
  [
    "Volgende zet",
    "Next move"
  ],
  [
    "Laatste zet",
    "Last move"
  ],
  [
    "Gebruik fullscreen in de YouTube-speler",
    "Use fullscreen in the YouTube player"
  ],
  [
    "Community Muziek",
    "Community Music"
  ],
  [
    "Kies een nummer",
    "Choose a track"
  ],
  [
    "Positie in nummer",
    "Track position"
  ],
  [
    "Vorig nummer",
    "Previous track"
  ],
  [
    "Afspelen",
    "Play"
  ],
  [
    "Volgend nummer",
    "Next track"
  ],
  [
    "Muziekvolume",
    "Music volume"
  ],
  [
    "Afspeellijst",
    "Playlist"
  ],
  [
    "Jouw afspeellijst",
    "Your playlist"
  ],
  [
    "Je afspeellijst is nog leeg. Voeg nummers toe op de muziekpagina.",
    "Your playlist is empty. Add tracks on the music page."
  ],
  [
    "Naar Community Muziek",
    "Go to Community Music"
  ],
  [
    "Nummer",
    "Track"
  ],
  [
    "Verwijderen",
    "Remove"
  ],
  [
    "Afspeellijst laden…",
    "Loading playlist…"
  ],
  [
    "Muziekbibliotheek niet beschikbaar",
    "Music library unavailable"
  ],
  [
    "Laat een eerbetoon achter",
    "Leave a tribute"
  ],
  [
    "Formulier sluiten",
    "Close form"
  ],
  [
    "Schrijf een persoonlijke herinnering aan Daniel. Berichten worden direct gepubliceerd en achteraf gemodereerd.",
    "Share a personal memory of Daniel. Tributes are published immediately and moderated afterwards."
  ],
  [
    "Naam (optioneel)",
    "Name (optional)"
  ],
  [
    "Land (optioneel)",
    "Country (optional)"
  ],
  [
    "Jouw bericht",
    "Your tribute"
  ],
  [
    "Plaats je bericht",
    "Post tribute"
  ],
  [
    "Meer eerbetuigingen tonen",
    "Show more tributes"
  ],
  [
    "Geen persoonlijke contactgegevens of links. Je kunt je eigen bericht later aanpassen of verwijderen met deze browser.",
    "No personal contact details or links. You can edit or remove your own tribute later in this browser."
  ],
  [
    "Eerbetuigingen laden…",
    "Loading tributes…"
  ],
  [
    "Nog geen eerbetuigingen. Wees de eerste die een herinnering deelt.",
    "No tributes yet. Be the first to share a memory."
  ],
  [
    "Anoniem",
    "Anonymous"
  ],
  [
    "Bewerken",
    "Edit"
  ],
  [
    "Verwijder bericht",
    "Delete tribute"
  ],
  [
    "Opslaan",
    "Save"
  ],
  [
    "Annuleren",
    "Cancel"
  ],
  [
    "Bewerklink kopiëren",
    "Copy edit link"
  ],
  [
    "Bewerklink gekopieerd. Bewaar deze privé.",
    "Edit link copied. Keep it private."
  ],
  [
    "Bericht geplaatst.",
    "Tribute posted."
  ],
  [
    "Bericht aangepast.",
    "Tribute updated."
  ],
  [
    "Bericht verwijderd.",
    "Tribute deleted."
  ],
  [
    "Er ging iets mis. Probeer het opnieuw.",
    "Something went wrong. Please try again."
  ],
  [
    "Er worden tijdelijk geen nieuwe berichten aangenomen.",
    "New tributes are temporarily closed."
  ],
  [
    "Even te veel verzoeken. Probeer het straks opnieuw.",
    "Too many requests. Please try again shortly."
  ],
  [
    "Vul een bericht in van maximaal 1.000 tekens, zonder links.",
    "Enter a tribute of up to 1,000 characters, without links."
  ],
  [
    "Bericht is niet gevonden of je bewerksleutel is ongeldig.",
    "Tribute not found or your edit key is invalid."
  ],
  [
    "Founder of Schaakkanaal",
    "Founder of Schaakkanaal"
  ],
  [
    "Wil je je bericht definitief verwijderen?",
    "Permanently delete your tribute?"
  ],
  [
    "Bewerklink",
    "Edit link"
  ],
  [
    "Eerbetuigingen",
    "Tributes"
  ],
  [
    "Herdenkingsboek",
    "Memorial guestbook"
  ],
  [
    "De berichten konden niet worden geladen.",
    "The tributes could not be loaded."
  ],
  [
    "Gratis schaken tegen bots met karakter | Schaakkanaal.nl",
    "Play chess against bots with personality for free | Schaakkanaal.nl"
  ],
  [
    "Gratis schaakanalyse & uitgebreide partijreview | Schaakkanaal.nl",
    "Free chess analysis & in-depth game review | Schaakkanaal.nl"
  ],
  [
    "Schaakmuziek – Originele muziek voor schakers | Schaakkanaal.nl",
    "Chess music – Original music for chess players | Schaakkanaal.nl"
  ],
  [
    "Ontdek onze originele schaakmuziek. Meer dan 30 nummers, ontstaan binnen onze eigen community. Van humoristische schaakliedjes tot muziek voor tijdens het schaken. Luister gratis, ontdek jouw favorieten en stel je eigen afspeellijst samen.",
    "Discover our original chess music. Over 30 tracks created within our community. From humorous chess songs to music to play chess to. Listen for free, discover your favourites and build your own playlist."
  ],
  [
    "Online schaaktoernooien Nederland | Schaakkanaal.nl",
    "Online chess tournaments in the Netherlands | Schaakkanaal.nl"
  ],
  [
    "Speel mee met onze wekelijkse online schaaktoernooien, live uitgezonden op YouTube. Bekijk de uitslagen, ontdek jouw positie in het klassement en speel bijzondere schaakpartijen opnieuw na.",
    "Join our weekly online chess tournaments, streamed live on YouTube. View the results, discover your place in the standings and replay remarkable chess games."
  ],
  [
    "SCHAAKKANAAL · COMMUNITY",
    "SCHAAKKANAAL · COMMUNITY"
  ],
  [
    "Ontdek de schaakrecords en bijzondere prestaties van onze community. Van indrukwekkende overwinningen tot historische winstreaks en opmerkelijke schaakpartijen.",
    "Discover the chess records and remarkable achievements of our community. From impressive victories to historic winning streaks and memorable chess games."
  ],
  [
    "Schaakkanaal in cijfers",
    "Schaakkanaal in numbers"
  ],
  [
    "Herbeleef onze toernooien, bekijk de uitslagen en speel de partijen na.",
    "Relive our tournaments, view the results and replay the games."
  ],
  [
    "Toernooireglement",
    "Tournament rules"
  ],
  [
    "Alles over deelname, ratinggroepen en de puntentelling van Schaakkanaal.",
    "Everything about participation, rating groups and the Schaakkanaal scoring system."
  ],
  [
    "Deelname",
    "Participation"
  ],
  [
    "Woensdag",
    "Wednesday"
  ],
  [
    "Zaterdag",
    "Saturday"
  ],
  [
    "19:00 uur",
    "19:00"
  ],
  [
    "20:00 uur",
    "20:00"
  ],
  [
    "De toernooien worden live uitgezonden op",
    "The tournaments are streamed live on"
  ],
  [
    ". De toernooilink wordt gedeeld in de streamchat.",
    ". The tournament link is shared in the stream chat."
  ],
  [
    "Je hebt minimaal 50 rapidpartijen op Chess.com nodig om deel te nemen. Alleen Zwitserse toernooien tellen mee voor het klassement.",
    "You need at least 50 rapid games on Chess.com to participate. Only Swiss tournaments count towards the standings."
  ],
  [
    "Puntentoekenning",
    "Scoring"
  ],
  [
    "Plaats binnen ratinggroep",
    "Place within rating group"
  ],
  [
    "Eerste plaats",
    "First place"
  ],
  [
    "Tweede plaats",
    "Second place"
  ],
  [
    "Derde plaats",
    "Third place"
  ],
  [
    "4e t/m 10e plaats",
    "4th–10th place"
  ],
  [
    "11e plaats en lager",
    "11th place and below"
  ],
  [
    "Voortijdig gestopt",
    "Withdrew early"
  ],
  [
    "Geen partij gespeeld",
    "No games played"
  ],
  [
    "Je ontvangt alleen de volledige plaatsingspunten als je het hele toernooi uitspeelt. Bij voortijdig stoppen krijg je één punt, ongeacht je eindpositie.",
    "You only receive full placement points if you complete the entire tournament. If you withdraw early, you receive one point regardless of your final place."
  ],
  [
    "Ratingcategorieën",
    "Rating categories"
  ],
  [
    "Categorie",
    "Category"
  ],
  [
    "1800 en hoger",
    "1800 and above"
  ],
  [
    "Iedereen speelt samen in één toernooi. De punten worden achteraf per ratinggroep toegekend, op basis van de rating die voor dat toernooi is vastgelegd.",
    "Everyone plays together in a single tournament. Points are awarded afterwards within each rating group, based on the rating recorded for that event."
  ],
  [
    "De behaalde punten tellen mee voor het maand- en jaarklassement.",
    "Points earned count towards the monthly and annual standings."
  ],
  [
    "Fair play & vragen",
    "Fair play & questions"
  ],
  [
    "Na afloop controleren de moderatoren de toernooien op fair play. Bij gegronde redenen kunnen punten worden ingetrokken.",
    "Afterwards, moderators review the tournaments for fair play. Points may be withdrawn where there are valid grounds."
  ],
  [
    "Heb je vragen? Maak een ticket aan op onze Discord-server.",
    "Have a question? Open a ticket on our Discord server."
  ],
  [
    "Statistieken konden niet worden geladen. Open de pagina opnieuw om het nog eens te proberen.",
    "Statistics could not be loaded. Reopen the page to try again."
  ],
  [
    "Toernooigegevens niet bereikbaar",
    "Tournament data unavailable"
  ],
  [
    "Analyseer gratis je schaakpartijen en ontdek je nauwkeurigheid, sterke zetten, fouten en gemiste kansen met een uitgebreide partijreview. Begrijp je zetten en verbeter je schaakspel.",
    "Analyse your chess games for free and discover your accuracy, strong moves, mistakes and missed opportunities with an extensive game review. Understand your moves and improve your chess."
  ],
  [
    "Schaakkanaal gebruikt dezelfde nauwkeurigheidsformule als Lichess. De uiteindelijke percentages kunnen desondanks afwijken doordat verschillende schaakengines, engineversies, zoekinstellingen en beschikbare rekenkracht tot andere stellingsevaluaties kunnen leiden.",
    "Schaakkanaal uses the same accuracy formula as Lichess. The resulting percentages may nevertheless differ because different chess engines, engine versions, search settings and available computing power may produce different position evaluations."
  ],
  [
    "Gratis schaakquiz – Test jouw schaakkennis | Schaakkanaal.nl",
    "Free chess quiz – Test your chess knowledge | Schaakkanaal.nl"
  ],
  [
    "Verzamel je leger. Verover de troon.",
    "Collect your army. Conquer the throne."
  ],
  [
    "Test je schaakkennis met onze gratis online schaakquiz. Beantwoord vragen over tactiek, schaaktheorie, beroemde schakers, geschiedenis en nog veel meer. Verzamel alle zes schaakstukken en win de Koningsproef.",
    "Test your chess knowledge with our free online chess quiz. Answer questions about tactics, chess theory, famous players, history and much more. Collect all six chess pieces and win the King's Challenge."
  ],
  [
    "Spelgeluid",
    "Game sound"
  ],
  [
    "Grote schaakstukken: categorievakjes. Gouden kroon: finale. Kies na de worp een oplichtend vakje.",
    "Large chess pieces: category squares. Gold crown: final challenge. Choose a highlighted square after rolling."
  ],
  [
    "Welkom, schaker!",
    "Welcome, chess player!"
  ],
  [
    "Kies jouw speelfiguur",
    "Choose your game piece"
  ],
  [
    "Start het spel",
    "Start game"
  ],
  [
    "Vijf levens. Verzamel zes stukken en win de Koningsproef.",
    "Five lives. Collect six pieces and win the King's Challenge."
  ],
  [
    "TESTMODUS · alleen categorievakjes · geen topscores",
    "TEST MODE · category spaces only · no leaderboard entries"
  ],
  [
    "Dobbelsteen: 5",
    "Dice: 5"
  ],
  [
    "Gooi de dobbelsteen",
    "Roll the dice"
  ],
  [
    "Stapel vragenkaarten",
    "Deck of question cards"
  ],
  [
    "VRAGENKAARTEN",
    "QUESTION CARDS"
  ],
  [
    "Nieuw spel",
    "New game"
  ],
  [
    "🏆 Topscores",
    "🏆 High scores"
  ],
  [
    "Alleen winnaars · wereldwijd",
    "Winners only · worldwide"
  ],
  [
    "Volle levens · bonus niet nodig",
    "Full lives · no bonus needed"
  ],
  [
    "Gooi opnieuw.",
    "Roll again."
  ],
  [
    "De vragenbank is tijdelijk niet beschikbaar. Probeer opnieuw.",
    "The question bank is temporarily unavailable. Try again."
  ],
  [
    "De opening gewonnen. Gefeliciteerd. Nu begint de partij.",
    "You've won the opening. Congratulations. Now the game begins."
  ],
  [
    "Hoofdnavigatie",
    "Main navigation"
  ],
  [
    "Navigatie",
    "Navigation"
  ],
  [
    "Ontdek",
    "Explore"
  ],
  [
    "Muziek",
    "Music"
  ],
  [
    "Bots",
    "Bots"
  ],
  [
    "Onze taal",
    "Our language"
  ],
  [
    "Over",
    "About"
  ],
  [
    "Contact",
    "Contact"
  ],
  [
    "Schaakbots",
    "Chess bots"
  ],
  [
    "Schaak",
    "Chess"
  ],
  [
    "Schaakbord",
    "Chessboard"
  ],
  [
    "Analyse",
    "Analysis"
  ],
  [
    "Partij Analyse",
    "Game analysis"
  ],
  [
    "Schaakbord en zetnavigatie",
    "Chessboard and move navigation"
  ],
  [
    "Zetnavigatie",
    "Move navigation"
  ],
  [
    "Schaakkanaal homepage",
    "Schaakkanaal homepage"
  ],
  [
    "Ga naar de homepage van Schaakkanaal",
    "Go to the Schaakkanaal homepage"
  ],
  [
    "Naar Schaakkanaal",
    "Back to Schaakkanaal"
  ],
  [
    "← Schaakkanaal",
    "← Schaakkanaal"
  ],
  [
    "← Terug naar de homepage",
    "← Back to the homepage"
  ],
  [
    "Schaakkanaal · Home",
    "Schaakkanaal · Home"
  ],
  [
    "Schaakengines en technologie",
    "Chess engines and technology"
  ],
  [
    "Community Schaakbots",
    "Community Chess Bots"
  ],
  [
    "Toernooien",
    "Tournaments"
  ],
  [
    "🏆 Toernooien",
    "🏆 Tournaments"
  ],
  [
    "Toernooi kiezen",
    "Choose tournament"
  ],
  [
    "Toernooiarchief",
    "Tournament archive"
  ],
  [
    "Toernooiadministratie (inloggen vereist)",
    "Tournament administration (login required)"
  ],
  [
    "Schaaktriviant beheren (inloggen vereist)",
    "Manage Schaaktriviant (login required)"
  ],
  [
    "⚙ Beheren",
    "⚙ Admin"
  ],
  [
    "Partij",
    "Game"
  ],
  [
    "Partijen",
    "Games"
  ],
  [
    "Partijreview",
    "Game review"
  ],
  [
    "Partij importeren",
    "Import game"
  ],
  [
    "Partij openen",
    "Open game"
  ],
  [
    "Review partij",
    "Review game"
  ],
  [
    "Start je partijreview",
    "Start your game review"
  ],
  [
    "Start een nieuwe schaakanalyse",
    "Start a new chess analysis"
  ],
  [
    "Nieuwe analyse",
    "New analysis"
  ],
  [
    "Nieuwe analyse starten?",
    "Start a new analysis?"
  ],
  [
    "Weet u zeker dat u een nieuwe analyse wilt starten?",
    "Are you sure you want to start a new analysis?"
  ],
  [
    "Ja",
    "Yes"
  ],
  [
    "Nee",
    "No"
  ],
  [
    "Analyseer partij →",
    "Analyse game →"
  ],
  [
    "♟ ANALYSEER PARTIJ",
    "♟ ANALYSE GAME"
  ],
  [
    "Analyseer partij",
    "Analyse game"
  ],
  [
    "Kies je tegenstander",
    "Choose your opponent"
  ],
  [
    "Kies een tegenstander",
    "Choose an opponent"
  ],
  [
    "Kies een tegenstander en start een partij",
    "Choose an opponent and start a game"
  ],
  [
    "Jouw tegenstander, jouw niveau.",
    "Your opponent, your level."
  ],
  [
    "Jouw kleur",
    "Your colour"
  ],
  [
    "Wit",
    "White"
  ],
  [
    "Zwart",
    "Black"
  ],
  [
    "wit",
    "white"
  ],
  [
    "zwart",
    "black"
  ],
  [
    "♔ Wit",
    "♔ White"
  ],
  [
    "♚ Zwart",
    "♚ Black"
  ],
  [
    "Aan (in het kader)",
    "On (inside the frame)"
  ],
  [
    "WEERGAVE",
    "DISPLAY"
  ],
  [
    "Geluid",
    "Sound"
  ],
  [
    "Geluid aan of uit",
    "Toggle sound"
  ],
  [
    "Stukschaduw",
    "Piece shadow"
  ],
  [
    "Stukschaduw aan of uit",
    "Toggle piece shadow"
  ],
  [
    "Coördinaten",
    "Coordinates"
  ],
  [
    "Zetkwalificaties op bord",
    "Move classifications on board"
  ],
  [
    "Zetkwalificaties op bord aan of uit",
    "Toggle move classifications on board"
  ],
  [
    "Bordeaux",
    "Burgundy"
  ],
  [
    "Bord draaien",
    "Flip board"
  ],
  [
    "Startpositie",
    "Starting position"
  ],
  [
    "Begin",
    "Start"
  ],
  [
    "Einde",
    "End"
  ],
  [
    "Partijzetten",
    "Game moves"
  ],
  [
    "Zetten",
    "Moves"
  ],
  [
    "zet",
    "move"
  ],
  [
    "zetten",
    "moves"
  ],
  [
    "0 zetten",
    "0 moves"
  ],
  [
    "Nog geen zetten geladen.",
    "No moves loaded yet."
  ],
  [
    "De zetten verschijnen hier automatisch…",
    "Moves will appear here automatically…"
  ],
  [
    "Actuele stelling",
    "Current position"
  ],
  [
    "Sleep om het schaakbord te vergroten of verkleinen",
    "Drag to resize the chessboard"
  ],
  [
    "Schaakbord vergroten of verkleinen",
    "Resize chessboard"
  ],
  [
    "Geslagen stukken boven",
    "Captured pieces above"
  ],
  [
    "Geslagen stukken onder",
    "Captured pieces below"
  ],
  [
    "Huidige opening",
    "Current opening"
  ],
  [
    "Openingsherkenning laden…",
    "Identifying opening…"
  ],
  [
    "Nog geen opening · speel een zet",
    "No opening yet · play a move"
  ],
  [
    "Opening nog niet herkend",
    "Opening not identified yet"
  ],
  [
    "Openingsherkenning niet beschikbaar",
    "Opening recognition unavailable"
  ],
  [
    "Stellingsevaluatie: gelijkspel",
    "Position evaluation: draw"
  ],
  [
    "Evaluatie voor zwart en wit",
    "Evaluation for black and white"
  ],
  [
    "Zoekdiepte",
    "Search depth"
  ],
  [
    "10 · snel",
    "10 · fast"
  ],
  [
    "14 · standaard",
    "14 · standard"
  ],
  [
    "16 · grondiger",
    "16 · deeper"
  ],
  [
    "18 · langzaam",
    "18 · slow"
  ],
  [
    "Huidige diepte",
    "Current depth"
  ],
  [
    "Engine aan of uit",
    "Toggle engine"
  ],
  [
    "Drie beste enginevarianten",
    "Top three engine lines"
  ],
  [
    "Analyseren…",
    "Analysing…"
  ],
  [
    "Klaar om een partij of stelling te openen.",
    "Ready to open a game or position."
  ],
  [
    "Klaar om de partij te analyseren.",
    "Ready to analyse the game."
  ],
  [
    "Bekijk analyseresultaat",
    "View analysis results"
  ],
  [
    "PGN-notatie",
    "PGN notation"
  ],
  [
    "Plak hier een PGN-partij, bijvoorbeeld: 1. e4 e5 2. Nf3 Nc6",
    "Paste a PGN game here, e.g. 1. e4 e5 2. Nf3 Nc6"
  ],
  [
    "Kies een PGN-bestand van je apparaat",
    "Choose a PGN file from your device"
  ],
  [
    "PGN uploaden",
    "Upload PGN"
  ],
  [
    "Kopieer PGN",
    "Copy PGN"
  ],
  [
    "Bekijk resultaat",
    "View results"
  ],
  [
    "Of laad een stelling (FEN)",
    "Or load a position (FEN)"
  ],
  [
    "Plak hier een FEN-stelling",
    "Paste a FEN position here"
  ],
  [
    "Laad FEN-stelling",
    "Load FEN position"
  ],
  [
    "Partij analyseren...",
    "Analysing game..."
  ],
  [
    "Stockfish 18 · diepte 16",
    "Stockfish 18 · depth 16"
  ],
  [
    "Voortgang partijreview",
    "Game review progress"
  ],
  [
    "Partijnauwkeurigheid",
    "Game accuracy"
  ],
  [
    "Zetkwalificaties: wit, symbool en zwart",
    "Move classifications: white, symbol and black"
  ],
  [
    "← Terug naar partij",
    "← Back to game"
  ],
  [
    "PARTIJ AFGEROND",
    "GAME OVER"
  ],
  [
    "U heeft gewonnen!",
    "You won!"
  ],
  [
    "U heeft gewonnen door schaakmat.",
    "You won by checkmate."
  ],
  [
    "Nieuwe bot",
    "New bot"
  ],
  [
    "PARTIJINSTELLINGEN",
    "GAME SETTINGS"
  ],
  [
    "Partijbeheer",
    "Game controls"
  ],
  [
    "PARTIJBEHEER",
    "GAME CONTROLS"
  ],
  [
    "PARTIJNOTATIE",
    "GAME NOTATION"
  ],
  [
    "START PARTIJ",
    "START GAME"
  ],
  [
    "Speelsterkte",
    "Playing strength"
  ],
  [
    "Evaluatiebalk tonen",
    "Show evaluation bar"
  ],
  [
    "De evaluatiebalk is voorbereid; de enginekoppeling volgt in een volgende stap.",
    "The evaluation bar is ready; the engine connection will follow in a later update."
  ],
  [
    "← Instellingen",
    "← Settings"
  ],
  [
    "Partij bezig",
    "Game in progress"
  ],
  [
    "Partij beëindigd",
    "Game finished"
  ],
  [
    "Opgeven",
    "Resign"
  ],
  [
    "Opnieuw",
    "Restart"
  ],
  [
    "↓ DOWNLOAD PGN",
    "↓ DOWNLOAD PGN"
  ],
  [
    "Na afloop kun je de volledige partij downloaden.",
    "After the game, you can download the complete PGN."
  ],
  [
    "Oprichter",
    "Founder"
  ],
  [
    "Moderator",
    "Moderator"
  ],
  [
    "Communitylid",
    "Community member"
  ],
  [
    "Personages",
    "Characters"
  ],
  [
    "Bekende gezichten van het Schaakkanaal",
    "Familiar faces from Schaakkanaal"
  ],
  [
    "Unieke karakters met een eigen speelstijl",
    "Unique personalities with their own playing styles"
  ],
  [
    "Vrij spelen",
    "Free play"
  ],
  [
    "Speel op jouw niveau",
    "Play at your level"
  ],
  [
    "Instelbare speelsterkte",
    "Adjustable playing strength"
  ],
  [
    "← Alle tegenstanders",
    "← All opponents"
  ],
  [
    "Speel tegen de community",
    "Play against the community"
  ],
  [
    "Beschikbaar",
    "Available"
  ],
  [
    "Andere bots volgen",
    "More bots are coming"
  ],
  [
    "Binnenkort",
    "Coming soon"
  ],
  [
    "Andere bots",
    "Other bots"
  ],
  [
    "Nieuwe tegenstanders",
    "New opponents"
  ],
  [
    "Volgen",
    "Coming"
  ],
  [
    "Uit de community",
    "From the community"
  ],
  [
    "Persoonlijk openingsboek + Maia-3",
    "Personal opening book + Maia-3"
  ],
  [
    "Speler",
    "Player"
  ],
  [
    "Spelersnaam",
    "Player name"
  ],
  [
    "Jouw naam",
    "Your name"
  ],
  [
    "Ratinggroepen",
    "Rating groups"
  ],
  [
    "Algemeen klassement",
    "Overall standings"
  ],
  [
    "Klassement",
    "Standings"
  ],
  [
    "Maandklassement",
    "Monthly standings"
  ],
  [
    "Jaarklassement",
    "Annual standings"
  ],
  [
    "Periode kiezen",
    "Select period"
  ],
  [
    "Kies een speler",
    "Choose a player"
  ],
  [
    "Kies een partij",
    "Choose a game"
  ],
  [
    "Rondes",
    "Rounds"
  ],
  [
    "Reglement",
    "Rules"
  ],
  [
    "Punten",
    "Points"
  ],
  [
    "Ptn",
    "Pts"
  ],
  [
    "Laden...",
    "Loading..."
  ],
  [
    "Laden…",
    "Loading…"
  ],
  [
    "Partijen laden…",
    "Loading games…"
  ],
  [
    "Statistieken laden…",
    "Loading statistics…"
  ],
  [
    "Statistieken niet beschikbaar",
    "Statistics unavailable"
  ],
  [
    "Muzieknummers ophalen...",
    "Loading tracks..."
  ],
  [
    "Nog niets wordt afgespeeld",
    "Nothing is playing yet"
  ],
  [
    "Alle nummers van de community",
    "All community tracks"
  ],
  [
    "Muziek equalizer",
    "Music equaliser"
  ],
  [
    "🎶 Mijn afspeellijst",
    "🎶 My playlist"
  ],
  [
    "Sleep nummers hierheen of gebruik ＋",
    "Drag tracks here or use ＋"
  ],
  [
    "Sleep hier nummers naartoe om je eigen lijst te maken.",
    "Drag tracks here to create your playlist."
  ],
  [
    "🔀 Shuffle uit",
    "🔀 Shuffle off"
  ],
  [
    "🔀 Shuffle aan",
    "🔀 Shuffle on"
  ],
  [
    "🔁 Herhalen uit",
    "🔁 Repeat off"
  ],
  [
    "🔁 Herhalen aan",
    "🔁 Repeat on"
  ],
  [
    "🏆 Community Top 10",
    "🏆 Community Top 10"
  ],
  [
    "De populairste nummers",
    "The most popular tracks"
  ],
  [
    "Nog geen stemmen.",
    "No votes yet."
  ],
  [
    "Het ophalen van de muziek is niet gelukt.",
    "Could not load the music."
  ],
  [
    "De Top 10 kon niet worden opgehaald.",
    "Could not load the top 10."
  ],
  [
    "Schaakkanaal.nl • Community Muziek",
    "Schaakkanaal.nl • Community Music"
  ],
  [
    "Naam",
    "Name"
  ],
  [
    "E-mailadres",
    "Email address"
  ],
  [
    "Onderwerp",
    "Subject"
  ],
  [
    "Bericht",
    "Message"
  ],
  [
    "Stuur een bericht",
    "Send a message"
  ],
  [
    "Kies een onderwerp",
    "Choose a subject"
  ],
  [
    "Verstuur bericht",
    "Send message"
  ],
  [
    "Licenties",
    "Licences"
  ],
  [
    "Licentie",
    "Licence"
  ],
  [
    "Credits",
    "Credits"
  ],
  [
    "Licenties & Credits · Schaakkanaal",
    "Licences & credits · Schaakkanaal"
  ],
  [
    "Privacy & cookies | Schaakkanaal",
    "Privacy & cookies | Schaakkanaal"
  ],
  [
    "Tempo is goed!",
    "Tempo is good!"
  ],
  [
    "Plak eerst een PGN-partij of upload een PGN-bestand.",
    "Paste a PGN game or upload a PGN file first."
  ],
  [
    "Nieuwe analyse gestart. Het bord is leeg en klaar voor gebruik.",
    "New analysis started. The board is ready to use."
  ],
  [
    "Partij delen",
    "Share game"
  ],
  [
    "✓ Succesvol gekopieerd. Klaar om te delen!",
    "✓ Copied successfully. Ready to share!"
  ],
  [
    "Kopiëren mislukt. Selecteer de tekst handmatig.",
    "Copy failed. Select the text manually."
  ],
  [
    "Deel de link in Discord. De ontvanger kan de partij direct openen.",
    "Share the link in Discord. The recipient can open the game directly."
  ],
  [
    "Bij het maken van een deellink wordt je partij opgeslagen. Maximaal 50.000 gedeelde partijen worden bewaard; de oudste links kunnen vervallen.",
    "Creating a share link stores your game. Up to 50,000 shared games are retained; the oldest links may expire."
  ],
  [
    "Zijvariant",
    "Variation"
  ],
  [
    "De partij kon niet automatisch worden doorgestuurd. Download het PGN-bestand en upload het op de analysepagina.",
    "The game could not be transferred automatically. Download the PGN file and upload it on the analysis page."
  ],
  [
    "Schaakkanaal · Partij Analyse",
    "Schaakkanaal · Game analysis"
  ],
  [
    "Schaakkanaal · CommunityBots",
    "Schaakkanaal · CommunityBots"
  ],
  [
    "Versturen…",
    "Sending…"
  ],
  [
    "Vragenkaart",
    "Question card"
  ],
  [
    "Engine analyse",
    "Engine analysis"
  ],
  [
    "Schaaktriviant",
    "Chess Trivia"
  ],
  [
    "♚ Schaaktriviant",
    "♚ Chess Trivia"
  ],
  [
    "SCHAAKTRIVIANT",
    "CHESS TRIVIA"
  ],
  [
    "SCHAAKKANAAL PRESENTEERT · v0.2.3",
    "SCHAAKKANAAL PRESENTS · v0.2.3"
  ],
  [
    "Toernooiresultaten · versie 0.5.27",
    "Tournament results · version 0.5.27"
  ],
  [
    "PGN wordt gecontroleerd…",
    "Checking PGN…"
  ],
  [
    "Export mislukt.",
    "Export failed."
  ],
  [
    "Prestatiekaart gedownload.",
    "Game card downloaded."
  ],
  [
    "Kopieer partijlink",
    "Copy game link"
  ],
  [
    "Deellink maken…",
    "Creating share link…"
  ],
  [
    "Deel je kaart via Discord, WhatsApp of andere platforms. Oudere links kunnen vervallen zodra de opslaglimiet is bereikt.",
    "Share your card via Discord, WhatsApp or other platforms. Older links may expire once the storage limit is reached."
  ],
  [
    "Partijdatum",
    "Game date"
  ],
  [
    "Deel je prestatiekaart via Discord, WhatsApp of andere platforms.",
    "Share your game card via Discord, WhatsApp or other platforms."
  ],
  [
    "Kopiëren",
    "Copy"
  ],
  [
    "Gekopieerd ✓",
    "Copied ✓"
  ],
  [
    "DimitriBot is schaakmat gezet",
    "DimitriBot has been checkmated"
  ],
  [
    "Patstelling – remise",
    "Stalemate – draw"
  ],
  [
    "Drievoudige herhaling – remise mogelijk",
    "Threefold repetition – draw possible"
  ],
  [
    "Onvoldoende materiaal – remise",
    "Insufficient material – draw"
  ],
  [
    "Remise",
    "Draw"
  ],
  [
    "U heeft verloren.",
    "You lost."
  ],
  [
    "U heeft verloren door schaakmat.",
    "You lost by checkmate."
  ],
  [
    "Remise!",
    "Draw!"
  ],
  [
    "Remise door herhaling.",
    "Draw by repetition."
  ],
  [
    "Remise door patstelling.",
    "Draw by stalemate."
  ],
  [
    "Maia wordt geladen…",
    "Loading Maia…"
  ],
  [
    "Agressiviteit",
    "Aggression"
  ],
  [
    "Tactiek",
    "Tactics"
  ],
  [
    "Positioneel",
    "Positional play"
  ],
  [
    "Eindspel",
    "Endgame"
  ],
  [
    "Afruilen",
    "Exchanges"
  ],
  [
    "Verdediging",
    "Defence"
  ],
  [
    "Instelbare Elo",
    "Adjustable Elo"
  ],
  [
    "NEEM CONTACT OP",
    "GET IN TOUCH"
  ],
  [
    "Heb je een vraag, een goed idee of een interessant voorstel? Ik hoor graag van je!",
    "Do you have a question, a great idea or an interesting proposal? I'd love to hear from you!"
  ],
  [
    "Waarmee kan ik je helpen?",
    "How can I help you?"
  ],
  [
    "Algemene vragen",
    "General enquiries"
  ],
  [
    "Vragen over Schaakkanaal, de website of onze activiteiten.",
    "Questions about Schaakkanaal, the website or our activities."
  ],
  [
    "Zakelijke samenwerkingen",
    "Business collaborations"
  ],
  [
    "Sponsoring, partnerships, promoties en andere zakelijke voorstellen.",
    "Sponsorships, partnerships, promotions and other business proposals."
  ],
  [
    "Suggesties & feedback",
    "Suggestions & feedback"
  ],
  [
    "Help mee om Schaakkanaal nog beter te maken.",
    "Help make Schaakkanaal even better."
  ],
  [
    "Onze community",
    "Our community"
  ],
  [
    "Voor schaakvragen, toernooien en gezelligheid ben je ook welkom op Discord.",
    "You're also welcome on Discord for chess questions, tournaments and good company."
  ],
  [
    "Naar Discord ↗",
    "Join Discord ↗"
  ],
  [
    "Algemene vraag",
    "General enquiry"
  ],
  [
    "Zakelijke samenwerking",
    "Business collaboration"
  ],
  [
    "Suggestie of feedback",
    "Suggestion or feedback"
  ],
  [
    "Technisch probleem",
    "Technical issue"
  ],
  [
    "Overig",
    "Other"
  ],
  [
    "Laat dit veld leeg",
    "Leave this field empty"
  ],
  [
    "Je gegevens worden via Formspree verwerkt om je bericht te ontvangen en te beantwoorden. Deel geen gevoelige gegevens. Lees ook het",
    "Your data is processed through Formspree to receive and respond to your message. Do not share sensitive information. See also the"
  ],
  [
    "privacybeleid van Formspree",
    "Formspree privacy policy"
  ],
  [
    "Bij Schaakkanaal willen we zorgvuldig omgaan met je gegevens.",
    "At Schaakkanaal, we aim to handle your data with care."
  ],
  [
    "Wie is verantwoordelijk?",
    "Who is responsible?"
  ],
  [
    "Dimitri Okkerse, beheerder van Schaakkanaal.nl. Voor privacyvragen kun je terecht bij ons",
    "Dimitri Okkerse, administrator of Schaakkanaal.nl. For privacy enquiries, you can use our"
  ],
  [
    "contactformulier",
    "contact form"
  ],
  [
    "Bezoekersstatistieken",
    "Visitor statistics"
  ],
  [
    "Schaakkanaal verwerkt beperkte gebruiksgegevens, waaronder browsercodes, paginabezoeken, tijdstippen en functiegebruik, op basis van een gerechtvaardigd belang bij websiteverbetering. IP-adressen worden uitsluitend voor de filtering van testverkeer verwerkt binnen de statistiekendienst. De gegevens worden niet gebruikt voor commerciële profilering. Gedetailleerde bezoekersstatistieken worden maximaal 90 dagen bewaard en daarna automatisch verwijderd. Niet tot individuele bezoekers herleidbare statistieken kunnen langer worden bewaard.",
    "Schaakkanaal processes limited usage data, including browser identifiers, page visits, timestamps and feature usage, based on a legitimate interest in improving the website. IP addresses are processed within the statistics service solely to filter test traffic. The data is not used for commercial profiling. Detailed visitor statistics are retained for up to 90 days and then automatically deleted. Statistics that cannot be traced back to individual visitors may be retained for longer."
  ],
  [
    "Bezoekersstatistieken staan standaard aan. Je kunt ze voor deze browser uitschakelen.",
    "Visitor statistics are enabled by default. You can disable them for this browser."
  ],
  [
    "Bezoekersstatistieken toestaan",
    "Allow visitor statistics"
  ],
  [
    "Als je ons een bericht stuurt, verwerken we je naam, e-mailadres, onderwerp en bericht om je vraag te beantwoorden. Hiervoor gebruiken we Formspree. Zie ook het",
    "When you send us a message, we process your name, email address, subject and message to respond to your enquiry. We use Formspree for this purpose. See also the"
  ],
  [
    ". Berichten worden bewaard zolang nodig voor de afhandeling en eventuele wettelijke verplichtingen.",
    ". Messages are retained for as long as necessary to handle the enquiry and meet any legal obligations."
  ],
  [
    "Wanneer het herdenkingsboek beschikbaar is, kun je vrijwillig een openbaar eerbetoon plaatsen. Je bericht en de optionele naam en land worden openbaar weergegeven, met de plaatsingsdatum. Deel geen contactgegevens of andere gevoelige persoonsgegevens in je tekst. De berichten zijn bedoeld om langdurig bewaard te blijven. Je kunt je eigen bericht bewerken of verwijderen met de privésleutel in je browser of de bewerklink. Een hash van de bewerksleutel wordt bewaard in de database; de sleutel zelf blijft bij jou. De dienst slaat geen IP-adressen op in de berichtendatabase. De hosting en reverse proxy kunnen wel technische loggegevens verwerken. Voor verwijdering zonder bewerksleutel kun je contact met ons opnemen.",
    "When the memorial guestbook is available, you may voluntarily post a public tribute. Your message, optional name and country, and posting date are displayed publicly. Do not share contact information or other sensitive personal data in your text. Tributes are intended to be retained long term. You can edit or delete your own message using the private key in your browser or the edit link. A hash of the edit key is stored in the database; the key itself remains with you. The service does not store IP addresses in the message database. Hosting and reverse proxy services may process technical log data. To request deletion without an edit key, please contact us."
  ],
  [
    "Externe diensten en browseropslag",
    "External services and browser storage"
  ],
  [
    "We gebruiken GitHub Pages en TransIP voor hosting. Deze diensten kunnen technische loggegevens verwerken. Browseropslag helpt ons instellingen en voorkeuren te onthouden. Externe diensten kunnen eigen privacyvoorwaarden hebben.",
    "We use GitHub Pages and TransIP for hosting. These services may process technical log data. Browser storage helps us remember settings and preferences. External services may have their own privacy terms."
  ],
  [
    "Jouw privacyrechten",
    "Your privacy rights"
  ],
  [
    "Je kunt via ons contactformulier vragen om inzage, correctie, verwijdering, beperking of overdracht van je gegevens, voor zover van toepassing, of bezwaar maken tegen verwerking. Je kunt ook een klacht indienen bij de",
    "You may use our contact form to request access, rectification, deletion, restriction or portability of your data, where applicable, or object to processing. You may also file a complaint with the"
  ],
  [
    "Autoriteit Persoonsgegevens",
    "Dutch Data Protection Authority"
  ],
  [
    "SCHAAKKANAAL · TRANSPARANTIE",
    "SCHAAKKANAAL · TRANSPARENCY"
  ],
  [
    "Schaakkanaal bouwt voort op het werk van open-sourceontwikkelaars, onderzoekers en kunstenaars. Op deze pagina vermelden we hun bijdragen en de bijbehorende gebruiksvoorwaarden.",
    "Schaakkanaal builds on the work of open-source developers, researchers and artists. This page acknowledges their contributions and the applicable terms of use."
  ],
  [
    "Stockfish-ontwikkelaars · GPLv3.",
    "Stockfish developers · GPLv3."
  ],
  [
    "Project en broncode",
    "Project and source code"
  ],
  [
    ". De exacte bronversies, browserbuilds en bijbehorende netwerkbestanden worden nog geïnventariseerd.",
    ". The exact source versions, browser builds and associated network files are still being documented."
  ],
  [
    "Maia-onderzoeksteam.",
    "Maia research team."
  ],
  [
    ". Licenties van de gebruikte modellen en browserimplementatie worden nog gecontroleerd.",
    ". Licences for the models and browser implementation used are still being reviewed."
  ],
  [
    "Project en licentie",
    "Project and licence"
  ],
  [
    "Jeff Hlywa en bijdragers ·",
    "Jeff Hlywa and contributors ·"
  ],
  [
    "Bordthema’s",
    "Board themes"
  ],
  [
    "De huidige kleurthema’s zijn onderdeel van Schaakkanaal. Voor de Lichess-textuurcollectie: auteurs van Lila en pirouetti, AGPLv3 of later.",
    "The current colour themes are part of Schaakkanaal. For the Lichess texture collection: authors of Lila and pirouetti, AGPLv3 or later."
  ],
  [
    "Originele bestanden",
    "Original files"
  ],
  [
    "Volledige licentie",
    "Full licence"
  ],
  [
    ". Gebruikte originele afbeeldingen: Wood 2, Maple, Maple 2, Canvas en Green Plastic.",
    ". Original images used: Wood 2, Maple, Maple 2, Canvas and Green Plastic."
  ],
  [
    "Lokale licentietekst",
    "Local licence text"
  ],
  [
    "Lokale credits",
    "Local credits"
  ],
  [
    "De volgende vermeldingen komen uit de officiële Lichess-licentieverklaring. De herkomst van onze lokale SVG-bestanden moet nog per set worden bevestigd.",
    "The following acknowledgements come from the official Lichess licence declaration. The provenance of our local SVG files still needs to be confirmed for each set."
  ],
  [
    "Armando Hernandez Marroquin · GPLv2 of later.",
    "Armando Hernandez Marroquin · GPLv2 or later."
  ],
  [
    "Schaakkanaal Signature, Elegance, Elegance Flat en Harbard",
    "Schaakkanaal Signature, Elegance, Elegance Flat and Harbard"
  ],
  [
    "Eigen Schaakkanaal-ontwerpen, ontwikkeld met AI-ondersteuning. Deze namen en ontwerpen worden gebruikt als herkenningstekens van Schaakkanaal.nl. Alle rechten voorbehouden voor zover wettelijk beschermd. De grafische bestanden worden niet onder de open-sourcelicenties van de externe stuksets aangeboden. Voor hergebruik of distributie:",
    "Original Schaakkanaal designs developed with AI assistance. These names and designs are used as distinctive elements of Schaakkanaal.nl. All rights reserved to the extent protected by law. These graphic files are not offered under the open-source licences of the external piece sets. For reuse or distribution:"
  ],
  [
    "neem contact op",
    "contact us"
  ],
  [
    ". Deze vermelding houdt geen officiële merkregistratie in.",
    ". This statement does not imply official trademark registration."
  ],
  [
    "Colin M. L. Burnett · GPLv2 of later.",
    "Colin M. L. Burnett · GPLv2 or later."
  ],
  [
    "Cardinal en Staunty",
    "Cardinal and Staunty"
  ],
  [
    "sadsnake1 · CC BY-NC-SA 4.0 (niet-commercieel).",
    "sadsnake1 · CC BY-NC-SA 4.0 (non-commercial)."
  ],
  [
    "Eric Bentzen · uitsluitend persoonlijk, niet-commercieel gebruik volgens Lichess.",
    "Eric Bentzen · personal, non-commercial use only, according to Lichess."
  ],
  [
    "Overige sets",
    "Other sets"
  ],
  [
    "Anarchy, Chicago, Governor BW en Livius: herkomst en rechten nog te verifiëren.",
    "Anarchy, Chicago, Governor BW and Livius: provenance and rights still to be verified."
  ],
  [
    "Officiële bronvermelding",
    "Official attribution"
  ],
  [
    "Openingsgegevens en analyse",
    "Opening data and analysis"
  ],
  [
    "Lichess-openingsdatabase",
    "Lichess opening database"
  ],
  [
    "CC0-licentietekst",
    "CC0 licence text"
  ],
  [
    "Nauwkeurigheidsmethodiek",
    "Accuracy methodology"
  ],
  [
    "Gebaseerd op de",
    "Based on the"
  ],
  [
    "Lichess-methodiek",
    "Lichess methodology"
  ],
  [
    "Overige onderdelen",
    "Other components"
  ],
  [
    "Geluiden, lettertypen, overige bibliotheken en eventuele externe grafische bestanden worden nog geïnventariseerd.",
    "Sounds, fonts, other libraries and any external graphic files are still being documented."
  ],
  [
    "Deze pagina is een groeiend overzicht, geen verklaring dat alle gebruiksrechten al volledig zijn gecontroleerd. De oorspronkelijke licentievoorwaarden blijven van toepassing.",
    "This page is an evolving overview, not a declaration that all usage rights have been fully verified. The original licence terms remain applicable."
  ],
  [
    "Schaaktriviant – puzzels",
    "Schaaktriviant – puzzles"
  ],
  [
    "De schaakpuzzels zijn afkomstig uit de",
    "The chess puzzles come from the"
  ],
  [
    "Lichess-puzzeldatabase",
    "Lichess puzzle database"
  ],
  [
    "(CC0 1.0). De selectie en meerkeuzealternatieven zijn met Stockfish gecontroleerd.",
    "(CC0 1.0). The selection and multiple-choice alternatives have been checked with Stockfish."
  ],
  [
    "Community Bots – experimentele Fusion-integratie",
    "Community Bots – experimental Fusion integration"
  ],
  [
    "De nieuwe engineverbinding wordt ontwikkeld en getest. De berekeningen vinden plaats in de browser. De enginebestanden worden aangeboden vanaf onze VPS.",
    "The new engine connection is being developed and tested. Calculations take place in the browser. The engine files are served from our VPS."
  ],
  [
    "Psyyke en bijdragers · GPLv3.",
    "Psyyke and contributors · GPLv3."
  ],
  [
    "Vastgelegde upstream-bronversie",
    "Pinned upstream source version"
  ],
  [
    "Licentietekst",
    "Licence text"
  ],
  [
    ". De hashes van fusionEngine.js en fusionWorker.js zijn gecontroleerd en komen overeen.",
    ". The hashes of fusionEngine.js and fusionWorker.js have been checked and match."
  ],
  [
    "CSSLab en bijdragers. De",
    "CSSLab and contributors. The"
  ],
  [
    "ACAS-browserintegratie",
    "ACAS browser integration"
  ],
  [
    "vermeldt GPLv3. De afzonderlijke modelrechten en exacte modelherkomst worden nog gecontroleerd.",
    "lists GPLv3. Individual model rights and exact model provenance are still being reviewed."
  ],
  [
    "Chess.com, LLC, Stockfish-ontwikkelaars en netwerkontwikkelaar Linmiao Xu · GPLv3.",
    "Chess.com, LLC, Stockfish developers and network developer Linmiao Xu · GPLv3."
  ],
  [
    "Browserport",
    "Browser port"
  ],
  [
    "ACAS-bundle",
    "ACAS bundle"
  ],
  [
    ". De volledige bijbehorende bouwbroncode wordt nog geverifieerd.",
    ". The complete corresponding build source code is still being verified."
  ],
  [
    "Leela Chess Zero 0.32.1 en ONNX Runtime Web 1.31.1",
    "Leela Chess Zero 0.32.1 and ONNX Runtime Web 1.31.1"
  ],
  [
    "LCZero-auteurs en bijdragers (GPLv3 of later); ONNX Runtime (MIT).",
    "LCZero authors and contributors (GPLv3 or later); ONNX Runtime (MIT)."
  ],
  [
    "ACAS-browserport, bouwbestanden en notices",
    "ACAS browser port, build files and notices"
  ],
  [
    ". De aanwezige licenties en notices worden behouden.",
    ". The existing licences and notices are retained."
  ],
  [
    "Deze inventarisatie is nog niet afgerond en vormt geen verklaring van volledige licentienaleving. De oorspronkelijke voorwaarden blijven gelden. Voor vragen of correcties:",
    "This inventory is not yet complete and does not constitute a declaration of full licence compliance. The original terms remain applicable. For questions or corrections:"
  ],
  [
    "Met dank aan micshafes voor het verzamelen en koppelen van de speedrunpartijen en de bijbehorende videoverwijzingen.",
    "Thanks to micshafes for compiling and linking the speedrun games and their associated video references."
  ],
  [
    "Bronproject",
    "Source project"
  ],
  [
    "MIT-softwarelicentie (Copyright © 2025 micshafes)",
    "MIT software licence (Copyright © 2025 micshafes)"
  ],
  [
    ". Het studiecentrum gebruikt een eigen interface en een genormaliseerde selectie van feitelijke partijgegevens en videoverwijzingen.",
    ". The study centre uses its own interface and a normalised selection of factual game data and video references."
  ],
  [
    "De oorspronkelijke partijen zijn afkomstig van Chess.com. De video’s blijven bij het oorspronkelijke YouTube-kanaal van Daniel Naroditsky en worden uitsluitend via YouTube ingesloten; er worden geen videobestanden gekopieerd. De MIT-softwarelicentie verandert de rechten op de oorspronkelijke bronnen niet.",
    "The original games come from Chess.com. The videos remain on Daniel Naroditsky's original YouTube channel and are embedded exclusively through YouTube; no video files are copied. The MIT software licence does not alter the rights to the original sources."
  ],
  [
    "Schaken – Gratis spelen, leren en analyseren | Schaakkanaal.nl",
    "Chess – Play, learn and analyse for free | Schaakkanaal.nl"
  ],
  [
    "DE ONLINE SCHAAKWEREld VAN SCHAAKKANAAL",
    "THE ONLINE CHESS WORLD OF SCHAAKKANAAL"
  ],
  [
    "Meer dan alleen",
    "More than just"
  ],
  [
    "een potje schaak",
    "a game of chess"
  ],
  [
    "Ontdek de wereld van het schaken op Schaakkanaal.nl. Speel gratis tegen schaakbots met een eigen persoonlijkheid, analyseer je partijen met een uitgebreide partijreview, test je schaakkennis met Schaaktriviant en doe mee aan onze online schaaktoernooien.",
    "Discover the world of chess at Schaakkanaal.nl. Play chess bots with their own personalities for free, analyse your games with an extensive game review, test your chess knowledge with Schaaktriviant and join our online chess tournaments."
  ],
  [
    "Een Nederlandstalige schaakcommunity waar spelen, leren, muziek en plezier samenkomen.",
    "A Dutch-speaking chess community where play, learning, music and fun come together."
  ],
  [
    "Bekijk ons YouTube-kanaal",
    "Watch our YouTube channel"
  ],
  [
    "Word lid van Discord",
    "Join us on Discord"
  ],
  [
    "Tempo is goed. En gezelligheid ook.",
    "Tempo is good. So is good company."
  ],
  [
    "SAMEN SPELEN. SAMEN GROEIEN.",
    "PLAY TOGETHER. GROW TOGETHER."
  ],
  [
    "Meer dan 30 nummers, ontstaan binnen onze eigen community. Van schaaklied tot regelrechte oorwurm.",
    "Over 30 tracks created within our community. From chess songs to absolute earworms."
  ],
  [
    "Ontdek de muziek",
    "Explore the music"
  ],
  [
    "KIES JE TEGENSTANDER",
    "CHOOSE YOUR OPPONENT"
  ],
  [
    "Daag Dimitri, Flippo en andere schaakpersoonlijkheden uit. Iedere bot heeft een eigen karakter.",
    "Challenge Dimitri, Flippo and other chess personalities. Each bot has its own character."
  ],
  [
    "VEROVER DE TROON",
    "CONQUER THE THRONE"
  ],
  [
    "Test je schaakkennis, verzamel zes schaakstukken en verover de troon in de Koningsproef.",
    "Test your chess knowledge, collect six chess pieces and conquer the throne in the King's Challenge."
  ],
  [
    "Speel Schaaktriviant",
    "Play Schaaktriviant"
  ],
  [
    "Gouden schaakbord met groen analysesymbool",
    "Gold chessboard with green analysis symbol"
  ],
  [
    "LEER VAN JE PARTIJEN",
    "LEARN FROM YOUR GAMES"
  ],
  [
    "Analyseer gratis je schaakpartijen, ontdek je nauwkeurigheid en verbeter je spel met een uitgebreide partijreview.",
    "Analyse your chess games for free, discover your accuracy and improve your play with a detailed game review."
  ],
  [
    "SAMEN STRIJDEN",
    "COMPETE TOGETHER"
  ],
  [
    "Bekijk toernooiuitslagen, maand- en jaarklassementen en speel alle schaakpartijen na.",
    "View tournament results, monthly and annual standings and replay all the chess games."
  ],
  [
    "Bekijk de toernooien",
    "View tournaments"
  ],
  [
    "TEMPO",
    "TEMPO"
  ],
  [
    "IS GOED.",
    "IS GOOD."
  ],
  [
    "HET SCHAAKKANAAL-WOORDENBOEK",
    "THE SCHAAKKANAAL DICTIONARY"
  ],
  [
    "De Taal van Schaakkanaal",
    "The Language of Schaakkanaal"
  ],
  [
    "Knoller der'uit, rokatie, tricky bon tricky… Leer de uitspraken die onze community uniek maken.",
    "Knoller der'uit, rokatie, tricky bon tricky… Discover the expressions that make our community unique."
  ],
  [
    "Bekijk de taal",
    "Explore our language"
  ],
  [
    "ER KOMT NOG MEER",
    "MORE IS COMING"
  ],
  [
    "We zijn nog lang niet uitgespeeld.",
    "We're nowhere near done playing."
  ],
  [
    "Dit is pas het begin. Er wordt achter de schermen verder gebouwd.",
    "This is only the beginning. We're continuing to build behind the scenes."
  ],
  [
    "IN ONTWIKKELING",
    "IN DEVELOPMENT"
  ],
  [
    "Gratis cursussen",
    "Free courses"
  ],
  [
    "Openingen, strategie en eindspelen. Kennis delen, zonder drempel.",
    "Openings, strategy and endgames. Sharing knowledge without barriers."
  ],
  [
    "BINNENKORT MEER",
    "MORE COMING SOON"
  ],
  [
    "Video's & analyses",
    "Videos & analyses"
  ],
  [
    "Leerzame fragmenten, bijzondere partijen en nieuwe content.",
    "Instructive clips, remarkable games and new content."
  ],
  [
    "OP DE IDEEËNLIJST",
    "ON THE IDEAS LIST"
  ],
  [
    "Meer schaakbeleving",
    "More chess experiences"
  ],
  [
    "Nieuwe manieren om samen te spelen, leren en uitdagingen aan te gaan.",
    "New ways to play, learn and take on challenges together."
  ],
  [
    "SAMEN BOUWEN AAN SCHAAKKANAAL",
    "BUILDING SCHAAKKANAAL TOGETHER"
  ],
  [
    "Dit is nog maar het begin.",
    "This is only the beginning."
  ],
  [
    "Schaakkanaal is volop in ontwikkeling. We bouwen stap voor stap aan een plek waar schaken, muziek, leren en gezelligheid samenkomen. Nieuwe ideeën ontstaan niet alleen achter de schermen, maar juist ook vanuit de community.",
    "Schaakkanaal is continually evolving. Step by step, we're building a place where chess, music, learning and good company come together. New ideas come not only from behind the scenes, but from the community itself."
  ],
  [
    "Heb jij een goed idee? Jouw wens kan de volgende zet zijn.",
    "Have a great idea? Your suggestion could be our next move."
  ],
  [
    "Denk met ons mee",
    "Share your ideas"
  ],
  [
    "Meer over Schaakkanaal",
    "More about Schaakkanaal"
  ],
  [
    "ACHTER SCHAAKKANAAL",
    "BEHIND SCHAAKKANAAL"
  ],
  [
    "Ook dit hoort erbij",
    "There's more to the story"
  ],
  [
    "Een kijkje achter de schermen en in de community.",
    "A look behind the scenes and into our community."
  ],
  [
    "Over Dimitri",
    "About Dimitri"
  ],
  [
    "Van een hernieuwde liefde voor schaken tot een YouTube-kanaal en een eigen community.",
    "From a renewed love of chess to a YouTube channel and a community of his own."
  ],
  [
    "Open het interview (PDF)",
    "Open the Dutch interview (PDF)"
  ],
  [
    "Voorpagina van De mens achter de Bebaarde Sigaar",
    "Cover of The person behind the Bebaarde Sigaar"
  ],
  [
    "PERSOONLIJK INTERVIEW · DECEMBER 2026",
    "PERSONAL INTERVIEW · DECEMBER 2026"
  ],
  [
    "De mens achter de Bebaarde Sigaar",
    "The person behind the Bebaarde Sigaar"
  ],
  [
    "Over schaken, ambitie, tegenslagen en het geluk van een simpel leven.",
    "On chess, ambition, setbacks and the happiness of a simple life."
  ],
  [
    "Redactie: Katina Gruijs · 6 pagina’s",
    "Editor: Katina Gruijs · 6 pages"
  ],
  [
    "Lees het interview ↗",
    "Read the Dutch interview ↗"
  ],
  [
    "Oerleden, moderators, communityhelden, Meme Legends en toernooikampioenen. Binnenkort zetten we hier onze legendes in het zonnetje.",
    "Founding members, moderators, community heroes, Meme Legends and tournament champions. Soon we will shine a light on our legends here."
  ],
  [
    "WORDT NOG INGEVULD",
    "COMING SOON"
  ],
  [
    "Schaakkanaal in de media",
    "Schaakkanaal in the media"
  ],
  [
    "Ook buiten de schaakcommunity werd Schaakkanaal opgemerkt. Lees het artikel over Dimitri en de schaakbattles.",
    "Schaakkanaal has also been noticed beyond the chess community. Read the article about Dimitri and the chess battles."
  ],
  [
    "Lees het artikel ↗",
    "Read the article ↗"
  ],
  [
    "We lachen om onze fouten, vieren onze successen",
    "We laugh at our mistakes, celebrate our successes"
  ],
  [
    "en worden samen beter.",
    "and get better together."
  ],
  [
    "— DE SCHAAKKANAAL-GEDACHTE",
    "— THE SCHAAKKANAAL SPIRIT"
  ],
  [
    "Schaaktermen en communitycultuur | Schaakkanaal.nl",
    "Chess expressions and community culture | Schaakkanaal.nl"
  ],
  [
    "HET OFFICIËLE, TOTAAL NIET OFFICIËLE WOORDENBOEK",
    "THE OFFICIAL, TOTALLY UNOFFICIAL DICTIONARY"
  ],
  [
    "De Taal van",
    "The language of"
  ],
  [
    "Nieuwe kijkers zijn soms compleet de weg kwijt. Geen zorgen: hieronder leggen we uit wat we bedoelen. Meestal dan.",
    "New viewers are sometimes completely lost. Don't worry: below we explain what we mean. Usually, anyway."
  ],
  [
    "Ontdek de bijzondere schaaktermen, grappige uitspraken en ongeschreven taal van onze schaakcommunity.",
    "Discover the unusual chess terms, funny expressions and unwritten language of our chess community."
  ],
  [
    "VAN TEMPO TOT TRICKY BON TRICKY",
    "FROM TEMPO TO TRICKY BON TRICKY"
  ],
  [
    "Een eigen taal, samen ontstaan.",
    "A language of our own, created together."
  ],
  [
    "Door de jaren heen heeft de community haar eigen uitspraken en begrippen ontwikkeld. Sommige zijn schaakadvies, andere zijn inmiddels een manier van leven geworden.",
    "Over the years, the community has developed its own expressions and terms. Some are chess advice, others have become a way of life."
  ],
  [
    "Misschien wel de bekendste uitspraak binnen de community. Oorspronkelijk bedoeld als schaakadvies, maar inmiddels toepasbaar op vrijwel alles in het leven. Wanneer je twijfelt, is tempo altijd goed.",
    "Perhaps our community's best-known saying. Originally intended as chess advice, it now applies to almost everything in life. When in doubt, tempo is always good."
  ],
  [
    "DE KLASSIEKER",
    "THE CLASSIC"
  ],
  [
    "Wordt uitgesproken wanneer één keer schaak simpelweg niet genoeg voelt.",
    "Said when checking the king just once doesn't feel quite enough."
  ],
  [
    "Het ontwikkelen van een paard. Bij voorkeur zo snel mogelijk.",
    "Developing a knight. Preferably as quickly as possible."
  ],
  [
    "De correcte benaming voor rokeren. Iedere andere benaming is technisch gezien fout.",
    "The correct name for castling. Technically, every other term is wrong."
  ],
  [
    "Een pion slaan waardoor de tegenstander achterblijft met een isolani. Een geïsolaniseerde stelling. Klinkt bijna alsof het altijd al zo genoemd zou moeten worden.",
    "Capturing a pawn and leaving your opponent with an isolated pawn. An isolated position. Almost sounds like it should have been called that all along."
  ],
  [
    "Wanneer de stelling ineens veel gevaarlijker blijkt te zijn dan gedacht.",
    "When a position suddenly turns out to be far more dangerous than expected."
  ],
  [
    "Wordt gebruikt wanneer een matdreiging op het bord verschijnt. Hoe gevaarlijker de dreiging, hoe meer Mattie Bonjaski.",
    "Used when a mating threat appears on the board. The more dangerous the threat, the more Mattie Bonjaski."
  ],
  [
    "Een uitspraak die meestal wordt gevolgd door problemen. Veel problemen.",
    "A saying usually followed by problems. Lots of problems."
  ],
  [
    "Een wijze les over relativering. Soms is een pion gewoon een pion.",
    "A wise lesson in perspective. Sometimes a pawn is just a pawn."
  ],
  [
    "Materiaalruil, maar dan op zijn Schaakkanaals.",
    "Trading material, Schaakkanaal style."
  ],
  [
    "Wordt gebruikt wanneer een situatie niet ideaal is. Of juist totaal verloren.",
    "Used when a situation isn't ideal. Or when it's completely lost."
  ],
  [
    "Niet helemaal duidelijk, beetje dubieus maar waarschijnlijk komen we er wel mee weg.",
    "Not entirely clear, somewhat dubious, but we'll probably get away with it."
  ],
  [
    "Klinkt toch veel beter dan “penetreren op de achterste rij”.",
    "Sounds much better than “penetrating the back rank,” doesn't it?"
  ],
  [
    "Het aanvallen van allerlei onvoldoende gedekte toestanden op het schaakbord, in de hoop dat daar iets moois uit voortvloeit. Wat shenanigans precies zijn? Geen idee, maar het klinkt lekker.",
    "Attacking all sorts of insufficiently defended things on the board, hoping something good comes of it. What exactly are shenanigans? No idea, but it sounds good."
  ],
  [
    "Een verzamelterm voor ingewikkelde varianten, chaotische toestanden en allerlei tactische verwikkelingen waar we eigenlijk helemaal geen zin in hebben. Vaak gevolgd door een eenvoudige, gezonde zet.",
    "An umbrella term for complicated variations, chaotic positions and tactical entanglements we really don't feel like dealing with. Often followed by a simple, sound move."
  ],
  [
    "MIS JE ER EEN?",
    "MISSING ONE?"
  ],
  [
    "De taal is nog lang niet compleet.",
    "Our language is far from complete."
  ],
  [
    "We vullen dit woordenboek samen aan. Heb jij een uitspraak die hier absoluut tussen moet staan? Laat het weten in Discord.",
    "We're building this dictionary together. Know an expression that absolutely belongs here? Let us know on Discord."
  ],
  [
    "Stel een nieuw begrip voor",
    "Suggest a new expression"
  ],
  [
    "De taal van onze community.",
    "The language of our community."
  ],
  [
    "De dynamische tacticus",
    "The dynamic tactician"
  ],
  [
    "Geef mijn stukken de ruimte en de tactiek volgt vanzelf.",
    "Give my pieces room and the tactics will follow."
  ],
  [
    "“Geef mijn stukken de ruimte en de tactiek volgt vanzelf.”",
    "“Give my pieces room and the tactics will follow.”"
  ],
  [
    "\"Geef mijn stukken de ruimte en de tactiek volgt vanzelf.\"",
    "\"Give my pieces room and the tactics will follow.\""
  ],
  [
    "Tiemo opent bij voorkeur met 1.e4 en houdt van dynamische stellingen. Zijn speelstijl kenmerkt zich door tactische scherpte, actief stukkenspel en een solide eindspel.",
    "Tiemo prefers to open with 1.e4 and enjoys dynamic positions. His style combines tactical sharpness, active piece play and a solid endgame."
  ],
  [
    "De tactische strateeg",
    "The tactical strategist"
  ],
  [
    "Waarom beginnen met een pion als je ook een paard hebt?",
    "Why start with a pawn when you have a knight?"
  ],
  [
    "“Waarom beginnen met een pion als je ook een paard hebt?”",
    "“Why start with a pawn when you have a knight?”"
  ],
  [
    "\"Waarom beginnen met een pion als je ook een paard hebt?\"",
    "\"Why start with a pawn when you have a knight?\""
  ],
  [
    "Rens, ook wel bekend als Snertensoep, speelt ontzettend graag 1.Pf3. Hij is altijd op zoek naar leuke tactiekjes en combineert dat met positioneel spel. In het eindspel valt er voor Rens nog wat winst te behalen.",
    "Rens, also known as Snertensoep, loves playing 1.Nf3. He is always looking for clever tactics and combines them with positional play. There is still room for improvement in his endgame."
  ],
  [
    "De enthousiaste beginner",
    "The enthusiastic beginner"
  ],
  [
    "Gewoon lekker schaken!",
    "Just enjoy playing chess!"
  ],
  [
    "“Gewoon lekker schaken!”",
    "“Just enjoy playing chess!”"
  ],
  [
    "\"Gewoon lekker schaken!\"",
    "\"Just enjoy playing chess!\""
  ],
  [
    "Bob is nog niet zo lang aan het schaken, maar speelt met ontzettend veel plezier. Hij ontdekt iedere partij weer iets nieuws. Soms zelfs dat zijn dame al drie zetten aangevallen staat.",
    "Bob has not been playing chess for very long, but he enjoys it immensely. He discovers something new in every game, sometimes even that his queen has been under attack for three moves."
  ],
  [
    "De rustige denker",
    "The calm thinker"
  ],
  [
    "Eerst denken, dan zetten.",
    "Think first, move second."
  ],
  [
    "“Eerst denken, dan zetten.”",
    "“Think first, move second.”"
  ],
  [
    "\"Eerst denken, dan zetten.\"",
    "\"Think first, move second.\""
  ],
  [
    "Sophie houdt van overzichtelijke stellingen en neemt liever geen onnodige risico's. Ze verliest liever een pion dan haar geduld.",
    "Sophie likes clear positions and prefers not to take unnecessary risks. She would rather lose a pawn than her patience."
  ],
  [
    "De nieuwsgierige ontdekker",
    "The curious explorer"
  ],
  [
    "Wat zou er gebeuren als ik dit speel?",
    "What would happen if I played this?"
  ],
  [
    "“Wat zou er gebeuren als ik dit speel?”",
    "“What would happen if I played this?”"
  ],
  [
    "\"Wat zou er gebeuren als ik dit speel?\"",
    "\"What would happen if I played this?\""
  ],
  [
    "Voor Luna is iedere schaakpartij een experiment. Ze probeert graag nieuwe ideeën uit. Of die ideeën ook goed zijn, ontdekt ze meestal tijdens de partij.",
    "For Luna, each chess game is an experiment. She loves trying out new ideas. She usually finds out during the game whether those ideas are any good."
  ],
  [
    "De praktische clubschaker",
    "The practical club player"
  ],
  [
    "Waarom moeilijk doen als het makkelijk kan?",
    "Why make things difficult when they can be easy?"
  ],
  [
    "“Waarom moeilijk doen als het makkelijk kan?”",
    "“Why make things difficult when they can be easy?”"
  ],
  [
    "\"Waarom moeilijk doen als het makkelijk kan?\"",
    "\"Why make things difficult when they can be easy?\""
  ],
  [
    "Arthur is een typische clubschaker. Een kop koffie, een schaakbord en een gezellige tegenstander. Hij houdt van logisch schaak en heeft weinig behoefte aan ingewikkelde theorie.",
    "Arthur is a typical club player. A cup of coffee, a chessboard and friendly opposition. He likes logical chess and has little need for complex theory."
  ],
  [
    "De beheerste concurrent",
    "The composed competitor"
  ],
  [
    "Geduld is ook een wapen.",
    "Patience is a weapon too."
  ],
  [
    "“Geduld is ook een wapen.”",
    "“Patience is a weapon too.”"
  ],
  [
    "\"Geduld is ook een wapen.\"",
    "\"Patience is a weapon too.\""
  ],
  [
    "Helena speelt beheerst en laat zich niet snel uit haar concentratie brengen. Ze heeft geen uitgesproken specialiteit, maar is op vrijwel alle onderdelen van het schaken gevaarlijk.",
    "Helena plays with composure and is not easily distracted. She has no particular speciality, but is dangerous in almost every aspect of chess."
  ],
  [
    "De complete schaker",
    "The complete chess player"
  ],
  [
    "Elke stelling biedt mogelijkheden.",
    "Every position offers opportunities."
  ],
  [
    "“Elke stelling biedt mogelijkheden.”",
    "“Every position offers opportunities.”"
  ],
  [
    "\"Elke stelling biedt mogelijkheden.\"",
    "\"Every position offers opportunities.\""
  ],
  [
    "Magnusson heeft jarenlang gewerkt aan alle aspecten van zijn spel. Hij hoeft niet spectaculair te winnen. Een klein voordeeltje op zet twaalf is voor hem soms al voldoende.",
    "Magnusson has spent years working on every aspect of his game. He does not need to win spectacularly. A small advantage on move twelve is sometimes all he needs."
  ],
  [
    "De kampioen van de afruil",
    "The champion of exchanges"
  ],
  [
    "Met minder stukken kun je ook minder stukken verliezen.",
    "Fewer pieces means fewer pieces to lose."
  ],
  [
    "“Met minder stukken kun je ook minder stukken verliezen.”",
    "“Fewer pieces means fewer pieces to lose.”"
  ],
  [
    "\"Met minder stukken kun je ook minder stukken verliezen.\"",
    "\"Fewer pieces means fewer pieces to lose.\""
  ],
  [
    "Henk komt al tientallen jaren op de schaakclub. Van ingewikkelde stellingen moet hij niets hebben. Het liefst ruilt hij alles af, zodat hij rustig zijn kopje koffie kan opdrinken tijdens het eindspel.",
    "Henk has been going to his chess club for decades. Complicated positions are not his thing. He would rather trade everything off so he can finish his coffee in peace during the endgame."
  ],
  [
    "De pionnenmaarschalk",
    "The pawn marshal"
  ],
  [
    "Een pion die stilstaat, is een pion die niets doet.",
    "A pawn standing still is a pawn doing nothing."
  ],
  [
    "“Een pion die stilstaat, is een pion die niets doet.”",
    "“A pawn standing still is a pawn doing nothing.”"
  ],
  [
    "\"Een pion die stilstaat, is een pion die niets doet.\"",
    "\"A pawn standing still is a pawn doing nothing.\""
  ],
  [
    "Boris houdt van ruimte, oprukkende pionnen en een tegenstander die steeds minder bewegingsvrijheid heeft. Achteruitgaan staat niet in zijn woordenboek.",
    "Boris loves space, advancing pawns and limiting his opponent's freedom. Retreat is not in his vocabulary."
  ],
  [
    "De onneembare vesting",
    "The impregnable fortress"
  ],
  [
    "Aanvallen? Waarom? Jij moet toch winnen?",
    "Attack? Why? You're the one who needs to win, aren't you?"
  ],
  [
    "“Aanvallen? Waarom? Jij moet toch winnen?”",
    "“Attack? Why? You're the one who needs to win, aren't you?”"
  ],
  [
    "\"Aanvallen? Waarom? Jij moet toch winnen?\"",
    "\"Attack? Why? You're the one who needs to win, aren't you?\""
  ],
  [
    "Igor heeft alle tijd van de wereld. Hij bouwt zijn verdediging zorgvuldig op en wacht geduldig totdat zijn tegenstander zichzelf in de problemen brengt.",
    "Igor has all the time in the world. He carefully builds his defence and patiently waits for his opponent to get into trouble."
  ],
  [
    "De tactische roofvogel",
    "The tactical predator"
  ],
  [
    "Weet je zeker dat die pion gedekt staat?",
    "Are you sure that pawn is defended?"
  ],
  [
    "“Weet je zeker dat die pion gedekt staat?”",
    "“Are you sure that pawn is defended?”"
  ],
  [
    "\"Weet je zeker dat die pion gedekt staat?\"",
    "\"Are you sure that pawn is defended?\""
  ],
  [
    "Viktorija ziet combinaties waar anderen alleen maar stukken zien. Ze voelt zich uitstekend thuis in ingewikkelde stellingen. Een rustige partij vindt ze eigenlijk maar zonde van haar tijd.",
    "Viktorija sees combinations where others see only pieces. She feels right at home in complicated positions. She considers a quiet game a waste of time."
  ],
  [
    "De arrogante openingsspecialist",
    "The arrogant opening specialist"
  ],
  [
    "Ik heb nooit eindspelen gestudeerd. Dat hoeft ook niet. Ik versla je al in de opening.",
    "I have never studied endgames. I don't need to. I'll beat you in the opening."
  ],
  [
    "“Ik heb nooit eindspelen gestudeerd. Dat hoeft ook niet. Ik versla je al in de opening.”",
    "“I have never studied endgames. I don't need to. I'll beat you in the opening.”"
  ],
  [
    "\"Ik heb nooit eindspelen gestudeerd. Dat hoeft ook niet. Ik versla je al in de opening.\"",
    "\"I have never studied endgames. I don't need to. I'll beat you in the opening.\""
  ],
  [
    "Professor heeft zijn hele leven besteed aan het bestuderen van openingstheorie. Hij kent talloze varianten en voelt zich superieur aan vrijwel iedere tegenstander. Maar wie zijn openingsvoorbereiding overleeft en het eindspel bereikt, ontdekt al snel dat de professor lang niet alles weet.",
    "Professor has spent his life studying opening theory. He knows countless variations and feels superior to practically every opponent. But anyone who survives his preparation and reaches the endgame soon discovers the professor does not know everything."
  ],
  [
    "De fanatieke aanvalsschaker",
    "The passionate attacking player"
  ],
  [
    "HE SACRIFICES THE ROOOOOOOK!",
    "HE SACRIFICES THE ROOOOOOOK!"
  ],
  [
    "“HE SACRIFICES THE ROOOOOOOK!”",
    "“HE SACRIFICES THE ROOOOOOOK!”"
  ],
  [
    "\"HE SACRIFICES THE ROOOOOOOK!\"",
    "\"HE SACRIFICES THE ROOOOOOOK!\""
  ],
  [
    "Kevin kijkt iets te veel naar GothamChess. Hij droomt van spectaculaire offers, koningsaanvallen en briljante zetten. Helaas is zijn enthousiasme vaak groter dan zijn rekenvermogen. Zodra de dames van het bord verdwijnen, begint hij zich af te vragen waarom hij eigenlijk nog speelt.",
    "Kevin watches a little too much GothamChess. He dreams of spectacular sacrifices, kingside attacks and brilliant moves. Unfortunately, his enthusiasm often exceeds his calculation skills. Once the queens leave the board, he starts wondering why he is still playing."
  ],
  [
    "De dame op avontuur",
    "The queen on an adventure"
  ],
  [
    "Waarom zou ik mijn sterkste stuk thuislaten?",
    "Why would I leave my strongest piece at home?"
  ],
  [
    "“Waarom zou ik mijn sterkste stuk thuislaten?”",
    "“Why would I leave my strongest piece at home?”"
  ],
  [
    "\"Waarom zou ik mijn sterkste stuk thuislaten?\"",
    "\"Why would I leave my strongest piece at home?\""
  ],
  [
    "Queenie vertrouwt blind op haar dame. Waar andere schakers rustig hun paarden en lopers ontwikkelen, stuurt zij haar dame het liefst direct op avontuur. Soms briljant, soms volkomen onverantwoord.",
    "Queenie trusts her queen completely. While others quietly develop their knights and bishops, she sends her queen straight out on an adventure. Sometimes brilliant, sometimes entirely reckless."
  ],
  [
    "De romantische gambietspeler",
    "The romantic gambit player"
  ],
  [
    "Een pion is een kleine prijs voor een beetje romantiek.",
    "A pawn is a small price to pay for a little romance."
  ],
  [
    "“Een pion is een kleine prijs voor een beetje romantiek.”",
    "“A pawn is a small price to pay for a little romance.”"
  ],
  [
    "\"Een pion is een kleine prijs voor een beetje romantiek.\"",
    "\"A pawn is a small price to pay for a little romance.\""
  ],
  [
    "Romeo offert graag materiaal voor initiatief en avontuur. Hij houdt van open lijnen, snelle aanvallen en verrassende gambieten. Overleef je zijn aanval, dan liggen er kansen in het eindspel.",
    "Romeo loves sacrificing material for initiative and adventure. He enjoys open lines, quick attacks and surprising gambits. Survive his attack and you may find chances in the endgame."
  ],
  [
    "De klassieke meester",
    "The classical master"
  ],
  [
    "Beheers het centrum, ontwikkel je stukken en de rest volgt vanzelf.",
    "Control the centre, develop your pieces and the rest will follow."
  ],
  [
    "“Beheers het centrum, ontwikkel je stukken en de rest volgt vanzelf.”",
    "“Control the centre, develop your pieces and the rest will follow.”"
  ],
  [
    "\"Beheers het centrum, ontwikkel je stukken en de rest volgt vanzelf.\"",
    "\"Control the centre, develop your pieces and the rest will follow.\""
  ],
  [
    "Frederik gelooft in klassieke openingsprincipes, gezonde stellingen en actief stukspel. Hij kent zijn theorie, maar vertrouwt daarna op zijn positionele inzicht.",
    "Frederik believes in classical opening principles, sound positions and active piece play. He knows his theory but then relies on his positional understanding."
  ],
  [
    "De eeuwige optimist",
    "The eternal optimist"
  ],
  [
    "Een pion offeren? Ik was hem gewoon vergeten.",
    "Sacrificing a pawn? I just forgot about it."
  ],
  [
    "“Een pion offeren? Ik was hem gewoon vergeten.”",
    "“Sacrificing a pawn? I just forgot about it.”"
  ],
  [
    "\"Een pion offeren? Ik was hem gewoon vergeten.\"",
    "\"Sacrificing a pawn? I just forgot about it.\""
  ],
  [
    "Fred speelt spontaan, ziet graag aanvalskansen en vergeet soms zijn eigen stukken te verdedigen.",
    "Fred plays spontaneously, loves attacking chances and sometimes forgets to defend his own pieces."
  ],
  [
    "De voorzichtige denker",
    "The cautious thinker"
  ],
  [
    "Een goede verdediging is ook een vorm van aanval.",
    "Good defence is also a form of attack."
  ],
  [
    "“Een goede verdediging is ook een vorm van aanval.”",
    "“Good defence is also a form of attack.”"
  ],
  [
    "\"Een goede verdediging is ook een vorm van aanval.\"",
    "\"Good defence is also a form of attack.\""
  ],
  [
    "Isabelle ontwikkelt rustig haar stukken, houdt van veilige stellingen en neemt liever te weinig dan te veel risico. Soms laat ze daardoor mooie aanvalskansen liggen.",
    "Isabelle develops her pieces calmly, likes safe positions and prefers to take too few risks rather than too many. Sometimes she misses wonderful attacking opportunities as a result."
  ],
  [
    "De creatieve clubschaker",
    "The creative club player"
  ],
  [
    "Een beetje risico maakt het leven leuker.",
    "A little risk makes life more fun."
  ],
  [
    "“Een beetje risico maakt het leven leuker.”",
    "“A little risk makes life more fun.”"
  ],
  [
    "\"Een beetje risico maakt het leven leuker.\"",
    "\"A little risk makes life more fun.\""
  ],
  [
    "Celine houdt van actieve stukken en initiatief. Ze ziet overal mogelijkheden en is soms iets te optimistisch.",
    "Celine likes active pieces and initiative. She sees possibilities everywhere and is sometimes a little too optimistic."
  ],
  [
    "De veelzijdige allrounder",
    "The versatile all-rounder"
  ],
  [
    "Een goede stelling speelt zichzelf niet.",
    "A good position doesn't play itself."
  ],
  [
    "“Een goede stelling speelt zichzelf niet.”",
    "“A good position doesn't play itself.”"
  ],
  [
    "\"Een goede stelling speelt zichzelf niet.\"",
    "\"A good position doesn't play itself.\""
  ],
  [
    "Victor speelt veelzijdig en evenwichtig, met een lichte voorkeur voor actief stukkenspel.",
    "Victor plays a versatile and balanced game, with a slight preference for active piece play."
  ],
  [
    "Maia 3",
    "Maia 3"
  ],
  [
    "Kies zelf je speelsterkte.",
    "Choose your own playing strength."
  ],
  [
    "“Kies zelf je speelsterkte.”",
    "“Choose your own playing strength.”"
  ],
  [
    "\"Kies zelf je speelsterkte.\"",
    "\"Choose your own playing strength.\""
  ],
  [
    "Flippo is een gewone Maia 3-bot zonder aangepaste persoonlijkheid. Kies zelf de gewenste rating.",
    "Flippo is a standard Maia 3 bot without a customised personality. Choose your desired rating."
  ],
  [
    "De positionele strateeg",
    "The positional strategist"
  ],
  [
    "Je hebt nog twintig legale zetten, maar geen enkele goede.",
    "You have twenty legal moves left, but not a single good one."
  ],
  [
    "“Je hebt nog twintig legale zetten, maar geen enkele goede.”",
    "“You have twenty legal moves left, but not a single good one.”"
  ],
  [
    "\"Je hebt nog twintig legale zetten, maar geen enkele goede.\"",
    "\"You have twenty legal moves left, but not a single good one.\""
  ],
  [
    "Dimitri speelt geduldig, houdt van gezonde pionnenstructuren en beperkt stap voor stap de mogelijkheden van zijn tegenstander. Hij bouwt druk op en probeert kleine voordelen in het eindspel te verzilveren.",
    "Dimitri plays patiently, likes sound pawn structures and gradually limits his opponent's options. He builds pressure and tries to convert small advantages in the endgame."
  ],
  [
    "De chaoskunstenaar",
    "The artist of chaos"
  ],
  [
    "Ik haat symmetrie. Omarm de chaos.",
    "I hate symmetry. Embrace the chaos."
  ],
  [
    "“Ik haat symmetrie. Omarm de chaos.”",
    "“I hate symmetry. Embrace the chaos.”"
  ],
  [
    "\"Ik haat symmetrie. Omarm de chaos.\"",
    "\"I hate symmetry. Embrace the chaos.\""
  ],
  [
    "Mario zoekt onbalans, initiatief en tactische kansen. Hij durft risico te nemen en maakt van rustige stellingen graag een gevecht.",
    "Mario seeks imbalance, initiative and tactical opportunities. He dares to take risks and loves turning quiet positions into a fight."
  ],
  [
    "De eindspelkunstenaar",
    "The endgame artist"
  ],
  [
    "Je hebt de opening gewonnen. Gefeliciteerd. Nu begint de partij.",
    "You've won the opening. Congratulations. Now the game begins."
  ],
  [
    "“Je hebt de opening gewonnen. Gefeliciteerd. Nu begint de partij.”",
    "“You've won the opening. Congratulations. Now the game begins.”"
  ],
  [
    "\"Je hebt de opening gewonnen. Gefeliciteerd. Nu begint de partij.\"",
    "\"You've won the opening. Congratulations. Now the game begins.\""
  ],
  [
    "Cassablanca verdedigt geduldig en ruilt graag stukken af. In de opening is hij kwetsbaar, maar naarmate het bord leger wordt, komt zijn ware talent naar boven. Zelfs met twee pionnen meer ben je nog lang niet veilig.",
    "Cassablanca defends patiently and likes exchanging pieces. He is vulnerable in the opening, but as the board empties, his true talent emerges. Even two extra pawns won't make you safe."
  ],
  [
    "SCHAAKKANAAL PRESENTEERT · v0.2.4",
    "SCHAAKKANAAL PRESENTS · v0.2.4"
  ],
  [
    "Gooi om te beginnen.",
    "Roll to begin."
  ],
  [
    "Beantwoord de kaart.",
    "Answer the question."
  ],
  [
    "Geen route mogelijk. Gooi opnieuw.",
    "No available route. Roll again."
  ],
  [
    "Je verliest een leven…",
    "You lose a life…"
  ],
  [
    "Je leger is compleet! Bereik de gouden kroon.",
    "Your army is complete! Reach the golden crown."
  ],
  [
    "Vragenstatus tijdelijk niet beschikbaar. Gooi opnieuw.",
    "Question status temporarily unavailable. Roll again."
  ],
  [
    "Geen actieve vragen op dit vakje. Gooi opnieuw.",
    "No active questions on this space. Roll again."
  ],
  [
    "Een bijzondere vraag…",
    "A special question…"
  ],
  [
    "Een kaart wordt getrokken…",
    "A card is being drawn…"
  ],
  [
    "Speel voor een extra leven!",
    "Play for an extra life!"
  ],
  [
    "DE TROON IS VAN JOU!",
    "THE THRONE IS YOURS!"
  ],
  [
    "DEFINITIEVE EINDSCORE",
    "FINAL SCORE"
  ],
  [
    "♚ De Perfecte Koning",
    "♚ The Perfect King"
  ],
  [
    "Geen enkel leven verloren.",
    "No lives lost."
  ],
  [
    "Testresultaat · niet opgeslagen",
    "Test result · not saved"
  ],
  [
    "Terug naar de speeltafel",
    "Back to the game board"
  ],
  [
    "EINDE VAN HET AVONTUUR",
    "END OF THE ADVENTURE"
  ],
  [
    "DE KONING IS GEVALLEN",
    "THE KING HAS FALLEN"
  ],
  [
    "De troon blijft onbezet. Geen klassering.",
    "The throne remains empty. No leaderboard ranking."
  ],
  [
    "Waag een nieuwe poging",
    "Try again"
  ],
  [
    "De troon zal moeten wachten.",
    "The throne will have to wait."
  ],
  [
    "Een verloren veldslag is nog geen verloren oorlog.",
    "A lost battle is not a lost war."
  ],
  [
    "Vandaag geen kroon, morgen een nieuwe kans.",
    "No crown today, another chance tomorrow."
  ],
  [
    "Murky… heel murky.",
    "Murky… very murky."
  ],
  [
    "Tempo was even niet zo goed.",
    "Tempo was not so good this time."
  ],
  [
    "Eindscore opslaan…",
    "Saving final score…"
  ],
  [
    "Game over. Geen plek in het klassement.",
    "Game over. No leaderboard ranking."
  ],
  [
    "Je score kon niet worden bevestigd door de server.",
    "Your score could not be confirmed by the server."
  ],
  [
    "Nog geen winnaars.",
    "No winners yet."
  ],
  [
    "Klassement tijdelijk niet beschikbaar.",
    "Leaderboard temporarily unavailable."
  ],
  [
    "BONUSVRAAG",
    "BONUS QUESTION"
  ],
  [
    "Drie goede antwoorden! Win een extra leven.",
    "Three correct answers! Win an extra life."
  ],
  [
    "TRIVIANTVRAAG",
    "PIECE QUESTION"
  ],
  [
    "KONINGSPROEF",
    "KING’S CHALLENGE"
  ],
  [
    "Verover de troon!",
    "Claim the throne!"
  ],
  [
    "Zes stukken. Eén laatste vraag.",
    "Six pieces. One final question."
  ],
  [
    "Ben jij de troon waardig?",
    "Are you worthy of the throne?"
  ],
  [
    "Spelgeluid uitschakelen",
    "Mute game sound"
  ],
  [
    "Spelgeluid inschakelen",
    "Unmute game sound"
  ],
  [
    "Speelbord",
    "Game board"
  ],
  [
    "Pion",
    "Pawn"
  ],
  [
    "Paard",
    "Knight"
  ],
  [
    "Loper",
    "Bishop"
  ],
  [
    "Toren",
    "Rook"
  ],
  [
    "Dame",
    "Queen"
  ],
  [
    "Koning",
    "King"
  ],
  [
    "♞ Tactiek",
    "♞ Tactics"
  ],
  [
    "♟ Schaaktheorie",
    "♟ Chess theory"
  ],
  [
    "♜ Literatuur & Cultuur",
    "♜ Literature & culture"
  ],
  [
    "♛ Beroemde schakers",
    "♛ Famous chess players"
  ],
  [
    "♚ Schaakgeschiedenis",
    "♚ Chess history"
  ],
  [
    "♝ Algemene kennis",
    "♝ General knowledge"
  ],
  [
    "FINAL TEST · direct naar de Koningsproef · geen topscores",
    "FINAL TEST · direct to the King’s Challenge · no leaderboard entries"
  ],
  [
    "NEDERLAAGTEST · één leven · normale dobbelsteen · geen topscores",
    "DEFEAT TEST · one life · normal die · no leaderboard entries"
  ],
  [
    "BORDTEST · direct een bordvraag · geen topscores",
    "BOARD TEST · direct to a board question · no leaderboard entries"
  ],
  [
    "OPENINGSTEST · direct een openingsvraag · geen topscores",
    "OPENING TEST · direct to an opening question · no leaderboard entries"
  ],
  ["↗ Delen", "↗ Share"],
  ["↗ Deel je partij", "↗ Share your game"],
  ["Stockfish 18 Full NNUE wordt geladen en geïnitialiseerd…", "Loading and initialising Stockfish 18 Full NNUE…"],
  ["De beginstelling wordt geanalyseerd…", "Analysing the starting position…"],
  ["Partijreview afgerond.", "Game review complete."],
  ["Partijreview voltooid. Alle Full NNUE-berekeningen zijn lokaal op jouw computer uitgevoerd.", "Game review complete. All Full NNUE calculations were performed locally on your computer."]
]);
  const preferenceKey = "schaakkanaal-language";
  function saved() {
    try { return localStorage.getItem(preferenceKey) || localStorage.getItem("memorial-language"); }
    catch { return null; }
  }
  const explicit = new URLSearchParams(location.search).get("lang");
  const valid = value => value === "nl" || value === "en";
  let lang = valid(explicit) ? explicit : valid(saved()) ? saved() :
    (/^nl/i.test(navigator.languages?.[0] || navigator.language || "") ? "nl" : "en");
  const persist = () => { try { localStorage.setItem(preferenceKey,lang); } catch {} };
  if (valid(explicit)) persist();
  const originalText = new WeakMap(), originalAttrs = new WeakMap();
  const attrs = ["title","aria-label","placeholder","alt"];
  const skipSelector = "script,style,svg:not(#botCharacter svg),pre,code,textarea,[contenteditable=true],[data-no-translate],[data-site-language],#question,#pgn-display,#gameBotName,#selectedBotName,#victoryName,#player,#moveList,#moves,#openingLabel,#openingEco,.sgp-queue,.sgp-title[data-track]";
  const hasOwnTranslation = () => /^\/naroditsky-memorial(?:\/|$)/.test(location.pathname) || /^\/studiecentrum\/speedrun-academie(?:\/|$)/.test(location.pathname);
  const skip = el => hasOwnTranslation() || !el || !!el.closest(skipSelector);
  function normalize(value) { return value.trim().replace(/\s+/g," "); }
  function english(value) {
    if (translations.has(value)) return translations.get(value);
    if (value.startsWith("Indicatief speelkarakter: ")) return value.replace("Indicatief speelkarakter: ","Indicative playing style: ").replace(/Agressiviteit|Tactiek|Positioneel|Eindspel|Afruilen|Verdediging/g,word=>translations.get(word)||word);
    return value
      .replace(/^(\d+) \/ 6 stukken verzameld · /, "$1 / 6 pieces collected · ")
      .replace(/^(\d+) zetten$/, "$1 moves")
      .replace(/^(\d+) zet$/, "$1 move")
      .replace(/^Na (\d+) zetten$/, "After $1 moves")
      .replace(/^Na (\d+) zet$/, "After $1 move")
      .replace(/^(.+) is aan zet$/, "$1 to move")
      .replace(/^Jij bent aan zet \((wit|zwart)\)$/, (_,c)=>"Your turn ("+(c==="wit"?"white":"black")+")")
      .replace(/^(.+) denkt na…$/, "$1 is thinking…")
      .replace(/^Partijen · ronde (\d+)$/, "Games · round $1")
      .replace(/^(.+) · alle partijen$/, "$1 · all games")
      .replace(/^Maia laden… (\d+)%$/, "Loading Maia… $1%")
      .replace(/^versie (?=\d)/i, "version ")
      .replace(/^· versie (?=\d)/i, "· version ")
      .replace(/^PGN voor partijreview geladen: (\d+) zetten\.$/, "PGN loaded for game review: $1 moves.")
      .replace(/^Full NNUE analyseert zet (\d+) van (\d+) · diepte (\d+)$/, "Full NNUE analysing move $1 of $2 · depth $3")
      .replace(/^Full NNUE analyseert zet (\d+) van (\d+)$/, "Full NNUE analysing move $1 of $2")
      .replace(/^Review voltooid · (\d+) zetten geanalyseerd met Stockfish 18 Full NNUE op diepte (\d+)\.$/, "Review complete · $1 moves analysed with Stockfish 18 Full NNUE at depth $2.")
      .replace(/^Partijreview mislukt: /, "Game review failed: ")
      .replace(/^Review voltooid · /, "Review complete · ")
      .replace(/^Review niet voltooid: /, "Review incomplete: ")
      .replace(/^Stellingsevaluatie: /, "Position evaluation: ");
  }
  function translate(raw) {
    if (lang !== "en" || !raw.trim()) return raw;
    const value = normalize(raw), result = english(value);
    if (value === result) return raw;
    return raw.match(/^\s*/)[0] + result + raw.match(/\s*$/)[0];
  }
  function translated(raw, previous) {
    const source = previous && previous.output === raw ? previous.source : raw;
    return {source, output:translate(source)};
  }
  function textNode(node) {
    const parent = node.parentElement;
    if (skip(parent)) return;
    const raw = node.nodeValue;
    if (!raw || !raw.trim()) return;
    const entry = translated(raw,originalText.get(node));
    // Preserve the submitted value of options with an implicit value.
    if (parent.tagName === "OPTION" && raw !== entry.output && !parent.hasAttribute("value"))
      parent.setAttribute("value",parent.value);
    originalText.set(node,entry);
    if (entry.output !== raw) node.nodeValue = entry.output;
  }
  function attribute(el, key) {
    if (skip(el)) return;
    const raw = el.getAttribute(key);
    if (!raw) return;
    let entries = originalAttrs.get(el);
    if (!entries) originalAttrs.set(el,entries={});
    const entry = translated(raw,entries[key]);
    entries[key] = entry;
    if (raw !== entry.output) el.setAttribute(key,entry.output);
  }
  function visit(node) {
    if (node.nodeType === 3) { textNode(node); return; }
    if (node.nodeType !== 1 || skip(node)) return;
    for (const key of attrs) attribute(node,key);
    for (const child of node.childNodes) visit(child);
  }
  function mount() {
    if (!document.body) return;
    let toggle = document.getElementById("siteLanguageSwitch");
    if (!toggle) {
      toggle = document.createElement("div");
      toggle.id = "siteLanguageSwitch";
      toggle.dataset.siteLanguage = "";
      toggle.setAttribute("role","group");
      toggle.setAttribute("aria-label","Taal / Language");
      for (const code of ["nl","en"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.language = code;
        button.textContent = code.toUpperCase();
        button.title = code === "nl" ? "Nederlands" : "English";
        button.addEventListener("click",()=>setLanguage(code));
        toggle.append(button);
      }
      const slot = document.getElementById("siteMusicPlayerSlot");
      if (slot) slot.before(toggle);
      else {
        const header = document.querySelector("header");
        if (header) header.append(toggle);
        else {
          const row = document.createElement("div");
          row.className = "site-language-standalone";
          row.append(toggle);
          (document.querySelector("main") || document.body).prepend(row);
        }
      }
    }
    for (const button of toggle.querySelectorAll("button"))
      button.setAttribute("aria-pressed",String(button.dataset.language===lang));
    if (location.pathname.startsWith("/triviant/") && !window.TriviantLanguage) {
      let notice = document.getElementById("siteLanguageQuizNotice");
      if (!notice) {
        notice = document.createElement("p");
        notice.id = "siteLanguageQuizNotice";
        notice.dataset.noTranslate = "";
        notice.textContent = "The interface is available in English. Quiz questions and answers are currently in Dutch.";
        const start = document.getElementById("start");
        if (start) start.before(notice);
      }
      notice.hidden = lang !== "en";
    }
  }
  function refresh() {
    // The Memorial and Speedrun Academy have their own translators and language controls.
    if (!document.body || hasOwnTranslation()) return;
    document.documentElement.lang = lang;
    mount();
    const title = document.querySelector("title");
    if (title) visit(title);
    visit(document.body);
  }
  function setLanguage(next) {
    if (!valid(next)) return;
    lang=next;
    persist();
    // An explicit URL language is only used for the initial preference.
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang",lang);
      history.replaceState(history.state,"",url.href);
    }
    refresh();
    window.dispatchEvent(new CustomEvent("schaak:languagechange",{detail:lang}));
  }
  window.schaakLanguage = { get lang(){return lang;},set:setLanguage,refresh };
  function init() {
    refresh();
    const observer = new MutationObserver(records=>{
      for (const record of records) {
        if (record.type === "characterData") textNode(record.target);
        else if (record.type === "attributes") attribute(record.target,record.attributeName);
        else for (const node of record.addedNodes) visit(node);
      }
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
    window.addEventListener("schaak:pagechange",()=>{
      const next = new URLSearchParams(location.search).get("lang");
      if (hasOwnTranslation()) return;
      if (valid(next)) { lang=next; persist(); }
      else if (valid(saved())) lang=saved();
      refresh();
    });
    window.addEventListener("storage",e=>{
      if (e.key===preferenceKey && valid(e.newValue)) {lang=e.newValue;refresh();}
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();


