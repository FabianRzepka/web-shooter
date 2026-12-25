// The safe case under the pockets. What lies in it survives death. A player rents
// it by the day. It starts with one cell and a bigger size, bought once at the
// computer of the base, stays. Callers pass the time. No DOM here.
import { baseId, count, removeUnit } from "./rules.js";
import { progress } from "./ranks.js";

export const vaultLevels = [
  { level: 1, price: 0, from: {}, shape: [1, 1] },
  { level: 10, price: 80000, from: { gear: 2 }, shape: [2, 1] },
  { level: 25, price: 350000, from: { gear: 5, weaponParts: 5 }, shape: [2, 2] },
];
// Columns and rows of the case as it is drawn. Smaller ones show the rest locked.
export const caseShape = vaultLevels.at(-1).shape;
// Seconds to put something in during a raid. The operator stands still meanwhile.
export const vaultTime = 5;
export const rentPrice = 15000;
export const rentTime = 24 * 3600000;
// Milliseconds of rent. It can be paid one day ahead, so more than two days
// means that the clock was moved back.
export const rentLeft = ({ base }, now = Date.now()) =>
  Math.min(2 * rentTime, Math.max(0, (base?.rent ?? 0) - now));
export const vaultCells = ({ base }, now = Date.now()) => {
  const [w, h] = vaultLevels[(base?.vault ?? 1) - 1].shape;
  return rentLeft({ base }, now) ? w * h : 0;
};
// "paid" with a whole day still ahead, "credits" or "open".
export const rentState = (account, now = Date.now()) =>
  rentLeft(account, now) > rentTime ? "paid" : account.credits < rentPrice ? "credits" : "open";
export function rentVault(account, now = Date.now()) {
  if (account.inRaid || rentState(account, now) !== "open") return false;
  account.credits -= rentPrice;
  account.base.rent = now + rentLeft(account, now) + rentTime;
  return true;
}
export const held = (list, id) => list.reduce((sum, x) => sum + (baseId(x) === id ? count(x) : 0), 0);
export const missing = (list, from) => Object.entries(from).some(([id, n]) => held(list, id) < n);
export function spend(list, from) {
  for (const [id, n] of Object.entries(from))
    for (let i = 0; i < n; i++) removeUnit(list, list.findIndex((x) => baseId(x) === id));
}
// The next size and why it cannot be bought yet: "level", "items", "credits",
// "open", or null with the largest case.
export function nextVault(account) {
  const next = vaultLevels[account.base.vault];
  if (!next) return null;
  return {
    ...next,
    number: account.base.vault + 1,
    state:
      progress(account.xp).level < next.level
        ? "level"
        : missing(account.stash, next.from)
          ? "items"
          : account.credits < next.price
            ? "credits"
            : "open",
  };
}
export function upgradeVault(account) {
  const next = nextVault(account);
  if (account.inRaid || next?.state !== "open") return false;
  account.credits -= next.price;
  spend(account.stash, next.from);
  account.base.vault++;
  return true;
}
