// The Base tab: labels and floors over the picture of the bunker, and a panel
// for the chosen room. The rules live in base.js and production.js, the picture in
// baseScene.js.
import {
  busy,
  buyRoom,
  buyStash,
  cashRig,
  moduleLevel,
  moduleLimit,
  moduleOffer,
  modules,
  nextRoom,
  nextStash,
  placeModule,
  rigHours,
  rigRates,
  rigState,
  roomCells,
  rooms,
  stashCells,
  stashLevels,
} from "./base.js";
import {
  choices,
  installCard,
  jobsOf,
  levelSpeed,
  nextUpgrade,
  places,
  startJob,
  takeJob,
  upgradeModule,
} from "./production.js";
import { desktop, tickDesktop } from "./computerView.js";
import { buyMarket, marketAt, marketLeft, marketOpen, marketRoom, nameOf as goodsName, sellWanted } from "./market.js";
import { waitText } from "./cards.js";
import { contacts, storyById } from "./missions.js";
import { roomCentre } from "./baseScene.js";
import { baseId, count, items, used } from "./rules.js";
import { credits } from "./money.js";
import { icon } from "./hud.js";

const n = (value) => value.toLocaleString("en-US");
const floor = 2.42;
let picked = "computer",
  // The window on the desktop: null while the computer is off, "" with none open.
  app = null;
// 3:20 below an hour, 1 h 5 min above.
export function clock(ms) {
  const s = Math.ceil(ms / 1000),
    m = Math.ceil(s / 60);
  return s < 3600
    ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")
    : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "");
}
const minutesOf = (ms) => (ms % 60000 ? clock(ms) : ms / 60000 + " min");
const nameOf = (id) => items[id].name.split(" •")[0];
// "2 × Medkit" for a list of equal items.
const madeText = (out) => (out.length > 1 ? out.length + " × " : "") + nameOf(out[0]);

