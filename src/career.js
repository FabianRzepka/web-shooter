// Level card in the menu, the list of ranks and the experience part of the
// end-of-raid screens. The rules live in ranks.js.
import {
  pointEvery,
  progress,
  rankIcon,
  rankLevel,
  rankMetal,
  ranks,
  xpSources,
} from "./ranks.js";
import { icon } from "./hud.js";
import { items } from "./rules.js";
import { nextUnlocks } from "./shop.js";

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

// What the coming levels put on sale, beside the character.
export function showUnlocks(account, panel) {
  const next = nextUnlocks(account);
  panel.innerHTML =
    "<h2>Next unlocks</h2>" +
    (next.length
      ? next
          .map(
            ({ level, ids }) =>
              "<section><h3>Level " +
              level +
              "</h3><ul>" +
              ids
                .map(
                  (id) =>
                    '<li class="' +
                    items[id].grade +
                    '"><i>' +
                    icon(items[id].icon) +
                    "</i>" +
                    items[id].name +
                    "</li>",
                )
                .join("") +
              "</ul></section>",
          )
          .join("")
      : "<p>Everything in the shop is open.</p>");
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
    "</ol></div>"
  );
}

// `before` is the profile's experience before the raid, `gained` what it added.
export function xpReport(earned, before, gained) {
  const p = progress(before);
  return (
    '<section class="xpReport" aria-label="Experience"><div class="xpRows">' +
    Object.entries(xpSources)
      .filter(([id]) => earned[id])
      .map(([id, label]) => {
        const { count, xp } = earned[id];
        const many = id !== "extract" && id !== "loot";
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

function celebrate(host, from, to, opened) {
  const promoted = to.rank > from.rank,
    earned = to.points - from.points;
  const el = document.createElement("button");
  el.id = "levelUp";
  el.className = "metal" + rankMetal(to.rank) + (promoted ? " promoted" : "");
  el.setAttribute("aria-label", "Level " + to.level + " reached. Continue");
  el.innerHTML =
    '<span class="crest"><i></i>' +
    (promoted ? '<span class="old">' + rankIcon(from.rank) + "</span>" : "") +
    '<span class="new">' +
    rankIcon(to.rank) +
    "</span></span>" +
    "<em>" +
    (promoted ? "New rank" : "Level up") +
    "</em><strong>" +
    to.level +
    "</strong><b>" +
    ranks[to.rank] +
    "</b>" +
    (earned ? "<small>+" + points(earned) + "</small>" : "") +
    (opened.length
      ? "<small class=\"opened\">Now in the shop<span>" +
        opened.map((id) => items[id].name).join(" · ") +
        "</span></small>"
      : "");
  host.append(el);
  let timer;
  const close = () => {
    clearTimeout(timer);
    if (!el.isConnected || el.classList.contains("leaving")) return;
    el.classList.add("leaving");
    setTimeout(() => el.remove(), 200);
  };
  el.onclick = close;
  timer = setTimeout(close, (promoted ? 3400 : 2400) + (opened.length ? 1600 : 0));
  return () => {
    clearTimeout(timer);
    el.remove();
  };
}

// Fills the bar, changes the level as it passes each threshold and then shows
// one celebration for all levels gained. Returns a function that stops it.
export function playXP(
  root,
  before,
  gained,
  { host, delay = 900, onLevel, onRank, opened = () => [] } = {},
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
  if (!gained || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    show(end);
    announce();
    return () => {};
  }
  const duration = Math.min(2600, 1000 + 450 * (end.level - start.level));
  const begin = performance.now() + delay;
  let cancelled = false,
    clear;
  const frame = (time) => {
    if (cancelled || !box.isConnected) return;
    const t = Math.min(1, Math.max(0, (time - begin) / duration));
    const level = shown.level;
    show(t < 1 ? progress(before + gained * (1 - (1 - t) ** 3)) : end);
    if (shown.level > level) {
      onLevel?.(shown.level);
      box.classList.remove("flash");
      void box.offsetWidth;
      box.classList.add("flash");
    }
    if (t < 1) return requestAnimationFrame(frame);
    announce();
    if (end.level > start.level && host) {
      if (end.rank > start.rank) onRank?.();
      clear = celebrate(host, start, end, opened(start.level, end.level));
    }
  };
  requestAnimationFrame(frame);
  return () => {
    cancelled = true;
    clear?.();
  };
}
