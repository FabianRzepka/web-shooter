// Story, daily and weekly missions: what they ask for, how raids move them on
// and what they pay. No DOM here, and callers pass the time, so tests set the
// clock. The perks of finished contacts live in skills.js.
import { items } from "./rules.js";
import { held, listsOf, store, takeUnit } from "./cases.js";
import { locations } from "./locations.js";
import { decorBonus } from "./decor.js";
import { earnCard } from "./issue.js";
import { isRare, reaches } from "./difficulty.js";

export const contacts = {
  relay: { name: "Relay", job: "Radio operator", color: "#7fe3cf" },
  stitch: { name: "Stitch", job: "Medic", color: "#ff7a66" },
  broker: { name: "Broker", job: "Trader", color: "#ffcb32" },
  volt: { name: "Volt", job: "Electronics", color: "#6fb8ff" },
  barrel: { name: "Barrel", job: "Gunsmith", color: "#ff9d4d" },
  hound: { name: "Hound", job: "Hunter", color: "#b99aff" },
};

// Goals. `hand` takes items from the stash, the others count events of a raid.
const hand = (id, n) => ({ on: "hand", id, n });
// `at` ties a kill or a search to one location of the map.
const kill = (n, filter = {}) => ({ on: "kill", n, ...filter });
const search = (n, box, at) => ({ on: "search", n, box, at });
const extract = (n, value = 0, id) => ({ on: "extract", n, value, id });
const haul = (n) => ({ on: "haul", n });
const heal = (n) => ({ on: "heal", n });

const boxes = {
  medical: "medical crate",
  tools: "maintenance crate",
  arms: "armory crate",
  locker: "locker",
};
const cr = (n) => n.toLocaleString("en-US") + " cr";
const siteName = (id) => {
  const { name } = locations.find((l) => l.id === id);
  return "the " + name[0] + name.slice(1).toLowerCase();
};
const many = (n, word) => n + " " + word + (n === 1 ? "" : "s");
export function goalText(goal) {
  const { on, n } = goal;
  if (goal.at) return goalText({ ...goal, at: null }) + " in " + siteName(goal.at);
  if (on === "hand") return items[goal.id].name;
  if (on === "search")
    return "Search " + many(n, boxes[goal.box] ?? "container");
  if (on === "extract")
    return (
      (n === 1 ? "Extract once" : "Extract " + n + " times") +
      (goal.value ? " with loot worth " + cr(goal.value) : "") +
      (goal.id ? " with a " + items[goal.id].name.toLowerCase() + " found in that raid" : "")
    );
  if (on === "haul") return "Extract loot worth " + cr(n) + " in total";
  if (on === "heal") return "Use " + many(n, "bandage") + " or medkits";
  if (goal.head) return "Get " + many(n, goal.raider ? "raider headshot kill" : "headshot kill");
  return "Get " + many(n, goal.raider ? "raider kill" : "kill");
}

