import test from "node:test";
import assert from "node:assert/strict";
import {
  jumpState,
  jumpRecovery,
  queueJump,
  vertical,
  edgeTurn,
  newGait,
  updateCarry,
  updateAim,
  carryWeight,
  raiseTime,
} from "../src/movement.js";
test("A running tap clears a low obstacle and holding preserves a full jump", () => {
  for (const hz of [30, 60, 144]) {
    function height(seconds, moving = true, sprint = true) {
      const state = jumpState();
      queueJump(state);
      let peak = 0,
        y = 0,
        v = 0;
      for (let frame = 0; frame < hz; frame++) {
        ({ y, v } = vertical(
          state,
          y,
          v,
          1 / hz,
          0,
          sprint,
          moving,
          frame / hz < seconds,
        ));
        peak = Math.max(peak, y);
      }
      assert.ok(state.grounded);
      return peak;
    }
    const tap = height(0.055),
      held = height(0.25);
    const walking = height(0.055, true, false);
    assert.ok(walking > 0.34 && walking < 0.48);
    for (const duration of [0.055, 0.12, 0.25])
      assert.equal(height(duration), height(duration, true, false));
    assert.ok(height(0.12) > tap && height(0.12) < held);
    assert.ok(Math.abs(held - height(0, false)) < 0.09);
  }
});
test("Sprint carry rises smoothly and can reverse without a pose jump", () => {
  for (const hz of [30, 60, 144]) {
    const g = newGait();
    for (let i = 0; i < hz; i++) updateCarry(g, 1 / hz, true, false);
    assert.equal(carryWeight(g), 1);
    updateCarry(g, raiseTime / 2, false, true);
    assert.equal(carryWeight(g), 0.5);
    updateCarry(g, 1 / hz, true, false);
    assert.ok(carryWeight(g) > 0.5 && carryWeight(g) < 0.75);
    for (let i = 0; i < Math.ceil(hz * raiseTime); i++)
      updateCarry(g, 1 / hz, false, true);
    assert.equal(carryWeight(g), 0);
    assert.ok(g.brace > 0.9);
  }
});
test("Aim keeps its fast raise and eases out from the current pose at any frame rate", () => {
  for (const hz of [30, 60, 144]) {
    const dt = 1 / hz;
    const g = newGait();
    for (let i = 0; i < hz; i++) {
      updateCarry(g, dt, false, true);
      updateAim(g, dt, true);
    }
    assert.ok(Math.abs(g.ads - (1 - Math.exp(-18))) < 1e-8);
    const full = g.ads;
    updateCarry(g, dt, false, false);
    const first = updateAim(g, dt, false);
    assert.ok(first > 0.95 && first < full);
    assert.ok(Math.abs(g.brace - first) < 1e-6);
    assert.ok(Math.abs(updateAim(g, 0.13 - dt, false) - full / 2) < 1e-8);
    const partial = updateAim(g, dt, true);
    assert.ok(partial > 0.5 && partial < 1);
    assert.equal(updateAim(g, 0, false), partial);
    for (let i = 0; i < Math.ceil(0.26 * hz); i++) {
      const previous = g.ads;
      assert.ok(updateAim(g, dt, false) <= previous);
    }
    assert.equal(g.ads, 0);
    g.carry = 1;
    assert.equal(updateAim(g, dt, true), 0);
  }
});

test("A sprint jump cannot gain upward speed or chain through landing", () => {
  for (const dt of [1 / 60, 1 / 144, 1 / 30]) {
    const j = jumpState();
    let h = { y: 0, v: 0 };
    const step = () => {
      h = vertical(j, h.y, h.v, dt, 0, true, true, true);
    };
    queueJump(j);
    step();
    assert.ok(h.v > 6);
    while (!j.grounded) {
      const before = h.v;
      assert.equal(queueJump(j), false);
      step();
      if (!j.grounded) assert.ok(h.v < before);
    }
    assert.equal(j.recovery, jumpRecovery);
    for (let t = 0; t < jumpRecovery - 1e-8; t += dt) {
      assert.equal(queueJump(j), false);
      step();
      assert.equal(h.y, 0);
    }
    step();
    assert.equal(h.y, 0);
    assert.equal(queueJump(j), true);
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
