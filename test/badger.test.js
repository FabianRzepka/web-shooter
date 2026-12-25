import test from "node:test";
import assert from "node:assert/strict";
import {
  arms,
  FISTS,
  gunIds,
  items,
  magCap,
  ammoPool,
  magazines,
  fresh,
  equipGun,
  reloadMagazine,
  spare,
  weight,
} from "../src/rules.js";
import { zoneDamage } from "../src/flight.js";
import { readProfile, starter } from "../src/profile.js";

const badger = gunIds.indexOf("badger");

test("The Honey Badger is an automatic SMG with its own 35-round magazine", () => {
  const gun = arms[badger];
  assert.equal(gun.kind, "SMG");
  assert.ok(gun.auto);
  assert.equal(gun.capacity, 35);
  assert.equal(magazines[ammoPool(badger)], "badgerMag");
  assert.equal(magCap("badgerMag"), 35);
  assert.equal(magCap("energy"), 30);
  assert.equal(items.badger.gun, badger);
  assert.ok(items["badgerMag@20"]);
  assert.ok(!items["badgerMag@35"]);
});
test("Rifle mags do not feed the Honey Badger and SMG mags do not feed rifles", () => {
  const p = fresh();
  equipGun(p, ["badger"], 0);
  p.index = badger;
  p.ammo[badger] = 0;
  p.bag = ["energy"];
  assert.equal(spare(p), 0);
  assert.equal(reloadMagazine(p), false);
  p.bag = ["badgerMag"];
  assert.equal(spare(p), 35);
  assert.equal(reloadMagazine(p), true);
  assert.equal(p.ammo[badger], 35);
  assert.deepEqual(p.bag, []);
  p.ammo[badger] = 12;
  p.bag = ["badgerMag"];
  reloadMagazine(p);
  // The spent magazine goes to the free magazine slot.
  assert.deepEqual(p.mags, ["badgerMag@12"]);
  assert.ok(weight(p) > 0);
});
test("Honey Badger damage is full to 15 m and falls off harder than rifles", () => {
  assert.equal(zoneDamage(16, "body", 15, badger), 16);
  assert.ok(zoneDamage(16, "body", 30, badger) < 16);
  assert.equal(zoneDamage(16, "body", 60, badger), 8);
  assert.equal(zoneDamage(16, "body", 100, badger), 6);
  assert.equal(zoneDamage(16, "body", 150, badger), 6);
  // Rifles keep 85% at 60 m and 65% from 100 m.
  assert.equal(zoneDamage(18, "body", 60, 0), 15);
  assert.equal(zoneDamage(18, "body", 100, 0), 12);
});
test("Four-weapon saves keep empty hands and gain an SMG reserve pool", () => {
  const old = starter();
  delete old.weaponsVersion;
  Object.assign(old.kit, {
    index: 4,
    ammo: [5, 12, 0, 7],
    issued: [true, true, false, false],
    mods: [{ optic: "reflex" }, {}, {}, {}],
    reserve: [3, 0, 0],
  });
  const load = (obj) => readProfile({ getItem: () => JSON.stringify(obj) });
  const updated = load(old);
  assert.equal(updated.kit.index, FISTS);
  assert.deepEqual(updated.kit.ammo, [5, 12, 0, 7, 0]);
  assert.deepEqual(updated.kit.reserve, [0, 0, 0, 0]);
  assert.deepEqual(updated.stash.map((id) => [items[id].magBase, items[id].rounds]), [["energy", 3]]);
  assert.equal(updated.kit.mods.length, arms.length);
  assert.equal(updated.kit.mods[0].optic, "reflex");
  assert.deepEqual(load(updated), updated);
  // A current save holding the Honey Badger stays as it is.
  updated.kit.index = badger;
  updated.kit.primary = badger;
  updated.kit.mods[badger] = { optic: "greenDot" };
  const again = load(updated);
  assert.equal(again.kit.index, badger);
  assert.equal(again.kit.mods[badger].optic, "greenDot");
});
