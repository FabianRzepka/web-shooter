// The base: rooms and base levels bought at its computer, modules bought in the
// shop, and which module stands in which room, with the Credit rig. No DOM here. The other modules work
// in production.js.
import { area, items, limitedCargo, pack, STASH_COLUMNS, used } from "./rules.js";
import { caseCells, sizeCases, store, trialOf } from "./cases.js";
import { progress } from "./ranks.js";
import { newDrone, readDrone } from "./drone.js";
import { readDecor } from "./decor.js";

// The first room holds the stash and the computer and is there from the start.
export const rooms = [
  { level: 1, price: 0 },
  { level: 4, price: 50000 },
  { level: 8, price: 100000 },
  { level: 12, price: 170000 },
  { level: 18, price: 250000 },
  { level: 26, price: 400000 },
];
// The levels of the base. Each one brings stash cells and the next look of the
// bunker, and asks for a number of owned rooms. A profile keeps the level in
// `base.stash`, because it was the level of the stash at first.
export const stashLevels = [
  { level: 1, price: 0, cells: 72, rooms: 1, look: "Raw concrete" },
  { level: 5, price: 60000, cells: 108, rooms: 2, look: "Proper lamps and cables" },
  { level: 12, price: 150000, cells: 144, rooms: 3, look: "Lit hall" },
  { level: 20, price: 300000, cells: 189, rooms: 5, look: "Renewed hall" },
  { level: 30, price: 600000, cells: 243, rooms: 6, look: "Trophies" },
];
export const shelfCells = 18;
// The Decoder left the game. Its price, its levels with their parts and the things
// that waited in it come back once.
const decoderWorth = [60000, 120000, 258000];
export function refundDecoder(account) {
  const { base, stash, kit } = account;
  if (!base) return 0;
  let paid = 0;
  const owned = Array.isArray(base.owned)
    ? base.owned.includes("decoder")
    : base.modules?.includes?.("decoder");
  if (owned) paid += decoderWorth[(base.levels?.decoder ?? 1) - 1] ?? decoderWorth[0];
  for (const { key, xp } of Array.isArray(base.jobs?.decoder) ? base.jobs.decoder.filter(Boolean) : [])
    if (key === "goldKey") stash.push(key);
    else if (between(xp, 1, 1e4)) account.xp += xp;
  // The readers below know neither the module nor its jobs.
  if (Array.isArray(base.owned)) base.owned = base.owned.filter((id) => id !== "decoder");
  if (Array.isArray(base.modules)) base.modules = base.modules.map((id) => (id === "decoder" ? null : id));
  delete base.jobs?.decoder;
  for (const list of [stash, kit?.bag, kit?.pockets])
    for (let i = list?.length ?? 0; i--; )
      if (list[i] === "damagedKey") {
        list.splice(i, 1);
        paid += 16000;
      }
  account.credits += paid;
  return paid;
}
// Every bought room adds a row to the stash.
export const roomCells = STASH_COLUMNS;
export const modules = {
  crate: { name: "Crate bench", text: "Opens sealed crates from raids", price: 20000 },
  workshop: { name: "Workshop", text: "Makes weapon attachments", price: 35000 },
  production: { name: "Production bench", text: "Makes magazines, medical supplies and surgical kits", price: 25000 },
  armor: { name: "Armor bench", text: "Repairs vests and helmets, strips guns for parts", price: 25000 },
  // Runs on graphics cards instead of levels.
  rig: { name: "Credit rig", text: "Earns credits with graphics cards", price: 80000, cards: true },
};
export const moduleLimit = 3;

