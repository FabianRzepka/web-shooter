import test from "node:test";
import assert from "node:assert/strict";
import { allItems, bring, buyCase, caseLimit, caseOf, caseOffer, cases, caseTakes, fillCase, held, kindOf, ownedOf, readCases, sortOut, spend, store } from "../src/cases.js";
import { stashCells, stashFits } from "../src/base.js";
import { decorState } from "../src/decor.js";
import { handIn, missionAt, spares } from "../src/missions.js";
import { choices } from "../src/production.js";
import { trade } from "../src/shop.js";
import { levelStart } from "../src/ranks.js";
import { area, items, used } from "../src/rules.js";
import { profileKey, readProfile, rememberStorage, shiftItem, starter, storageGrid } from "../src/profile.js";

const rich = () => {
  const account = starter(5e6);
  account.xp = levelStart(45);
  account.stash.push(...Array(10).fill("gear"), ...Array(5).fill("cpu"), ...Array(8).fill("weaponParts"));
  return account;
};
const load = (account) =>
  readProfile({ getItem: (k) => (k === profileKey ? JSON.stringify(account) : null) });

test("Every item has one kind of case and no case holds another", () => {
  for (const id of Object.keys(items)) assert.ok(cases[caseOf(id)], id);
  const kinds = { gear: "parts", documents: "parts", goldKey: "parts", gpu: "parts", techCrate: "parts", med: "supplies", antibiotics: "supplies", surgicalKit: "supplies", energyDrink: "supplies", energy: "supplies", "energy~3": "supplies", reflex: "supplies", rangeChip: "supplies", armor: "supplies", spark: "guns", "ak+scope": "guns", vest: "guns", helmetHP10: "guns", militaryPack: "guns", knife: "guns" };
  for (const [id, kind] of Object.entries(kinds)) assert.equal(caseOf(id), kind, id);
  assert.ok(caseTakes("partsCase2", "gear"));
  assert.ok(!caseTakes("partsCase", "med"));
  assert.ok(!caseTakes("partsCase", "partsCase2"));
  for (const { item, cells } of Object.values(cases)) assert.ok(cells >= area(item) * 6);
});

test("A bought case lies in the stash, empty until the player fills it", () => {
  const account = rich(),
    room = stashCells(account);
  assert.equal(caseOffer(account, "parts").state, "open");
  assert.ok(buyCase(account, "parts"));
  assert.equal(account.credits, 5e6 - cases.parts.price);
  assert.equal(held(account, "gear"), 5);
  assert.equal(stashCells(account), room);
  assert.ok(account.stash.includes("partsCase"));
  assert.deepEqual([...account.cases.partsCase], []);
  store(account, "coin");
  assert.ok(account.stash.includes("coin"));
  assert.ok(buyCase(account, "parts"));
  assert.equal(ownedOf(account, "parts"), caseLimit);
  assert.equal(caseOffer(account, "parts").state, "owned");
  assert.equal(buyCase(account, "parts"), false);
  // Each of the two keeps its own things.
  assert.equal(fillCase(account, "partsCase2"), 14);
  assert.equal(account.cases.partsCase.length, 0);
  assert.equal(allItems(account).filter((id) => !kindOf(id)).length, 14);
  account.xp = 0;
  assert.equal(caseOffer(account, "guns").state, "level");
});

test("A full stash has no place for a case", () => {
  const account = rich();
  while (used(account.stash) < stashCells(account)) account.stash.push("coin");
  // The five CPUs it costs leave a gap that is not a square of four.
  const { state } = caseOffer(account, "supplies");
  assert.equal(state, "open");
  account.stash.push(...Array(8).fill("coin"));
  assert.equal(caseOffer(account, "supplies").state, "full");
  assert.equal(buyCase(account, "supplies"), false);
  assert.deepEqual(account.cases, {});
});

