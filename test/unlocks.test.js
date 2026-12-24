import test from "node:test";
import assert from "node:assert/strict";
import {
  describe,
  lookState,
  nextUnlocks,
  openedBetween,
  skinState,
  unlockKey,
  unlocks,
} from "../src/unlocks.js";
import { patterns } from "../src/skins.js";
import { levelStart } from "../src/ranks.js";
import { countKill, settleMatch } from "../src/cards.js";
import { profileKey, readProfile, starter } from "../src/profile.js";
import { findGun, parts, togglePart } from "../src/fitting.js";
import { gunIds } from "../src/rules.js";
import { extra, hardToSee, palette, printColor, printColors } from "../src/dyes.js";
import { operator } from "../src/profile.js";

const atLevel = (level, kills = {}) =>
  Object.assign(starter(), { xp: levelStart(level), kills });
const load = (saved) =>
  readProfile({
    getItem: (key) => (key === profileKey ? JSON.stringify(saved) : null),
  });
const [spark, kite, summit, ak, badger] = [0, 1, 2, 3, 4];

test("Every level after the first opens one thing and only room 5 is missing", () => {
  const levels = unlocks.map(({ level }) => level).filter((level) => level > 1);
  assert.equal(new Set(levels).size, levels.length);
  const empty = [];
  for (let level = 2; level <= 50; level++)
    if (!levels.includes(level)) empty.push(level);
  assert.deepEqual(empty, [18]);
  const keys = unlocks.map(unlockKey);
  assert.equal(new Set(keys).size, keys.length);
  for (const entry of unlocks) {
    const { name, type, grade, note } = describe(entry);
    assert.ok(name && type && grade && note, unlockKey(entry));
  }
});

test("Camouflage opens by level for every gun", () => {
  for (const [name, level] of [
    ["Desert Dune", 5],
    ["Forest Grid", 11],
    ["Night Topo", 22],
    ["Urban Shard", 29],
    ["Jungle Tiger", 49],
  ])
    for (const gun of gunIds.keys()) {
      assert.equal(skinState(atLevel(level - 1), name, gun).open, false);
      assert.equal(skinState(atLevel(level), name, gun).open, true);
    }
  assert.ok(skinState(starter(), "Default", spark).open);
});

test("Kill skins count per gun and the pistol and sniper need fewer", () => {
  for (const [name, many, few] of [
    ["Matte Black", 25, 15],
    ["Amber Fade", 100, 50],
    ["Frost Circuit", 200, 100],
  ])
    for (const [gun, need] of [
      [spark, many],
      [ak, many],
      [badger, many],
      [kite, few],
      [summit, few],
    ]) {
      const id = gunIds[gun];
      assert.equal(skinState(atLevel(1, { [id]: need - 1 }), name, gun).open, false);
      const ready = atLevel(1, { [id]: need });
      assert.equal(skinState(ready, name, gun).open, true);
      assert.equal(skinState(ready, name, gun === ak ? spark : ak).open, false);
    }
});

test("Gold Prestige needs level 50 and the kills of that gun", () => {
  const gold = (level, kills, gun) =>
    skinState(atLevel(level, kills), "Gold Prestige", gun).open;
  assert.equal(gold(50, { spark: 299 }, spark), false);
  assert.equal(gold(49, { spark: 300 }, spark), false);
  assert.equal(gold(50, { spark: 300 }, spark), true);
  assert.equal(gold(50, { spark: 300 }, ak), false);
  assert.equal(gold(50, { kite: 150 }, kite), true);
});

test("The kill that meets a condition reports the skin once", () => {
  const account = atLevel(1, { spark: 23 });
  assert.deepEqual(countKill(account, spark), []);
  assert.deepEqual(countKill(account, spark), [
    { name: "Matte Black", gun: spark },
  ]);
  assert.deepEqual(countKill(account, spark), []);
  assert.deepEqual(countKill(account, 5), []);
  const match = atLevel(1, { kite: 10 });
  assert.deepEqual(settleMatch(match, Array(12).fill(kite), true).skins, [
    { name: "Matte Black", gun: kite },
  ]);
  assert.equal(match.kills.kite, 20);
});

test("Clothes, patches and prints open by level", () => {
  const open = (level, part, name) =>
    lookState(atLevel(level), part, name).open;
  for (const name of ["Default", "Black", "Olive", "Tan"])
    assert.ok(open(1, "Shirt", name), name);
  assert.equal(open(30, "Pants", "Navy"), false);
  assert.equal(open(31, "Pants", "Navy"), true);
  assert.equal(open(46, "Balaclava", "Red"), false);
  assert.equal(open(47, "Balaclava", "Red"), true);
  assert.equal(open(39, "Shirt camo", "On"), false);
  assert.equal(open(40, "Shirt camo", "On"), true);
  assert.equal(open(40, "Pants camo", "On"), false);
  assert.ok(open(1, "Pants camo", "Default"));
  assert.equal(open(33, "Helmet patch", "Flag"), false);
  assert.equal(open(34, "Helmet patch", "Flag"), true);
  // The patch and the print are both called Skull.
  assert.equal(open(45, "Balaclava print", "Skull"), true);
  assert.equal(open(45, "Patch", "Skull"), false);
});

