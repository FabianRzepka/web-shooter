import test from "node:test";
import assert from "node:assert/strict";
import { buyDecor, decor, decorState } from "../src/decor.js";
import { newBase, readBase } from "../src/base.js";
import { baseNeeds } from "../src/production.js";
import { perksOf } from "../src/skills.js";
import { items } from "../src/rules.js";
import { starter } from "../src/profile.js";
import { levelStart } from "../src/ranks.js";

test("A decoration needs its level, its parts and credits, and changes no numbers", () => {
  const account = Object.assign(starter(399999), { xp: levelStart(37) });
  account.stash.splice(0, account.stash.length, ...account.stash.filter((id) => id !== "weaponParts"));
  assert.equal(decorState(account, "gym"), "level");
  account.xp = levelStart(38);
  assert.equal(decorState(account, "gym"), "items");
  assert.equal(baseNeeds(account).weaponParts, 6);
  account.stash.push(...Array(7).fill("weaponParts"));
  assert.equal(decorState(account, "gym"), "credits");
  assert.equal(buyDecor(account, "gym"), false);
  account.credits++;
  const perks = perksOf(account);
  assert.ok(buyDecor(account, "gym"));
  assert.equal(account.credits, 0);
  assert.equal(account.stash.filter((id) => id === "weaponParts").length, 1);
  assert.equal(buyDecor(account, "gym"), false);
  assert.deepEqual(perksOf(account), perks);
  assert.deepEqual(readBase(account.base, []).decor, ["gym"]);
  assert.deepEqual(readBase({ ...newBase(), decor: ["sofa"] }, []).decor, []);
});

test("Decorations ask for things that exist", () => {
  for (const { from } of Object.values(decor)) for (const id of Object.keys(from)) assert.ok(items[id], id);
});
