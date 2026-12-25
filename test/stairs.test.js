import test from "node:test";
import assert from "node:assert/strict";
import { newGait, stepLength } from "../src/movement.js";
import { knifePace } from "../src/rules.js";
import { stairFlight, stairPace, trackStairs, stepOnStairs } from "../src/stairs.js";

test("Both flight orientations ease into climbing and preserve lateral speed", () => {
  for (const sign of [-1, 1]) {
    const gait = { flight: { sign }, stairs: 1 };
    for (const speed of [4.13, 6.45]) {
      const up = { x: 0, z: -speed * sign };
      const down = { x: 0, z: speed * sign };
      const factor = stairPace(gait, up);
      assert.ok(factor > 0.75 && factor < 0.9);
      assert.equal(stairPace(gait, down), factor);
      assert.equal(stairPace(gait, { x: speed, z: 0 }), 1);
      assert.equal(stairPace({ ...gait, stairs: 0.5 }, up), (1 + factor) / 2);
    }
  }
});

test("Every flight preserves a distinct sprint without excessive cadence", () => {
  for (const sign of [-1, 1]) {
    const gait = { flight: { sign }, stairs: 1 };
    const pace = (speed) =>
      speed * stairPace(gait, { x: 0, z: -speed * sign });
    const walk = pace(4.13), sprint = pace(6.45);
    assert.ok(walk > 3 && walk < 4.13);
    assert.ok(sprint > 5 && sprint < 6.45 && sprint > 1.6 * walk);
    assert.ok(walk / stepLength(0, 0, walk, 0, 0, 1) < 3.7);
    assert.ok(sprint / stepLength(1, 0, sprint, 0, 0, 1) < 4.3);
    const knife = pace(6.45 * knifePace);
    assert.ok(knife > sprint && knife / stepLength(1, 0, knife, 0, 0, 1) < 4.3);
  }
});

const flight = stairFlight(
  Array.from({ length: 18 }, (_, i) => ({
    stair: true,
    x: -36,
    w: 3.14,
    z: -4 - ((i + 0.5) * 7) / 18,
    d: 7 / 18,
    h: (i + 1) * 0.2,
  })),
);

test("Camera and body cross risers continuously in both directions", () => {
  for (const dir of [-1, 1]) {
    const gait = newGait();
    let last = dir === -1 ? 0 : 3.6;
    for (let i = 0; i <= 160; i++) {
      const z = (dir === -1 ? -3.5 : -11.5) + (dir * i) / 20;
      const y = flight.tread(z - 0.328);
      trackStairs(gait, flight, { x: -36, y, z }, true, 1 / 60);
      const height = y + gait.elevation;
      assert.ok(Math.abs(height - last) < 0.026);
      last = height;
    }
    assert.equal(last, dir === -1 ? 3.6 : 0);
  }
});

test("A boot rolls continuously across a riser in either direction", () => {
  for (const dir of [-1, 1]) {
    let last = flight.sole(flight.start - 0.075 + dir * 0.1);
    for (let i = 1; i <= 20; i++) {
      const y = flight.sole(flight.start - 0.075 + dir * (0.1 - i / 100));
      assert.ok(Math.abs(y - last) < 0.021);
      last = y;
    }
    assert.equal(last, dir === 1 ? 0.2 : 0);
  }
});

test("Ankles rest on separate treads and release on takeoff", () => {
  const gait = newGait();
  const pos = { x: -36, y: 2, z: -7.5 };
  trackStairs(gait, flight, pos, true, 1 / 60);
  gait.facing = Math.PI / 2;
  const boot = (x) => {
    const leg = { target: { x, y: 0.093, z: 0 }, toe: 0 };
    stepOnStairs(gait, leg, { x: 1, z: 1 });
    return leg.target.y;
  };
  assert.ok(Math.abs(boot(0.16) - boot(-0.16) - 0.2) < 1e-8);
  assert.ok(stepLength(1, 0, 4, 0, 0, gait.stairs) < stepLength(1, 0, 4, 0));
  trackStairs(gait, flight, pos, false, 1 / 60);
  assert.equal(boot(0.16), 0.093);
});