test("What an older profile wears stays unlocked and nothing else does", () => {
  const old = atLevel(3);
  old.economyVersion = 4;
  old.skins = [
    { name: "Frost Circuit", mask: 15 },
    "Ember Tiger",
    { name: "Default", mask: 0 },
  ];
  old.uniform = {
    Balaclava: "Red",
    Shirt: "Black",
    Pants: "Navy",
    "Shirt camo": "On",
    Patch: "Wolf",
  };
  const account = load(old);
  assert.equal(account.economyVersion, 5);
  assert.ok(skinState(account, "Frost Circuit", spark).open);
  assert.equal(skinState(account, "Frost Circuit", ak).open, false);
  assert.ok(skinState(account, "Jungle Tiger", kite).open);
  assert.ok(lookState(account, "Balaclava", "Red").open);
  assert.ok(lookState(account, "Shirt", "Navy").open);
  assert.ok(lookState(account, "Shirt camo", "On").open);
  assert.ok(lookState(account, "Helmet patch", "Wolf").open);
  assert.equal(lookState(account, "Patch", "Flag").open, false);
  assert.equal(lookState(account, "Pants camo", "On").open, false);
  // A second load adds nothing, and kept looks are not announced again.
  assert.deepEqual(load(account).unlocked, account.unlocked);
  assert.deepEqual(openedBetween(account, 30, 31), []);
  // The conditions apply to profiles saved from now on.
  const fresh = atLevel(3);
  fresh.uniform = { Shirt: "Navy" };
  assert.equal(lookState(load(fresh), "Shirt", "Navy").open, false);
});

test("Auto keeps a balaclava print readable on every mask", () => {
  const { Bone, Black, Red } = printColors;
  for (const name of ["Default", "Black", "Navy", "Slate", "Forest", "Red"])
    assert.equal(printColor("Auto", name), Bone, name);
  assert.equal(printColor("Auto", "Arctic"), Black);
  for (const name of [...Object.keys(palette), ...Object.keys(extra.Balaclava), "Default"])
    assert.equal(hardToSee("Auto", name), false, name);
  // A picked color stays, also where it is hard to see.
  assert.equal(printColor("Bone", "Arctic"), Bone);
  assert.ok(hardToSee("Bone", "Arctic"));
  assert.ok(hardToSee("Black", "Black"));
  assert.ok(hardToSee("Red", "Red"));
  assert.equal(printColor("Red", "Red"), Red);
  // Missing and unknown values of a save count as Auto.
  for (const old of [undefined, null, "Pink", "toString", 7])
    assert.equal(printColor(old, "Arctic"), Black);
});

test("The print color of a profile unlocks nothing and survives loading", () => {
  const old = atLevel(3);
  old.economyVersion = 4;
  old.uniform = { "Balaclava print": "Fangs", "Print color": "Red" };
  const account = load(old);
  assert.deepEqual(account.unlocked, ["print:Fangs"]);
  assert.equal(account.uniform["Print color"], "Red");
  assert.equal(lookState(account, "Balaclava", "Red").open, false);
  assert.deepEqual(load(Object.assign(atLevel(3), { economyVersion: 4 })).unlocked, []);
});

test("Next unlocks mix items with skins and clothes", () => {
  assert.deepEqual(nextUnlocks(atLevel(44)).map(unlockKey), [
    "print:Skull",
    "patch:Skull",
    "dye:Red",
    "dye:Earth",
    "skin:Jungle Tiger",
  ]);
  for (const { kind, id } of unlocks)
    if (kind === "skin") assert.ok(Object.hasOwn(patterns, id), id);
});

test("Attachments move between a gun and the stash without loss", () => {
  const account = starter();
  const p = operator(account);
  const { stash } = account;
  stash.push("spark+scope", "reflex", "greenDot");
  const all = () =>
    parts(p, stash, spark)
      .filter(({ fitted, stored }) => fitted || stored)
      .map(({ id, fitted, stored }) => id + (fitted ? "!" : "") + (stored || ""));
  assert.deepEqual(all().sort(), ["greenDot1", "reflex1", "scope!"]);
  // A new sight sends the old one back to the stash.
  assert.ok(togglePart(p, stash, spark, "reflex"));
  assert.deepEqual(all().sort(), ["greenDot1", "reflex!", "scope1"]);
  assert.ok(togglePart(p, stash, spark, "reflex"));
  assert.deepEqual([...stash].sort(), ["greenDot", "reflex", "scope", "spark"]);
  // The carried pistol keeps its parts in the kit.
  assert.ok(togglePart(p, stash, kite, "reflex"));
  assert.equal(findGun(p, stash, kite).mods.optic, "reflex");
  assert.ok(!stash.includes("reflex"));
  assert.ok(togglePart(p, stash, kite, "greenDot"));
  assert.ok(stash.includes("reflex"));
  // Nothing happens without the gun or the part.
  assert.equal(togglePart(p, stash, ak, "reflex"), false);
  assert.equal(togglePart(p, stash, spark, "silencer"), false);
  assert.equal(stash.length, 3);
});