// `after` lists the missions that open this one: any of them is enough.
// `contacts` is the number of contacts whose missions have to be finished.
// `path` marks the two sides of a fork, `side` a mission that opens nothing,
// `gives` items on top of the credits. `tier` is the lowest difficulty whose
// raids move the mission on. The first missions have none and fit an easy raid.
const mission = (id, contact, title, quote, after, goals, xp, credits, more) => ({
  id,
  contact,
  title,
  quote,
  after,
  goals,
  xp,
  credits,
  ...more,
});
export const story = [
  mission("radioCheck", "relay", "Radio check", "Is anyone out there? Look around the outpost and tell me what is left.", [], [search(5)], 200, 10000),
  mission("clearSignal", "relay", "Clear signal", "Patrols keep walking past my antennas. Thin them out.", ["radioCheck"], [kill(5)], 300, 15000),
  mission("wayOut", "relay", "Way out", "I found a gap in their radio traffic. Use it and come back alive.", ["clearSignal"], [extract(1)], 400, 20000),
  mission("signal", "relay", "Signal", "There is a second network under ours. I need parts to listen in, and some peace.", [], [hand("wire", 2), kill(3, { raider: true })], 700, 40000, { contacts: 1, hub: "Finish 1 contact", tier: "normal" }),
  mission("blackBox", "relay", "Black box", "Someone recorded everything that happened here. Find me those records.", [], [hand("drive", 2), hand("documents", 1)], 1000, 80000, { contacts: 2, hub: "Finish 2 contacts" }),
  mission("lastBroadcast", "relay", "Last broadcast", "One more night and everybody will hear us. Keep them away from the mast.", [], [kill(20), extract(3)], 1800, 200000, { contacts: 4, hub: "Finish 4 contacts", gives: ["rareCrate", "techCrate"], tier: "hard" }),

  mission("firstAid", "stitch", "First aid", "Show me that you can take care of yourself before I trust you with others.", ["wayOut"], [heal(3)], 300, 10000),
  mission("cleanSupplies", "stitch", "Clean supplies", "My shelves are empty. Anything sealed will do.", ["firstAid"], [hand("bandage", 3), hand("med", 2)], 400, 20000),
  mission("fieldHospital", "stitch", "Field hospital", "The wounded keep coming. Bring me what you can carry.", ["cleanSupplies"], [hand("antibiotics", 3), hand("surgicalKit", 1)], 600, 40000, { path: "A" }),
  mission("noManDown", "stitch", "No man down", "The best patient is the one I never meet. Come back in one piece.", ["cleanSupplies"], [extract(3)], 600, 30000, { path: "B", tier: "normal" }),
  mission("longNight", "stitch", "The long night", "Something is spreading in the sector. I need samples and every crate you can open.", ["fieldHospital", "noManDown"], [hand("blood", 3), search(6, "medical")], 800, 60000, { finale: true, gives: ["militaryCrate"], tier: "normal" }),

  mission("wardRound", "stitch", "Ward round", "The hospital still has patients, just not mine. Check every room.", ["cleanSupplies"], [search(6, null, "hospital"), kill(5, { at: "hospital" })], 500, 30000, { side: true, tier: "normal" }),

  mission("openingOffer", "broker", "Opening offer", "Gold first. Then we talk.", ["wayOut"], [hand("coin", 3)], 300, 20000),
  mission("goodHaul", "broker", "Good haul", "Show me that you know what is worth carrying.", ["openingOffer"], [extract(1, 30000)], 400, 20000),
  mission("collection", "broker", "Private collection", "I have a buyer who likes old things. No questions, please.", ["goodHaul"], [hand("watch", 2), hand("silverCase", 1)], 600, 60000, { path: "A" }),
  mission("bulkOrder", "broker", "Bulk order", "I pay for volume. Fill the warehouse.", ["goodHaul"], [haul(200000)], 600, 40000, { path: "B", tier: "normal" }),
  mission("exclusiveDeal", "broker", "Exclusive deal", "One big run, and you become a partner.", ["collection", "bulkOrder"], [hand("silverCase", 1), extract(1, 80000)], 800, 90000, { finale: true, gives: ["rareCrate"], tier: "normal" }),
  mission("stocktaking", "broker", "Stocktaking", "The depot owes me. Count what is left there, and I will give you the card I got from its last manager.", ["goodHaul"], [search(8, null, "depot"), kill(6, { at: "depot" })], 500, 20000, { side: true, gives: ["keycard"], tier: "normal" }),

  mission("deadCircuits", "volt", "Dead circuits", "Half of this bunker has no power. Bring me copper.", ["signal"], [hand("wire", 4)], 400, 20000),
  mission("spareParts", "volt", "Spare parts", "They keep tools in the maintenance crates. Open them for me.", ["deadCircuits"], [search(8, "tools")], 500, 25000, { tier: "normal" }),
  mission("powerGrid", "volt", "Power grid", "Cells and processors. With those I can run the whole floor.", ["spareParts"], [hand("powerCell", 2), hand("cpu", 3)], 600, 60000, { path: "A" }),
  mission("lightsOut", "volt", "Lights out", "Raiders cut my cables. Return the favour.", ["spareParts"], [kill(8, { raider: true })], 600, 40000, { path: "B", tier: "normal" }),
  mission("fullPower", "volt", "Full power", "Last pieces. Then we switch it on together.", ["powerGrid", "lightsOut"], [hand("drive", 2), hand("gear", 4)], 900, 90000, { finale: true, gives: ["techCrate"] }),
  mission("hashPower", "volt", "Hash power", "Somebody left good graphics cards in the maintenance crates. Carry one out. It is yours to keep.", ["spareParts"], [extract(1, 0, "gpu")], 600, 40000, { side: true, tier: "normal" }),
  mission("nightShift", "volt", "Night shift", "The works run on my old generators. Look into their maintenance crates.", ["spareParts"], [search(5, "tools", "works"), kill(5, { at: "works" })], 600, 40000, { side: true, tier: "normal" }),

  mission("cleanWork", "barrel", "Clean work", "A dry gun is a dead gun. Bring me oil.", ["signal"], [hand("oil", 3)], 400, 20000),
  mission("testFire", "barrel", "Test fire", "Shoot something other than a cardboard target.", ["cleanWork"], [kill(12)], 500, 25000, { tier: "normal" }),
  mission("workshop", "barrel", "Workshop", "I can build almost anything if I have the parts.", ["testFire"], [hand("weaponParts", 4), hand("lens", 1)], 600, 50000, { path: "A" }),
  mission("proofMark", "barrel", "Proof mark", "A good barrel shows itself in one place. Aim for the head.", ["testFire"], [kill(10, { head: true })], 600, 40000, { path: "B", tier: "normal" }),
  mission("masterpiece", "barrel", "Masterpiece", "My best work needs a long test. Fifty should do.", ["workshop", "proofMark"], [kill(50)], 900, 90000, { finale: true, gives: ["gunCrate"], tier: "normal" }),
  mission("inspection", "barrel", "Inspection", "I built half of the guns in those barracks. See what they did to them.", ["testFire"], [search(4, "arms", "barracks"), kill(8, { at: "barracks" })], 600, 40000, { side: true, tier: "normal" }),

  mission("freshTracks", "hound", "Fresh tracks", "They think they hunt us. Teach them the difference.", ["blackBox"], [kill(6, { raider: true })], 600, 40000, { tier: "hard" }),
  mission("nameTags", "hound", "Name tags", "Every raider carries a tag. I keep a list.", ["freshTracks"], [hand("tag", 3)], 700, 60000, { path: "A" }),
  mission("oneShot", "hound", "One shot", "Clean and quick. Give them no time to call for help.", ["freshTracks"], [kill(5, { raider: true, head: true })], 700, 50000, { path: "B", tier: "hard" }),
  mission("theHunt", "hound", "The hunt", "Tonight we finish the list.", ["nameTags", "oneShot"], [kill(12, { raider: true }), extract(2)], 1000, 120000, { finale: true, gives: ["militaryCrate"], tier: "hard" }),
  mission("goingUnder", "hound", "Going under", "The rest of them sleep in the bunker. Wake them up.", ["freshTracks"], [kill(10, { at: "bunker" })], 700, 60000, { side: true, tier: "hard" }),
];
export const storyById = new Map(story.map((m) => [m.id, m]));

