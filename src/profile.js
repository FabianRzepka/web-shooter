import {
  capacity,
  items,
  fresh,
  value,
  transfer,
  takeOff,
  loadout,
} from "./rules.js";

export const profileKey = "outpost.profile.v1";
export function starter(credits = 0) {
  return {
    credits,
    stash: ["med", "armor", "helmet", "pack", "angle", "reflex"],
    kit: kitOf(fresh()),
    inRaid: false,
  };
}
export function kitOf(p) {
  const { worn, mods, bag, cells, med, armor, primary, index } = p;
  return JSON.parse(
    JSON.stringify({ worn, mods, bag, cells, med, armor, primary, index }),
  );
}
export function operator(profile) {
  return Object.assign(fresh(), kitOf(profile.kit));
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
  const earned = value(p);
  profile.credits += earned;
  profile.stash.push(...p.bag.filter((id) => !items[id].value));
  profile.kit = kitOf({ ...p, bag: [], cells: [] });
  return earned;
}

// Keep dense item arrays for transfers and a separate grid order for empty cells.
export function arrange(p) {
  const indices = p.bag.map((_, i) => i);
  const slots = Array.from({ length: capacity(p) }, (_, i) => {
    const j = indices.findIndex((k) => p.bag[k] === p.cells?.[i]);
    return j < 0 ? -1 : indices.splice(j, 1)[0];
  });
  for (const i of indices) slots[slots.indexOf(-1)] = i;
  p.cells = slots.map((i) => p.bag[i] ?? null);
  return slots;
}
export function moveItem(p, list, from, to) {
  const slots = arrange(p);
  const index = Number(from.i);
  const cell = Number(to.cell);
  const dest = slots[cell];
  const id = from.item;
  if (!items[id]) return false;
  if (from.act === "bagItem" && p.bag[index] !== id) return false;
  if (from.act === "take" && list?.[index] !== id) return false;
  if (from.act === "remove" && loadout(p, from.slot)[from.slot] !== id)
    return false;
  if (to.drop === "loot" && list) {
    if (from.act === "remove") return takeOff(p, from.slot, list);
    if (from.act === "quick" && p[id] > 0) {
      p[id]--;
      list.push(id);
      return true;
    }
    if (from.act === "bagItem") {
      list.push(...p.bag.splice(index, 1));
      return true;
    }
    if (from.act === "take" && Number.isInteger(to.at)) {
      const [item] = list.splice(index, 1);
      list.splice(to.at, 0, item);
      return true;
    }
  }
  if (to.drop !== "bag" || !Number.isInteger(dest)) return false;
  if (from.act === "bagItem") {
    const origin = slots.indexOf(index);
    [p.cells[origin], p.cells[cell]] = [p.cells[cell], id];
    return true;
  }
  if (from.act === "take") {
    if (["med", "armor", "energy", "pulse", "ridge"].includes(id))
      return transfer(p, list, index);
    if (dest >= 0) {
      list[index] = p.bag[dest];
      p.bag[dest] = id;
    } else if (!transfer(p, list, index)) return false;
  } else if (from.act === "remove") {
    if (
      dest >= 0 ||
      (from.slot === "pack" && cell >= 6) ||
      !takeOff(p, from.slot)
    )
      return false;
  } else return false;
  p.cells[cell] = id;
  return true;
}
