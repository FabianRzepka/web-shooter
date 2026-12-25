import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { aimedShot, advance, projectile, zoneDamage } from "../src/flight.js";
import { arms, compatible, items, mountsFor, packedGun, weapon } from "../src/rules.js";
import { togglePart } from "../src/fitting.js";
import { operator, profileKey, readProfile, rememberStorage, starter } from "../src/profile.js";

const chips = ["rangeChip", "quickChip", "stableChip"];
const fitted = (gun, id) => weapon(gun, { [gun]: id ? { module: id } : {} });

test("Modules fit every gun with a handguard, in a slot of their own", () => {
  for (const id of chips) {
    assert.deepEqual([0, 1, 2, 3, 4].map((gun) => compatible(gun, id)), [true, false, true, true, true]);
    assert.equal(items[id].slot, "module");
  }
  assert.ok(!mountsFor(1).includes("module"));
  assert.ok(mountsFor(0).includes("grip") && mountsFor(0).includes("module"));
});

test("A module changes only what its text says", () => {
  const changes = {
    rangeChip: { reach: 1.2, pace: 1.15, adsSpeed: 0.75 },
    quickChip: { adsSpeed: 1.25, raise: 1.15, reach: 0.8, kick: 1.08 },
    stableChip: { kick: 0.85, adsSpeed: 0.8, steady: 1.25 },
  };
  for (const gun of [0, 2, 3, 4])
    for (const id of chips) {
      const bare = fitted(gun),
        now = fitted(gun, id);
      for (const key of Object.keys(now))
        if (typeof now[key] === "number")
          assert.ok(
            Math.abs(
              now[key] -
                bare[key] *
                  (gun === 4 && key === "reach" && id === "rangeChip" ? 1.1 : (changes[id][key] ?? 1)),
            ) < 1e-9,
            id + " " + key,
          );
    }
});

test("Range stretches the damage of a bullet and pace its speed", () => {
  const far = fitted(0, "rangeChip"),
    near = fitted(0, "quickChip");
  const at = (gun, distance) => zoneDamage(arms[0].power, "body", distance, 0, gun.reach);
  assert.equal(at(far, 42), arms[0].power);
  assert.ok(at(near, 35) < arms[0].power);
  assert.equal(at(far, 72), zoneDamage(arms[0].power, "body", 60, 0));
  // The sniper keeps full damage as far as its bullets fly, less with Quick chip.
  assert.equal(zoneDamage(90, "body", 170, 2, 1.2), 90);
  assert.equal(zoneDamage(90, "body", 136, 2, 0.8), 90);
  assert.equal(zoneDamage(90, "body", 140, 2, 0.8), 88);
  assert.equal(zoneDamage(90, "body", 170, 2, 0.8), 71);
  const from = new Vector3(),
    to = new Vector3(0, 0, -100);
  const quick = aimedShot(0, from, to, 18, far),
    plain = aimedShot(0, from, to, 18);
  assert.ok(Math.abs(quick.velocity.length() / plain.velocity.length() - 1.15) < 1e-9);
  assert.equal(quick.reach, 1.2);
  assert.equal(plain.reach, 1);
  // A faster bullet flies no further in total.
  const shot = projectile(0, from, to, 18, far);
  while (!advance(shot, 0.05, (_, __, length) => ({ dist: length, contact: false })).done);
  assert.ok(Math.abs(shot.travelled - 170) < 0.01);
});

test("A gun keeps its module in the stash and in the save", () => {
  const account = starter();
  const id = packedGun(0, { module: "stableChip", optic: "reflex" });
  account.stash.push(id, "rangeChip");
  assert.ok(items[id].mods.module === "stableChip");
  rememberStorage(account);
  const saved = JSON.stringify(account),
    back = readProfile({ getItem: (key) => (key === profileKey ? saved : null) });
  assert.ok(back.stash.includes(id));
  // Another module trades places with the fitted one.
  assert.ok(togglePart(operator(back), back.stash, 0, "rangeChip"));
  assert.ok(back.stash.includes(packedGun(0, { module: "rangeChip", optic: "reflex" })));
  assert.ok(back.stash.includes("stableChip"));
});
