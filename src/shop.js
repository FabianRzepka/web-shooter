import { fullDamageRange } from "./flight.js";
import { credits } from "./money.js";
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
export const unlockFee = (price) => Math.max(5000, Math.round(price * 1.5));

export function offer(account, id) {
  if (!catalog.has(id)) return null;
  const { price } = itemInfo(id);
  const unlocked = id === "goldKey" || account.unlocked.includes(id);
  const cost = unlocked ? price : unlockFee(price);
  return { price, cost, action: unlocked ? "Buy" : "Unlock" };
}

export function trade(account, id, action, quantity = 1) {
  const deal = offer(account, id);
  const n = action === "Buy" ? quantity : 1;
  if (
    !deal ||
    account.inRaid ||
    deal.action !== action ||
    !batches(id).includes(n) ||
    account.credits < deal.cost * n
  )
    return false;
  if (action === "Unlock") account.unlocked.push(id);
  else for (let i = 0; i < n; i++) addStack(account.stash, id);
  account.credits -= deal.cost * n;
  return true;
}

export function shopView(account, category, icon, message) {
  const cards = categories[category]
    .map((id) => {
      const data = items[id],
        gun = arms[data.gun];
      const { price, cost, action } = offer(account, id);
      const locked = action === "Unlock";
      const stored = account.stash.reduce(
        (n, item) => n + (baseId(item) === id ? count(item) : 0),
        0,
      );
      const detail = gun
        ? `${gun.power} damage · ${gun.capacity} rounds<br>${gun.rpm} RPM · Full damage to ${fullDamageRange(data.gun)} m`
        : data.value
          ? "Resale value " + money(data.value)
          : data.effect;
      return `<article class="stockCard ${data.grade}" data-product="${id}">
      <div class="stockMeta"><span>${locked ? icon("lock") + " Locked" : "Unlocked"}</span>In stash · ${stored}</div>
      <i>${icon(data.icon)}</i>
      <strong>${data.name}</strong><small>${detail}</small>
      <div class="unitPrice">Unit price <b>${money(price)}</b></div>
      ${
        locked
          ? `<button data-trade="${action}" data-id="${id}" ${account.credits < cost ? "disabled" : ""}>
        ${action} · ${money(cost)}
      </button>`
          : `<div class="batch">${batches(id)
              .map(
                (n) =>
                  `<button data-trade="Buy" data-id="${id}" data-qty="${n}" ${account.credits < cost * n ? "disabled" : ""}>${batches(id).length > 1 ? `<span>Buy ×${n}</span><em>${money(cost * n)}</em>` : "Buy · " + money(cost)}</button>`,
              )
              .join("")}</div>`
      }
    </article>`;
    })
    .join("");
  return `<div class="storeHead"><h2>SHOP</h2><b title="${money(account.credits)}">${icon("coin")}${credits(account.credits, true)}</b>
    <button data-act="closeShop">Back</button></div>
    <p>Unlock an item once, then buy copies for your global inventory. The unlock fee is separate.</p>
    <nav>${Object.keys(categories)
      .map(
        (name) =>
          `<button data-category="${name}" aria-pressed="${category === name}">${name}</button>`,
      )
      .join("")}</nav>
    <div class="stockGrid">${cards}</div>
    <footer><span role="status">${message || "Sell loot in Global inventory: valuables at full value, gear at " + Math.round(buyback * 100) + "%."}</span>
    <button data-act="openStorage">${icon("pack")} Global inventory</button></footer>`;
}
