// The black market on the computer of the base: four offers that change every
// three hours and one thing that the dealer wants to buy. The neon sign adds a
// fifth offer, the motorcycle shortens the round. No DOM here, and callers pass
// the time. Keys and keycards never turn up, so raids keep them.
import { stashFits } from "./base.js";
import { decorBonus } from "./decor.js";
import { addStack, baseId, itemInfo, items, removeUnit } from "./rules.js";
import { categories, offer } from "./shop.js";

export const marketRoom = 4;
export const marketTime = 3 * 60 * 60 * 1000;
export const offerCount = 4;
export const marketRate = 0.75;
export const wantedRate = 1.4;
export const wantedCount = 3;

// Parts come in lots at their plain value. No shop has them.
export const lots = {
  weaponParts: 3,
  oil: 3,
  wire: 4,
  blood: 3,
  antibiotics: 2,
  cpu: 2,
  lens: 2,
  powerCell: 1,
};
// Rare goods cost more than what they sell for, crates also more than what is
// inside them on average.
export const rares = { sealedCrate: 8000, militaryCrate: 27000, surgicalKit: 17000, gpu: 38000 };
// Gear and attachments from the shop, below its price and only from a level that
// the player has reached.
const stocked = ["Weapons", "Gear", "Attachments"].flatMap((name) => categories[name]);
// The market sells none of these, so nobody can buy and return them.
export const wantedPool = ["watch", "silverCase", "documents", "tag", "drive"];

export const marketOpen = ({ base }) => base.rooms >= marketRoom;
export const lotOf = (id) => lots[id] ?? 1;
export const marketPrice = (id) =>
  rares[id] ??
  (lots[id]
    ? itemInfo(id).price * lots[id]
    : Math.round((itemInfo(id).price * marketRate) / 100) * 100);
export const wantedPrice = (id) => Math.round(itemInfo(id).price * wantedRate);

const known = (id) => !!lots[id] || !!rares[id] || stocked.includes(id);
export function readMarket(saved) {
  if (
    !Number.isInteger(saved?.slot) ||
    !Array.isArray(saved.items) ||
    // The fifth one came with the neon sign.
    ![offerCount, offerCount + 1].includes(saved.items.length) ||
    !saved.items.every(known) ||
    !wantedPool.includes(saved.wanted)
  )
    return null;
  return {
    slot: saved.slot,
    items: [...saved.items],
    sold: saved.items.map((_, i) => i).filter((i) => saved.sold?.includes?.(i)),
    wanted: saved.wanted,
    left: [0, 1, 2, 3].includes(saved.left) ? saved.left : wantedCount,
  };
}

// Length of a round. Another length numbers the slots anew, so the motorcycle,
// bought once and for good, brings new offers at once.
export const marketEvery = (account) => marketTime - decorBonus(account, "marketMinutes") * 60 * 1000;
export const marketLeft = (account, now) => marketEvery(account) - (now % marketEvery(account));
// The offers of this moment. Another time slot rolls new ones, without those of
// the last round where possible.
export function marketAt(account, now, rng = Math.random) {
  if (!marketOpen(account)) return null;
  const slot = Math.floor(now / marketEvery(account)),
    old = account.market,
    same = old?.slot === slot,
    fifth = decorBonus(account, "offers") > 0;
  if (same && (!fifth || old.items.length > offerCount)) return old;
  // The neon sign bought during a round only adds its offer.
  const list = same ? old.items : [];
  const take = (pool) => {
    const free = pool.filter((id) => !list.includes(id)),
      fresh = free.filter((id) => !old?.items.includes(id)),
      from = fresh.length ? fresh : free;
    list.push(from[Math.floor(rng() * from.length)]);
  };
  if (same) {
    take(Object.keys(lots));
    return old;
  }
  const gear = stocked.filter((id) => offer(account, id).open);
  take(Object.keys(lots));
  take(gear);
  take(gear);
  take(Object.keys(rares));
  if (fifth) take(Object.keys(lots));
  const wanted = wantedPool.filter((id) => id !== old?.wanted);
  return (account.market = {
    slot,
    items: list,
    sold: [],
    wanted: wanted[Math.floor(rng() * wanted.length)],
    left: wantedCount,
  });
}
// "open", "sold", "credits" or "full".
export function marketState(account, i, now) {
  const market = marketAt(account, now),
    id = market?.items[i];
  if (!id) return null;
  return market.sold.includes(i)
    ? "sold"
    : account.credits < marketPrice(id)
      ? "credits"
      : !stashFits(account, ...Array(lotOf(id)).fill(id))
        ? "full"
        : "open";
}
export function buyMarket(account, i, now) {
  if (account.inRaid || marketState(account, i, now) !== "open") return null;
  const id = account.market.items[i];
  for (let k = 0; k < lotOf(id); k++) addStack(account.stash, id);
  account.credits -= marketPrice(id);
  account.market.sold.push(i);
  return id;
}
export function sellWanted(account, now) {
  const market = marketAt(account, now);
  if (account.inRaid || !market?.left) return 0;
  const at = account.stash.findIndex((id) => baseId(id) === market.wanted);
  if (at < 0) return 0;
  removeUnit(account.stash, at);
  market.left--;
  const paid = wantedPrice(market.wanted);
  account.credits += paid;
  return paid;
}
export const nameOf = (id) => items[id].name.split(" •")[0];
