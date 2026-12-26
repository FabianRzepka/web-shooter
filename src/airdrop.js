// The supply drop: in some raids a plane leaves one crate about halfway
// through. This module decides when and where. airdropScene.js draws it.
import { raidTime } from "./rules.js";

// Share of raids with a drop.
export const dropChance = 0.2;
// Seconds from the message to the ground, and the height it falls from.
export const fallTime = 24;
export const dropHeight = 62;
// Level open ground without a roof or a tree, spread over the whole map.
export const dropSpots = [
  [-60, -56],
  [0, -44],
  [88, -60],
  [48, -100],
  [-92, 60],
  [-24, 88],
  [4, 56],
  [92, 60],
  [44, 28],
  [-40, 32],
];
// `at` is the time left on the raid clock.
export function planDrop(rng = Math.random) {
  if (rng() >= dropChance) return null;
  return { phase: "waiting", at: raidTime * (0.44 + 0.12 * rng()), spot: null, fall: 0 };
}
// Never on top of the player and never across the whole map either.
export function pickSpot(player, rng = Math.random) {
  const gap = ([x, z]) => Math.hypot(x - player.x, z - player.z);
  const fair = dropSpots
    .map((_, i) => i)
    .filter((i) => gap(dropSpots[i]) > 35 && gap(dropSpots[i]) < 150);
  return fair[Math.floor(rng() * fair.length)];
}
// The living guard closest to the spot, who has nobody in sight. Raiders come for the
// crate on their own. `free` leaves out posts that nobody should leave.
export function dropGuard(bots, spot, free = () => true) {
  const gap = (b) => Math.hypot(b.x - spot.x, b.z - spot.z);
  return bots
    .filter((b) => b.hp > 0 && !b.raider && !b.team && !b.route && !b.start && !b.target && free(b))
    .sort((a, b) => gap(a) - gap(b))[0];
}
// Returns "called" when the plane arrives and "landed" when the crate is down.
export function tickDrop(drop, time, dt, player, rng = Math.random) {
  if (!drop) return null;
  if (drop.phase === "waiting" && time <= drop.at) {
    drop.phase = "falling";
    drop.fall = 0;
    drop.spot = pickSpot(player, rng);
    return "called";
  }
  if (drop.phase === "falling") {
    drop.fall = Math.min(fallTime, drop.fall + dt);
    if (drop.fall >= fallTime) {
      drop.phase = "landed";
      return "landed";
    }
  }
  return null;
}
export const dropAltitude = (drop) => dropHeight * (1 - drop.fall / fallTime);
