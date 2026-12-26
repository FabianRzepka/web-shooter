import { normal, plain, thin } from "./difficulty.js";
import {
  perk,
  arms,
  limitedCargo,
  packedGun,
  items,
  ammoPool,
  magazines,
  treatments,
  width,
  area,
} from "./rules.js";

export const supplyTypes = {
  starter: ["Entry supplies", 0x997356],
  trunk: ["Vehicle trunk", 0x5e6a51],
  cabin: ["Abandoned weapon case", 0x6a7263],
  safe: ["Barracks safe", 0xeac254],
  vault: ["Sealed room case", 0xb08a3c],
  airdrop: ["Supply drop", 0x5d4a86],
  medical: ["Medical crate", 0xb74a3f],
  tools: ["Maintenance crate", 0x428386],
  arms: ["Armory crate", 0x68744b],
  field: ["Supply crate", 0xbb863e],
  locker: ["Locker", 0x75908b],
};
// Handguard modules lie only in the two locked places and, now and then, in
// the supply drop. Everyone else builds them in the Workshop.
// What makes a supply drop worth the way: a gold crate in place of the violet one,
// the key to the safe and the card to the sealed room.
export const dropShare = { rareCrate: 0.4, goldKey: 0.2, keycard: 0.2 };
export const moduleChance = { safe: 0.25, vault: 0.12, airdrop: 0.15 };
const chips = ["rangeChip", "quickChip", "stableChip"];
// An extra roll for a grenade. It decides fights, so it stays rare: no shop,
// recipe or crate from the base has one. The supply drop always holds one.
export const fragChance = { arms: 0.03, safe: 0.25, vault: 0.2 };
export const raiderFrag = 0.03;
const pick = (rng, pool) => pool[Math.floor(rng() * pool.length)];
function worn(rng, id) {
  if (items[id].plates) return id;
  if (id === "helmet")
    id = pick(rng, [
      "lightHelmet",
      "lightHelmet",
      "helmet",
      "helmet",
      "heavyHelmet",
    ]);
  if (rng() < 0.36) return id;
  const max = items[id].hp;
  return id + "HP" + Math.floor(max * (0.38 + 0.58 * rng()));
}
function weaponLoot(rng, id, elite) {
  const gun = items[id].gun;
  const result = [id, magazines[ammoPool(gun)]];
  if (elite && rng() < 0.42) {
    const mods = {};
    if (gun === 2) {
      if (rng() < 0.3) mods.bolt = "quickBolt";
    } else mods.optic = gun === 1 || rng() < 0.7 ? "reflex" : "scope";
    if (rng() < 0.16) mods.muzzle = "silencer";
    result[0] = packedGun(gun, mods);
  }
  return result;
}
// Finds of each container type, with the chance of every item. They take the
// place of the tokens and chips that the older rolls would give, at about the
// same total value per raid. See docs/ECONOMY.md.
export const finds = {
  medical: { antibiotics: 0.22, blood: 0.28, surgicalKit: 0.08, energyDrink: 0.08 },
  tools: { wire: 0.3, cpu: 0.12, fuel: 0.12, powerCell: 0.05, drive: 0.04, core: 0.02, gpu: 0.06, energyDrink: 0.1 },
  arms: { weaponParts: 0.2, oil: 0.25, lens: 0.05, sealedCrate: 0.05, militaryCrate: 0.02 },
  field: {
    coin: 0.06,
    cpu: 0.1,
    wire: 0.1,
    weaponParts: 0.1,
    powerCell: 0.03,
    drive: 0.02,
    watch: 0.02,
    silverCase: 0.01,
    documents: 0.005,
    sealedCrate: 0.08,
    militaryCrate: 0.005,
    energyDrink: 0.1,
  },
  locker: {
    blood: 0.07,
    antibiotics: 0.07,
    coin: 0.02,
    gear: 0.02,
    watch: 0.02,
    surgicalKit: 0.02,
    silverCase: 0.01,
    documents: 0.003,
    sealedCrate: 0.02,
    energyDrink: 0.12,
  },
  // Only when the trunk would hold a chip or a token.
  trunk: {
    cpu: 0.3,
    wire: 0.17,
    oil: 0.17,
    coin: 0.12,
    watch: 0.11,
    silverCase: 0.08,
    documents: 0.05,
  },
};
function addFind(list, type, rng) {
  let taken = 0;
  for (let i = list.length; i--; )
    if (list[i] === "coin" || list[i] === (type === "tools" ? "core" : "gear")) {
      list.splice(i, 1);
      taken++;
    }
  if (type === "trunk" && !taken) return list;
  let roll = rng();
  const id = Object.keys(finds[type]).find(
    (x) => (roll -= finds[type][x]) < 0,
  );
  if (id) list.push(id);
  // Nothing left of the older roll: a container is never empty.
  else if (!list.length) list.push("wire");
  return list;
}
// Rolls are per container, once per raid. Weapons come with matching supplies.
export function rollSupply(type, rng = Math.random) {
  const choose = (pool) => pick(rng, pool);
  const out = [];
  if (type === "trunk") {
    const cargo = [
      choose(["energy", "pulse", "ridge", "badgerMag"]),
      choose(["bandage", "med", "armor", "gear"]),
    ];
    if (rng() < 0.45) cargo.push(choose(["grip", "angle", "coin", "armor"]));
    return limitedCargo(addFind(cargo, type, rng), 12);
  }
  if (type === "cabin") return weaponLoot(rng, choose(["spark", "ak", "badger"]), false);
  // A roll of its own on top of everything else.
  const module = () => (rng() < moduleChance[type] ? [choose(chips)] : []);
  const frag = () => (rng() < fragChance[type] ? ["frag"] : []);
  if (type === "safe")
    return [
      "bullion",
      "bullion",
      "core",
      choose(["scope", "silencer", "heavyHelmet", "greenDot", "heavyStock", "quickBolt", "phantom"]),
      ...module(),
      ...frag(),
    ];
  // Behind the locked door of the bunker, about two fifths of the safe.
  if (type === "vault") {
    out.push("militaryCrate", choose(["drive", "watch", "surgicalKit", "silverCase"]));
    out.push(...(rng() < 0.4 ? ["bullion"] : ["documents", "documents"]));
    if (rng() < 0.5) out.push("core");
    out.push(choose(["scope", "silencer", "greenDot", "quickBolt", "heavyStock"]));
    if (rng() < 0.1) out.push("goldKey");
    out.push(...module(), ...frag());
    return out;
  }
  // A rare event in the open, worth about a quarter of the safe.
  if (type === "airdrop") {
    out.push(
      rng() < dropShare.rareCrate ? "rareCrate" : "militaryCrate",
      choose(["watch", "drive", "silverCase", "surgicalKit", "documents"]),
      "frag",
      "energyDrink",
    );
    if (rng() < dropShare.goldKey) out.push("goldKey");
    if (rng() < dropShare.keycard) out.push("keycard");
    const gear = choose(["heavyHelmet", "vest", "scope", "silencer", "grip", "quickBolt", "summit"]);
    out.push(...(items[gear].gun == null ? [gear] : weaponLoot(rng, gear, false)), ...module());
    return out;
  }
  if (type === "starter")
    return ["pulse", "med", "bandage", choose(["coin", "gear", "armor"]), "pulse"];
  if (type === "medical") {
    out.push("med", "bandage", choose(["armor", "med", "armor", "gear"]));
    if (rng() < 0.3) out.push("med");
  } else if (type === "tools") {
    out.push(
      "gear",
      choose(["grip", "angle", "energy", "pulse", "badgerMag", "repair", "repair"]),
    );
    if (rng() < 0.22) out.push(rng() < 0.25 ? "core" : "coin");
  } else if (type === "locker") {
    let gear = choose([
      "scout",
      "scout",
      "pack",
      "helmet",
      "helmet",
      "basicVest",
      "lightVest",
      "vest",
      "med",
      "lightPouch",
      "lightPouch",
      "chestRig",
    ]);
    // Upgrade 12% of the 1-in-12 Field pack rolls (1% of all lockers).
    if (gear === "pack" && rng() < 0.12) gear = "militaryPack";
    out.push(["helmet", "vest"].includes(gear) ? worn(rng, gear) : gear);
    if (rng() < 0.19) out.push(...weaponLoot(rng, "kite", false));
    else if (rng() < 0.8) out.push(choose(["coin", "gear", "pulse", "armor"]));
  } else if (type === "arms") {
    out.push(
      ...weaponLoot(rng, choose(["spark", "ak", "ak", "badger", "summit", "kite"]), true),
    );
    if (rng() < 0.62)
      out.push(
        choose([
          "reflex",
          "angle",
          "grip",
          "scope",
          "silencer",
          "comp",
          "lightStock",
          "quickBolt",
          "armor",
        ]),
      );
    if (rng() < 0.23)
      out.push(worn(rng, choose(["helmet", "vest", "lightVest", "basicVest"])));
  } else {
    out.push(choose(["med", "armor", "gear", "coin", "energy"]));
    if (rng() < 0.33)
      out.push(
        ...weaponLoot(rng, choose(["kite", "kite", "spark", "ak", "badger"]), false),
      );
    else
      out.push(
        choose([
          "gear",
          "pulse",
          "med",
          "energy",
          "badgerMag",
          "grip",
          "scout",
          "scout",
          "pack",
          "lightPouch",
        ]),
      );
    if (rng() < 0.23) out.push(choose(["reflex", "angle", "coin", "helmet"]));
  }
  addFind(out, type, rng);
  if (type === "arms" && rng() < 0.12) out.push("bigMag");
  if (type === "arms") out.push(...frag());
  if (type !== "locker" && rng() < 0.004) out.push("goldKey");
  if (["locker", "arms", "field"].includes(type) && rng() < 0.08)
    out.push("knife");
  return out;
}
// Raiders carry the tags that Hound collects. The one who waits at the exit
// always has his.
export const tagChance = 0.25;
// Now and then a bot carries something worth a detour, mostly what contacts ask
// for. The numbers in the pools are weights.
export const prizeChance = { guard: 0.04, raider: 0.15, camper: 1 };
export const prizes = {
  guard: { antibiotics: 3, blood: 3, oil: 3, wire: 3, cpu: 2, weaponParts: 3, lens: 1 },
  raider: { lens: 3, powerCell: 3, watch: 2, drive: 2, surgicalKit: 2, silverCase: 1 },
  camper: { drive: 3, watch: 3, silverCase: 2, surgicalKit: 3, documents: 1, militaryCrate: 1 },
};
// Half of the time it is one that a mission in progress still needs.
export const wantedShare = 0.5;
// `wanted` comes from needs() in missions.js. Returns an item or null.
export function dropPrize(kind, wanted = {}, rng = Math.random) {
  if (rng() >= prizeChance[kind]) return null;
  const pool = prizes[kind],
    asked = Object.keys(pool).filter((id) => wanted[id] > 0),
    ids = asked.length && rng() < wantedShare ? asked : Object.keys(pool);
  let roll = rng() * ids.reduce((sum, id) => sum + pool[id], 0);
  return ids.find((id) => (roll -= pool[id]) < 0) ?? ids[0];
}
// Guards of these locations may carry the card for the sealed room of the
// bunker. Neither the bunker nor the barracks with the safe is among them, so
// a card is always found away from what it leads to.
export const cardChance = 0.04;
export const cardLocations = ["hospital", "works", "depot"];
export const dropsCard = (post, golden, rng = Math.random) =>
  cardLocations.includes(post) &&
  rng() < cardChance * (post === golden ? 2 : 1);
