import test from "node:test";
import assert from "node:assert/strict";
import { boostOf, boostRaids, conditionOf, conditions, finishSet, fuelGap, maxDrops, gymLevels, newSet, nextGym, push, readGym, setGain, setGap, setWait, sink, sinking, upgradeGym } from "../src/training.js";
import { perksOf } from "../src/skills.js";
import { perk, weightLimit } from "../src/rules.js";
import { deploy, operator, settle, starter } from "../src/profile.js";
import { newBase, readBase } from "../src/base.js";
import { levelStart } from "../src/ranks.js";
import { baseNeeds } from "../src/production.js";
import { decor } from "../src/decor.js";

const noon = new Date(2026, 11, 1, 12).getTime(),
  day = 864e5;
const owner = (level = 50) => {
  const account = Object.assign(starter(), { xp: levelStart(level) });
  account.base.decor.push("gym");
  return account;
};
const values = (account) => {
  const p = { perks: perksOf(account) };
  return [weightLimit(p), perk(p, "stamina")];
};
// Play a set with an even pace of pushes and return how it ends.
function play(step, pace, limit = 90) {
  const set = newSet(step),
    dt = 1 / 120;
  let time = 0,
    next = 0;
  while (set.state === "on" && time < limit) {
    if (time >= next) {
      push(set);
      next += 1 / pace;
    }
    sink(set, dt);
    time += dt;
  }
  return { ...set, time };
}

test("A quick pace wins every set, a slow one none, and higher steps ask for more", () => {
  let last = 0;
  conditions.forEach(({ reps }, i) => {
    const won = play(i + 1, 7);
    assert.equal(won.state, "won");
    assert.equal(won.done, reps);
    assert.ok(won.time > last && won.time < 40, "step " + (i + 1) + " took " + won.time);
    last = won.time;
    assert.notEqual(play(i + 1, 1.5).state, "won");
  });
  // The pace that wins the first step is too slow for the last repetitions of step 4.
  assert.equal(play(1, 4).state, "won");
  assert.notEqual(play(4, 4).state, "won");
  assert.ok(sinking({ step: 4, done: 7 }) > sinking({ step: 1, done: 4 }));
});

test("Pushes faster than a hand do not count and a dropped bar costs one try", () => {
  assert.ok(Math.abs(play(1, 60).time - play(1, 12).time) < 1.5);
  const set = newSet(1);
  const raise = () => {
    for (let i = 0; i < 5; i++) {
      push(set);
      sink(set, 0.09);
    }
  };
  for (let i = 1; i <= maxDrops; i++) {
    raise();
    let got = null;
    while (!got) got = sink(set, 0.05);
    assert.equal(got, i < maxDrops ? "drop" : "lost");
  }
  assert.equal(push(set), null);
});

test("A set counts every five hours and the level of the gym holds the condition back", () => {
  const account = owner(1),
    { gym } = account.base;
  gym.level = 4;
  for (let i = 0; i < 14; i++) {
    const now = noon + i * setGap;
    assert.equal(setWait(account, now), 0);
    assert.ok(finishSet(account, now));
    assert.equal(setWait(account, now + 36e5), setGap - 36e5);
    // A set in between renews the boost and does not push the wait back.
    gym.raids = 0;
    assert.ok(finishSet(account, now + setGap - 1));
    assert.deepEqual([gym.sets, gym.raids], [i + 1, boostRaids]);
  }
  const now = noon + 14 * setGap;
  assert.equal(conditionOf(account, now), 4);
  for (const level of [1, 2, 3, 4]) {
    gym.level = level;
    assert.equal(conditionOf(account, now), level);
  }
  assert.equal(setWait(account, noon - 30 * day), setGap, "a clock moved back waits no longer");
});

test("Condition fades after three days and then every two, never below the first step", () => {
  const account = owner();
  account.base.gym = { level: 4, sets: 14, counted: noon, last: noon, raids: 0, step: 4 };
  const after = (days) => conditionOf(account, noon + days * day);
  assert.deepEqual([0, 2.9, 3, 4.9, 5, 7, 60].map(after), [4, 4, 3, 3, 2, 1, 1]);
  // A clock moved back takes nothing.
  assert.equal(after(-5), 4);
  finishSet(account, noon + 5 * day);
  assert.equal(account.base.gym.sets, 4);
});

