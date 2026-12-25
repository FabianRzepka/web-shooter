import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { arms, compatible, FISTS, fresh, magOf, partialId, roundsIn, weapon } from "../src/rules.js";
import { readProfile, starter } from "../src/profile.js";
import { impulse, impulseState, recover } from "../src/movement.js";
import { traceBoards } from "../src/targets.js";
import { aimedShot, advance } from "../src/flight.js";

function burst(gun, ads = 0, duck = 0) {
  const fx = impulseState();
  for (let i = 0; i < 20; i++) {
    if (i) recover(fx, gun.delay);
    impulse(fx, gun.kick, ads, duck, 0.5, gun);
  }
  return fx;
}
test("Rifle climb is bounded, weapon-specific and recovers across frame rates", () => {
  const spark = burst(arms[0]),
    ember = burst(arms[3]);
  assert.ok(ember.rise > spark.rise && ember.returnSpeed < spark.returnSpeed);
  for (const gun of arms.filter((g) => g.auto)) {
    const a = burst(gun),
      b = { ...a };
    assert.equal(a.rise, gun.riseCap);
    const held = { ...a };
    recover(held, gun.delay);
    assert.ok(held.rise < a.rise && held.rise > 0.85 * a.rise);
    impulse(held, gun.kick, 0, 0, 0.5, gun);
    assert.equal(held.rise, gun.riseCap);
    assert.ok(a.rise > gun.kick);
    assert.ok(burst(gun, 1, 1).rise < a.rise);
    recover(a, 0.53);
    for (let i = 0; i < 53; i++) recover(b, 0.01);
    assert.ok(Math.abs(a.rise - b.rise) < 1e-10);
    assert.ok(a.rise < gun.riseCap * 0.05);
  }
});
test("A grip reduces the first impulse and the reflex changes zoom", () => {
  const kit = fresh();
  kit.mods[0] = { grip: "grip", optic: "reflex" };
  const gun = weapon(0, kit.mods);
  assert.ok(gun.kick < arms[0].kick);
  assert.equal(gun.zoom, 1.35);
  assert.ok(gun.adsSpeed > 1 && gun.raise > 1);
  kit.mods[0] = { optic: "greenDot" };
  const green = weapon(0, kit.mods);
  // The red dot is the quick one, the green dot the accurate one.
  assert.ok(gun.adsSpeed > green.adsSpeed && gun.raise > green.raise);
  assert.ok(green.spread < gun.spread && green.zoom > gun.zoom);
});
test("Muzzle and grip attachments shape the recoil pattern", () => {
  const shape = (mods) => {
    const kit = fresh();
    kit.mods[3] = mods;
    const gun = weapon(3, kit.mods),
      fx = impulseState();
    for (let i = 0; i < 7; i++) {
      if (i) recover(fx, gun.delay);
      impulse(fx, gun.kick, 1, 0, 0.5, gun);
    }
    return fx;
  };
  const bare = shape({}),
    brake = shape({ muzzle: "comp" }),
    grip = shape({ grip: "grip" });
  assert.ok(Math.abs(brake.side) < Math.abs(bare.side));
  assert.ok(grip.rise < bare.rise);
  assert.equal(compatible(1, "comp"), false);
});
test("Practice boards use swept shots and respect earlier collisions", () => {
  const a = new Vector3(0.55, 1.61, 20),
    dir = new Vector3(0, 0, -1);
  assert.equal(traceBoards(a, dir, 12, 30, Infinity).board, null);
  assert.equal(
    traceBoards(a, new Vector3(0, 0, 1), 30, 30, Infinity).contact,
    false,
  );
  const shot = aimedShot(0, a, new Vector3(0.55, 1.61, -5), 23);
  let outcome;
  for (let i = 0; i < 10 && !outcome?.done; i++)
    outcome = advance(shot, 1 / 60, (from, d, n) =>
      traceBoards(from, d, n, n, Infinity),
    );
  assert.deepEqual(outcome.board, { metres: 25, bull: true });
  assert.equal(shot.position.z, -5);
});
test("v0.10 rifles migrate without losing optics, duplicated items or magazine ammo", () => {
  const old = starter();
  // v0.10 saves predate the Honey Badger slot.
  delete old.weaponsVersion;
  old.stash = ["spark", "m4+reflex+grip", "m4"];
  old.stashCells = ["spark", null, null, "m4+reflex+grip", null, null, "m4"];
  Object.assign(old.kit, {
    primary: 4,
    index: 4,
    ammo: [11, 0, 0, 0, 17],
    reserve: [30, 0, 0],
    issued: [true, false, false, false, true],
    mods: [{}, {}, {}, {}, { optic: "scope" }],
    bag: ["m4+silencer"],
    cells: ["m4+silencer"],
  });
  old.kit.worn.pack = "scout";
  const load = (obj) => readProfile({ getItem: () => JSON.stringify(obj) });
  const updated = load(old);
  assert.deepEqual(updated.stash, ["spark", "spark+reflex+grip", "spark", "energy", partialId("energy", 11)]);
  assert.equal(updated.stashCells[3], updated.stash[1]);
  assert.deepEqual(updated.kit.bag, ["spark+silencer"]);
  assert.deepEqual(updated.kit.cells, updated.kit.bag);
  assert.equal(updated.kit.primary, 0);
  assert.equal(updated.kit.index, 0);
  assert.equal(updated.kit.mods[0].optic, "scope");
  assert.deepEqual(updated.kit.ammo, [17, 0, 0, 0, 0]);
  assert.equal(updated.kit.reserve[0], 0);
  assert.deepEqual(load(updated), updated);
  old.kit.index = 5;
  old.kit.primary = 0;
  old.kit.mods[0] = { optic: "reflex" };
  old.kit.mods[4] = {};
  const { kit: other, stash } = load(old);
  assert.equal(other.index, FISTS);
  assert.equal(other.ammo[0], 11);
  assert.equal(stash.reduce((n, id) => n + (magOf(id) ? roundsIn(id) : 0), 0), 47);
  assert.equal(other.mods[0].optic, "reflex");
});
test("Rifle recoil follows a fixed pattern and restarts after a pause", () => {
  const trail = (gun, n) => {
    const fx = impulseState(),
      sides = [];
    for (let i = 0; i < n; i++) {
      if (i) recover(fx, gun.delay);
      impulse(fx, gun.kick, 1, 0, 0.5, gun);
      sides.push(fx.side);
    }
    return { fx, sides };
  };
  const spark = trail(arms[0], 12),
    ember = trail(arms[3], 13);
  assert.ok(spark.sides.slice(0, 6).every((s) => s === 0));
  assert.ok(spark.sides[11] > 0);
  assert.ok(ember.sides[6] < 0 && ember.sides[12] > ember.sides[6]);
  assert.deepEqual(trail(arms[0], 12).sides, spark.sides);
  // A quick 0.25 s gap keeps the rifle pattern going; a real pause restarts it.
  recover(spark.fx, 0.25);
  assert.equal(spark.fx.step, 12);
  recover(spark.fx, 0.1);
  assert.equal(spark.fx.step, 0);
  assert.ok(Math.abs(spark.fx.side) < Math.abs(spark.sides[11]));
  assert.equal(arms[2].pattern, undefined);
});
test("The spray wall keeps holes without bullseyes", () => {
  const a = new Vector3(-2, 1.45, 20);
  const hit = traceBoards(a, new Vector3(0, 0, -1), 40, 40, Infinity);
  assert.deepEqual(hit.board, { metres: 25, bull: false, spray: true });
  assert.equal(hit.dist, 25);
});
