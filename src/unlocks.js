// What every account level opens. The shop, "Next unlocks", the ranks view and
// the level-up screen all read this one table. Skins and clothes are entries of
// another kind, and so are the rooms, levels and decorations of the base.
import { arms, gunIds, items } from "./rules.js";
import { maxLevel, progress } from "./ranks.js";
import { formerNames, skinChoice } from "./skins.js";
import { camoOf, camoTone, garments, outfits } from "./dyes.js";
import { rooms, stashLevels } from "./base.js";
import { decor } from "./decor.js";

// Extra ids open together with the entry and are not listed on their own.
const item = (level, id, ...extra) => ({ level, kind: "item", id, extra });
const look = (level, kind, id) => ({ level, kind, id, extra: [] });
// The second entry of a level is always a small look, a patch or goggles.
const main = [
  item(1, "kite", "pulse"),
  ...[
    "lightHelmet",
    "basicVest",
    "scout",
    "lightPouch",
    "reflex",
    "med",
    "armor",
    "bandage",
    "coin",
    "gear",
    "core",
  ].map((id) => item(1, id)),
  item(2, "knife"),
  item(3, "badger", "badgerMag"),
  item(4, "repair"),
  look(5, "outfit", "Night Watch"),
  item(6, "angle"),
  look(6, "patch", "Combat Duck"),
  item(7, "spark", "energy"),
  item(8, "lightVest"),
  item(9, "lightStock"),
  item(10, "helmet"),
  look(10, "patch", "Black Cat"),
  look(11, "outfit", "Timber"),
  item(12, "scope"),
  item(13, "comp"),
  item(14, "chestRig"),
  look(14, "patch", "Gas Mask"),
  item(15, "ak", "bigMag"),
  item(16, "pack"),
  look(17, "outfit", "Concrete"),
  item(18, "silencer"),
  look(19, "print", "Stitched Smile"),
  look(19, "patch", "Night Owl"),
  item(20, "summit", "ridge"),
  item(21, "vest"),
  look(22, "outfit", "Rust Belt"),
  item(23, "grip", "zoomScope"),
  look(23, "goggles", "Blue"),
  look(24, "patch", "Dead Smile"),
  look(25, "skin", "Forest Grid"),
  item(26, "heavyHelmet"),
  look(27, "outfit", "Dust"),
  item(28, "greenDot"),
  look(28, "patch", "Visitor"),
  look(29, "patch", "Hazard"),
  item(30, "militaryPack"),
  look(31, "outfit", "Blackout"),
  item(32, "goldKey"),
  look(32, "goggles", "Green"),
  look(33, "print", "Fangs"),
  item(34, "heavyStock"),
  look(35, "outfit", "Whiteout"),
  look(36, "patch", "Star"),
  item(37, "quickBolt"),
  look(37, "patch", "Oni"),
  look(38, "outfit", "Wasteland"),
  look(39, "patch", "Cobra"),
  look(40, "outfit", "Crimson"),
  item(41, "phantom"),
  look(42, "patch", "Wolf"),
  look(43, "print", "Skull"),
  look(43, "patch", "Phoenix"),
  look(44, "outfit", "Night Raid"),
  look(45, "skin", "Gold Prestige"),
  look(46, "patch", "Skull"),
  look(47, "patch", "Ace"),
  look(48, "outfit", "Deep Woods"),
  look(48, "goggles", "Silver"),
  look(49, "patch", "Reaper"),
  // Level 50 opens the golden operator of the base, see decor.js.
];
// A level lists its own item first and then what it opens in the base.
const inBase = (kind, table) =>
  table.slice(1).map(({ level }, i) => look(level, kind, String(i + 2)));
const built = [
  ...inBase("room", rooms),
  ...inBase("stash", stashLevels),
  ...Object.entries(decor).map(([id, { level }]) => look(level, "decor", id)),
];
export const unlocks = [...main, ...built].sort((a, b) => a.level - b.level);

