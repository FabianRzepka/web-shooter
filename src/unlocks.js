// What every account level opens. The shop, "Next unlocks", the ranks view and
// the level-up screen all read this one table. Skins and clothes are entries of
// another kind, rooms follow in a later stage.
import { arms, gunIds, items } from "./rules.js";
import { maxLevel, progress } from "./ranks.js";
import { skinChoice } from "./skins.js";
import { camoOf, camoTone, garments, outfits } from "./dyes.js";

// Extra ids open together with the entry and are not listed on their own.
const item = (level, id, ...extra) => ({ level, kind: "item", id, extra });
const look = (level, kind, id) => ({ level, kind, id, extra: [] });
export const unlocks = [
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
  look(5, "skin", "Desert Dune"),
  item(6, "angle"),
  item(7, "spark", "energy"),
  item(8, "lightVest"),
  item(9, "lightStock"),
  item(10, "helmet"),
  look(11, "skin", "Forest Grid"),
  item(12, "scope"),
  item(13, "comp"),
  item(14, "chestRig"),
  item(15, "ak"),
  item(16, "pack"),
  item(17, "silencer"),
  item(19, "grip"),
  item(20, "summit", "ridge"),
  item(21, "vest"),
  look(22, "skin", "Night Topo"),
  item(23, "greenDot"),
  item(24, "heavyStock"),
  look(25, "print", "Stitched Smile"),
  item(26, "heavyHelmet"),
  item(27, "phantom"),
  item(28, "quickBolt"),
  look(29, "skin", "Urban Shard"),
  item(30, "militaryPack"),
  look(31, "outfit", "Night Watch"),
  item(32, "goldKey"),
  look(33, "outfit", "Timber"),
  look(34, "patch", "Flag"),
  look(35, "print", "Fangs"),
  look(36, "outfit", "Concrete"),
  look(37, "patch", "Hazard"),
  look(38, "outfit", "Rust Belt"),
  look(39, "patch", "Star"),
  look(40, "outfit", "Dust"),
  look(41, "patch", "Medic"),
  look(42, "outfit", "Blackout"),
  look(43, "patch", "Wolf"),
  look(44, "outfit", "Whiteout"),
  look(45, "print", "Skull"),
  look(46, "patch", "Skull"),
  look(47, "outfit", "Wasteland"),
  look(48, "outfit", "Crimson"),
  look(49, "skin", "Jungle Tiger"),
  look(50, "skin", "Gold Prestige"),
];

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
    .filter(({ kind }) => kind !== "item")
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
export const skinKills = {
  "Matte Black": [25, 15],
  "Amber Fade": [100, 50],
  "Frost Circuit": [200, 100],
  "Gold Prestige": [300, 150],
};
const fewer = ["kite", "summit"];
export function skinState(account, name, gun) {
  const id = gunIds[gun],
    key = "skin:" + name,
    level = looks.get(key) ?? 1,
    need = skinKills[name]?.[Number(fewer.includes(id))] ?? 0,
    kills = account.kills?.[id] ?? 0;
  return {
    level,
    need,
    kills,
    open:
      name === "Default" ||
      account.unlocked.includes(key + ":" + id) ||
      (progress(account.xp).level >= level && kills >= need),
  };
}
// Skins of this gun that its last kill has just opened.
export const skinsWon = (account, gun) =>
  Object.keys(skinKills).filter((name) => {
    const { open, need, kills } = skinState(account, name, gun);
    return open && need === kills;
  });
const lookKinds = {
  "Balaclava print": "print",
  // Every colour comes with the first print.
  "Print color": "ink",
  Patch: "patch",
  "Helmet patch": "patch",
  "Shirt camo": "camo",
  "Pants camo": "camo",
  Outfit: "outfit",
};
const lookKey = (part, name) => (lookKinds[part] ?? "dye") + ":" + name;
export function lookState(account, part, name) {
  const key = lookKey(part, name),
    level = name === "Default" ? 1 : (looks.get(key) ?? 1);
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

// Entries after level `from`, up to and including level `to`. What a profile
// already has the right to use is left out.
export const openedBetween = (account, from, to) =>
  unlocks.filter(
    (entry) =>
      entry.level > from &&
      entry.level <= to &&
      !account.unlocked.includes(unlockKey(entry)),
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
      (entries.length > 0 &&
        entries.every((entry) => account.unlocked.includes(unlockKey(entry))));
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
  skin: ["Weapon skin", "blue", "For every weapon"],
  outfit: ["Outfit", "blue", "In the Operator tab"],
  patch: ["Patch", "green", "In the Operator tab"],
  print: ["Balaclava print", "gold", "In the Operator tab"],
};
// Name, kind of thing and rarity for the menu and the level-up screen.
export function describe(entry) {
  const { kind, id } = entry;
  if (kind !== "item") {
    const [type, grade, note] = lookTypes[kind],
      legendary = id === "Gold Prestige",
      epic = id === "Crimson";
    return {
      name:
        id + (kind === "patch" ? " patch" : ""),
      type,
      grade: legendary ? "gold" : epic ? "violet" : grade,
      note: legendary ? "With enough kills" : note,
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
export const skinWonText = ({ name, gun }) => name + " for " + arms[gun].name;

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
