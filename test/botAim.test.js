import test from "node:test";
import assert from "node:assert/strict";
import { arms } from "../src/rules.js";
import { aimError, burstSize, burstPause } from "../src/botAim.js";

test("Bot aim settles over a fight, raiders aim better, bursts climb", () => {
  const spark = arms[0];
  for (const raider of [false, true])
    assert.ok(aimError(raider, 6, 0, spark) < aimError(raider, 0, 0, spark));
  assert.ok(aimError(true, 3, 0, spark) < aimError(false, 3, 0, spark));
  assert.ok(aimError(false, 3, 3, spark) > aimError(false, 3, 0, spark));
});
test("Rifles fire bursts, the sniper fires single slow shots", () => {
  const sizes = new Set();
  for (let i = 0; i < 50; i++) sizes.add(burstSize(true, arms[0]));
  assert.deepEqual([...sizes].sort(), [3, 4, 5]);
  assert.equal(burstSize(true, arms[2]), 1);
  assert.equal(burstPause(false, true), 3.5);
  assert.ok(
    burstPause(true, false, () => 0.5) < burstPause(false, false, () => 0.5),
  );
});
