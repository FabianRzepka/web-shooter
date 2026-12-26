import test from "node:test";
import assert from "node:assert/strict";
import { chargeTime, droneLevels, droneOdds, dronePool, droneState, readDrone, sendDrone, takeLoad } from "../src/drone.js";
import { finishBuilding } from "../src/base.js";
import { baseNeeds, nextUpgrade, readyModules, upgradeModule } from "../src/production.js";
import { count, items } from "../src/rules.js";
import { starter } from "../src/profile.js";

const T0 = 1.7e12,
  minute = 60000;
const owner = (stash = 3) => {
  const account = starter(1e6);
  account.base.stash = stash;
  account.stash.length = 0;
  return account;
};

test("The drone comes with the third base level", () => {
  const account = owner(2);
  assert.equal(droneState(account, T0).state, "none");
  assert.equal(sendDrone(account, T0), false);
  assert.equal(upgradeModule(account, "drone", T0), false);
  assert.ok(!baseNeeds(account).wire);
  account.base.stash = 3;
  assert.equal(droneState(account, T0).state, "ready");
});

test("Three flights empty the battery and two hours fill it", () => {
  const account = owner();
  let now = T0;
  for (let i = 0; i < 3; i++) {
    assert.equal(droneState(account, now).flights, 3 - i);
    account.inRaid = true;
    assert.equal(sendDrone(account, now), false);
    account.inRaid = false;
    assert.ok(sendDrone(account, now));
    assert.equal(sendDrone(account, now), false);
    assert.equal(takeLoad(account, now + 59 * minute), null);
    assert.equal(droneState(account, now + 59 * minute).left, minute);
    // A clock moved back leaves the length of the flight.
    assert.equal(droneState(account, now - 1e9).left, 60 * minute);
    now += 60 * minute;
    assert.deepEqual(readyModules(account, now), ["drone"]);
    assert.equal(sendDrone(account, now), false, "the load is still on board");
    assert.equal(takeLoad(account, now).length, 3);
    assert.equal(takeLoad(account, now), null);
  }
  assert.equal(account.stash.reduce((sum, id) => sum + count(id), 0), 9);
  assert.equal(droneState(account, now).state, "charging");
  assert.equal(droneState(account, now).left, chargeTime);
  assert.equal(sendDrone(account, now + chargeTime - 1), false);
  assert.equal(droneState(account, now + chargeTime).flights, 3);
  assert.ok(sendDrone(account, now + chargeTime));
  assert.equal(droneState(account, now + chargeTime).flights, 2);
});

test("The battery charges while the last load waits, and a full stash keeps the load", () => {
  const account = owner();
  account.base.drone.flown = 2;
  sendDrone(account, T0);
  const later = T0 + 60 * minute + chargeTime;
  assert.equal(droneState(account, later).state, "loaded");
  account.stash.push(...Array(500).fill("oil"));
  assert.equal(takeLoad(account, later), null);
  account.stash.length = 0;
  assert.ok(takeLoad(account, later));
  assert.deepEqual([droneState(account, later).state, droneState(account, later).flights], ["ready", 3]);
});

test("Levels give time, flights and place but the same finds", () => {
  const account = owner();
  sendDrone(account, T0);
  assert.equal(nextUpgrade(account, "drone").state, "items");
  account.stash.push(..."wire wire wire cpu cpu cpu cpu cpu cpu gear gear gear gear gear gear powerCell powerCell".split(" "));
  assert.ok(upgradeModule(account, "drone", T0));
  assert.deepEqual(finishBuilding(account, T0 + 5 * minute), ["drone"]);
  assert.equal(droneState(account, T0 + 60 * minute).flights, 3, "one of four is used");
  assert.ok(upgradeModule(account, "drone", T0));
  finishBuilding(account, T0 + 10 * minute);
  assert.equal(nextUpgrade(account, "drone"), null);
  takeLoad(account, T0 + 60 * minute);
  sendDrone(account, T0 + 60 * minute);
  assert.equal(account.base.drone.load.length, 4);
  assert.equal(droneState(account, T0 + 60 * minute).left, 40 * minute);
  assert.deepEqual(droneLevels.map((x) => x.flights), [3, 4, 5]);
});

test("Every find exists, has its grade and a broken save gives a sound drone", () => {
  assert.deepEqual(Object.keys(droneOdds), Object.keys(dronePool));
  for (const list of Object.values(dronePool)) for (const id of list) assert.ok(items[id], id);
  assert.deepEqual(readDrone({ flown: -1, back: NaN, load: "oil" }), { flown: 0, back: 0, load: [] });
  assert.deepEqual(readDrone(null), { flown: 0, back: 0, load: [] });
});
