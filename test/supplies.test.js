import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  hurt,
  tick,
  assignQuick,
  transfer,
  use,
  width,
  items,
  sellPrice,
} from "../src/rules.js";
import {
  arrange,
  starter,
  kitOf,
  operator,
  settle,
  deploy,
} from "../src/profile.js";
import { beginSupply, tickSupply } from "../src/supplies.js";
import { patrolKit } from "../src/loot.js";

test("Only a rapid damaging burst causes bleeding from ordinary rounds", () => {
  const p = fresh();
  hurt(p, 22);
  tick(p, 4.1, 100);
  p.worn.vest = "basicVest";
  hurt(p, 9);
  delete p.worn.vest;
  hurt(p, 8);
  hurt(p, 8);
  assert.equal(p.bleeding, false);
  tick(p, 2, 100);
  hurt(p, 8);
  assert.equal(p.bleeding, true);
  const hp = p.hp;
  hurt(p, 7);
  tick(p, 2.5, 100);
  assert.equal(p.hp, hp - 9);
  p.hp = 1;
  assert.equal(tick(p, 0.5, 100), "lost");
});

test("Ridge hits cause bleeding on legs and chest, including through plates", () => {
  const { carried } = patrolKit(2, true, () => 0);
  assert.ok(items[carried[0]]);
  assert.ok(carried.includes("ridge"));
  for (const zone of ["body", "legs", "head"]) {
    const p = fresh();
    p.worn = { helmet: "heavyHelmet", vest: "vest" };
    hurt(p, 90, zone, 2);
    assert.equal(p.bleeding, zone !== "head");
  }
});

test("Only completed bandaging stops blood loss and clears the burst", () => {
  const p = fresh();
  transfer(p, ["bandage"], 0);
  assert.ok(beginSupply(p, "bandage").error);
  hurt(p, 72, "legs", 2);
  p.med = 1;
  use(p, "med");
  assert.ok(p.bleeding);
  const action = beginSupply(p, "bandage");
  assert.equal(tickSupply(p, action, 1), "active");
  assert.equal(p.bandage, 1);
  assert.equal(tickSupply(p, action, 1), "complete");
  assert.equal(p.bandage, 0);
  tick(p, 5, 100);
  assert.equal(p.hp, 98);
  assert.equal(p.bleeding, false);
});

test("Bandages heal minor injuries and stop bleeding even at full health", () => {
  const p = fresh();
  p.bandage = 3;
  p.hp = 70;
  assert.ok(use(p, "bandage"));
  assert.equal(p.hp, 90);
  assert.ok(use(p, "bandage"));
  assert.equal(p.hp, 100);
  assert.equal(use(p, "bandage"), false);
  p.bleeding = true;
  assert.ok(use(p, "bandage"));
  assert.equal(p.bleeding, false);
  assert.equal(p.hp, 100);
});

test("Quick items swap positions and retain their binding after a lost raid", () => {
  const p = fresh(),
    account = starter();
  assert.ok(assignQuick(p, "bandage~2", "med"));
  assert.ok(assignQuick(p, "armor", "med"));
  assert.equal(assignQuick(p, "watch", "armor"), false);
  account.kit = kitOf(p);
  deploy(account);
  settle(account, p, false);
  assert.deepEqual(operator(account).quickSlots, ["bandage", "med", "armor", "frag"]);
  assert.deepEqual(fresh().quickSlots, ["med", "armor", "bandage", "frag"]);
});

