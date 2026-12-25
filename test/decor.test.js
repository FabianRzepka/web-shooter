import test from "node:test";
import assert from "node:assert/strict";
import { buyDecor, decor, decorBonus, decorState } from "../src/decor.js";
import { newBase, readBase } from "../src/base.js";
import { baseNeeds } from "../src/production.js";
import { perksOf } from "../src/skills.js";
import { items, perk, weightLimit } from "../src/rules.js";
import { operator, starter } from "../src/profile.js";
import { levelStart } from "../src/ranks.js";
import { story } from "../src/missions.js";

test("A decoration needs its level, its parts and credits", () => {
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
  assert.ok(buyDecor(account, "gym"));
  assert.equal(account.credits, 0);
  assert.equal(account.stash.filter((id) => id === "weaponParts").length, 1);
  assert.equal(buyDecor(account, "gym"), false);
  assert.deepEqual(readBase(account.base, []).decor, ["gym"]);
  assert.deepEqual(readBase({ ...newBase(), decor: ["sofa"] }, []).decor, []);
});

test("The gym adds to the plain operator, to Mule and to Hound, the rest never reaches raids", () => {
  const account = Object.assign(starter(), { xp: levelStart(50) });
  const values = () => {
    const p = { perks: perksOf(account) };
    return [weightLimit(p), perk(p, "stamina")];
  };
  assert.deepEqual(values(), [18, 100]);
  account.base.decor = ["neon", "bike", "statue"];
  assert.deepEqual(perksOf(account), {});
  account.base.decor.push("gym");
  assert.deepEqual(values(), [20, 105]);
  assert.equal(operator(account).stamina, 105);
  account.skills = ["Mule"];
  assert.deepEqual(values(), [24, 105]);
  account.missions.done.push(...story.filter(({ contact }) => contact === "hound").map(({ id }) => id));
  assert.deepEqual(values(), [24, 120]);
  assert.deepEqual(values(), [24, 120], "asking twice adds once");
});

test("Bonuses add up over the owned decorations only", () => {
  const account = starter(),
    all = () => ["offers", "marketMinutes", "taskPay"].map((name) => decorBonus(account, name));
  assert.deepEqual(all(), [0, 0, 0]);
  account.base.decor = ["neon"];
  assert.deepEqual(all(), [1, 0, 0]);
  account.base.decor = Object.keys(decor);
  assert.deepEqual(all(), [1, 30, 0.1]);
  assert.equal(decorBonus({}, "offers"), 0);
});

test("Decorations ask for things that exist", () => {
  for (const { from } of Object.values(decor)) for (const id of Object.keys(from)) assert.ok(items[id], id);
});
