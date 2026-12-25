import test from "node:test";
import assert from "node:assert/strict";
import {
  deeds,
  deedsWon,
  describe,
  lockedLooks,
  lookState,
  nextUnlocks,
  openedBetween,
  outfitColors,
  secondLevels,
  skinFeats,
  skinKills,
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
import { offer } from "../src/shop.js";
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
// Enough headshots and raiders for every skin.
const skilled = (account) => {
  const all = Object.fromEntries(gunIds.map((id) => [id, 999]));
  return Object.assign(account, { feats: { heads: { ...all }, raiders: { ...all } } });
};
const load = (saved) =>
  readProfile({
    getItem: (key) => (key === profileKey ? JSON.stringify(saved) : null),
  });
const [spark, kite, summit, ak, badger] = [0, 1, 2, 3, 4];

const inBase = ({ kind }) => ["room", "stash", "decor"].includes(kind);
test("A level opens one thing, sometimes with a patch or goggles, and the only gap is the last level", () => {
  const levels = [],
    extras = [];
  for (const entry of unlocks) {
    if (inBase(entry) || entry.level === 1) continue;
    (levels.includes(entry.level) ? extras : levels).push(
      levels.includes(entry.level) ? entry : entry.level,
    );
  }
  assert.deepEqual(
    extras.map((entry) => entry.level + " " + unlockKey(entry)),
    [
      "6 patch:Combat Duck",
      "10 patch:Black Cat",
      "14 patch:Gas Mask",
      "19 patch:Night Owl",
      "23 goggles:Blue",
      "32 goggles:Green",
      "37 patch:Oni",
      "43 patch:Phoenix",
      "48 goggles:Silver",
    ],
  );
  // Never on a level that also opens something in the base.
  const base = unlocks.filter(inBase).map(({ level }) => level);
  assert.ok(extras.every(({ level }) => !base.includes(level)));
  const empty = [];
  for (let level = 2; level <= 50; level++)
    if (!levels.includes(level)) empty.push(level);
  // The base fills it with the golden operator.
  assert.deepEqual(empty, [50]);
  assert.deepEqual(
    unlocks.filter(inBase).map((entry) => entry.level + " " + unlockKey(entry)),
    [
      "4 room:2",
      "5 stash:2",
      "8 room:3",
      "12 room:4",
      "12 stash:3",
      "18 room:5",
      "20 stash:4",
      "26 room:6",
      "30 stash:5",
      "35 decor:neon",
      "38 decor:gym",
      "41 decor:bike",
      "50 decor:statue",
    ],
  );
  const keys = unlocks.map(unlockKey);
  assert.equal(new Set(keys).size, keys.length);
  for (const entry of unlocks) {
    const { name, type, grade, note } = describe(entry);
    assert.ok(name && type && grade && note, unlockKey(entry));
  }
});

test("Skins count kills per gun and the pistol and sniper need fewer", () => {
  assert.deepEqual(Object.keys(skinKills).sort(), Object.keys(patterns).sort());
  const byKills = Object.entries(skinKills).filter(
    ([name]) => skinState(starter(), name, spark).level === 1,
  );
  assert.equal(byKills.length, 9);
  assert.equal(Object.keys(skinKills)[3], "Forest Grid");
  assert.equal(Object.keys(skinKills).at(-1), "Gold Prestige");
  // Arctic White lies halfway between the first and the last skin.
  assert.deepEqual(skinKills["Arctic White"], [350, 175]);
  let last = 0;
  for (const [name, [many, few]] of byKills) {
    assert.ok(many >= 100 && many > last, name);
    last = many;
    for (const [gun, need] of [
      [spark, many],
      [ak, many],
      [badger, many],
      [kite, few],
      [summit, few],
    ]) {
      const id = gunIds[gun];
      assert.equal(skinState(skilled(atLevel(50, { [id]: need - 1 })), name, gun).open, false);
      const ready = skilled(atLevel(1, { [id]: need }));
      assert.equal(skinState(ready, name, gun).open, true);
      assert.equal(skinState(ready, name, gun === ak ? spark : ak).open, false);
    }
  }
  assert.ok(skinState(starter(), "Default", spark).open);
});

test("Gold Prestige needs a level and the kills of that gun", () => {
  for (const [name, level, many, few] of [
    ["Gold Prestige", 45, 600, 300],
  ]) {
    const open = (level, kills, gun) => skinState(skilled(atLevel(level, kills)), name, gun).open;
    assert.equal(open(level, { spark: many - 1 }, spark), false);
    // Kills count below the level too.
    assert.equal(open(level - 1, { spark: many }, spark), false);
    assert.equal(skinState(atLevel(1, { spark: 40 }), name, spark).kills, 40);
    assert.equal(open(level, { spark: many }, spark), true);
    assert.equal(open(level, { spark: many }, ak), false);
    assert.equal(open(level, { kite: few }, kite), true);
  }
});

test("The later skins also need headshots or raiders with the same gun", () => {
  assert.deepEqual(
    Object.keys(skinKills).filter((name) => !skinFeats[name]),
    ["Desert Dune", "Sunset Tiger", "Urban Shard", "Forest Grid", "Matte Black"],
  );
  for (const [name, [on, many, few]] of Object.entries(skinFeats))
    for (const [gun, need] of [
      [spark, many],
      [kite, few],
    ]) {
      const id = gunIds[gun],
        account = atLevel(50, { [id]: 999 });
      account.feats[on][id] = need - 1;
      assert.equal(skinState(account, name, gun).open, false, name);
      // The headshots of another gun do not help.
      account.feats[on].ak = 999;
      assert.equal(skinState(account, name, gun).open, false, name);
      const won = countKill(account, gun, { head: on === "heads", raider: on === "raiders" });
      assert.ok(won.some((skin) => skin.name === name && skin.gun === gun), name);
      assert.ok(skinState(load(account), name, gun).open, name);
    }
});

test("Headshots of a match count for the gun, and its enemies are no raiders", () => {
  const account = atLevel(1);
  settleMatch(account, [spark, kite, spark], true, 0, [true, false, true]);
  assert.deepEqual(account.feats, { heads: { spark: 2 }, raiders: {} });
});

test("Skins that kills alone had opened stay open", () => {
  const old = atLevel(45, { spark: 610, ak: 299 });
  delete old.feats;
  const account = load(old);
  for (const name of ["Jungle Tiger", "Amber Fade", "Frost Circuit", "Gold Prestige"])
    assert.ok(skinState(account, name, spark).open, name);
  // Nobody had this one, and the AK had not made it.
  assert.equal(skinState(account, "Arctic White", spark).open, false);
  account.kills.ak = 999;
  assert.equal(skinState(load(account), "Jungle Tiger", ak).open, false);
  assert.deepEqual(load({ ...account, feats: { heads: { ak: "x", foo: 3 } } }).feats, {
    heads: {},
    raiders: {},
  });
});

test("The kill that meets a condition reports the skin once", () => {
  const account = atLevel(1, { spark: 98 });
  assert.deepEqual(countKill(account, spark), []);
  assert.deepEqual(countKill(account, spark), [
    { name: "Desert Dune", gun: spark },
  ]);
  assert.deepEqual(countKill(account, spark), []);
  assert.deepEqual(countKill(account, 5), []);
  const match = atLevel(1, { kite: 40 });
  assert.deepEqual(settleMatch(match, Array(25).fill(kite), true).skins, [
    { name: "Desert Dune", gun: kite },
  ]);
  assert.equal(match.kills.kite, 65);
});

test("Patches, prints and the basic colors open by level", () => {
  const open = (level, part, name) =>
    lookState(atLevel(level), part, name).open;
  for (const name of ["Default", "Black", "Olive", "Tan"])
    assert.ok(open(1, "Shirt", name), name);
  assert.ok(open(1, "Pants camo", "Default"));
  assert.equal(open(23, "Helmet patch", "Dead Smile"), false);
  assert.equal(open(24, "Helmet patch", "Dead Smile"), true);
  // The patch and the print are both called Skull.
  assert.equal(open(45, "Balaclava print", "Skull"), true);
  assert.equal(open(45, "Patch", "Skull"), false);
});

test("A patch opens for every place at once and goggles have their own levels", () => {
  for (const part of ["Patch", "Helmet patch", "Backpack patch"]) {
    assert.equal(lookState(atLevel(5), part, "Combat Duck").open, false);
    assert.equal(lookState(atLevel(6), part, "Combat Duck").open, true);
    assert.ok(lookState(starter(), part, "Default").open);
  }
  for (const [name, level] of [["Blue", 23], ["Green", 32], ["Silver", 48]]) {
    assert.equal(lookState(atLevel(level - 1), "Goggles", name).open, false);
    assert.equal(lookState(atLevel(level), "Goggles", name).open, true);
  }
  // Red goggles do not open the red balaclava and the other way round.
  const account = Object.assign(starter(), { unlocked: ["dye:Red"] });
  assert.equal(lookState(account, "Goggles", "Red").open, false);
  assert.ok(lookState(account, "Balaclava", "Red").open);
});

test("Red goggles need 20 extractions and the Kraken patch a find in the bunker", () => {
  const account = atLevel(50);
  const open = (part, name) => lookState(account, part, name).open;
  account.stats.extracted = 19;
  assert.deepEqual(deedsWon(account), []);
  assert.equal(open("Goggles", "Red"), false);
  assert.equal(lookState(account, "Goggles", "Red").note, "19 / 20");
  // The counter alone is enough, also for a profile from before the goggles.
  account.stats.extracted = 20;
  assert.ok(open("Goggles", "Red"));
  assert.deepEqual(deedsWon(account), [{ name: "Red goggles" }]);
  assert.deepEqual(deedsWon(account), []);

  assert.equal(open("Patch", "Kraken"), false);
  for (const event of [
    { on: "search", box: "arms" },
    { on: "search", box: null },
    { on: "kill" },
  ])
    assert.deepEqual(deedsWon(account, event), []);
  assert.deepEqual(deedsWon(account, { on: "search", box: "vault" }), [{ name: "Kraken patch" }]);
  for (const part of ["Patch", "Helmet patch", "Backpack patch"]) assert.ok(open(part, "Kraken"));
  assert.deepEqual(load(account).unlocked, account.unlocked);
  // Neither has a place on the level timeline.
  for (const key of Object.keys(deeds)) assert.ok(!unlocks.some((entry) => unlockKey(entry) === key));
});

test("Profiles with and without the new looks load either way", () => {
  const old = atLevel(30);
  old.uniform = { Patch: "Hazard", "Helmet patch": "Star" };
  assert.deepEqual(load(old).uniform, old.uniform);
  const now = atLevel(50);
  now.uniform = { "Backpack patch": "Kraken", Goggles: "Silver" };
  now.skins = [{ name: "Arctic White", mask: 7 }];
  assert.deepEqual(load(now).uniform, now.uniform);
  assert.deepEqual(load(now).skins, now.skins);
  // Names of another build stay in the save and never stop it from loading.
  now.uniform = { "Backpack patch": "Unknown", Goggles: "Purple", Visor: "Red" };
  assert.deepEqual(load(now).uniform, now.uniform);
});

test("Every outfit opens exactly its colors and tone", () => {
  const added = {
    "Night Watch": [5, "dye:Navy"],
    Timber: [11, "dye:Forest", "camo:Moss"],
    Concrete: [17, "dye:Slate", "camo:Coal"],
    "Rust Belt": [22, "dye:Rust", "camo:Bark"],
    Dust: [27, "camo:Clay"],
    Blackout: [31, "camo:Graphite"],
    Whiteout: [35, "dye:Arctic", "camo:Stone"],
    Wasteland: [38, "dye:Earth", "camo:Mud"],
    Crimson: [40, "dye:Red", "dye:Wine", "camo:Smoke"],
    "Night Raid": [44],
    "Deep Woods": [48],
  };
  const choices = [
    ...Object.keys({ ...palette, ...extra.Balaclava }).map((x) => ["Balaclava", "dye:" + x]),
    ...Object.keys(tones).map((x) => ["Shirt camo", "camo:" + x]),
  ];
  const open = (level) =>
    choices
      .filter(([part, key]) => lookState(atLevel(level), part, key.split(":")[1]).open)
      .map(([, key]) => key);
  assert.deepEqual(open(4), ["dye:Black", "dye:Olive", "dye:Tan"]);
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
    assert.equal(lockedLooks(atLevel(level - 1), outfits[name]).length > 0, keys.length > 0);
  }
  assert.ok(lookState(starter(), "Outfit", "Recruit").open);
  assert.equal(choices.length, open(50).length);
});

