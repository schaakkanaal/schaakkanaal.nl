/**
 * Schaakkanaal Game Review – Lichess-compatible accuracy calculations.
 * Based on the current public Lichess implementations:
 * lila/modules/analyse/src/main/AccuracyPercent.scala
 * scalachess/core/src/main/scala/eval.scala
 */
const WIN_CHANCE_SCALE = 0.00368208;
const CP_CEILING = 1000;
const INITIAL_CP = 15;
export const REVIEW_THRESHOLDS = Object.freeze({bestCentipawnTolerance:10,excellentMaxLoss:2,goodMaxLoss:5,inaccuracyMaxLoss:10,mistakeMaxLoss:20});

export function scoresFromSideToMove(beforeScore, afterScore) {
  if (!Number.isFinite(beforeScore) || !Number.isFinite(afterScore)) throw new TypeError("scores must be finite numbers");
  return {beforeCentipawns:beforeScore,afterCentipawns:-afterScore};
}
export function winChanceFromCentipawns(cp) {
  if(!Number.isFinite(cp))throw new TypeError("centipawns must be a finite number");
  const bounded=Math.max(-CP_CEILING,Math.min(CP_CEILING,cp));
  return 50+50*(2/(1+Math.exp(-WIN_CHANCE_SCALE*bounded))-1);
}
export function winChanceLoss(before,after) {
  if(!Number.isFinite(before)||!Number.isFinite(after))throw new TypeError("win-chance values must be finite numbers");
  return Math.max(0,before-after);
}
/** Current Lichess move-accuracy implementation, including its +1 uncertainty bonus. */
export function accuracyFromWinPercents(before,after) {
  if(!Number.isFinite(before)||!Number.isFinite(after))throw new TypeError("win percentages must be finite numbers");
  if(after>=before)return 100;
  const loss=before-after;
  const raw=103.1668100711649*Math.exp(-0.04354415386753951*loss)-3.166924740191411+1;
  return Math.max(0,Math.min(100,raw));
}
export function moveAccuracyFromLoss(loss) {
  if(!Number.isFinite(loss)||loss<0)throw new RangeError("loss must be a non-negative number");
  return accuracyFromWinPercents(loss,0);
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
  return {beforeWinChance:before,afterWinChance:after,winChanceLoss:loss,accuracy:accuracyFromWinPercents(before,after),classification:classifyMove({centipawnLoss,winChanceLoss:loss})};
}
function standardDeviation(values) {
  const mean=values.reduce((sum,value)=>sum+value,0)/values.length;
  return Math.sqrt(values.reduce((sum,value)=>sum+(value-mean)**2,0)/values.length);
}
function harmonicMean(values) {
  if(!values.length)return null;
  if(values.some(value=>value<=0))return 0;
  return values.length/values.reduce((sum,value)=>sum+1/value,0);
}
/**
 * Reproduces Lichess gameAccuracy(startColor, cps):
 * whiteCentipawnsAfterMoves contains one White-POV evaluation after each ply.
 * The initial position uses Scalachess Cp.initial (15 cp).
 */
export function calculateGameAccuracy({whiteCentipawnsAfterMoves,startColor="w"}) {
  if(!Array.isArray(whiteCentipawnsAfterMoves)||!whiteCentipawnsAfterMoves.length)throw new TypeError("At least one position evaluation is required");
  if(startColor!=="w"&&startColor!=="b")throw new TypeError("startColor must be 'w' or 'b'");
  if(whiteCentipawnsAfterMoves.some(cp=>!Number.isFinite(cp)))throw new TypeError("All position evaluations must be finite numbers");
  const positions=[INITIAL_CP,...whiteCentipawnsAfterMoves].map(winChanceFromCentipawns);
  const moveCount=whiteCentipawnsAfterMoves.length;
  const windowSize=Math.max(2,Math.min(8,Math.floor(moveCount/10)));
  const windows=[];
  const firstWindow=positions.slice(0,windowSize);
  for(let i=0;i<Math.max(0,Math.min(windowSize,positions.length)-2);i++)windows.push(firstWindow);
  for(let i=0;i<=positions.length-windowSize;i++)windows.push(positions.slice(i,i+windowSize));
  const moveAccuracies=[],weightedByColor={w:[],b:[]};
  for(let i=0;i<moveCount;i++){
    const color=(i%2===0)===(startColor==="w")?"w":"b";
    const beforeWhite=positions[i],afterWhite=positions[i+1];
    const before=color==="w"?beforeWhite:100-beforeWhite;
    const after=color==="w"?afterWhite:100-afterWhite;
    const accuracy=accuracyFromWinPercents(before,after);
    const volatility=Math.max(0.5,Math.min(12,standardDeviation(windows[i])));
    moveAccuracies.push(accuracy);
    weightedByColor[color].push({accuracy,weight:volatility});
  }
  const byColor={};
  for(const color of ["w","b"]){
    const entries=weightedByColor[color];
    if(!entries.length){byColor[color]=null;continue;}
    const weighted=entries.reduce((sum,item)=>sum+item.accuracy*item.weight,0)/entries.reduce((sum,item)=>sum+item.weight,0);
    const harmonic=harmonicMean(entries.map(item=>item.accuracy));
    byColor[color]=(weighted+harmonic)/2;
  }
  return {byColor,moveAccuracies,windowSize,moveCount};
}
