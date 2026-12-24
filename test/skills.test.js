import test from "node:test";
import assert from "node:assert/strict";
import {
  contactPerks,
  freePoints,
  learn,
  perksOf,
  readSkills,
  resetPrice,
  resetSkills,
  skills,
  skillState,
} from "../src/skills.js";
import { contacts } from "../src/missions.js";
import { levelStart } from "../src/ranks.js";
import {
  arms,
  fresh,
  perk,
  quickMax,
  sellPrice,
  staminaStep,
  tick,
  use,
  weightLimit,
} from "../src/rules.js";
import { beginSupply } from "../src/supplies.js";
import {
  advanceSearch,
  beginSearch,
  finds,
  rollSupply,
  searchTime,
} from "../src/loot.js";
import { operator, pocketed, settle, starter } from "../src/profile.js";
import { classes, classKit } from "../src/tdm.js";

const at = (level) => Object.assign(starter(100000), { xp: levelStart(level) });
const withPerks = (perks) => Object.assign(fresh(), { perks });

test("Points follow the level and the tree opens step by step", () => {
  const account = at(4);
  assert.equal(skills.length, 18);
  assert.equal(freePoints(account), 0);
  assert.equal(skillState(account, "Calm hands"), "points");
  account.xp = levelStart(25);
  assert.equal(freePoints(account), 5);
  assert.equal(learn(account, "Field walk"), false);
  assert.ok(learn(account, "Calm hands"));
  assert.equal(learn(account, "Calm hands"), false);
  assert.equal(learn(account, "Plate carrier"), false);
  assert.ok(learn(account, "Field walk"));
  assert.ok(learn(account, "Plate carrier"));
  assert.equal(skillState(account, "Deep pouch"), "closed");
  assert.equal(learn(account, "Field kit"), false);
  assert.ok(learn(account, "Thick skin"));
  assert.ok(learn(account, "Field kit"));
  assert.equal(freePoints(account), 0);
  assert.equal(learn(account, "Deep breath"), false);
});

test("A reset costs credits and returns every point", () => {
  const account = at(25);
  assert.equal(resetSkills(account), false);
  learn(account, "Calm hands");
  account.credits = resetPrice - 1;
  assert.equal(resetSkills(account), false);
  account.credits = resetPrice;
  assert.ok(resetSkills(account));
  assert.equal(account.credits, 0);
  assert.equal(freePoints(account), 5);
});

test("A saved list never holds more than the tree allows", () => {
  const xp = levelStart(10);
  assert.deepEqual(readSkills(["Calm hands", "Field walk", "Thick skin"], xp), ["Calm hands", "Field walk"]);
  assert.deepEqual(readSkills(["Field kit", "nope", 4], xp), []);
  assert.deepEqual(readSkills("x", xp), []);
});

test("Perks change raids but not health, damage or team deathmatch", () => {
  const all = [...skills.map((s) => s.perks), ...Object.values(contactPerks).map((x) => x[2])];
  assert.deepEqual(Object.keys(contactPerks), Object.keys(contacts));
  for (const perks of all)
    for (const name of Object.keys(perks)) {
      assert.notEqual(perk({}, name), undefined, name);
      assert.notEqual(perks[name], perk({}, name), name);
    }
  const account = at(50);
  learn(account, "Deep breath");
  const p = operator(account);
  assert.equal(p.perks.recovery, 0.75);
  assert.equal(p.hp, 100);
  assert.equal(fresh().perks, undefined);
  assert.equal(classKit(classes[0]).perks, undefined);
  assert.ok(arms.length);
});

