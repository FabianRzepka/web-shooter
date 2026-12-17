import { packedGun, items, used } from "./rules.js";

export const supplyTypes = {
  starter: ["Landing supplies", 0xe2a438],
  medical: ["Medical crate", 0xb74a3f],
  tools: ["Maintenance crate", 0x428386],
  arms: ["Armory crate", 0x68744b],
  field: ["Supply crate", 0xbb863e],
  locker: ["Locker", 0x75908b],
};
const pick = (rng, pool) => pool[Math.floor(rng() * pool.length)];
function worn(rng, id) {
  if (rng() < 0.36) return id;
  const max = id === "vest" ? 75 : 50;
  return id + "HP" + Math.floor(max * (0.38 + 0.58 * rng()));
}
function weaponLoot(rng, id, elite) {
  const gun = items[id].gun;
  const result = [id, gun === 1 ? "pulse" : gun === 2 ? "ridge" : "energy"];
  if (elite && rng() < 0.42) {
    const mods = {};
    if (gun === 2) mods.grip = "angle";
    else mods.optic = gun === 1 || rng() < 0.7 ? "reflex" : "scope";
    if (rng() < 0.16) mods.muzzle = "silencer";
    result[0] = packedGun(gun, mods);
  }
  return result;
}
// Rolls are per container, once per raid. Weapons come with matching supplies.
export function rollSupply(type, rng = Math.random) {
  const choose = (pool) => pick(rng, pool);
  const out = [];
  if (type === "starter")
    return ["pulse", "med", choose(["coin", "gear", "armor"])];
  if (type === "medical") {
    out.push("med", choose(["armor", "med", "armor", "gear"]));
    if (rng() < 0.3) out.push("med");
  } else if (type === "tools") {
    out.push("gear", choose(["grip", "angle", "energy", "pulse", "gear"]));
    if (rng() < 0.22) out.push(rng() < 0.25 ? "core" : "coin");
  } else if (type === "locker") {
    const gear = choose(["pack", "helmet", "helmet", "vest", "vest", "med"]);
    out.push(["helmet", "vest"].includes(gear) ? worn(rng, gear) : gear);
    if (rng() < 0.19) out.push(...weaponLoot(rng, "kite", false));
    else if (rng() < 0.8) out.push(choose(["coin", "gear", "pulse", "armor"]));
  } else if (type === "arms") {
    out.push(
      ...weaponLoot(rng, choose(["spark", "ak", "ak", "summit", "kite"]), true),
    );
    if (rng() < 0.62)
      out.push(
        choose(["reflex", "angle", "grip", "scope", "silencer", "armor"]),
      );
    if (rng() < 0.23) out.push(worn(rng, choose(["helmet", "vest"])));
  } else {
    out.push(choose(["med", "armor", "gear", "coin", "energy"]));
    if (rng() < 0.33)
      out.push(
        ...weaponLoot(rng, choose(["kite", "kite", "spark", "ak"]), false),
      );
    else out.push(choose(["gear", "pulse", "med", "energy", "grip", "pack"]));
    if (rng() < 0.23) out.push(choose(["reflex", "angle", "coin", "helmet"]));
  }
  return out;
}
export function patrolKit(index, raider, rng = Math.random) {
  const mods = {};
  if (raider) {
    mods.optic = rng() < 0.76 ? "reflex" : "scope";
    if (rng() < 0.36) mods.grip = "grip";
  } else if (rng() < 0.15) mods.grip = "angle";
  const carried = [packedGun(index, mods), "energy"];
  if (rng() < (raider ? 0.8 : 0.25)) carried.push("med");
  if (rng() < 0.32) carried.push(rng() < 0.5 ? "gear" : "coin");
  return { mods, carried };
}
export function scavenge(carried, loot) {
  const i = loot.findLastIndex(
    (id) => items[id].gun == null && used(carried) < 12,
  );
  if (i < 0) return false;
  carried.push(...loot.splice(i, 1));
  return true;
}
