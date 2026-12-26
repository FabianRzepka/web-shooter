// The Base tab: labels and floors over the picture of the bunker, and a panel
// for the chosen room. The rules live in base.js and production.js, the picture in
// baseScene.js.
import {
  buildLeft,
  buildMinutes,
  buildShare,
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
  stashMinutes,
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
import { floorOf, lots, roomCentre, spots } from "./baseScene.js";
import { boosted, buyFuel, fuelled, fuelOffer, fuelPrice, fuelSpeed, fuelTime, refuel, spareFuel, speedOf, tankSize, tankState } from "./generator.js";
import { chargeTime, droneLevel, droneLevels, droneState, droneStash, hasDrone, sendDrone, takeLoad } from "./drone.js";
import { buyDecor, decor, decorState } from "./decor.js";
import { boostOf, boostRaids, boostText, conditionOf, conditions, finishSet, fuelGap, nextGym, restDays, setGain, setGap, setsOf, setWait, upgradeGym } from "./training.js";
import { training } from "./gymView.js";
import { rentVault, upgradeVault } from "./vault.js";
import { held as heldIn } from "./cases.js";
import { items, used } from "./rules.js";
import { credits } from "./money.js";
import { icon } from "./hud.js";

const n = (value) => value.toLocaleString("en-US");
let picked = "stash",
  // The open tab of the computer, null while it is off.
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
// Bars that show a level at a glance.
export const pips = (level, most) =>
  '<span class="bsPips" role="img" aria-label="Level ' + level + " of " + most + '">' +
  Array.from({ length: most }, (_, i) => "<i" + (i < level ? ' class="on"' : "") + "></i>").join("") +
  "</span>";
// The outline around points on the screen.
function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}
// "2 × Medkit" for a list of equal items.
const madeText = (out) => (out.length > 1 ? out.length + " × " : "") + nameOf(out[0]);

