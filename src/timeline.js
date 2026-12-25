// The level timeline: every level on one track with what it opens. The rules
// live in ranks.js and unlocks.js, the pictures come from `paint`.
import {
  levelStart,
  maxLevel,
  pointEvery,
  progress,
  rankIcon,
  rankLevel,
  ranks,
} from "./ranks.js";
import { icon } from "./hud.js";
import {
  describe,
  outfitColors,
  featNames,
  skinFeats,
  skinKills,
  trackFill,
  trackLevels,
} from "./unlocks.js";
import { itemFacts } from "./shop.js";
import { bar, picture } from "./career.js";
import { rooms, stashLevels } from "./base.js";
import { decor } from "./decor.js";
import { droneStash } from "./drone.js";
import { credits } from "./money.js";

const n = (value) => value.toLocaleString("en-US");
const rarity = {
  grey: "Common",
  green: "Uncommon",
  blue: "Rare",
  violet: "Epic",
  gold: "Legendary",
};
const places = { item: "Show in shop", skin: "Weapons", room: "Base", stash: "Base", decor: "Base" };
const lookFacts = {
  patch: "For the shoulder, the helmet and the backpack, from the Field pack up",
  goggles: "For the K-2 and K-3 helmet",
  print: "Pick its colour in the Operator tab",
};
function facts({ kind, id }) {
  if (kind === "item") return itemFacts(id).join(" · ");
  if (kind === "skin") {
    const [many, few] = skinKills[id];
    const [on, more, less] = skinFeats[id] ?? [];
    const also = (n) => (on ? ` and ${n} ${featNames[on]}` : "");
    return `Each weapon also needs ${many} kills${also(more)}, the Kite P9 and SRR-200 only ${few}${also(less)}. Kills count from the first one`;
  }
  if (kind === "outfit") {
    const names = outfitColors(id).map((key) => {
      const [type, name] = key.split(":");
      return name + (type === "camo" ? " camo" : "");
    });
    return (
      "Balaclava, shirt and trousers in one click" +
      (names.length
        ? ". Opens " +
          (names.length > 1
            ? names.slice(0, -1).join(", ") + " and " + names.at(-1)
            : names[0]) +
          " for your own outfits"
        : "")
    );
  }
  if (kind === "room")
    return credits(rooms[id - 1].price) + " at the computer. Holds one more module";
  if (kind === "stash") {
    const { price, cells, rooms, look } = stashLevels[id - 1];
    return credits(price) + " in the base. Needs " + rooms + " rooms. Brings " + cells + " stash cells" + (+id === droneStash ? ", the drone" : "") + " and a new look: " + look;
  }
  if (kind === "decor") return decor[id].text + ". " + credits(decor[id].price) + " at the computer";
  return lookFacts[kind];
}
// Level 1 is one card with the whole starting kit.
const kit = (level, entries) => level === 1 && entries.length > 1;

function card({ level, state, entries }, current) {
  const [first] = entries;
  if (!first)
    return '<li class="' + state + '" data-level="' + level + '"><b>' + level + "</b></li>";
  const { name, type, grade } = describe(first);
  const title = kit(level, entries) ? "Starting kit" : name,
    note = kit(level, entries) ? entries.length + " items" : type;
  const more = kit(level, entries) ? [] : entries.slice(1);
  return (
    '<li class="' +
    state +
    " " +
    grade +
    '" data-level="' +
    level +
    '"><button aria-label="Level ' +
    level +
    ", " +
    [title, ...more.map((x) => describe(x).name)].join(" and ") +
    ", " +
    (state === "open" ? "unlocked" : "locked") +
    '" aria-pressed="' +
    (level === current) +
    '">' +
    picture(first, "data-worn") +
    '<i class="mark">' +
    icon(state === "open" ? "check" : "lock") +
    "</i><strong>" +
    title +
    "</strong><small>" +
    note +
    "</small>" +
    (more.length
      ? "<em>+ " + (more.length > 1 ? more.length + " for the base" : describe(more[0]).name) + "</em>"
      : "") +
    "</button><b>" +
    level +
    "</b></li>"
  );
}
function details({ level, state, entries }, total) {
  if (!entries.length) return "";
  const list = kit(level, entries) ? entries.slice(0, 1) : entries;
  return list
    .map((entry) => {
      const { name, type, grade } = describe(entry);
      const whole = kit(level, entries);
      return (
        '<article class="' +
        grade +
        '">' +
        picture(entry, "data-worn data-large") +
        '<div><span class="tlType">' +
        (whole ? "Level 1" : type === "Base" ? type : rarity[grade] + " " + type.toLowerCase()) +
        "</span><h2>" +
        (whole ? "Starting kit" : name) +
        "</h2><p>" +
        (whole
          ? entries.map((x) => describe(x).name).join(", ")
          : facts(entry)) +
        '</p><p class="tlState ' +
        state +
        '">' +
        (state === "open"
          ? places[entry.kind] === "Base" ? "For sale in the base" : "Unlocked"
          : "Opens at level " +
            level +
            "<small>" +
            n(levelStart(level) - total) +
            " XP to go</small>") +
        '</p><button data-go="' +
        entries.indexOf(entry) +
        '">' +
        (places[entry.kind] ?? "Operator") +
        "</button></div></article>"
      );
    })
    .join("");
}

