import {
  cargoLimit,
  equipGun,
  gunIds,
  packedGun,
  arms,
  FISTS,
  toggleHands,
  stowGun,
  capacity,
  items,
  restoreVest,
  fresh,
  width,
  height,
  area,
  footprint,
  fitsAt,
  packOrder,
  room,
  COLUMNS,
  STASH_COLUMNS,
  columnsOf,
  setColumns,
  used,
  addStack,
  baseId,
  count,
  stackId,
  stackLimit,
  compatible,
  mounts,
  takeOff,
  loadout,
  quickItems,
  quickTypes,
  looseSupplies,
  inQuick,
  quickMax,
  perk,
  mergeMags,
  vaultFits,
  isMag,
  pocketAdd,
  pocketFits,
  pocketSlots,
  magazines,
  magCap,
  partialId,
  lentAt,
  lentInHand,
} from "./rules.js";
import { newCards, newFeats, readCards, readCounts, readFeats } from "./cards.js";
import { newStats, readStats } from "./stats.js";
import { readMarket } from "./market.js";
import { progress } from "./ranks.js";
import { firstLevels, keepEarned, keepWorn, renamePatches, secondLevels } from "./unlocks.js";
import { newMissions, readMissions } from "./missions.js";
import { readCases, store } from "./cases.js";
import { readSwaps } from "./swaps.js";
import { perksOf, readSkills } from "./skills.js";
import { vaultCells } from "./vault.js";
import { newBase, readBase, refundDecoder, sizeStash, storeAll } from "./base.js";
import { readOutfits } from "./dyes.js";
import { issueKit, keptOf, lentGun, newPasses, readPasses, useCard } from "./issue.js";

