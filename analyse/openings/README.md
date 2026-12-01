# Schaakkanaal openingsherkenning

Deze database is een lokale kopie van de openingsgegevens uit [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings).

- Bronbestanden: a.tsv, b.tsv, c.tsv, d.tsv en e.tsv
- Formaat: tabgescheiden waarden met ECO-code, openingsnaam en PGN-zettenreeks
- Licentie van de gegevens: CC0 1.0 Universal (zie CC0-1.0.txt)
- De openingsdata wordt uitsluitend gebruikt voor herkenning op de Schaakkanaal-analysepagina.
- Het DimitriBot-openingsboek wordt niet gelezen, gewijzigd of vervangen.

De browser bouwt bij het laden een positie-index op met chess.js. Tijdens het spelen wordt de laatst herkende benoemde openingsstelling gezocht in de actuele zettenreeks. Er wordt geen externe Lichess-API aangeroepen.