// The difficulty that a goal needs, or null. Rare items never lie in an easy raid.
export const goalTier = (m, goal) =>
  goal.on === "hand" ? (isRare(goal.id) ? "normal" : null) : (m.tier ?? null);
// The highest one of a whole mission.
export const askedBy = (m) =>
  m.goals.map((goal) => goalTier(m, goal)).reduce((a, b) => (b && (!a || reaches(b, a)) ? b : a), null);
// The unfinished goals of a mission that a raid on `difficulty` cannot help.
export const blockedGoals = (m, difficulty) =>
  m.goals.filter((goal, i) => m.n[i] < goal.n && !reaches(difficulty, goalTier(m, goal)));

// One hand-in, one combat and one simple mission at a time. Every pool turns by
// one place a day or week, so nothing repeats before the whole pool was used.
const task = (contact, ...goals) => ({ contact, goals });
export const pools = {
  daily: [
    [
      task("broker", hand("coin", 2)),
      task("volt", hand("cpu", 2)),
      task("stitch", hand("antibiotics", 2)),
      task("barrel", hand("oil", 2)),
      task("volt", hand("wire", 3)),
      task("stitch", hand("blood", 2)),
      task("barrel", hand("weaponParts", 2)),
      task("hound", hand("tag", 1)),
    ],
    [
      task("relay", kill(3, { head: true })),
      task("hound", kill(2, { raider: true })),
      task("barrel", kill(8)),
      task("hound", kill(1, { raider: true, head: true })),
      task("relay", kill(6)),
    ],
    [
      task("stitch", search(15)),
      task("relay", extract(1)),
      task("stitch", heal(3)),
      task("broker", haul(40000)),
      task("volt", search(3, "tools")),
      task("barrel", search(4, "arms")),
      task("stitch", search(5, null, "hospital")),
      task("broker", search(5, null, "depot")),
      task("volt", search(5, null, "works")),
      task("barrel", kill(4, { at: "barracks" })),
    ],
  ],
  weekly: [
    [
      task("volt", hand("cpu", 4), hand("drive", 1)),
      task("stitch", hand("surgicalKit", 1), hand("antibiotics", 3)),
      task("broker", hand("watch", 1), hand("gear", 4)),
      task("barrel", hand("weaponParts", 4), hand("oil", 4)),
      task("hound", hand("tag", 3)),
    ],
    [
      task("hound", kill(10, { raider: true })),
      task("barrel", kill(40)),
      task("relay", kill(15, { head: true })),
    ],
    [
      task("relay", extract(5)),
      task("broker", haul(250000)),
      task("stitch", search(60)),
    ],
  ],
};
// A weekly mission also pays with a crate of its contact.
export const weeklyCrates = {
  relay: "techCrate",
  volt: "techCrate",
  barrel: "gunCrate",
  broker: "rareCrate",
  stitch: "militaryCrate",
  hound: "militaryCrate",
};
export const taskPay = {
  daily: { xp: 250, credits: 10000 },
  weekly: { xp: 1000, credits: 50000 },
};
export const taskTitle = ({ goals }) =>
  goals
    .map((goal) =>
      goal.on === "hand"
        ? goal.n + " × " + items[goal.id].name
        : goalText(goal),
    )
    .join(", ")
    .replace(/^(?=\d)/, "Hand in ");

