import test from "node:test";
import assert from "node:assert/strict";
import {
  assignQuick, bindQuick, bleedCure, fragsAtHand, fresh, knifePace, items, placeQuick,
  sprintPace, takeFrag, transfer, use, weight,
} from "../src/rules.js";
import { cargoAction, deploy, kitOf, moveItem, operator, profileKey, readProfile, saveText, settle, starter } from "../src/profile.js";

const read = (text) => readProfile({ getItem: (key) => (key === profileKey ? text : null) });

test("Any quick use item takes over a slot and what was there goes to the backpack", () => {
  const p = fresh();
  p.armor = 3;
  p.bag.push("energyDrink");
  assert.ok(placeQuick(p, p.bag, 0, "armor"));
  assert.deepEqual(p.quickSlots, ["med", "energyDrink", "bandage", "frag"]);
  assert.deepEqual([p.energyDrink, p.armor], [1, 0]);
  assert.deepEqual(p.bag, ["armor~3"]);
  // Plates have no slot now. While every slot is in use, found ones go to the backpack.
  Object.assign(p, { med: 1, bandage: 1, frag: 1 });
  assert.ok(transfer(p, ["armor"], 0));
  assert.deepEqual([p.armor, p.bag], [0, ["armor~4"]]);
  // The slot fills up to two and is used from its key.
  const loot = ["energyDrink", "energyDrink"];
  assert.ok(transfer(p, loot, 0) && transfer(p, loot, 0));
  assert.equal(p.energyDrink, 2);
  assert.ok(p.bag.includes("energyDrink"));
  assert.ok(use(p, "energyDrink"));
  assert.equal(p.energyDrink, 1);
  assert.equal(placeQuick(p, ["watch"], 0, "med"), false);
});

test("A found supply without a slot takes over an empty one, the last first", () => {
  const p = fresh();
  p.med = 1;
  const loot = ["energyDrink", "antibiotics", "energyDrink", "frag", "surgicalKit"];
  while (loot.length) assert.ok(transfer(p, loot, 0));
  assert.deepEqual(p.quickSlots, ["med", "frag", "antibiotics", "energyDrink"]);
  assert.deepEqual([p.energyDrink, p.antibiotics, p.frag], [2, 1, 1]);
  assert.deepEqual(p.bag, ["surgicalKit"]);
  // Used up, the slot is free again and its own type comes back to it.
  p.frag = 0;
  assert.ok(transfer(p, ["frag"], 0));
  assert.deepEqual(p.quickSlots, ["med", "frag", "antibiotics", "energyDrink"]);
});

test("A choice from the menu can take from the stash", () => {
  const p = fresh(),
    stash = ["med~3", "gear"];
  p.bag = ["med"];
  assert.ok(bindQuick(p, "med", "frag", [stash, p.bag], [stash]));
  assert.deepEqual([p.quickSlots[3], p.med, p.bag, stash], ["med", 4, [], ["gear"]]);
});

test("A slot changes hands even with a full backpack, or nothing moves", () => {
  const p = fresh();
  p.bandage = 2;
  p.bag.push(...Array(5).fill("watch"), "antibiotics");
  assert.ok(placeQuick(p, p.bag, 5, "bandage"));
  assert.deepEqual(p.bag, [...Array(5).fill("watch"), "bandage~2"]);
  p.med = 4;
  const before = JSON.stringify(p);
  const chest = ["energyDrink"];
  assert.equal(placeQuick(p, chest, 0, "med"), false);
  assert.equal(JSON.stringify(p), before);
  assert.deepEqual(chest, ["energyDrink"]);
  // An open container takes what the backpack cannot.
  assert.ok(placeQuick(p, chest, 0, "med", [p.bag, chest]));
  assert.deepEqual(chest, ["med~4"]);
});

test("Choosing a type from the menu fills the slot from the backpack and the pockets", () => {
  const p = fresh();
  p.bag.push("antibiotics", "watch");
  p.pockets.push("antibiotics");
  assert.ok(bindQuick(p, "antibiotics", "med"));
  assert.deepEqual([p.antibiotics, p.bag, p.pockets], [2, ["watch"], []]);
  // A type that has a slot changes places.
  assert.ok(bindQuick(p, "frag", "antibiotics"));
  assert.deepEqual(p.quickSlots, ["frag", "armor", "bandage", "antibiotics"]);
  assert.equal(p.antibiotics, 2);
});

