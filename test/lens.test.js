import test from "node:test";
import assert from "node:assert/strict";
import { lensState, stepLens, lensLook } from "../src/lens.js";

const view = { yaw: 0, pitch: 0, zoom: 3.5 };
function raise(s, seconds, fps, wanted = true) {
  for (let i = 0; i < Math.round(seconds * fps); i++)
    stepLens(s, 1 / fps, { ...view, wanted });
  return s;
}

test("The scope picture opens quickly and settles at every frame rate", () => {
  for (const fps of [30, 60, 144]) {
    const s = raise(lensState(), 0.2, fps);
    assert.ok(lensLook(s).clear > 0.97, "glass clear within 200 ms at " + fps);
    raise(s, 0.6, fps);
    assert.ok(Math.abs(lensLook(s).scale - 1) < 0.002);
  }
});

test("An interrupted aim continues from where it was and closes fully", () => {
  const s = raise(lensState(), 0.06, 60);
  const before = lensLook(s).scale;
  raise(s, 1 / 60, 60, false);
  assert.ok(Math.abs(lensLook(s).scale - before) < 0.1);
  raise(s, 0.5, 60, false);
  assert.equal(s.open, 0);
});

test("The housing trails a turn within bounds and crossing north is smooth", () => {
  const s = raise(lensState(), 0.5, 60);
  s.yaw = Math.PI - 0.01;
  stepLens(s, 1 / 60, { ...view, wanted: true, yaw: -Math.PI + 0.01 });
  assert.ok(s.x < 0 && s.x > -0.026);
  for (let i = 0; i < 30; i++)
    stepLens(s, 1 / 60, { ...view, wanted: true, yaw: i, pitch: i });
  assert.ok(Math.hypot(s.x, s.y) < 0.04);
  raise(s, 1, 60);
  assert.ok(Math.hypot(s.x, s.y) < 1e-4);
});