// Days and weeks change at local midnight, weeks on Monday.
const dayOf = (now) => {
  const d = new Date(now);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
};
export const turnOf = (kind, now) =>
  kind === "daily" ? dayOf(now) : Math.floor((dayOf(now) + 3) / 7);
export function turnEnds(kind, now) {
  const d = new Date(now),
    days = kind === "daily" ? 1 : 7 - ((d.getDay() + 6) % 7);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days) - now;
}
const newTasks = (turn) => ({ turn, n: pools.daily.map(() => []), done: [] });
// `taken` lists the story missions in progress. The first one needs no choice.
export const takenLimit = 2;
export const newMissions = () => ({ n: {}, done: [], taken: [story[0].id], daily: null, weekly: null });

const whole = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
const counters = (saved, goals) =>
  goals.map(({ n }, i) => Math.min(n, whole(saved?.[i])));
const goalsOf = (kind, turn, i) => {
  const pool = pools[kind][i];
  return pool[turn % pool.length];
};
// Keep only what the current table knows, so numbers can change later.
export function readMissions(saved) {
  const result = newMissions();
  if (!saved || typeof saved !== "object") return result;
  if (Array.isArray(saved.done))
    result.done = [...new Set(saved.done)].filter((id) => storyById.has(id));
  for (const { id, goals } of story)
    if (Array.isArray(saved.n?.[id])) result.n[id] = counters(saved.n[id], goals);
  // Before the limit every open mission moved on. The two that are the furthest
  // stay in progress, and the others keep what they have.
  const account = { missions: result },
    free = () => story.filter(({ id }) => missionAt(account, "story:" + id).state === "free").map(({ id }) => id),
    part = (id) => {
      const m = missionAt(account, "story:" + id);
      return m.goals.reduce((sum, goal, i) => sum + m.n[i] / goal.n, 0) / m.goals.length;
    };
  result.taken = [];
  const open = free();
  result.taken = (Array.isArray(saved.taken) ? [...new Set(saved.taken)] : open.sort((a, b) => part(b) - part(a)))
    .filter((id) => open.includes(id))
    .slice(0, takenLimit);
  takeOnly(account);
  for (const kind of ["daily", "weekly"]) {
    const tasks = saved[kind];
    if (!Number.isInteger(tasks?.turn) || tasks.turn < 0) continue;
    result[kind] = {
      turn: tasks.turn,
      n: pools[kind].map((_, i) =>
        counters(tasks.n?.[i], goalsOf(kind, tasks.turn, i).goals),
      ),
      done: [0, 1, 2].filter((i) => tasks.done?.includes?.(i)),
    };
  }
  return result;
}

export const finished = (account) =>
  Object.keys(contacts).filter((id) =>
    id === "relay"
      ? account.missions.done.includes("lastBroadcast")
      : story.some(
          (m) =>
            m.contact === id && m.finale && account.missions.done.includes(m.id),
        ),
  );
