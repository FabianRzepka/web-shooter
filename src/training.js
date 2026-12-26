// The gym of the base: the rules of one set at the bar, the boost it gives for the
// next raids and the condition that grows with finished sets and fades without
// them. No DOM here, gymView.js runs the set on the screen.
import { progress } from "./ranks.js";
import { missing, spend } from "./cases.js";

const day = 864e5;
// `sets` are the counted sets a step takes. A stronger step asks for more
// repetitions and pays with a better boost.
export const conditions = [
  { sets: 0, reps: 5, boost: { kg: 1, stamina: 3 } },
  { sets: 3, reps: 6, boost: { kg: 1.5, stamina: 5 } },
  { sets: 7, reps: 7, boost: { kg: 2, stamina: 7 } },
  { sets: 14, reps: 8, boost: { kg: 3, stamina: 9 } },
];
// What level 2, 3 and 4 of the gym cost. Level 1 is the decoration itself, see
// decor.js. The level is the highest step the condition can reach.
export const gymLevels = [
  { level: 25, price: 150000, from: { weaponParts: 4 }, look: "a rack of dumbbells" },
  { level: 30, price: 200000, from: { weaponParts: 6, oil: 3 }, look: "kettlebells and a new mat" },
  { level: 35, price: 300000, from: { weaponParts: 8, cpu: 2 }, look: "light and gold trim" },
];
// A gym from before the levels cost 400,000 cr, more than the first two together.
const oldLevel = 3;
export const boostRaids = 2;
// The first step is lost after `restDays` without a set, the next ones every `fadeDays`.
export const restDays = 3;
export const fadeDays = 2;
// After a set that counts, the next one counts this many milliseconds later.
export const setGap = 5 * 36e5;
// The same with fuel in the generator. The gym itself burns none.
export const fuelGap = 4 * 36e5;

// `level` is the bought level of the gym, `sets` how many sets count for the
// condition, `counted` the time of the last one of them and `last` of any set.
// `raids` is how many raids the boost still lasts and `step` which boost it is.
export const newGym = () => ({ level: 1, sets: 0, counted: 0, last: 0, raids: 0, step: 1 });
export function readGym(saved, owned = false) {
  const gym = newGym(),
    between = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
  if (between(saved?.level, 1, conditions.length)) gym.level = saved.level;
  else if (owned) gym.level = oldLevel;
  // The first version counted one set a day.
  const sets = saved?.sets ?? saved?.days;
  if (between(sets, 0, conditions.at(-1).sets)) gym.sets = sets;
  for (const key of ["counted", "last"])
    if (Number.isFinite(saved?.[key]) && saved[key] > 0) gym[key] = saved[key];
  if (between(saved?.raids, 0, boostRaids)) gym.raids = saved.raids;
  if (between(saved?.step, 1, conditions.length)) gym.step = saved.step;
  return gym;
}

const stepAt = (sets) => conditions.findLastIndex((c) => sets >= c.sets);
// Sets that still count after a break.
export function setsOf({ sets, last }, now) {
  const idle = (now - last) / day - restDays;
  if (idle < 0) return sets;
  return conditions[Math.max(0, stepAt(sets) - 1 - Math.floor(idle / fadeDays))].sets;
}
// Milliseconds until a set counts again. A clock moved back never makes it longer.
export function setWait({ base: { gym, fuel } }, now = Date.now()) {
  const gap = fuel > 0 ? fuelGap : setGap;
  return gym.counted ? Math.max(0, Math.min(gap, gym.counted + gap - now)) : 0;
}
// The step of now, 1 to 4. The level of the gym holds it back.
export const conditionOf = ({ base }, now = Date.now()) =>
  Math.min(base.gym.level, stepAt(setsOf(base.gym, now)) + 1);
// The next level of the gym: "level", "items", "credits" or "open", null without one.
export function nextGym(account) {
  const { base, xp, credits } = account,
    next = gymLevels[base.gym.level - 1];
  if (!next || !base.decor.includes("gym")) return null;
  return {
    ...next,
    number: base.gym.level + 1,
    state:
      progress(xp).level < next.level
        ? "level"
        : missing(account, next.from)
          ? "items"
          : credits < next.price
            ? "credits"
            : "open",
  };
}
export function upgradeGym(account) {
  const next = nextGym(account);
  if (account.inRaid || next?.state !== "open") return false;
  account.credits -= next.price;
  spend(account, next.from);
  account.base.gym.level++;
  return true;
}
// What a set would bring now: progress of the condition, and a boost that is not
// already as good and as long.
export function setGain(account, now = Date.now()) {
  const { gym } = account.base;
  return {
    counts: setsOf(gym, now) < conditions.at(-1).sets && !setWait(account, now),
    boost: gym.raids < boostRaids || conditionOf(account, now) > gym.step,
  };
}
// A finished set. It always renews the boost, but counts for the condition only
// after the wait.
export function finishSet(account, now = Date.now()) {
  const { base } = account;
  if (account.inRaid || !base.decor.includes("gym")) return false;
  const { gym } = base,
    counts = !setWait(account, now);
  gym.sets = Math.min(conditions.at(-1).sets, setsOf(gym, now) + (counts ? 1 : 0));
  if (counts) gym.counted = now;
  gym.last = now;
  gym.step = conditionOf(account, now);
  gym.raids = boostRaids;
  return true;
}
// What the last set adds to the operator, null without a boost.
export const boostOf = ({ base }) =>
  base?.gym?.raids && base.decor.includes("gym") ? conditions[base.gym.step - 1].boost : null;
// Every raid takes one from the boost, however it ends.
export function spendBoost({ base }) {
  if (base?.gym?.raids) base.gym.raids--;
}
export const boostText = ({ kg, stamina }) => "+" + kg + " kg, +" + stamina + " stamina";

// One set. `y` is the height of the bar from 0 to 1. Every push lifts it, and it
// sinks all the time, faster with each repetition and each step.
export const maxDrops = 3;
const lift = 0.1,
  // Faster pushes than this do not count, so a clicking tool gains nothing.
  shortest = 0.08,
  lowering = 0.45,
  held = 0.3;
export const newSet = (step) => ({
  step,
  reps: conditions[step - 1].reps,
  done: 0,
  drops: 0,
  y: 0,
  peak: 0,
  // Seconds since the last push and until the bar is down again after a repetition.
  since: 1,
  rest: 0,
  state: "on",
});
export const sinking = ({ step, done }) => 0.18 + 0.045 * (step - 1) + 0.018 * done;
// Returns "rep", "won", "push" or null.
export function push(set) {
  if (set.state !== "on" || set.rest > 0 || set.since < shortest) return null;
  set.since = 0;
  set.y = Math.min(1, set.y + lift);
  set.peak = Math.max(set.peak, set.y);
  if (set.y < 0.999) return "push";
  set.done++;
  set.peak = 0;
  set.rest = lowering;
  if (set.done < set.reps) return "rep";
  set.state = "won";
  return "won";
}
// Returns "drop", "lost" or null.
export function sink(set, dt) {
  if (set.state !== "on") return null;
  set.since += dt;
  if (set.rest > 0) {
    set.rest = Math.max(0, set.rest - dt);
    set.y = set.rest / lowering;
    return null;
  }
  set.y = Math.max(0, set.y - sinking(set) * dt);
  if (set.y || set.peak < held) return null;
  set.peak = 0;
  set.drops++;
  if (set.drops < maxDrops) return "drop";
  set.state = "lost";
  return "lost";
}
