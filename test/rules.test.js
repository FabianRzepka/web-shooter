import test from "node:test";
import assert from "node:assert/strict";
import {
  arms,
  compatible,
  alertRadius,
  durability,
  staminaStep,
  capacity,
  mountsFor,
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
  med: 2,
  armor: 1,
  reserve: [120, 48, 15],
});
test("Quick supplies bypass pockets while magazines take space", () => {
  const p = fresh(),
    loot = ["core", "med", "energy"];
  assert.equal(transfer(p, loot, 0), true);
  transfer(p, loot, 0);
  transfer(p, loot, 0);
  assert.equal(transfer(p, loot, 0), false);
  // The magazine fills the free magazine slot instead of a pocket.
  assert.deepEqual(p.bag, ["core"]);
  assert.deepEqual(p.mags, ["energy"]);
  assert.equal(value(p), 40000);
  assert.equal(p.med, 3);
  assert.equal(p.reserve[0], 120);
});
test("A full bag and full pockets preserve the original item", () => {
  const p = fresh(),
    loot = ["reflex", "armor"];
  p.pockets = ["gear", "gear", "gear"];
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
  assert.equal(capacity(p), 24);
  assert.equal(protection(p), 78);
  p.bag = Array(7).fill("gear");
  assert.equal(takeOff(p, "pack"), false);
  assert.equal(takeOff(p, "pack", loot), false);
  assert.equal(p.worn.pack, "pack");
  p.bag.pop();
  assert.equal(takeOff(p, "pack", loot), true);
  assert.deepEqual(loot, ["pack"]);
  assert.equal(capacity(p), 6);
  hurt(p, 10);
  assert.equal(p.hp, 97);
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
  assert.equal(stats.kick, arms[0].kick * 0.96);
  assert.ok(Math.abs(stats.lift - 0.85 * 0.95) < 1e-12);
  assert.equal(stats.noise, 0.76);
  assert.equal(weapon(1, p.mods).zoom, 1.25);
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
  assert.equal(p.hp, 37);
  assert.equal(use(p, "med"), true);
  assert.equal(p.hp, 87);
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
  p.worn.pack = "scout";
  const loot = ["helmet", "helmet", "vest"];
  equip(p, 0, loot);
  equip(p, 1, loot);
  hurt(p, 10);
  assert.equal(durability(p), 100);
  assert.equal(hurt(p, 16, "head").damage, 22);
  assert.equal(protection(p, "head"), 57);
  assert.equal(p.hp, 75);
  takeOff(p, "helmet");
  equip(p, 0, loot);
  assert.equal(durability(p), 100);
  equip(p, 0);
  assert.equal(durability(p), 76);
  assert.deepEqual(p.bag, ["helmet"]);
  for (const hp of [39, 21, 3, 0]) {
    const event = hurt(p, 16, "head");
    assert.equal(event.broken, hp === 0);
    assert.equal(protection(p, "head"), hp);
  }
  assert.deepEqual(hurt(p, 20, "head"), { damage: 40, broken: false });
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
  assert.equal(weapon(2, p.mods).capacity, 3);
  assert.equal(weapon(2, p.mods).zoom, 3.5);
  assert.equal(equip(p, 0), false);
  assert.equal(equip(p, 1), false);
  p.bag.push("comp", "quickBolt", "silencer");
  assert.equal(equip(p, 2), false);
  assert.equal(equip(p, 4), true);
  assert.equal(equip(p, 3), true);
  assert.deepEqual(p.bag, ["scope", "grip", "comp"]);
  assert.equal(p.mods[1].optic, "reflex");
  assert.deepEqual(p.mods[2], { muzzle: "silencer", bolt: "quickBolt" });
  assert.deepEqual(mountsFor(2), ["optic", "muzzle", "bolt", "module"]);
  for (const i of [0, 1, 3]) assert.ok(!mountsFor(i).includes("bolt"));
});

test("Scout and Field packs swap without stranding cargo", () => {
  const p = fresh(),
    loot = ["scout", "pack"];
  assert.ok(equip(p, 0, loot));
  assert.equal(capacity(p), 12);
  assert.ok(equip(p, 0, loot));
  assert.equal(capacity(p), 24);
  p.bag = Array(13).fill("gear");
  assert.equal(equip(p, 0, loot), false);
  assert.equal(p.worn.pack, "pack");
  assert.deepEqual(loot, ["scout"]);
  p.bag.pop();
  assert.ok(equip(p, 0, loot));
  assert.equal(capacity(p), 12);
});

test("Phantom trades aim speed for stealth on every firearm", () => {
  for (const [i] of arms.entries()) {
    assert.ok(compatible(i, "phantom"));
    const echo = weapon(i, { [i]: { muzzle: "silencer" } });
    const phantom = weapon(i, { [i]: { muzzle: "phantom" } });
    assert.equal(alertRadius(echo), 24.32);
    assert.equal(alertRadius(phantom), 17.92);
    assert.equal(phantom.lift, weapon(i, { [i]: {} }).lift * 0.93);
    assert.equal(phantom.drift, echo.drift * 0.95);
    assert.ok(phantom.adsSpeed < echo.adsSpeed);
    if (compatible(i, "angle")) {
      const combo = weapon(i, { [i]: { muzzle: "phantom", grip: "angle" } });
      const brake = weapon(i, { [i]: { muzzle: "comp" } });
      assert.equal(combo.drift, 0.8075);
      assert.ok(combo.drift > brake.drift);
    }
  }
});
