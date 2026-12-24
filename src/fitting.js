// Attachments of one gun for the Weapons tab: which exist, which are fitted
// and moving them between the gun and the stash.
import { compatible, gunIds, gunSlot, items, mounts } from "./rules.js";
import { cargoAction, detachMods, storageGrid } from "./profile.js";

// The carried copy of a gun, otherwise the first one in the stash.
export function findGun(p, stash, gun) {
  const slot = gunSlot(gun),
    item = gunIds[gun];
  if (p[slot] === gun)
    return { from: { act: "gun", slot, item }, mods: p.mods[gun] };
  const i = stash.findIndex((id) => items[id].gun === gun);
  if (i < 0) return null;
  const cell = storageGrid(stash).indexOf(i);
  return {
    from: { act: "take", i, item: stash[i], cell },
    mods: items[stash[i]].mods ?? {},
  };
}
export function parts(p, stash, gun) {
  const mods = findGun(p, stash, gun)?.mods ?? {};
  return Object.keys(items)
    .filter((id) => mounts.includes(items[id].slot) && compatible(gun, id))
    .sort((a, b) => mounts.indexOf(items[a].slot) - mounts.indexOf(items[b].slot))
    .map((id) => {
      const { slot, name } = items[id];
      return {
        id,
        name,
        fitted: mods[slot] === id,
        stored: stash.filter((x) => x === id).length,
      };
    });
}
// Fit a part from the stash, or take a fitted one off. A part that was in the
// same place goes back to the stash.
export function togglePart(p, stash, gun, id) {
  const slot = items[id].slot,
    held = findGun(p, stash, gun);
  if (!held) return false;
  const fitted = held.mods[slot];
  if (fitted !== id && !stash.includes(id)) return false;
  if (fitted && held.from.act === "gun") {
    // The backpack is packed for the raid, so parts always go to the stash.
    delete held.mods[slot];
    stash.push(fitted);
  } else if (fitted && !detachMods(p, stash, held.from, slot)) return false;
  if (fitted === id) return true;
  return cargoAction(
    p,
    { loot: stash },
    "install",
    { act: "take", item: id, i: stash.indexOf(id) },
    findGun(p, stash, gun).from,
  );
}