// `owned` lists the modules from the shop. `modules` has one place per room after
// the first. `levels` belongs to the
// module, so a swapped one keeps it, and so do the `cards` in the Credit rig.
// `jobs` holds the queue of every module, `rigSince` the time from which the rig
// earns, `fuel` the milliseconds left in the generator and
// `vault` the level of the safe case and `rent` the time until which it is paid. `decor` lists the decorations,
// `building` holds the time when an upgrade of a module, the drone or the base ("stash")
// ends. `kept` is the space granted to a profile that owned more than the largest
// stash holds.
export const newBase = () => ({
  rooms: 1,
  stash: 1,
  owned: [],
  modules: rooms.slice(1).map(() => null),
  levels: {},
  cards: 0,
  jobs: Object.fromEntries(
    Object.keys(modules)
      .filter((id) => !modules[id].cards)
      .map((id) => [id, []]),
  ),
  rigSince: null,
  fuel: 0,
  vault: 1,
  rent: 0,
  decor: [],
  building: {},
  drone: newDrone(),
  kept: 0,
});
const hour = 3600000;
// A saved job needs items that still exist and a time that makes sense.
const goodJob = (job) =>
  typeof job?.key === "string" &&
  between(job.time, 1, hour) &&
  Number.isFinite(job.ends) &&
  Array.isArray(job.out) &&
  between(job.out.length, 1, 8) &&
  job.out.every((id) => typeof id === "string" && Object.hasOwn(items, id));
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
  for (const id of Object.keys(base.jobs))
    if (Array.isArray(saved.jobs?.[id]))
      base.jobs[id] = saved.jobs[id]
        .filter(goodJob)
        .slice(0, moduleLimit)
        .map(({ key, time, ends, out }) => ({ key, time, ends, out }));
  if (between(saved.vault, 1, 3)) base.vault = saved.vault;
  if (Number.isFinite(saved.rent)) base.rent = saved.rent;
  base.decor = readDecor(saved.decor);
  base.drone = readDrone(saved.drone);
  if (between(saved.levels?.drone, 2, moduleLimit)) base.levels.drone = saved.levels.drone;
  for (const id of ["stash", "drone", ...Object.keys(modules).filter((x) => !modules[x].cards)])
    if (Number.isFinite(saved.building?.[id])) base.building[id] = saved.building[id];
  if (between(saved.fuel, 0, 3 * hour)) base.fuel = saved.fuel;
  if (Number.isFinite(saved.rigSince)) base.rigSince = saved.rigSince;
  // Modules were free at first. What a player already used stays theirs.
  base.owned = Object.keys(modules).filter((id) =>
    Array.isArray(saved.owned)
      ? saved.owned.includes(id)
      : saved.modules?.includes?.(id) ||
        base.levels[id] ||
        base.jobs[id]?.length ||
        (modules[id].cards && base.cards),
  );
  base.modules = base.modules.map((_, i) => {
    const id = saved.modules?.[i];
    return i < base.rooms - 1 &&
      typeof id === "string" &&
      base.owned.includes(id) &&
      saved.modules.indexOf(id) === i
      ? id
      : null;
  });
  return base;
}

// Cases stand in the stash and take some of its cells, see cases.js.
export const stashCells = (account) =>
  Math.max(stashLevels[account.base.stash - 1].cells, account.base.kept) +
  (account.base.rooms - 1) * roomCells +
  (account.skills?.includes("Extra shelf") ? shelfCells : 0) -
  caseCells(account);