test("A set boosts the next two raids, however they end", () => {
  const account = owner();
  assert.deepEqual(values(account), [19, 103]);
  finishSet(account, noon);
  assert.deepEqual(values(account), [20, 106]);
  for (let left = boostRaids; left; left--) {
    assert.equal(account.base.gym.raids, left);
    const p = operator(account);
    assert.equal(p.stamina, 106);
    deploy(account);
    assert.equal(finishSet(account, noon), false, "nobody trains during a raid");
    settle(account, p, left === 1);
  }
  assert.equal(boostOf(account), null);
  assert.deepEqual(values(account), [19, 103]);
  // The best the gym can do.
  account.base.gym = { level: 4, sets: 14, counted: noon, last: noon, raids: 2, step: 4 };
  assert.deepEqual(values(account), [22, 112]);
});

test("Every level of the gym needs a player level, parts and credits", () => {
  const account = owner(24);
  account.stash.length = 0;
  account.credits = 0;
  assert.equal(nextGym(account).state, "level");
  gymLevels.forEach(({ level, price, from }, i) => {
    account.xp = levelStart(level);
    assert.equal(nextGym(account).state, "items");
    for (const [id, n] of Object.entries(from)) {
      assert.ok(baseNeeds(account)[id] >= n, "the bulk sale keeps " + id);
      account.stash.push(...Array(n).fill(id));
    }
    assert.equal(nextGym(account).state, "credits");
    assert.equal(upgradeGym(account), false);
    account.credits = price;
    assert.ok(upgradeGym(account));
    assert.deepEqual([account.credits, account.stash.length, account.base.gym.level], [0, 0, i + 2]);
  });
  assert.equal(nextGym(account), null);
  assert.equal(upgradeGym(account), false);
  // The strongest decoration that helps in raids also costs more than the motorcycle.
  assert.ok(decor.gym.price + gymLevels.reduce((sum, { price }) => sum + price, 0) > decor.bike.price);
});

test("Older saves and broken values start fresh", () => {
  const { gym, ...old } = newBase();
  // A gym that cost 400,000 cr before the levels keeps its worth.
  assert.deepEqual(readBase({ ...old, decor: ["gym"] }, []).gym, { ...gym, level: 3 });
  assert.deepEqual(readBase({ ...old, decor: ["neon"] }, []).gym, gym);
  assert.equal(readBase({ ...newBase(), decor: ["gym"] }, []).gym.level, 1);
  assert.deepEqual(readGym({ level: 5, sets: 99, counted: -1, last: "x", raids: 9, step: 0 }), gym);
  assert.equal(readGym({ days: 5 }).sets, 5, "the first version counted days");
  const kept = { level: 2, sets: 5, counted: noon, last: noon, raids: 1, step: 2 };
  assert.deepEqual(readGym(kept), kept);
  const account = starter();
  assert.equal(finishSet(account, noon), false, "no gym, no set");
});

test("The gym tells what a set brings: progress, only the boost or nothing", () => {
  const account = owner(),
    { gym } = account.base,
    later = noon + 36e5;
  assert.deepEqual(setGain(account, noon), { counts: true, boost: true });
  finishSet(account, noon);
  assert.deepEqual(setGain(account, later), { counts: false, boost: false });
  gym.raids = 1;
  assert.deepEqual(setGain(account, later), { counts: false, boost: true });
  gym.raids = 2;
  assert.deepEqual(setGain(account, noon + setGap), { counts: true, boost: false });
  // A better gym opens a better boost at once.
  gym.sets = 14;
  gym.level = 4;
  assert.deepEqual(setGain(account, noon + setGap), { counts: false, boost: true });
});

test("Fuel in the generator shortens the wait for the next set and is not used up", () => {
  const account = owner(),
    { base } = account;
  finishSet(account, noon);
  assert.equal(setWait(account, noon), setGap);
  base.fuel = 36e5;
  assert.equal(setWait(account, noon), fuelGap);
  assert.equal(setGain(account, noon + fuelGap - 1).counts, false);
  finishSet(account, noon + fuelGap);
  assert.equal(base.gym.sets, 2);
  assert.equal(base.fuel, 36e5);
  // An empty tank brings the usual wait back.
  base.fuel = 0;
  assert.equal(setWait(account, noon + fuelGap), setGap);
});
