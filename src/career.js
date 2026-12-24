// Level card in the menu, the list of ranks and the experience part of the
// end-of-raid screens. The rules live in ranks.js.
import {
  levelStart,
  pointEvery,
  progress,
  rankIcon,
  rankLevel,
  rankMetal,
  ranks,
  xpSources,
} from "./ranks.js";
import { icon } from "./hud.js";
import { describe, nextUnlocks, unlockKey, unlocks } from "./unlocks.js";

const n = (value) => Math.round(value).toLocaleString("en-US");
const points = (count) => count + (count === 1 ? " point" : " points");
const amount = (p) =>
  p.full ? n(p.total) + " XP" : n(p.into) + " / " + n(p.step) + " XP";
const bar = (p) =>
  '<span class="xpBar"><i style="transform:scaleX(' +
  p.share +
  ')"></i></span>';

export function showCareer(xp, card, purse) {
  const p = progress(xp);
  card.innerHTML =
    rankIcon(p.rank) +
    "<span><b>Level " +
    p.level +
    "</b><small>" +
    amount(p) +
    "</small>" +
    bar(p) +
    "</span>";
  card.title = ranks[p.rank];
  card.setAttribute(
    "aria-label",
    "Level " +
      p.level +
      ", " +
      ranks[p.rank] +
      ", " +
      amount(p) +
      ". Show ranks",
  );
  purse.innerHTML = icon("point") + p.points;
  purse.title =
    points(p.points) +
    ". One for every " +
    pointEvery +
    " levels. Skills arrive in a later update.";
  purse.setAttribute("aria-label", points(p.points));
}

// The holder gets its picture from the renderer that also fills the shop.
// Skins are shown on the Spark AR, clothes and patches as swatches.
const picture = ({ kind, id }) =>
  '<span class="art" ' +
  (kind === "item"
    ? 'data-product="' + id + '"'
    : kind === "skin"
      ? 'data-product="spark" data-skin="' + id + '"'
      : 'data-look="' + kind + ":" + id + '"') +
  "><i></i></span>";
// The next entries of the unlock table, beside the character. `paint` draws the
// pictures inside an element.
export function showUnlocks(account, panel, paint) {
  const next = nextUnlocks(account);
  const key = next.map(unlockKey).join() || "none";
  if (panel.dataset.key === key) return;
  panel.dataset.key = key;
  panel.innerHTML =
    "<h2>Next unlocks</h2>" +
    (next.length
      ? "<ul>" +
        next
          .map((entry) => {
            const { name, type, grade } = describe(entry);
            return (
              '<li class="' +
              grade +
              '">' +
              picture(entry) +
              "<span><b>" +
              name +
              "</b><small>" +
              type +
              '</small></span><em aria-label="Level ' +
              entry.level +
              '">' +
              entry.level +
              "</em></li>"
            );
          })
          .join("") +
        "</ul>"
      : "<p>Everything is open.</p>");
  paint(panel);
}

export function rankList(xp) {
  const p = progress(xp);
  return (
    '<div class="career"><h2>Ranks</h2><div class="careerNow">' +
    rankIcon(p.rank) +
    "<div><strong>Level " +
    p.level +
    "</strong><span>" +
    ranks[p.rank] +
    "</span>" +
    bar(p) +
    "<small><span>" +
    amount(p) +
    "</span><span>" +
    (p.full
      ? "Highest level reached"
      : n(p.step - p.into) + " XP to level " + (p.level + 1)) +
    "</span></small></div></div><ol>" +
    ranks
      .map((name, i) => {
        const at = rankLevel(i);
        return (
          '<li class="' +
          (i === p.rank ? "current" : i < p.rank ? "" : "ahead") +
          '"' +
          (i === p.rank ? ' aria-current="true"' : "") +
          ">" +
          rankIcon(i) +
          "<b>" +
          name +
          "</b><small>Level " +
          at +
          (at % pointEvery ? "" : " · +1 point") +
          "</small></li>"
        );
      })
      .join("") +
    "</ol><h3>Unlocks</h3><ul>" +
    unlocks
      .filter(({ level }) => level > 1)
      .map(
        (entry) =>
          "<li" +
          (entry.level > p.level ? ' class="ahead"' : "") +
          "><b>" +
          entry.level +
          "</b>" +
          describe(entry).name +
          "</li>",
      )
      .join("") +
    "</ul></div>"
  );
}

