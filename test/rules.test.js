import test from "node:test";
import assert from "node:assert/strict";
import {
  arms,
  capacity,
  takeOff,
  protection,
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
    loot = ["reflex", "armor"];
  p.bag = Array(capacity(p)).fill("gear");
  assert.equal(transfer(p, loot, 0), false);
  assert.equal(transfer(p, loot, 1), true);
  assert.deepEqual(loot, ["reflex"]);
});
test("An empty kit uses pockets, a full pack cannot be taken off", () => {
  const p = fresh(),
    loot = ["helmet", "vest", "pack"];
  assert.deepEqual(p.worn, {});
  assert.equal(capacity(p), 6);
  for (let i = 0; i < 3; i++) assert.equal(equip(p, 0, loot), true);
  assert.equal(capacity(p), 12);
  assert.equal(protection(p), 30);
  p.bag = Array(7).fill("gear");
  assert.equal(takeOff(p, "pack"), false);
  assert.equal(takeOff(p, "pack", loot), false);
  assert.equal(p.worn.pack, "pack");
  p.bag.pop();
  assert.equal(takeOff(p, "pack", loot), true);
  assert.deepEqual(loot, ["pack"]);
  assert.equal(capacity(p), 6);
  p.shield = 0;
  hurt(p, 10);
  assert.equal(p.hp, 93);
});
test("Attachments are isolated per weapon and swapping keeps the old item", () => {
  const p = fresh();
  p.bag = ["reflex", "scope", "grip", "silencer"];
  for (let i = 0; i < 2; i++) equip(p, 0);
  equip(p, 1);
  equip(p, 1);
  assert.deepEqual(p.bag, ["reflex"]);
  const stats = weapon(0, p.mods);
  assert.equal(stats.zoom, 2.5);
  assert.equal(stats.kick, arms[0].kick * 0.7);
  assert.equal(stats.noise, 0.4);
  assert.equal(weapon(1, p.mods).zoom, 1.44);
  assert.equal(takeOff(p, "grip"), true);
  assert.equal(weapon(0, p.mods).kick, arms[0].kick);
  assert.equal(takeOff(p, "grip"), false);
  assert.deepEqual(p.bag, ["reflex", "grip"]);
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
