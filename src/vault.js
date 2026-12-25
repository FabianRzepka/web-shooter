// The safe case under the pockets. What lies in it survives death. It starts
// with one cell and grows at the computer of the base. No DOM here.
import { baseId, count, removeUnit } from "./rules.js";
import { progress } from "./ranks.js";

export const vaultLevels = [
  { level: 1, price: 0, from: {}, shape: [1, 1] },
  { level: 10, price: 80000, from: { gear: 2 }, shape: [2, 1] },
  { level: 25, price: 350000, from: { gear: 5, weaponParts: 5 }, shape: [2, 2] },
];
// Seconds to put something in during a raid. The operator stands still meanwhile.
export const vaultTime = 5;
export const vaultCells = ({ base }) => {
  const [w, h] = vaultLevels[(base?.vault ?? 1) - 1].shape;
  return w * h;
};
const held = (list, id) => list.reduce((sum, x) => sum + (baseId(x) === id ? count(x) : 0), 0);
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
        : Object.entries(next.from).some(([id, n]) => held(account.stash, id) < n)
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
  for (const [id, n] of Object.entries(next.from))
    for (let i = 0; i < n; i++)
      removeUnit(account.stash, account.stash.findIndex((x) => baseId(x) === id));
  account.base.vault++;
  return true;
}
