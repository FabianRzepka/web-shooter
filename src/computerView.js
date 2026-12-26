// The computer of the base: tabs with the
// statistics, the state of the base or the black market. The rules live in
// stats.js, base.js and market.js.
import { moduleLevel, modules, rooms, stashCells, stashLevels } from "./base.js";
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
import { decor, decorState } from "./decor.js";
import { nextVault, rentLeft, rentPrice, rentState, vaultLevels } from "./vault.js";
import { waitText } from "./cards.js";
import { itemFacts } from "./shop.js";
import { gunIds, height, itemInfo, items, markOf, used, width } from "./rules.js";
import { layout } from "./profile.js";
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
  vault: {
    name: "Safe case",
    art: glyph('<path d="M6 16h36v24H6z"/><path d="M17 16V9h14v7M24 24v8"/>'),
  },
  decor: {
    name: "Decorations",
    art: glyph('<path d="M14 6h20v12a10 10 0 0 1-20 0zM14 10H6c0 8 3 11 8 11M34 10h8c0 8-3 11-8 11M24 28v8M14 42h20M18 36h12v6H18z"/>'),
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

// `held` counts an item in the stash, `status` says what a module does, `roomDeal`
// and `baseDeal` draw what is for sale.
function overview(account, { held, status, roomDeal, baseDeal, pips }) {
  const { base } = account,
    cells = stashCells(account);
  const waiting = base.modules
    .map((id, i) => ({ id, room: i + 2, next: id && nextUpgrade(account, id) }))
    .filter(({ next }) => next);
  const better = stashLevels[base.stash];
  return (
    '<div class="dkBase"><section><div class="bsLevel"><b>Base level ' +
    base.stash +
    "</b><span>of " +
    stashLevels.length +
    "</span>" +
    pips(base.stash, stashLevels.length) +
    '</div><p class="dkLook">Bunker look: <b>' +
    stashLevels[base.stash - 1].look +
    "</b>" +
    (better ? " · Base level " + (base.stash + 1) + ": " + better.look : "") +
    '</p><h4>Rooms</h4><ol class="dkRooms">' +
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
          "</b>" +
          (mine && id && !modules[id].cards ? pips(moduleLevel(account, id), 3) : "") +
          "<span>" +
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
    '</ol></section><section><h4>Module upgrades</h4><p class="dkHint">Bring these parts from raids. An upgrade makes a module faster and adds a place in its queue.</p>' +
    (waiting.length
      ? '<div class="dkParts">' +
        waiting
          .map(
            ({ id, room, next }) =>
              '<button data-pick="' +
              room +
              '" class="' +
              (next.state === "open" ? "open" : "") +
              '"><b>' +
              modules[id].name +
              "</b><span>Level " +
              (next.level - 1) +
              " to " +
              next.level +
              "</span><ul>" +
              Object.entries(next.from)
                .map(([part, need]) => {
                  const have = held(part);
                  return (
                    '<li class="' + (have < need ? "short" : "") + '">' + tile(part) + "<span>" + nameOf(part) + "</span><em>" + Math.min(have, need) + " / " + need + "</em></li>"
                  );
                })
                .join("") +
              "</ul><small>" +
              (next.state === "building" ? "Builders at work" : (next.state === "open" ? "Ready to upgrade · " : "") + credits(next.price)) +
              "</small></button>",
          )
          .join("") +
        "</div>"
      : '<p class="bsNote">' + (base.modules.some(Boolean) ? "Every module has its highest level." : "Buy a module in the shop and place it in a room.") + "</p>") +
    '</section><section class="dkDeals">' +
    baseDeal() +
    roomDeal() +
    "</section></div>"
  );
}

const partList = (from, held) =>
  '<div class="dkParts"><ul>' +
  Object.entries(from)
    .map(([id, need]) => {
      const have = held(id);
      return '<li class="' + (have < need ? "short" : "") + '">' + tile(id) + "<span>" + nameOf(id) + "</span><em>" + Math.min(have, need) + " / " + need + "</em></li>";
    })
    .join("") +
  "</ul></div>";
// The safe case: its cells now and after the upgrade.
function safeCase(account, held, pips, time) {
  const left = rentLeft(account, time),
    state = rentState(account, time);
  const next = nextVault(account),
    now = account.base.vault,
    inside = account.kit.vault ?? [];
  const cells = ([w, h], list = []) => {
    const slots = layout(list, w * h, account.kit.vaultMarks, null, w);
    return (
      '<div class="dkCells" style="--w:' + w + '">' +
      slots
        .map((i, k) => {
          if (i < 0) return '<span class="bsTile empty"></span>';
          if (slots.indexOf(i) !== k) return "";
          const mark = markOf(list[i], slots.turned.has(i));
          return tile(list[i]).replace("<span ", '<span style="grid-column:span ' + width(mark) + ";grid-row:span " + height(mark) + '" ');
        })
        .join("") +
      "</div>"
    );
  };
  const size = ([w, h]) => w + " × " + h;
  return (
    '<div class="dkVault"><section><h4>Your case</h4>' +
    cells(vaultLevels[now - 1].shape, inside) +
    '<div class="bsLevel"><b>Level ' + now + "</b><span>" + size(vaultLevels[now - 1].shape) + "</span>" + pips(now, vaultLevels.length) + "</div>" +
    '<div class="dkRent"><span>' + (left ? "Paid for <b data-rent-left>" + waitText(left) + "</b>" : "<b>Not rented</b>") + "</span>" +
    (state === "paid"
      ? "<button disabled>Paid ahead</button>"
      : '<button class="primary" data-rent' + (state === "open" ? "" : " disabled") + ">" + (left ? "Add a day" : "Rent for a day") + " · " + credits(rentPrice) + "</button>") +
    "</div><ul><li>The rent is the same for every size. If it runs out in a raid, the case still works until the raid ends.</li><li>What lies in the case survives death.</li><li>It takes anything that fits in its cells. A graphics card needs two of them. Press R to rotate an item.</li><li>Putting something in takes 5 seconds in a raid. Closing the inventory stops it.</li><li>A key or a card in the case opens its door as usual.</li><li>Things stay in the case as long as it is rented. Then they go to the stash.</li></ul></section>" +
    (next
      ? '<section class="bsDeal"><h4>Level ' + next.number + " · " + size(next.shape) + "</h4>" +
        cells(next.shape) +
        partList(next.from, held) +
        (next.state === "level"
          ? "<button disabled>" + icon("lock") + "Opens at level " + next.level + " · " + credits(next.price) + "</button>"
          : '<button class="primary" data-vault-up' + (next.state === "open" ? "" : " disabled") + ">Upgrade · " + credits(next.price) + "</button>") +
        "</section>"
      : '<p class="bsNote">The case has its full size.</p>') +
    "</div>"
  );
}
function decorations(account, held) {
  return (
    '<p class="dkHint">They stand in the hall beside your rooms and take no place for a module.</p><div class="dkOffers dkDecor">' +
    Object.entries(decor)
      .map(([id, { name, text, level, price, from }]) => {
        const state = decorState(account, id);
        return (
          '<article class="violet" data-look="decor:' + id + '"><i></i><b>' + name + '</b><p class="bonus">' + text + "</p>" +
          (state === "owned" ? "" : partList(from, held)) +
          (state === "owned"
            ? "<button disabled>" + icon("check") + "In your base</button>"
            : state === "level"
              ? "<button disabled>" + icon("lock") + "Level " + level + " · " + credits(price) + "</button>"
              : '<button class="primary" data-decor="' + id + '"' + (state === "open" ? "" : " disabled") + ">Buy · " + credits(price) + "</button>") +
          "</article>"
        );
      })
      .join("") +
    "</div>"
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
    '<div class="dkMarket"><div class="dkOffers" style="--n:' + offers.items.length + '">' +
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
    waitText(marketLeft(account, now)) +
    "</b></p></footer>"
  );
}
const time = (now) =>
  new Date(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export function desktop(account, app, now, tools) {
  const body = {
    base: () => overview(account, tools),
    stats: () => statistics(account),
    vault: () => safeCase(account, tools.held, tools.pips, now),
    decor: () => decorations(account, tools.held),
    market: () => market(account, now, tools.held),
  }[app];
  const locked = account.base.rooms < marketRoom;
  return (
    '<div class="desk" role="dialog" aria-label="Computer"><div class="dkScreen"><header class="dkTabs"><div role="tablist">' +
    Object.entries(apps)
      .map(
        ([id, { name, art }]) =>
          '<button role="tab" data-app="' + id + '" aria-selected="' + (id === app) + '">' + art + name + (id === "market" && locked ? icon("lock") : "") + "</button>",
      )
      .join("") +
    "</div><span>" +
    credits(account.credits) +
    "</span><time data-clock>" +
    time(now) +
    '</time><button data-power title="Leave the computer · Esc" aria-label="Leave the computer">✕</button></header><div class="dkBody" role="tabpanel" aria-label="' +
    apps[app].name +
    '">' +
    body() +
    "</div></div></div>"
  );
}
// Moves the clocks without drawing the window again.
export function tickDesktop(root, now, account) {
  const rent = root.querySelector("[data-rent-left]");
  if (rent) rent.textContent = waitText(rentLeft(account, now));
  root.querySelector("[data-clock]").textContent = time(now);
  const left = root.querySelector("[data-market-left]");
  if (left) left.textContent = waitText(marketLeft(account, now));
}
