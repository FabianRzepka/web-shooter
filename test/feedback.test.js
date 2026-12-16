import test from "node:test";
import assert from "node:assert/strict";
import {
  newStance,
  updateStance,
  impulseState,
  impulse,
  recover,
} from "../src/movement.js";
import { synthesize } from "../src/sound.js";

test("Transitions blend across frames and standing in the air preserves the selected side", () => {
  const pose = newStance();
  pose.side = -1;
  pose.low = true;
  updateStance(pose, 1 / 60, true);
  assert.ok(
    pose.crouch > 0 &&
      pose.crouch < 1 &&
      pose.shoulder > 0 &&
      pose.shoulder < 1,
  );
  for (let i = 0; i < 30; i++) updateStance(pose, 1 / 60, true);
  assert.ok(pose.crouch > 0.99 && pose.shoulder < -0.99);
  for (let i = 0; i < 30; i++) updateStance(pose, 1 / 60, false);
  assert.ok(pose.crouch < 0.01 && pose.shoulder < -0.99);
});

test("Camera feedback is bounded and returns consistently at different frame rates", () => {
  function simulate(fps) {
    const fx = impulseState();
    for (let i = 0; i < 30; i++) impulse(fx, 0.027, 0, 0, 0.7);
    assert.ok(fx.rise <= 0.063 && fx.bloom <= 14 && fx.kick <= 0.235);
    for (let i = 0; i < fps / 2; i++) recover(fx, 1 / fps);
    assert.equal(fx.flash, 0);
    assert.equal(fx.ready, 0);
    assert.ok(fx.rise > 0 && fx.rise < 0.001);
    return fx;
  }
  const a = simulate(30),
    b = simulate(144);
  for (const key in a) assert.ok(Math.abs(a[key] - b[key]) < 1e-10);
});

test("Generated clips contain finite audio, decay and have distinct energy", () => {
  function energy(kind) {
    let seed = 5;
    const pcm = synthesize(
      kind,
      48000,
      () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    );
    assert.ok(pcm.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
    const sum = (arr) => arr.reduce((v, s) => v + s * s, 0);
    const attack = sum(pcm.slice(0, 2000));
    assert.ok(attack > 0 && sum(pcm.slice(-2000)) < attack * 0.05);
    return sum(pcm);
  }
  const normal = energy("spark");
  assert.ok(energy("pulse") > normal);
  assert.ok(energy("quiet") < normal);
  for (const kind of [
    "break",
    "hurt",
    "pistol",
    "bot",
    "hit",
    "clear",
    "step",
    "latch",
  ])
    energy(kind);
});
