import test from "node:test";
import assert from "node:assert/strict";
import {
  describe,
  lockedLooks,
  lookState,
  nextUnlocks,
  openedBetween,
  outfitColors,
  skinState,
  trackFill,
  trackLevels,
  unlockKey,
  unlocks,
} from "../src/unlocks.js";
import { patterns } from "../src/skins.js";
import { levelStart } from "../src/ranks.js";
import { countKill, settleMatch } from "../src/cards.js";
import { profileKey, readProfile, starter } from "../src/profile.js";
import { findGun, parts, togglePart } from "../src/fitting.js";
import { gunIds } from "../src/rules.js";
import {
  camoTone,
  extra,
  hardToSee,
  outfits,
  palette,
  printColor,
  printColors,
  tones,
} from "../src/dyes.js";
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

test("Patches, prints and the basic colors open by level", () => {
  const open = (level, part, name) =>
    lookState(atLevel(level), part, name).open;
  for (const name of ["Default", "Black", "Olive", "Tan"])
    assert.ok(open(1, "Shirt", name), name);
  assert.ok(open(1, "Pants camo", "Default"));
  assert.equal(open(33, "Helmet patch", "Flag"), false);
  assert.equal(open(34, "Helmet patch", "Flag"), true);
  // The patch and the print are both called Skull.
  assert.equal(open(45, "Balaclava print", "Skull"), true);
  assert.equal(open(45, "Patch", "Skull"), false);
});

test("Every outfit opens exactly its colors and tone", () => {
  const added = {
    "Night Watch": [31, "dye:Navy"],
    Timber: [33, "dye:Forest", "camo:Moss"],
    Concrete: [36, "dye:Slate", "camo:Coal"],
    "Rust Belt": [38, "dye:Rust", "camo:Bark"],
    Dust: [40, "camo:Clay"],
    Blackout: [42, "camo:Graphite"],
    Whiteout: [44, "dye:Arctic", "camo:Stone"],
    Wasteland: [47, "dye:Earth", "camo:Mud"],
    Crimson: [48, "dye:Red", "dye:Wine", "camo:Smoke"],
  };
  const choices = [
    ...Object.keys({ ...palette, ...extra.Balaclava }).map((x) => ["Balaclava", "dye:" + x]),
    ...Object.keys(tones).map((x) => ["Shirt camo", "camo:" + x]),
  ];
  const open = (level) =>
    choices
      .filter(([part, key]) => lookState(atLevel(level), part, key.split(":")[1]).open)
      .map(([, key]) => key);
  assert.deepEqual(open(30), ["dye:Black", "dye:Olive", "dye:Tan"]);
  assert.deepEqual(Object.keys(added), Object.keys(outfits).slice(1));
  for (const [name, [level, ...keys]] of Object.entries(added)) {
    const before = open(level - 1);
    assert.deepEqual(
      open(level).filter((key) => !before.includes(key)).sort(),
      [...keys].sort(),
      name,
    );
    assert.deepEqual([...outfitColors(name)].sort(), [...keys].sort());
    assert.equal(lookState(atLevel(level - 1), "Outfit", name).open, false);
    assert.ok(lookState(atLevel(level), "Outfit", name).open);
    // The outfit itself is wearable in the custom mode from that level.
    assert.deepEqual(lockedLooks(atLevel(level), outfits[name]), []);
    assert.ok(lockedLooks(atLevel(level - 1), outfits[name]).length > 0);
  }
  assert.ok(lookState(starter(), "Outfit", "Recruit").open);
  assert.equal(choices.length, open(50).length);
});

test("The custom mode names the colors that are still locked", () => {
  const own = { ...outfits.Recruit, Shirt: "Wine", Pants: "Black", "Pants camo": "Moss" };
  assert.deepEqual(
    lockedLooks(atLevel(32), own).map(({ part, name, level }) => [part, name, level]),
    [
      ["Shirt", "Wine", 48],
      ["Pants camo", "Moss", 33],
    ],
  );
  assert.deepEqual(lockedLooks(atLevel(48), own), []);
});

test("The player's own outfits survive loading, broken ones do not", () => {
  assert.deepEqual(load(starter()).outfits, [null, null, null]);
  const old = atLevel(40);
  delete old.outfits;
  assert.deepEqual(load(old).outfits, [null, null, null]);
  old.outfits = [outfits.Dust, "junk", { Shirt: "Pink", Balaclava: "Red", Pants: "Red", "Shirt camo": "On" }, outfits.Timber];
  assert.deepEqual(load(old).outfits, [
    outfits.Dust,
    null,
    { ...outfits.Recruit, Balaclava: "Red" },
  ]);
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
  assert.equal(account.economyVersion, 6);
  assert.ok(skinState(account, "Frost Circuit", spark).open);
  assert.equal(skinState(account, "Frost Circuit", ak).open, false);
  assert.ok(skinState(account, "Jungle Tiger", kite).open);
  assert.ok(lookState(account, "Balaclava", "Red").open);
  assert.ok(lookState(account, "Shirt", "Navy").open);
  // The old camouflage switch became the closest tone and still shows.
  const tone = account.uniform["Shirt camo"];
  assert.equal(tone, camoTone("Shirt", old.uniform));
  assert.ok(Object.hasOwn(tones, tone));
  assert.ok(lookState(account, "Shirt camo", tone).open);
  assert.equal(account.uniform["Pants camo"], "Default");
  assert.deepEqual(lockedLooks(account, account.uniform), []);
  assert.ok(lookState(account, "Helmet patch", "Wolf").open);
  assert.equal(lookState(account, "Patch", "Flag").open, false);
  assert.equal(lookState(account, "Pants camo", "Smoke").open, false);
  // A second load adds nothing, and kept looks are not announced again.
  assert.deepEqual(load(account).unlocked, account.unlocked);
  assert.deepEqual(openedBetween(account, 42, 43), []);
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
    "outfit:Wasteland",
    "outfit:Crimson",
    "skin:Jungle Tiger",
  ]);
  for (const { kind, id } of unlocks)
    if (kind === "skin") assert.ok(Object.hasOwn(patterns, id), id);
});

test("The timeline marks every level as open, next or ahead", () => {
  const states = (account) => trackLevels(account).map(({ state }) => state);
  const now = states(atLevel(19));
  assert.equal(now.length, 50);
  assert.ok(now.slice(0, 19).every((state) => state === "open"));
  assert.equal(now[19], "next");
  assert.ok(now.slice(20).every((state) => state === "ahead"));
  // Level 18 has no entry yet, so level 19 is the next one.
  const before = trackLevels(atLevel(17));
  assert.deepEqual(before[17], { level: 18, entries: [], state: "ahead" });
  assert.equal(before[18].state, "next");
  assert.equal(before[0].entries.length > 1, true);
  // What a profile already owns counts as open.
  const owner = atLevel(19);
  owner.unlocked.push("summit");
  assert.deepEqual(states(owner).slice(19, 22), ["open", "next", "ahead"]);
  assert.ok(states(atLevel(50)).every((state) => state === "open"));
});

test("The line of the timeline ends at the exact share of the level", () => {
  assert.equal(trackFill(0), 0);
  assert.equal(trackFill(levelStart(20)), 19 / 49);
  const half = levelStart(19) + (levelStart(20) - levelStart(19)) / 2;
  assert.ok(Math.abs(trackFill(half) - 18.5 / 49) < 1e-9);
  assert.equal(trackFill(levelStart(50)), 1);
  assert.equal(trackFill(1e9), 1);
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
