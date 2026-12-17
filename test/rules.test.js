import test from "node:test";
import assert from "node:assert/strict";
import {
  arms,
  durability,
  staminaStep,
  capacity,
  takeOff,
  protection,
  equip,
  exit,
  fresh as empty,
  hurt,
  tick,
  transfer,
  use,
  value,
  weapon,
} from "../src/rules.js";

const fresh = () => ({
  ...empty(),
  index: 0,
  primary: 0,
  shield: 50,
  med: 2,
  armor: 1,
  reserve: [120, 48, 15],
});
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
  assert.equal(protection(p), 75);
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
  assert.equal(p.hp, 100);
  assert.equal(protection(p), 65);
});
test("Attachments are isolated per weapon and swapping keeps the old item", () => {
  const p = fresh();
  p.bag = ["reflex", "scope", "grip", "silencer"];
  for (let i = 0; i < 2; i++) equip(p, 0);
  equip(p, 1);
  equip(p, 1);
  assert.deepEqual(p.bag, ["reflex"]);
  const stats = weapon(0, p.mods);
  assert.equal(stats.zoom, 2);
  assert.equal(stats.kick, arms[0].kick * 0.88);
  assert.equal(stats.noise, 0.76);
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
test("Helmet wear survives removal and swaps, with one break event when depleted", () => {
  const p = fresh();
  const loot = ["helmet", "helmet", "vest"];
  equip(p, 0, loot);
  equip(p, 1, loot);
  assert.equal(hurt(p, 10).damage, 10);
  assert.equal(durability(p), 100);
  assert.equal(hurt(p, 20, "head").damage, 20);
  assert.equal(durability(p), 60);
  assert.equal(p.shield, 50);
  takeOff(p, "helmet");
  equip(p, 0, loot);
  assert.equal(durability(p), 100);
  equip(p, 0);
  assert.equal(durability(p), 60);
  assert.deepEqual(p.bag, ["helmet"]);
  for (const remaining of [20, 0]) {
    const event = hurt(p, 20, "head");
    assert.equal(event.broken, remaining === 0);
    assert.equal(event.damage, remaining ? 20 : 10);
    assert.equal(durability(p), remaining);
  }
  assert.deepEqual(hurt(p, 20, "head"), { damage: 20, broken: false });
  assert.ok(!p.worn.helmet);
});
test("Sprint exhaustion has a recovery delay and cannot flicker on and off", () => {
  for (const fps of [30, 60, 144]) {
    const p = fresh();
    for (let i = 0; i < fps * 6.28; i++) staminaStep(p, 1 / fps, true);
    assert.equal(p.stamina, 0);
    assert.equal(staminaStep(p, 0.8, true), false);
    assert.equal(p.stamina, 0);
    assert.equal(staminaStep(p, 1, true), false);
    assert.ok(p.stamina > 0 && p.stamina < 30);
    assert.equal(staminaStep(p, 0.8, true), false);
    assert.equal(staminaStep(p, 0.01, true), true);
    staminaStep(p, 8, false);
    assert.equal(p.stamina, 100);
  }
});
test("Single-shot and pistol profiles reject incompatible items without losing them", () => {
  const p = fresh();
  p.bag = ["scope", "grip", "reflex"];
  p.index = 1;
  assert.equal(equip(p, 1), false);
  assert.equal(equip(p, 0), false);
  assert.equal(equip(p, 2), true);
  p.index = 2;
  assert.equal(weapon(2, p.mods).capacity, 1);
  assert.equal(weapon(2, p.mods).zoom, 3.5);
  assert.equal(equip(p, 0), false);
  assert.equal(equip(p, 1), true);
  assert.deepEqual(p.bag, ["scope"]);
  assert.equal(p.mods[1].optic, "reflex");
  assert.equal(p.mods[2].grip, "grip");
});
