import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceSearch,
  beginSearch,
  resetSearch,
  searchTime,
  searching,
  stocked,
} from "../src/loot.js";
import { layout } from "../src/profile.js";

test("First open hides contents and uncovers them one by one", () => {
  const c = { loot: ["bandage", "vest", "coin"] };
  assert.equal(beginSearch(c), true);
  assert.deepEqual(c.loot, []);
  assert.ok(searching(c) && stocked(c));
  // Not enough time for the first item yet.
  assert.equal(advanceSearch(c, searchTime("bandage") - 0.01), 0);
  assert.deepEqual(c.loot, []);
  assert.equal(advanceSearch(c, 0.02), 1);
  assert.deepEqual(c.loot, ["bandage"]);
  // Taken items stay taken; the rest keeps coming in order.
  c.loot.splice(0, 1);
  assert.equal(advanceSearch(c, 60), 2);
  assert.deepEqual(c.loot, ["vest", "coin"]);
  assert.equal(searching(c), false);
});

test("Already searched containers open instantly", () => {
  const c = { loot: ["bandage"] };
  beginSearch(c);
  advanceSearch(c, 60);
  c.loot.push("med");
  assert.equal(beginSearch(c), false);
  assert.deepEqual(c.loot, ["bandage", "med"]);
  resetSearch(c);
  assert.equal(beginSearch(c), true);
});

test("Armour takes longer to find than small supplies", () => {
  assert.ok(searchTime("vest") > searchTime("bandage"));
  assert.ok(searchTime("energy") < searchTime("bandage"));
  assert.ok(searchTime("kite") < searchTime("ak"));
  assert.ok(searchTime("energy") >= 0.3 && searchTime("ak") <= 2.5);
  const c = { loot: [] };
  assert.equal(beginSearch(c), false);
  assert.equal(stocked(c), false);
});

test("Cells held for the item being searched stay free", () => {
  const slots = layout(["energy", "med", "bandage"], 6, [], {
    cell: 1,
    id: "repair",
  });
  assert.deepEqual(slots.slice(1, 3), [-2, -2]);
  assert.deepEqual([...new Set(slots.filter((v) => v >= 0))].sort(), [0, 1, 2]);
});
