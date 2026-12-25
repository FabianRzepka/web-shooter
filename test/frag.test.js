import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import {
  aiming, blastPower, blastShare, committed, drawHand, emptyHand, fragPlace, fuse, newFrag, newHand, newPath,
  pressHand, reach, releaseHand, spans, stepFrag, stepHand, stowHand, switchHand, throwFrag, tracePath,
} from "../src/frag.js";
import { lobPose, newLob, releaseStage } from "../src/lob.js";
import { fragChance, patrolKit, raiderFrag, rollSupply, supplyTypes } from "../src/loot.js";
import { cratePool, jobsOf, recipes, takeJob } from "../src/production.js";
import { batches, categories, offer, trade } from "../src/shop.js";
import { itemLevel } from "../src/unlocks.js";
import { blast, equip, fresh, items, quickMax, quickRoom, staminaMax, staminaStep, supplyError, tick, transfer, use } from "../src/rules.js";
import { beginSupply } from "../src/supplies.js";
import { operator, profileKey, readProfile, starter } from "../src/profile.js";

// Flat ground and one wall across the way at z = -8.
const yard = (at, way, length) =>
  Math.min(length, way.y < 0 ? at.y : Infinity, way.z < 0 && at.z > -8 ? at.z + 8 : Infinity);
const fly = (dt) => {
  const f = throwFrag(new Vector3(0, 1.6, 0), new Vector3(0, 0.1, -1));
  let time = 0;
  while (!stepFrag(f, dt, yard)) {
    time += dt;
    assert.ok(f.position.y > 0 && f.position.z > -8, "inside a wall");
    assert.ok(time < 5);
  }
  return { f, time: time + dt };
};
test("A grenade bounces off walls, comes to rest and goes off on time at any frame rate", () => {
  const ends = [30, 60, 144].map((fps) => fly(1 / fps));
  for (const { f, time } of ends) {
    assert.ok(Math.abs(time - fuse) < 1 / 29);
    assert.ok(f.position.z > -8 && f.position.z < -1, String(f.position.z));
    assert.ok(f.position.y < 0.5);
  }
  for (const { f } of ends) assert.deepEqual(f.position, ends[0].f.position);
});
test("The preview ends where the throw does, also on the run and after bounces", () => {
  const path = newPath(),
    sketch = newFrag();
  for (const near of [false, true])
    for (const push of [null, new Vector3(3, 0, -2), new Vector3(0, 0, 3.2)])
    for (const pitch of [-0.6, 0.1, 1.2]) {
      const from = new Vector3(1, near ? 0.98 : 1.6, 0),
        way = new Vector3(0.2, pitch, -1);
      tracePath(path, throwFrag(from, way, push, sketch, near), yard);
      const f = throwFrag(from, way, push, newFrag(), near),
        places = [from.clone()];
      while (!stepFrag(f, 1 / 144, yard)) places.push(fragPlace(f, new Vector3()));
      assert.ok(path.end.distanceTo(f.position) < 0.03, "end of the way");
      assert.ok(path.count > 5 && path.count <= path.size);
      for (let i = 0; i < path.count; i++) {
        const dot = new Vector3().fromArray(path.points, 3 * i);
        assert.ok(Math.min(...places.map((x) => x.distanceTo(dot))) < 0.12, "dot " + i);
      }
    }
});
test("The preview reuses its memory", () => {
  const path = newPath(),
    sketch = newFrag(),
    { points, end } = path,
    from = new Vector3(0, 1.6, 0),
    way = new Vector3(0, 0, -1);
  assert.equal(throwFrag(from, way, null, sketch), sketch);
  assert.equal(tracePath(path, sketch, yard), path);
  assert.equal(path.points, points);
  assert.equal(path.end, end);
});
// Steps a hand and lists what it reports.
const run = (hand, seconds, fps = 60) => {
  const events = [];
  for (let t = 0; t < seconds; t += 1 / fps) {
    const event = stepHand(hand, 1 / fps);
    if (event) events.push(event);
  }
  return events;
};
const windup = spans.pull + spans.swing;
test("Holding the button draws the arm back and letting go throws", () => {
  const hand = newHand();
  assert.deepEqual(run(hand, 1), []);
  drawHand(hand);
  assert.ok(aiming(hand));
  assert.deepEqual(run(hand, fuse * 3), ["drawn"]);
  assert.equal(hand.phase, "hold");
  pressHand(hand);
  assert.deepEqual(run(hand, fuse * 3), ["pin"]);
  // Held for longer than the fuse: the fuse starts at the release.
  assert.equal(hand.phase, "pull");
  assert.ok(aiming(hand) && !committed(hand));
  releaseHand(hand);
  assert.deepEqual(run(hand, spans.swing - 0.03), []);
  assert.ok(committed(hand));
  pressHand(hand);
  assert.deepEqual(run(hand, 0.08), ["release"]);
  assert.deepEqual(run(hand, spans.follow + 0.03), ["empty"]);
  assert.equal(hand.phase, "");
  assert.deepEqual(run(hand, 1), []);
});
test("A short click throws after the whole wind-up, also during the draw", () => {
  const hand = newHand();
  drawHand(hand);
  run(hand, 1);
  pressHand(hand);
  releaseHand(hand);
  assert.deepEqual(run(hand, windup - 0.05), ["pin"]);
  assert.deepEqual(run(hand, 0.12), ["release"]);
  run(hand, 1);
  drawHand(hand);
  pressHand(hand);
  releaseHand(hand);
  assert.deepEqual(run(hand, spans.away + spans.draw - 0.05), ["drawn"]);
  assert.deepEqual(run(hand, 2), ["pin", "release", "empty"]);
});
test("Bare hands need no time for a gun", () => {
  const hand = newHand();
  drawHand(hand, 1, true);
  assert.equal(hand.phase, "draw");
});
test("The right button changes between far and near until the arm swings", () => {
  const hand = newHand();
  assert.equal(switchHand(hand), false);
  drawHand(hand);
  assert.ok(switchHand(hand) && hand.near);
  run(hand, 1);
  assert.equal(hand.low, 1);
  pressHand(hand);
  run(hand, 0.1);
  assert.ok(switchHand(hand) && !hand.near);
  run(hand, 0.5);
  assert.equal(hand.low, 0);
  switchHand(hand);
  releaseHand(hand);
  run(hand, 0.05);
  assert.equal(hand.phase, "swing");
  assert.equal(switchHand(hand), false);
  assert.ok(hand.near);
  run(hand, 1);
  // The next grenade is thrown far again.
  drawHand(hand);
  assert.equal(hand.near, false);
  assert.equal(hand.low, 0);
});
test("A grenade goes back unused until the arm swings", () => {
  const hand = newHand();
  for (const [wait, press] of [[0.2, false], [1, false], [1, true], [0.2, true]]) {
    drawHand(hand);
    run(hand, wait);
    if (press) pressHand(hand);
    run(hand, 0.1);
    assert.ok(stowHand(hand));
    releaseHand(hand);
    assert.deepEqual(run(hand, 1), ["empty"]);
    assert.equal(hand.phase, "");
  }
  drawHand(hand);
  run(hand, 1);
  pressHand(hand);
  releaseHand(hand);
  run(hand, windup - 0.05);
  assert.equal(stowHand(hand), false);
  assert.deepEqual(run(hand, 1), ["release", "empty"]);
  drawHand(hand);
  emptyHand(hand);
  assert.deepEqual(run(hand, 1), []);
});
test("The poses of both throws run without a jump", () => {
  const phases = ["draw", "hold", "pull", "swing", "follow"];
  for (const low of [0, 0.5, 1]) {
    const before = lobPose("draw", 0, low, newLob()),
      now = newLob();
    for (const phase of phases)
      for (let i = 0; i <= 200; i++) {
        lobPose(phase, i / 200, low, now);
        for (const k of ["x", "y", "z", "ox", "oy", "oz", "turn", "lean", "held"])
          assert.ok(Math.abs(now[k] - before[k]) < 0.05, [phase, i, low, k].join(" "));
        Object.assign(before, now);
      }
  }
  // The hand is exactly at the start of the flight when it opens.
  for (const low of [0, 1]) {
    assert.equal(lobPose("swing", 1, low).held, 1);
    assert.equal(lobPose("follow", 0, low).held, 1);
    assert.equal(lobPose("swing", 1, low).stage, releaseStage);
    assert.equal(lobPose("hold", 0, low).held, 0);
  }
});
test("Grenades are rare finds of a raid: no shop, recipe or crate has one", () => {
  assert.equal(items.frag.grade, "violet");
  assert.ok(!Object.values(categories).flat().includes("frag"));
  assert.equal(itemLevel("frag"), undefined);
  const rich = starter(1e6);
  // Also not for a profile that could buy them before.
  rich.unlocked.push("frag");
  assert.equal(offer(rich, "frag"), null);
  assert.equal(trade(rich, "frag", batches("frag")[0]), false);
  assert.ok(!Object.values(recipes).flat().some(({ id, out }) => id === "frag" || out.includes("frag")));
  assert.ok(!Object.values(cratePool).flat().includes("frag"));
  const rounds = 20000,
    share = (roll) => {
      let n = 0;
      for (let i = 0; i < rounds; i++) {
        const found = roll().filter((id) => id.startsWith("frag"));
        assert.ok(!found.length || (found.length === 1 && found[0] === "frag"), "one at most");
        n += found.length;
      }
      return n / rounds;
    };
  const expected = { arms: 0.03, safe: 0.25, vault: 0.2, airdrop: 1 };
  assert.deepEqual(fragChance, { arms: 0.03, safe: 0.25, vault: 0.2 });
  for (const type of Object.keys(supplyTypes))
    assert.ok(Math.abs(share(() => rollSupply(type)) - (expected[type] ?? 0)) < 0.015, type);
  assert.equal(raiderFrag, 0.03);
  assert.ok(Math.abs(share(() => patrolKit(0, true).carried) - 0.03) < 0.01);
  assert.equal(share(() => patrolKit(0, false).carried), 0);
});
test("Grenades and finished work of older saves stay", () => {
  const old = starter();
  old.stash.push("frag~3", "frag");
  old.kit.frag = 2;
  old.unlocked.push("frag");
  const now = Date.now();
  old.base.jobs.production = [{ key: "frag", time: 60000, ends: now - 1, out: ["frag", "frag"] }];
  const back = readProfile({ getItem: (key) => (key === profileKey ? JSON.stringify(old) : null) });
  const held = () => back.stash.reduce((n, id) => n + (id.startsWith("frag") ? (items[id].count ?? 1) : 0), 0);
  assert.equal(held(), 4);
  assert.equal(operator(back).frag, 2);
  assert.ok(jobsOf(back, "production", now)[0].ready);
  assert.deepEqual(takeJob(back, "production", 0, now), ["frag", "frag"]);
  assert.equal(held(), 6);
});
test("A near throw gets a third to a half as far", () => {
  const open = (at, way, length) => Math.min(length, way.y < 0 ? at.y : Infinity);
  for (const pitch of [-0.3, 0, 0.3]) {
    const [far, near] = [false, true].map((near) => {
      const f = throwFrag(new Vector3(0, near ? 0.98 : 1.6, 0), new Vector3(0, pitch, -1), null, newFrag(), near);
      while (!stepFrag(f, 1 / 60, open));
      return -f.position.z;
    });
    assert.ok(near / far > 0.33 && near / far < 0.5, pitch + ": " + near / far);
  }
});
test("In the open a throw reaches about 15 to 30 meters", () => {
  const f = throwFrag(new Vector3(0, 1.6, 0), new Vector3(0, 0.15, -1));
  while (!stepFrag(f, 1 / 60, (at, way, length) => Math.min(length, way.y < 0 ? at.y : Infinity)));
  assert.ok(f.position.z < -15 && f.position.z > -30, String(f.position.z));
});
test("The blast kills up close, fades with distance and ends at its reach", () => {
  assert.equal(blastShare(0), 1);
  assert.equal(blastPower(reach), 0);
  assert.ok(blastPower(2.5) >= 100 && blastPower(3) < 100 && blastPower(5) > 30);
});
test("Plates take a part of the fragments and wear", () => {
  const bare = fresh(),
    guarded = fresh();
  guarded.bag.push("vest");
  equip(guarded, 0);
  const plates = items[guarded.worn.vest].hp;
  assert.equal(blast(bare, 80).damage, 80);
  assert.ok(bare.bleeding);
  const hit = blast(guarded, 80);
  assert.equal(hit.damage, 48);
  assert.equal(hit.slot, "vest");
  assert.ok(items[guarded.worn.vest].hp < plates);
});
test("A quick slot holds two grenades, treatment never uses one and old saves get the slot", () => {
  const p = fresh();
  const crate = ["frag~3"];
  assert.equal(quickMax(p), 4);
  assert.ok(transfer(p, crate, 0));
  assert.equal(p.frag, 2);
  assert.equal(quickRoom(p, "frag"), 0);
  assert.deepEqual(p.bag, ["frag"]);
  assert.ok(beginSupply(p, "frag").error);
  const old = starter();
  delete old.kit.frag;
  old.kit.quickSlots = ["bandage", "med", "armor"];
  const back = readProfile({ getItem: (key) => (key === profileKey ? JSON.stringify(old) : null) });
  assert.deepEqual(back.kit.quickSlots, ["bandage", "med", "armor", "frag"]);
  assert.equal(operator(back).frag, 0);
});
test("The energy drink lifts stamina and recovery for a while, then wears off", () => {
  const p = fresh();
  p.stamina = 0;
  p.exhausted = true;
  p.bag.push("energyDrink");
  assert.ok(use(p, "energyDrink", p.bag, 0));
  assert.equal(p.bag.length, 0);
  assert.equal(p.stamina, 140);
  assert.equal(p.exhausted, false);
  p.bag.push("energyDrink");
  assert.equal(supplyError(p, "energyDrink", p.bag, 0), "Still energized");
  p.stamina = 50;
  p.recovery = 0;
  staminaStep(p, 1, false);
  assert.equal(p.stamina, 50 + 22 * 1.5);
  for (let i = 0; i < 91; i++) tick(p, 1, 99);
  assert.equal(staminaMax(p), 100);
  p.stamina = 140;
  staminaStep(p, 1, false);
  assert.equal(p.stamina, 100);
});
