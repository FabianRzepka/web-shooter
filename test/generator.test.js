import test from "node:test";
import assert from "node:assert/strict";
import { boosted, burn, buyFuel, fuelOffer, fuelPrice, fuelSpeed, fuelTime, fuelled, refuel, speedOf, tankState } from "../src/generator.js";
import { modules } from "../src/base.js";
import { jobsOf, levelSpeed, startJob } from "../src/production.js";
import { profileKey, readProfile, rememberStorage, starter } from "../src/profile.js";

const T0 = 1e12,
  minute = 60000;
function base(level = 1) {
  const account = starter(1e7);
  account.base.rooms = 6;
  account.base.owned = Object.keys(modules);
  account.base.modules = [...account.base.owned];
  account.base.levels = Object.fromEntries(level > 1 ? fuelled.map((id) => [id, level]) : []);
  account.stash.push("lens", "gpu", ...Array(4).fill("fuel"));
  return account;
}

test("The tank takes three canisters and keeps them in the profile", () => {
  const account = base();
  assert.equal(tankState(starter()), "empty");
  for (let i = 1; i <= 3; i++) {
    assert.ok(refuel(account));
    assert.equal(account.base.fuel, i * fuelTime);
  }
  assert.equal(tankState(account), "full");
  assert.equal(refuel(account), false);
  assert.equal(account.stash.filter((id) => id === "fuel").length, 1);
  rememberStorage(account);
  const saved = JSON.stringify(account);
  const back = readProfile({ getItem: (key) => (key === profileKey ? saved : null) });
  assert.equal(back.base.fuel, 3 * fuelTime);
});

test("Fuel burns only while a fuelled module works and shortens its work", () => {
  const account = base();
  refuel(account);
  assert.equal(burn(account, minute, T0), false);
  assert.equal(account.base.fuel, fuelTime);
  assert.ok(startJob(account, "workshop", "reflex", T0));
  const left = () => jobsOf(account, "workshop", now)[0].left;
  let now = T0;
  const promised = boosted(account, "workshop", left());
  assert.equal(promised, (12 * minute) / fuelSpeed[0]);
  while (left()) {
    now += 1000;
    burn(account, 1000, now);
  }
  assert.ok(Math.abs(now - T0 - promised) <= 1000);
  assert.ok(Math.abs(fuelTime - account.base.fuel - promised) <= 1000);
  // With a nearly empty tank only a part of the work is faster.
  account.base.fuel = minute;
  assert.equal(boosted(account, "workshop", 12 * minute), 12 * minute - minute * (fuelSpeed[0] - 1));
});

test("Fuel widens the gap between module levels and never makes credits", () => {
  const times = [1, 2, 3].map((level) => {
    const account = base(level);
    refuel(account);
    assert.equal(speedOf(account, "rig"), 1);
    assert.equal(speedOf(account, "armor"), 1);
    return levelSpeed[level - 1] / speedOf(account, "workshop");
  });
  for (const i of [1, 2]) {
    assert.ok(times[i] < times[i - 1]);
    assert.ok(times[i - 1] / times[i] > levelSpeed[i - 1] / levelSpeed[i]);
  }
});

test("A bought canister goes into the tank at once", () => {
  const account = base();
  account.credits = 2 * fuelPrice;
  assert.ok(buyFuel(account));
  assert.equal(account.base.fuel, fuelTime);
  assert.equal(account.credits, fuelPrice);
  account.base.fuel = 2 * fuelTime + 1;
  assert.equal(fuelOffer(account), "full");
  assert.equal(buyFuel(account), false);
  Object.assign(account.base, { fuel: 0 });
  account.credits = 0;
  assert.equal(fuelOffer(account), "credits");
});
