import {
  gunIds,packedGun,
  stowGun,
  capacity,
  items,
  fresh,
  width,
  used,
  transfer,
  takeOff,
  loadout,
} from "./rules.js";

export const profileKey = "outpost.profile.v1";
export function starter(credits = 0) {
  return {
    credits,
    stash: [],
    kit: kitOf(fresh()),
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
export function readProfile(storage) {
  const saved = storage.getItem(profileKey);
  if (!saved)
    return starter(
      Math.max(0, Number(storage.getItem("outpost.credits")) || 0),
    );
  const result = JSON.parse(saved);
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
  if (Array.isArray(result.stashCells))
    positions.set(result.stash, result.stashCells);
  return result;
}
export function deploy(profile) {
  // No live raid is resumed after a reload. Only the deployed kit is at risk.
  profile.inRaid = true;
  profile.kit = kitOf({ ...fresh(), med: 0, armor: 0 });
}
export function settle(profile, p, won) {
  if (!profile.inRaid) return 0;
  profile.inRaid = false;
  if (!won) return 0;
  profile.stash.push(...p.bag);
  profile.kit = kitOf({ ...p, bag: [], cells: [] });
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
      (cell % 3) + n > 3 ||
      slots.slice(cell, cell + n).some((k) => k !== -1)
    )
      return false;
    slots.fill(i, cell, cell + n);
    pending.delete(i);
    return true;
  }
  for (const size of [3, 1]) {
    for (let cell = 0; cell < count; cell++) {
      const id = previous[cell];
      if (!id || width(id) !== size) continue;
      const i = bag.indexOf(id);
      if (i < 0) continue;
      for (const k of pending) if (bag[k] === id && place(k, cell)) break;
    }
    for (const i of pending)
      if (width(bag[i]) === size) place(i, slots.indexOf(-1));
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
export function storageGrid(list) {
  const slots = layout(
    list,
    Math.max(15, Math.ceil(used(list) / 3) * 3 + 6),
    positions.get(list),
  );
  positions.set(list, anchors(list, slots));
  return slots;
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
  const slots = external ? storageGrid(list) : arrange(p);
  let cell = Number(to.cell);
  if (external && !Number.isInteger(cell)) {
    cell = slots.findIndex(
      (v, i) =>
        v < 0 &&
        (width(id) === 1 ||
          (i % 3 === 0 && slots.slice(i, i + 3).every((n) => n < 0))),
    );
    if (cell < 0 && from.act === "gun") return stowGun(p, from.slot, dst);
  }
  if (!Number.isInteger(cell) || slots[cell] === undefined) return false;
  if (width(id) === 3) cell -= cell % 3;
  const dest = slots[cell];
  const cells = external ? positions.get(list) : p.cells;
  if (from.act === "gun") {
    if (
      gunIds[p[from.slot]] !== id ||
      slots.slice(cell, cell + width(id)).some((i) => i >= 0)
    )
      return false;
    const packed=packedGun(p[from.slot],p.mods[p[from.slot]]);
    if (!stowGun(p, from.slot, dst)) return false;
    cells[cell]=packed;return true;
  } else if (from.act === "remove") {
    if (
      loadout(p, from.slot)[from.slot] !== id ||
      dest >= 0 ||
      (!external && from.slot === "pack" && cell >= 6) ||
      !takeOff(p, from.slot, dst)
    )
      return false;
  } else if (from.act === "quick" && external && p[id] > 0 && dest < 0) {
    p[id]--;
    list.push(id);
  } else if (src) {
    if (
      !external &&
      src === list &&
      ["med", "armor", "energy", "pulse", "ridge"].includes(id)
    )
      return transfer(p, list, index);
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
      const oldCells =
        src === list
          ? (storageGrid(list), positions.get(list))
          : (arrange(p), p.cells);
      oldCells[oldCells.indexOf(id)] = old ?? null;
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
