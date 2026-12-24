// What every account level opens. The shop, "Next unlocks", the ranks view and
// the level-up screen all read this one table. Later stages add skins, clothes
// and rooms as entries of another kind.
import { items } from "./rules.js";
import { progress } from "./ranks.js";

// Extra ids open together with the entry and are not listed on their own.
const item = (level, id, ...extra) => ({ level, kind: "item", id, extra });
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
  item(6, "angle"),
  item(7, "spark", "energy"),
  item(8, "lightVest"),
  item(9, "lightStock"),
  item(10, "helmet"),
  item(12, "scope"),
  item(13, "comp"),
  item(14, "chestRig"),
  item(15, "ak"),
  item(16, "pack"),
  item(17, "silencer"),
  item(19, "grip"),
  item(20, "summit", "ridge"),
  item(21, "vest"),
  item(23, "greenDot"),
  item(24, "heavyStock"),
  item(26, "heavyHelmet"),
  item(27, "phantom"),
  item(28, "quickBolt"),
  item(30, "militaryPack"),
  item(32, "goldKey"),
];

const levelOf = new Map(
  unlocks
    .filter(({ kind }) => kind === "item")
    .flatMap(({ level, id, extra }) => [id, ...extra].map((x) => [x, level])),
);
export const itemLevel = (id) => levelOf.get(id);

// Entries after level `from`, up to and including level `to`. Items that a
// profile already owns the right to buy are left out.
export const openedBetween = (account, from, to) =>
  unlocks.filter(
    ({ level, id }) =>
      level > from && level <= to && !account.unlocked.includes(id),
  );
export const nextUnlocks = (account, limit = 5) =>
  openedBetween(account, progress(account.xp).level, Infinity).slice(0, limit);

const slotTypes = {
  helmet: "Armor",
  vest: "Armor",
  pack: "Bag",
  pouch: "Bag",
  melee: "Weapon",
};
// Name, kind of thing and rarity for the menu and the level-up screen.
export function describe({ id }) {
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
    star: gun != null || grade === "gold",
  };
}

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
