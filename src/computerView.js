// The desktop of the computer in the base: one window at a time with the
// statistics, the state of the base or the black market. The rules live in
// stats.js, base.js and market.js.
import { modules, nextStash, rooms, stashCells } from "./base.js";
import { nextUpgrade } from "./production.js";
import {
  lotOf,
  marketAt,
  marketLeft,
  marketPrice,
  marketRoom,
  marketState,
  nameOf,
  wantedCount,
  wantedPrice,
} from "./market.js";
import { share } from "./stats.js";
import { waitText } from "./cards.js";
import { itemFacts } from "./shop.js";
import { gunIds, itemInfo, items, used } from "./rules.js";
import { progress, ranks } from "./ranks.js";
import { credits } from "./money.js";
import { icon } from "./hud.js";

const n = (value) => value.toLocaleString("en-US");
const glyph = (body) =>
  '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
export const apps = {
  base: {
    name: "Base overview",
    art: glyph('<path d="M24 6 42 16 24 26 6 16z"/><path d="M6 24l18 10 18-10M6 32l18 10 18-10"/>'),
  },
  stats: {
    name: "Statistics",
    art: glyph('<path d="M6 6v36h36"/><path d="M14 34V24M23 34V14M32 34V20M41 34V9" stroke-width="5"/>'),
  },
  market: {
    name: "Black market",
    art: glyph('<path d="M8 18h32l-3 24H11z"/><path d="M16 18c0-14 16-14 16 0"/><path d="M18 27l12 8M30 27l-12 8"/>'),
  },
};
const hours = (s) =>
  s >= 3600 ? Math.floor(s / 3600) + " h " + Math.floor((s % 3600) / 60) + " min" : Math.floor(s / 60) + " min";
const line = (name, value) => "<div><dt>" + name + "</dt><dd>" + value + "</dd></div>";
const tile = (id) => '<span class="bsTile ' + items[id].grade + '" data-product="' + id + '"><i></i></span>';

function statistics(account) {
  const s = account.stats,
    { level, rank } = progress(account.xp);
  const survival = share(s.extracted, s.raids),
    percent = (value) => (value === null ? "–" : value + "%");
  const guns = gunIds
    .map((id) => ({ id, kills: account.kills[id] ?? 0 }))
    .sort((a, b) => b.kills - a.kills);
  const most = Math.max(1, guns[0].kills);
  return (
    '<div class="dkStats"><div class="dkBig">' +
    [
      ["Raids", n(s.raids)],
      ["Survival", percent(survival)],
      ["Kills", n(s.kills)],
      ["Best haul", credits(s.best, true)],
    ]
      .map(([name, value]) => "<div><b>" + value + "</b><span>" + name + "</span></div>")
      .join("") +
    '</div><section><h4>Raids</h4><dl>' +
    line("Extracted", n(s.extracted)) +
    line("Lost", n(s.raids - s.extracted)) +
    line("Extractions in a row", n(s.streak)) +
    line("Longest run", n(s.longest)) +
    line("Containers searched", n(s.searched)) +
    line("Loot carried out", credits(s.hauled)) +
    line("Time in raids", hours(s.seconds)) +
    "</dl></section><section><h4>Combat</h4><dl>" +
    line("Kills per raid", s.raids ? (s.kills / s.raids).toFixed(1) : "–") +
    line("Raiders killed", n(s.raiders)) +
    line("Headshot kills", percent(share(s.heads, s.kills))) +
    line("Accuracy", percent(share(s.hits, s.shots))) +
    "</dl><h4>Team deathmatch</h4><dl>" +
    line("Matches", n(s.matches)) +
    line("Won", percent(share(s.matchWins, s.matches))) +
    line("Kills", n(s.matchKills)) +
    '</dl></section><section><h4>Kills by weapon</h4><div class="dkGuns">' +
    guns
      .map(
        ({ id, kills }) =>
          "<div>" +
          tile(id) +
          "<b>" +
          items[id].name +
          "</b><em>" +
          n(kills) +
          '</em><span class="xpBar"><i style="transform:scaleX(' +
          kills / most +
          ')"></i></span></div>',
      )
      .join("") +
    "</div></section></div><footer>Level " +
    level +
    " · " +
    ranks[rank] +
    " · " +
    n(account.xp) +
    " XP</footer>"
  );
}