export const profileKey = "outpost.profile.v1";
function startingKit() {
  const p = fresh();
  equipGun(p, ["kite"], 0);
  return kitOf(p);
}
// New profiles start with enough credits for a cheap kit. Saves before the economy
// rescale (economyVersion 2) had prices about 60 times lower.
export const startingCredits = 100000;
export const economyScale = 60;
export function starter(credits = 0) {
  const account = {
    armorVersion: 2,
    economyVersion: 7,
    weaponsVersion: 2,
    unlocked: [],
    credits,
    xp: 0,
    cards: newCards(),
    kills: {},
    feats: newFeats(),
    stats: newStats(),
    market: null,
    outfits: readOutfits(),
    missions: newMissions(),
    skills: [],
    stash: setColumns([], STASH_COLUMNS),
    cases: {},
    kit: startingKit(),
    base: newBase(),
    // Kit cards that lend a kit for one raid.
    passes: newPasses(),
    inRaid: false,
  };
  sizeStash(account);
  return account;
}
// How many of `n` supplies leave a quick slot as one item.
const quickUnit = (id, n) => Math.min(items[id].stackBase ? stackLimit : 1, n);
// Quick slots and pockets above the limit give their surplus to the stash.
export function fitQuick(kit, stash, perks) {
  for (const id of quickTypes) {
    // A type without a slot has no place on the operator.
    const limit = inQuick(kit, id) ? quickMax({ perks }, id) : 0;
    let extra = Math.max(0, (kit[id] ?? 0) - limit);
    if (extra) kit[id] = limit;
    while (extra > 0) {
      const n = quickUnit(id, extra),
        spare = stackId(id, n);
      extra -= n;
      // Never lose supplies to a full stash.
      if (!addStack(stash, spare)) stash.push(spare);
    }
  }
  // So do pockets that are gone after a skill reset.
  const pockets = (Array.isArray(kit.pockets) ? kit.pockets : []).filter(pocketFits);
  kit.pockets = pockets.splice(0, pocketSlots({ perks }));
  for (const id of pockets) if (!addStack(stash, id)) stash.push(id);
}
export function kitOf(p) {
  const {
    worn,
    mods,
    bag,
    pockets = [],
    vault = [],
    cells,
    med,
    bandage,
    frag = 0,
    quickSlots,
    armor,
    primary,
    sidearm,
    index,
    reserve,
    ammo,
    loaded = [],
    issued,
    mags = [],
  } = p;
  return JSON.parse(
    JSON.stringify({
      worn,
      mods,
      bag,
      pockets,
      vault,
      cells,
      med,
      bandage,
      frag,
      ...Object.fromEntries(looseSupplies.map((id) => [id, p[id] ?? 0])),
      quickSlots,
      mags,
      armor,
      primary,
      sidearm,
      ammo,
      loaded,
      issued,
      index,
      reserve,
    }),
  );
}
// `card` borrows the kit of a kit card for one raid, see issue.js. The safe
// case comes along.
export function operator(profile, card = null) {
  const kit = card
    ? kitOf({ ...issueKit(card), vault: profile.kit.vault })
    : kitOf(profile.kit);
  const p = Object.assign(fresh(), kit, { perks: perksOf(profile) });
  p.card = card;
  p.lent = card && lentGun(card);
  p.stamina = perk(p, "stamina");
  p.vaultCells = vaultCells(profile);
  return p;
}
// v0.10 used slot 4 for the retired rifle and 5 for empty hands. Saves since
// the Honey Badger (weaponsVersion 2) use slot 4 for it and also hold five.
// Stored weapons carry their attachments as a canonical "+..." suffix.
function migrateRifles(profile) {
  const k = profile.kit;
  if (!k || profile.weaponsVersion || k.mods?.length !== 5) return;
  for (const list of [profile.stash, profile.stashCells, k.bag, k.cells]) {
    if (!Array.isArray(list)) continue;
    for (const [i, id] of list.entries()) {
      if (typeof id === "string") list[i] = id.replace(/^m4(?=\+|$)/, "spark");
    }
  }
  const old = 4;
  const keepOld =
    k.primary === old || (!k.issued[0] && k.issued[old] && k.primary !== 0);
  // One magazine per type. Move any second magazine to the shared reserve.
  k.reserve[0] += k.ammo[keepOld ? 0 : old] || 0;
  if (keepOld) {
    k.ammo[0] = k.ammo[old];
    k.issued[0] = k.issued[old];
  }
  if (k.primary === old) {
    k.primary = 0;
    k.mods[0] = k.mods[old];
  }
  if (k.index === old) k.index = 0;
  // Back to the four weapons of that version; readProfile adds the rest.
  else if (k.index === 5) k.index = old;
  for (const field of ["ammo", "mods", "issued"]) k[field].length = old;
}
// Ridge lost its grip and brake mounts. Give the parts back through the stash.
function releaseRidgeParts(profile) {
  const k = profile.kit;
  const freed = [];
  const strip = (id) => {
    if (typeof id !== "string" || !id.startsWith("summit+")) return id;
    const fitted = id.split("+").slice(1);
    // A part of another build. The whole gun waits, see setAside.
    if (!fitted.every((part) => Object.hasOwn(items, part))) return id;
    const mods = {};
    for (const part of fitted)
      if (compatible(2, part)) mods[items[part].slot] = part;
    return packedGun(2, mods);
  };
  for (const list of [profile.stash, k?.bag]) {
    if (!Array.isArray(list)) continue;
    for (const [i, id] of list.entries()) {
      const next = strip(id);
      if (next === id) continue;
      freed.push(...id.split("+").slice(1).filter((x) => !compatible(2, x)));
      list[i] = next;
    }
  }
  for (const cells of [profile.stashCells, k?.cells])
    if (Array.isArray(cells)) cells.forEach((id, i) => (cells[i] = strip(id)));
  const mods = k?.mods?.[2];
  for (const [slot, id] of Object.entries(mods ?? {}))
    if (items[id] && !compatible(2, id)) {
      freed.push(id);
      delete mods[slot];
    }
  if (Array.isArray(profile.stash))
    profile.stash.push(...freed.filter((id) => Object.hasOwn(items, id)));
}
// Another build of the game can save things that this one does not know, because
// every offline file shares one save. They wait in `profile.aside` until a build
// that knows them reads the profile, and never stop the game from loading.
function setAside(profile) {
  const { kit } = profile,
    known = (id) => typeof id === "string" && Object.hasOwn(items, id),
    waiting = Array.isArray(profile.aside) ? profile.aside : [],
    aside = [];
  const sift = (list) =>
    list.filter((id) => {
      if (known(id)) return true;
      if (typeof id === "string") aside.push(id);
      return false;
    });
  profile.stash = [...sift(profile.stash), ...sift(waiting)];
  for (const [id, own] of Object.entries(profile.cases ?? {}))
    if (Array.isArray(own)) profile.cases[id] = sift(own);
    else if (Array.isArray(own?.items)) own.items = sift(own.items);
  for (const key of ["bag", "pockets", "mags", "vault"])
    if (Array.isArray(kit[key])) kit[key] = sift(kit[key]);
  for (const cells of [profile.stashCells, kit.cells])
    if (Array.isArray(cells))
      cells.forEach((id, i) => {
        if (id && !known(id)) cells[i] = null;
      });
  // A load of the drone and what a bench is making hold items too.
  const { drone } = profile.base ?? {};
  if (Array.isArray(drone?.load)) drone.load = sift(drone.load);
  for (const jobs of Object.values(profile.base?.jobs ?? {}))
    if (Array.isArray(jobs))
      for (const job of jobs) if (Array.isArray(job?.out)) job.out = sift(job.out);
  for (const slots of [kit.worn, ...(Array.isArray(kit.mods) ? kit.mods : [])])
    for (const [slot, id] of Object.entries(slots ?? {}))
      if (id && !sift([id]).length) delete slots[slot];
  if (Array.isArray(kit.quickSlots)) {
    for (const id of new Set(kit.quickSlots))
      if (!known(id) && Number.isInteger(kit[id])) {
        aside.push(...Array(Math.max(0, Math.min(99, kit[id]))).fill(id));
        delete kit[id];
      }
    // The slots of the player, each type once. The usual ones fill the gaps.
    kit.quickSlots = [
      ...new Set([...kit.quickSlots.filter((id) => quickTypes.includes(id)), ...quickItems]),
    ].slice(0, quickItems.length);
  }
  if (aside.length) profile.aside = aside;
  else delete profile.aside;
}
// Builds from before the free choice of quick slots drop the supplies that only
// this one keeps in a slot. The save therefore lists them in `aside`, which an
// older build moves to the stash, and `kit.held` says how many belong in a slot.
export function saveText(profile) {
  const kit = { ...profile.kit },
    held = {},
    aside = [...(profile.aside ?? [])];
  for (const id of looseSupplies) {
    if (kit[id] > 0) {
      held[id] = kit[id];
      aside.push(...Array(kit[id]).fill(id));
    }
    delete kit[id];
  }
  if (Object.keys(held).length) kit.held = held;
  return JSON.stringify({ ...profile, kit, ...(aside.length ? { aside } : {}) });
}
function takeHeld({ kit, aside }) {
  const { held } = kit;
  delete kit.held;
  if (!held || !Array.isArray(aside)) return;
  for (const id of looseSupplies)
    for (let n = held[id]; n > 0 && aside.includes(id); n--) {
      aside.splice(aside.indexOf(id), 1);
      kit[id] = (kit[id] ?? 0) + 1;
    }
}
export function readProfile(storage) {
  const saved = storage.getItem(profileKey);
  if (!saved) {
    const legacy = Math.max(0, Number(storage.getItem("outpost.credits")) || 0);
    const profile = starter(legacy ? legacy * economyScale : startingCredits);
    if (legacy) profile.unlocked.push("goldKey");
    return profile;
  }
  const result = JSON.parse(saved);
  if (!Array.isArray(result.unlocked)) result.unlocked = [];
  refundDecoder(result);
  migrateRifles(result);
  releaseRidgeParts(result);
  // Older K-2 ids stored remaining points out of 50. Preserve the fraction.
  if (!result.armorVersion && result.kit) {
    const convert = (id) => {
      const match = /^helmetHP([1-9]|[1-4]\d)$/.exec(id);
      return match
        ? "helmetHP" + Math.round((Number(match[1]) * items.helmet.hp) / 50)
        : id;
    };
    for (const list of [
      result.stash,
      result.stashCells,
      result.kit.bag,
      result.kit.cells,
    ]) {
      if (Array.isArray(list))
        list.forEach((id, i) => {
          list[i] = convert(id);
        });
    }
    const worn = result.kit.worn;
    if (worn?.helmet) worn.helmet = convert(worn.helmet);
    result.armorVersion = 2;
  }
  // A partially used plate in an older save counts as one remaining plate.
  for (const list of [
    result.stash,
    result.stashCells,
    result.kit?.bag,
    result.kit?.cells,
  ])
    if (Array.isArray(list))
      list.forEach((id, i) => {
        list[i] = restoreVest(id);
      });
  if (result.kit?.worn?.vest)
    result.kit.worn.vest = restoreVest(result.kit.worn.vest);
  if (!Array.isArray(result.stash) || !Number.isFinite(result.credits) || !result.kit)
    throw new Error("Invalid profile");
  takeHeld(result);
  setAside(result);
  if (!result.economyVersion) {
    result.credits = Math.round(result.credits * economyScale);
    result.economyVersion = 2;
  }
  // Version 3 opens the shop by level. The golden key never needed an unlock
  // before, so profiles from that time can keep buying it.
  if (result.economyVersion < 3) {
    if (!result.unlocked.includes("goldKey")) result.unlocked.push("goldKey");
    result.economyVersion = 4;
  }
  // Version 4 spread the unlocks over more levels.
  if (result.economyVersion < 4) {
    const { level } = progress(result.xp);
    for (const [id, at] of Object.entries(firstLevels))
      if (level >= at && !result.unlocked.includes(id)) result.unlocked.push(id);
    result.economyVersion = 4;
  }
  // TDM cards and kills per weapon arrived later. Skins read these counters.
  result.cards = readCards(result.cards);
  result.kills = readCounts(result.kills);
  // Headshots and raiders per gun came last, with the second condition.
  const counted = !!result.feats;
  result.feats = readFeats(result.feats);
  result.stats = readStats(result.stats);
  result.market = readMarket(result.market);
  renamePatches(result);
  // Version 5 put conditions on skins and clothes, version 6 replaced single
  // colors with outfits and version 7 moved the clothes to earlier levels and
  // tied the weapon skins to kills.
  if (result.economyVersion < 7) {
    const { level } = progress(result.xp);
    for (const [id, at] of Object.entries(secondLevels))
      if (level >= at && !result.unlocked.includes(id)) result.unlocked.push(id);
    keepWorn(result);
    result.economyVersion = 7;
  }
  if (!counted) keepEarned(result);
  result.outfits = readOutfits(result.outfits);
  // Missions and skills arrived later and start empty in older profiles.
  result.missions = readMissions(result.missions);
  result.swaps = readSwaps(result.swaps);
  result.passes = readPasses(result.passes);
  result.skills = readSkills(result.skills, result.xp);
  // Old saves had unlimited free weapons. Retain earned loot and release their attachments.
  if (!Object.hasOwn(result.kit, "sidearm")) {
    const k = result.kit;
    result.stash.push(...k.mods.flatMap((m) => Object.values(m)));
    if (k.primary === 2) result.stash.push("summit");
    Object.assign(k, {
      primary: null,
      sidearm: null,
      index: 3,
      mods: [{}, {}, {}],
    });
    if (k.reserve)
      k.reserve = k.reserve.map((v, i) => Math.max(0, v - [120, 48, 15][i]));
  }
  const kit = result.kit;
  if (kit.mods.length < arms.length) {
    // Empty hands were stored as the slot after the last weapon.
    if (kit.index === kit.mods.length) kit.index = FISTS;
    for (const k of ["mods", "issued", "ammo"])
      kit[k] = Object.assign(fresh()[k], kit[k]);
  }
  // One reserve pool per magazine type; the SMG mag came later.
  if (kit.reserve) kit.reserve = Object.assign(fresh().reserve, kit.reserve);
  result.weaponsVersion = 2;
  // Loose rounds from the time before magazines raised the number on the HUD but
  // lay in no slot. They become magazines in the stash.
  if (kit.reserve)
    kit.reserve = kit.reserve.map((n, pool) => {
      const mag = magazines[pool],
        cap = magCap(mag);
      let left = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
      for (; left >= cap; left -= cap) result.stash.push(mag);
      if (left) result.stash.push(partialId(mag, left));
      return 0;
    });
  // Upgrade a previously unissued operator once. Stowing a pistol must not mint another.
  if (
    kit.primary == null &&
    kit.sidearm == null &&
    kit.index === FISTS &&
    !kit.issued.some(Boolean)
  )
    equipGun(kit, ["kite"], 0);
  // Items became two-dimensional (v0.12): a backpack that no longer fits
  // sends its largest items to the stash.
  if (Array.isArray(kit.bag))
    while (kit.bag.length && !room(kit.bag, [], capacity(kit))) {
      const i = packOrder(kit.bag)[0];
      result.stash.push(...kit.bag.splice(i, 1));
      kit.cells = [];
    }
  // Quick-use slots used to hold any amount. Move the surplus to the stash.
  fitQuick(kit, result.stash, perksOf(result));
  if (Array.isArray(result.stashCells))
    positions.set(result.stash, result.stashCells);
  setColumns(result.stash, STASH_COLUMNS);
  // The base arrived later and gave the stash a size.
  result.base = readBase(result.base, result.stash);
  // The safe case came with the generator. What no longer fits goes to the stash.
  const inside = (Array.isArray(kit.vault) ? kit.vault : []).filter(vaultFits);
  kit.vault = inside.splice(0, vaultCells(result));
  const stored = readCases(result.cases, result.stash);
  result.cases = stored.cases;
  for (const [id, list] of Object.entries(result.cases))
    if (Array.isArray(result.caseCells?.[id])) positions.set(list, result.caseCells[id]);
  sizeStash(result);
  for (const id of [...inside, ...stored.lost]) if (!store(result, id)) result.stash.push(id);
  return result;
}
// Without rent the case is closed and its things wait in the stash.
export function closeVault(profile, now = Date.now()) {
  const { kit, stash } = profile;
  if (profile.inRaid || !kit.vault?.length || vaultCells(profile, now)) return false;
  for (const id of kit.vault.splice(0)) if (!store(profile, id)) stash.push(id);
  return true;
}
export function deploy(profile, card = null, now = Date.now()) {
  // No live raid is resumed after a reload. Only the deployed kit is at risk.
  profile.inRaid = true;
  // With a borrowed kit the own one stays in the base.
  if (card) {
    useCard(profile, card, now);
    return;
  }
  const order = profile.kit.quickSlots,
    { vault } = profile.kit;
  profile.kit = startingKit();
  // The safe case is never at risk.
  profile.kit.vault = [...(vault ?? [])];
  if (order) profile.kit.quickSlots = [...order];
}
export function settle(profile, p, won) {
  if (!profile.inRaid) return 0;
  profile.inRaid = false;
  profile.xp = (profile.xp ?? 0) + (p.xp ?? 0);
  if (!p.card) profile.kit.quickSlots = [...p.quickSlots];
  const vault = [...(p.vault ?? [])];
  profile.kit.vault = vault;
  if (!won) return 0;
  // The borrowed gear goes back. The operator wears the own kit, so everything
  // else goes to the stash, even a full one.
  if (p.card) {
    profile.stash.push(...storeAll(profile, keptOf(p)));
    return 0;
  }
  // Everything stays with the operator. The player decides what to keep, sell or store.
  // Leaving with the gun put away still shows it in the lobby and next raid.
  const index = p.index === FISTS ? toggleHands(p) : p.index;
  profile.kit = kitOf({ ...p, index, bag: [...p.bag], pockets: [...(p.pockets ?? [])], vault });
  return 0;
}