const levelOf = new Map(
  unlocks
    .filter(({ kind }) => kind === "item")
    .flatMap(({ level, id, extra }) => [id, ...extra].map((x) => [x, level])),
);
export const itemLevel = (id) => levelOf.get(id);

// Name of an entry in `account.unlocked`. Items keep their bare id.
export const unlockKey = ({ kind, id }) =>
  kind === "item" ? id : kind + ":" + id;
const looks = new Map(
  unlocks
    .filter((entry) => entry.kind !== "item" && !built.includes(entry))
    .map((entry) => [unlockKey(entry), entry.level]),
);

// Colors and camo tones arrive with their first outfit. Everybody starts with
// these, and the red balaclava comes with Crimson.
const plain = ["Default", "Black", "Olive", "Tan"];
const colorsOf = (name) => {
  const worn = outfits[name];
  return [
    ...garments.map((part) => "dye:" + worn[part]),
    ...Object.values(camoOf).map((key) => "camo:" + worn[key]),
    ...(name === "Crimson" ? ["dye:Red"] : []),
  ];
};
// Colors that an outfit opens for the custom mode.
const opened = new Map();
for (const { kind, id, level } of unlocks) {
  if (kind !== "outfit") continue;
  const fresh = [...new Set(colorsOf(id))].filter(
    (key) => !looks.has(key) && !plain.includes(key.split(":")[1]),
  );
  for (const key of fresh) looks.set(key, level);
  opened.set(id, fresh);
}
export const outfitColors = (name) => opened.get(name) ?? [];

// Kills with one gun that open a skin for that gun: rifles and the SMG first,
// then the Kite P9 and the SRR-200.
// Forest Grid and Gold Prestige also need their level. Kills count towards them
// from the first one.
export const skinKills = {
  "Desert Dune": [100, 50],
  "Sunset Tiger": [150, 75],
  "Urban Shard": [200, 100],
  "Matte Black": [250, 125],
  "Jungle Tiger": [300, 150],
  "Arctic White": [350, 175],
  "Amber Fade": [400, 200],
  "Frost Circuit": [500, 250],
  "Forest Grid": [300, 150],
  "Gold Prestige": [600, 300],
};
// The later skins also ask how the kills were made, with the same gun: the
// counter in `account.feats`, then the number for both groups of guns.
export const skinFeats = {
  "Jungle Tiger": ["heads", 50, 25],
  "Arctic White": ["raiders", 25, 12],
  "Amber Fade": ["heads", 100, 50],
  "Frost Circuit": ["raiders", 50, 25],
  "Gold Prestige": ["heads", 150, 75],
};
export const featNames = { heads: "headshot kills", raiders: "raider kills" };
const fewer = ["kite", "summit"];
export function skinState(account, name, gun) {
  const id = gunIds[gun],
    key = "skin:" + name,
    level = looks.get(key) ?? 1,
    group = Number(fewer.includes(id)),
    need = skinKills[name]?.[group] ?? 0,
    kills = account.kills?.[id] ?? 0;
  const [on, ...needs] = skinFeats[name] ?? [];
  const feat = on
    ? { on, need: needs[group], have: account.feats?.[on]?.[id] ?? 0 }
    : null;
  return {
    level,
    need,
    kills,
    feat,
    open:
      name === "Default" ||
      [name, ...formerNames(name)].some((x) => account.unlocked.includes("skin:" + x + ":" + id)) ||
      (progress(account.xp).level >= level &&
        kills >= need &&
        (!feat || feat.have >= feat.need)),
  };
}
export const openSkins = (account, gun) =>
  Object.keys(skinKills).filter((name) => skinState(account, name, gun).open);
