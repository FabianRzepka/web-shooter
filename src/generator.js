// The generator beside the computer of the base. A canister of fuel makes some
// modules faster, but only while the game is open. No DOM here, and callers pass
// the time, so tests set the clock.
import { moduleLevel } from "./base.js";
import { baseId, count, removeUnit } from "./rules.js";

export const fuelTime = 60 * 60000;
export const tankSize = 3;
// The Credit rig stays out, so fuel never turns into credits.
export const fuelled = ["production", "workshop", "crate"];
// Higher module levels get more out of the fuel. The gap between them grows
// instead of closing.
export const fuelSpeed = [1.2, 1.35, 1.5];

export const speedOf = (account, id) =>
  account.base.fuel > 0 && fuelled.includes(id) ? fuelSpeed[moduleLevel(account, id) - 1] : 1;
// How long work of `left` ms still takes with the fuel in the tank, while the
// game stays open.
export function boosted(account, id, left) {
  const speed = speedOf(account, id),
    { fuel } = account.base;
  return Math.ceil(left / speed <= fuel ? left / speed : left - fuel * (speed - 1));
}
export const spareFuel = ({ stash }) =>
  stash.reduce((sum, id) => sum + (baseId(id) === "fuel" ? count(id) : 0), 0);
// "open", "full" or "empty" when the stash holds no canister.
export const tankState = (account) =>
  account.base.fuel > (tankSize - 1) * fuelTime ? "full" : spareFuel(account) ? "open" : "empty";
export function refuel(account) {
  if (account.inRaid || tankState(account) !== "open") return false;
  removeUnit(account.stash, account.stash.findIndex((id) => baseId(id) === "fuel"));
  account.base.fuel += fuelTime;
  return true;
}
// Call it while the game is open. The tank only empties while a fuelled module
// works. Returns whether it did.
export function burn(account, ms, now) {
  const { base } = account,
    time = Math.min(base.fuel, Math.max(0, Math.round(ms)));
  if (!time) return false;
  const busy = fuelled.filter(
    (id) => base.modules.includes(id) && base.jobs[id].some((job) => job.ends > now),
  );
  for (const id of busy) {
    const saved = Math.round(time * (speedOf(account, id) - 1));
    for (const job of base.jobs[id]) if (job.ends > now) job.ends -= saved;
  }
  if (busy.length) base.fuel -= time;
  return busy.length > 0;
}
// A canister from the dealer goes straight into the tank. Making one is cheaper.
export const fuelPrice = 10000;
export const fuelOffer = (account) =>
  account.base.fuel > (tankSize - 1) * fuelTime ? "full" : account.credits < fuelPrice ? "credits" : "open";
export function buyFuel(account) {
  if (account.inRaid || fuelOffer(account) !== "open") return false;
  account.credits -= fuelPrice;
  account.base.fuel += fuelTime;
  return true;
}