test("Things move between the stash and a case and lose nothing", () => {
  const account = rich();
  buyCase(account, "parts");
  const box = account.cases.partsCase;
  const at = account.stash.indexOf("cpu");
  assert.ok(shiftItem(account.stash, at, box, 8));
  assert.equal(storageGrid(box, 30)[8], 0);
  assert.equal(held(account, "cpu"), 5);
  // On a taken cell it lands on the first free one.
  assert.ok(shiftItem(account.stash, account.stash.indexOf("gear"), box, 8));
  assert.equal(box.length, 2);
  assert.ok(shiftItem(box, 0, account.stash));
  assert.deepEqual([...box], ["gear"]);
  while (used(box) < 30) box.push("coin");
  assert.equal(shiftItem(account.stash, account.stash.indexOf("gear"), box), false);
  assert.equal(held(account, "gear"), 5);
  // Something that does not belong there leaves the case, also into a full stash.
  box.pop();
  box.push("spark");
  assert.deepEqual(sortOut(account), ["spark"]);
  assert.ok(account.stash.includes("spark"));
});

test("Missions, benches, decorations and sales see what lies in a case", () => {
  const account = rich();
  account.stash.push("gear", "gear", "gear", "gear", "gear");
  buyCase(account, "parts");
  spend(account, { weaponParts: 8, gear: 5 });
  account.stash.push("coin", "coin", "coin", "powerCell", "powerCell", "powerCell", "wire", "wire", "wire", "wire", "lens");
  fillCase(account, "partsCase");
  assert.deepEqual([...account.stash], ["partsCase"]);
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
  const all = spares(account);
  assert.equal(all[0].list, account.cases.partsCase);
  assert.ok(all.every(({ id }) => !kindOf(id)));
});

test("Purchases stay in the stash", () => {
  const account = rich();
  buyCase(account, "supplies");
  assert.ok(trade(account, "med", 5));
  assert.equal(account.cases.supplyCase.length, 0);
  assert.ok(account.stash.some((id) => id.startsWith("med")));
  while (used(account.stash) < stashCells(account)) account.stash.push("coin");
  assert.equal(stashFits(account, "coin"), false);
});

test("The Weapons tab borrows from the cases and puts the rest back", () => {
  const account = rich();
  buyCase(account, "guns");
  account.stash.push(...Array(8).fill("weaponParts"));
  account.cases.weaponCase.push("spark", "vest");
  const putBack = bring(account, (id) => id === "spark");
  account.stash[account.stash.indexOf("spark")] = "spark+silencer";
  putBack();
  assert.deepEqual([...account.cases.weaponCase], ["vest", "spark+silencer"]);
  assert.ok(!account.stash.includes("spark"));
});

test("Cases survive saving, also with the places of their things", () => {
  const account = rich();
  buyCase(account, "parts");
  shiftItem(account.stash, account.stash.indexOf("cpu"), account.cases.partsCase, 17);
  rememberStorage(account);
  const back = load(account);
  assert.deepEqual(back.cases, account.cases);
  assert.deepEqual([...back.stash], [...account.stash]);
  assert.equal(storageGrid(back.cases.partsCase, 30)[17], 0);
  const old = rich();
  delete old.cases;
  assert.deepEqual(load(old).cases, {});
  // Things of a newer build wait outside, like those of the stash.
  account.cases.partsCase.push("futureItem");
  assert.deepEqual(load(account).aside, ["futureItem"]);
});

test("Cases of the first build and damaged saves lose nothing", () => {
  const account = rich();
  account.cases = {
    parts: { owned: 2, items: [...Array(40).fill("coin"), "gpu"] },
    supplies: { owned: 0, items: [] },
    guns: { owned: 1, items: ["spark", "vest"] },
  };
  const back = load(account);
  assert.deepEqual(Object.keys(back.cases).sort(), ["partsCase", "partsCase2", "weaponCase"]);
  assert.equal(held(back, "coin"), 40);
  assert.equal(held(back, "gpu"), 1);
  assert.deepEqual([...back.cases.weaponCase], ["spark", "vest"]);
  for (const id of Object.keys(back.cases)) assert.equal(back.stash.filter((x) => x === id).length, 1);
  assert.deepEqual(load(back).cases, back.cases);
  // A tile without contents and contents without a tile are both a case.
  const stash = ["weaponCase", "weaponCase"];
  const { cases: read, lost } = readCases({ partsCase: ["coin", "spark", 5] }, stash);
  assert.deepEqual(stash, ["weaponCase", "partsCase"]);
  assert.deepEqual([...read.partsCase], ["coin"]);
  assert.deepEqual([...read.weaponCase], []);
  assert.deepEqual(lost, ["spark"]);
});
