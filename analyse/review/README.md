# Schaakkanaal Game Review – calculation foundation

The isolated prototype converts Stockfish scores into win-chance changes and preliminary move labels.

## Score perspective
UCI score values are relative to the side to move in the analysed position. Before a move, that is the player being reviewed; after the move, it is the opponent. `scoresFromSideToMove` keeps the before score and negates the after score. Regression tests cover both colors.

## Initial labels
- Best: played-move loss <= 10 centipawns (provisional proxy; deeper best-move comparison still needs validation).
- Excellent: win-chance loss < 2 percentage points.
- Good: 2 to < 5 pp.
- Inaccuracy: 5 to < 10 pp.
- Mistake: 10 to < 20 pp.
- Blunder: >= 20 pp.

## Current limitations
- Whole-game score is a simple average of individual move accuracies, not Lichess's volatility-weighted harmonic aggregation.
- Mate scores, forced moves, FEN-start PGNs, opening/book labels, Brilliant and Great are not fully implemented.
- Fixed Stockfish depth 12.
- This remains separate from the existing Analyse page.
