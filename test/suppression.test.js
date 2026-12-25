import test from "node:test";
import assert from "node:assert/strict";
import {
  suppressionState,
  pressure,
  settle,
  look,
  intensity,
  woundDrain,
} from "../src/suppression.js";

test("closer misses pin harder, far ones not at all", () => {
  const near = suppressionState(),
    far = suppressionState(),
    out = suppressionState();
  pressure(near, 0.3);
  pressure(far, 2.2);
  pressure(out, 3);
  assert.ok(near.level > far.level);
  assert.ok(far.level > 0);
  assert.equal(out.level, 0);
});

test("one round only marks its side, a burst builds the full effect", () => {
  const s = suppressionState();
  pressure(s, 0.4, 2.6, 1, -1, 0);
  const single = look(s);
  assert.ok(single.smear > 0.5 && single.dx === -1);
  assert.ok(single.vignette < 0.15 && single.fringe === 0 && single.muffle === 0);
  assert.equal(single.chroma, 0);
  for (let i = 0; i < 9; i++) pressure(s, 0.6, 2.6, 1, 1, 0);
  const burst = look(s);
  assert.ok(burst.vignette > 0.7 && burst.fringe > 0.3 && burst.muffle > 0.2);
  assert.ok(burst.chroma > 0.5 && burst.drain === undefined);
});

test("drains after the hold", () => {
  const s = suppressionState();
  for (let i = 0; i < 30; i++) pressure(s, 0.5);
  assert.ok(s.level > 0.9);
  settle(s, 0.5);
  assert.ok(s.level > 0.9, "holds right after the last round");
  for (let i = 0; i < 400; i++) settle(s, 1 / 60);
  assert.equal(s.level, 0);
  assert.equal(intensity(s), 0);
});

test("greying follows low health, gently", () => {
  assert.equal(woundDrain(100), 0);
  assert.equal(woundDrain(45), 0);
  assert.ok(woundDrain(25) > 0.05 && woundDrain(25) < 0.15);
  assert.equal(woundDrain(10), 0.2);
  assert.equal(woundDrain(0), 0.2);
});
