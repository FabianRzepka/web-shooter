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
  assert.equal(p.hp, 78);
  assert.equal(p.bleeding, false);
});

test("Quick items swap positions and retain their binding after a lost raid", () => {
  const p = fresh(),
    account = starter();
  assert.ok(assignQuick(p, "bandage~2", "med"));
  assert.ok(assignQuick(p, "armor", "med"));
  assert.equal(assignQuick(p, "repair", "armor"), false);
  account.kit = kitOf(p);
  deploy(account);
  settle(account, p, false);
  assert.deepEqual(operator(account).quickSlots, ["bandage", "med", "armor"]);
  assert.deepEqual(fresh().quickSlots, ["med", "armor", "bandage"]);
});

test("Repair kit needs two cells and is spent only after repairing a worn helmet", () => {
  const p = fresh();
  p.bag = ["coin", "gear", "med", "armor", "pulse"];
  assert.equal(transfer(p, ["repair"], 0), false);
  p.bag.pop();
  assert.ok(transfer(p, ["repair"], 0));
  assert.equal(width("repair"), 2);
  p.cells = ["coin", null, "gear", "med", null, "armor"];
  assert.deepEqual(
    arrange(p).filter((x) => x === 4),
    [4, 4],
  );
  assert.ok(beginSupply(p, "repair", p.bag, 4).error);
  p.worn.helmet = "heavyHelmet";
  assert.ok(beginSupply(p, "repair", p.bag, 4).error);
  hurt(p, 10, "head");
  const action = beginSupply(p, "repair", p.bag, 4);
  assert.equal(tickSupply(p, action, 3), "active");
  assert.equal(p.bag.length, 5);
  assert.equal(tickSupply(p, action, 1), "complete");
  assert.equal(p.bag.length, 4);
  assert.equal(p.worn.helmet, "heavyHelmet");
});
