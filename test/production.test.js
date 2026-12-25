import test from "node:test";
import assert from "node:assert/strict";
import { buildLeft, busy, buyRoom, finishBuilding, modules, cashRig, placeModule, rigHours, rigRates, rigState, stashCells, stashFits, sizeStash } from "../src/base.js";
import {
  choices,
  cratePool,
  crates,
  gradeOrder,
  installCard,
  baseNeeds,
  gunParts,
  jobsOf,
  nextUpgrade,
  readyModules,
  recipes,
  repairPrice,
  rollCrate,
  startJob,
  takeJob,
  upgradeModule,
} from "../src/production.js";
import { finds, moduleChance, rollSupply, supplyTypes } from "../src/loot.js";
import { missionAt, record, spares, story } from "../src/missions.js";
import { itemInfo, items, sellPrice, used } from "../src/rules.js";
import { profileKey, readProfile, rememberStorage, starter } from "../src/profile.js";
import { levelStart } from "../src/ranks.js";
import { offer } from "../src/shop.js";

const T0 = new Date(2026, 11, 24, 12).getTime(),
  minute = 60000,
  hour = 60 * minute;
function base(...ids) {
  const account = Object.assign(starter(1e7), { xp: levelStart(50) });
  account.base.owned = Object.keys(modules);
  ids.forEach((id, i) => {
    buyRoom(account);
    placeModule(account, i + 2, id, T0);
  });
  account.base.stash = 5;
  sizeStash(account);
  return account;
}
const load = (account) => {
  rememberStorage(account);
  const saved = JSON.stringify(account);
  return readProfile({ getItem: (key) => (key === profileKey ? saved : null) });
};
const value = (from) =>
  Object.entries(from).reduce((sum, [id, n]) => sum + n * itemInfo(id).price, 0);

test("Making things pays off for using them, never for selling them", () => {
  for (const list of Object.values(recipes))
    for (const { id, out, from, price = 0, mission } of list) {
      // Handguard modules have no shop price to compare with.
      if (mission) {
        assert.equal(offer(starter(), id), null);
        assert.ok(value(from) + price > sellPrice(id, 0.12), id);
        continue;
      }
      // No shop has a Surgical kit or a canister.
      if (!offer(starter(), id)) {
        assert.ok(value(from) > sellPrice(id), id);
        continue;
      }
      const cost = value(from),
        shop = out.reduce((sum, x) => sum + offer(starter(), x).price, 0),
        sale = out.reduce((sum, x) => sum + sellPrice(x, 0.12), 0);
      assert.ok(cost < shop, id + " costs less than in the shop");
      assert.ok(cost > sale, id + " is no money machine");
    }
});

test("A job takes its materials, runs in real time and fills the stash", () => {
  const account = base("workshop");
  account.stash.push("lens", "lens", "wire");
  assert.equal(startJob(account, "workshop", "lightStock", T0), false);
  assert.equal(startJob(account, "workshop", "scope", T0), false);
  assert.ok(startJob(account, "workshop", "reflex", T0));
  assert.deepEqual([...account.stash], ["lens", "wire"]);
  // Level 1 has one place.
  assert.equal(choices(account, "workshop")[0].state, "queue");
  assert.equal(startJob(account, "workshop", "reflex", T0), false);
  assert.equal(jobsOf(account, "workshop", T0 + minute)[0].left, 11 * minute);
  assert.equal(takeJob(account, "workshop", 0, T0 + 12 * minute - 1), null);
  assert.deepEqual(readyModules(account, T0 + 12 * minute), ["workshop"]);
  const back = load(account);
  assert.deepEqual(takeJob(back, "workshop", 0, T0 + 5 * hour), ["reflex"]);
  assert.deepEqual([...back.stash].sort(), ["lens", "reflex", "wire"]);
  assert.equal(busy(back, "workshop"), false);
});

test("Handguard modules wait for the last mission of Barrel", () => {
  const account = base("workshop");
  account.stash.push(...Array(4).fill("weaponParts"), "gear", "lens", "lens");
  const state = () => choices(account, "workshop").find((x) => x.key === "rangeChip").state;
  assert.equal(state(), "mission");
  assert.equal(startJob(account, "workshop", "rangeChip", T0), false);
  account.missions.done.push("masterpiece");
  assert.equal(state(), "open");
  const before = account.credits;
  assert.ok(startJob(account, "workshop", "rangeChip", T0));
  assert.equal(before - account.credits, 20000);
  assert.equal(account.stash.length, 0);
  assert.deepEqual(takeJob(account, "workshop", 0, T0 + 12 * minute), ["rangeChip"]);
  // Only the locked places hold one now and then.
  for (const type of Object.keys(supplyTypes)) {
    let found = 0;
    for (let i = 0; i < 2000; i++)
      found += rollSupply(type).some((id) => items[id].slot === "module");
    const share = moduleChance[type] ?? 0;
    assert.ok(Math.abs(found / 2000 - share) < (share ? 0.05 : 1e-9), type + " " + found);
  }
});