// `before` is the profile's experience before the raid or match, `gained` what it added.
export function xpReport(earned, before, gained) {
  const p = progress(before);
  return (
    '<section class="xpReport" aria-label="Experience"><div class="xpRows">' +
    Object.entries(xpSources)
      .filter(([id]) => earned[id])
      .map(([id, label]) => {
        const { count, xp } = earned[id];
        const many = !["extract", "loot", "win", "match"].includes(id);
        return (
          "<span>" +
          label +
          (many ? " ×" + count : "") +
          "<b>+" +
          n(xp) +
          "</b></span>"
        );
      })
      .join("") +
    '</div><div class="xpLevel"><i class="xpIcon">' +
    rankIcon(p.rank) +
    '</i><div><header><strong>Level <span class="xpNow">' +
    p.level +
    '</span></strong><em hidden></em><b class="xpGain">+' +
    n(gained) +
    " XP</b></header>" +
    bar(p) +
    '<small class="xpLeft">' +
    amount(p) +
    "</small></div></div></section>"
  );
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const cardLimit = 5;
// The level-up screen. Timers only start sounds and count the number, the rest
// is CSS. The first click jumps to the end and the second one closes it.
function celebrate(host, from, to, opened, { paint, sound }) {
  const promoted = to.rank > from.rank,
    earned = to.points - from.points;
  // Guns and legendary items come last.
  const cards = [...opened]
    .sort((a, b) => describe(a).star - describe(b).star)
    .slice(-cardLimit);
  const more = opened.length - cards.length;
  const slam = promoted ? 800 : 120,
    first = slam + (promoted ? 900 : 750),
    step = 250;
  const el = document.createElement("button");
  el.id = "levelUp";
  el.className = "metal" + rankMetal(to.rank) + (promoted ? " promoted" : "");
  el.style.setProperty("--slam", slam + "ms");
  el.setAttribute(
    "aria-label",
    "Level " +
      to.level +
      " reached. " +
      (opened.length
        ? "Unlocked: " + opened.map((x) => describe(x).name).join(", ") + ". "
        : "") +
      "Continue",
  );
  const old = '<span class="old">' + rankIcon(from.rank) + "</span>";
  el.innerHTML =
    '<span class="sweep"></span><span class="crest"><i></i>' +
    (promoted ? old + old : "") +
    '<span class="new">' +
    rankIcon(to.rank) +
    "</span>" +
    Array.from(
      { length: 14 },
      (_, i) =>
        '<u style="--turn:' +
        Math.round((360 / 14) * i + (i % 3) * 7) +
        "deg;--far:" +
        (120 + ((i * 37) % 70)) +
        'px"></u>',
    ).join("") +
    "</span><em>" +
    (promoted ? "New rank" : "Level up") +
    "</em><strong>" +
    from.level +
    "</strong>" +
    bar(to) +
    (promoted
      ? '<span class="rankLine"><b>' +
        ranks[to.rank] +
        "</b>" +
        (earned ? "<small>+" + points(earned) + "</small>" : "") +
        "</span>"
      : "") +
    (cards.length
      ? '<h3>Unlocked</h3><span class="won" style="--n:' +
        cards.length +
        '">' +
        cards
          .map((entry, i) => {
            const { name, grade, note, star } = describe(entry);
            return (
              '<span class="prize ' +
              grade +
              (star && i === cards.length - 1 ? " star" : "") +
              '" style="--at:' +
              (first + i * step) +
              'ms"><span class="face">' +
              picture(entry) +
              "</span><b>" +
              name +
              "</b><small>" +
              note +
              "</small></span>"
            );
          })
          .join("") +
        "</span>"
      : "") +
    (more > 0 ? '<span class="more">+' + more + " more</span>" : "") +
    '<span class="next">Click to continue</span>';
  host.append(el);
  paint?.(el);
  const number = el.querySelector("strong");
  const timers = [];
  const at = (ms, run) => timers.push(setTimeout(run, ms));
  const stop = () => {
    for (const id of timers) clearTimeout(id);
  };
  const count = (level) => {
    number.textContent = level;
    number.classList.remove("roll");
    void number.offsetWidth;
    number.classList.add("roll");
  };
  const settle = () => {
    stop();
    number.textContent = to.level;
    el.classList.add("done");
  };
  const star = cards.length > 0 && describe(cards.at(-1)).star;
  if (calm()) {
    settle();
    if (promoted) sound?.fanfare();
    else if (star) sound?.prize();
    else sound?.slam();
  } else {
    at(slam, () => sound?.slam());
    const rise = to.level - from.level,
      beat = Math.min(200, 600 / rise);
    for (let i = 1; i <= rise; i++)
      at(slam + 200 + (i - 1) * beat, () => count(from.level + i));
    if (promoted) at(slam + 250, () => sound?.fanfare());
    cards.forEach((_, i) =>
      at(first + i * step, () =>
        star && i === cards.length - 1 ? sound?.prize() : sound?.card(),
      ),
    );
    at(first + cards.length * step + 500, settle);
  }
  const back = document.activeElement;
  el.focus({ preventScroll: true });
  el.onclick = () => {
    if (!el.classList.contains("done")) return settle();
    if (el.classList.contains("leaving")) return;
    el.classList.add("leaving");
    setTimeout(() => el.remove(), 200);
    back?.focus?.({ preventScroll: true });
  };
  return () => {
    stop();
    el.remove();
  };
}

// Fills the bar, changes the level as it passes each threshold and then shows
// one celebration for all levels gained. Returns a function that stops it.
export function playXP(
  root,
  before,
  gained,
  { host, delay = 900, sound, paint, opened = [] } = {},
) {
  const box = root.querySelector(".xpReport");
  const start = progress(before),
    end = progress(before + gained);
  const fill = box.querySelector(".xpBar i"),
    now = box.querySelector(".xpNow"),
    left = box.querySelector(".xpLeft"),
    crest = box.querySelector(".xpIcon"),
    badge = box.querySelector("em");
  let shown = start;
  const show = (p) => {
    fill.style.transform = "scaleX(" + p.share + ")";
    left.textContent = amount(p);
    if (p.level === shown.level) return;
    now.textContent = p.level;
    if (p.rank !== shown.rank) crest.innerHTML = rankIcon(p.rank);
    shown = p;
  };
  const announce = () => {
    if (end.level === start.level) return;
    const extra = end.points - start.points;
    badge.textContent =
      (end.rank > start.rank ? ranks[end.rank] : "Level up") +
      (extra ? " · +" + points(extra) : "");
    badge.hidden = false;
  };
  let cancelled = false,
    clear;
  const party = () => {
    if (!cancelled && host && box.isConnected)
      clear = celebrate(host, start, end, opened, { paint, sound });
  };
  const rose = end.level > start.level;
  if (!gained || calm()) {
    show(end);
    announce();
    if (rose) party();
    return () => {
      cancelled = true;
      clear?.();
    };
  }
  // With a new level the bar first runs into the last threshold and stops there.
  const goal = rose ? levelStart(end.level) - before : gained;
  const duration = Math.min(2200, 1000 + 350 * (end.level - start.level));
  const begin = performance.now() + delay;
  let ticks = 0;
  const flash = () => {
    box.classList.remove("flash");
    void box.offsetWidth;
    box.classList.add("flash");
  };
  const frame = (time) => {
    if (cancelled || !box.isConnected) return;
    const t = Math.min(1, Math.max(0, (time - begin) / duration));
    const level = shown.level;
    if (t < 1) {
      show(progress(before + Math.min(goal * (1 - (1 - t) ** 3), goal - 1)));
      if (t * 24 > ticks + 1) sound?.tick((ticks = Math.floor(t * 24)) / 24);
      if (shown.level > level) {
        sound?.pass();
        flash();
      }
      return requestAnimationFrame(frame);
    }
    if (!rose) return show(end);
    // The bar hits its end before the screen changes.
    fill.style.transform = "none";
    sound?.hit();
    flash();
    setTimeout(() => {
      show(end);
      announce();
      party();
    }, 320);
  };
  requestAnimationFrame(frame);
  return () => {
    cancelled = true;
    clear?.();
  };
}
