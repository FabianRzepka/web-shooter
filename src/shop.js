import { fullDamageRange } from "./flight.js";
import { credits } from "./money.js";
import { progress } from "./ranks.js";
import {
  addStack,
  arms,
  baseId,
  count,
  itemInfo,
  items,
  magazines,
  quickItems,
  buyback,
} from "./rules.js";

export const categories = {
  Weapons: ["kite", "badger", "spark", "ak", "summit", "knife"],
  Gear: [
    "lightHelmet",
    "helmet",
    "heavyHelmet",
    "basicVest",
    "lightVest",
    "vest",
    "scout",
    "pack",
    "militaryPack",
    "lightPouch",
    "chestRig",
  ],
  Attachments: [
    "reflex",
    "greenDot",
    "scope",
    "grip",
    "angle",
    "silencer",
    "phantom",
    "comp",
    "lightStock",
    "heavyStock",
    "quickBolt",
  ],
  Supplies: [...quickItems, "repair", ...magazines],
  Valuables: ["goldKey", "coin", "gear", "core"],
};
const catalog = new Set(Object.values(categories).flat());
const money = (n) => credits(n);
// Stackable supplies can be bought in batches. Everything else comes one at a time.
export const batches = (id) => (items[id]?.stackBase ? [1, 5, 10] : [1]);

// Level that puts each item on sale. Magazines open with their first gun.
// Found gear works at any level.
export const shopLevels = {
  1: [
    "kite",
    "lightHelmet",
    "basicVest",
    "scout",
    "lightPouch",
    "reflex",
    "med",
    "armor",
    "bandage",
    "pulse",
    "coin",
    "gear",
    "core",
  ],
  4: ["badger", "knife", "badgerMag", "repair", "angle"],
  7: ["spark", "energy", "lightVest", "helmet", "lightStock"],
  10: ["chestRig", "scope", "comp"],
  13: ["ak", "pack", "silencer"],
  16: ["vest", "grip"],
  20: ["summit", "ridge", "heavyStock", "greenDot"],
  25: ["heavyHelmet", "phantom", "quickBolt"],
  30: ["militaryPack", "goldKey"],
};
const levelOf = new Map(
  Object.entries(shopLevels).flatMap(([level, ids]) =>
    ids.map((id) => [id, Number(level)]),
  ),
);

// Items bought with the old unlock fee stay open below their level.
export function offer(account, id) {
  if (!catalog.has(id)) return null;
  const level = levelOf.get(id);
  return {
    price: itemInfo(id).price,
    level,
    open: account.unlocked.includes(id) || progress(account.xp).level >= level,
  };
}

// Items that go on sale after level `from`, up to and including level `to`.
export const openedBetween = (account, from, to) =>
  [...levelOf]
    .filter(([id, at]) => at > from && at <= to && !account.unlocked.includes(id))
    .map(([id]) => id);
// The next levels with something new for this profile.
export function nextUnlocks(account, limit = 2) {
  const { level } = progress(account.xp);
  return Object.keys(shopLevels)
    .map(Number)
    .filter((at) => at > level)
    .map((at) => ({ level: at, ids: openedBetween(account, at - 1, at) }))
    .filter(({ ids }) => ids.length)
    .slice(0, limit);
}

export function trade(account, id, quantity = 1) {
  const deal = offer(account, id);
  if (
    !deal?.open ||
    account.inRaid ||
    !batches(id).includes(quantity) ||
    account.credits < deal.price * quantity
  )
    return false;
  for (let i = 0; i < quantity; i++) addStack(account.stash, id);
  account.credits -= deal.price * quantity;
  return true;
}

export function shopView(account, category, icon, message) {
  const cards = categories[category]
    .map((id) => {
      const data = items[id],
        gun = arms[data.gun];
      const { price, level, open } = offer(account, id);
      const stored = account.stash.reduce(
        (n, item) => n + (baseId(item) === id ? count(item) : 0),
        0,
      );
      const detail = gun
        ? `${gun.power} damage · ${gun.capacity} rounds<br>${gun.rpm} RPM · Full damage to ${fullDamageRange(data.gun)} m`
        : data.value
          ? "Resale value " + money(data.value)
          : data.effect;
      return `<article class="stockCard ${data.grade}${open ? "" : " locked"}" data-product="${id}">
      <div class="stockMeta"><span>${open ? "" : icon("lock") + " Level " + level}</span>In stash · ${stored}</div>
      <i>${icon(data.icon)}</i>
      <strong>${data.name}</strong><small>${detail}</small>
      <div class="unitPrice">Unit price <b>${money(price)}</b></div>
      ${
        !open
          ? `<button disabled>Unlocks at level ${level}</button>`
          : `<div class="batch">${batches(id)
              .map(
                (n) =>
                  `<button data-trade="Buy" data-id="${id}" data-qty="${n}" ${account.credits < price * n ? "disabled" : ""}>${batches(id).length > 1 ? `<span>Buy ×${n}</span><em>${money(price * n)}</em>` : "Buy · " + money(price)}</button>`,
              )
              .join("")}</div>`
      }
    </article>`;
    })
    .join("");
  return `<div class="storeHead"><h2>SHOP</h2><p>New items go on sale as you level up. Found gear works at any level.</p></div>
    <nav>${Object.keys(categories)
      .map(
        (name) =>
          `<button data-category="${name}" aria-pressed="${category === name}">${name}</button>`,
      )
      .join("")}</nav>
    <div class="stockGrid">${cards}</div>
    <footer><span role="status">${message || "Sell loot in the Stash: valuables at full value, gear at " + Math.round(buyback * 100) + "%."}</span></footer>`;
}