test("Levels add places and speed, and jobs wait for each other", () => {
  const account = base("production");
  assert.equal(nextUpgrade(account, "production").state, "items");
  account.stash.push(..."wire wire wire blood blood blood".split(" "));
  const before = account.credits;
  assert.ok(upgradeModule(account, "production", T0 - 5 * minute));
  assert.equal(nextUpgrade(account, "production").state, "building");
  assert.equal(upgradeModule(account, "production", T0), false);
  assert.equal(placeModule(account, 2, null), false, "the module stays while builders work");
  assert.deepEqual(finishBuilding(account, T0 - 1), []);
  assert.deepEqual(account.base.levels, {});
  account.inRaid = true;
  assert.deepEqual(finishBuilding(account, T0), []);
  account.inRaid = false;
  assert.deepEqual(finishBuilding(account, T0), ["production"]);
  assert.equal(before - account.credits, 40000);
  assert.equal(account.stash.length, 0);
  account.stash.push("oil", "oil", "oil");
  assert.ok(startJob(account, "production", "pulse", T0));
  assert.ok(startJob(account, "production", "pulse", T0 + minute));
  assert.equal(startJob(account, "production", "pulse", T0 + minute), false);
  const time = 7.2 * minute,
    [first, second] = jobsOf(account, "production", T0 + minute);
  assert.equal(first.ends, T0 + time);
  assert.equal(second.ends, T0 + 2 * time);
  assert.ok(first.active && !second.active);
  // A clock moved back a year leaves the length of the work.
  assert.equal(jobsOf(account, "production", T0 - 365 * 24 * hour)[1].left, 2 * time);
  account.stash.push("powerCell", "surgicalKit", "gear", "gear", "gear");
  assert.ok(upgradeModule(account, "production", T0));
  // A clock moved back a year leaves the length of the work.
  finishBuilding(account, T0 - 365 * 24 * hour);
  assert.equal(buildLeft(account, "production", T0 - 365 * 24 * hour), 10 * minute);
  assert.deepEqual(finishBuilding(account, T0 + hour), ["production"]);
  assert.equal(nextUpgrade(account, "production"), null);
});

test("Volt makes crates faster", () => {
  const account = base("crate");
  const time = () => choices(account, "crate").map((x) => x.time / minute);
  assert.deepEqual(time(), [10, 15, 15, 15, 15]);
  account.missions.done.push("fullPower");
  assert.deepEqual(time(), [8, 12, 12, 12, 12]);
});

test("Crates give items of every grade, the best one last", () => {
  for (const [grade, pool] of Object.entries(cratePool))
    for (const id of pool)
      assert.ok(items[id] && (items[id].grade === grade || !items[id].value), id);
  for (const id of Object.keys(crates)) {
    let sum = 0;
    for (let i = 0; i < 4000; i++) {
      const list = rollCrate(id);
      assert.equal(list.length, crates[id].items);
      const grades = list.map((x) => gradeOrder.indexOf(items[x].grade));
      assert.deepEqual(grades, [...grades].sort((a, b) => a - b));
      if (id === "militaryCrate") assert.ok(grades.at(-1) >= 3);
      sum += list.reduce((n, x) => n + sellPrice(x), 0);
    }
    // Opening is worth the wait.
    assert.ok(sum / 4000 > itemInfo(id).price, id);
  }
  const account = base("crate");
  account.stash.push("sealedCrate");
  assert.ok(startJob(account, "crate", "sealedCrate", T0));
  assert.equal(takeJob(account, "crate", 0, T0 + 10 * minute).length, 3);
});

test("Finished work waits while the stash is full", () => {
  const account = base("crate");
  account.stash.push("militaryCrate");
  startJob(account, "crate", "militaryCrate", T0);
  while (used(account.stash) < stashCells(account)) account.stash.push("coin");
  assert.equal(stashFits(account, "coin"), false);
  assert.equal(takeJob(account, "crate", 0, T0 + hour), null);
  assert.equal(account.base.jobs.crate.length, 1);
  account.stash.splice(0, 40);
  assert.ok(takeJob(account, "crate", 0, T0 + hour));
});

test("The Armor bench repairs vests and helmets for part of the lost value", () => {
  const account = base("armor");
  account.stash.push("helmet", "helmetHP10", "vestHP0", "scout");
  const list = choices(account, "armor");
  assert.deepEqual(list.map((x) => x.key), ["helmetHP10", "vestHP0"]);
  assert.equal(repairPrice("helmet"), 0);
  for (const { key, out, price } of list) {
    const lost = itemInfo(out[0]).price - itemInfo(key).price;
    assert.ok(price > 0 && price < lost, key);
  }
  const before = account.credits;
  assert.ok(startJob(account, "armor", "helmetHP10", T0));
  assert.equal(before - account.credits, list[0].price);
  assert.deepEqual(takeJob(account, "armor", 0, T0 + 10 * minute), ["helmet"]);
});