test("Survival perks work", () => {
  const p = withPerks({ bandage: 24, stopBleed: true, bleed: 1.5, care: 0.9, quick: 5 });
  Object.assign(p, { hp: 40, bleeding: true, med: 1, bandage: 2, time: 100 });
  const plain = Object.assign(fresh(), { hp: 40, med: 1 });
  assert.ok(Math.abs(beginSupply(p, "med").duration / beginSupply(plain, "med").duration - 0.9) < 1e-9);
  tick(p, 3, 100);
  assert.equal(p.hp, 38);
  use(p, "med");
  assert.equal(p.bleeding, false);
  assert.equal(p.hp, 88);
  p.hp = 40;
  use(p, "bandage");
  assert.equal(p.hp, 64);
  assert.equal(quickMax(p), 5);
  assert.equal(quickMax(fresh()), 4);
  assert.equal(weightLimit(withPerks({ kg: 38 })), 38);
  assert.equal(sellPrice("spark", 0.12), 6240);
});

test("Mobility perks work", () => {
  const run = (perks) => {
    const p = withPerks(perks);
    p.stamina = perk(p, "stamina");
    for (let i = 0; i < 60; i++) staminaStep(p, 1 / 60, true);
    return p.stamina;
  };
  assert.ok(Math.abs(run({}) - 84) < 0.01);
  assert.ok(Math.abs(run({ sprint: 0.92 }) - 85.28) < 0.01);
  assert.ok(Math.abs(run({ stamina: 115 }) - 99) < 0.01);
  const rest = withPerks({ stamina: 115 });
  for (let i = 0; i < 600; i++) staminaStep(rest, 1 / 60, false);
  assert.equal(rest.stamina, 115);
});

test("Scavenger perks speed up the search", () => {
  const p = withPerks({ search: 0.85, bigSearch: 0.7 });
  assert.ok(Math.abs(searchTime("coin", p) - 0.85 * searchTime("coin")) < 0.006);
  assert.ok(searchTime("vest", p) < 0.7 * searchTime("vest"));
  const crate = { loot: ["coin"] };
  beginSearch(crate);
  assert.equal(advanceSearch(crate, searchTime("coin", p) + 1e-6, p), 1);
});

test("Every new item has a container it comes from", () => {
  const found = new Set();
  for (const type of Object.keys(finds))
    for (let i = 0; i < 1500; i++)
      rollSupply(type).forEach((id) => found.add(id));
  for (const id of ["wire", "oil", "blood", "weaponParts", "antibiotics", "cpu", "lens", "powerCell", "watch", "drive", "surgicalKit", "silverCase", "documents"])
    assert.ok(found.has(id), id);
});

test("The Safe pocket saves one small item, but nothing legendary", () => {
  assert.equal(pocketed(["documents", "watch", "surgicalKit", "wire"]), "watch");
  assert.equal(pocketed(["documents"]), null);
  for (const [perks, kept] of [[{ pocket: true }, ["watch"]], [{}, []]]) {
    const account = starter();
    account.inRaid = true;
    const p = Object.assign(operator(account), { bag: ["watch", "wire"], perks });
    settle(account, p, false);
    assert.deepEqual([...account.stash], kept);
  }
});

test("Learned skills and finished contacts add up", () => {
  const account = at(50);
  learn(account, "Calm hands");
  for (const id of ["longNight"]) account.missions.done.push(id);
  assert.deepEqual(perksOf(account), { care: 0.9, bandage: 24, med: 60 });
});

test("Scrounger takes the place of Mission sense and adds a find to some crates", () => {
  const read = readSkills(["Mission sense", "Light fingers"], levelStart(25));
  assert.deepEqual(read, ["Scrounger", "Light fingers"]);
  const p = withPerks({ extra: 0.1 }),
    open = (type, player, roll) => {
      const c = { type, loot: ["wire"] };
      beginSearch(c, player, () => roll);
      return c.hidden;
    };
  assert.equal(open("tools", p, 0.05).length, 2);
  assert.ok(open("tools", p, 0.05)[1] in finds.tools);
  assert.equal(open("tools", p, 0.1).length, 1);
  assert.equal(open("tools", fresh(), 0).length, 1);
  // Bodies and dropped things have no pool of their own.
  assert.equal(open(undefined, p, 0).length, 1);
});