function unlocked(account, { after, contacts: need = 0, id }) {
  const { done } = account.missions;
  if (need)
    return (
      done.includes("wayOut") &&
      finished(account).filter((x) => x !== "relay").length >= need &&
      // The three big missions of Relay come one after another.
      (id !== "blackBox" || done.includes("signal")) &&
      (id !== "lastBroadcast" || done.includes("blackBox"))
    );
  return !after.length || after.some((x) => done.includes(x));
}

// Everything a screen or a raid needs to know about one mission. Keys are
// "story:id", "daily:0" and "weekly:2". States are "locked", "free" (waits to be
// taken), "open" (in progress), "ready" and "done".
export function missionAt(account, key) {
  const [kind, id] = key.split(":");
  const { missions } = account;
  if (kind === "story") {
    const m = storyById.get(id);
    const n = counters(missions.n[id], m.goals);
    return {
      ...m,
      key,
      kind,
      n,
      state: missions.done.includes(id)
        ? "done"
        : !unlocked(account, m)
          ? "locked"
          : m.goals.every((goal, i) => n[i] >= goal.n)
            ? "ready"
            : missions.taken.includes(id)
              ? "open"
              : "free",
    };
  }
  const tasks = missions[kind],
    m = goalsOf(kind, tasks.turn, +id),
    n = counters(tasks.n[id], m.goals);
  return {
    ...m,
    xp: taskPay[kind].xp,
    // The golden operator in the base raises the credits.
    credits: Math.round(taskPay[kind].credits * (1 + decorBonus(account, "taskPay"))),
    title: taskTitle(m),
    ...(kind === "weekly" && { gives: [weeklyCrates[m.contact]], tier: "normal" }),
    key,
    kind,
    n,
    state: tasks.done.includes(+id)
      ? "done"
      : m.goals.every((goal, i) => n[i] >= goal.n)
        ? "ready"
        : "open",
  };
}
export const tasksOf = (account, kind) =>
  account.missions[kind]
    ? pools[kind].map((_, i) => missionAt(account, kind + ":" + i))
    : [];
export const allMissions = (account) => [
  ...story.map(({ id }) => missionAt(account, "story:" + id)),
  ...tasksOf(account, "daily"),
  ...tasksOf(account, "weekly"),
];
// Story missions in progress. A finished one no longer takes a place.
export const takenNow = (account) =>
  account.missions.taken.filter((id) => missionAt(account, "story:" + id).state === "open");
export function takeMission(account, id) {
  if (
    account.inRaid ||
    !storyById.has(id) ||
    missionAt(account, "story:" + id).state !== "free" ||
    takenNow(account).length >= takenLimit
  )
    return false;
  account.missions.taken = [...takenNow(account), id];
  return true;
}
// Put a mission aside. What was done and handed in stays.
export function leaveMission(account, id) {
  if (account.inRaid || !takenNow(account).includes(id)) return false;
  account.missions.taken = takenNow(account).filter((x) => x !== id);
  return true;
}
// Without a choice there is nothing to ask the player about.
function takeOnly(account) {
  const free = story.filter(({ id }) => missionAt(account, "story:" + id).state === "free");
  if (free.length === 1 && !takenNow(account).length) takeMission(account, free[0].id);
}
const keep = (account, { key, kind, id }, n) => {
  if (kind === "story") account.missions.n[id] = n;
  else account.missions[kind].n[+key.split(":")[1]] = n;
};

// New daily and weekly missions. A finished one that nobody collected still
// pays, so the change of the day never takes a reward away. Returns the pay.
export function renew(account, now = Date.now()) {
  const paid = { xp: 0, credits: 0 };
  for (const kind of ["daily", "weekly"]) {
    const turn = turnOf(kind, now),
      old = account.missions[kind];
    // A clock moved back a little does not hand out the same missions again.
    if (old && turn <= old.turn && old.turn - turn < 2) continue;
    for (const m of tasksOf(account, kind))
      if (m.state === "ready") {
        const pay = collect(account, m.key);
        paid.xp += pay.xp;
        paid.credits += pay.credits;
      }
    account.missions[kind] = newTasks(turn);
  }
  return paid;
}

