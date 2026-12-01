import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";

const STANDARD_START_FEN = new Chess().fen();

function positionKey(fen) {
  // Klokvelden zijn geen onderdeel van de openingsidentiteit.
  return fen.split(/\s+/).slice(0, 4).join(" ");
}

export async function createOpeningRecognizer(dataUrl = "./openings/lichess-openings.tsv") {
  const response = await fetch(dataUrl);
  if (!response.ok) throw new Error(`Openingsdatabase laden mislukt (HTTP ${response.status}).`);

  const text = await response.text();
  const lines = text.split(/\r?\n/);
  const positions = new Map();
  let imported = 0;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const columns = line.split("\t");
    if (columns.length < 3) continue;

    const [eco, name, pgn] = columns;
    if (!eco || !name || !pgn) continue;

    try {
      const game = new Chess();
      game.loadPgn(pgn);
      const history = game.history({ verbose: true });
      if (!history.length) continue;

      const replay = new Chess();
      for (const move of history) {
        replay.move({
          from: move.from,
          to: move.to,
          ...(move.promotion ? { promotion: move.promotion } : {})
        });
      }

      // Alleen de benoemde eindstelling indexeren. Tussenliggende zetten zijn
      // nog geen opening op zichzelf (bijv. 1.e4 e5 is nog geen Italian Game).
      const key = positionKey(replay.fen());
      if (!positions.has(key)) {
        // Bij identieke eindstellingen behouden we de eerste officiële vermelding.
        positions.set(key, { eco, name });
      }
      imported++;
    } catch (error) {
      // Een ongeldige databaserij mag de rest van de openingen niet blokkeren.
      console.warn("Openingsregel overgeslagen:", i + 1, error);
    }
  }

  if (!positions.size) throw new Error("De openingsdatabase bevat geen herkenbare stellingen.");

  return {
    entryCount: imported,
    positionCount: positions.size,
    recognize(moves, startFen = STANDARD_START_FEN) {
      if (positionKey(startFen) !== positionKey(STANDARD_START_FEN)) return null;

      const replay = new Chess();
      let match = null;

      let ply = 0;
      for (const move of moves) {
        const played = replay.move({
          from: move.from,
          to: move.to,
          ...(move.promotion ? { promotion: move.promotion } : {})
        });
        if (!played) break;
        ply++;

        const found = positions.get(positionKey(replay.fen()));
        if (found) match = { ...found, ply };
      }

      return match;
    }
  };
}
