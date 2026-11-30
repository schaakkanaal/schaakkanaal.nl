import assert from "node:assert/strict";
import {
  winChanceFromCentipawns,
  winChanceLoss,
  moveAccuracyFromLoss,
  classifyMove,
  reviewMove
} from "./accuracy.js";

const closeTo = (actual, expected, tolerance = 0.0001) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${actual} to be within ${tolerance} of ${expected}`);

closeTo(winChanceFromCentipawns(0), 50);
assert.ok(winChanceFromCentipawns(100) > 50);
assert.ok(winChanceFromCentipawns(-100) < 50);
assert.equal(winChanceLoss(70, 65), 5);
assert.equal(winChanceLoss(65, 70), 0);
closeTo(moveAccuracyFromLoss(0), 99.9999, 0.001);
assert.equal(classifyMove({ centipawnLoss: 10, winChanceLoss: 30 }), "best");
assert.equal(classifyMove({ centipawnLoss: 11, winChanceLoss: 1.99 }), "excellent");
assert.equal(classifyMove({ centipawnLoss: 11, winChanceLoss: 2 }), "good");
assert.equal(classifyMove({ centipawnLoss: 11, winChanceLoss: 5 }), "inaccuracy");
assert.equal(classifyMove({ centipawnLoss: 11, winChanceLoss: 10 }), "mistake");
assert.equal(classifyMove({ centipawnLoss: 11, winChanceLoss: 20 }), "blunder");

const reviewed = reviewMove({
  beforeCentipawns: 100,
  afterCentipawns: 50,
  centipawnLoss: 50
});
assert.ok(reviewed.afterWinChance < reviewed.beforeWinChance);
assert.ok(reviewed.accuracy >= 0 && reviewed.accuracy <= 100);
assert.equal(reviewed.classification, "excellent");

console.log("Schaakkanaal Game Review calculation tests passed.");
