import test from "node:test";
import assert from "node:assert/strict";
import {
  arms,
  ammoPool,
  fresh,
  equipGun,
  hurt,
  protection,
  takeOff,
  equip,
  weight,
} from "../src/rules.js";
import {
  operator,
  readProfile,
  starter,
  kitOf,
  settle,
  deploy,
} from "../src/profile.js";
import { zoneDamage } from "../src/flight.js";
import {
  impulseState,
  impulse,
  recover,
  spreadRadius,
} from "../src/movement.js";
const deg = Math.PI / 180;
test("Bare and plated torso hit counts match the balance sheet", () => {
  for (const [index, gun] of arms.entries()) {
    for (const armor of [false, true]) {
      const b = fresh();
      if (armor) b.worn.vest = "vest";
      let n = 0,
        broken = 0;
      while (b.hp > 0 && n < 20) {
        if (hurt(b, zoneDamage(gun.power, "body", 10, index)).broken) broken++;
        n++;
      }
      assert.equal(
        n,
        [5, 6, 2, 4][index] + (armor ? Math.ceil(75 / gun.power) : 0),
      );
      assert.equal(broken, Number(armor));
    }
  }
});
test("A destroyed helmet fully absorbs the last impact, legs bypass the vest", () => {
  const b = fresh();
  b.worn = { helmet: "helmet", vest: "vest" };
  assert.equal(hurt(b, 66, "head").broken, true);
  assert.equal(b.hp, 100);
  hurt(b, zoneDamage(20, "head"), "head");
  hurt(b, zoneDamage(20, "legs"), "legs");
  assert.equal(b.hp, 44);
  assert.equal(protection(b), 75);
  hurt(b, 23);
  takeOff(b, "vest");
  const save = starter();
  save.kit = kitOf(b);
  const next = operator(readProfile({ getItem: () => JSON.stringify(save) }));
  equip(next, 0);
  assert.equal(protection(next), 52);
});
test("Distance curve hits each control point and Ridge stays flat", () => {
  for (const [m, d] of [
    [25, 100],
    [60, 70],
    [80, 60],
    [100, 50],
  ]) {
    assert.equal(zoneDamage(100, "body", m, 0), d);
    assert.equal(zoneDamage(90, "body", m, 2), 90);
  }
});
test("Spread cone, maximum bloom, recovery delay and ADS multipliers", () => {
  const g = arms[0],
    fx = impulseState();
  const radius = (speed = 0, ads = 0, low = 0, jump = false) =>
    spreadRadius(g, fx, speed, ads, low, jump) / deg;
  assert.equal(radius(), 0.5);
  assert.equal(radius(7), 0.9);
  assert.equal(radius(0, 0, 0, true), 1.25);
  assert.ok(Math.abs(radius(0, 1, 1) - 0.1225) < 1e-9);
  for (let i = 0; i < 30; i++) {
    impulse(fx, g.kick, 0, 0, 0.7, g);
    if (i === 1) assert.ok(radius() < 0.61);
  }
  assert.equal(radius(), 2.5);
  recover(fx, 0.25);
  assert.equal(radius(), 2.5);
  recover(fx, 0.1);
  assert.ok(Math.abs(radius() - 1.9) < 1e-8);
  recover(fx, 1);
  assert.equal(radius(), 0.5);
  assert.ok(
    Math.abs(spreadRadius(arms[2], fx, 0, 1, 0, false) / deg - 0.05) < 1e-8,
  );
});
test("Legacy empty hands get the starter pistol, rifles retain ammo and optics", () => {
  const save = starter();
  Object.assign(save.kit, {
    index: 3,
    sidearm: null,
    mods: [{}, {}, {}],
    issued: [false, false, false],
    ammo: [0, 0, 0],
  });
  const p = operator(readProfile({ getItem: () => JSON.stringify(save) }));
  assert.equal(p.index, 1);
  const items = ["ak+scope", "spark"];
  equipGun(p, items, 0);
  p.ammo[3] = 11;
  equipGun(p, items, 0);
  assert.equal(p.index, 0);
  assert.equal(ammoPool(0), 0);
  assert.ok(Number.isFinite(weight(p)));
  equipGun(p, items, 0);
  assert.equal(p.mods[3].optic, "scope");
  assert.equal(p.ammo[3], 11);
});
test("Experience is banked once when the raid ends", () => {
  const save = starter(),
    p = fresh();
  deploy(save);
  p.xp = 200;
  settle(save, p, true);
  settle(save, p, true);
  assert.equal(save.xp, 200);
});