test("Repair kit needs two cells and is spent only after repairing a worn helmet", () => {
  const p = fresh();
  // With every quick slot in use the kit goes to the backpack.
  Object.assign(p, { med: 1, armor: 1, bandage: 1, frag: 1 });
  p.bag = ["coin", "gear", "bandage", "armor", "pulse"];
  assert.equal(transfer(p, ["repair"], 0), false);
  p.bag.pop();
  assert.ok(transfer(p, ["repair"], 0));
  assert.equal(width("repair"), 2);
  p.cells = ["coin", null, "gear", "bandage", null, "armor"];
  assert.deepEqual(
    arrange(p).filter((x) => x === 4),
    [4, 4],
  );
  assert.ok(beginSupply(p, "repair", p.bag, 4).error);
  p.worn.helmet = "heavyHelmet";
  assert.ok(beginSupply(p, "repair", p.bag, 4).error);
  hurt(p, 10, "head");
  const action = beginSupply(p, "repair", p.bag, 4);
  assert.equal(tickSupply(p, action, 5), "active");
  assert.equal(p.bag.length, 5);
  assert.equal(tickSupply(p, action, 1), "complete");
  assert.equal(p.bag.length, 4);
  assert.equal(p.worn.helmet, "heavyHelmet");
});

test("Quick-use slots hold at most four units, the rest goes to the backpack", async () => {
  const { quickLimit } = await import("../src/rules.js");
  assert.equal(quickLimit, 4);
  const p = fresh(),
    loot = ["med~5", "med~3"];
  assert.equal(transfer(p, loot, 0), true);
  assert.equal(p.med, 4);
  assert.deepEqual(p.bag, ["med"]);
  assert.equal(transfer(p, loot, 0), true);
  assert.equal(p.med, 4);
  assert.deepEqual(p.bag, ["med~4"]);
  assert.deepEqual(loot, []);
  // From the backpack only free room is filled; nothing moves when full.
  assert.equal(transfer(p, p.bag, 0), false);
  p.med = 1;
  assert.equal(transfer(p, p.bag, 0), true);
  assert.equal(p.med, 4);
  assert.deepEqual(p.bag, ["med"]);
});

test("A full quick slot and full backpack leave supplies in the container", () => {
  const p = fresh(),
    loot = ["bandage~2"];
  p.bandage = 3;
  p.bag = Array(6).fill("gear");
  assert.equal(transfer(p, loot, 0), true);
  assert.equal(p.bandage, 4);
  assert.deepEqual(loot, ["bandage"]);
  assert.equal(transfer(p, loot, 0), false);
  assert.deepEqual(loot, ["bandage"]);
});

test("Old saves with oversized quick stacks move the surplus to the stash", async () => {
  const { readProfile, profileKey } = await import("../src/profile.js");
  const account = starter(1000);
  account.kit.med = 12;
  account.kit.armor = 4;
  const store = new Map([[profileKey, JSON.stringify(account)]]);
  const loaded = readProfile({ getItem: (k) => store.get(k) ?? null });
  assert.equal(loaded.kit.med, 4);
  assert.equal(loaded.kit.armor, 4);
  assert.deepEqual(loaded.stash, ["med~5", "med~3"]);
});

test("Antibiotics heal and stop bleeding from the backpack", () => {
  const p = fresh();
  p.hp = 40;
  p.bleeding = true;
  p.bag.push("antibiotics");
  assert.ok(beginSupply(p, "antibiotics", p.bag, 1).error);
  const action = beginSupply(p, "antibiotics", p.bag, 0);
  assert.equal(tickSupply(p, action, action.duration, null), "complete");
  assert.deepEqual([p.hp, p.bleeding, p.bag.length], [75, false, 0]);
  // They stay a mission item with a sale value, and a healthy operator keeps them.
  p.hp = 100;
  p.bag.push("antibiotics");
  assert.equal(beginSupply(p, "antibiotics", p.bag, 0).error, "Health full");
  assert.equal(sellPrice("antibiotics"), 5000);
});
test("A surgical kit restores full health and stops bleeding", () => {
  const p = fresh();
  Object.assign(p, { hp: 12, bleeding: true });
  p.bag.push("surgicalKit");
  const action = beginSupply(p, "surgicalKit", p.bag, 0);
  assert.equal(action.duration, 5);
  assert.equal(tickSupply(p, action, 4.9), "active");
  assert.equal(tickSupply(p, action, 0.2), "complete");
  assert.deepEqual([p.hp, p.bleeding, p.bag.length], [100, false, 0]);
});