// `held` counts an item in the stash, `status` says what a module does and `deal`
// draws something for sale.
function overview(account, { held, status, roomDeal, deal }) {
  const { base } = account,
    offer = nextStash(account),
    cells = stashCells(account);
  const list = {};
  const waiting = base.modules
    .map((id) => id && nextUpgrade(account, id))
    .filter(Boolean);
  for (const { from } of waiting)
    for (const [id, need] of Object.entries(from)) list[id] = (list[id] ?? 0) + need;
  const parts = Object.entries(list);
  return (
    '<div class="dkBase"><section><h4>Rooms</h4><ol class="dkRooms">' +
    rooms
      .map(({ level }, i) => {
        const id = base.modules[i - 1],
          mine = i < base.rooms;
        const state = mine && id && status(id);
        return (
          '<li class="' +
          (mine ? "mine " : "") +
          (state?.state ?? "") +
          '">' +
          (mine ? '<button data-pick="' + (i ? i + 1 : "stash") + '">' : "<div>") +
          "<small>Room " +
          (i + 1) +
          "</small><b>" +
          (!i ? "Stash" : !mine ? icon("lock") + "Level " + level : id ? modules[id].name : "Empty") +
          "</b><span>" +
          (!i
            ? n(used(account.stash)) + " / " + n(cells) + " cells"
            : !mine
              ? i + 1 === marketRoom ? "Opens the market" : "&nbsp;"
              : state
                ? state.note
                : "Choose a module") +
          "</span>" +
          (mine ? "</button>" : "</div>") +
          "</li>"
        );
      })
      .join("") +
    '</ol></section><section><h4>Parts for the next levels</h4>' +
    (parts.length
      ? '<div class="dkParts">' +
        parts
          .map(([id, need]) => {
            const have = held(id);
            return (
              '<div class="' + (have < need ? "short" : "") + '">' + tile(id) + "<b>" + nameOf(id) + "</b><em>" + have + " / " + need + "</em></div>"
            );
          })
          .join("") +
        "</div>"
      : '<p class="bsNote">' + (base.modules.some(Boolean) ? "Every module has its highest level." : "Buy a module in the shop and place it in a room.") + "</p>") +
    '</section><section class="dkDeals">' +
    roomDeal() +
    (offer.state === "done" ? "" : deal(offer, "Stash level " + offer.number, "Basic size " + n(offer.cells) + " cells.", "stash")) +
    "</section></div>"
  );
}

function market(account, now, held) {
  const offers = marketAt(account, now);
  if (!offers)
    return (
      '<div class="dkClosed">' +
      apps.market.art +
      "<b>No connection</b><p>The dealer talks to people with a real base. Buy room " +
      marketRoom +
      " to get in.</p></div>"
    );
  const { wanted, left } = offers,
    have = held(wanted);
  return (
    '<div class="dkMarket"><div class="dkOffers">' +
    offers.items
      .map((id, i) => {
        const state = marketState(account, i, now),
          price = marketPrice(id),
          lot = lotOf(id),
          full = itemInfo(id).price * lot;
        return (
          '<article class="' +
          items[id].grade +
          (state === "sold" ? " sold" : "") +
          '"><small>' +
          (price < full ? "−" + Math.round(100 - (100 * price) / full) + "%" : "Not in the shop") +
          "</small>" +
          tile(id) +
          "<b>" +
          (lot > 1 ? lot + " × " : "") +
          nameOf(id) +
          "</b><p>" +
          (price < full ? itemFacts(id).join("<br>") : items[id].effect ?? "Useful in the base and in missions") +
          "</p><span>" +
          (price < full ? "<s>" + credits(full) + "</s>" : "") +
          "</span>" +
          (state === "sold"
            ? "<button disabled>Sold</button>"
            : state === "full"
              ? "<button disabled>Stash full</button>"
              : '<button class="primary" data-offer="' + i + '"' + (state === "open" ? "" : " disabled") + ">Buy · " + credits(price) + "</button>") +
          "</article>"
        );
      })
      .join("") +
    '</div><div class="dkWanted">' +
    tile(wanted) +
    "<div><small>The dealer is looking for</small><b>" +
    nameOf(wanted) +
    "</b><span>" +
    credits(wantedPrice(wanted)) +
    " each, " +
    credits(itemInfo(wanted).price) +
    " elsewhere · " +
    (wantedCount - left) +
    " of " +
    wantedCount +
    " taken</span></div>" +
    '<button data-wanted' +
    (left && have ? "" : " disabled") +
    ">" +
    (!left ? "Done" : have ? "Sell one · " + have + " in stash" : "None in stash") +
    "</button></div></div><footer><p>New offers in <b data-market-left>" +
    waitText(marketLeft(now)) +
    "</b></p></footer>"
  );
}
const time = (now) =>
  new Date(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export function desktop(account, app, now, tools) {
  const body = {
    base: () => overview(account, tools),
    stats: () => statistics(account),
    market: () => market(account, now, tools.held),
  }[app];
  const locked = account.base.rooms < marketRoom;
  return (
    '<div class="desk" role="dialog" aria-label="Computer"><div class="dkScreen"><div class="dkIcons">' +
    Object.entries(apps)
      .map(
        ([id, { name, art }]) =>
          '<button data-app="' + id + '" aria-pressed="' + (id === app) + '">' + art + "<span>" + name + "</span>" + (id === "market" && locked ? "<em>" + icon("lock") + "</em>" : "") + "</button>",
      )
      .join("") +
    "</div>" +
    (body
      ? '<section class="dkWindow"><header>' + apps[app].art + "<h3>" + apps[app].name + '</h3><button data-app="" title="Close window" aria-label="Close window">✕</button></header><div class="dkBody">' + body() + "</div></section>"
      : '<div class="dkMark">OUTPOST <span>07</span></div>') +
    '<div class="dkBar"><button data-power title="Leave the computer · Esc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M12 3v9M6.5 6.5a8 8 0 1 0 11 0"/></svg>Leave computer</button>' +
    (body ? '<b>' + apps[app].name + "</b>" : "") +
    "<span>" +
    credits(account.credits) +
    '</span><time data-clock>' +
    time(now) +
    "</time></div></div></div>"
  );
}
// Moves the clocks without drawing the window again.
export function tickDesktop(root, now) {
  root.querySelector("[data-clock]").textContent = time(now);
  const left = root.querySelector("[data-market-left]");
  if (left) left.textContent = waitText(marketLeft(now));
}
