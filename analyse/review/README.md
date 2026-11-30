# Schaakkanaal Game Review – calculation foundation

This folder contains the first independent calculation layer for the future
Schaakkanaal Game Review.

## Current scope

- Convert Stockfish centipawn scores to win-chance percentages using the
  publicly documented Lichess win-chance curve.
- Calculate the loss in win chance after a move.
- Convert a single move's win-chance loss to an accuracy percentage using
  the Lichess-style move-accuracy curve.
- Apply the initial Schaakkanaal move labels and thresholds.

## Initial classification thresholds

| Label | Initial rule |
| --- | --- |
| Best | Played move is within 10 centipawns of the engine's best move |
| Excellent | Win-chance loss < 2 percentage points |
| Good | Win-chance loss >= 2 and < 5 percentage points |
| Inaccuracy | Win-chance loss >= 5 and < 10 percentage points |
| Mistake | Win-chance loss >= 10 and < 20 percentage points |
| Blunder | Win-chance loss >= 20 percentage points |

The table's original upper-bound descriptions overlap. The implementation
therefore checks the tightest band first and treats the bands as non-overlapping.

## Important boundaries

- Evaluations passed to the functions must be from the reviewed player's
  perspective. The caller is responsible for normalizing Stockfish's side
  to move / score perspective.
- Centipawn values are expressed in centipawns (e.g. +100 = +1.00).
- Win-chance loss is expressed in percentage points (e.g. 5 = five points).
- Whole-game accuracy aggregation is not implemented yet.
- Mate scores, forced moves, opening/book labels, Brilliant and Great are not
  implemented yet.
- This module is not connected to the existing Analyse page. It is isolated
  so the current board, PGN handling, variations and Stockfish controls remain
  unchanged while the calculation layer is validated.

## Tests

Run with a Node.js version supporting ES modules:

```sh
node --experimental-default-type=module analyse/review/accuracy.test.mjs
```