// Some raids have a gold zone, see `goldChance` in locations.js. Half of its
// containers hold one more find, and a fifth a prize as well. Everywhere else,
// in raids without a zone too, a part of the valuables is missing, so that an
// average map is worth as much as before.
export const goldZone = {
  extra: 0.5,
  prize: 0.2,
  prizes: ["watch", "drive", "surgicalKit", "silverCase", "documents"],
  missing: 0.1,
};
// What one place holds in a raid. `golden` is null without a gold zone.
export function stockPlace({ type, at }, golden, rng = Math.random, tier = normal) {
  const list = rollSupply(type, rng);
  // Remove in place, because a trunk keeps its size with the list.
  const drop = (unwanted) => {
    for (let i = list.length; i-- && list.length > 1; )
      if (unwanted(list[i])) list.splice(i, 1);
  };
  // The key to the safe does not lie beside it.
  if (at === "barracks") drop((id) => id === "goldKey");
  // The entry crate, the weapon cases and the sealed room stay as they are.
  if (type === "starter") return list;
  if (!finds[type]) return thin(list, tier, rng);
  if (tier.extra && rng() < tier.extra) list.push(extraFind(type, rng));
  if (at === golden) {
    if (rng() < goldZone.extra) list.push(extraFind(type, rng));
    if (rng() < goldZone.prize) list.push(pick(rng, goldZone.prizes));
  } else
    drop((id) => items[id].value && !items[id].forBase && rng() < goldZone.missing);
  return thin(list, tier, rng);
}
export function patrolKit(index, raider, rng = Math.random, role) {
  const mods = {};
  if (index === 2) {
    if (raider && rng() < 0.12) mods.bolt = "quickBolt";
  } else if (raider) {
    const roll = rng();
    mods.optic = roll < 0.5 ? "reflex" : roll < 0.76 ? "greenDot" : "scope";
    if (rng() < 0.36) mods.grip = "grip";
  } else if (rng() < 0.15) mods.grip = "angle";
  if (role === "marksman" && index !== 2) mods.optic = "scope";
  const carried = [magazines[ammoPool(index)]];
  if (rng() < (raider ? 0.5 : 0.25)) carried.push(pick(rng, treatments));
  // It takes the place of a treatment, as nobody carries more than two things.
  if (raider && rng() < raiderFrag) carried[1] = "frag";
  if (raider && arms[index]?.auto && rng() < 0.4)
    mods.stock = rng() < 0.3 ? "heavyStock" : "lightStock";
  return { mods, carried };
}
export function scavenge(carried, loot) {
  if (carried.length >= 2) return false;
  const i = loot.findLastIndex(
    (id) => magazines.includes(id) || treatments.includes(id),
  );
  if (i < 0) return false;
  carried.push(...loot.splice(i, 1));
  return true;
}

