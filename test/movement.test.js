import test from "node:test";
import assert from "node:assert/strict";
import { jumpState, queueJump, vertical, edgeTurn } from "../src/movement.js";
test("A press during landing is kept across frames, without double jumping", () => {
  for (const dt of [1 / 60, 1 / 144, 1 / 30]) {
    const j = jumpState();
    let h = { y: 0, v: 0 };
    const step = () => {
      h = vertical(j, h.y, h.v, dt, 0);
    };
    queueJump(j);
    step();
    assert.ok(h.v > 6);
    queueJump(j);
    while (h.v > 0) step();
    assert.ok(h.y < 1.5);
    while (h.y > 0.44) step();
    queueJump(j);
    while (!j.grounded) step();
    step();
    assert.ok(h.v > 6);
  }
});
test("Grace period is limited to stepping off an edge", () => {
  const j = jumpState();
  const f = vertical(j, 1, 0, 0.016, 0);
  queueJump(j);
  assert.ok(vertical(j, f.y, f.v, 0.016, 0).v > 0);
  const late = jumpState();
  vertical(late, 1, 0, 0.12, 0);
  queueJump(late);
  assert.ok(vertical(late, 0.8, -2, 0.016, 0).v < 0);
});
test("Edge motion keeps its direction outside the viewport", () => {
  assert.equal(edgeTurn(-3, 640), -1);
  assert.equal(edgeTurn(639, 640), 1);
  assert.equal(Math.abs(edgeTurn(300, 640)), 0);
});