// Manual positions keep each item's top-left cell. `reserved` ({ cell, id })
// keeps the footprint of `id` free (marked -2), e.g. for the item that is still
// being searched, so new items never land under it. Items that no longer fit
// where they were are packed largest first into the remaining space; if that
// fails, everything is repacked in the same order that room() checks.
export function layout(
  bag,
  count,
  previous = [],
  reserved = null,
  cols = COLUMNS,
) {
  const slots = Array(count).fill(-1);
  Object.defineProperty(slots, "cols", { value: cols });
  const hold = () => {
    if (reserved && fitsAt(slots, reserved.cell, reserved.id))
      for (const k of footprint(reserved.cell, reserved.id, cols)) slots[k] = -2;
  };
  hold();
  const pending = new Set(bag.map((_, i) => i));
  function place(i, cell) {
    if (!fitsAt(slots, cell, bag[i])) return false;
    for (const k of footprint(cell, bag[i], cols)) slots[k] = i;
    pending.delete(i);
    return true;
  }
  for (let cell = 0; cell < count; cell++) {
    const id = previous[cell];
    if (id) for (const k of pending) if (bag[k] === id && place(k, cell)) break;
  }
  for (const i of packOrder(bag)) {
    if (!pending.has(i)) continue;
    if (place(i, slots.findIndex((_, k) => fitsAt(slots, k, bag[i])))) continue;
    slots.fill(-1);
    hold();
    for (const k of packOrder(bag))
      place(k, slots.findIndex((_, j) => fitsAt(slots, j, bag[k])));
    break;
  }
  return slots;
}
const placed = (slots) => new Set(slots.filter((i) => i >= 0)).size;
function anchors(bag, slots) {
  const seen = new Set();
  return slots.map((i) => {
    if (i < 0 || seen.has(i)) return null;
    seen.add(i);
    return bag[i];
  });
}
export function arrange(p) {
  const slots = layout(p.bag, capacity(p), p.cells);
  p.cells = anchors(p.bag, slots);
  return slots;
}
const positions = new WeakMap();
const reserves = new WeakMap();
export const reservedCells = (list) => reserves.get(list) ?? null;
export function reserveCells(list, cell, id) {
  reserves.set(list, { cell, id });
}
export function releaseCells(list) {
  reserves.delete(list);
}
// Anchor an item at a cell, so a freshly found item appears where it was searched.
export function pinCell(list, cell, id) {
  const cells = positions.get(list) ?? [];
  for (let k = 0; k < cells.length; k++) if (cells[k] === id) cells[k] = null;
  cells[cell] = id;
  positions.set(list, cells);
}
export function rememberStorage(profile) {
  storageGrid(profile.stash);
  profile.stashCells = positions.get(profile.stash);
  profile.caseCells = {};
  for (const [id, list] of Object.entries(profile.cases ?? {})) {
    storageGrid(list);
    profile.caseCells[id] = positions.get(list);
  }
}
// Move an item from one storage to another, the stash or a case. It lands at `cell`
// when that is free, on a stack of its kind, or else on the first free place.
export function shiftItem(from, i, to, cell) {
  const id = from[i];
  if (!items[id] || from === to) return false;
  const origin = storageGrid(from).indexOf(i),
    slots = storageGrid(to);
  // Rows past the limit only exist while the list holds too much.
  const free =
    Number.isInteger(cell) && fitsAt(slots, cell, id) && footprint(cell, id, slots.cols).every((k) => k < cargoLimit(to));
  if (free) {
    to.push(id);
    positions.get(to)[cell] = id;
  } else if (!addStack(to, id)) return false;
  from.splice(i, 1);
  positions.get(from)[origin] = null;
  return true;
}
export function storageGrid(list, minimum = 18) {
  const limit = cargoLimit(list),
    cols = columnsOf(list);
  let count = Math.min(
    limit,
    Math.max(
      minimum,
      Math.ceil(used(list) / cols) * cols,
      Math.ceil(
        ((positions.get(list)?.findLastIndex(Boolean) ?? -1) + 1) / cols,
      ) * cols,
    ),
  );
  if (!Number.isFinite(limit)) count = Math.ceil(count / cols) * cols;
  let slots;
  // Open storage grows by whole rows until every item has a place.
  for (;;) {
    slots = layout(list, count, positions.get(list), reserves.get(list), cols);
    if (placed(slots) === list.length) break;
    count += cols;
  }
  positions.set(list, anchors(list, slots));
  return slots;
}
// Unpack exactly the selected copy. Keep the gun in its cell and put the
// detached parts alongside it, including in an unopened weapon's container.
export function detachMods(p, list, from, slot) {
  const equipped = from.act === "gun";
  const bag = from.act === "take" ? list : p.bag;
  const i = Number(from.i);
  const id = equipped ? gunIds[p[from.slot]] : bag?.[i];
  const gun = items[id]?.gun;
  if (gun == null || id !== from.item || lentAt(p, from)) return false;
  const mods = { ...(equipped ? p.mods[gun] : items[id].mods) };
  const parts = [];
  for (const [key, value] of Object.entries(mods))
    if (slot === "all" || key === slot) {
      parts.push(value);
      delete mods[key];
    }
  if (!parts.length) return false;
  let dest = bag;
  if (dest === p.bag && !room(dest, parts, capacity(p))) {
    if (!list) return false;
    dest = list;
  }
  if (!room(dest, parts, cargoLimit(dest))) return false;
  if (equipped) p.mods[gun] = mods;
  else {
    const origin = (bag === list ? storageGrid(list) : arrange(p)).indexOf(i);
    const cells = bag === list ? positions.get(list) : p.cells;
    bag[i] = packedGun(gun, mods);
    cells[origin] = bag[i];
  }
  dest.push(...parts);
  return true;
}
// Put `id` in the place of the item at `index`, in the same cell, or take the
// item away when `id` is null.
function putBack(p, list, bag, index, id) {
  const slots = bag === list ? storageGrid(list) : bag === p.bag ? arrange(p) : null,
    cells = bag === list ? positions.get(list) : p.cells,
    origin = slots ? slots.indexOf(index) : -1;
  if (id) bag[index] = id;
  else bag.splice(index, 1);
  if (origin >= 0) cells[origin] = id;
}
// Pour the partial magazine `a` of one list into `b` of another or the same.
// Both may have moved since they were picked.
export function pourMag(p, from, a, to, b) {
  const find = (list, { i, item }, not = -1) =>
    list[+i] === item && +i !== not ? +i : list.findIndex((x, k) => x === item && k !== not);
  const j = find(to, b),
    i = find(from, a, from === to ? j : -1),
    merged = i >= 0 && j >= 0 ? mergeMags(to[j], from[i]) : null;
  if (!merged) return false;
  const other = [from, to].find((list) => ![p.bag, p.mags, p.pockets].includes(list));
  putBack(p, other, to, j, merged[0]);
  putBack(p, other, from, i, merged[1]);
  return true;
}
// Put an item into pocket `k`. A stack or a partial magazine fills up what is
// there, anything else changes places with it.
export function pocketIn(p, list, from, k) {
  const id = from.item,
    index = +from.i,
    { act } = from;
  p.pockets ??= [];
  if (!pocketFits(id)) return false;
  if (act === "quick") {
    const n = quickUnit(id, p[id] ?? 0);
    if (!n || !pocketAdd(p, stackId(id, n))) return false;
    p[id] -= n;
    return true;
  }
  const src = { take: list, bagItem: p.bag, mag: p.mags, pocket: p.pockets, vault: p.vault }[act];
  if (!src || src[index] !== id) return false;
  const old = p.pockets[k];
  if (src === p.pockets) {
    if (!old || k === index) return false;
    if (items[id].stackBase && baseId(old) === baseId(id) && count(old) < stackLimit) {
      const n = Math.min(count(id), stackLimit - count(old));
      p.pockets[k] = stackId(id, count(old) + n);
      putBack(p, list, src, index, n === count(id) ? null : stackId(id, count(id) - n));
    } else [p.pockets[k], p.pockets[index]] = [id, old];
    return true;
  }
  if (!old || (items[id].stackBase && baseId(old) === baseId(id))) {
    if (!pocketAdd(p, id)) return false;
    putBack(p, list, src, index, null);
    return true;
  }
  if (src === p.mags && !isMag(old)) return false;
  p.pockets[k] = id;
  putBack(p, list, src, index, old);
  return true;
}
// Where an inventory action takes its item from.
const sourceOf = (p, list, act) =>
  ({ take: list, bagItem: p.bag, pocket: p.pockets, vault: p.vault })[act] ?? null;