test("Items without stacks leave a slot one at a time and keep their weight", () => {
  const p = fresh();
  p.bag.push("surgicalKit", "surgicalKit");
  const kg = weight(p);
  bindQuick(p, "surgicalKit", "med");
  assert.ok(Math.abs(weight(p) - kg) < 1e-9);
  const from = { act: "quick", quick: "surgicalKit", item: "surgicalKit" };
  assert.ok(moveItem(p, null, from, { drop: "bag", cell: 0 }));
  assert.deepEqual([p.surgicalKit, p.bag], [1, ["surgicalKit"]]);
  const chest = { loot: [] };
  assert.ok(cargoAction(p, chest, "fast", from));
  assert.deepEqual([p.surgicalKit, chest.loot], [0, ["surgicalKit"]]);
});

test("A repair kit works from its slot", () => {
  const p = fresh();
  p.bag.push("repair");
  bindQuick(p, "repair", "armor");
  p.worn.helmet = "helmetHP20";
  assert.ok(use(p, "repair"));
  assert.deepEqual([p.repair, p.worn.helmet], [0, "helmet"]);
  assert.equal(use(p, "repair"), false);
});

test("G finds grenades in any slot, and in the backpack without one", () => {
  const p = fresh();
  p.frag = 2;
  assert.ok(assignQuick(p, "frag", "med"));
  assert.ok(takeFrag(p));
  assert.equal(fragsAtHand(p), 1);
  p.bag.push("energyDrink");
  assert.ok(placeQuick(p, p.bag, 0, "frag"));
  assert.deepEqual([p.frag, p.bag], [0, ["frag"]]);
  assert.equal(fragsAtHand(p), 1);
  assert.ok(takeFrag(p));
  assert.equal(takeFrag(p), false);
});

test("The bleeding hint names what is at hand", () => {
  const p = fresh();
  assert.equal(bleedCure(p), null);
  p.med = 1;
  assert.equal(bleedCure(p), null);
  p.bag.push("antibiotics");
  bindQuick(p, "antibiotics", "frag");
  assert.equal(bleedCure(p), "antibiotics");
  p.bandage = 1;
  assert.equal(bleedCure(p), "bandage");
});

test("The slots outlive a save and a lost raid", () => {
  const account = starter(),
    p = operator(account);
  p.bag.push("energyDrink", "energyDrink");
  bindQuick(p, "energyDrink", "armor");
  account.kit = kitOf(p);
  const back = read(saveText(account));
  assert.deepEqual(back.kit.quickSlots, ["med", "energyDrink", "bandage", "frag"]);
  assert.equal(back.kit.energyDrink, 2);
  assert.equal(back.aside, undefined);
  assert.equal(read(saveText(back)).kit.energyDrink, 2, "saving again doubles nothing");
  const q = operator(back);
  deploy(back);
  settle(back, q, false);
  assert.equal(operator(back).energyDrink, 0);
  assert.deepEqual(operator(back).quickSlots, ["med", "energyDrink", "bandage", "frag"]);
});

test("An older build finds supplies of the new slots in `aside`, never only in the kit", () => {
  const account = starter();
  bindQuick(account.kit, "antibiotics", "med");
  account.kit.antibiotics = 2;
  const saved = JSON.parse(saveText(account));
  assert.deepEqual(saved.aside, ["antibiotics", "antibiotics"]);
  assert.equal(saved.kit.antibiotics, undefined);
  // The older build moves them to the stash, forgets `aside` and brings back its slots.
  saved.stash.push(...saved.aside);
  delete saved.aside;
  saved.kit.quickSlots = ["armor", "bandage", "frag", "med"];
  const back = read(JSON.stringify(saved));
  assert.equal(back.kit.antibiotics ?? 0, 0);
  assert.equal(back.stash.filter((id) => id === "antibiotics").length, 2);
});

test("Only a sprint with the knife in hand is faster", () => {
  const p = fresh();
  assert.equal(sprintPace(p), 1);
  p.worn.melee = "knife";
  assert.ok(items.knife.melee);
  assert.equal(sprintPace(p), knifePace);
  p.index = 0;
  assert.equal(sprintPace(p), 1);
});
