// What the modules of the base do: queues that run in real time, also while
// the game is closed, crates, repairs and module levels. No DOM here, and
// callers pass the time, so tests set the clock. Rooms live in base.js.
import { cashRig, startBuilding, moduleLevel, moduleLimit, modules, stashFits, storeAll } from "./base.js";
import { baseId, count, itemInfo, items, perk, removeUnit } from "./rules.js";
import { perksOf } from "./skills.js";
import { nextVault } from "./vault.js";
import { droneState, hasDrone } from "./drone.js";
import { decor, decorState } from "./decor.js";

const minute = 60000;
const times = (n, id) => Array(n).fill(id);
const recipe = (id, n, from, level = 1) => ({ id, out: times(n, id), from, level });
// `level` is the module level that opens a recipe, `mission` a story mission.
export const recipes = {
  workshop: [
    recipe("reflex", 1, { lens: 1 }),
    recipe("lightStock", 1, { weaponParts: 1, wire: 1 }),
    recipe("angle", 1, { weaponParts: 1, oil: 1 }),
    recipe("comp", 1, { weaponParts: 2, oil: 1 }),
    recipe("grip", 1, { weaponParts: 2, oil: 2 }, 2),
    recipe("scope", 1, { lens: 1, weaponParts: 2 }, 2),
    recipe("silencer", 1, { weaponParts: 3, oil: 3 }, 2),
    // One Microchip each, and a second part that no other chip needs.
    ...Object.entries({
      rangeChip: { lens: 2 },
      quickChip: { cpu: 2 },
      stableChip: { powerCell: 2 },
    }).map(([id, extra]) => ({
      ...recipe(id, 1, { weaponParts: 4, gear: 1, ...extra }),
      price: 20000,
      mission: "masterpiece",
    })),
    recipe("quickBolt", 1, { weaponParts: 4, oil: 3 }, 3),
    recipe("heavyStock", 1, { weaponParts: 4, oil: 2 }, 3),
    recipe("greenDot", 1, { lens: 2, powerCell: 1 }, 3),
    recipe("phantom", 1, { weaponParts: 5, oil: 4, gear: 1 }, 3),
  ],
  production: [
    recipe("bandage", 4, { blood: 1 }),
    recipe("med", 2, { antibiotics: 1 }),
    recipe("pulse", 4, { oil: 1 }),
    // For the generator.
    recipe("fuel", 1, { oil: 2, wire: 1 }),
    recipe("badgerMag", 2, { weaponParts: 1 }),
    recipe("energy", 2, { weaponParts: 1 }),
    recipe("ridge", 4, { weaponParts: 1 }),
    recipe("energyDrink", 2, { antibiotics: 1 }),
    recipe("repair", 1, { weaponParts: 1, wire: 1 }, 2),
    recipe("armor", 3, { weaponParts: 2, wire: 1 }, 2),
    recipe("bigMag", 1, { weaponParts: 2 }, 2),
    // No shop has it.
    recipe("surgicalKit", 1, { antibiotics: 2, blood: 2 }, 3),
  ],
};
// Every crate holds one roll of the pool per item. `best` replaces the last
// roll, so a Military crate always has something violet or gold.
export const crates = {
  sealedCrate: {
    minutes: 10,
    items: 3,
    odds: { grey: 46, green: 37, blue: 14, violet: 2.5, gold: 0.5 },
  },
  militaryCrate: {
    minutes: 15,
    items: 4,
    odds: { green: 28, blue: 50, violet: 19, gold: 3 },
    best: { violet: 85, gold: 15 },
  },
  // Crates of the contacts have a pool of their own, with a weight per item.
  techCrate: {
    minutes: 15,
    items: 3,
    pool: { powerCell: 34, lens: 28, drive: 32, gpu: 5, core: 1 },
  },
  gunCrate: {
    minutes: 15,
    items: 4,
    pool: {
      weaponParts: 46, lens: 12, silencer: 9, scope: 9, grip: 8, quickBolt: 5, greenDot: 3, heavyStock: 3, phantom: 2,
      rangeChip: 1, quickChip: 1, stableChip: 1,
    },
  },
  rareCrate: {
    minutes: 15,
    items: 3,
    pool: { coin: 24, watch: 33, silverCase: 26, documents: 14, core: 3 },
  },
};
export const cratePool = {
  grey: ["wire", "oil", "energy", "pulse", "badgerMag"],
  green: ["med", "bandage", "weaponParts", "weaponParts", "blood", "antibiotics", "energyDrink", "reflex", "lightStock"],
  blue: ["gear", "cpu", "cpu", "lens", "powerCell", "repair", "comp", "angle"],
  violet: ["watch", "drive", "surgicalKit", "silverCase", "scope", "silencer", "grip", "quickBolt"],
  gold: ["documents", "greenDot", "phantom", "heavyStock"],
};
export const gradeOrder = Object.keys(cratePool);
const draw = (odds, rng) => {
  let roll = rng() * Object.values(odds).reduce((a, b) => a + b, 0);
  return Object.keys(odds).find((grade) => (roll -= odds[grade]) < 0);
};
// The contents of a crate, the best item last.
export function rollCrate(id, rng = Math.random) {
  const { items: n, odds, best, pool: own } = crates[id];
  return Array.from({ length: n }, (_, i) => {
    if (own) return draw(own, rng);
    const pool = cratePool[draw(best && i === n - 1 ? best : odds, rng)];
    return pool[Math.floor(rng() * pool.length)];
  }).sort(
    (a, b) =>
      gradeOrder.indexOf(items[a].grade) - gradeOrder.indexOf(items[b].grade) ||
      itemInfo(a).price - itemInfo(b).price,
  );
}

