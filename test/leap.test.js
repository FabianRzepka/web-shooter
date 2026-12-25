import test from "node:test";
import assert from "node:assert/strict";
import { leapPose } from "../src/leap.js";
import { jumpState, queueJump, vertical } from "../src/movement.js";

const joints = ({ lead, trail, lean, height }) => [
  lead.reach, lead.lift, lead.toe, trail.reach, trail.lift, trail.toe, lean, height,
];
test("The legs keep moving through the whole flight without a snap", () => {
  for (const moving of [0, 0.5, 1]) {
    let last = joints(leapPose(0, moving));
    for (let i = 1; i <= 46; i++) {
      const next = joints(leapPose(i / 46, moving));
      const steps = next.map((v, k) => Math.abs(v - last[k]));
      assert.ok(Math.max(...steps) < 0.07);
      assert.ok(steps.reduce((a, b) => a + b) > 0.012, "Frozen at " + i / 46);
      last = next;
    }
  }
});
test("A leap folds the knees at the top and reaches for the ground at the end", () => {
  for (const moving of [0, 1]) {
    const top = leapPose(0.45, moving), end = leapPose(1, moving);
    assert.ok(top.lead.lift > 0.25 && end.lead.lift < 0.03);
  }
  const run = leapPose(0.3, 1);
  assert.ok(run.lead.reach > 0.25 && run.trail.reach < -0.3);
});
test("Flight runs from takeoff to touchdown for a hop, a full jump and a fall", () => {
  for (const hz of [30, 60, 144])
    for (const [held, from, jumped] of [[0.05, 0, true], [1, 0, true], [0, 2, false]]) {
      const j = jumpState();
      if (jumped) queueJump(j);
      let y = from, v = 0, last = 0, t = 0;
      do {
        ({ y, v } = vertical(j, y, v, 1 / hz, 0, false, true, (t += 1 / hz) < held));
        if (j.grounded) break;
        assert.ok(j.flight >= last && j.flight <= 1);
        last = j.flight;
      } while (t < 2);
      assert.ok(last > 0.75, `${hz} Hz ended at ${last}`);
      assert.equal(j.flight, 0);
    }
});
