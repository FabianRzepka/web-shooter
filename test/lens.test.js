import test from "node:test";
import assert from "node:assert/strict";
import { lensState, stepLens, lensLook, turnZoom } from "../src/lens.js";
import { builtIn, compatible, fresh, gunIds, items, weapon } from "../src/rules.js";
import { togglePart } from "../src/fitting.js";
import { profileKey, readProfile, starter } from "../src/profile.js";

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

test("The wheel moves between the steps of the zoom optic and stops at both ends", () => {
  const { steps } = items.zoomScope;
  assert.deepEqual(steps, [3.5, 5.6]);
  assert.equal(turnZoom(steps, 0, -100), 1);
  assert.equal(turnZoom(steps, 1, -100), 1);
  assert.equal(turnZoom(steps, 1, 3), 0);
  assert.equal(turnZoom(steps, 0, 100), 0);
  assert.equal(turnZoom(steps, 1, 0), 1);
});

test("Only the SRR-200 takes the zoom optic and keeps its own scope without it", () => {
  for (const gun of gunIds.keys()) assert.equal(compatible(gun, "zoomScope"), gun === 2);
  assert.equal(builtIn(2, "optic"), "Built-in 3.5×");
  assert.equal(builtIn(0, "optic"), null);
  const p = fresh(),
    plain = weapon(2, p.mods);
  p.mods[2].optic = "zoomScope";
  const zoomed = weapon(2, p.mods);
  assert.equal(plain.zoom, items.zoomScope.steps[0]);
  assert.equal(zoomed.zoom, items.zoomScope.steps[1]);
  assert.ok(zoomed.adsSpeed < plain.adsSpeed);
});

test("A fitted zoom optic survives saving, and goes back to the stash when taken off", () => {
  const save = starter();
  save.stash = ["summit+zoomScope+silencer", "zoomScope"];
  save.kit.mods[2] = { optic: "zoomScope" };
  const text = JSON.stringify(save);
  const read = readProfile({ getItem: (key) => (key === profileKey ? text : null) });
  assert.deepEqual(read.kit.mods[2], { optic: "zoomScope" });
  assert.ok(read.stash.includes("summit+zoomScope+silencer") && read.stash.includes("zoomScope"));
  const p = fresh(),
    stash = ["summit+zoomScope"];
  assert.ok(togglePart(p, stash, 2, "zoomScope"));
  assert.deepEqual([...stash].sort(), ["summit", "zoomScope"]);
  assert.ok(togglePart(p, stash, 2, "zoomScope"));
  assert.deepEqual([...stash], ["summit+zoomScope"]);
});
