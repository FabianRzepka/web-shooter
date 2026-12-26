// The briefing before a raid: the bar with what the kit lacks, the panel that
// fills one gap and the kit cards. ready.js holds the rules.
import { checksOf, choices, enough } from "./ready.js";
import { issuePicker, sourceText } from "./issue.js";
import { credits } from "./money.js";
import { items, roundsIn } from "./rules.js";

const pictures = { gun: "gun0", mags: "ammo" };
// `open` is the check whose panel is open. The kit of a card is only shown.
export const checkBar = (p, icon, open = null, lent = false) =>
  checksOf(p)
    .map(
      ({ id, name, state, text }) =>
        `<button data-check="${id}" class="${state}" ${lent ? "disabled" : `aria-expanded="${open === id}"`} aria-label="${name}: ${text}">` +
        `<i>${icon(pictures[id] ?? id)}</i><span>${name}<small>${text}</small></span></button>`,
    )
    .join("");

// "3 magazines from the stash, 2 items bought" on the button that fills gaps.
export function fillLabel({ taken, bought, cost }) {
  if (!taken && !bought) return "";
  return "Fill gaps<small>" + (cost ? credits(cost) : "Free · from your stash") + (cost && taken ? " + stash" : "") + "</small>";
}

const about = {
  gun: "A rifle makes the raid much easier than a pistol.",
  helmet: "It softens headshots.",
  vest: "Its plates stop the first hits to the body.",
  mags: `${enough.mags} spare magazines for the main gun are a good start.`,
  med: "Heals wounds during the raid.",
  bandage: "Stops bleeding.",
};
export function choicePanel(account, p, id) {
  const { name, text } = checksOf(p).find((c) => c.id === id),
    list = choices(account, p, id).slice(0, 12);
  const row = ({ item, from, n, price }) => {
    const data = items[item],
      short = from === "shop" && account.credits < price;
    const detail = data.gun != null || !data.durability ? data.effect ?? "" : data.durability + "% durability";
    return (
      `<button data-take="${item}" data-from="${from}" class="choice ${from}"${short ? " disabled" : ""}>` +
      `<span class="choiceArt ${data.grade}" data-product="${item}"><i></i></span>` +
      `<span>${data.name.split(" •")[0]}<small>${data.magBase ? roundsIn(item) + " rounds" : detail}</small></span>` +
      `<b>${from === "stash" ? "Take" : "Buy"}<small>${from === "stash" ? "In stash ×" + n : short ? "Need " + credits(price) : credits(price)}</small></b></button>`
    );
  };
  return (
    `<header><strong>${name}</strong><em>${text}</em><button data-shut aria-label="Close">×</button></header><p>${about[id]}</p>` +
    (list.length
      ? `<div>${list.map(row).join("")}</div>`
      : `<p class="nothing">${id === "mags" ? "Take a gun first." : "Nothing in your stash, and the shop opens this at a higher level."}</p>`)
  );
}

// `asked` is a card that is not there: the line then tells how to get it.
export const cardsPage = (account, chosen, asked) =>
  `<div id="kits" role="group" aria-label="Kit card for this raid">${issuePicker(account, chosen)}</div>` +
  `<p id="risk" aria-live="polite">${
    asked
      ? sourceText(asked)
      : chosen
        ? "<b>Your own gear stays home.</b> The gun and gear go back after the raid. Loot and supplies you extract with are yours."
        : "No card is ready. You go with your own gear."
  }</p>`;
