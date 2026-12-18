import {
  equipGun,
  gunIds,
  packedGun,
  arms,
  FISTS,
  stowGun,
  capacity,
  items,
  restoreVest,
  fresh,
  width,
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
} from "./rules.js";

export const profileKey = "outpost.profile.v1";
function startingKit() {
  const p = fresh();
  equipGun(p, ["kite"], 0);
  return kitOf(p);
}
export function starter(credits = 0) {
  return {
    armorVersion: 2,
    unlocked: [],
    credits,
    xp: 0,
    stash: [],
    kit: startingKit(),
    inRaid: false,
  };
}
export function kitOf(p) {
  const {
    worn,
    mods,
    bag,
    cells,
    med,
    bandage,
    quickSlots,
    armor,
    primary,
    sidearm,
    index,
    reserve,
    ammo,
    issued,
  } = p;
  return JSON.parse(
    JSON.stringify({
      worn,
      mods,
      bag,
      cells,
      med,
      bandage,
      quickSlots,
      armor,
      primary,
      sidearm,
      ammo,
      issued,
      index,
      reserve,
    }),
  );
}
export function operator(profile) {
  const kit = kitOf(profile.kit);
  return Object.assign(fresh(), kit);
}
// v0.10 used slot 4 for the retired rifle and 5 for empty hands.
// Stored weapons carry their attachments as a canonical "+..." suffix.
function migrateRifles(profile) {
  const k = profile.kit;
  if (!k || k.mods?.length !== 5) return;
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
  else if (k.index === 5) k.index = FISTS;
  for (const field of ["ammo", "mods", "issued"]) k[field].length = arms.length;
}
export function readProfile(storage) {
  const saved = storage.getItem(profileKey);
  if (!saved)
    return starter(
      Math.max(0, Number(storage.getItem("outpost.credits")) || 0),
    );
  const result = JSON.parse(saved);
  if (!Array.isArray(result.unlocked)) result.unlocked = [];
  migrateRifles(result);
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
  if (
    !Array.isArray(result.stash) ||
    !result.stash.every((id) => Object.hasOwn(items, id)) ||
    !Number.isFinite(result.credits) ||
    !result.kit
  )
    throw new Error("Invalid profile");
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
    if (kit.index === 3) kit.index = FISTS;
    for (const k of ["mods", "issued", "ammo"])
      kit[k] = Object.assign(fresh()[k], kit[k]);
  }
  // Upgrade a previously unissued operator once. Stowing a pistol must not mint another.
  if (
    kit.primary == null &&
    kit.sidearm == null &&
    kit.index === FISTS &&
    !kit.issued.some(Boolean)
  )
    equipGun(kit, ["kite"], 0);
  if (Array.isArray(result.stashCells))
    positions.set(result.stash, result.stashCells);
  return result;
}
export function deploy(profile) {
  // No live raid is resumed after a reload. Only the deployed kit is at risk.
  profile.inRaid = true;
  const order = profile.kit.quickSlots;
  profile.kit = startingKit();
  if (order) profile.kit.quickSlots = [...order];
}
export function settle(profile, p, won) {
  if (!profile.inRaid) return 0;
  profile.inRaid = false;
  profile.xp = (profile.xp ?? 0) + (p.xp ?? 0);
  profile.kit.quickSlots = [...p.quickSlots];
  if (!won) return 0;
  const carried = p.bag.filter((id) => items[id].stackBase);
  profile.stash.push(...p.bag.filter((id) => !items[id].stackBase));
  profile.kit = kitOf({ ...p, bag: carried, cells: [] });
  return 0;
}