test("The custom mode names the colors that are still locked", () => {
  const own = { ...outfits.Recruit, Shirt: "Wine", Pants: "Black", "Pants camo": "Moss" };
  assert.deepEqual(
    lockedLooks(atLevel(10), own).map(({ part, name, level }) => [part, name, level]),
    [
      ["Shirt", "Wine", 40],
      ["Pants camo", "Moss", 11],
    ],
  );
  assert.deepEqual(lockedLooks(atLevel(40), own), []);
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

test("A skin opened under its former name stays open", () => {
  const account = atLevel(3);
  account.unlocked.push("skin:Night Topo:ak");
  assert.ok(skinState(load(account), "Sunset Tiger", ak).open);
  assert.equal(skinState(load(account), "Sunset Tiger", spark).open, false);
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
  assert.equal(account.economyVersion, 7);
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
  assert.equal(lookState(account, "Patch", "Dead Smile").open, false);
  assert.equal(lookState(account, "Pants camo", "Smoke").open, false);
  // A second load adds nothing, and kept looks are not announced again.
  assert.deepEqual(load(account).unlocked, account.unlocked);
  assert.deepEqual(openedBetween(account, 41, 42), []);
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
  assert.deepEqual(nextUnlocks(atLevel(41)).map(unlockKey), [
    "patch:Wolf",
    "print:Skull",
    "patch:Phoenix",
    "outfit:Night Raid",
    "skin:Gold Prestige",
  ]);
  assert.deepEqual(nextUnlocks(atLevel(49)).map(unlockKey), ["decor:statue"]);
  // The last level still ends the level-up screen with a golden card.
  const [last] = nextUnlocks(atLevel(49));
  assert.deepEqual([describe(last).grade, describe(last).star], ["gold", true]);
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
  const before = trackLevels(atLevel(44));
  assert.deepEqual(before[44].entries.map(unlockKey), ["skin:Gold Prestige"]);
  assert.equal(before[44].state, "next");
  assert.equal(before[45].state, "ahead");
  assert.ok(before.every(({ entries }) => entries.length > 0));
  assert.deepEqual(before[49].entries.map(unlockKey), ["decor:statue"]);
  assert.equal(trackLevels(atLevel(49))[49].state, "next");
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

test("Attachments that moved to a later level stay open for older profiles", () => {
  const old = atLevel(24);
  old.economyVersion = 6;
  old.skins = [{ name: "Matte Black", mask: 15 }];
  old.kills = { spark: 25 };
  const account = load(old);
  for (const [id, level] of Object.entries(secondLevels))
    assert.equal(offer(account, id).open, level <= 24, id);
  // The skin that is worn stays, although it now needs more kills.
  assert.ok(skinState(account, "Matte Black", spark).open);
  assert.equal(skinState(account, "Amber Fade", spark).open, false);
});

test("Replaced patches turn into their new drawings", () => {
  const old = atLevel(3);
  old.uniform = { Patch: "Flag", "Helmet patch": "Medic" };
  old.unlocked.push("patch:Flag", "patch:Medic");
  const account = load(old);
  assert.equal(account.uniform.Patch, "Dead Smile");
  assert.equal(account.uniform["Helmet patch"], "Cobra");
  assert.ok(lookState(account, "Patch", "Dead Smile").open);
  assert.ok(lookState(account, "Helmet patch", "Cobra").open);
});

test("Every look of the unlock lists has a picture in the atlas", async () => {
  const { readFileSync } = await import("node:fs");
  const frames = JSON.parse(
    readFileSync(new URL("../src/assets/looks/looks.json", import.meta.url)),
  );
  for (const entry of unlocks)
    if (["outfit", "print", "patch", "skin"].includes(entry.kind))
      assert.ok(frames[unlockKey(entry)], unlockKey(entry));
});