// `scene` draws the bunker, `changed` saves and plays a sound, `openStash`
// leads to the Stash tab, `openShop` to the modules in the shop, `paint` fills item pictures and `reveal` shows what
// was in a crate.
export function showBase(root, account, { scene, changed, openStash, openShop, paint, reveal }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let fresh = null,
    choosing = false;
  const roomOf = (id) => (typeof id === "number" ? id : 1);
  const moduleIn = (room) => account.base.modules[room - 2];
  if (roomOf(picked) > account.base.rooms + 1) picked = "computer";

  // The free part of the window, beside or above the panel.
  function place() {
    const box = root.getBoundingClientRect(),
      panel = root.querySelector(".bsPanel").getBoundingClientRect();
    const beside = panel.left > box.left + box.width / 3;
    const w = beside ? panel.left - box.left : box.width,
      h = beside ? box.height : panel.top - box.top;
    const unit = Math.min(w / 19.4, h / 13);
    scene.prepare(account.base, {
      height: innerHeight / unit,
      aspect: innerWidth / innerHeight,
      x: (box.left + w / 2) / innerWidth,
      y: (box.top + h * 0.515) / innerHeight,
    });
    const next = root.querySelector(".bsNext")?.getBoundingClientRect();
    const at = (x, y, z) => {
      const [u, v] = scene.project(x, y, z);
      return [u * innerWidth - box.left, v * innerHeight - box.top];
    };
    for (const holder of root.querySelectorAll("[data-place]")) {
      const [x, , z] = roomCentre(+holder.dataset.place);
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => at(x + a * floor, 0.1, z + b * floor));
      const left = Math.min(...corners.map(([u]) => u)),
        top = Math.min(...corners.map(([, v]) => v)),
        wide = Math.max(...corners.map(([u]) => u)) - left,
        high = Math.max(...corners.map(([, v]) => v)) - top;
      const spot = holder.querySelector(".bsFloor");
      spot.style.cssText = `left:${left}px;top:${top}px;width:${wide}px;height:${high}px;clip-path:polygon(${corners.map(([u, v]) => `${u - left}px ${v - top}px`).join()})`;
      holder
        .querySelector("path")
        .setAttribute("d", "M" + corners.map((c) => c.join(" ")).join("L") + "Z");
      for (const label of holder.querySelectorAll(".bsLabel")) {
        const [dx, y, dz] = label.dataset.at.split(" ").map(Number);
        const [u, v] = at(x + dx, y, z + dz);
        // The box with the next level may reach over the last room.
        const half = label.offsetWidth / 2 + 8;
        const covered =
          next && v + label.offsetHeight / 2 > next.top - box.top && u + half > next.left - box.left && u < next.right - box.left;
        label.style.left = (covered ? next.left - box.left - half : u) + "px";
        label.style.top = v + "px";
      }
    }
  }

  // `share` draws a bar for running work, `raise` marks a module that can go up a level.
  const label = (pick, at, title, note, extra = "", { share, raise } = {}) =>
    '<button class="bsLabel ' +
    extra +
    '" data-pick="' +
    pick +
    '" data-at="' +
    at +
    '" aria-pressed="' +
    (String(picked) === String(pick)) +
    '"><b>' +
    title +
    "</b><small>" +
    note +
    "</small>" +
    (share === undefined ? "" : '<span class="xpBar"><i style="transform:scaleX(' + share + ')"></i></span>') +
    (raise ? "<em>Upgrade ready</em>" : "") +
    "</button>";
  // What a module does right now, on its label: ready, work, idle or stuck.
  const ready = (id) => jobsOf(account, id, Date.now()).some((job) => job.ready);
  function statusOf(id) {
    const now = Date.now();
    if (id === "rig") {
      const { rate, earned, limit, left } = rigState(account, now);
      return !rate
        ? { state: "stuck", note: "No graphics card" }
        : left
          ? { state: "work", note: "+" + credits(earned), share: earned / limit }
          : { state: "ready", note: "Full · " + credits(earned) };
    }
    if (ready(id)) return { state: "ready", note: id === "crate" ? "Ready to open" : "Ready to collect" };
    const job = jobsOf(account, id, now).find((x) => x.active);
    return job
      ? { state: "work", note: clock(job.left) + " left", share: jobShare(job) }
      : { state: "idle", note: "Idle" };
  }
  function moduleLabel(number, id) {
    const status = statusOf(id);
    return label(number, "0 3.25 -0.6", modules[id].name, status.note, status.state, {
      share: status.share,
      raise: nextUpgrade(account, id)?.state === "open",
    });
  }
  function room(number) {
    const { rooms: owned } = account.base,
      next = nextRoom(account);
    const state = number <= owned ? "mine" : number === owned + 1 ? "next" : "later";
    const id = moduleIn(number);
    return (
      '<div data-place="' +
      number +
      '" class="bsRoom ' +
      state +
      (roomOf(picked) === number ? " picked" : "") +
      (fresh === number ? " fresh" : "") +
      '"><button class="bsFloor" tabindex="-1" aria-hidden="true" data-pick="' +
      (number === 1 ? "computer" : number) +
      '"' +
      (state === "later" ? " disabled" : "") +
      '></button><svg aria-hidden="true"><path/></svg>' +
      (number === 1
        ? label("stash", "-1 3 -1.4", "Stash", used(account.stash) + " of " + stashCells(account) + " cells") +
          label("computer", "1.9 2.6 0.6", "Computer", marketOpen(account) ? "Market · " + waitText(marketLeft(Date.now())) : "Turn on", "mint")
        : state === "mine"
          ? id
            ? moduleLabel(number, id)
            : label(number, "0 1.5 0", "Empty room", "Choose a module", "gold")
          : state === "next"
            ? label(
                number,
                "0 0 0",
                next.state === "level" ? icon("lock") + "Level " + next.level : "+ New room",
                credits(next.price),
                "lot" + (next.state === "level" ? "" : " gold"),
              )
            : '<span class="bsLabel lot" data-at="0 0 0"><b>' +
              icon("lock") +
              "Level " +
              rooms[number - 1].level +
              "</b></span>") +
      "</div>"
    );
  }

  // One thing for sale with the reason why it cannot be bought yet.
  const deal = (offer, title, note, act) =>
    '<section class="bsDeal"><h4>' +
    title +
    "</h4><p>" +
    note +
    "</p>" +
    (offer.state === "level"
      ? '<button disabled>' + icon("lock") + "Opens at level " + offer.level + "</button>"
      : '<button class="primary" data-buy="' +
        act +
        '"' +
        (offer.state === "open" ? "" : " disabled") +
        ">Buy · " +
        credits(offer.price) +
        "</button>") +
    (offer.state === "credits"
      ? '<p class="bsMissing">' + credits(offer.price - account.credits) + " missing</p>"
      : "") +
    "</section>";
  const roomDeal = () => {
    const offer = nextRoom(account);
    return offer.state === "done"
      ? '<p class="bsNote">All six rooms are yours.</p>'
      : deal(offer, "Room " + offer.number, "Space for one more module" + (offer.number === marketRoom ? ", the black market" : "") + " and " + roomCells + " more stash cells.", "room");
  };
  function computer() {
    const { rooms: owned } = account.base;
    return (
      '<h3>Computer</h3><p>Statistics, the state of the base and the black market.</p><button class="primary" data-app="base">Turn on</button>' +
      '<ol class="bsRooms">' +
      rooms
        .map(({ level, price }, i) => {
          const id = moduleIn(i + 1);
          return (
            '<li class="' +
            (i < owned ? "mine" : "") +
            '"><b>Room ' +
            (i + 1) +
            "</b><span>" +
            (i === 0
              ? "Stash and computer"
              : i < owned
                ? id
                  ? modules[id].name
                  : "Empty"
                : "Level " + level + " · " + credits(price)) +
            "</span></li>"
          );
        })
        .join("") +
      "</ol>" +
      roomDeal()
    );
  }
  function stash() {
    const cells = stashCells(account),
      full = used(account.stash),
      offer = nextStash(account);
    return (
      "<h3>Stash</h3><p>Level " +
      account.base.stash +
      " of " +
      stashLevels.length +
      '</p><div class="msGoal"><span>Cells in use<em>' +
      n(full) +
      " / " +
      n(cells) +
      '</em></span><span class="xpBar"><i style="transform:scaleX(' +
      Math.min(1, full / cells) +
      ')"></i></span></div><button data-stash>Open stash</button>' +
      (offer.state === "done"
        ? '<p class="bsNote">The stash has its full size.</p>'
        : deal(
            offer,
            n(offer.cells) + " cells",
            offer.cells > cells
              ? n(offer.cells - stashLevels[account.base.stash - 1].cells) + " more than now."
              : "You already have this much space.",
            "stash",
          )) +
      '<p class="bsNote">Raid loot that does not fit stays in your backpack.</p>'
    );
  }
  // A gun with attachments shows its plain picture.
  const tile = (id) =>
    '<span class="bsTile ' + items[id].grade + '" data-product="' + (items[id].gun == null ? id : (items[id].base ?? id)) + '"><i></i></span>';
  const held = (id) =>
    account.stash.reduce((sum, x) => sum + (baseId(x) === id ? count(x) : 0), 0);
  const needs = (from) =>
    Object.entries(from)
      .map(([id, need]) => {
        const have = held(id);
        return (
          '<span class="' + (have < need ? "short" : "") + '">' + nameOf(id) + " " + Math.min(have, need) + "/" + need + "</span>"
        );
      })
      .join("");
  function queue(id) {
    const jobs = jobsOf(account, id, Date.now()),
      free = places(account, id) - jobs.length;
    return (
      '<div class="bsQueue">' +
      jobs
        .map((job, i) => {
          const crate = id === "crate";
          return (
            '<div class="' +
            (job.ready ? "ready" : "") +
            '">' +
            tile(jobTile(id, job)) +
            "<b>" +
            madeOf(id, job) +
            '</b><small data-job="' +
            i +
            '">' +
            jobText(id, job) +
            "</small>" +
            (job.ready
              ? '<button class="primary" data-take="' + i + '">' + (crate ? "Open crate" : "Collect") + "</button>"
              : '<span class="xpBar"><i style="transform:scaleX(' + jobShare(job) + ')"></i></span>') +
            "</div>"
          );
        })
        .join("") +
      Array(Math.max(0, free)).fill('<div class="free">Free place</div>').join("") +
      "</div>"
    );
  }
  const jobShare = (job) => (job.ready || job.active ? 1 - job.left / job.time : 0);
  const jobTile = (id, job) => (id === "crate" || !job.out.length ? job.key : job.out[0]);
  const madeOf = (id, { key, out, xp }) =>
    id === "crate" ? nameOf(key) : xp ? nameOf(key) + " · " + xp + " XP" : madeText(out);
  const jobText = (id, job) =>
    job.ready
      ? id === "crate" ? "Ready to open" : "Ready"
      : job.active
        ? clock(job.left) + " left"
        : "Waiting · " + minutesOf(job.time);
  // Everything the module can start.
  function menu(id) {
    const list = choices(account, id);
    if (!list.length)
      return '<p class="bsNote">Nothing to do. Put damaged vests and helmets or spare guns in the stash.</p>';
    const crate = id === "crate";
    return (
      "<h4>" +
      ({ crate: "Crates", armor: "Repair and strip", decoder: "Decode" }[id] ?? "Make") +
      (places(account, id) > account.base.jobs[id].length ? "" : "<em>Queue full</em>") +
      '</h4><div class="bsMenu">' +
      list
        .map(({ key, out, from, price, level, time, state, mission, xp, strip }) => {
          const verb = strip ? "Strip" : id === "armor" ? "Repair" : crate ? "Unlock" : xp ? "Decode" : "Make";
          const shown = out?.[0] ?? key,
            closed = state === "level" || state === "mission";
          return (
            '<div class="' +
            (closed ? "locked" : "") +
            '">' +
            tile(id === "armor" ? key : shown) +
            "<b>" +
            (id === "armor" ? items[key].name : crate ? nameOf(key) : madeOf(id, { key, out, xp })) +
            '</b><small>' +
            (closed
              ? icon("lock") +
                (mission && state === "mission"
                  ? contacts[storyById.get(mission).contact].name + ": " + storyById.get(mission).title
                  : "Module level " + level)
              : (strip
                  ? "<span>" + out.filter((x) => x === "weaponParts").length + " × Weapon parts</span>" + (out.at(-1) === "weaponParts" ? "" : "<span>+ attachments</span>")
                  : id === "armor" ? "" : crate ? "<span>" + held(key) + " in stash</span>" : needs(from)) +
                (price ? '<span class="' + (state === "credits" ? "short" : "") + '">' + credits(price) + "</span>" : "") +
                "<span>" + minutesOf(time) + "</span>") +
            "</small>" +
            (closed
              ? ""
              : '<button data-start="' +
                key +
                '"' +
                (state === "open" ? "" : " disabled") +
                ' aria-label="' + verb + " " + nameOf(id === "armor" ? key : shown) + '">' +
                verb +
                "</button>") +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  // The next level of a module, in its own box beside the list.
  function upgrade(id) {
    const next = nextUpgrade(account, id);
    if (!next) return "";
    const recipes = ["workshop", "production"].includes(id)
      ? choices(account, id).filter((x) => x.level === next.level).length
      : 0;
    const gains = [
      "+1 queue place",
      Math.round((1 - levelSpeed[next.level - 1]) * 100) + "% faster",
      recipes && recipes + " new items",
    ].filter(Boolean);
    return (
      '<aside class="bsNext"><h4>Level ' +
      next.level +
      "</h4><p>" +
      gains.join(" · ") +
      '</p><div class="bsCost">' +
      Object.entries(next.from)
        .map(([item, need]) => {
          const have = held(item);
          return (
            '<span class="' + (have < need ? "short" : "") + '">' + tile(item) + "<b>" + Math.min(have, need) + " / " + need + "</b>" + nameOf(item) + "</span>"
          );
        })
        .join("") +
      '</div><button class="primary" data-upgrade="' +
      id +
      '"' +
      (next.state === "open" ? "" : " disabled") +
      ">Upgrade · " +
      credits(next.price) +
      "</button>" +
      (next.state === "credits"
        ? '<p class="bsMissing">' + credits(next.price - account.credits) + " missing</p>"
        : "") +
      "</aside>"
    );
  }
  const rigText = ({ earned, limit, left }) => [
    credits(earned) + " / " + credits(limit),
    left ? "Full in " + clock(left) : "Full. Collect to start it again.",
  ];
  function rig() {
    const { cards } = account.base,
      state = rigState(account, Date.now()),
      [sum, note] = rigText(state),
      spare = held("gpu");
    return (
      '<div class="bsCards">' +
      Array.from({ length: moduleLimit }, (_, i) =>
        i < cards ? tile("gpu") : '<span class="bsTile empty">Empty</span>',
      ).join("") +
      "</div>" +
      (state.rate
        ? '<div class="msGoal"><span>' +
          credits(state.rate) +
          ' per hour<em data-rig="sum">' +
          sum +
          '</em></span><span class="xpBar"><i data-rig="bar" style="transform:scaleX(' +
          state.earned / state.limit +
          ')"></i></span></div><p data-rig="note">' +
          note +
          '</p><button class="primary" data-cash' +
          (state.earned ? "" : " disabled") +
          ">Collect</button>"
        : "") +
      (cards < moduleLimit
        ? "<button data-card" +
          (spare ? "" : " disabled") +
          ">Install graphics card · " +
          spare +
          ' in stash</button><p class="bsNote">' +
          (spare
            ? "An installed card stays in the rig. It then earns " + credits(rigRates[cards + 1]) + " per hour for " + rigHours + " hours."
            : "Graphics cards turn up in maintenance crates.") +
          "</p>"
        : "")
    );
  }
  function moduleRoom(number) {
    if (number > account.base.rooms)
      return "<h3>New room</h3><p>The concrete is dry and the power is on.</p>" + roomDeal();
    const id = moduleIn(number);
    const level = (id) =>
      modules[id].cards
        ? ""
        : "Level " + moduleLevel(account, id) + " of " + moduleLimit;
    if (id && !choosing)
      return (
        "<h3>" +
        modules[id].name +
        "</h3><p>" +
        ["Room " + number, level(id)].filter(Boolean).join(" · ") +
        "</p><p>" +
        modules[id].text +
        ".</p>" +
        (id === "rig" ? rig() : queue(id) + menu(id)) +
        (busy(account, id)
          ? '<p class="bsNote">Collect its work before you change this module.</p>'
          : "<button data-choose>Change module</button>")
      );
    return (
      "<h3>" +
      (id ? "Change module" : "Empty room") +
      "</h3><p>Buy modules in the shop. Moving them is free and they keep their level.</p>" +
      '<div class="bsModules">' +
      Object.entries(modules)
        .map(([key, { name, text }]) => {
          const at = account.base.modules.indexOf(key) + 2;
          const { state, price } = moduleOffer(account, key),
            mine = state === "owned" || state === "placed";
          return (
            "<button " +
            (mine ? 'data-module="' : 'class="sale" data-shop="') +
            key +
            '"' +
            (key === id ? ' aria-pressed="true"' : "") +
            "><b>" +
            name +
            (at > 1
              ? "<em>Room " + at + "</em>"
              : mine
                ? ""
                : "<em>Shop · " + credits(price) + "</em>") +
            "</b><small>" +
            text +
            "</small></button>"
          );
        })
        .join("") +
      "</div>" +
      (id ? "<button data-back>Back</button>" : "")
    );
  }

  // Work that ends changes the panel, the rest only moves clocks and bars.
  const phase = () =>
    account.base.modules
      .map((id) =>
        id === "rig"
          ? !!rigState(account, Date.now()).earned
          : id && jobsOf(account, id, Date.now()).map((job) => [job.ready, job.active]).join(),
      )
      .join("|") + marketAt(account, Date.now())?.slot;
  let shownPhase, ticked;
  function tick() {
    if (phase() !== shownPhase) return draw();
    if (app !== null) tickDesktop(root, Date.now());
    account.base.modules.forEach((id, i) => {
      const tag = id && root.querySelector('.bsLabel[data-pick="' + (i + 2) + '"]');
      if (!tag) return;
      const { note, share } = statusOf(id);
      tag.querySelector("small").textContent = note;
      if (share !== undefined) tag.querySelector(".xpBar i").style.transform = "scaleX(" + share + ")";
    });
    const id = !choosing && moduleIn(picked);
    if (id === "rig") {
      const state = rigState(account, Date.now()),
        [sum, note] = rigText(state),
        part = (name) => root.querySelector('[data-rig="' + name + '"]');
      if (!part("sum")) return;
      part("sum").textContent = sum;
      part("note").textContent = note;
      part("bar").style.transform = "scaleX(" + state.earned / state.limit + ")";
    } else if (id)
      jobsOf(account, id, Date.now()).forEach((job, i) => {
        const text = root.querySelector('[data-job="' + i + '"]');
        if (!text || job.ready) return;
        text.textContent = jobText(id, job);
        text.parentElement.querySelector(".xpBar i").style.transform = "scaleX(" + jobShare(job) + ")";
      });
  }

  let shown, shownApp;
  function draw() {
    const scroll = root.querySelector(".bsPanel")?.scrollTop ?? 0,
      read = root.querySelector(".dkBody")?.scrollTop ?? 0;
    shownPhase = phase();
    const id = !choosing && moduleIn(picked);
    root.innerHTML =
      '<div class="base">' +
      rooms.map((_, i) => room(i + 1)).join("") +
      '<aside class="bsPanel">' +
      (picked === "computer" ? computer() : picked === "stash" ? stash() : moduleRoom(picked)) +
      "</aside>" +
      (id ? upgrade(id) : "") +
      (app === null ? "" : desktop(account, app, Date.now(), { held, status: statusOf, roomDeal, deal })) +
      "</div>";
    fresh = null;
    paint(root.querySelector(".base"));
    if (shown === picked + "" + choosing) root.querySelector(".bsPanel").scrollTop = scroll;
    shown = picked + "" + choosing;
    if (app && shownApp === app) root.querySelector(".dkBody").scrollTop = read;
    shownApp = app;
    place();
  }
  app = null;
  draw();
  return {
    // Escape turns the computer off first, then leaves the list of modules.
    back() {
      if (app === null && !choosing) return false;
      if (app === null) choosing = false;
      app = null;
      draw();
      return true;
    },
    // A module from the shop looks for its room: an empty one if there is any.
    offer(id) {
      const empty = account.base.modules.indexOf(null);
      picked = (empty < 0 || empty > account.base.rooms - 2 ? 0 : empty) + 2;
      choosing = true;
      draw();
      root.querySelector('[data-module="' + id + '"]')?.focus({ preventScroll: true });
    },
    act(button) {
      const { pick, buy, module, shop, stash: open, start, take, upgrade: raise, cash, card, app: program, power, offer, wanted } = button.dataset,
        now = Date.now(),
        id = moduleIn(picked);
      if (open !== undefined) return openStash();
      if (shop) return openShop(shop);
      if (program !== undefined || power !== undefined) {
        app = power === undefined ? program : null;
        draw();
        return root
          .querySelector(app === null ? '.bsLabel[data-pick="computer"]' : app ? ".dkBody button:not(:disabled), .dkWindow header button" : ".dkIcons button")
          ?.focus({ preventScroll: true });
      }
      if (offer !== undefined) {
        const bought = buyMarket(account, +offer, now);
        if (!bought) return;
        changed("take", goodsName(bought));
      } else if (wanted !== undefined) {
        const paid = sellWanted(account, now);
        if (!paid) return;
        changed("cash", credits(paid));
      } else if (pick) {
        choosing = false;
        app = pick === "computer" && button.closest(".bsRoom") ? "base" : null;
        picked = isNaN(pick) ? pick : +pick;
      } else if (buy === "room") {
        if (!buyRoom(account)) return;
        fresh = account.base.rooms;
        if (app === null) picked = fresh;
        changed("buy");
      } else if (buy === "stash") {
        if (!buyStash(account)) return;
        fresh = 1;
        changed("buy");
      } else if (module) {
        choosing = false;
        if (placeModule(account, picked, module)) {
          fresh = picked;
          changed("place");
        }
      } else if (start) {
        if (!startJob(account, id, start, now)) return;
        changed("start");
      } else if (take !== undefined) {
        const { key, xp } = account.base.jobs[id][take] ?? {},
          out = takeJob(account, id, +take, now);
        if (!out) return changed("full");
        if (xp) changed("xp", xp);
        else changed(id === "crate" ? "open" : "take", madeText(out));
        if (id === "crate") reveal(nameOf(key), out);
      } else if (raise) {
        if (!upgradeModule(account, raise)) return;
        fresh = picked;
        changed("buy");
      } else if (cash !== undefined) {
        const paid = cashRig(account, now);
        if (!paid) return;
        changed("cash", credits(paid));
      } else if (card !== undefined) {
        if (!installCard(account, now)) return;
        fresh = picked;
        changed("card");
      } else choosing = button.dataset.choose !== undefined;
      const focus = [...Object.entries(button.dataset)][0];
      draw();
      root
        .querySelector(
          app !== null
            ? ".dkBody button:not(:disabled), .dkBar button"
            : pick
            ? '.bsLabel[data-pick="' + pick + '"]'
            : focus[0] === "choose"
              ? "[data-module], [data-shop]"
              : ".bsPanel button:not(:disabled)",
        )
        ?.focus({ preventScroll: true });
    },
    draw(ms) {
      scene.draw(ms * 0.001, calm.matches);
      const second = Math.floor(Date.now() / 1000);
      if (second === ticked) return;
      ticked = second;
      tick();
    },
    resize: place,
  };
}
