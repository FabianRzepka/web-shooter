import { fullDamageRange } from "./flight.js";
import { credits } from "./money.js";
import { progress } from "./ranks.js";
import { itemLevel } from "./unlocks.js";
import { caseLimit, caseOffer, cases, held, store } from "./cases.js";
import { moduleOffer, modules, stashFits } from "./base.js";
import {
  arms,
  itemInfo,
  items,
  allMagazines,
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
    "zoomScope",
    "grip",
    "angle",
    "silencer",
    "phantom",
    "comp",
    "lightStock",
    "heavyStock",
    "quickBolt",
  ],
  // Grenades lie only in raids.
  Supplies: [...quickItems.filter((id) => id !== "frag"), "repair", ...allMagazines],
  // Microchips lie in every raid, so the shop sells none.
  Valuables: ["goldKey", "coin", "core"],
};
// Modules of the base are not items, so they have their own shelf.
export const shelves = [...Object.keys(categories), "Base"];
const catalog = new Set(Object.values(categories).flat());
const money = (n) => credits(n);
// Stackable supplies can be bought in batches. Everything else comes one at a time.
export const batches = (id) => (items[id]?.stackBase ? [1, 5, 10] : [1]);

// Items bought with the old unlock fee stay open below their level.
export function offer(account, id) {
  if (!catalog.has(id)) return null;
  const level = itemLevel(id);
  return {
    price: itemInfo(id).price,
    level,
    open: account.unlocked.includes(id) || progress(account.xp).level >= level,
  };
}

export function trade(account, id, quantity = 1) {
  const deal = offer(account, id);
  if (
    !deal?.open ||
    account.inRaid ||
    !batches(id).includes(quantity) ||
    account.credits < deal.price * quantity ||
    !stashFits(account, ...Array(quantity).fill(id))
  )
    return false;
  for (let i = 0; i < quantity; i++) store(account, id);
  account.credits -= deal.price * quantity;
  return true;
}

// What an item does, in short lines.
export function itemFacts(id) {
  const data = items[id],
    gun = arms[data.gun];
  return gun
    ? [
        `${gun.power} damage · ${gun.capacity} rounds`,
        `${gun.rpm} RPM · Full damage to ${fullDamageRange(data.gun)} m`,
      ]
    : [data.effect ?? "Resale value " + money(data.value)];
}

function moduleCards(account) {
  return Object.entries(modules)
    .map(([id, { name, text }]) => {
      const { price, state } = moduleOffer(account, id);
      const mine = state === "placed" || state === "owned";
      const label = {
        placed: "In room " + (account.base.modules.indexOf(id) + 2),
        owned: "Place in base",
        room: "Buy a room first",
      }[state];
      return `<article class="stockCard moduleCard" data-look="module:${id}">
      <div class="stockMeta">${mine ? "Yours" : "Module"}</div>
      <i></i>
      <strong>${name}</strong><small>${text}</small>
      <div class="unitPrice">${mine ? "Bought" : `Price <b>${money(price)}</b>`}</div>
      ${
        label
          ? `<button data-site="${id}">${label}</button>`
          : `<button data-trade="Buy" data-build="${id}" ${state === "open" ? "" : "disabled"}>Buy · ${money(price)}</button>`
      }
    </article>`;
    })
    .join("");
}

function caseCards(account) {
  return Object.keys(cases)
    .map((kind) => {
      const { name, text, item, cells } = cases[kind],
        takes = items[item].width * items[item].height,
        { owned, level, price, from, state } = caseOffer(account, kind);
      const parts = Object.entries(from)
        .map(([id, n]) => `${items[id].name} ${Math.min(n, held(account, id))}/${n}`)
        .join(", ");
      const label = {
        owned: "You have both",
        level: "Unlocks at level " + level,
        items: "Not enough parts",
        credits: "Buy · " + money(price),
        full: "Stash full. Free " + takes + " cells",
        open: "Buy · " + money(price),
      }[state];
      return `<article class="stockCard moduleCard${state === "level" ? " locked" : ""}" data-product="${item}">
      <div class="stockMeta"><span>Stash case</span>Yours · ${owned} of ${caseLimit}</div>
      <i></i>
      <strong>${name}</strong><small>${text}.<br>Holds ${cells} cells, takes ${takes} in the stash</small>
      <div class="unitPrice">${state === "owned" ? "Bought" : `Needs <b>${parts}</b>`}</div>
      <button data-trade="Buy" data-case="${kind}" ${state === "open" ? "" : "disabled"}>${label}</button>
    </article>`;
    })
    .join("");
}
export function shopView(account, category, icon, message) {
  const cards = category === "Base" ? caseCards(account) + moduleCards(account) : categories[category]
    .map((id) => {
      const data = items[id];
      const fits = Object.fromEntries(
        batches(id).map((n) => [n, stashFits(account, ...Array(n).fill(id))]),
      );
      const { price, level, open } = offer(account, id);
      const stored = held(account, id);
      const detail = itemFacts(id).join("<br>");
      return `<article class="stockCard ${data.grade}${open ? "" : " locked"}" data-product="${id}">
      <div class="stockMeta"><span>${open ? "" : icon("lock") + " Level " + level}</span>In stash · ${stored}</div>
      <i>${icon(data.icon)}</i>
      <strong>${data.name}</strong><small>${detail}</small>
      <div class="unitPrice">Unit price <b>${money(price)}</b></div>
      ${
        !open
          ? `<button disabled>Unlocks at level ${level}</button>`
          : !fits[1]
          ? `<button disabled>Stash full</button>`
          : `<div class="batch">${batches(id)
              .map(
                (n) =>
                  `<button data-trade="Buy" data-id="${id}" data-qty="${n}" ${account.credits < price * n || !fits[n] ? "disabled" : ""}>${batches(id).length > 1 ? `<span>Buy ×${n}</span><em>${money(price * n)}</em>` : "Buy · " + money(price)}</button>`,
              )
              .join("")}</div>`
      }
    </article>`;
    })
    .join("");
  return `<div class="storeHead"><h2>SHOP</h2><p>New items go on sale as you level up. Found gear works at any level.</p></div>
    <nav>${shelves
      .map(
        (name) =>
          `<button data-category="${name}" aria-pressed="${category === name}">${name}</button>`,
      )
      .join("")}</nav>
    <div class="stockGrid">${cards}</div>
    <footer><span role="status">${message || (category === "Base" ? "One module per room. A module keeps its level when you move it." : "Sell loot in the Stash: valuables at full value, gear at " + Math.round(buyback * 100) + "%.")}</span></footer>`;
}