// Kills alone opened these skins before the second condition. Whatever a
// profile had earned by then stays open. Arctic White is newer than that.
export function keepEarned(account) {
  const { level: reached } = progress(account.xp);
  gunIds.forEach((id, gun) => {
    for (const name of Object.keys(skinFeats)) {
      const { open, level, need, kills } = skinState(account, name, gun);
      if (name !== "Arctic White" && !open && reached >= level && kills >= need)
        account.unlocked.push("skin:" + name + ":" + id);
    }
  });
}
// Looks that no level opens. One counts extractions, the other lies in the
// sealed room of the bunker. `note` is short enough for a tile.
export const deeds = {
  "goggles:Red": {
    name: "Red goggles",
    hint: "Extract 20 times",
    need: 20,
    have: ({ stats }) => stats?.extracted ?? 0,
    note: (have) => have + " / 20 extractions",
  },
  "patch:Kraken": {
    name: "Kraken patch",
    hint: "Search the case in the sealed room of the bunker",
    box: "vault",
    note: () => "Hidden in raids",
  },
};
const done = (account, { need, have }) => !!need && have(account) >= need;
// Opens what an event of a raid or the counters have just earned. A find stays
// open also when the raid is lost.
export function deedsWon(account, event) {
  const won = [];
  for (const [key, deed] of Object.entries(deeds)) {
    if (account.unlocked.includes(key)) continue;
    const found = !!deed.box && event?.on === "search" && event.box === deed.box;
    if (!found && !done(account, deed)) continue;
    account.unlocked.push(key);
    won.push({ name: deed.name });
  }
  return won;
}
const lookKinds = {
  "Balaclava print": "print",
  // Every colour comes with the first print.
  "Print color": "ink",
  Patch: "patch",
  "Helmet patch": "patch",
  "Backpack patch": "patch",
  Goggles: "goggles",
  "Shirt camo": "camo",
  "Pants camo": "camo",
  Outfit: "outfit",
};
const lookKey = (part, name) => (lookKinds[part] ?? "dye") + ":" + name;
export function lookState(account, part, name) {
  const key = lookKey(part, name),
    deed = deeds[key];
  if (deed)
    return {
      level: 1,
      open: account.unlocked.includes(key) || done(account, deed),
      hint: deed.hint,
      note: deed.note(deed.have?.(account) ?? 0),
    };
  const level = name === "Default" ? 1 : (looks.get(key) ?? 1);
  return {
    level,
    open:
      account.unlocked.includes(key) || progress(account.xp).level >= level,
  };
}
// Choices of a look that the profile has not opened yet.
export const lockedLooks = (account, look) =>
  Object.entries(look)
    .map(([part, name]) => ({ part, name, ...lookState(account, part, name) }))
    .filter(({ open }) => !open);
// Patches that were replaced by another drawing.
const newPatches = { Flag: "Dead Smile", Medic: "Cobra" };
export function renamePatches({ uniform, unlocked }) {
  for (const part of ["Patch", "Helmet patch"])
    if (Object.hasOwn(newPatches, uniform?.[part] ?? ""))
      uniform[part] = newPatches[uniform[part]];
  for (const [old, next] of Object.entries(newPatches)) {
    const i = unlocked.indexOf("patch:" + old);
    if (i >= 0) unlocked[i] = "patch:" + next;
  }
}
// Skins and clothes had no conditions before. What a profile wears stays open.
export function keepWorn(account) {
  const keys = [];
  gunIds.forEach((id, gun) => {
    const { name } = skinChoice(account.skins?.[gun]);
    if (!skinState(account, name, gun).open) keys.push("skin:" + name + ":" + id);
  });
  // Camouflage was a switch before the outfits.
  if (account.uniform)
    for (const part of ["Shirt", "Pants"])
      account.uniform[camoOf[part]] = camoTone(part, account.uniform);
  for (const [part, name] of Object.entries(account.uniform ?? {}))
    if (typeof name === "string" && !lookState(account, part, name).open)
      keys.push(lookKey(part, name));
  account.unlocked.push(...new Set(keys));
}

const baseField = { room: "rooms", stash: "stash" };
const bought = ({ base }, { kind, id }) =>
  kind === "decor" ? base?.decor.includes(id) : +id <= (base?.[baseField[kind]] ?? 1);
// Entries after level `from`, up to and including level `to`. What a profile
// already has the right to use is left out.
export const openedBetween = (account, from, to) =>
  unlocks.filter(
    (entry) =>
      entry.level > from &&
      entry.level <= to &&
      !account.unlocked.includes(unlockKey(entry)) &&
      !(built.includes(entry) && bought(account, entry)),
  );
