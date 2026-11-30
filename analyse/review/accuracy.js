/**
 * Schaakkanaal Game Review – first calculation layer.
 *
 * The win-chance and move-accuracy curves follow the publicly documented
 * Lichess approach. This file is an independent implementation.
 *
 * Inputs:
 * - centipawns are always from the player's perspective (positive is good
 *   for the player whose move is being reviewed).
 * - win-chance loss is measured in percentage points, not percent.
 *
 * Whole-game accuracy aggregation and mate-score handling will be added
 * after this layer has been validated against reference positions.
 */

const WIN_CHANCE_SCALE = 0.00368208;
const ACCURACY_DECAY = 0.04354;
const ACCURACY_OFFSET = 103.1668;
const ACCURACY_FLOOR = 3.1669;

export const REVIEW_THRESHOLDS = Object.freeze({
  bestCentipawnTolerance: 10,
  excellentMaxLoss: 2,
  goodMaxLoss: 5,
  inaccuracyMaxLoss: 10,
  mistakeMaxLoss: 20
});

/**
 * Convert a Stockfish centipawn evaluation to a win-chance percentage.
 * The score must be expressed from the reviewed player's perspective.
 */
export function winChanceFromCentipawns(centipawns) {
  if (!Number.isFinite(centipawns)) {
    throw new TypeError("centipawns must be a finite number");
  }

  return 100 / (1 + Math.exp(-WIN_CHANCE_SCALE * centipawns));
}

/**
 * Positive change in win chance lost by the player after their move.
 * Both values must use the same player's perspective.
 */
export function winChanceLoss(beforeWinChance, afterWinChance) {
  if (!Number.isFinite(beforeWinChance) || !Number.isFinite(afterWinChance)) {
    throw new TypeError("win-chance values must be finite numbers");
  }

  return Math.max(0, beforeWinChance - afterWinChance);
}

/**
 * Lichess-style accuracy curve for one move.
 * Loss is expressed in percentage points (e.g. 5 means five points).
 */
export function moveAccuracyFromLoss(lossInPercentagePoints) {
  if (!Number.isFinite(lossInPercentagePoints) || lossInPercentagePoints < 0) {
    throw new RangeError("lossInPercentagePoints must be a non-negative number");
  }

  const accuracy =
    ACCURACY_OFFSET * Math.exp(-0.04354 * lossInPercentagePoints) -
    ACCURACY_FLOOR;

  return Math.max(0, Math.min(100, accuracy));
}

/**
 * Classify a move using the initial Schaakkanaal thresholds.
 *
 * Best is checked first using centipawn distance from the engine's best move.
 * The remaining loss bands are non-overlapping:
 * Excellent <2, Good 2–<5, Inaccuracy 5–<10,
 * Mistake 10–<20, Blunder >=20 percentage points.
 */
export function classifyMove({
  centipawnLoss,
  winChanceLoss: loss
}) {
  if (!Number.isFinite(centipawnLoss) || centipawnLoss < 0) {
    throw new RangeError("centipawnLoss must be a non-negative number");
  }
  if (!Number.isFinite(loss) || loss < 0) {
    throw new RangeError("winChanceLoss must be a non-negative number");
  }

  if (centipawnLoss <= REVIEW_THRESHOLDS.bestCentipawnTolerance) {
    return "best";
  }
  if (loss < REVIEW_THRESHOLDS.excellentMaxLoss) return "excellent";
  if (loss < REVIEW_THRESHOLDS.goodMaxLoss) return "good";
  if (loss < REVIEW_THRESHOLDS.inaccuracyMaxLoss) return "inaccuracy";
  if (loss < REVIEW_THRESHOLDS.mistakeMaxLoss) return "mistake";
  return "blunder";
}

/**
 * Convenience function for one move. Evaluations are in centipawns and
 * must both be from the moving player's perspective.
 */
export function reviewMove({
  beforeCentipawns,
  afterCentipawns,
  centipawnLoss
}) {
  const before = winChanceFromCentipawns(beforeCentipawns);
  const after = winChanceFromCentipawns(afterCentipawns);
  const loss = winChanceLoss(before, after);

  return {
    beforeWinChance: before,
    afterWinChance: after,
    winChanceLoss: loss,
    accuracy: moveAccuracyFromLoss(loss),
    classification: classifyMove({ centipawnLoss, winChanceLoss: loss })
  };
}