// The mission that opens a recipe, for items that no shop sells.
export const recipeMission = (id) =>
  Object.values(recipes).flat().find((x) => x.id === id)?.mission;

const minutes = { workshop: 12, production: 8, armor: 10 };
// Every level adds a place in the queue and makes the module faster.
export const levelSpeed = [1, 0.9, 0.8];
// Every module asks for other parts, so none of them holds up the whole base.
export const upgradePrices = [40000, 100000];
export const upgradeParts = {
  drone: [{ wire: 3, cpu: 2, gear: 2 }, { cpu: 4, gear: 4, powerCell: 2 }],
  crate: [{ weaponParts: 3, oil: 2, gear: 2 }, { gear: 3, silverCase: 1, documents: 1 }],
  workshop: [{ weaponParts: 3, oil: 3, gear: 2 }, { lens: 2, gear: 4, drive: 1 }],
  production: [{ wire: 3, blood: 3 }, { powerCell: 1, gear: 3, surgicalKit: 1 }],
  armor: [{ weaponParts: 3, wire: 3 }, { weaponParts: 5, gear: 3, tag: 2 }],
};
export const places = (account, id) => moduleLevel(account, id);
export function jobTime(account, id, key) {
  const p = { perks: perksOf(account) };
  return Math.round(
    (id === "crate" ? crates[key].minutes * perk(p, "crates") : minutes[id]) *
      levelSpeed[moduleLevel(account, id) - 1] *
      minute,
  );
}

const held = (list, id) =>
  list.reduce((sum, x) => sum + (baseId(x) === id ? count(x) : 0), 0);
const missing = ({ stash }, from) =>
  Object.entries(from).some(([id, n]) => held(stash, id) < n);
function pay(account, { price = 0, from }) {
  account.credits -= price;
  for (const [id, n] of Object.entries(from))
    for (let i = 0; i < n; i++)
      removeUnit(
        account.stash,
        account.stash.findIndex((x) => baseId(x) === id),
      );
}
const intact = (id) => items[id].base ?? id;
// A repair costs a part of the value that the item has lost.
export const repairShare = 0.4;
export function repairPrice(id) {
  if (!["vest", "helmet"].includes(items[id]?.slot)) return 0;
  const lost = itemInfo(intact(id)).price - itemInfo(id).price;
  return lost > 0 ? Math.max(500, Math.round((lost * repairShare) / 100) * 100) : 0;
}
// A stripped gun gives back its attachments too.
export const gunParts = { kite: 1, badger: 2, spark: 2, ak: 3, summit: 4 };
export function strip(id) {
  const n = gunParts[items[id].base ?? id];
  return n ? [...times(n, "weaponParts"), ...Object.values(items[id].mods ?? {})] : null;
}
// Everything a module could start: what it takes, how long it runs and why it
// cannot start yet ("mission", "level", "items", "credits" or "queue").
export function choices(account, id) {
  const list =
    id === "crate"
      ? Object.keys(crates).map((key) => ({ key, from: { [key]: 1 } }))
      : id === "armor"
        ? [...new Set(account.stash)]
            .filter((key) => repairPrice(key) || strip(key))
            .map((key) => ({
              key,
              out: strip(key) ?? [intact(key)],
              from: { [key]: 1 },
              price: repairPrice(key),
              strip: !!strip(key),
            }))
            .sort((a, b) => a.strip - b.strip)
        : (recipes[id] ?? []).map(({ id: key, ...rest }) => ({ key, ...rest }));
  return list.map(({ level = 1, price = 0, ...rest }) => ({
    ...rest,
    level,
    price,
    time: jobTime(account, id, rest.key),
    state: rest.mission && !account.missions.done.includes(rest.mission)
      ? "mission"
      : moduleLevel(account, id) < level
        ? "level"
        : missing(account, rest.from)
          ? "items"
          : account.credits < price
            ? "credits"
            : account.base.jobs[id].length >= places(account, id)
              ? "queue"
              : "open",
  }));
}
const running = (account, id) => (id === "drone" ? hasDrone(account) : account.base.modules.includes(id));

