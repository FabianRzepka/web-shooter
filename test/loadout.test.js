import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  equipGun,
  stowGun,
  weight,
  FISTS,
  toggleHands,
  compatible,
  swapMod,
} from "../src/rules.js";
import {
  starter,
  operator,
  deploy,
  settle,
  kitOf,
  readProfile,
} from "../src/profile.js";

test("A new operator gets just the pistol, one magazine and no reserve", () => {
  const a = starter(),
    p = operator(a);
  assert.equal(p.index, 1);
  assert.equal(compatible(p.index, "grip"), false);
  assert.deepEqual(a.stash, []);
  assert.deepEqual(p.ammo, [0, 12, 0, 0, 0]);
  assert.deepEqual(p.reserve, [0, 0, 0, 0]);
  assert.deepEqual(p.worn, {});
  assert.deepEqual(p.bag, []);
  assert.equal(p.armor, 0);
  assert.equal(p.primary, null);
  assert.equal(p.sidearm, 1);
});
test("A primary exchange returns the old gun and mods without cloning ammo", () => {
  const p = fresh(),
    loot = ["spark", "summit", "kite"];
  p.worn.pack = "scout";
  equipGun(p, loot, 0);
  p.mods[0].optic = "reflex";
  p.ammo[0] = 7;
  equipGun(p, loot, 0);
  assert.deepEqual(loot, ["spark+reflex", "kite"]);
  assert.deepEqual(p.mods[0], {});
  equipGun(p, loot, 1);
  assert.equal(p.sidearm, 1);
  assert.equal(p.primary, 2);
  equipGun(p, loot, 0);
  assert.equal(p.ammo[0], 7);
  assert.equal(stowGun(p, "primary", p.bag), true);
  assert.equal(p.index, 1);
  stowGun(p, "sidearm", p.bag);
  assert.equal(p.index, FISTS);
});
test("A full bag can swap an attached weapon without taking extra space", () => {
  const p = fresh();
  p.worn.pack = "scout";
  equipGun(p, ["spark"], 0);
  p.mods[0].grip = "grip";
  p.bag = ["summit", "gear", "gear", "gear"];
  assert.ok(equipGun(p, p.bag, 0));
  assert.equal(p.bag[0], "spark+grip");
});
test("The hands key puts a gun away and brings the same one back", () => {
  const p = fresh();
  assert.equal(toggleHands(p), FISTS);
  equipGun(p, ["spark", "kite"], 0);
  equipGun(p, ["kite"], 0);
  assert.equal(p.index, 1);
  assert.equal(toggleHands(p), FISTS);
  p.index = FISTS;
  assert.equal(toggleHands(p, 1), 1);
  assert.equal(toggleHands(p, 0), 0);
  // The remembered gun may have been stowed or replaced in the meantime.
  assert.equal(toggleHands(p, 3), 0);
  p.sidearm = null;
  assert.equal(toggleHands(p, 1), 0);
});
test("Extracting with bare hands keeps the carried gun selected", () => {
  const a = starter(),
    p = operator(a);
  equipGun(p, ["kite"], 0);
  p.index = FISTS;
  a.kit = kitOf(p);
  deploy(a);
  settle(a, p, true);
  assert.equal(a.kit.index, 1);
});
test("Death resets weapons, extraction retains remaining rounds", () => {
  const a = starter(),
    p = operator(a);
  equipGun(p, ["kite"], 0);
  p.ammo[1] = 5;
  a.kit = kitOf(p);
  deploy(a);
  settle(a, p, true);
  const restored = operator(readProfile({ getItem: () => JSON.stringify(a) }));
  assert.equal(restored.ammo[1], 5);
  deploy(a);
  settle(a, restored, false);
  assert.equal(operator(a).index, 1);
  assert.equal(operator(a).ammo[1], 12);
});

test("Equipped weapons move to the requested lane without losing attachments", async () => {
  const { moveItem, arrange } = await import("../src/profile.js");
  const p = fresh();
  p.worn.pack = "scout";
  equipGun(p, ["spark"], 0);
  p.mods[0].optic = "reflex";
  const from = { act: "gun", slot: "primary", item: "spark" };
  assert.ok(moveItem(p, null, from, { drop: "bag", cell: 4 }));
  assert.deepEqual(arrange(p).slice(3), [0, 0, 0, -1, -1, -1, 0, 0, 0]);
  assert.deepEqual(p.bag, ["spark+reflex"]);
  assert.equal(p.index, FISTS);
});

test("Same-model variants keep their own mods and weight across storage and reload", () => {
  const a = starter(),
    p = operator(a);
  a.stash = ["spark", "spark+scope+grip", "kite"];
  p.worn.pack = "scout";
  equipGun(p, a.stash, 0);
  p.mods[0].optic = "reflex";
  const before = weight(p);
  stowGun(p, "primary", p.bag);
  assert.ok(Math.abs(weight(p) - before) < 1e-9);
  deploy(a);
  settle(a, p, true);
  const restored = readProfile({ getItem: () => JSON.stringify(a) });
  const kit = operator(restored),
    list = restored.stash;
  equipGun(kit, list, 0);
  assert.deepEqual(kit.mods[0], { optic: "scope", grip: "grip" });
  equipGun(kit, list, 1);
  assert.deepEqual(kit.mods[0], { optic: "reflex" });
  assert.equal(list[1], "spark+scope+grip");
  equipGun(kit, list, 0);
  assert.ok(swapMod(kit, 0, 1, "optic"));
  assert.equal(kit.mods[1].optic, "reflex");
});
