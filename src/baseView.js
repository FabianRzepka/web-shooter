// The Base tab: labels and floors over the picture of the bunker, and a panel
// for the chosen room. The rules live in base.js, the picture in baseScene.js.
import {
  buyRoom,
  buyStash,
  moduleLevel,
  moduleLimit,
  modules,
  nextRoom,
  nextStash,
  placeModule,
  rooms,
  stashCells,
  stashLevels,
} from "./base.js";
import { roomCentre } from "./baseScene.js";
import { used } from "./rules.js";
import { credits } from "./money.js";
import { icon } from "./hud.js";

const n = (value) => value.toLocaleString("en-US");
const floor = 2.42;
let picked = "computer";

// `scene` draws the bunker, `changed` saves and plays a sound, `openStash`
// leads to the Stash tab.
export function showBase(root, account, { scene, changed, openStash }) {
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
      y: (box.top + h * 0.53) / innerHeight,
    });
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
        label.style.left = u + "px";
        label.style.top = v + "px";
      }
    }
  }

  const label = (pick, at, title, note, extra = "") =>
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
    "</small></button>";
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
          label("computer", "1.9 2.6 0.6", "Computer", next.state === "done" ? "All rooms bought" : "Buy rooms", "mint")
        : state === "mine"
          ? id
            ? label(number, "0 3.25 -0.6", modules[id].name, "Room " + number)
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
      : deal(offer, "Room " + offer.number, "Space for one more module.", "room");
  };
  function computer() {
    const { rooms: owned } = account.base;
    return (
      "<h3>Computer</h3><p>Buy rooms for the base. Each one holds a module.</p>" +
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
        '.</p><p class="bsSoon">' +
        icon("lock") +
        "Production is not running yet. It arrives with the next update.</p>" +
        "<button data-choose>Change module</button>"
      );
    return (
      "<h3>" +
      (id ? "Change module" : "Empty room") +
      "</h3><p>Pick one of six modules. Moving them is free and they keep their level.</p>" +
      '<div class="bsModules">' +
      Object.entries(modules)
        .map(([key, { name, text }]) => {
          const at = account.base.modules.indexOf(key) + 2;
          return (
            '<button data-module="' +
            key +
            '"' +
            (key === id ? ' aria-pressed="true"' : "") +
            "><b>" +
            name +
            (at > 1 ? "<em>Room " + at + "</em>" : "") +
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

  function draw() {
    root.innerHTML =
      '<div class="base">' +
      rooms.map((_, i) => room(i + 1)).join("") +
      '<aside class="bsPanel">' +
      (picked === "computer" ? computer() : picked === "stash" ? stash() : moduleRoom(picked)) +
      "</aside></div>";
    fresh = null;
    place();
  }
  draw();
  return {
    act(button) {
      const { pick, buy, module, stash: open } = button.dataset;
      if (open !== undefined) return openStash();
      if (pick) {
        choosing = false;
        picked = isNaN(pick) ? pick : +pick;
      } else if (buy === "room") {
        if (!buyRoom(account)) return;
        picked = fresh = account.base.rooms;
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
      } else choosing = button.dataset.choose !== undefined;
      const focus = [...Object.entries(button.dataset)][0];
      draw();
      root
        .querySelector(
          pick
            ? '.bsLabel[data-pick="' + pick + '"]'
            : focus[0] === "choose"
              ? "[data-module]"
              : ".bsPanel button:not(:disabled)",
        )
        ?.focus({ preventScroll: true });
    },
    draw: (ms) => scene.draw(ms * 0.001, calm.matches),
    resize: place,
  };
}
