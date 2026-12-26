import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { aimedShot, projectile, advance, scopedShot, zoneDamage } from "../src/flight.js";
import {
  footCycle,
  spreadRadius,
  impulse,
  impulseState,
  recover,
  gaitAdvance,
  jumpState,
  queueJump,
  vertical,
} from "../src/movement.js";
import {
  starter,
  operator,
  readProfile,
  arrange,
  moveItem,
  kitOf,
  deploy,
  settle,
  profileKey,
} from "../src/profile.js";
import { arms, equip } from "../src/rules.js";

const empty = (_, __, dist) => ({ dist, contact: false });
test("Projectiles travel over time, follow an arc and converge at different tick rates", () => {
  for (const type of [0, 1, 2]) {
    function run(rate) {
      const shot = projectile(
        type,
        new Vector3(0, 2, 0),
        new Vector3(0, 0, -1),
        20,
      );
      for (let n = 0; n < rate / 6; n++) advance(shot, 1 / rate, empty);
      return shot.position;
    }
    const a = run(60);
    assert.ok(a.y < 2 && a.z < 0 && a.distanceTo(run(144)) < 1e-8);
  }
});
test("A moving target can leave a shot's path before it arrives", () => {
  let inLane = true;
  const trace = (origin, dir, length) => {
    const gap = 30 - origin.x;
    return inLane && gap >= 0 && gap <= length
      ? { dist: gap, contact: true }
      : empty(origin, dir, length);
  };
  const shot = projectile(0, new Vector3(), new Vector3(1, 0, 0), 20);
  assert.equal(advance(shot, 0.05, trace).done, false);
  inLane = false;
  assert.equal(advance(shot, 0.1, trace).done, false);
  assert.ok(shot.position.x > 30);
});
test("Swept contact stops at a thin obstacle even when it fits inside one time step", () => {
  const shot = projectile(2, new Vector3(), new Vector3(0, 0, -1), 20);
  const event = advance(shot, 0.016, () => ({ dist: 0.12, contact: true }));
  assert.equal(event.done, true);
  assert.ok(Math.abs(shot.position.length() - 0.12) < 1e-6);
  assert.ok(zoneDamage(20, "head") === zoneDamage(20, "body"));
});
test("Movement and sustained bursts widen the reticle, recovery shrinks it", () => {
  const fx = impulseState();
  const radius = (speed = 0, aim = 0) =>
    spreadRadius(arms[0], fx, speed, aim, 0, false);
  const first = radius();
  assert.ok(radius(4) > first && radius(0, 1) < first);
  for (let i = 0; i < 5; i++) {
    impulse(fx, 0.016, 0, 0);
    recover(fx, 0.11);
  }
  assert.ok(radius() > 2 * first);
  recover(fx, 2);
  assert.ok(radius() < first * 1.01);
});
test("Travel drives the foot cycle. A buffered sprint jump leaves the floor", () => {
  assert.equal(gaitAdvance(0, 1, 0), 0);
  for (const speed of [0, 1]) {
    const foot = footCycle(0.01, speed);
    assert.equal(foot.lift, 0);
    assert.ok(footCycle(4.5, speed).lift > 0);
  }
  const jump = jumpState();
  queueJump(jump);
  assert.ok(vertical(jump, 0, 0, 1 / 60, 0, true).v > 6);
});
test("Legacy credits migrate and extracted gear is saved once", () => {
  const profile = readProfile({
    getItem: (key) => (key === "outpost.credits" ? "400" : null),
  });
  const p = operator(profile);
  deploy(profile);
  p.bag = ["coin", "gear", "angle"];
  p.worn.helmet = "helmet50";
  assert.equal(settle(profile, p, true), 0);
  assert.equal(settle(profile, p, true), 0);
  const restored = readProfile({
    getItem: (key) => (key === profileKey ? JSON.stringify(profile) : null),
  });
  // Pre-rescale credits scale with prices.
  assert.equal(restored.credits, 24000);
  assert.deepEqual(restored.stash.filter((x) => ["angle", "coin", "gear"].includes(x)), []);
  assert.equal(operator(restored).worn.helmet, "helmet50");
  assert.deepEqual([...restored.kit.bag].sort(), ["angle", "coin", "gear"]);
});
test("A failed raid keeps the stash intact and clears deployed items", () => {
  const profile = starter(98);
  profile.stash.push("helmet");
  const p = operator(profile);
  equip(p, profile.stash.indexOf("helmet"), profile.stash);
  profile.kit = kitOf(p);
  const saved = [...profile.stash];
  deploy(profile);
  assert.deepEqual(operator(profile).worn, {});
  p.bag = ["core"];
  assert.equal(settle(profile, p, false), 0);
  assert.equal(profile.credits, 98);
  assert.deepEqual(profile.stash, saved);
});
test("Occupied pockets swap, worn gear moves to storage, and rejected drops preserve every item", () => {
  const profile = starter(),
    p = operator(profile);
  p.worn.pack = "pack";
  p.bag = ["gear", "coin"];
  const list = ["angle"];
  assert.ok(
    moveItem(
      p,
      list,
      { act: "take", i: 0, item: "angle" },
      { drop: "bag", cell: 1 },
    ),
  );
  assert.deepEqual(list, ["coin"]);
  assert.ok(
    moveItem(
      p,
      list,
      { act: "bagItem", i: 1, item: "angle" },
      { drop: "bag", cell: 11 },
    ),
  );
  assert.equal(arrange(p)[11], 1);
  assert.equal(
    moveItem(
      p,
      list,
      { act: "remove", slot: "pack", item: "pack" },
      { drop: "bag", cell: 9 },
    ),
    false,
  );
  assert.ok(
    moveItem(
      p,
      list,
      { act: "remove", slot: "pack", item: "pack" },
      { drop: "loot" },
    ),
  );
  assert.deepEqual(list, ["coin", "pack"]);
  assert.ok(arrange(p).includes(1));
  assert.deepEqual(p.bag, ["gear", "angle"]);
});

