import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { blastPower, blastShare, fuse, reach, stepFrag, throwFrag } from "../src/frag.js";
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
  assert.ok(Math.abs(ends[0].f.position.z - ends[2].f.position.z) < 0.8);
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
