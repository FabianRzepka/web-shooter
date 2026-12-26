import test from "node:test";
import assert from "node:assert/strict";
import { allItems, bring, buyCase, caseCells, caseLimit, caseOf, caseOffer, cases, fillCases, held, readCases, sortOut, spend, store } from "../src/cases.js";
import { sizeStash, stashCells, stashFits, storeAll } from "../src/base.js";
import { decorState } from "../src/decor.js";
import { handIn, missionAt, spares } from "../src/missions.js";
import { choices } from "../src/production.js";
import { trade } from "../src/shop.js";
import { levelStart } from "../src/ranks.js";
import { items, used } from "../src/rules.js";
import { profileKey, readProfile, starter } from "../src/profile.js";

const rich = () => {
  const account = starter(5e6);
  account.xp = levelStart(45);
  account.stash.push(...Array(5).fill("gear"), ...Array(5).fill("cpu"), ...Array(8).fill("weaponParts"));
  return account;
};
const load = (account) =>
  readProfile({ getItem: (k) => (k === profileKey ? JSON.stringify(account) : null) });

test("Every item has one kind of case", () => {
  for (const id of Object.keys(items)) assert.ok(cases[caseOf(id)], id);
  const kinds = { gear: "parts", documents: "parts", goldKey: "parts", gpu: "parts", techCrate: "parts", med: "supplies", antibiotics: "supplies", surgicalKit: "supplies", energyDrink: "supplies", energy: "supplies", "energy~3": "supplies", reflex: "supplies", rangeChip: "supplies", armor: "supplies", spark: "guns", "ak+scope": "guns", vest: "guns", helmetHP10: "guns", militaryPack: "guns", knife: "guns" };
  for (const [id, kind] of Object.entries(kinds)) assert.equal(caseOf(id), kind, id);
});

test("A case costs credits, parts and a few cells and takes in what belongs there", () => {
  const account = rich(),
    before = stashCells(account);
  account.stash.push("coin", "watch", "med");
  assert.equal(caseOffer(account, "parts").state, "open");
  assert.ok(buyCase(account, "parts"));
  assert.equal(account.credits, 5e6 - cases.parts.price);
  assert.equal(stashCells(account), before - cases.parts.takes);
  assert.equal(caseCells(account), cases.parts.takes);
  assert.deepEqual([...account.stash], ["med"]);
  assert.equal(held(account, "gear"), 0);
  assert.equal(account.cases.parts.items.length, 15);
  // Two of a kind work as one, a third does not exist.
  account.stash.push(...Array(5).fill("gear"));
  assert.ok(buyCase(account, "parts"));
  assert.equal(caseOffer(account, "parts").state, "owned");
  assert.equal(buyCase(account, "parts"), false);
  assert.equal(account.cases.parts.owned, caseLimit);
  for (let i = 0; i < 39; i++) assert.ok(store(account, "coin"));
  assert.equal(used(account.cases.parts.items), 54);
  store(account, "coin");
  assert.equal(account.stash.at(-1), "coin");
  account.xp = 0;
  assert.equal(caseOffer(account, "guns").state, "level");
  for (const { cells, takes } of Object.values(cases)) assert.ok(cells >= takes * 6);
});

test("A full stash can still buy a case that empties it", () => {
  const account = rich();
  while (used(account.stash) < stashCells(account)) account.stash.push("coin");
  assert.equal(caseOffer(account, "parts").state, "open");
  const all = allItems(account).length;
  assert.ok(buyCase(account, "parts"));
  assert.equal(allItems(account).length, all - 5);
  assert.ok(used(account.stash) <= stashCells(account));
  const guns = starter(1e6);
  guns.xp = levelStart(45);
  guns.stash.push(...Array(8).fill("weaponParts"));
  while (used(guns.stash) < stashCells(guns)) guns.stash.push("coin");
  guns.stash.push("coin", "coin", "coin", "coin");
  assert.equal(caseOffer(guns, "guns").state, "full");
  assert.equal(guns.cases.guns.owned, 0);
  assert.equal(guns.cases.guns.items.length, 0);
});

test("Missions, benches, decorations and sales see what lies in a case", () => {
  const account = rich();
  buyCase(account, "parts");
  spend(account, { weaponParts: 8 });
  storeAll(account, ["coin", "coin", "coin", "powerCell", "powerCell", "powerCell", "wire", "wire", "wire", "wire", ...Array(5).fill("gear"), "lens"]);
  assert.equal(account.stash.length, 0);
  account.missions.done = ["radioCheck", "clearSignal", "wayOut"];
  account.missions.taken = ["openingOffer"];
  assert.equal(handIn(account, "story:openingOffer"), 3);
  assert.equal(missionAt(account, "story:openingOffer").state, "ready");
  assert.equal(decorState(account, "neon"), "open");
  account.base.modules[0] = "workshop";
  account.base.owned = ["workshop"];
  assert.equal(choices(account, "workshop")[0].state, "open");
  spend(account, { lens: 1 });
  assert.equal(held(account, "lens"), 0);
  const [{ list, i, id }] = spares(account);
  assert.equal(list, account.cases.parts.items);
  assert.equal(list[i], id);
});

test("Purchases go into the case and count its room", () => {
  const account = rich();
  account.stash.push(...Array(5).fill("cpu"));
  buyCase(account, "supplies");
  while (used(account.stash) < stashCells(account)) account.stash.push("coin");
  assert.ok(stashFits(account, "med"));
  assert.equal(stashFits(account, "coin"), false);
  assert.ok(trade(account, "med", 5));
  assert.equal(held(account, "med"), 5);
  assert.ok(account.cases.supplies.items.length);
});

test("Wrong things leave a case, also over the limit of the stash", () => {
  const account = rich();
  buyCase(account, "parts");
  account.cases.parts.items.push("spark");
  assert.deepEqual(sortOut(account), ["spark"]);
  assert.ok(account.stash.includes("spark"));
  assert.deepEqual(sortOut(account), []);
  bring(account, (id) => id === "cpu");
  assert.equal(account.stash.filter((id) => id === "cpu").length, 5);
  fillCases(account);
  assert.ok(!account.stash.includes("cpu"));
});

test("Cases survive saving, older profiles and damaged saves", () => {
  const account = rich();
  buyCase(account, "parts");
  const back = load(account);
  assert.deepEqual(back.cases, account.cases);
  assert.equal(stashCells(back), stashCells(account));
  assert.ok(store(back, "coin"));
  assert.equal(back.stash.length, account.stash.length);
  const old = rich();
  delete old.cases;
  assert.deepEqual(load(old).cases, starter().cases);
  // Things of a newer build wait outside, like those of the stash.
  account.cases.parts.items.push("futureItem");
  assert.deepEqual(load(account).aside, ["futureItem"]);
  const { cases: read, lost } = readCases({ parts: { owned: 0, items: ["coin"] }, guns: { owned: 9, items: ["spark", "coin", 5] }, supplies: "no" });
  assert.equal(read.guns.owned, caseLimit);
  assert.deepEqual([...read.guns.items], ["spark"]);
  assert.deepEqual(lost, ["coin", "coin"]);
  sizeStash(back);
});
