import test from "node:test";
import assert from "node:assert/strict";
import {
  allMissions,
  collect,
  contacts,
  finished,
  goalText,
  handIn,
  missionAt,
  needs,
  offerOf,
  pools,
  readMissions,
  record,
  renew,
  spares,
  callsOf,
  freePlaces,
  leaveMission,
  story,
  storyById,
  takeMission,
  takenNow,
  weeklyCrates,
  blockedGoals,
  goalTier,
  tasksOf,
  turnEnds,
} from "../src/missions.js";
import { addStack, items } from "../src/rules.js";
import { difficulties } from "../src/difficulty.js";
import { levelStart } from "../src/ranks.js";
import { operator, readProfile, profileKey, starter } from "../src/profile.js";

const noon = new Date(2026, 11, 24, 12).getTime(),
  day = 24 * 3600 * 1000;
const kill = { on: "kill", raider: false, head: false };
const open = (account) =>
  story.filter((m) => missionAt(account, "story:" + m.id).state !== "locked" && missionAt(account, "story:" + m.id).state !== "done").map((m) => m.id);
// Finish a story mission the way a player would.
function finish(account, id) {
  const key = "story:" + id;
  if (missionAt(account, key).state === "free") {
    for (const other of takenNow(account)) leaveMission(account, other);
    assert.ok(takeMission(account, id), id);
  }
  assert.ok(["open", "ready"].includes(missionAt(account, key).state), id);
  for (const goal of storyById.get(id).goals) {
    if (goal.on === "hand") {
      for (let i = 0; i < goal.n; i++) account.stash.push(goal.id);
      handIn(account, key);
    } else
      for (let i = 0; i < 100; i++)
        record(account, {
          on: goal.on === "haul" ? "extract" : goal.on,
          raider: true,
          head: true,
          box: goal.box ?? "field",
          at: goal.at,
          value: 1e6,
          found: ["gpu"],
        });
  }
  assert.equal(missionAt(account, key).state, "ready", id);
  return collect(account, key);
}

test("The story has 36 missions that lead into each other", () => {
  assert.equal(story.length, 36);
  assert.equal(storyById.size, 36);
  const count = (id) => story.filter((m) => m.contact === id).length;
  assert.deepEqual(Object.keys(contacts).map(count), [6, 6, 6, 7, 6, 5]);
  for (const m of story) {
    assert.ok(m.goals.length && m.xp > 0 && m.credits > 0, m.id);
    for (const from of m.after) assert.ok(storyById.has(from), from);
    for (const goal of m.goals)
      if (goal.on === "hand") assert.ok(items[goal.id], goal.id);
  }
  for (const kind of ["daily", "weekly"])
    for (const goal of pools[kind].flat(3))
      if (goal.on === "hand") assert.ok(items[goal.id], goal.id);
});

test("Both paths open the finale and the hubs count finished contacts", () => {
  const account = starter();
  assert.deepEqual(open(account), ["radioCheck"]);
  for (const id of ["radioCheck", "clearSignal", "wayOut"]) finish(account, id);
  assert.deepEqual(open(account), ["firstAid", "openingOffer"]);
  finish(account, "firstAid");
  finish(account, "cleanSupplies");
  finish(account, "noManDown");
  assert.equal(missionAt(account, "story:longNight").state, "free");
  // The other path stays available.
  assert.equal(missionAt(account, "story:fieldHospital").state, "free");
  assert.equal(missionAt(account, "story:signal").state, "locked");
  assert.equal(finish(account, "longNight").contact, "stitch");
  assert.deepEqual(finished(account), ["stitch"]);
  assert.equal(missionAt(account, "story:signal").state, "free");
  finish(account, "signal");
  assert.equal(missionAt(account, "story:deadCircuits").state, "free");
  assert.equal(missionAt(account, "story:blackBox").state, "locked");
});

test("The whole story can be finished", () => {
  const account = starter();
  for (let i = 0; i < story.length; i++) {
    // Raids move every open mission on, so some are ready before their turn.
    const next = story.find((m) =>
      ["free", "open", "ready"].includes(missionAt(account, "story:" + m.id).state),
    );
    assert.ok(next, "stuck after " + i);
    finish(account, next.id);
  }
  assert.equal(finished(account).length, 6);
  const xp = story.reduce((sum, m) => sum + m.xp, 0);
  assert.equal(account.xp, xp);
  assert.ok(xp / story.length > 550 && xp / story.length < 650);
});

