/**
 * Schaakkanaal Game Review – first calculation layer.
 * Scores passed to reviewMove must be from the reviewed player's perspective.
 */
const WIN_CHANCE_SCALE = 0.00368208;
const ACCURACY_OFFSET = 103.1668;
const ACCURACY_FLOOR = 3.1669;
export const REVIEW_THRESHOLDS = Object.freeze({bestCentipawnTolerance:10,excellentMaxLoss:2,goodMaxLoss:5,inaccuracyMaxLoss:10,mistakeMaxLoss:20});

/**
 * UCI "score cp" is relative to the side to move in the analysed position.
 * Before the move, that is the player being reviewed; after it, the opponent.
 */
export function scoresFromSideToMove(beforeScore, afterScore) {
  if (!Number.isFinite(beforeScore) || !Number.isFinite(afterScore)) throw new TypeError("scores must be finite numbers");
  return {beforeCentipawns:beforeScore,afterCentipawns:-afterScore};
}
export function winChanceFromCentipawns(cp) {
  if(!Number.isFinite(cp))throw new TypeError("centipawns must be a finite number");
  return 100/(1+Math.exp(-WIN_CHANCE_SCALE*cp));
}
export function winChanceLoss(before,after) {
  if(!Number.isFinite(before)||!Number.isFinite(after))throw new TypeError("win-chance values must be finite numbers");
  return Math.max(0,before-after);
}
export function moveAccuracyFromLoss(loss) {
  if(!Number.isFinite(loss)||loss<0)throw new RangeError("loss must be a non-negative number");
  return Math.max(0,Math.min(100,ACCURACY_OFFSET*Math.exp(-0.04354*loss)-ACCURACY_FLOOR));
}
export function classifyMove({centipawnLoss,winChanceLoss:loss}) {
  if(!Number.isFinite(centipawnLoss)||centipawnLoss<0)throw new RangeError("centipawnLoss must be non-negative");
  if(!Number.isFinite(loss)||loss<0)throw new RangeError("winChanceLoss must be non-negative");
  if(centipawnLoss<=REVIEW_THRESHOLDS.bestCentipawnTolerance)return "best";
  if(loss<REVIEW_THRESHOLDS.excellentMaxLoss)return "excellent";
  if(loss<REVIEW_THRESHOLDS.goodMaxLoss)return "good";
  if(loss<REVIEW_THRESHOLDS.inaccuracyMaxLoss)return "inaccuracy";
  if(loss<REVIEW_THRESHOLDS.mistakeMaxLoss)return "mistake";
  return "blunder";
}
export function reviewMove({beforeCentipawns,afterCentipawns,centipawnLoss}) {
  const before=winChanceFromCentipawns(beforeCentipawns),after=winChanceFromCentipawns(afterCentipawns);
  const loss=winChanceLoss(before,after);
  return {beforeWinChance:before,afterWinChance:after,winChanceLoss:loss,accuracy:moveAccuracyFromLoss(loss),classification:classifyMove({centipawnLoss,winChanceLoss:loss})};
}
