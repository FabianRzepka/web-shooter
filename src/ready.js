// What a kit lacks before a raid, and the quick ways to fill the gaps: first from
// the stash and its cases, then from the shop. Nothing here is a must, a raid
// starts with any kit. No DOM here, prepView.js draws it.
import { listsOf, store, trialOf } from "./cases.js";
import { stashFits } from "./base.js";
import { kitOf } from "./profile.js";
import { categories, offer } from "./shop.js";
import {
  allMagazines,
  ammoPool,
  arms,
  baseId,
  carried,
  count,
  equip,
  equipGun,
  fresh,
  gunSlot,
  itemInfo,
  items,
  loadGun,
  magazines,
  magCap,
  magFits,
  magOf,
  packedGun,
  removeUnit,
  roundsIn,
  transfer,
} from "./rules.js";

// How many of each supply a kit should have.
export const enough = { mags: 2, med: 1, bandage: 1 };
export const gunOf = (p) => p.primary ?? p.sidearm;
const amount = (p, id) =>
  (p[id] ?? 0) + carried(p).reduce((sum, x) => sum + (baseId(x) === id ? count(x) : 0), 0);
// Spare magazines for the main gun. One that is nearly empty does not count.
const spares = (p) =>
  [...(p.mags ?? []), ...carried(p)].reduce(
    (sum, x) => sum + (magFits(x, gunOf(p)) && roundsIn(x) / count(x) >= magCap(magOf(x)) / 2 ? count(x) : 0),
    0,
  );

// The checks in the order of the bar. `state` is "ok", "low" or "none".
export function checksOf(p) {
  const main = p.primary != null;
  const gear = (id, name) => {
    const worn = p.worn[id];
    return { id, name, state: worn ? "ok" : "none", text: worn ? items[worn].name.split(" •")[0] : "None" };
  };
  const supply = (id, name, n) => ({
    id, name, n, need: enough[id],
    state: n >= enough[id] ? "ok" : n ? "low" : "none",
    text: n >= enough[id] ? "×" + n : n + " / " + enough[id],
  });
  return [
    {
      id: "gun", name: "Weapon",
      state: main ? "ok" : p.sidearm != null ? "low" : "none",
      text: main ? arms[p.primary].name : p.sidearm != null ? "Pistol only" : "None",
    },
    gear("helmet", "Helmet"),
    gear("vest", "Vest"),
    supply("mags", "Mags", gunOf(p) == null ? 0 : spares(p)),
    supply("med", "Medkits", amount(p, "med")),
    supply("bandage", "Bandages", amount(p, "bandage")),
  ];
}

// Which items answer a check.
function answers(p, id) {
  const bare = gunOf(p) == null;
  if (id === "gun") return (x) => items[x].gun != null && (bare || gunSlot(items[x].gun) === "primary");
  if (id === "mags") return (x) => !bare && magFits(x, gunOf(p));
  if (id === "med" || id === "bandage") return (x) => baseId(x) === id;
  return (x) => items[x].slot === id;
}
const worth = (x) => (items[x].magBase || magOf(x) ? roundsIn(x) / count(x) : itemInfo(x).price);
const single = (x) => (items[x].stackBase ? baseId(x) : x);
const shelf = [...categories.Weapons, ...categories.Gear, "med", "bandage", ...allMagazines];
// Everything that would do, the best of the stash first, then the shop from the
// cheapest: { item, from, n, price }.
export function choices(account, p, id) {
  const fits = answers(p, id),
    own = new Map();
  for (const x of listsOf(account).flat()) if (fits(x)) own.set(single(x), (own.get(single(x)) ?? 0) + count(x));
  const normal = id === "mags" ? magazines[ammoPool(gunOf(p))] : null;
  return [
    ...[...own].map(([item, n]) => ({ item, from: "stash", n })).sort((a, b) => worth(b.item) - worth(a.item)),
    ...shelf
      .filter((x) => fits(x) && offer(account, x)?.open)
      .map((item) => ({ item, from: "shop", price: offer(account, item).price }))
      .sort((a, b) => (b.item === normal) - (a.item === normal) || a.price - b.price),
  ];
}

const put = (p, list, i) =>
  items[list[i]].gun != null ? equipGun(p, list, i) : items[list[i]].slot ? equip(p, i, list) : transfer(p, list, i);
// Take one from the stash or buy one, straight onto the operator. What was worn
// there goes to the stash. False when it cannot be done.
export function fetch(account, p, { item, from }) {
  if (account.inRaid) return false;
  const { gun, slot } = items[item],
    whole = gun != null || !!slot;
  if (from === "stash") {
    for (const list of listsOf(account)) {
      const i = list.findIndex((x) => single(x) === item);
      if (i < 0) continue;
      if (whole) {
        if (!put(p, list, i)) return false;
      } else {
        if (!put(p, [item], 0)) return false;
        removeUnit(list, i);
      }
      return loaded(p);
    }
    return false;
  }
  const deal = offer(account, item);
  if (!deal?.open || account.credits < deal.price) return false;
  const old = gun != null ? p[gunSlot(gun)] : slot ? p.worn[slot] : null;
  if (old != null && !stashFits(account, gun != null ? packedGun(old, p.mods[old]) : old)) return false;
  const bought = [item];
  if (!put(p, bought, 0)) return false;
  account.credits -= deal.price;
  for (const x of whole ? bought : []) store(account, x);
  return loaded(p);
}
// Nobody deploys with an empty gun and a full magazine beside it.
function loaded(p) {
  const gun = gunOf(p);
  if (gun != null && !p.ammo[gun]) loadGun(p, gun);
  return true;
}

// Fill the gaps in one go. Helmets and vests only come from the stash, because
// they are expensive, and the gun is always the player's choice.
export function fill(account, p) {
  const before = account.credits;
  let taken = 0,
    bought = 0;
  for (const id of ["vest", "helmet", "mags", "med", "bandage"])
    // The limit only guards against a kit that never gets full.
    for (let i = 0; i < 9 && checksOf(p).find((c) => c.id === id).state !== "ok"; i++) {
      const usable = choices(account, p, id).filter(
        ({ item, from }) =>
          (from === "stash" && (!magOf(item) || worth(item) >= magCap(magOf(item)) / 2)) ||
          (from === "shop" && !items[item].slot),
      );
      const pick = usable.find((choice) => fetch(account, p, choice));
      if (!pick) break;
      if (pick.from === "stash") taken++;
      else bought++;
    }
  return { taken, bought, cost: before - account.credits };
}
// What `fill` would do, without doing it.
export function fillPlan(account, p) {
  const { credits, xp, unlocked } = account;
  return fill(
    { ...trialOf(account), credits, xp, unlocked },
    Object.assign(fresh(), kitOf(p), { perks: p.perks }),
  );
}
