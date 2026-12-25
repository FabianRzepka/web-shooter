// Swaps of the contacts: three random offers in the Missions tab that take
// spare parts and give something rarer. They change every six hours, each can be
// used once, and all of them cost more than they give, so nobody lives off them.
// No DOM here, and callers pass the time.
import { stashFits, storeAll } from "./base.js";
import { baseId, cargoLimit, count, limitedCargo, removeUnit } from "./rules.js";

export const swapTime = 6 * 60 * 60 * 1000;
export const swapCount = 3;

const swap = (contact, from, to) => ({ contact, from, to });
// Saves keep the names, so an offer survives a change of the table.
export const swaps = {
  electronics: swap("volt", { gear: 5, cpu: 1 }, { techCrate: 1 }),
  graphics: swap("volt", { gear: 5, cpu: 3 }, { gpu: 1, drive: 1 }),
  storage: swap("volt", { cpu: 5, wire: 3 }, { drive: 2 }),
  oldCard: swap("volt", { gpu: 1 }, { drive: 1, powerCell: 1 }),
  cables: swap("volt", { wire: 7 }, { powerCell: 1 }),
  gunsmith: swap("barrel", { gear: 3, wire: 3 }, { gunCrate: 1 }),
  spareParts: swap("barrel", { gear: 3 }, { weaponParts: 5 }),
  optics: swap("barrel", { cpu: 3, wire: 2 }, { lens: 2 }),
  collector: swap("broker", { gear: 5, cpu: 2 }, { rareCrate: 1 }),
  papers: swap("broker", { gear: 5 }, { documents: 1, watch: 1 }),
  silver: swap("broker", { gear: 2, cpu: 2 }, { silverCase: 1 }),
  surgery: swap("stitch", { blood: 4, gear: 1 }, { surgicalKit: 1 }),
  pharmacy: swap("stitch", { cpu: 3 }, { antibiotics: 3 }),
  heavyCargo: swap("hound", { gear: 4, wire: 3 }, { militaryCrate: 1 }),
  trophies: swap("hound", { tag: 2, gear: 4 }, { militaryCrate: 1, drive: 1 }),
  frequency: swap("relay", { gear: 3, wire: 2 }, { drive: 1, powerCell: 1 }),
  receiver: swap("relay", { gear: 2, cpu: 1 }, { drive: 1 }),
};

export function readSwaps(saved) {
  if (!Number.isInteger(saved?.slot) || !Array.isArray(saved.offers)) return null;
  const offers = [...new Set(saved.offers)];
  if (offers.length !== swapCount || !offers.every((id) => typeof id === "string" && Object.hasOwn(swaps, id)))
    return null;
  return { slot: saved.slot, offers, done: offers.filter((id) => saved.done?.includes?.(id)) };
}

const held = (stash, id) =>
  stash.reduce((sum, x) => sum + (baseId(x) === id ? count(x) : 0), 0);
export const affordable = ({ stash }, id) =>
  Object.entries(swaps[id].from).every(([item, n]) => held(stash, item) >= n);
export const swapsLeft = (now) => swapTime - (now % swapTime);

// The offers of this moment, each from another contact. The first one can be
// paid from the stash where possible, and the last round does not come back.
export function swapsAt(account, now, rng = Math.random) {
  const slot = Math.floor(now / swapTime),
    old = account.swaps;
  if (old?.slot === slot) return old;
  const offers = [];
  while (offers.length < swapCount) {
    const free = Object.keys(swaps).filter(
        (id) => !old?.offers.includes(id) && !offers.some((x) => swaps[x].contact === swaps[id].contact),
      ),
      paid = offers.length ? [] : free.filter((id) => affordable(account, id)),
      pool = paid.length ? paid : free;
    offers.push(pool[Math.floor(rng() * pool.length)]);
  }
  return (account.swaps = { slot, offers, done: [] });
}
export const swapItems = (list) =>
  Object.entries(list).flatMap(([id, n]) => Array(n).fill(id));
// "open", "done", "items" or "full".
export function swapState(account, id) {
  const { offers = [], done = [] } = account.swaps ?? {};
  if (!offers.includes(id)) return null;
  if (done.includes(id)) return "done";
  if (!affordable(account, id)) return "items";
  // The parts leave first and make room.
  const trial = limitedCargo([...account.stash], cargoLimit(account.stash));
  give(trial, swaps[id].from);
  return stashFits({ stash: trial }, ...swapItems(swaps[id].to)) ? "open" : "full";
}
function give(stash, from) {
  for (const id of swapItems(from))
    removeUnit(stash, stash.findIndex((x) => baseId(x) === id));
}
// `id` must still be on offer, so a click after the change of offers does nothing.
export function takeSwap(account, id, now) {
  swapsAt(account, now);
  if (account.inRaid || swapState(account, id) !== "open") return null;
  give(account.stash, swaps[id].from);
  const got = swapItems(swaps[id].to);
  storeAll(account, got);
  account.swaps.done.push(id);
  return got;
}
