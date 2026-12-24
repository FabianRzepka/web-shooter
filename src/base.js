// The base: rooms and stash levels bought at its computer, and which module
// stands in which room. No DOM here. The modules start to work in a later stage.
import { area, limitedCargo, addStack, cargoLimit, pack, setColumns, STASH_COLUMNS, used } from "./rules.js";
import { progress } from "./ranks.js";

// The first room holds the stash and the computer and is there from the start.
export const rooms = [
  { level: 1, price: 0 },
  { level: 4, price: 50000 },
  { level: 8, price: 100000 },
  { level: 12, price: 170000 },
  { level: 18, price: 250000 },
  { level: 26, price: 400000 },
];
export const stashLevels = [
  { level: 1, price: 0, cells: 72 },
  { level: 5, price: 60000, cells: 108 },
  { level: 12, price: 150000, cells: 144 },
  { level: 20, price: 300000, cells: 189 },
  { level: 30, price: 600000, cells: 243 },
];
export const shelfCells = 18;
export const modules = {
  crate: { name: "Crate bench", text: "Opens sealed crates from raids" },
  workshop: { name: "Workshop", text: "Makes weapon attachments" },
  production: { name: "Production bench", text: "Makes magazines and medical supplies" },
  armor: { name: "Armor bench", text: "Repairs vests and helmets" },
  decoder: { name: "Decoder", text: "Turns a damaged key into a working one" },
  // Runs on graphics cards instead of levels.
  rig: { name: "Credit rig", text: "Earns credits with graphics cards", cards: true },
};
export const moduleLimit = 3;

// `modules` has one place per room after the first. `levels` belongs to the
// module, so a swapped one keeps it, and so do the `cards` in the Credit rig. `kept` is the space granted to a profile
// that owned more than the largest stash holds.
export const newBase = () => ({
  rooms: 1,
  stash: 1,
  modules: rooms.slice(1).map(() => null),
  levels: {},
  cards: 0,
  kept: 0,
});
const between = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;

const fits = (list, cells) =>
  used(list) <= cells && !!pack(list, cells, undefined, STASH_COLUMNS);
// Older profiles had an endless stash. They start with the smallest level that
// holds everything they own.
export function grantStash(list) {
  const base = newBase();
  base.stash = stashLevels.findIndex(({ cells }) => fits(list, cells)) + 1;
  if (base.stash) return base;
  base.stash = stashLevels.length;
  base.kept = Math.ceil(used(list) / STASH_COLUMNS) * STASH_COLUMNS;
  while (!fits(list, base.kept)) base.kept += STASH_COLUMNS;
  return base;
}
export function readBase(saved, stash) {
  if (!saved || typeof saved !== "object") return grantStash(stash);
  const base = newBase();
  if (between(saved.rooms, 1, rooms.length)) base.rooms = saved.rooms;
  if (between(saved.stash, 1, stashLevels.length)) base.stash = saved.stash;
  if (between(saved.kept, 0, 1e5)) base.kept = saved.kept;
  if (between(saved.cards, 0, moduleLimit)) base.cards = saved.cards;
  for (const id of Object.keys(modules))
    if (!modules[id].cards && between(saved.levels?.[id], 2, moduleLimit)) base.levels[id] = saved.levels[id];
  base.modules = base.modules.map((_, i) => {
    const id = saved.modules?.[i];
    return i < base.rooms - 1 &&
      typeof id === "string" &&
      Object.hasOwn(modules, id) &&
      saved.modules.indexOf(id) === i
      ? id
      : null;
  });
  return base;
}

export const stashCells = ({ base, skills }) =>
  Math.max(stashLevels[base.stash - 1].cells, base.kept) +
  (skills?.includes("Extra shelf") ? shelfCells : 0);
// The stash list carries its own limit, which drags and transfers respect.
export const sizeStash = (account) =>
  limitedCargo(account.stash, stashCells(account));
export function stashFits(account, ...ids) {
  const trial = setColumns([...account.stash], STASH_COLUMNS);
  return ids.every((id) => addStack(trial, id, cargoLimit(account.stash)));
}
// Move items into the stash, the largest first. Returns what found no place.
export function storeAll(account, list) {
  return [...list]
    .sort((a, b) => area(b) - area(a))
    .filter((id) => !addStack(account.stash, id));
}

// What the computer sells next: "open", "credits", "level" or "done".
const nextOf = (account, table, owned) => {
  const next = table[owned];
  if (!next) return { state: "done" };
  return {
    ...next,
    number: owned + 1,
    state:
      progress(account.xp).level < next.level
        ? "level"
        : account.credits < next.price
          ? "credits"
          : "open",
  };
};
export const nextRoom = (account) => nextOf(account, rooms, account.base.rooms);
export const nextStash = (account) =>
  nextOf(account, stashLevels, account.base.stash);
export function buyRoom(account) {
  const { state, price } = nextRoom(account);
  if (state !== "open" || account.inRaid) return false;
  account.credits -= price;
  account.base.rooms++;
  return true;
}
export function buyStash(account) {
  const { state, price } = nextStash(account);
  if (state !== "open" || account.inRaid) return false;
  account.credits -= price;
  account.base.stash++;
  sizeStash(account);
  return true;
}

export const moduleLevel = ({ base }, id) => base.levels[id] ?? 1;
// Put a module in room 2 to 6, or clear the room with null. A module that
// stands elsewhere trades places with the one it replaces.
export function placeModule(account, room, id) {
  const { base } = account,
    place = room - 2;
  if (!between(room, 2, base.rooms)) return false;
  if (id !== null && !Object.hasOwn(modules, id)) return false;
  if (base.modules[place] === id) return false;
  const from = id === null ? -1 : base.modules.indexOf(id);
  if (from >= 0) base.modules[from] = base.modules[place];
  base.modules[place] = id;
  return true;
}
