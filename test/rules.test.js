import test from "node:test";
import assert from "node:assert/strict";
import {
  arms,
  capacity,
  equip,
  exit,
  fresh,
  hurt,
  tick,
  transfer,
  use,
  value,
  weapon,
} from "../src/rules.js";

test("Loot is transferred once and supplies use no bag slots", () => {
  const p = fresh(),
    loot = ["core", "med", "energy"];
  assert.equal(transfer(p, loot, 0), true);
  transfer(p, loot, 0);
  transfer(p, loot, 0);
  assert.equal(transfer(p, loot, 0), false);
  assert.deepEqual(p.bag, ["core"]);
  assert.equal(value(p), 400);
  assert.equal(p.med, 3);
  assert.equal(p.reserve[0], 150);
});
test("A full bag preserves the original item", () => {
  const p = fresh(),
    loot = ["prism", "armor"];
  p.bag = Array(capacity).fill("gear");
  assert.equal(transfer(p, loot, 0), false);
  assert.equal(transfer(p, loot, 1), true);
  assert.deepEqual(loot, ["prism"]);
});
test("Modules affect only the selected weapon and do not stack in the same slot", () => {
  const p = fresh();
  p.bag = ["prism", "flux", "prism"];
  equip(p, 0);
  equip(p, 0);
  equip(p, 0);
  assert.equal(weapon(0, p.mods).spread, arms[0].spread * 0.65);
  assert.equal(weapon(0, p.mods).load, arms[0].load * 0.8);
  assert.equal(weapon(1, p.mods).load, arms[1].load);
  assert.deepEqual(p.bag, ["prism"]);
  assert.deepEqual(fresh().mods, [{}, {}]);
});
test("Healing at full health does not consume an item", () => {
  const p = fresh();
  assert.equal(use(p, "med"), false);
  assert.equal(p.med, 2);
  hurt(p, 63);
  assert.equal(p.hp, 87);
  assert.equal(p.shield, 0);
  assert.equal(use(p, "med"), true);
  assert.equal(p.hp, 100);
  assert.equal(p.med, 1);
});
test("Leaving the zone resets the extraction countdown", () => {
  const p = fresh();
  assert.equal(tick(p, 3.8, exit.r), "play");
  tick(p, 0.01, exit.r + 0.01);
  assert.equal(p.escape, 0);
  assert.equal(tick(p, 3, 1), "play");
  assert.equal(tick(p, 1, 1), "won");
});
test("Timeout and defeat cancel extraction", () => {
  const p = fresh();
  p.time = 4;
  assert.equal(tick(p, 4, 0), "timeout");
  const q = fresh();
  hurt(q, 185);
  assert.equal(tick(q, 4, 0), "lost");
});
