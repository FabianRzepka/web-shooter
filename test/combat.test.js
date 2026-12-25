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
  weapon,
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
        if (
          hurt(b, zoneDamage(gun.power, "body", 10, index), "body", index)
            .broken
        )
          broken++;
        n++;
      }
      assert.equal(n, (armor ? [10, 12, 2, 9, 11] : [6, 8, 2, 5, 7])[index]);
      assert.equal(broken, Number(armor));
    }
  }
});
test("A depleted helmet passes excess damage through, legs bypass the vest", () => {
  const b = fresh();
  b.worn = { helmet: "helmetHP10", vest: "vest" };
  assert.equal(hurt(b, 30, "head").broken, true);
  assert.equal(b.hp, 50);
  hurt(b, zoneDamage(10, "head"), "head");
  hurt(b, zoneDamage(20, "legs"), "legs");
  assert.equal(b.hp, 22);
  assert.equal(protection(b), 78);
  hurt(b, 23);
  takeOff(b, "vest");
  const save = starter();
  save.kit = kitOf(b);
  const next = operator(readProfile({ getItem: () => JSON.stringify(save) }));
  equip(next, 0);
  assert.equal(protection(next), 65);
});
test("Distance curve hits each control point and Ridge stays flat", () => {
  for (const [m, d] of [
    [35, 100],
    [60, 85],
    [80, 75],
    [100, 65],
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
  assert.ok(Math.abs(radius() - 0.6) < 1e-9);
  assert.ok(Math.abs(radius(7) - 1.92) < 1e-9);
  assert.ok(Math.abs(radius(7, 1) - 0.594) < 1e-9);
  assert.ok(Math.abs(radius(0, 0, 0, true) - 2.4) < 1e-9);
  assert.ok(Math.abs(radius(0, 1, 1) - 0.231) < 1e-9);
  for (let i = 0; i < 30; i++) {
    impulse(fx, g.kick, 0, 0, 0.7, g);
    if (i === 1) assert.ok(radius() < 0.76);
  }
  assert.ok(Math.abs(radius() - 2.2) < 1e-9);
  // Bloom holds through the rifle reset pause, then shrinks.
  recover(fx, g.reset);
  assert.ok(Math.abs(radius() - 2.2) < 1e-9);
  recover(fx, 0.1);
  assert.ok(Math.abs(radius() - 1.6) < 1e-8);
  recover(fx, 1);
  assert.ok(Math.abs(radius() - 0.6) < 1e-9);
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

function hitsToKill(type, zone, distance, worn) {
  const target = fresh();
  target.worn = { ...worn };
  const power = zoneDamage(arms[type].power, zone, distance, type);
  let hits = 0;
  while (target.hp && hits < 100) {
    hurt(target, power, zone, type);
    hits++;
  }
  return hits;
}

test("Every full helmet tier changes close rifle headshot counts", () => {
  for (const [type, counts] of [
    [0, [4, 5, 6]],
    [3, [3, 4, 5]],
  ]) {
    for (const distance of [0, 25]) {
      assert.deepEqual(
        ["lightHelmet", "helmet", "heavyHelmet"].map((helmet) =>
          hitsToKill(type, "head", distance, { helmet }),
        ),
        counts,
      );
    }
  }
});

test("Leg hits cannot beat a fully plated torso, and K-3 still rewards headshots", () => {
  for (const type of [0, 1, 3]) {
    for (let d = 0; d <= 100; d += 0.1) {
      const body = hitsToKill(type, "body", d, { vest: "vest" });
      assert.ok(
        hitsToKill(type, "legs", d, {}) >= body,
        arms[type].name + " at " + d,
      );
      assert.ok(hitsToKill(type, "head", d, { helmet: "heavyHelmet" }) < body);
    }
  }
  assert.equal(zoneDamage(90, "legs", 100, 2), 72);
});

test("Ember has higher damage and a wider cone from first shot through sustained fire", () => {
  const spark = arms[0],
    ember = arms[3];
  assert.ok(ember.power > spark.power);
  const states = [impulseState(), impulseState()];
  for (let i = 0; i < 20; i++) {
    for (const ads of [0, 1])
      assert.ok(
        spreadRadius(ember, states[1], 0, ads, 0, false) >
          spreadRadius(spark, states[0], 0, ads, 0, false),
      );
    for (const [j, g] of [spark, ember].entries())
      impulse(states[j], g.kick, 0, 0, 0.5, g);
  }
});
test("K7 keeps full damage further than the Spark", () => {
  assert.equal(zoneDamage(arms[3].power, "body", 40, 3), arms[3].power);
  assert.ok(zoneDamage(arms[0].power, "body", 40, 0) < arms[0].power);
  assert.ok(arms[0].spread < arms[3].spread);
});
test("Calm single shots settle before the reset pause, bursts do not", () => {
  const after = (g, gap, rounds) => {
    const fx = impulseState();
    for (let i = 0; i < rounds; i++) {
      if (i) for (let t = 0; t < gap - 1e-9; t += 1 / 120) recover(fx, Math.min(1 / 120, gap - t));
      impulse(fx, g.kick, 1, 0, 0.5, g);
    }
    return fx.bloom / g.bloom;
  };
  for (const i of [0, 1, 3, 4]) {
    // Four aimed shots a second keep most of the accuracy of the first one.
    assert.ok(after(arms[i], 0.25, 12) < 4.2, arms[i].name);
    // Full fire still adds up round by round.
    assert.ok(Math.abs(after(arms[i], arms[i].delay, 5) - 5) < 1e-6, arms[i].name);
  }
  // A burst that starts after a pause waits for the full reset.
  const fx = impulseState(),
    g = arms[0];
  for (let i = 0; i < 3; i++) {
    if (i) recover(fx, g.delay);
    impulse(fx, g.kick, 1, 0, 0.5, g);
  }
  const bloom = fx.bloom;
  recover(fx, g.reset);
  assert.ok(Math.abs(fx.bloom - bloom) < 1e-9);
});

test("Full fire and quick bursts spread exactly as without the calm of single shots", () => {
  // The calm works through `settle` only, so a gun without it is the reference.
  for (const i of [0, 1, 3, 4])
    for (const fps of [60, 144])
      for (const size of [3, arms[i].capacity]) {
        const g = arms[i],
          states = [impulseState(), impulseState()];
        let cool = 0,
          rest = 0;
        for (let fired = 0; fired < arms[i].capacity; ) {
          cool = cool > 0 ? cool - 1 / fps : 0;
          rest -= 1 / fps;
          for (const fx of states) recover(fx, 1 / fps);
          if (cool > 0 || rest > 0) continue;
          assert.equal(states[0].bloom, states[1].bloom, g.name + " round " + fired);
          cool = g.delay + Math.min(0, cool);
          impulse(states[0], g.kick, 1, 0, 0.5, g);
          impulse(states[1], g.kick, 1, 0, 0.5, { ...g, settle: 0 });
          if (++fired % size === 0) rest = 0.4;
        }
      }
});
test("The spread is a number from the first frame, before any shot", () => {
  const fx = impulseState();
  for (let i = 0; i < 30; i++) recover(fx, 1 / 60);
  // A gun change sets `since` like this, too.
  fx.since = Infinity;
  recover(fx, 1 / 60);
  assert.equal(fx.bloom, 0);
  assert.ok(Object.values(fx).every((v) => !Number.isNaN(v)));
  const gun = weapon(0, fresh().mods);
  assert.ok(spreadRadius(gun, fx, 0, 1, 0, false) > 0);
});