test("Long items occupy a full lane and cannot overflow a pack", () => {
  const p = operator(starter()),
    list = ["summit", "spark", "coin"];
  // The six pocket cells are one row: a 4×2 sniper only fits with a pack.
  const take = (item, i, cell) =>
    moveItem(p, list, { act: "take", item, i }, { drop: "bag", cell });
  assert.equal(take("summit", 0, 0), false);
  p.worn.pack = "scout";
  assert.ok(take("summit", 0, 4));
  assert.deepEqual(arrange(p), [-1, -1, 0, 0, 0, 0, -1, -1, 0, 0, 0, 0]);
  assert.equal(take("spark", 0, 0), false);
  assert.ok(take("coin", 1, 6));
  assert.deepEqual(list, ["spark"]);
});
test("Stash lanes survive a reload and loose rounds become magazines", async () => {
  const { storageGrid, rememberStorage } = await import("../src/profile.js");
  const account = starter();
  account.stash = ["summit", "gear"];
  const p = operator(account);
  p.reserve[2] += 4;
  account.kit = kitOf(p);
  assert.ok(
    moveItem(
      p,
      account.stash,
      { act: "take", item: "summit", i: 0 },
      { drop: "loot", cell: 10 },
    ),
  );
  rememberStorage(account);
  const loaded = readProfile({ getItem: () => JSON.stringify(account) });
  assert.deepEqual(storageGrid(loaded.stash).slice(9, 12), [0, 0, 0]);
  assert.equal(operator(loaded).reserve[2], 0);
  assert.equal(loaded.stash.filter((id) => id === "ridge" || id.startsWith("ridge~")).length, 1);
});

test("A round through a scope stays on the sight line on the way to the target", () => {
  const eye = new Vector3(0, 1.6, 0),
    ahead = new Vector3(0, 0, -1),
    free = () => true;
  for (const side of [-1, 1]) {
    const muzzle = new Vector3(side * 0.5, 1.38, -3);
    const shot = scopedShot(2, muzzle, eye, ahead, 50, 90, undefined, free);
    assert.equal(shot.position.z, -9);
    assert.ok(Math.abs(shot.range + shot.travelled - 170) < 1e-9);
    while (shot.position.z > -50) {
      const left = (shot.position.z + 50) / -shot.velocity.z;
      advance(shot, Math.max(1e-5, Math.min(1 / 240, left)), empty);
      assert.ok(Math.hypot(shot.position.x, shot.position.y - 1.6) < 0.02);
    }
    // Cover beside the muzzle and near targets keep the shot from the muzzle.
    assert.equal(scopedShot(2, muzzle, eye, ahead, 50, 90, undefined, () => false), null);
    assert.equal(scopedShot(2, muzzle, eye, ahead, 8, 90, undefined, free), null);
  }
});
test("The sight stays centred from either camera shoulder", () => {
  for (const type of [0, 1, 2])
    for (const side of [-1, 1])
      for (const depth of [2, 10, 40]) {
        const origin = new Vector3(side * 0.43, 1.34, 0),
          point = new Vector3(0, 1.59, -depth);
        const shot = aimedShot(type, origin, point, 20);
        advance(shot, -depth / shot.velocity.z, empty);
        assert.ok(shot.position.distanceTo(point) < 0.015);
      }
});