test("The Credit rig earns with cards and stops after eight hours", () => {
  const account = base("rig");
  const start = account.credits;
  assert.equal(rigState(account, T0 + hour).rate, 0);
  account.stash.push("gpu", "gpu", "gpu", "gpu");
  assert.ok(installCard(account, T0));
  assert.equal(rigState(account, T0 + hour).earned, 1500);
  assert.equal(rigState(account, T0 + 100 * hour).earned, 12000);
  // The second card pays out the time with one card first.
  assert.ok(installCard(account, T0 + 2 * hour));
  assert.equal(account.credits - start, 3000);
  assert.equal(rigState(account, T0 + 3 * hour).earned, 2500);
  const back = load(account);
  assert.equal(rigState(back, T0 + 3 * hour).earned, 2500);
  assert.ok(installCard(account, T0 + 2 * hour));
  assert.equal(installCard(account, T0 + 2 * hour), false);
  assert.equal(rigState(account, T0 + 20 * hour).earned, rigRates[3] * rigHours);
  assert.equal(cashRig(account, T0 + 20 * hour), 28000);
  assert.equal(cashRig(account, T0 + 20 * hour), 0);
  // A clock moved back starts the count again.
  assert.equal(rigState(account, T0).earned, 0);
  assert.equal(rigState(account, T0 + hour).earned, 3500);
});

test("A rig that leaves pays out, a module with work stays", () => {
  const account = base("rig", "workshop");
  account.stash.push("gpu", "lens");
  installCard(account, T0);
  const before = account.credits;
  assert.ok(placeModule(account, 2, "crate", T0 + hour));
  assert.equal(account.credits - before, 1500);
  assert.equal(account.base.cards, 1);
  assert.equal(rigState(account, T0 + 5 * hour).earned, 0);
  startJob(account, "workshop", "reflex", T0);
  assert.equal(placeModule(account, 3, "rig", T0), false);
  assert.equal(placeModule(account, 3, null, T0), false);
  // Trading rooms keeps the work going.
  assert.ok(placeModule(account, 2, "workshop", T0));
  assert.ok(takeJob(account, "workshop", 0, T0 + 30 * minute));
  assert.ok(placeModule(account, 2, "rig", T0 + 5 * hour));
  assert.equal(rigState(account, T0 + 6 * hour).earned, 1500);
});

test("A damaged save drops jobs it cannot read", () => {
  const account = base("workshop");
  const job = { key: "reflex", time: 1000, ends: T0, out: ["reflex"] };
  account.base.jobs = {
    workshop: [job, { ...job, out: ["toString"] }, { ...job, time: 1e9 }, null, { ...job, ends: "x" }],
    crate: "no",
    other: [job],
  };
  account.base.rigSince = "x";
  const back = load(account);
  assert.deepEqual(back.base.jobs.workshop, [job]);
  assert.deepEqual(Object.keys(back.base.jobs).sort(), ["armor", "crate", "production", "workshop"]);
  assert.equal(back.base.rigSince, null);
});

test("Hash power counts a card found in that raid", () => {
  const account = base();
  assert.equal(story.filter((m) => m.side && !m.goals.some((goal) => goal.at)).length, 1);
  account.missions.done = ["radioCheck", "clearSignal", "wayOut", "signal", "deadCircuits", "spareParts"];
  account.missions.taken = ["hashPower"];
  const state = () => missionAt(account, "story:hashPower").state;
  const out = (found) => record(account, { on: "extract", value: 0, found });
  assert.equal(state(), "open");
  out([]);
  assert.equal(state(), "open");
  out(["wire", "gpu"]);
  assert.equal(state(), "ready");
});

test("Bulk sale leaves things for the base", () => {
  const account = starter();
  account.stash.push("gpu", "fuel", "sealedCrate", "militaryCrate", "coin");
  assert.deepEqual(spares(account).map(({ id }) => id), ["coin"]);
  assert.equal(finds.tools.gpu, 0.06);
});

test("The Armor bench strips guns and gives their attachments back", () => {
  const account = base("armor");
  account.stash.push("ak+scope+silencer", "knife");
  const [choice, ...rest] = choices(account, "armor");
  assert.equal(rest.length, 0);
  assert.ok(choice.strip);
  assert.ok(startJob(account, "armor", choice.key, T0));
  assert.deepEqual(
    takeJob(load(account), "armor", 0, T0 + 10 * minute).sort(),
    ["scope", "silencer", "weaponParts", "weaponParts", "weaponParts"],
  );
  // A gun from the shop is worth far more than its parts.
  for (const [id, n] of Object.entries(gunParts))
    assert.ok(n * itemInfo("weaponParts").price < itemInfo(id).price / 4, id);
});

test("The bulk sale leaves what the modules and the next safe case can use", () => {
  const account = base("workshop");
  account.base.owned = ["workshop"];
  account.base.levels.workshop = 3;
  account.xp = levelStart(10);
  account.stash.push("lens", "lens", "lens", "gear", "gear", "gear", "watch");
  assert.deepEqual(spares(account, baseNeeds(account)).map(({ id }) => id), ["lens", "gear", "watch"]);
});
