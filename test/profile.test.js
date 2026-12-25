import test from "node:test";
import assert from "node:assert/strict";
import { profileKey, readProfile, rememberStorage, starter } from "../src/profile.js";
import { items, quickItems } from "../src/rules.js";

const load = (account) => {
  const saved = JSON.stringify(account);
  return readProfile({ getItem: (key) => (key === profileKey ? saved : null) });
};
const newer = () => {
  const account = starter(5000);
  account.stash.push("med", "futureThing", "watch");
  rememberStorage(account);
  Object.assign(account.kit, {
    bag: ["futureThing~2", "coin"],
    pockets: ["futureThing"],
    mags: ["futureMag"],
    quickSlots: ["bandage", "futureBomb", "med", "armor"],
    futureBomb: 2,
  });
  account.kit.worn.vest = "futureVest";
  account.kit.mods[1] = { optic: "reflex", module: "futureChip" };
  return account;
};

test("A save with things from another build loads and keeps everything this one knows", () => {
  const account = load(newer());
  assert.deepEqual(account.kit.quickSlots, ["bandage", "med", "armor", "frag"]);
  assert.deepEqual(account.kit.bag, ["coin"]);
  assert.deepEqual(account.kit.pockets, []);
  assert.deepEqual(account.kit.mags, []);
  assert.deepEqual(account.kit.mods[1], { optic: "reflex" });
  assert.equal(account.kit.worn.vest, undefined);
  assert.equal(account.credits, 5000);
  assert.ok(account.stash.includes("med") && account.stash.includes("watch"));
  assert.ok(account.stash.every((id) => Object.hasOwn(items, id)));
  assert.deepEqual([...account.aside].sort(), [
    "futureBomb", "futureBomb", "futureChip", "futureMag", "futureThing", "futureThing", "futureThing~2", "futureVest",
  ]);
  rememberStorage(account);
  assert.deepEqual(load(account).aside, account.aside, "a second start neither loses nor doubles them");
});

test("Things that waited return to the stash once the game knows them", () => {
  const account = load(newer());
  items.futureThing = { name: "Future thing", value: 1, icon: "gem", grade: "grey" };
  try {
    const later = load(account);
    assert.equal(later.stash.filter((id) => id === "futureThing").length, 2);
    assert.ok(!later.aside.includes("futureThing"));
    assert.equal(load(later).stash.filter((id) => id === "futureThing").length, 2);
  } finally {
    delete items.futureThing;
  }
});

test("A plain save has nothing set aside, and missing quick slots come back", () => {
  const account = starter();
  assert.equal(load(account).aside, undefined);
  account.kit.quickSlots = ["armor"];
  assert.deepEqual(load(account).kit.quickSlots, ["armor", ...quickItems.filter((id) => id !== "armor")]);
});

test("Unknown things in a queue of the base wait too, and known jobs go on", () => {
  const account = starter();
  account.base.jobs.production = [
    { key: "futureBomb", time: 480000, ends: 5e11, out: ["futureBomb", "futureBomb"] },
    { key: "med", time: 480000, ends: 5e11, out: ["med"] },
  ];
  account.base.drone.load = ["coin", "futureThing"];
  const next = load(account);
  assert.deepEqual([...next.aside].sort(), ["futureBomb", "futureBomb", "futureThing"]);
  assert.deepEqual(next.base.drone.load, ["coin"]);
  assert.deepEqual(next.base.jobs.production.map(({ out }) => out), [["med"]]);
  assert.deepEqual(load(next).aside, next.aside);
});

test("A sniper with a part from another build waits whole instead of stopping the loading", () => {
  const account = starter();
  account.stash.push("summit+futureSight+silencer", "coin");
  account.kit.mods[2] = { optic: "futureSight", muzzle: "phantom" };
  rememberStorage(account);
  const read = load(account);
  assert.deepEqual([...read.stash], ["coin"]);
  assert.deepEqual(read.kit.mods[2], { muzzle: "phantom" });
  assert.deepEqual([...read.aside].sort(), ["futureSight", "summit+futureSight+silencer"]);
});

test("Grenades from the bench of an earlier build come home, waiting or still in the queue", () => {
  const account = starter();
  account.aside = ["frag", "frag"];
  account.base.jobs.production = [
    { key: "frag", time: 480000, ends: 1, out: ["frag", "frag"] },
  ];
  const next = load(account);
  assert.equal(next.aside, undefined);
  const count = (list) =>
    list.reduce((n, id) => n + (id === "frag" ? 1 : +(id.match(/^frag~(\d+)$/)?.[1] ?? 0)), 0);
  assert.equal(count(next.stash), 2);
  assert.equal(count(next.base.jobs.production.flatMap(({ out }) => out)), 2);
});