// First search of a container: items are uncovered one at a time, so a quick
// peek mid-fight cannot grab armour instantly. Size sets the pace (a round of
// ammo is quick, a rifle is slow); rarity and bulky gear add a little.
export const searchGrades = {
  grey: 0,
  green: 0.1,
  blue: 0.2,
  violet: 0.35,
  gold: 0.5,
};
export function searchTime(id, p) {
  const data = items[id];
  if (!data) return 0.4;
  let t = 0.35 + 0.25 * (area(id) - 1) + (searchGrades[data.grade] ?? 0.1);
  if (["vest", "helmet", "pack"].includes(data.slot)) t += 0.7;
  if (data.gun != null) t += 0.3;
  t *= perk(p, "search");
  if (["vest", "helmet", "pack"].includes(data.slot)) t *= perk(p, "bigSearch");
  return Math.round(t * 100) / 100;
}
// Finds that get a shine and a sound.
export const rareGrades = ["violet", "gold"];
export const searching = (c) => !!c?.hidden?.length;
export const stocked = (c) => !!c && (c.loot.length > 0 || searching(c));
// One more find of the container's own pool.
function extraFind(type, rng) {
  const pool = finds[type],
    ids = Object.keys(pool);
  let roll = rng() * ids.reduce((sum, id) => sum + pool[id], 0);
  return ids.find((id) => (roll -= pool[id]) < 0) ?? ids[0];
}
// Hide the contents the first time the player opens the container. Returns
// true when there is something to uncover.
export function beginSearch(c, p, rng = Math.random, tier = normal) {
  if (c.searched) return false;
  c.searched = true;
  if (finds[c.type] && rng() < perk(p, "extra")) c.loot.push(...plain([extraFind(c.type, rng)], tier));
  c.hidden = c.loot.splice(0);
  c.searchClock = 0;
  return c.hidden.length > 0;
}
// Advance the search clock; returns how many items were uncovered.
export function advanceSearch(c, dt, p) {
  if (!searching(c)) return 0;
  c.searchClock += dt;
  let found = 0;
  while (c.hidden.length && c.searchClock >= searchTime(c.hidden[0], p)) {
    c.searchClock -= searchTime(c.hidden[0], p);
    c.loot.push(c.hidden.shift());
    found++;
  }
  if (!c.hidden.length) c.searchClock = 0;
  return found;
}
export function resetSearch(c) {
  c.searched = false;
  c.hidden = null;
  c.searchClock = 0;
}