test("Items are handed in from the stash a few at a time", () => {
  const account = starter();
  account.missions.done.push("radioCheck", "clearSignal", "wayOut");
  account.missions.taken = ["openingOffer"];
  account.stash.push("coin", "coin", "gear");
  const key = "story:openingOffer";
  assert.deepEqual(offerOf(account, missionAt(account, key)), [2]);
  assert.equal(handIn(account, key), 2);
  assert.ok(!account.stash.includes("coin"));
  assert.ok(account.stash.includes("gear"));
  assert.equal(handIn(account, key), 0);
  assert.equal(collect(account, key), null);
  account.stash.push("coin", "coin");
  assert.equal(handIn(account, key), 1);
  assert.equal(account.stash.filter((id) => id === "coin").length, 1);
  const { credits } = account;
  const paid = collect(account, key);
  assert.equal(account.credits, credits + paid.credits);
  assert.equal(collect(account, key), null);
});

test("Only matching events count and a bulk sale keeps needed items", () => {
  const account = starter();
  account.missions.done.push("radioCheck");
  account.missions.taken = ["clearSignal"];
  assert.ok(record(account, kill).some((m) => m.key === "story:clearSignal"));
  assert.ok(!record(account, { on: "heal" }).some((m) => m.key === "story:clearSignal"));
  account.missions.done.push("clearSignal", "wayOut", "firstAid", "cleanSupplies");
  account.missions.daily = account.missions.weekly = null;
  const asked = needs(account, true);
  // Nobody took the mission yet, so raids do not mark its items.
  assert.equal(needs(account).antibiotics, undefined);
  assert.ok(asked.antibiotics > 0);
  for (let i = 0; i <= asked.antibiotics; i++) account.stash.push("antibiotics");
  account.stash.push("documents");
  assert.deepEqual(
    spares(account).map(({ id }) => id).sort(),
    ["antibiotics", "documents"],
  );
});

test("Daily missions change at midnight and pay what was finished", () => {
  const account = starter();
  renew(account, noon);
  assert.equal(tasksOf(account, "daily").length, 3);
  assert.equal(tasksOf(account, "weekly").length, 3);
  assert.equal(turnEnds("daily", noon), 12 * 3600 * 1000);
  const before = JSON.stringify(account.missions);
  assert.deepEqual(renew(account, noon + 3600 * 1000), { xp: 0, credits: 0 });
  assert.equal(JSON.stringify(account.missions), before);
  const m = tasksOf(account, "daily").find((x) => x.goals[0].on !== "hand");
  for (let i = 0; i < 100; i++)
    record(account, {
      on: m.goals[0].on === "haul" ? "extract" : m.goals[0].on,
      raider: true,
      head: true,
      box: m.goals[0].box ?? "field",
      value: 1e6,
    });
  assert.equal(missionAt(account, m.key).state, "ready");
  const { credits } = account;
  const paid = renew(account, noon + day);
  assert.ok(paid.xp >= 250 && paid.credits >= 10000);
  assert.equal(account.credits, credits + paid.credits);
  assert.ok(tasksOf(account, "daily").every((x) => x.state === "open"));
});

test("The golden operator raises the credits of daily and weekly missions only", () => {
  const account = starter();
  renew(account, noon);
  const pay = () => [...tasksOf(account, "daily"), ...tasksOf(account, "weekly")].map((m) => [m.xp, m.credits]);
  const told = () => story.map(({ id }) => missionAt(account, "story:" + id)).map((m) => [m.xp, m.credits]);
  const tale = told();
  assert.deepEqual(pay(), [...Array(3).fill([250, 10000]), ...Array(3).fill([1000, 50000])]);
  account.base.decor = ["statue"];
  assert.deepEqual(pay(), [...Array(3).fill([250, 11000]), ...Array(3).fill([1000, 55000])]);
  assert.deepEqual(told(), tale);
  const complete = (key) => {
    const [kind, i] = key.split(":");
    account.missions[kind].n[i] = missionAt(account, key).goals.map((goal) => goal.n);
  };
  const before = account.credits;
  complete("daily:0");
  assert.equal(collect(account, "daily:0").credits, 11000);
  assert.equal(account.credits, before + 11000);
  // What nobody collected pays the same when the week changes.
  complete("daily:1");
  complete("weekly:2");
  assert.deepEqual(renew(account, noon + 7 * day), { xp: 1250, credits: 66000 });
  assert.equal(account.credits, before + 77000);
});