export const nextUnlocks = (account, limit = 5) =>
  openedBetween(account, progress(account.xp).level, Infinity).slice(0, limit);

// Every level of the timeline with its entries: "open", "next" for the first
// one still closed, or "ahead".
export function trackLevels(account) {
  const { level: now } = progress(account.xp);
  let next = false;
  return Array.from({ length: maxLevel }, (_, i) => {
    const level = i + 1,
      entries = unlocks.filter((entry) => entry.level === level);
    const open =
      level <= now ||
      (entries.some((entry) => !built.includes(entry)) &&
        entries.every(
          (entry) =>
            built.includes(entry) || account.unlocked.includes(unlockKey(entry)),
        ));
    const first = !open && !next && entries.length > 0;
    next ||= first;
    return { level, entries, state: open ? "open" : first ? "next" : "ahead" };
  });
}
// Filled part of the line from level 1 to the last one.
export function trackFill(xp) {
  const { level, share, full } = progress(xp);
  return full ? 1 : (level - 1 + share) / (maxLevel - 1);
}

const slotTypes = {
  helmet: "Armor",
  vest: "Armor",
  pack: "Bag",
  pouch: "Bag",
  melee: "Weapon",
};
// How each kind of look reads in lists: type, rarity and where it is found.
const lookTypes = {
  skin: ["Weapon skin", "violet", "With enough kills"],
  outfit: ["Outfit", "blue", "In the Operator tab"],
  patch: ["Patch", "green", "In the Operator tab"],
  print: ["Balaclava print", "gold", "In the Operator tab"],
  goggles: ["Goggles", "blue", "In the Operator tab"],
};
// Name, kind of thing and rarity for the menu and the level-up screen.
export function describe(entry) {
  const { kind, id } = entry;
  if (kind === "decor") {
    // The statue is the high point of the last level.
    const last = id === "statue";
    return {
      name: decor[id].name,
      type: "Base",
      grade: last ? "gold" : "violet",
      note: "For sale at the computer",
      star: last,
    };
  }
  if (built.includes(entry)) {
    return {
      name: (kind === "stash" ? "Base level " : "Base room ") + id,
      type: "Base",
      grade: "blue",
      note: "For sale in the base",
      star: false,
    };
  }
  if (kind !== "item") {
    const [type, grade, note] = lookTypes[kind],
      legendary = id === "Gold Prestige",
      epic = id === "Crimson" || (kind === "goggles" && id === "Silver");
    return {
      name:
        id + ({ patch: " patch", goggles: " goggles" }[kind] ?? ""),
      type,
      grade: legendary ? "gold" : epic ? "violet" : grade,
      note,
      star: legendary || epic || kind === "print",
    };
  }
  const { name, grade, gun, slot } = items[id];
  return {
    name,
    grade,
    type:
      gun != null
        ? "Weapon"
        : slot
          ? (slotTypes[slot] ?? "Attachment")
          : "Supplies",
    note: "Now in the shop",
    star: gun != null || grade === "gold",
  };
}
// Skins belong to one gun, patches and goggles do not.
export const skinWonText = ({ name, gun }) =>
  gun === undefined ? name : name + " for " + arms[gun].name;

// The first test build with levels opened these items earlier. Profiles from
// that build keep what their level had already opened.
export const firstLevels = {
  angle: 4,
  helmet: 7,
  lightVest: 7,
  lightStock: 7,
  scope: 10,
  comp: 10,
  chestRig: 10,
  ak: 13,
  pack: 13,
  silencer: 13,
  vest: 16,
  grip: 16,
  greenDot: 20,
  heavyStock: 20,
  heavyHelmet: 25,
  phantom: 25,
  quickBolt: 25,
  goldKey: 30,
};
// Where these items opened before the clothes moved to earlier levels.
export const secondLevels = {
  silencer: 17,
  grip: 19,
  greenDot: 23,
  heavyStock: 24,
  phantom: 27,
  quickBolt: 28,
};