// The stash list carries its own limit, which drags and transfers respect.
export function sizeStash(account) {
  if (account.cases) sizeCases(account.cases);
  return limitedCargo(account.stash, stashCells(account));
}
export function stashFits(account, ...ids) {
  const trial = trialOf(account);
  return ids.every((id) => store(trial, id));
}
// Move items into the cases and the stash, the largest first. Returns what found no place.
export function storeAll(account, list) {
  return [...list]
    .sort((a, b) => area(b) - area(a))
    .filter((id) => !store(account, id));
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
// The next level of the base, which can also wait for "rooms" or be "building".
export function nextStash(account) {
  const { base } = account,
    next = nextOf(account, stashLevels, base.stash);
  if (base.building.stash) return { ...next, state: "building" };
  return next.state !== "level" && base.rooms < next.rooms ? { ...next, state: "rooms" } : next;
}
export function buyRoom(account) {
  const { state, price } = nextRoom(account);
  if (state !== "open" || account.inRaid) return false;
  account.credits -= price;
  account.base.rooms++;
  sizeStash(account);
  return true;
}
// Minutes that builders need for level 2 and 3 of a module, and for the base.
export const buildMinutes = [5, 10];
export const stashMinutes = 5;
const buildTime = ({ base }, id) =>
  60000 * (id === "stash" ? stashMinutes : buildMinutes[(base.levels[id] ?? 1) - 1]);
export const buildLeft = (account, id, now) =>
  Math.min(buildTime(account, id), Math.max(0, account.base.building[id] - now));
export const buildShare = (account, id, now) => 1 - buildLeft(account, id, now) / buildTime(account, id);
export function startBuilding(account, id, now) {
  account.base.building[id] = now + buildTime(account, id);
}
// Hands over what is ready and returns its ids. Real time counts, so the game may
// have been closed meanwhile.
export function finishBuilding(account, now = Date.now()) {
  const { base } = account;
  if (account.inRaid) return [];
  const done = [];
  for (const id of Object.keys(base.building)) {
    if (base.building[id] > now) {
      // A clock moved back never makes the work longer.
      base.building[id] = now + buildLeft(account, id, now);
      continue;
    }
    if (id === "stash") base.stash = Math.min(stashLevels.length, base.stash + 1);
    else base.levels[id] = Math.min(moduleLimit, (base.levels[id] ?? 1) + 1);
    delete base.building[id];
    done.push(id);
  }
  if (done.includes("stash")) sizeStash(account);
  return done;
}
export function buyStash(account, now = Date.now()) {
  const { state, price } = nextStash(account);
  if (state !== "open" || account.inRaid) return false;
  account.credits -= price;
  startBuilding(account, "stash", now);
  return true;
}

// What the shop does with a module: "open", "credits", "room" before the first
// room for modules, "owned" and "placed".
export function moduleOffer({ base, credits }, id) {
  const { price } = modules[id];
  return {
    price,
    state: base.modules.includes(id)
      ? "placed"
      : base.owned.includes(id)
        ? "owned"
        : base.rooms < 2
          ? "room"
          : credits < price
            ? "credits"
            : "open",
  };
}
export function buyModule(account, id) {
  if (!Object.hasOwn(modules, id) || account.inRaid) return false;
  const { state, price } = moduleOffer(account, id);
  if (state !== "open") return false;
  account.credits -= price;
  account.base.owned.push(id);
  return true;
}

export const moduleLevel = ({ base }, id) => base.levels[id] ?? 1;
// Credits per hour with 0 to 3 graphics cards. The rig stops when it is full.
export const rigRates = [0, 1500, 2500, 3500];
export const rigHours = 8;
export function rigState({ base }, now) {
  const rate = base.modules.includes("rig") ? rigRates[base.cards] : 0,
    limit = rate * rigHours;
  // A rig from an older save, or a clock that was moved back, starts now.
  if (rate && !(base.rigSince <= now && base.rigSince !== null)) base.rigSince = now;
  const time = rate ? Math.min(now - base.rigSince, rigHours * hour) : 0;
  return {
    rate,
    limit,
    earned: Math.floor((time / hour) * rate),
    left: rate ? rigHours * hour - time : 0,
  };
}
export function cashRig(account, now) {
  const { earned } = rigState(account, now);
  if (!earned || account.inRaid) return 0;
  account.credits += earned;
  account.base.rigSince = now;
  return earned;
}

export const busy = ({ base }, id) => !!base.jobs[id]?.length || !!base.building[id];
// Put a module in room 2 to 6, or clear the room with null. A module that
// stands elsewhere trades places with the one it replaces. A module with work in
// its queue or with builders stays in the base, and a rig that leaves pays out first.
export function placeModule(account, room, id, now = Date.now()) {
  const { base } = account,
    place = room - 2;
  if (!between(room, 2, base.rooms)) return false;
  if (id !== null && !base.owned.includes(id)) return false;
  if (base.modules[place] === id) return false;
  const from = id === null ? -1 : base.modules.indexOf(id);
  const leaving = from < 0 ? base.modules[place] : null;
  if (busy(account, leaving)) return false;
  if (leaving === "rig") {
    cashRig(account, now);
    base.rigSince = null;
  }
  if (id === "rig" && from < 0) base.rigSince = now;
  if (from >= 0) base.modules[from] = base.modules[place];
  base.modules[place] = id;
  return true;
}
