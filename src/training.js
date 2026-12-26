// The gym of the base: the rules of one set at the bar, the boost it gives for the
// next raids and the condition that grows with training days and fades without
// them. No DOM here, gymView.js runs the set on the screen.
import { progress } from "./ranks.js";
import { missing, spend } from "./cases.js";

const day = 864e5;
// `days` are the training days a step takes. A stronger step asks for more
// repetitions and pays with a better boost.
export const conditions = [
  { days: 0, reps: 5, boost: { kg: 1, stamina: 3 } },
  { days: 3, reps: 6, boost: { kg: 1.5, stamina: 5 } },
  { days: 7, reps: 7, boost: { kg: 2, stamina: 7 } },
  { days: 14, reps: 8, boost: { kg: 3, stamina: 9 } },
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

// `level` is the bought level of the gym, `days` counts training days, `last` is the time of the last set, `raids` how many
// raids the boost still lasts and `step` which boost it is.
export const newGym = () => ({ level: 1, days: 0, last: 0, raids: 0, step: 1 });
export function readGym(saved, owned = false) {
  const gym = newGym(),
    between = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
  if (between(saved?.level, 1, conditions.length)) gym.level = saved.level;
  else if (owned) gym.level = oldLevel;
  if (between(saved?.days, 0, conditions.at(-1).days)) gym.days = saved.days;
  if (Number.isFinite(saved?.last) && saved.last > 0) gym.last = saved.last;
  if (between(saved?.raids, 0, boostRaids)) gym.raids = saved.raids;
  if (between(saved?.step, 1, conditions.length)) gym.step = saved.step;
  return gym;
}

const stepAt = (days) => conditions.findLastIndex((c) => days >= c.days);
// Training days that still count after a break.
export function daysOf({ days, last }, now) {
  const idle = (now - last) / day - restDays;
  if (idle < 0) return days;
  return conditions[Math.max(0, stepAt(days) - 1 - Math.floor(idle / fadeDays))].days;
}
// The step of today, 1 to 4. The level of the gym holds it back.
export const conditionOf = ({ base }, now = Date.now()) =>
  Math.min(base.gym.level, stepAt(daysOf(base.gym, now)) + 1);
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
// A finished set. Only the first one of a day counts for the condition.
export function finishSet(account, now = Date.now()) {
  const { base } = account;
  if (account.inRaid || !base.decor.includes("gym")) return false;
  const { gym } = base,
    again = new Date(gym.last).toDateString() === new Date(now).toDateString();
  gym.days = Math.min(conditions.at(-1).days, daysOf(gym, now) + (again ? 0 : 1));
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
