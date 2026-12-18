import {
  addStack,
  arms,
  baseId,
  count,
  itemInfo,
  items,
  magazines,
  quickItems,
} from "./rules.js";

export const categories = {
  Weapons: ["kite", "spark", "ak", "summit"],
  Gear: [
    "lightHelmet",
    "helmet",
    "heavyHelmet",
    "basicVest",
    "lightVest",
    "vest",
    "scout",
    "pack",
  ],
  Attachments: ["reflex", "scope", "grip", "angle", "silencer"],
  Supplies: [...quickItems, "repair", ...magazines],
  Valuables: ["coin", "gear", "core"],
};
const catalog = new Set(Object.values(categories).flat());
const money = (n) => n.toLocaleString("en-US") + " cr";

export function offer(account, id) {
  if (!catalog.has(id)) return null;
  const { price } = itemInfo(id);
  const unlocked = account.unlocked.includes(id);
  const cost = unlocked ? price : Math.max(200, price * 4);
  return { price, cost, action: unlocked ? "Buy" : "Unlock" };
}

export function trade(account, id, action) {
  const deal = offer(account, id);
  if (
    !deal ||
    account.inRaid ||
    deal.action !== action ||
    account.credits < deal.cost
  )
    return false;
  if (action === "Unlock") account.unlocked.push(id);
  else addStack(account.stash, id);
  account.credits -= deal.cost;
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
        ? gun.power + " damage · " + gun.capacity + " rounds"
        : data.value
          ? "Resale value " + money(data.value)
          : data.effect;
      return `<article class="stockCard ${data.grade}" data-product="${id}">
      <div class="stockMeta"><span>${locked ? icon("lock") + " Locked" : "Unlocked"}</span>In stash · ${stored}</div>
      <i>${icon(data.icon)}</i>
      <strong>${data.name}</strong><small>${detail}</small>
      <div class="unitPrice">Unit price <b>${money(price)}</b></div>
      <button data-trade="${action}" data-id="${id}" ${account.credits < cost ? "disabled" : ""}>
        ${action} · ${money(cost)}
      </button>
    </article>`;
    })
    .join("");
  return `<div class="storeHead"><h2>SHOP</h2><b>${icon("coin")}${money(account.credits)}</b>
    <button data-act="closeShop">Back</button></div>
    <p>Unlock an item once, then buy copies for your global inventory. The unlock fee is separate.</p>
    <nav>${Object.keys(categories)
      .map(
        (name) =>
          `<button data-category="${name}" aria-pressed="${category === name}">${name}</button>`,
      )
      .join("")}</nav>
    <div class="stockGrid">${cards}</div>
    <footer><span role="status">${message || "Sell valuables in Global inventory to earn credits."}</span>
    <button data-act="openStorage">${icon("pack")} Global inventory</button></footer>`;
}
