// The drone in front of the base. It flies out for small finds while the player
// does something else, and rests after a few flights. No DOM here.
import { items } from "./rules.js";
import { moduleLevel, stashFits, storeAll } from "./base.js";

const minute = 60000;
// The stash level that brings the drone.
export const droneStash = 3;
// One entry per level. Better levels fly more often and never find better things.
export const droneLevels = [
  { time: 60 * minute, flights: 3, load: 3 },
  { time: 50 * minute, flights: 4, load: 3 },
  { time: 40 * minute, flights: 5, load: 4 },
];
export const chargeTime = 120 * minute;
export const droneOdds = { grey: 62, green: 30, blue: 7, violet: 0.9, gold: 0.1 };
export const dronePool = {
  grey: ["wire", "oil", "pulse", "badgerMag"],
  green: ["bandage", "blood", "antibiotics", "weaponParts"],
  blue: ["cpu", "powerCell", "gear"],
  violet: ["watch", "drive", "surgicalKit"],
  gold: ["documents"],
};
const grades = Object.keys(dronePool);

export const newDrone = () => ({ flown: 0, back: 0, load: [] });
export function readDrone(saved) {
  const drone = newDrone();
  if (!saved || typeof saved !== "object") return drone;
  const most = droneLevels.at(-1);
  if (Number.isInteger(saved.flown) && saved.flown >= 0) drone.flown = Math.min(saved.flown, most.flights);
  if (Number.isFinite(saved.back) && saved.back > 0) drone.back = saved.back;
  if (Array.isArray(saved.load))
    drone.load = saved.load.filter((id) => typeof id === "string" && Object.hasOwn(items, id)).slice(0, most.load);
  return drone;
}
export const droneLevel = (account) => droneLevels[moduleLevel(account, "drone") - 1];
export const hasDrone = ({ base }) => base.stash >= droneStash;
// "none", "flying", "loaded", "charging" or "ready", with the wait and the flights
// left. The battery charges from the landing on, also below a load that waits.
export function droneState(account, now) {
  const { flown, back, load } = account.base.drone,
    { time, flights } = droneLevel(account);
  if (!hasDrone(account)) return { state: "none", flights: 0, left: 0, share: 0 };
  const wait = (ends, whole) => {
    // A clock moved back never makes the wait longer than the work itself.
    const left = Math.min(whole, Math.max(0, ends - now));
    return { left, share: 1 - left / whole };
  };
  const air = wait(back, time),
    rest = wait(back + chargeTime, chargeTime),
    empty = flown >= flights,
    battery = empty ? (rest.left ? 0 : flights) : flights - flown;
  if (load.length)
    return air.left
      ? { state: "flying", flights: Math.max(0, flights - flown), ...air }
      : { state: "loaded", flights: battery, left: 0, share: 1 };
  return empty && rest.left
    ? { state: "charging", flights: 0, ...rest }
    : { state: "ready", flights: battery, left: 0, share: 1 };
}
function draw(rng) {
  let roll = rng() * Object.values(droneOdds).reduce((a, b) => a + b, 0);
  const grade = grades.find((x) => (roll -= droneOdds[x]) < 0) ?? grades[0],
    pool = dronePool[grade];
  return pool[Math.floor(rng() * pool.length)];
}
// The load is settled at the start, so a reload cannot roll it again.
export function sendDrone(account, now, rng = Math.random) {
  const { state, flights } = droneState(account, now),
    { drone } = account.base;
  if (account.inRaid || state !== "ready") return false;
  const level = droneLevel(account);
  drone.flown = level.flights - flights + 1;
  drone.back = now + level.time;
  drone.load = Array.from({ length: level.load }, () => draw(rng)).sort(
    (a, b) => grades.indexOf(items[a].grade) - grades.indexOf(items[b].grade),
  );
  return true;
}
// Returns the items, or null when nothing waits or the stash has no place.
export function takeLoad(account, now) {
  const { drone } = account.base;
  if (account.inRaid || droneState(account, now).state !== "loaded" || !stashFits(account, ...drone.load)) return null;
  const { load } = drone;
  storeAll(account, load);
  drone.load = [];
  return load;
}
