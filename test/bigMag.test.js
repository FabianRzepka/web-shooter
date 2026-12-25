import test from "node:test";
import assert from "node:assert/strict";
import {
  addStack, canReload, combineMags, equipGun, fresh, gunCap, items, loadGun, magRounds, magSlots, capacity, mergeMags,
  reloadMagazine, spare, unloadGun, weapon, weight,
} from "../src/rules.js";
import { kitOf, operator, starter } from "../src/profile.js";

const armed = (gun = "spark") => {
  const p = fresh();
  p.worn.pack = "pack";
  p.worn.pouch = "chestRig";
  equipGun(p, [gun], 0);
  return p;
};
test("Extended magazines stack and combine apart from the standard ones", () => {
  const bag = ["energy"];
  addStack(bag, "bigMag");
  addStack(bag, "bigMag");
  assert.deepEqual(bag, ["energy", "bigMag~2"]);
  assert.equal(items["bigMag@44"].rounds, 44);
  assert.equal(items["bigMag@45"], undefined);
  assert.equal(mergeMags("bigMag@20", "energy@10"), null);
  const parts = ["bigMag@30", "bigMag@30", "energy@20", "energy@20"];
  combineMags(parts);
  assert.deepEqual(parts.sort(), ["bigMag", "bigMag@15", "energy", "energy@10"]);
});
test("R takes the magazine with the most rounds, and the old one keeps its own", () => {
  const p = armed();
  p.mags.push("energy", "bigMag");
  assert.equal(spare(p), 75);
  assert.deepEqual(magRounds(p), [45, 30]);
  // A full standard magazine gives way to a full extended one.
  assert.ok(canReload(p));
  assert.ok(reloadMagazine(p));
  assert.equal(p.ammo[0], 45);
  assert.equal(gunCap(p, 0), 45);
  assert.deepEqual(p.mags, ["energy", "energy"]);
  assert.equal(canReload(p), false);
  p.ammo[0] = 12;
  assert.ok(reloadMagazine(p));
  assert.equal(p.ammo[0], 30);
  assert.equal(gunCap(p, 0), 30);
  assert.deepEqual(p.mags, ["energy", "bigMag@12"]);
});
test("A chosen magazine goes in even with fewer rounds, and unloading gives the right one back", () => {
  const p = armed("ak");
  p.mags.push("bigMag");
  reloadMagazine(p);
  assert.ok(loadGun(p, 3, p.mags, p.mags.indexOf("energy")));
  assert.equal(p.ammo[3], 30);
  assert.deepEqual(p.mags, ["bigMag"]);
  assert.ok(loadGun(p, 3, p.mags, 0));
  assert.ok(unloadGun(p, 3));
  assert.deepEqual(p.mags, ["energy", "bigMag"]);
  assert.equal(gunCap(p, 3), 30);
});
test("The extended magazine fits rifles only, slows them and weighs more", () => {
  const p = armed("badger");
  p.mags.push("bigMag");
  assert.equal(canReload(p), false);
  assert.equal(loadGun(p, 4, p.mags, 0), false);
  const plain = weapon(0, [{}]),
    big = weapon(0, [{}], ["bigMag"]);
  assert.equal(big.capacity, 45);
  assert.ok(big.load > plain.load && big.adsSpeed < plain.adsSpeed);
  assert.ok(weight({ ...fresh(), bag: ["bigMag"] }) > weight({ ...fresh(), bag: ["energy"] }));
});
test("The magazine in the gun survives the save, and older saves start with the standard one", () => {
  const p = armed();
  p.mags.push("bigMag");
  reloadMagazine(p);
  const account = starter();
  account.kit = kitOf(p);
  assert.equal(gunCap(operator(account), 0), 45);
  delete account.kit.loaded;
  assert.equal(gunCap(operator(account), 0), 30);
});
test("With full magazine slots both magazines go to a free cell of the backpack", () => {
  for (const endless of [false, true])
    for (const big of [false, true]) {
      const p = armed();
      if (endless) p.reserve.fill(Infinity);
      p.mags = Array(magSlots(p)).fill("pulse");
      p.bag.splice(0);
      p.loaded[0] = big ? "bigMag" : null;
      p.ammo[0] = big ? 45 : 30;
      assert.ok(unloadGun(p, 0));
      assert.deepEqual([...p.bag], [big ? "bigMag" : "energy"]);
      assert.equal(p.ammo[0], 0);
      assert.equal(p.loaded[0], null);
      // Without a free cell the magazine stays in the gun.
      p.loaded[0] = big ? "bigMag" : null;
      p.ammo[0] = 20;
      p.bag.splice(0, Infinity, ...Array(capacity(p)).fill("tag"));
      p.pockets?.splice(0, Infinity, ...Array(9).fill("tag"));
      assert.equal(unloadGun(p, 0), false);
      assert.equal(p.ammo[0], 20);
      assert.equal(p.loaded[0], big ? "bigMag" : null);
    }
});
test("The firing range with its endless ammunition lets a gun be unloaded too", () => {
  const p = armed();
  p.reserve.fill(Infinity);
  p.ammo[0] = 30;
  assert.ok(unloadGun(p, 0));
  assert.equal(p.ammo[0], 0);
  assert.deepEqual(p.mags, ["energy"]);
});