// `scene` draws the bunker, `changed` saves and plays a sound, `openStash`
// leads to the Stash tab, `openShop` to the modules in the shop, `paint` fills item pictures and `reveal` shows what
// was in a crate. `sound` holds the short tones of a set in the gym.
export function showBase(root, account, { scene, changed, openStash, openShop, paint, reveal, sound }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let fresh = null,
    choosing = false;
  const hasGym = () => account.base.decor.includes("gym");
  // The running set, which takes the whole screen.
  let set = null;
  // Seconds since the drone started, while the picture shows it leaving.
  let flight = null,
    drawn = null;
  if (picked === "drone" && !hasDrone(account)) picked = "stash";
  if (picked === "gym" && !hasGym()) picked = "stash";
  const roomOf = (id) => (typeof id === "number" ? id : 1);
  let hovered = null;
  const moduleIn = (room) => account.base.modules[room - 2];
  if (roomOf(picked) > account.base.rooms + 1) picked = "stash";

  // The free part of the window, beside or above the panel.
  function place() {
    if (set) return;
    const box = root.getBoundingClientRect(),
      panel = root.querySelector(".bsPanel").getBoundingClientRect();
    const beside = panel.left > box.left + box.width / 3;
    const w = beside ? panel.left - box.left : box.width,
      h = beside ? box.height : panel.top - box.top;
    const unit = Math.min(w / 19.4, h / 14);
    scene.prepare({ ...account.base, pad: droneState(account, Date.now()).state, condition: conditionOf(account) }, {
      height: innerHeight / unit,
      aspect: innerWidth / innerHeight,
      x: (box.left + w / 2) / innerWidth,
      y: (box.top + h * 0.53) / innerHeight,
    });
    showMarks();
    const next = root.querySelector(".bsNext")?.getBoundingClientRect();
    const at = (x, y, z) => {
      const [u, v] = scene.project(x, y, z);
      return [u * innerWidth - box.left, v * innerHeight - box.top];
    };
    for (const holder of root.querySelectorAll("[data-place]")) {
      const [x, , z] = roomCentre(+holder.dataset.place);
      for (const spot of holder.querySelectorAll(".bsFloor")) {
      const [west, east, north, south] = spots[spot.dataset.pick] ?? floorOf(+holder.dataset.place);
      // The things in the first room can be hit above their floor too.
      const corners = hull(
        (spots[spot.dataset.pick] ? [0.1, 1.3] : [0.1]).flatMap((y) =>
          [[west, north], [east, north], [east, south], [west, south]].map(([a, b]) => at(x + a, y, z + b)),
        ),
      );
      const left = Math.min(...corners.map(([u]) => u)),
        top = Math.min(...corners.map(([, v]) => v)),
        wide = Math.max(...corners.map(([u]) => u)) - left,
        high = Math.max(...corners.map(([, v]) => v)) - top;
      spot.style.cssText = `left:${left}px;top:${top}px;width:${wide}px;height:${high}px;clip-path:polygon(${corners.map(([u, v]) => `${u - left}px ${v - top}px`).join()})`;
      }
      for (const label of holder.querySelectorAll(".bsLabel")) {
        const [dx, y, dz] = label.dataset.at.split(" ").map(Number);
        const [u, v] = at(x + dx, y, z + dz);
        // The box with the next level may reach over the last room.
        const half = label.offsetWidth / 2 + 8;
        const covered =
          next && v + label.offsetHeight / 2 > next.top - box.top && u + half > next.left - box.left && u < next.right - box.left;
        // The name of a decoration would end up on another place, so it hides.
        label.style.visibility = covered && label.dataset.lot ? "hidden" : "";
        label.style.left = (covered ? next.left - box.left - half : u) + "px";
        label.style.top = v + "px";
      }
    }
  }

  // The scene colors the floors under the furniture: the chosen one, the one
  // under the pointer and the lots for sale.
  function showMarks() {
    const list = [];
    const mark = (pick, color, fill) => {
      const room = roomOf(isNaN(pick) ? pick : +pick);
      if (room > rooms.length) return;
      list.push({ room, area: spots[pick] ?? floorOf(room), color, fill, low: room > account.base.rooms });
    };
    const next = account.base.rooms + 1;
    for (let room = next; room <= rooms.length; room++)
      mark(room, room === next ? 0xc79a2a : 0x5d6b6e, room === next ? 0.1 : 0);
    for (const [id, { area, wall }] of Object.entries(lots))
      if (!account.base.decor.includes(id)) {
        const open = decorState(account, id) !== "level";
        list.push({ area, wall, color: hovered === "lot:" + id ? 0xdfe8e8 : open ? 0xc79a2a : 0x3d484b, fill: open ? 0.08 : 0, low: true });
      }
    if (hovered && !hovered.startsWith?.("lot:") && String(hovered) !== String(picked)) mark(hovered, 0xdfe8e8, 0.14);
    mark(picked, 0xffcc32, 0.3);
    scene.mark(list);
  }

  // `share` draws a bar for running work, `raise` marks a module that can go up a level.
  const label = (pick, at, title, note, extra = "", { share, raise, bars = "" } = {}) =>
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
    "</b>" +
    bars +
    "<small>" +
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
    if (account.base.building[id])
      return { state: "work", note: buildNote(id), share: buildShare(account, id, now) };
    const job = jobsOf(account, id, now).find((x) => x.active);
    return job
      ? { state: "work", note: clock(boosted(account, id, job.left)) + " left", share: jobShare(job) }
      : { state: "idle", note: "Idle" };
  }
  const fuelNote = () => (account.base.fuel ? clock(account.base.fuel) + " of fuel" : "No fuel");
  const buildNote = (id) => "Upgrading · " + clock(buildLeft(account, id, Date.now()));
  const stashNote = () =>
    account.base.building.stash ? buildNote("stash") : used(account.stash) + " of " + stashCells(account) + " cells";
  function droneStatus() {
    const { state, left, share, flights } = droneState(account, Date.now());
    if (state !== "loaded" && account.base.building.drone)
      return { state: "work", note: buildNote("drone"), share: buildShare(account, "drone", Date.now()) };
    return {
      flying: { state: "work", note: "Back in " + clock(left), share },
      charging: { state: "work", note: "Charging · " + clock(left), share },
      loaded: { state: "ready", note: "Load to open" },
      ready: { state: "idle", note: flights + (flights === 1 ? " flight" : " flights") + " ready" },
    }[state];
  }
  function droneLabel() {
    const { state, note, share } = droneStatus();
    return label("drone", "4 1.95 8.6", "Drone", note, state, {
      share,
      raise: nextUpgrade(account, "drone")?.state === "open",
      bars: pips(moduleLevel(account, "drone"), moduleLimit),
    });
  }
  // The place of a decoration that is not there yet. It leads to the computer.
  function lotLabel(id) {
    const { level, price } = decor[id],
      closed = decorState(account, id) === "level";
    return (
      '<div data-place="1" class="bsRoom"><button class="bsLabel lot small' + (closed ? "" : " gold") + '" data-lot="' + id + '" data-app="decor" data-at="' +
      lots[id].at.join(" ") + '" aria-label="' + decor[id].name + ", " + (closed ? "opens at level " + level : credits(price)) + '"><b>' +
      (closed ? icon("lock") + "Level " + level : decor[id].name) + "</b>" + (closed ? "" : "<small>" + credits(price) + "</small>") + "</button></div>"
    );
  }
  const raidsText = (n) => n + (n === 1 ? " raid" : " raids");
  function gymLabel() {
    const { raids } = account.base.gym,
      { counts, boost } = setGain(account);
    // Gold like finished work of a module, as soon as a set brings progress again.
    return label("gym", "-0.6 2.75 8.3", "Gym", counts ? "Time to train" : raids ? "Boost · " + raidsText(raids) : "Train", counts ? "ready" : boost ? "" : "work", {
      raise: nextGym(account)?.state === "open",
      bars: pips(conditionOf(account), conditions.length),
    });
  }
  const waitNote = () => {
    const left = setWait(account);
    return setsOf(account.base.gym, Date.now()) < conditions.at(-1).sets && left
      ? "Next set counts in " + clock(left) + " · " + (account.base.fuel ? "fuel saves " : "fuel would save ") + (setGap - fuelGap) / 36e5 + " h"
      : "";
  };
  // The button says what a set brings, and steps back when it brings nothing.
  function trainButton() {
    const { counts, boost } = setGain(account);
    const text = counts ? "+1 set · boost for " + boostRaids + " raids" : boost ? "Boost only, no progress yet" : "Boost is full, no reward now";
    return (
      '<button class="gymTrain' + (counts || boost ? " primary" : "") + '" data-train><span>' + (counts || boost ? "Train" : "Train for fun") + "<small>" + text + "</small></span></button>" +
      '<p class="bsNote gymWait" data-gymwait>' + waitNote() + "</p>"
    );
  }
  function gym() {
    const step = conditionOf(account),
      boost = boostOf(account),
      { level } = account.base.gym,
      sets = setsOf(account.base.gym, Date.now()),
      goal = conditions[step];
    // Every step with its boost. A closed one tells what it still takes.
    const row = ({ sets: need, boost: gain }, i) =>
      "<li" + (i < step ? ' class="mine"' : "") + "><b>" + (i + 1) + "</b><span>" + boostText(gain) + "</span><em>" +
      (i < step ? icon("check") : icon("lock") + [sets < need && need + " sets", level <= i && "Gym " + (i + 1)].filter(Boolean).join(" · ")) + "</em></li>";
    return (
      '<h3>Gym</h3><div class="bsLevel"><b>Condition ' + step + "</b><span>of " + conditions.length + "</span>" + pips(step, conditions.length) + "</div>" +
      "<p>Always " + boostText(decor.gym.bonus) + ". A set adds more for " + boostRaids + " raids:</p>" +
      '<ol class="bsRooms bsSteps">' + conditions.map(row).join("") + "</ol>" +
      (goal
        ? '<div class="msGoal"><span>Sets<em>' + Math.min(sets, goal.sets) + " / " + goal.sets + '</em></span><span class="xpBar"><i style="transform:scaleX(' + Math.min(1, sets / goal.sets) + ')"></i></span></div>'
        : "") +
      (boost ? '<p class="bsNote">Boost now: ' + boostText(boost) + " · " + raidsText(account.base.gym.raids) + "</p>" : "") +
      trainButton() +
      '<p class="bsNote">Condition fades after ' + restDays + " days without training.</p>"
    );
  }
  function moduleLabel(number, id) {
    const status = statusOf(id);
    // The fifth room makes way for the trophy case behind it.
    return label(number, number === 5 ? "-0.55 3.25 -0.05" : "0 3.25 -0.6", modules[id].name, status.note, status.state, {
      share: status.share,
      raise: nextUpgrade(account, id)?.state === "open",
      bars: modules[id].cards ? pips(account.base.cards, moduleLimit) : pips(moduleLevel(account, id), moduleLimit),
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
      '">' +
      (number === 1 ? Object.keys(spots).filter((x) => x !== "drone" && x !== "gym") : [number])
        .map(
          (pick) =>
            '<button class="bsFloor" tabindex="-1" aria-hidden="true" data-pick="' +
            pick +
            '"' +
            (state === "later" ? " disabled" : "") +
            "></button>",
        )
        .join("") +
      (number === 1
        ? label("stash", "-3.4 2.75 1.2", "Stash", stashNote(), account.base.building.stash ? "work" : "", {
            share: account.base.building.stash ? buildShare(account, "stash", Date.now()) : undefined,
            bars: pips(account.base.stash, stashLevels.length),
            raise: nextStash(account).state === "open",
          }) +
          label("generator", "-3.1 2.5 -2.8", "Generator", fuelNote(), account.base.fuel ? "work" : "stuck") +
          label("computer", "0.8 2.75 -2.9", "Computer", marketOpen(account) ? "Market · " + waitText(marketLeft(account, Date.now())) : "Turn on", "mint")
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

  // One thing for sale with the reason why it cannot be bought yet. A list of
  // notes becomes a list on the screen.
  const deal = (offer, title, note, act) =>
    '<section class="bsDeal"><h4>' +
    title +
    "</h4>" +
    (Array.isArray(note) ? "<ul>" + note.map((x) => "<li>" + x + "</li>").join("") + "</ul>" : "<p>" + note + "</p>") +
    (offer.state === "level" || offer.state === "rooms"
      ? '<button disabled>' + icon("lock") + (offer.state === "level" ? "Opens at level " + offer.level : "Needs " + offer.rooms + " rooms") + "</button>"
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
  // The next level of the whole base and what it brings.
  const baseDeal = () => {
    const offer = nextStash(account);
    if (offer.state === "done") return '<p class="bsNote">The base has its highest level.</p>';
    if (offer.state === "building")
      return '<section class="bsDeal"><h4>Building base level ' + offer.number + "</h4><p>Everything stays open meanwhile.</p>" + buildBar("stash") + "</section>";
    const cells = stashCells(account),
      gain = Math.max(0, offer.cells - Math.max(account.base.kept, stashLevels[account.base.stash - 1].cells));
    return deal(
      offer,
      "Base level " + offer.number,
      [
        gain ? n(cells + gain) + " stash cells, " + n(gain) + " more than now" : "You already have its stash cells",
        "New look: " + offer.look,
        offer.number === droneStash && "A drone that brings small finds",
        stashMinutes + " min of building",
      ].filter(Boolean),
      "stash",
    );
  };
  function computer() {
    const { rooms: owned } = account.base;
    return (
      '<h3>Computer</h3><p>Statistics, the state of the base and the black market.</p><button class="primary" data-app="base">Open computer</button>' +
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
              ? "Stash, computer, generator"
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
      full = used(account.stash);
    return (
      '<h3>Stash</h3><div class="bsLevel"><b>Base level ' +
      account.base.stash +
      "</b><span>of " +
      stashLevels.length +
      "</span>" +
      pips(account.base.stash, stashLevels.length) +
      '</div><div class="msGoal"><span>Cells in use<em>' +
      n(full) +
      " / " +
      n(cells) +
      '</em></span><span class="xpBar"><i style="transform:scaleX(' +
      Math.min(1, full / cells) +
      ')"></i></span></div><button data-stash>Open stash</button>' +
      baseDeal() +
      '<p class="bsNote">Raid loot that does not fit stays in your backpack.</p>'
    );
  }
  function drone() {
    const { state, left, share, flights } = droneState(account, Date.now()),
      { time, load, flights: most } = droneLevel(account),
      level = moduleLevel(account, "drone");
    return (
      '<h3>Drone</h3><div class="bsLevel"><b>Level ' + level + "</b><span>of " + moduleLimit + "</span>" + pips(level, moduleLimit) + "</div>" +
      "<p>It looks for small finds around the outpost and brings them home.</p>" +
      '<div class="msGoal"><span>Battery<em>' + flights + " / " + most + " flights</em></span><span class=\"xpBar\"><i style=\"transform:scaleX(" + flights / most + ")\"></i></span></div>" +
      (state === "ready"
        ? '<button class="primary" data-fly>Send out · ' + time / 60000 + " min</button>"
        : state === "loaded"
          ? '<button class="primary" data-load>Open the load</button>'
          : '<div class="msGoal"><span>' +
            (state === "flying" ? "In the air" : "Charging") +
            '<em data-drone="text">' + clock(left) + '</em></span><span class="xpBar"><i data-drone="bar" style="transform:scaleX(' + share + ')"></i></span></div>') +
      '<ul class="bsRooms bsBoost">' +
      droneLevels
        .map((x, i) => "<li" + (i < level ? ' class="mine"' : "") + "><b>Level " + (i + 1) + "</b><span>" + x.time / 60000 + " min · " + x.flights + " flights · " + x.load + " items</span></li>")
        .join("") +
      '</ul><p class="bsNote">It carries ' + load + " items. After " + most + " flights the battery charges for " + clock(chargeTime) + ". Flights and charging go on in raids and while the game is closed.</p>"
    );
  }
  function generator() {
    const { fuel } = account.base,
      state = tankState(account),
      spare = spareFuel(account);
    return (
      "<h3>Generator</h3><p>Fuel speeds up three modules and shortens the rest in the gym. The tank only empties while you are in the game and one of the modules works.</p>" +
      '<div class="msGoal"><span>Fuel<em data-fuel="text">' +
      fuelText() +
      '</em></span><span class="xpBar"><i data-fuel="bar" style="transform:scaleX(' +
      fuel / (tankSize * fuelTime) +
      ')"></i></span></div><button class="primary" data-refuel' +
      (state === "open" ? "" : " disabled") +
      ">" +
      (state === "full" ? "Tank is full" : "Pour in a canister · " + spare + " in stash") +
      '</button><button data-fill' +
      (fuelOffer(account) === "open" ? "" : " disabled") +
      ">Buy one · " +
      credits(fuelPrice) +
      "</button>" +
      '<ul class="bsRooms bsBoost">' +
      fuelled
        .map((id) => {
          const level = moduleLevel(account, id);
          return (
            "<li" + (account.base.modules.includes(id) ? ' class="mine"' : "") + "><b>" + modules[id].name + "</b><span>Level " + level + " · ×" + fuelSpeed[level - 1] + " speed</span></li>"
          );
        })
        .join("") +
      "<li" + (hasGym() ? ' class="mine"' : "") + "><b>Gym</b><span>Next set after " + fuelGap / 36e5 + " h, not " + setGap / 36e5 + " h</span></li>" +
      '</ul><p class="bsNote">A higher module level gets more out of the same fuel, up to ×' +
      fuelSpeed.at(-1) +
      ".</p>" +
      '<p class="bsNote">One canister lasts ' + fuelTime / 60000 + " minutes. They turn up in maintenance crates, and the Production bench makes them for less than the price here.</p>"
    );
  }
  const fuelText = () => {
    const minutes = Math.ceil(account.base.fuel / 60000);
    return minutes + " / " + (tankSize * fuelTime) / 60000 + " min";
  };
  // A gun with attachments shows its plain picture.
  const tile = (id) =>
    '<span class="bsTile ' + items[id].grade + '" data-product="' + (items[id].gun == null ? id : (items[id].base ?? id)) + '"><i></i></span>';
  const held = (id) => heldIn(account, id);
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
  const jobTile = (id, job) => (id === "crate" ? job.key : job.out[0]);
  const madeOf = (id, { key, out }) => (id === "crate" ? nameOf(key) : madeText(out));
  const jobText = (id, job) =>
    job.ready
      ? id === "crate" ? "Ready to open" : "Ready"
      : job.active
        ? clock(boosted(account, id, job.left)) + " left"
        : "Waiting · " + minutesOf(boosted(account, id, job.time));
  // Everything the module can start.
  function menu(id) {
    const list = choices(account, id);
    if (!list.length)
      return '<p class="bsNote">Nothing to do. Put damaged vests and helmets or spare guns in the stash.</p>';
    const crate = id === "crate";
    return (
      "<h4>" +
      ({ crate: "Crates", armor: "Repair and strip" }[id] ?? "Make") +
      (places(account, id) > account.base.jobs[id].length ? "" : "<em>Queue full</em>") +
      '</h4><div class="bsMenu">' +
      list
        .map(({ key, out, from, price, level, time, state, mission, strip }) => {
          const verb = strip ? "Strip" : id === "armor" ? "Repair" : crate ? "Unlock" : "Make";
          const shown = out?.[0] ?? key,
            closed = state === "level" || state === "mission";
          return (
            '<div class="' +
            (closed ? "locked" : "") +
            '">' +
            tile(id === "armor" ? key : shown) +
            "<b>" +
            (id === "armor" ? items[key].name : crate ? nameOf(key) : madeOf(id, { key, out })) +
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
                '<span' + (speedOf(account, id) > 1 ? ' class="fast"' : "") + ">" + minutesOf(boosted(account, id, time)) + "</span>") +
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
  const buildBar = (id) =>
    '<div class="msGoal"><span>Ready in<em data-build="text" data-for="' + id + '">' + clock(buildLeft(account, id, Date.now())) + '</em></span><span class="xpBar"><i data-build="bar" style="transform:scaleX(' + buildShare(account, id, Date.now()) + ')"></i></span></div>';
  const costOf = (from) =>
    '<small class="bsHint">Parts from raids, taken from the stash</small><div class="bsCost">' +
    Object.entries(from)
      .map(([item, need]) => {
        const have = held(item);
        return (
          '<span class="' + (have < need ? "short" : "") + '">' + tile(item) + "<b>" + Math.min(have, need) + " / " + need + "</b>" + nameOf(item) + "</span>"
        );
      })
      .join("") +
    "</div>";
  // A higher level of the gym lets the condition grow further.
  function gymUpgrade() {
    const next = nextGym(account);
    if (!next) return "";
    return (
      '<aside class="bsNext"><h4>Gym level ' + next.number + "</h4><p>Condition up to " + next.number + ", sets up to " +
      boostText(conditions[next.number - 1].boost) + ". Adds " + next.look + ".</p>" +
      costOf(next.from) +
      (next.state === "level"
        ? "<button disabled>" + icon("lock") + "Level " + next.level + " · " + credits(next.price) + "</button>"
        : '<button class="primary" data-gymup' + (next.state === "open" ? "" : " disabled") + ">Upgrade · " + credits(next.price) + "</button>") +
      (next.state === "credits" ? '<p class="bsMissing">' + credits(next.price - account.credits) + " missing</p>" : "") +
      "</aside>"
    );
  }
  // The next level of a module, in its own box beside the list.
  function upgrade(id) {
    const next = nextUpgrade(account, id);
    if (!next) return "";
    const minutes = buildMinutes[next.level - 2];
    if (next.state === "building")
      return (
        '<aside class="bsNext"><h4>Upgrading to level ' + next.level + '</h4><p>' +
        (id === "drone" ? "The drone flies on meanwhile." : "The module works on at its old level.") +
        "</p>" + buildBar(id) + "</aside>"
      );
    const recipes = ["workshop", "production"].includes(id)
      ? choices(account, id).filter((x) => x.level === next.level).length
      : 0;
    const better = droneLevels[next.level - 1];
    const gains = id === "drone" ? [better.time / 60000 + " min per flight", better.flights + " flights", better.load + " items"] : [
      "+1 queue place",
      Math.round((1 - levelSpeed[next.level - 1]) * 100) + "% faster",
      recipes && recipes + " new items",
    ].filter(Boolean);
    return (
      '<aside class="bsNext"><h4>Upgrade to level ' +
      next.level +
      "</h4><p>" +
      gains.join(" · ") + ". Takes " + minutes + " min." +
      "</p>" + costOf(next.from) +
      '<button class="primary" data-upgrade="' +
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
    if (id && !choosing)
      return (
        "<h3>" +
        modules[id].name +
        "</h3>" +
        (modules[id].cards
          ? ""
          : '<div class="bsLevel"><b>Level ' + moduleLevel(account, id) + "</b><span>of " + moduleLimit + "</span>" + pips(moduleLevel(account, id), moduleLimit) + "</div>") +
        "<p>" +
        modules[id].text +
        ".</p>" +
        (id === "rig" ? rig() : queue(id) + menu(id)) +
        (busy(account, id)
          ? '<p class="bsNote">' + (account.base.building[id] ? "This module stays here until its upgrade is done." : "Collect its work before you change this module.") + "</p>"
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
      .join("|") + JSON.stringify([account.base.building, account.base.levels, account.base.stash, droneState(account, Date.now()).state]) + marketAt(account, Date.now())?.slot + "|" + Math.ceil(account.base.fuel / fuelTime) + (hasGym() ? JSON.stringify([setGain(account), conditionOf(account)]) : "");
  let shownPhase, ticked;
  function tick() {
    if (set) return;
    if (phase() !== shownPhase) return draw();
    if (app !== null) tickDesktop(root, Date.now(), account);
    account.base.modules.forEach((id, i) => {
      const tag = id && root.querySelector('.bsLabel[data-pick="' + (i + 2) + '"]');
      if (!tag) return;
      const { note, share } = statusOf(id);
      tag.querySelector("small").textContent = note;
      if (share !== undefined) tag.querySelector(".xpBar i").style.transform = "scaleX(" + share + ")";
    });
    const fill = (selector, note, share) => {
      const tag = root.querySelector(selector);
      if (!tag) return;
      tag.querySelector("small").textContent = note;
      if (share !== undefined) tag.querySelector(".xpBar i").style.transform = "scaleX(" + share + ")";
    };
    if (hasDrone(account)) {
      const { note, share } = droneStatus();
      fill('.bsLabel[data-pick="drone"]', note, share);
    }
    if (account.base.building.stash)
      fill('.bsLabel[data-pick="stash"]', stashNote(), buildShare(account, "stash", Date.now()));
    // The panel and the open computer can both show the same work.
    for (const text of root.querySelectorAll('[data-build="text"]')) {
      const { for: id } = text.dataset;
      if (!account.base.building[id]) continue;
      text.textContent = clock(buildLeft(account, id, Date.now()));
      text.closest(".msGoal").querySelector('[data-build="bar"]').style.transform = "scaleX(" + buildShare(account, id, Date.now()) + ")";
    }
    const droneText = picked === "drone" && root.querySelector('[data-drone="text"]');
    if (droneText) {
      const { left, share } = droneState(account, Date.now());
      droneText.textContent = clock(left);
      root.querySelector('[data-drone="bar"]').style.transform = "scaleX(" + share + ")";
    }
    const fuelLabel = root.querySelector('.bsLabel[data-pick="generator"] small');
    if (fuelLabel) fuelLabel.textContent = fuelNote();
    const gymWait = root.querySelector("[data-gymwait]");
    if (gymWait) gymWait.textContent = waitNote();
    if (picked === "generator") {
      root.querySelector('[data-fuel="text"]').textContent = fuelText();
      root.querySelector('[data-fuel="bar"]').style.transform = "scaleX(" + account.base.fuel / (tankSize * fuelTime) + ")";
    }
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
      '<div class="base' + (flight === null ? "" : " flying") + '">' +
      rooms.map((_, i) => room(i + 1)).join("") +
      // The drone stands in front of the rooms, so it also comes above them.
      (hasDrone(account)
        ? '<div data-place="1" class="bsRoom mine"><button class="bsFloor" tabindex="-1" aria-hidden="true" data-pick="drone"></button>' + droneLabel() + "</div>"
        : "") +
      Object.keys(lots).filter((id) => !account.base.decor.includes(id)).map(lotLabel).join("") +
      (hasGym()
        ? '<div data-place="1" class="bsRoom mine"><button class="bsFloor" tabindex="-1" aria-hidden="true" data-pick="gym"></button>' + gymLabel() + "</div>"
        : "") +
      '<aside class="bsPanel">' +
      (picked === "computer" ? computer() : picked === "stash" ? stash() : picked === "generator" ? generator() : picked === "drone" ? drone() : picked === "gym" ? gym() : moduleRoom(picked)) +
      "</aside>" +
      (id || picked === "drone" ? upgrade(id || "drone") : picked === "gym" ? gymUpgrade() : "") +
      (app === null ? "" : desktop(account, app, Date.now(), { held, status: statusOf, roomDeal, baseDeal, pips })) +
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
  // Pointing at a label or at the floor shows which place it means.
  const point = (e) => {
    const { pick = null, lot } = e.target.closest?.(".bsRoom :is([data-pick], [data-lot])")?.dataset ?? {};
    if (lot) return point.to("lot:" + lot);
    point.to(pick);
  };
  point.to = (pick) => {
    if (pick === hovered || !root.querySelector(".base")) return;
    hovered = pick;
    showMarks();
  };
  function startSet() {
    app = null;
    if (flight !== null) endFlight();
    set = training(root.querySelector(".base"), {
      account,
      scene,
      step: conditionOf(account),
      calm: calm.matches,
      sound,
      clock,
      finish() {
        if (finishSet(account)) changed("boost");
      },
      leave() {
        set = null;
        draw();
        root.querySelector("[data-train]")?.focus({ preventScroll: true });
      },
    });
  }
  function endFlight() {
    flight = null;
    root.querySelector(".base")?.classList.remove("flying");
    place();
  }
  root.onpointerover = root.onfocusin = point;
  draw();
  return {
    // Escape turns the computer off first, then leaves the list of modules.
    back() {
      if (set) {
        set.stop();
        return true;
      }
      if (app === null && !choosing) return false;
      if (app === null) choosing = false;
      app = null;
      draw();
      return true;
    },
    // Straight to a tab of the computer.
    open(tab) {
      picked = "computer";
      app = tab;
      draw();
      root.querySelector('.dkTabs [data-app="' + app + '"]')?.focus({ preventScroll: true });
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
      const { pick, buy, module, shop, stash: open, start, take, upgrade: raise, cash, card, app: program, power, offer, wanted, refuel: pour, vaultUp, decor: piece, rent, fill, fly, load, train, gymup } = button.dataset,
        now = Date.now(),
        id = moduleIn(picked);
      if (set) return;
      if (train !== undefined) return startSet();
      if (open !== undefined) return openStash();
      if (shop) return openShop(shop);
      if (program !== undefined || power !== undefined) {
        app = power === undefined ? program : null;
        draw();
        return root
          .querySelector(app === null ? '.bsLabel[data-pick="computer"]' : '.dkTabs [data-app="' + app + '"]')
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
      } else if (rent !== undefined) {
        if (!rentVault(account, now)) return;
        changed("case");
      } else if (vaultUp !== undefined) {
        if (!upgradeVault(account)) return;
        changed("case");
      } else if (piece) {
        if (!buyDecor(account, piece)) return;
        // The neon sign and the motorcycle bring new offers, saved with the purchase.
        marketAt(account, now);
        changed("case");
      } else if (gymup !== undefined) {
        if (!upgradeGym(account)) return;
        changed("buy");
      } else if (fly !== undefined) {
        if (!sendDrone(account, now)) return;
        changed("start");
        if (!calm.matches) {
          flight = 0;
          sound.rotors();
        }
      } else if (load !== undefined) {
        const out = takeLoad(account, now);
        if (!out) return changed("full");
        changed("open");
        reveal("Drone load", out);
      } else if (fill !== undefined) {
        if (!buyFuel(account)) return;
        changed("place");
      } else if (pour !== undefined) {
        if (!refuel(account)) return;
        changed("place");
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
        const { key } = account.base.jobs[id][take] ?? {},
          out = takeJob(account, id, +take, now);
        if (!out) return changed("full");
        changed(id === "crate" ? "open" : "take", madeText(out));
        if (id === "crate") reveal(nameOf(key), out);
      } else if (raise) {
        if (!upgradeModule(account, raise, now)) return;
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
            ? ".dkBody button:not(:disabled), .dkTabs button"
            : pick
            ? '.bsLabel[data-pick="' + pick + '"]'
            : focus[0] === "choose"
              ? "[data-module], [data-shop]"
              : ".bsPanel button:not(:disabled)",
        )
        ?.focus({ preventScroll: true });
    },
    draw(ms) {
      set?.draw(ms);
      // A slow frame holds the drone back instead of making it jump.
      if (flight !== null) {
        flight += Math.min(0.05, (ms - (drawn ?? ms)) / 1000);
        if (!scene.fly(flight)) endFlight();
      }
      drawn = ms;
      scene.draw(ms * 0.001, calm.matches);
      const second = Math.floor(Date.now() / 1000);
      if (second === ticked) return;
      ticked = second;
      tick();
    },
    resize: place,
  };
}
