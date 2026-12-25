import test from "node:test";
import assert from "node:assert/strict";
import { cargoAction, deploy, operator, profileKey, readProfile, rememberStorage, settle, starter, vaultIn } from "../src/profile.js";
import { carried, items, vaultFits } from "../src/rules.js";
import { levelStart } from "../src/ranks.js";
import { nextVault, upgradeVault, vaultCells } from "../src/vault.js";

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
  const p = operator(starter());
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

test("The case survives death, extraction and a closed tab", () => {
  for (const won of [false, true]) {
    const account = Object.assign(starter(), { xp: levelStart(30) });
    account.base.vault = 3;
    account.kit.vault = ["keycard"];
    const p = operator(account);
    assert.equal(p.vaultCells, 4);
    deploy(account);
    assert.deepEqual(load(account).kit.vault, ["keycard"]);
    p.bag = ["cpu"];
    p.vault.push("watch");
    settle(account, p, won);
    assert.deepEqual(account.kit.vault, ["keycard"]);
    assert.deepEqual([...account.stash].sort(), won ? ["cpu", "watch"] : ["watch"]);
    assert.deepEqual(load(account).kit.vault, ["keycard"]);
  }
});

test("The Safe pocket does not save a second copy from the case", () => {
  const account = starter();
  const p = operator(account);
  deploy(account);
  p.perks = { ...p.perks, pocket: true };
  p.vault = ["silverCase"];
  p.pockets = ["cpu"];
  settle(account, p, false);
  assert.deepEqual([...account.stash].sort(), ["cpu", "silverCase"]);
});

test("The case grows by level for credits and parts", () => {
  const account = starter(1e6);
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