function gain(goal, event) {
  if (goal.on === "hand") return 0;
  if (goal.on === "haul") return event.on === "extract" ? event.value : 0;
  if (goal.on !== event.on || (goal.at && goal.at !== event.at)) return 0;
  if (goal.on === "kill")
    return Number((!goal.raider || event.raider) && (!goal.head || event.head));
  if (goal.on === "search")
    return Number(goal.box ? goal.box === event.box : !!event.box);
  if (goal.on === "extract")
    return Number(
      event.value >= goal.value && (!goal.id || !!event.found?.includes(goal.id)),
    );
  return 1;
}
// Move every open mission on. Returns the ones that changed. `event.tier` is the
// difficulty of the raid.
export function record(account, event) {
  const changed = [];
  for (const m of allMissions(account)) {
    if (m.state !== "open" || !reaches(event.tier ?? "hard", m.tier)) continue;
    const n = m.goals.map((goal, i) =>
      Math.min(goal.n, m.n[i] + gain(goal, event)),
    );
    if (n.every((x, i) => x === m.n[i])) continue;
    keep(account, m, n);
    changed.push(missionAt(account, m.key));
  }
  return changed;
}

// What of a mission the stash could hand over now, per goal.
export const offerOf = (account, m) =>
  m.goals.map((goal, i) =>
    goal.on === "hand" && m.state === "open"
      ? Math.min(goal.n - m.n[i], held(account, goal.id))
      : 0,
  );
// Give away everything that fits. Returns the number of items.
export function handIn(account, key) {
  const m = missionAt(account, key),
    offer = offerOf(account, m);
  offer.forEach((n, i) => {
    for (let left = n; left > 0; left--) takeUnit(account, m.goals[i].id);
  });
  const total = offer.reduce((a, b) => a + b, 0);
  if (total) keep(account, m, m.n.map((n, i) => n + offer[i]));
  return total;
}
// Take the reward of a finished mission.
export function collect(account, key) {
  const m = missionAt(account, key);
  if (m.state !== "ready") return null;
  const before = finished(account);
  if (m.kind === "story") {
    account.missions.done.push(m.id);
    account.missions.taken = takenNow(account);
    takeOnly(account);
  }
  else account.missions[m.kind].done.push(+key.split(":")[1]);
  const all = m.kind !== "story" && account.missions[m.kind].done.length === pools[m.kind].length;
  account.xp = (account.xp ?? 0) + m.xp;
  account.credits += m.credits;
  // A full stash never costs a reward.
  for (const id of m.gives ?? []) if (!store(account, id)) account.stash.push(id);
  return {
    mission: m,
    xp: m.xp,
    credits: m.credits,
    // The kit card for all missions of the day or the week.
    card: all ? earnCard(account, m.kind) : null,
    contact: finished(account).find((id) => !before.includes(id)) ?? null,
  };
}

// Items that missions in progress still ask for: { id: missing amount }. With
// `later` also those that wait to be taken.
export function needs(account, later = false) {
  const list = {};
  for (const m of allMissions(account))
    if (m.state === "open" || (later && m.state === "free"))
      m.goals.forEach((goal, i) => {
        if (goal.on === "hand" && goal.n > m.n[i])
          list[goal.id] = (list[goal.id] ?? 0) + goal.n - m.n[i];
      });
  return list;
}
// Valuables the bulk sale may take. It leaves what missions still ask for and
// what the base or a locked door can use. Callers pass the needs of the base as
// `base` (see baseNeeds).
export function spares(account, base = {}) {
  const keep = needs(account, true);
  for (const [id, n] of Object.entries(base)) keep[id] = Math.max(keep[id] ?? 0, n);
  return listsOf(account)
    .flatMap((list) => list.map((id, i) => ({ id, i, list })))
    .filter(({ id }) => {
      if (!items[id].value || items[id].forBase || items[id].kept) return false;
      if (!(keep[id] > 0)) return true;
      keep[id]--;
      return false;
    });
}
// Missions a player can act on in the menu: a reward or something to hand in.
export const callsOf = (account) =>
  allMissions(account).filter(
    (m) =>
      m.state === "ready" ||
      (m.state === "open" && offerOf(account, m).some((n) => n > 0)),
  );
// The same as a number, with the places for story missions nobody has taken yet.
export const waiting = (account) =>
  callsOf(account).length + freePlaces(account);
export const freePlaces = (account) =>
  Math.min(
    takenLimit - takenNow(account).length,
    allMissions(account).filter((m) => m.state === "free").length,
  );
