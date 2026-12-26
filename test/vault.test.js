import test from "node:test";
import assert from "node:assert/strict";
import { cargoAction, closeVault, deploy, operator, profileKey, readProfile, rememberStorage, settle, starter, vaultIn } from "../src/profile.js";
import { carried, items, vaultFits } from "../src/rules.js";
import { levelStart } from "../src/ranks.js";
import { caseShape, nextVault, rentLeft, rentState, rentTime, rentVault, upgradeVault, vaultCells, vaultLevels } from "../src/vault.js";

const T0 = 1e12;
const rented = (account = starter()) => {
  account.base.rent = Date.now() + rentTime;
  return account;
};
const load = (account) => {
  rememberStorage(account);
  const saved = JSON.stringify(account);
  return readProfile({ getItem: (key) => (key === profileKey ? saved : null) });
};

test("Only small precious things fit in the safe case", () => {
  for (const id of ["goldKey", "keycard", "gear", "cpu", "coin", "watch"]) assert.ok(vaultFits(id), id);
  for (const id of ["gpu", "bullion", "fuel", "scope", "kite", "helmet", "energy", "med", "knife", "surgicalKit"])
    assert.ok(items[id] && !vaultFits(id), id);
});

test("The case holds one thing at first, and a second one changes places with it", () => {
  const p = operator(rented());
  p.bag = ["coin", "scope", "keycard"];
  assert.equal(vaultIn(p, null, { act: "bagItem", i: 1, item: "scope" }, 0), false);
  assert.ok(vaultIn(p, null, { act: "bagItem", i: 0, item: "coin" }, 0));
  assert.equal(vaultIn(p, null, { act: "bagItem", i: 1, item: "keycard" }, 1), false);
  assert.ok(vaultIn(p, null, { act: "bagItem", i: 1, item: "keycard" }, 0));
  assert.deepEqual(p.vault, ["keycard"]);
  assert.deepEqual([...p.bag].sort(), ["coin", "scope"]);
  assert.ok(carried(p).includes("keycard"));
  assert.ok(cargoAction(p, null, "fast", { act: "vault", i: 0, item: "keycard" }));
  assert.deepEqual(p.vault, []);
});

test("The biggest case takes four different things and returns them, also after a reload", () => {
  const things = ["goldKey", "keycard", "watch", "coin"];
  const account = rented();
  account.base.vault = 3;
  const p = operator(account);
  p.bag = [...things, "cpu"];
  for (const [k, item] of things.entries())
    assert.ok(vaultIn(p, null, { act: "bagItem", i: p.bag.indexOf(item), item }, k), item);
  assert.equal(vaultIn(p, null, { act: "bagItem", i: 0, item: "cpu" }, 4), false);
  account.kit.vault = [...p.vault];
  const again = operator(load(account));
  assert.deepEqual(again.vault, things);
  again.bag = [];
  for (const item of things) assert.ok(cargoAction(again, null, "fast", { act: "vault", i: 0, item }), item);
  assert.deepEqual(again.vault, []);
  assert.deepEqual([...again.bag, ...again.pockets].sort(), [...things].sort());
});

test("Every size of the case is a corner of the drawn one", () => {
  assert.deepEqual(caseShape, [2, 2]);
  // The open tiles run row by row, so a size must fill whole rows of the drawing or stay in the first one.
  for (const { shape: [w, h] } of vaultLevels) assert.ok(w <= caseShape[0] && h <= caseShape[1] && (h === 1 || w === caseShape[0]));
});

test("The case survives death, extraction and a closed tab", () => {
  for (const won of [false, true]) {
    const account = Object.assign(rented(), { xp: levelStart(30) });
    account.base.vault = 3;
    account.kit.vault = ["keycard"];
    const p = operator(account);
    assert.equal(p.vaultCells, 4);
    deploy(account);
    assert.deepEqual(load(account).kit.vault, ["keycard"]);
    p.bag = ["cpu"];
    p.vault.push("watch");
    settle(account, p, won);
    assert.deepEqual(account.kit.vault, ["keycard", "watch"]);
    assert.deepEqual([...account.stash], []);
    assert.deepEqual([...account.kit.bag], won ? ["cpu"] : []);
    assert.deepEqual(load(account).kit.vault, ["keycard", "watch"]);
  }
});

test("The case is rented by the day, at most two days ahead", () => {
  const account = starter(100000);
  assert.equal(vaultCells(account, T0), 0);
  assert.ok(rentVault(account, T0));
  assert.equal(account.credits, 85000);
  assert.equal(vaultCells(account, T0 + rentTime - 1), 1);
  assert.equal(vaultCells(account, T0 + rentTime), 0);
  assert.ok(rentVault(account, T0));
  assert.equal(rentLeft(account, T0), 2 * rentTime);
  assert.equal(rentState(account, T0), "paid");
  assert.equal(rentVault(account, T0), false);
  // An older rent does not count, and neither does a clock that was moved back.
  assert.ok(rentVault(account, T0 + 5 * rentTime));
  assert.equal(rentLeft(account, T0 + 5 * rentTime), rentTime);
  assert.equal(rentLeft(account, T0), 2 * rentTime);
  account.credits = 14999;
  assert.equal(rentState(account, T0 + 9 * rentTime), "credits");
});

test("Without rent the case empties into the stash, but never in a raid", () => {
  const account = rented();
  account.kit.vault = ["keycard"];
  assert.equal(closeVault(account), false);
  account.base.rent = 0;
  account.inRaid = true;
  assert.equal(closeVault(account), false);
  account.inRaid = false;
  assert.ok(closeVault(account));
  assert.deepEqual([...account.stash], ["keycard"]);
  assert.deepEqual(account.kit.vault, []);
  // The loader does the same.
  const old = starter();
  old.kit.vault = ["goldKey"];
  const back = load(old);
  assert.deepEqual([back.kit.vault, [...back.stash]], [[], ["goldKey"]]);
});

test("The case grows by level for credits and parts", () => {
  const account = rented(starter(1e6));
  assert.equal(nextVault(account).state, "level");
  account.xp = levelStart(10);
  assert.equal(nextVault(account).state, "items");
  account.stash.push("gear", "gear");
  assert.ok(upgradeVault(account));
  assert.equal(account.credits, 920000);
  assert.equal(account.stash.length, 0);
  assert.equal(vaultCells(account), 2);
  account.xp = levelStart(25);
  account.stash.push(...Array(5).fill("gear"), ...Array(5).fill("weaponParts"));
  assert.ok(upgradeVault(account));
  assert.equal(vaultCells(load(account)), 4);
  assert.equal(nextVault(account), null);
});