// `go` opens the place of an entry, `paint` draws the pictures of an element.
export function showTimeline(root, account, { go, paint }) {
  const p = progress(account.xp),
    track = trackLevels(account),
    calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const filled = track.filter(({ entries }) => entries.length);
  let selected =
    filled.find(({ state }) => state === "next") ?? filled.at(-1);
  const nextRank = p.rank + 1;
  root.innerHTML =
    '<div class="timeline" style="--fill:' +
    trackFill(account.xp) +
    ";--from:" +
    (p.level - 1) / (maxLevel - 1) +
    '"><header class="tlHead">' +
    rankIcon(p.rank) +
    "<div><strong>Level " +
    p.level +
    "</strong><span><b>" +
    ranks[p.rank] +
    "</b>" +
    bar(p) +
    "<small>" +
    (p.full
      ? n(p.total) + " XP · Highest level"
      : n(p.into) + " / " + n(p.step) + " XP") +
    "</small></span></div>" +
    (nextRank < ranks.length
      ? '<div class="tlNext"><small>Next rank at level ' +
        rankLevel(nextRank) +
        "</small><b>" +
        ranks[nextRank] +
        "</b>" +
        (rankLevel(nextRank) % pointEvery ? "" : "<em>+1 point</em>") +
        "</div>" +
        rankIcon(nextRank)
      : "") +
    '</header><section class="tlPick" aria-live="polite"></section><div class="tlTrack"><button class="tlMove" value="-1" aria-label="Previous unlock">‹</button><div class="tlScroll"><ol><li class="tlLine" aria-hidden="true"><i></i><u></u></li>' +
    track.map((level) => card(level, selected.level)).join("") +
    '</ol></div><button class="tlMove" value="1" aria-label="Next unlock">›</button></div><nav class="tlRanks" aria-label="Ranks">' +
    ranks
      .map((name, rank) => {
        const level = rankLevel(rank);
        return (
          '<button value="' +
          level +
          '" class="' +
          (rank === p.rank ? "current" : rank < p.rank ? "" : "ahead") +
          '" title="' +
          name +
          '" aria-label="' +
          name +
          ", level " +
          level +
          '" style="--at:' +
          (level - 1) / (maxLevel - 1) +
          '">' +
          rankIcon(rank) +
          "<small>" +
          level +
          "</small></button>"
        );
      })
      .join("") +
    "</nav></div>";
  const box = root.firstChild,
    pick = box.querySelector(".tlPick"),
    scroll = box.querySelector(".tlScroll"),
    cards = [...box.querySelectorAll("li[data-level]")];

  // Only cards near the view get a picture.
  const seen = new IntersectionObserver(
    (found) => {
      for (const { isIntersecting, target } of found)
        if (isIntersecting) {
          seen.unobserve(target);
          paint(target);
        }
    },
    { root: scroll, rootMargin: "0px 340px" },
  );
  for (const li of cards) seen.observe(li);

  let slide = 0;
  const stop = () => cancelAnimationFrame(slide);
  const centre = (level) => {
    const li = cards[level - 1];
    return li.offsetLeft + li.offsetWidth / 2 - scroll.clientWidth / 2;
  };
  function slideTo(level, time) {
    stop();
    const from = scroll.scrollLeft,
      to = centre(level),
      begin = performance.now();
    if (calm) return void (scroll.scrollLeft = to);
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - begin) / time));
      scroll.scrollLeft = from + (to - from) * (1 - (1 - t) ** 3);
      if (t < 1 && box.isConnected) slide = requestAnimationFrame(step);
    };
    slide = requestAnimationFrame(step);
  }
  function show() {
    pick.innerHTML = details(selected, p.total);
    paint(pick);
    for (const li of cards)
      li.querySelector("button")?.setAttribute(
        "aria-pressed",
        +li.dataset.level === selected.level,
      );
  }
  // Levels without an entry pass the choice on to the nearest card.
  function choose(level, time = 260) {
    selected = filled.reduce((best, x) =>
      Math.abs(x.level - level) < Math.abs(best.level - level) ? x : best,
    );
    show();
    slideTo(selected.level, time);
  }
  const move = (by) =>
    choose(
      filled[
        Math.min(filled.length - 1, Math.max(0, filled.indexOf(selected) + by))
      ].level,
    );

  let drag = null,
    dragged = false;
  scroll.onpointerdown = (e) => {
    if (e.button) return;
    stop();
    drag = { x: e.clientX, left: scroll.scrollLeft };
    dragged = false;
  };
  scroll.onpointermove = (e) => {
    if (!drag || !(e.buttons & 1)) return;
    const by = e.clientX - drag.x;
    if (!dragged && Math.abs(by) < 6) return;
    if (!dragged) scroll.setPointerCapture(e.pointerId);
    dragged = true;
    scroll.scrollLeft = drag.left - by;
  };
  scroll.onpointerup = scroll.onpointercancel = () => (drag = null);
  scroll.ondragstart = (e) => e.preventDefault();
  scroll.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      stop();
      const line = e.deltaMode ? 40 : 1;
      scroll.scrollLeft +=
        line * (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY);
    },
    { passive: false },
  );
  box.onclick = ({ target }) => {
    const button = target.closest("button");
    if (!button) return;
    if (button.dataset.go) return go(selected.entries[+button.dataset.go]);
    if (button.closest(".tlMove")) return move(+button.value);
    if (button.closest(".tlRanks")) return choose(+button.value, 420);
    if (!dragged) choose(+button.parentElement.dataset.level);
  };
  const keys = (e) => {
    if (!box.isConnected) return removeEventListener("keydown", keys);
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "ArrowLeft") move(-1);
    else if (e.key === "ArrowRight") move(1);
    else if (e.key === "Home") choose(1, 420);
    else if (e.key === "End") choose(maxLevel, 420);
    else return;
    e.preventDefault();
  };
  addEventListener("keydown", keys);

  show();
  scroll.scrollLeft = centre(calm ? selected.level : p.level);
  slideTo(selected.level, 500);
}
