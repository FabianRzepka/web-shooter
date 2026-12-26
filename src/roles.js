// Characters of the raid bots. A role changes how a bot moves and when it
// fires, never its health or its gun. Fighters of team matches have none.
import { locations } from "./locations.js";

const posts = locations.flatMap((l) => l.posts);

// `ring` is the distance a flanking bot looks for, `hide` stretches the time
// behind cover, `strafe` is the chance of a side step between bursts, `frag`
// the chance to carry a grenade for a player who sits still, `focus` the chance
// that a burst is a good one, and `pace` scales the speed of walking.
export const roles = {
  careful: { ring: [13, 21], hide: 1.5, strafe: 0.35, frag: 0.12, focus: 0.1, pace: 0.96, coverFirst: true, patient: 2.5 },
  assault: { ring: [6, 11], hide: 0.6, strafe: 0.7, frag: 0.35, focus: 0.08, pace: 1.1, coverFirst: false, patient: 0 },
  marksman: { ring: [20, 34], hide: 1.2, strafe: 0.12, frag: 0, focus: 0.25, pace: 1, coverFirst: true, patient: 4 },
};
// Raiders are the better shots, but only now and then.
const raiderFocus = 0.08;
// What is left of the aim error in a good burst.
export const focusError = 0.6;

// New players meet weaker bots: 1 at level 1, nothing left from level 6 on. It
// follows the level and not the kit, so a cheap kit never makes raids easier.
export const easyLevels = 5;
export const easeAt = (level) => Math.min(1, Math.max(0, (easyLevels + 1 - level) / easyLevels));
// While any of it is left, there is no raider at the exit, no grenade, no good
// burst and nobody who suppresses for an ally. The rest fades with each level.
export const easyError = (ease) => 1 + 0.7 * ease;
export const easyPause = (ease) => 1 + 0.4 * ease;
// How far beyond the alert radius shots draw somebody who comes to look.
export const hearing = (ease) => 2.2 - 1.2 * ease;

// The bolt-action rifle makes a marksman and the SMG never does. Only Spark
// takes the long scope of a marksman well.
export function drawRole(b, rng = Math.random, ease = 0) {
  if (b.camper || b.weaponIndex === 2) return "marksman";
  const roll = rng();
  if (b.weaponIndex === 4) return roll < 0.7 ? "assault" : "careful";
  if (b.weaponIndex === 0 && roll < 0.2 && !ease) return "marksman";
  return roll < 0.6 ? "assault" : "careful";
}
export const focused = (b, rng = Math.random) =>
  !!b.role && rng() < roles[b.role].focus + (b.raider ? raiderFocus : 0);

// A scope flashes in the light for this long before the first shot at the
// player, so nobody is hit out of nowhere.
export const glintLead = { camper: 1.4, marksman: 0.9 };
export const leadOf = (b) =>
  b.role === "marksman" ? glintLead[b.camper ? "camper" : "marksman"] : 0;

// A raider who waits near the open exit. He comes in one raid out of four.
export const camperChance = 0.25;
export const campRange = [24, 46];
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// What he watches: the ground before the tunnel, behind the sandbags.
export const campView = ({ x, z }) =>
  [7, 15].map((back) => ({ x: Math.sign(x) * (120 - back), z }));
// Every place beside a wall that overlooks the way to the exit and lies away
// from the player's insertion and from the guards.
export function nests(nav, clear, exit, start) {
  const view = campView(exit);
  return nav.cover.filter((p) => {
    const d = gap(p, view[0]);
    return (
      // Never inside the tunnel itself.
      Math.abs(p.x) < 116 &&
      d >= campRange[0] &&
      d <= campRange[1] &&
      gap(p, start) > 50 &&
      posts.every(([x, z]) => gap(p, { x, z }) > 26) &&
      view.every((at) => clear(p, 0.99, at, 1.2))
    );
  });
}
// The nest of this raid or null. A nest without a way to the exit is no use.
export function drawCamp(nav, clear, exit, start, rng = Math.random, ease = 0) {
  if (rng() >= camperChance || ease) return null;
  const free = nests(nav, clear, exit, start);
  while (free.length) {
    const [p] = free.splice(Math.floor(rng() * free.length), 1);
    if (nav.route(p, exit)) return { x: p.x, z: p.z, view: campView(exit)[0] };
  }
  return null;
}