// One thing at a time: a job starts when the one before it ends. A clock that
// was moved back never makes the wait longer than the work itself.
export function jobsOf(account, id, now) {
  let from = now;
  return (account.base.jobs[id] ?? []).map((job) => {
    job.ends = Math.min(job.ends, Math.max(from, now) + job.time);
    from = job.ends;
    const left = Math.max(0, job.ends - now);
    return { ...job, left, ready: !left, active: left > 0 && left <= job.time };
  });
}
export function startJob(account, id, key, now, rng = Math.random) {
  const choice = choices(account, id).find((x) => x.key === key);
  if (account.inRaid || !running(account, id) || choice?.state !== "open") return false;
  const { time, from, price, out } = choice,
    last = jobsOf(account, id, now).at(-1);
  pay(account, { from, price });
  account.base.jobs[id].push({
    key,
    time,
    ends: Math.max(now, last?.ends ?? 0) + time,
    out: out ?? rollCrate(key, rng),
  });
  return true;
}
// Move one finished job into the stash. Returns its items, or null when it is
// not ready or the stash has no place for all of them.
export function takeJob(account, id, index, now) {
  const job = jobsOf(account, id, now)[index];
  if (account.inRaid || !job?.ready || !stashFits(account, ...job.out)) return null;
  account.base.jobs[id].splice(index, 1);
  storeAll(account, job.out);
  return job.out;
}

export function nextUpgrade(account, id) {
  const level = moduleLevel(account, id),
    from = upgradeParts[id]?.[level - 1];
  if (!from || level >= moduleLimit) return null;
  const next = { price: upgradePrices[level - 1], from };
  return {
    ...next,
    level: level + 1,
    state: account.base.building[id]
      ? "building"
      : missing(account, next.from)
      ? "items"
      : account.credits < next.price
        ? "credits"
        : "open",
  };
}
// The work takes some minutes. The module goes on at its old level meanwhile.
export function upgradeModule(account, id, now = Date.now()) {
  const next = nextUpgrade(account, id);
  if (account.inRaid || !running(account, id) || next?.state !== "open") return false;
  pay(account, next);
  startBuilding(account, id, now);
  return true;
}
// A card pays out what the rig has earned so far and then stays in it.
export function installCard(account, now) {
  const { base, stash } = account;
  if (
    account.inRaid ||
    !running(account, "rig") ||
    base.cards >= moduleLimit ||
    !held(stash, "gpu")
  )
    return false;
  cashRig(account, now);
  pay(account, { from: { gpu: 1 } });
  base.cards++;
  base.rigSince = now;
  return true;
}
// What the modules of the player may still use: enough for the biggest recipe or
// the next level, for the next safe case and for decorations. The bulk sale leaves it alone.
export function baseNeeds(account) {
  const keep = {},
    next = nextVault(account);
  if (next && next.state !== "level") Object.assign(keep, next.from);
  for (const [id, { from }] of Object.entries(decor))
    if (!["owned", "level"].includes(decorState(account, id)))
      for (const [item, n] of Object.entries(from)) keep[item] = Math.max(keep[item] ?? 0, n);
  for (const id of [...account.base.owned, ...(hasDrone(account) ? ["drone"] : [])])
    for (const { from, mission } of [...(recipes[id] ?? []), account.base.building[id] ? { from: {} } : (nextUpgrade(account, id) ?? { from: {} })])
      if (!mission || account.missions.done.includes(mission))
        for (const [item, n] of Object.entries(from)) keep[item] = Math.max(keep[item] ?? 0, n);
  return keep;
}
// Modules with something to collect, and the drone with its load.
export const readyModules = (account, now) =>
  account.base.modules
    .filter((id) => id && jobsOf(account, id, now).some((job) => job.ready))
    .concat(droneState(account, now).state === "loaded" ? ["drone"] : []);