// Put a small precious thing into cell `k` of the safe case. What lay there
// changes places with it.
export function vaultIn(p, list, from, k) {
  const id = from.item,
    src = sourceOf(p, list, from.act);
  p.vault ??= [];
  // Taking something else meanwhile may have moved it.
  const i = src?.[+from.i] === id ? +from.i : (src?.indexOf(id) ?? -1);
  if (!vaultFits(id) || i < 0 || src === p.vault) return false;
  const old = p.vault[k];
  if (!old && p.vault.length >= p.vaultCells) return false;
  if (old) p.vault[k] = id;
  else p.vault.push(id);
  putBack(p, list, src, i, old ?? null);
  return true;
}
export function moveItem(p, list, from, to) {
  const id = from.item,
    index = Number(from.i),
    external = to.drop === "loot";
  if (!items[id] || (external ? !list : to.drop !== "bag")) return false;
  const src =
    sourceOf(p, list, from.act);
  if (src && src[index] !== id) return false;
  const dst = external ? list : p.bag;
  const slots = external ? storageGrid(list, to.minimum) : arrange(p);
  let cell = Number(to.cell);
  if (external && !Number.isInteger(cell)) {
    cell = slots.findIndex((_, i) => fitsAt(slots, i, id));
    if (cell < 0 && from.act === "gun") return stowGun(p, from.slot, dst);
  }
  if (!Number.isInteger(cell) || slots[cell] === undefined) return false;
  // Keep the whole footprint inside the grid.
  const cols = slots.cols ?? COLUMNS;
  cell -= Math.max(0, (cell % cols) + width(id) - cols);
  const rows = Math.ceil(slots.length / cols);
  cell -= Math.max(0, Math.floor(cell / cols) + height(id) - rows) * cols;
  // Rows past the limit only exist while the list holds too much.
  const end = src === dst || !external ? slots.length : Math.min(slots.length, cargoLimit(list));
  if (cell < 0 || footprint(cell, id, cols).some((k) => k >= end))
    return false;
  const dest = slots[cell];
  if (
    src &&
    dest >= 0 &&
    items[id].stackBase &&
    baseId(dst[dest]) === baseId(id) &&
    !(src === dst && index === dest)
  ) {
    const n = Math.min(count(id), stackLimit - count(dst[dest]));
    if (!n) return false;
    dst[dest] = stackId(id, count(dst[dest]) + n);
    (external ? positions.get(list) : p.cells)[cell] = dst[dest];
    putBack(p, list, src, index, n === count(id) ? null : stackId(id, count(id) - n));
    return true;
  }
  // Dropping a partial magazine on another pours its rounds over.
  const merged =
    src && dest >= 0 && !(src === dst && index === dest)
      ? mergeMags(dst[dest], id)
      : null;
  if (merged) {
    dst[dest] = merged[0];
    (external ? positions.get(list) : p.cells)[cell] = dst[dest];
    putBack(p, list, src, index, merged[1]);
    return true;
  }
  const cells = external ? positions.get(list) : p.cells;
  if (from.act === "gun") {
    if (
      gunIds[p[from.slot]] !== id ||
      !fitsAt(slots, cell, id)
    )
      return false;
    const packed = packedGun(p[from.slot], p.mods[p[from.slot]]);
    if (!stowGun(p, from.slot, dst)) return false;
    cells[cell] = packed;
    return true;
  } else if (from.act === "remove") {
    if (
      loadout(p, from.slot)[from.slot] !== id ||
      !fitsAt(slots, cell, id) ||
      (!external && from.slot === "pack" && cell >= 6) ||
      !takeOff(p, from.slot, dst)
    )
      return false;
  } else if (from.act === "mag") {
    if (p.mags?.[index] !== id || !fitsAt(slots, cell, id)) return false;
    p.mags.splice(index, 1);
    cells[cell] = id;
    dst.push(id);
    return true;
  } else if (from.act === "quick" && p[id] > 0 && fitsAt(slots, cell, id)) {
    const n = quickUnit(id, p[id]);
    p[id] -= n;
    cells[cell] = stackId(id, n);
    dst.push(cells[cell]);
    return true;
  } else if (src) {
    if (
      footprint(cell, id, cols).some((k) => {
        const i = slots[k];
        if (i === -1 || (src === dst && i === index)) return false;
        // Swapping is allowed with an item of the same shape in the same place.
        return (
          i !== dest ||
          width(dst[i]) !== width(id) ||
          height(dst[i]) !== height(id) ||
          slots.indexOf(i) !== cell
        );
      })
    )
      return false;
    if (src === dst) {
      const origin = slots.indexOf(index);
      cells[origin] = dest === index ? null : (dst[dest] ?? null);
    } else {
      const old = dst[dest];
      if (!external && dest < 0 && !room(dst, [id], capacity(p))) return false;
      if (src === list || src === p.bag) {
        const origin = (src === list ? storageGrid(list) : arrange(p)).indexOf(index);
        const oldCells = src === list ? positions.get(list) : p.cells;
        oldCells[origin] = old ?? null;
      }
      if (dest >= 0) {
        src[index] = old;
        dst[dest] = id;
      } else {
        src.splice(index, 1);
        dst.push(id);
      }
    }
  } else return false;
  cells[cell] = id;
  return true;
}

