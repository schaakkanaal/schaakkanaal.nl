#!/usr/bin/env python3
"""Build a frequency-weighted, Mario-only opening book from Chess.com PGNs.

Only positions in the first MAX_PLIES half-moves are considered. For each
position, only Mario's own move is recorded. The output is a JSON book intended
for a small browser-side book adapter; Rodent takes over when no book entry
matches or the configured book depth is reached.
"""
from __future__ import annotations

import argparse
import collections
import json
import sys
from pathlib import Path

import chess
import chess.pgn

DEFAULT_USERNAME = "mariocheckmate40"
DEFAULT_MAX_PLIES = 12


def position_key(board: chess.Board) -> str:
    # Ignore move counters so transpositions share an entry. Keep side-to-move,
    # castling rights and a legally capturable en-passant square.
    return " ".join(board.fen(en_passant="legal").split()[:4])


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pgn", required=True, help="Combined standard-chess PGN")
    parser.add_argument("--username", default=DEFAULT_USERNAME)
    parser.add_argument("--max-plies", type=int, default=DEFAULT_MAX_PLIES)
    parser.add_argument("--output-dir", default="mario-opening-book-output")
    args = parser.parse_args()

    username = args.username.strip().lower()
    if args.max_plies < 2 or args.max_plies > 30:
        parser.error("--max-plies must be between 2 and 30")

    pgn_path = Path(args.pgn)
    out = Path(args.output_dir)
    out.mkdir(parents=True, exist_ok=True)

    # key -> move UCI -> aggregated metadata
    positions: dict[str, dict[str, dict[str, object]]] = {}
    games_total = 0
    games_with_mario = 0
    games_used = 0
    games_skipped = 0
    recorded_moves = 0

    with pgn_path.open("r", encoding="utf-8", errors="replace") as handle:
        while True:
            game = chess.pgn.read_game(handle)
            if game is None:
                break
            games_total += 1
            if game.errors:
                games_skipped += 1
                continue

            headers = game.headers
            white = headers.get("White", "").strip().lower()
            black = headers.get("Black", "").strip().lower()
            if white == username:
                mario_color = chess.WHITE
            elif black == username:
                mario_color = chess.BLACK
            else:
                games_skipped += 1
                continue

            games_with_mario += 1
            board = game.board()
            game_recorded = False

            for ply, move in enumerate(game.mainline_moves()):
                if ply >= args.max_plies:
                    break

                if board.turn == mario_color:
                    key = position_key(board)
                    uci = move.uci()
                    san = board.san(move)
                    entry = positions.setdefault(key, {})
                    if uci not in entry:
                        entry[uci] = {"uci": uci, "san": san, "count": 0}
                    entry[uci]["count"] = int(entry[uci]["count"]) + 1
                    recorded_moves += 1
                    game_recorded = True

                board.push(move)

            if game_recorded:
                games_used += 1

    # Store counts and probabilities explicitly so the browser adapter can
    # select a move by weighted random sampling without recalculating totals.
    book_positions = {}
    for key, move_map in positions.items():
        moves = sorted(move_map.values(), key=lambda item: (-int(item["count"]), str(item["uci"])))
        total = sum(int(item["count"]) for item in moves)
        for item in moves:
            item["probability"] = round(int(item["count"]) / total, 8)
        book_positions[key] = {
            "total": total,
            "moves": moves,
        }

    book = {
        "format": "schaakkanaal-mario-opening-book",
        "format_version": 1,
        "player": username,
        "source": "Chess.com Published-Data API public standard-chess PGNs",
        "max_plies": args.max_plies,
        "position_key": "FEN first four fields: piece placement, side to move, castling, legal en-passant",
        "selection": "weighted random by observed move frequency",
        "games_in_pgn": games_total,
        "games_with_player": games_with_mario,
        "games_contributing_moves": games_used,
        "recorded_player_moves": recorded_moves,
        "positions": book_positions,
    }

    book_path = out / "mario-opening-book.json"
    book_path.write_text(json.dumps(book, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    start_key = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -"
    start_entry = book_positions.get(start_key, {"total": 0, "moves": []})
    summary = {
        "player": username,
        "source_pgn": pgn_path.name,
        "games_in_pgn": games_total,
        "games_with_player": games_with_mario,
        "games_contributing_moves": games_used,
        "games_skipped": games_skipped,
        "max_plies": args.max_plies,
        "positions_in_book": len(book_positions),
        "recorded_player_moves": recorded_moves,
        "book_file": book_path.name,
        "book_size_bytes": book_path.stat().st_size,
        "first_move_choices_as_white": start_entry["moves"],
        "notes": [
            "Only the player's own moves are stored; opponent moves are never prescribed.",
            "Observed frequencies become weighted random move choices.",
            "The book is limited to the first configured half-moves of each game.",
            "This is a JSON opening book for a browser-side adapter, not a Rodent .bin book.",
            "Rodent should take over whenever no position matches or the book depth is exhausted."
        ],
    }
    (out / "mario-opening-book-summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    print(json.dumps(summary, ensure_ascii=False, indent=2))
    if not book_positions:
        print("ERROR: no book positions were generated", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