// Three-cell lanes fit both narrow storage panels and the six-column backpack.
export function layout(bag, count, previous = []) {
  const slots = Array(count).fill(-1);
  const pending = new Set(bag.map((_, i) => i));
  function place(i, cell) {
    const n = width(bag[i]);
    if (
      cell < 0 ||
      cell + n > count ||
      (cell % 6) + n > 6 ||
      (n === 3 && cell % 3 !== 0) ||
      slots.slice(cell, cell + n).some((k) => k !== -1)
    )
      return false;
    slots.fill(i, cell, cell + n);
    pending.delete(i);
    return true;
  }
  // Keep the user's positions, including small items above a newly added weapon.
  for (let cell = 0; cell < count; cell++) {
    const id = previous[cell];
    if (id) for (const k of pending) if (bag[k] === id && place(k, cell)) break;
  }
  for (const i of pending) {
    if (width(bag[i]) !== 3) continue;
    let best = -1,
      displaced = 3;
    for (let j = 0; j + 3 <= count; j += 3) {
      const occupied = slots.slice(j, j + 3).filter((k) => k >= 0);
      if (occupied.length < displaced) {
        best = j;
        displaced = occupied.length;
        if (!displaced) break;
      }
    }
    if (best < 0) continue;
    for (const k of slots.slice(best, best + 3))
      if (k >= 0) {
        pending.add(k);
        slots.fill(-1, slots.indexOf(k), slots.lastIndexOf(k) + 1);
      }
    slots.fill(-1, best, best + 3);
    place(i, best);
  }
  for (const i of pending) {
    const n = width(bag[i]);
    const cell = slots.findIndex(
      (v, j) =>
        v < 0 &&
        j + n <= count &&
        (j % 6) + n <= 6 &&
        slots.slice(j, j + n).every((x) => x < 0),
    );
    if (place(i, cell)) continue;
    // Repack fragmented space, keeping weapons aligned to three-cell lanes.
    slots.fill(-1);
    for (const size of [3, 2, 1])
      for (const [k, id] of bag.entries()) {
        if (width(id) !== size) continue;
        for (let j = 0; j < count; j++) if (place(k, j)) break;
      }
    break;
  }
  return slots;
}
function anchors(bag, slots) {
  return slots.map((i, k) => (i < 0 || slots[k - 1] === i ? null : bag[i]));
}
export function arrange(p) {
  const slots = layout(p.bag, capacity(p), p.cells);
  p.cells = anchors(p.bag, slots);
  return slots;
}
const positions = new WeakMap();
export function rememberStorage(profile) {
  storageGrid(profile.stash);
  profile.stashCells = positions.get(profile.stash);
}
export function storageGrid(list, minimum = 18) {
  const slots = layout(
    list,
    Math.max(
      minimum,
      Math.ceil(used(list) / 6) * 6,
      Math.ceil(((positions.get(list)?.findLastIndex(Boolean) ?? -1) + 1) / 6) *
        6,
    ),
    positions.get(list),
  );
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
  if (gun == null || id !== from.item) return false;
  const mods = { ...(equipped ? p.mods[gun] : items[id].mods) };
  const parts = [];
  for (const [key, value] of Object.entries(mods))
    if (slot === "all" || key === slot) {
      parts.push(value);
      delete mods[key];
    }
  if (!parts.length) return false;
  let dest = bag;
  if (dest === p.bag && used(dest) + parts.length > capacity(p)) {
    if (!list) return false;
    dest = list;
  }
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
export function moveItem(p, list, from, to) {
  const id = from.item,
    index = Number(from.i),
    external = to.drop === "loot";
  if (!items[id] || (external ? !list : to.drop !== "bag")) return false;
  const src =
    from.act === "take" ? list : from.act === "bagItem" ? p.bag : null;
  if (src && src[index] !== id) return false;
  const dst = external ? list : p.bag;
  const slots = external ? storageGrid(list, to.minimum) : arrange(p);
  let cell = Number(to.cell);
  if (external && !Number.isInteger(cell)) {
    cell = slots.findIndex(
      (v, i) =>
        v < 0 &&
        (width(id) !== 3 || i % 3 === 0) &&
        (i % 6) + width(id) <= 6 &&
        slots.slice(i, i + width(id)).every((n) => n < 0),
    );
    if (cell < 0 && from.act === "gun") return stowGun(p, from.slot, dst);
  }
  if (!Number.isInteger(cell) || slots[cell] === undefined) return false;
  if (width(id) === 3) cell -= cell % 3;
  if (width(id) === 2 && (cell % 6 === 5 || cell + 2 > slots.length))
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
    if (n === count(id)) src.splice(index, 1);
    else src[index] = stackId(id, count(id) - n);
    return true;
  }
  const cells = external ? positions.get(list) : p.cells;
  if (from.act === "gun") {
    if (
      gunIds[p[from.slot]] !== id ||
      slots.slice(cell, cell + width(id)).some((i) => i >= 0)
    )
      return false;
    const packed = packedGun(p[from.slot], p.mods[p[from.slot]]);
    if (!stowGun(p, from.slot, dst)) return false;
    cells[cell] = packed;
    return true;
  } else if (from.act === "remove") {
    if (
      loadout(p, from.slot)[from.slot] !== id ||
      dest >= 0 ||
      (!external && from.slot === "pack" && cell >= 6) ||
      !takeOff(p, from.slot, dst)
    )
      return false;
  } else if (from.act === "quick" && p[id] > 0 && dest < 0) {
    const n = Math.min(stackLimit, p[id]);
    p[id] -= n;
    cells[cell] = stackId(id, n);
    dst.push(cells[cell]);
    return true;
  } else if (src) {
    if (
      slots
        .slice(cell, cell + width(id))
        .some(
          (i) =>
            i >= 0 &&
            !(src === dst && i === index) &&
            (i !== dest || width(dst[i]) !== width(id)),
        )
    )
      return false;
    if (src === dst) {
      const origin = slots.indexOf(index);
      cells[origin] = dst[dest] ?? null;
    } else {
      const old = dst[dest];
      if (!external && dest < 0 && used(dst) + width(id) > capacity(p))
        return false;
      const origin = (src === list ? storageGrid(list) : arrange(p)).indexOf(
        index,
      );
      const oldCells = src === list ? positions.get(list) : p.cells;
      oldCells[origin] = old ?? null;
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
  if (loot.global)
    return Math.max(30, 6 * Math.ceil((used(loot.loot) + 3) / 6));
  return (
    { starter: 6, locker: 6, arms: 18, medical: 12, tools: 12, field: 12 }[
      loot.type
    ] ?? (loot.drop ? 18 : 12)
  );
}
export function fitsMod(p, id, target) {
  const index = items[target.item]?.gun,
    slot = items[id]?.slot;
  if (index == null || !mounts.includes(slot) || !compatible(index, id))
    return false;
  return !(target.act === "gun" ? p.mods[index] : items[target.item].mods)?.[
    slot
  ];
}
export function cargoAction(p, loot, cmd, from, to, ground) {
  const list = loot?.loot,
    src = from.act === "take" ? list : from.act === "bagItem" ? p.bag : null;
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
    if (!fitsMod(p, id, to)) return false;
    const slot = items[id].slot,
      gun = items[to.item].gun;
    const bag = to.act === "take" ? list : p.bag;
    if (to.act !== "gun" && bag[+to.i] !== to.item) return false;
    if (src) src.splice(i, 1);
    else if (from.owner != null && view.mods[view.index][slot] === id)
      delete view.mods[view.index][slot];
    else return false;
    if (to.act === "gun") p.mods[gun][slot] = id;
    else {
      const j = +to.i - Number(src === bag && i < +to.i);
      bag[j] = packedGun(gun, { ...items[to.item].mods, [slot]: id });
      const cells = bag === list ? positions.get(list) : p.cells;
      if (cells && to.cell != null) cells[+to.cell] = bag[j];
    }
    return true;
  }
  if (cmd === "split") {
    const n = Math.min(
        stackLimit,
        Math.floor((quick ? p[key] : count(id)) / 2),
      ),
      bag = src ?? p.bag;
    if (!n || (bag === p.bag && used(bag) >= capacity(p))) return false;
    if (quick) p[key] -= n;
    else bag[i] = stackId(id, count(id) - n);
    bag.push(stackId(id, n));
    return true;
  }
  const dst = cmd === "ground" ? ground : src === list || !list ? p.bag : list;
  if (!dst || dst === src) return false;
  if (from.act === "gun") return stowGun(p, from.slot, dst);
  if (from.act === "remove") return takeOff(view, from.slot, dst);
  const n = quick ? Math.min(p[key], stackLimit) : count(id);
  if (
    !n ||
    !addStack(dst, stackId(id, n), dst === p.bag ? capacity(p) : Infinity)
  )
    return false;
  if (quick) p[key] -= n;
  else src.splice(i, 1);
  return true;
}