test("Progress survives saving, damaged saves and older profiles", () => {
  const account = starter();
  renew(account);
  record(account, { on: "search", box: "field" });
  account.missions.done.push("radioCheck");
  account.missions.taken = ["clearSignal"];
  const load = (value) =>
    readProfile({ getItem: (k) => (k === profileKey ? JSON.stringify(value) : null) });
  const loaded = load(account);
  assert.deepEqual(
    allMissions(loaded).map((m) => [m.key, m.state, m.n]),
    allMissions(account).map((m) => [m.key, m.state, m.n]),
  );
  const old = starter(500);
  delete old.missions;
  delete old.skills;
  const read = load(old);
  assert.deepEqual(open(read), ["radioCheck"]);
  assert.deepEqual(read.skills, []);
  assert.equal(operator(read).hp, 100);
  for (const bad of [null, 5, "x", { done: 4, n: [], daily: {} }, { done: ["nope"], n: { nope: [1] } }]) {
    const missions = readMissions(bad);
    assert.deepEqual(missions.done, []);
    assert.ok(allMissions({ ...starter(), missions }).length >= 30);
  }
});

test("Missions of a location count only what happens there", () => {
  const account = starter(),
    key = "story:stocktaking";
  account.missions.done.push("radioCheck", "clearSignal", "wayOut", "openingOffer", "goodHaul");
  account.missions.taken = ["stocktaking"];
  record(account, { on: "search", box: "tools", at: "works" });
  record(account, { ...kill, at: undefined });
  assert.deepEqual(missionAt(account, key).n, [0, 0]);
  for (let i = 0; i < 8; i++) record(account, { on: "search", box: "tools", at: "depot" });
  for (let i = 0; i < 6; i++) record(account, { ...kill, at: "depot" });
  assert.equal(missionAt(account, key).state, "ready");
  // The card arrives even when the stash is full.
  while (addStack(account.stash, "coin"));
  collect(account, key);
  assert.equal(account.stash.filter((id) => id === "keycard").length, 1);
  assert.equal(story.filter((m) => m.gives?.some((id) => id.endsWith("Crate"))).length, 6);
  for (const id of [...story.flatMap((m) => m.gives ?? []), ...Object.values(weeklyCrates)]) assert.ok(items[id], id);
  for (const goal of [...story.flatMap((m) => m.goals), ...pools.daily.flat().flatMap((m) => m.goals)])
    if (goal.at) assert.match(goalText(goal), / in the (Hospital|Works|Depot|Barracks|Bunker)$/);
});

test("At most two story missions are in progress and only they move on", () => {
  const account = starter();
  assert.deepEqual(takenNow(account), ["radioCheck"]);
  for (const id of ["radioCheck", "clearSignal", "wayOut", "firstAid", "openingOffer"]) finish(account, id);
  assert.deepEqual(open(account), ["cleanSupplies", "goodHaul"]);
  account.missions.done.push("goodHaul");
  assert.equal(freePlaces(account), 2);
  assert.ok(takeMission(account, "bulkOrder"));
  assert.ok(takeMission(account, "stocktaking"));
  assert.equal(takeMission(account, "cleanSupplies"), false);
  assert.equal(takeMission(account, "signal"), false);
  record(account, { ...kill, at: "depot" });
  assert.deepEqual(missionAt(account, "story:stocktaking").n, [0, 1]);
  // Putting a mission aside keeps its progress and stops it.
  assert.ok(leaveMission(account, "stocktaking"));
  record(account, { ...kill, at: "depot" });
  assert.deepEqual(missionAt(account, "story:stocktaking").n, [0, 1]);
  account.stash.push("bandage", "med");
  assert.equal(handIn(account, "story:cleanSupplies"), 0);
  assert.ok(takeMission(account, "cleanSupplies"));
  assert.deepEqual(callsOf(account).map((m) => m.key), ["story:cleanSupplies"]);
  // A finished mission frees its place before anybody collects the reward.
  record(account, { on: "extract", value: 200000 });
  assert.equal(missionAt(account, "story:bulkOrder").state, "ready");
  assert.deepEqual(takenNow(account), ["cleanSupplies"]);
  assert.equal(freePlaces(account), 1);
});

test("Saves from before the limit keep the two missions that are the furthest", () => {
  const done = ["radioCheck", "clearSignal", "wayOut"].concat(["firstAid", "cleanSupplies", "openingOffer", "goodHaul"]);
  const n = { bulkOrder: [150000], stocktaking: [4, 0], noManDown: [1], collection: [2, 1] };
  const missions = readMissions({ done, n });
  assert.deepEqual([...missions.taken].sort(), ["bulkOrder", "noManDown"].sort());
  const account = { ...starter(), missions };
  assert.equal(missionAt(account, "story:collection").state, "ready");
  assert.deepEqual(missionAt(account, "story:stocktaking").n, [4, 0]);
  assert.deepEqual(readMissions(JSON.parse(JSON.stringify(missions))), missions);
  // An empty choice stays empty, and locked or unknown names go.
  assert.deepEqual(readMissions({ done, n, taken: [] }).taken, []);
  assert.deepEqual(readMissions({ done, n, taken: ["theHunt", "nope", "stocktaking"] }).taken, ["stocktaking"]);
});