export function minCells(loot) {
  if (Number.isFinite(cargoLimit(loot.loot))) return cargoLimit(loot.loot);
  if (loot.global)
    return Math.max(
      5 * columnsOf(loot.loot),
      columnsOf(loot.loot) * Math.ceil((used(loot.loot) + 3) / columnsOf(loot.loot)),
    );
  return (
    { starter: 12, locker: 12, arms: 18, medical: 12, tools: 12, field: 12 }[
      loot.type
    ] ?? (loot.drop ? 18 : 12)
  );
}
export function fitsMod(p, id, target) {
  const index = items[target.item]?.gun,
    slot = items[id]?.slot;
  if (index == null || !mounts.includes(slot) || !compatible(index, id) || lentAt(p, target))
    return false;
  return modsOf(p, target)?.[slot] !== id;
}
const modsOf = (p, { act, item }) =>
  act === "gun" ? p.mods[items[item].gun] : items[item].mods;
export function cargoAction(p, loot, cmd, from, to, ground) {
  const list = loot?.loot,
    src = sourceOf(p, list, from.act);
  const id = from.item,
    i = +from.i,
    key = baseId(id),
    quick = from.quick;
  if (cmd === "sort") {
    const bag = from === "loot" ? list : p.bag,
      out = [];
    for (const x of bag) addStack(out, x);
    out.sort(
      (a, b) =>
        area(b) - area(a) ||
        height(b) - height(a) ||
        width(b) - width(a) ||
        items[a].name.localeCompare(items[b].name) ||
        count(b) - count(a),
    );
    bag.splice(0, bag.length, ...out);
    if (bag === p.bag) p.cells = [];
    else positions.delete(bag);
    return true;
  }
  if (!items[id] || (src && src[i] !== id)) return false;
  const view = from.owner == null ? p : { ...p, index: +from.owner };
  if (cmd === "install") {
    if (!fitsMod(p, id, to) || (from.owner != null && lentInHand(p, +from.owner))) return false;
    const slot = items[id].slot,
      gun = items[to.item].gun;
    const bag = to.act === "take" ? list : p.bag;
    if (to.act !== "gun" && bag[+to.i] !== to.item) return false;
    // The part that was there takes the place of the new one.
    const old = modsOf(p, to)?.[slot];
    if (src) {
      const limit = src === p.bag ? capacity(p) : cargoLimit(src);
      if (old && !room(src.filter((_, k) => k !== i), [old], limit)) return false;
      const same = old && width(old) === width(id) && height(old) === height(id);
      putBack(p, list, src, i, same ? old : null);
      if (old && !same) src.push(old);
    } else if (from.owner != null && view.mods[view.index][slot] === id) {
      const back = old && compatible(view.index, old);
      if (old && !back && !room(p.bag, [old], capacity(p))) return false;
      if (back) view.mods[view.index][slot] = old;
      else delete view.mods[view.index][slot];
      if (old && !back) p.bag.push(old);
    } else return false;
    if (to.act === "gun") p.mods[gun][slot] = id;
    else {
      const gone = src === bag && src[i] !== old ? 1 : 0,
        j = +to.i - (gone && i < +to.i ? 1 : 0);
      bag[j] = packedGun(gun, { ...items[to.item].mods, [slot]: id });
      const cells = bag === list ? positions.get(list) : p.cells;
      if (cells && to.cell != null) cells[+to.cell] = bag[j];
    }
    return true;
  }
  if (cmd === "split") {
    const n = Math.min(
        quick ? quickUnit(key, stackLimit) : stackLimit,
        Math.floor((quick ? p[key] : count(id)) / 2),
      ),
      bag = src ?? p.bag;
    if (
      !n ||
      (bag === p.pockets
        ? bag.length >= pocketSlots(p)
        : !room(bag, [stackId(id, n)], bag === p.bag ? capacity(p) : cargoLimit(bag)))
    )
      return false;
    if (quick) p[key] -= n;
    else bag[i] = stackId(id, count(id) - n);
    bag.push(stackId(id, n));
    return true;
  }
  const dst = cmd === "ground" ? ground : src === list || !list ? p.bag : list;
  if (!dst || dst === src) return false;
  if (from.act === "gun") return stowGun(p, from.slot, dst);
  if (from.act === "remove") return takeOff(view, from.slot, dst);
  const n = quick ? quickUnit(key, p[key]) : count(id);
  if (
    !n ||
    !addStack(dst, stackId(id, n), dst === p.bag ? capacity(p) : Infinity)
  )
    return false;
  if (quick) p[key] -= n;
  else src.splice(i, 1);
  return true;
}