test("Weekly missions pay with a crate of their contact", () => {
  const account = starter();
  renew(account, noon);
  const m = tasksOf(account, "weekly")[0];
  account.missions.weekly.n[0] = m.goals.map((goal) => goal.n);
  collect(account, m.key);
  assert.equal(account.stash.filter((id) => id === weeklyCrates[m.contact]).length, 1);
});

test("Later missions need a harder raid, and the first ones do not", () => {
  const easy = story.filter((m) => m.goals.every((goal) => !goalTier(m, goal)));
  for (const id of ["radioCheck", "clearSignal", "wayOut", "firstAid", "cleanSupplies", "openingOffer", "goodHaul"])
    assert.ok(easy.some((m) => m.id === id), id);
  // Every raid goal of the later acts names its difficulty.
  for (const m of story)
    if (["volt", "barrel", "hound"].includes(m.contact) && m.goals.some((goal) => goal.on !== "hand"))
      assert.equal(m.tier, m.contact === "hound" ? "hard" : "normal", m.id);
  for (const m of story) if (m.tier) assert.ok(m.goals.some((goal) => goal.on !== "hand"), m.id);
  assert.equal(storyById.get("lastBroadcast").tier, "hard");
});
test("Raids below the difficulty of a mission do not move it", () => {
  const account = starter(1000);
  renew(account, noon);
  account.missions.done = ["radioCheck", "clearSignal", "wayOut", "firstAid", "cleanSupplies"];
  account.missions.taken = [];
  assert.ok(takeMission(account, "noManDown") && takeMission(account, "fieldHospital"));
  const out = (tier) => record(account, { on: "extract", value: 0, tier }).map((m) => m.key),
    at = (key) => missionAt(account, "story:" + key);
  assert.ok(!out("easy").some((key) => key.startsWith("story") || key.startsWith("weekly")));
  assert.deepEqual(at("noManDown").n, [0]);
  assert.equal(blockedGoals(at("noManDown"), "easy").length, 1);
  assert.ok(out("normal").includes("story:noManDown"));
  assert.ok(out("hard").includes("story:noManDown"));
  assert.deepEqual(at("noManDown").n, [2]);
  assert.equal(blockedGoals(at("noManDown"), "normal").length, 0);
  // Antibiotics lie in every raid, a surgical kit does not.
  assert.deepEqual(blockedGoals(at("fieldHospital"), "easy").map(({ id }) => id), ["surgicalKit"]);
  // Items count wherever they come from.
  account.stash.push("surgicalKit");
  assert.equal(handIn(account, "story:fieldHospital"), 1);
  assert.equal(blockedGoals(at("fieldHospital"), "easy").length, 0);
});
test("Daily missions fit every difficulty", () => {
  const account = starter(1000);
  for (let i = 0; i < 40; i++) {
    renew(account, noon + i * day);
    for (const m of tasksOf(account, "daily")) assert.deepEqual(blockedGoals(m, "easy"), [], m.title);
    for (const m of tasksOf(account, "weekly")) assert.equal(m.tier, "normal");
  }
});
test("Nobody waits for the level that opens the difficulty of a story mission", () => {
  // The least experience at which a mission can open, from missions alone.
  const need = (id) => {
    const m = storyById.get(id);
    if (m.contacts) {
      const ends = story.filter((x) => x.finale && (id === "signal" ? ["stitch", "broker"] : ["stitch", "broker", "volt", "barrel"]).includes(x.contact)).map((x) => x.id);
      const paths = ends.map((x) => through(x)).sort((a, b) => size(a) - size(b));
      const before = { blackBox: ["signal"], lastBroadcast: ["blackBox"] }[id] ?? [];
      return new Set([...paths.slice(0, m.contacts), ...before.map(through)].flatMap((x) => [...x]));
    }
    return m.after.map(through).sort((a, b) => size(a) - size(b))[0] ?? new Set();
  };
  const memo = new Map();
  const through = (id) => {
    if (!memo.has(id)) memo.set(id, new Set([...need(id), id]));
    return memo.get(id);
  };
  const size = (set) => [...set].reduce((sum, id) => sum + storyById.get(id).xp, 0);
  for (const m of story) {
    const asked = difficulties.find(({ id }) => id === m.tier);
    if (asked) assert.ok(size(need(m.id)) >= levelStart(asked.level), m.id + " " + size(need(m.id)));
  }
});
