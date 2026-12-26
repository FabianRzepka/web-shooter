import { lentInHand,
  FISTS,
  spare,
  magRounds,
  gunCap,
  perk,
  staminaMax,
  plateHP,
  items,
  mounts,
  quickKey,
  bleedCure,
  fragsAtHand,
  inQuick,
} from "./rules.js";
import { buildings, roads } from "./world.js";
import { elevation } from "./terrain.js";
import {
  limit,
  north,
  south,
  safeSpot,
  tunnels,
  fence,
  gates,
  breach,
  tower,
  watchtowers,
  barricades,
  vehicles,
  barracks,
  cabins,
  tents,
} from "./sector.js";
import { exits, arms, durability } from "./rules.js";
import { locationAt, locations } from "./locations.js";
import { back, east, entrance, front, inner, rooms, service, vaults, west } from "./bunkerPlan.js";
export const $ = (id) => document.getElementById(id);
const shapes = {
  shield:
    '<path fill-rule="evenodd" d="M16 1L29 6V14Q29 24 16 31Q3 24 3 14V6ZM16 5L7 9V14Q7 21 16 26Z"/>',
  plate:
    '<path fill-rule="evenodd" d="M5 8L10 2H22L27 8V28Q27 30 25 30H7Q5 30 5 28ZM10 10V13H22V10ZM10 22V24H22V22Z"/>',
  play: '<path d="M6 4Q6 1 9 3L29 15Q30 16 29 17L9 29Q6 31 6 28Z"/>',
  bot: '<path d="M6 15Q6 4 16 4T26 15L29 19H3ZM7 20H25L22 26L16 29L10 26Z"/>',
  cube: '<path fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2.3" d="M16 2L29 9V23L16 30 3 23V9ZM3 9L16 16L29 9M16 16V30M9 5.7L22 12.7"/>',
  enter:
    '<path d="M26 6V20H6M13 13L6 20L13 27" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  rotate:
    '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M11 23C-4 21 -1 9 16 9C33 9 36 21 21 23M25 17L20 23L26 27"/>',
  download:
    '<path d="M16 3V20M9 13L16 20L23 13M4 20V27H28V20" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  check: '<path d="M5 17 9 13 14 18 24 7 28 11 14 26Z"/>',
  // An arrow that turns back: goes back after the raid.
  lent: '<path d="M12 3L2 12 12 21V15H20A4.5 4.5 0 0 1 20 24H8V30H20A10.5 10.5 0 0 0 20 9H12Z"/>',
  lock: '<path d="M8 13V9A8 8 0 0 1 24 9V13H27V29H5V13ZM12 13H20V9A4 4 0 0 0 12 9ZM14 18V24H18V18Z" fill-rule="evenodd"/>',

  point:
    '<path fill="currentColor" d="M16 2l4.2 9.1 9.9 1.1-7.4 6.7 2.1 9.8L16 23.7l-8.8 5 2.1-9.8-7.4-6.7 9.9-1.1Z"/>',
  badge:
    '<path fill="#14243a" stroke="#ffce34" stroke-width="2" d="M3 5L16 2 29 5V20L16 30 3 20Z"/><path fill="#ffce34" d="M6 17L14 7 19 14 22 10 27 17H22L19 19 14 13 11 17Z M8 19L16 22 24 19 16 26Z"/>',
  clock:
    '<circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 7H18V15L24 19 22 22 15 17Z"/>',
  skull:
    '<path fill-rule="evenodd" d="M4 20V12Q4 2 16 2T28 12V20L23 22V29H19V25H17V29H14V25H12V29H9V22ZM8 12V18H14V14ZM24 12V18H18V14Z"/>',
  plus: '<path d="M11 2H21V11H30V21H21V30H11V21H2V11H11Z"/>',
  exit: '<path d="M14 2H3V30H14V26H7V6H14ZM19 5L30 16 19 27 16 24 22 18H10V14H22L16 8Z"/>',
  settings:
    '<path fill-rule="evenodd" d="M12 2H20L21 6 25 8 29 8 32 14 28 17 28 20 30 24 24 29 20 26 17 27 15 31 8 29 8 25 5 22 1 22 0 15 4 13 5 10 4 6 10 3 12 6ZM16 10A6 6 0 1 0 16.1 10Z"/>',
  volume:
    '<path d="M2 11H8L17 4V28L8 21H2Z"/><path d="M20 10Q27 16 20 22M24 5Q36 16 24 27" fill="none" stroke="currentColor" stroke-width="3"/>',
  mute: '<path d="M2 11H8L17 4V28L8 21H2ZM20 13L23 10 26 13 29 10 32 13 29 16 32 19 29 22 26 19 23 22 20 19 23 16Z"/>',
  keys: '<rect x="1" y="5" width="30" height="22" rx="3" stroke="currentColor" stroke-width="2" fill="none"/><path stroke="currentColor" stroke-width="3" stroke-dasharray="3 2" d="M5 11H28M5 16H28"/><path d="M9 20H23V23H9Z"/>',
  go: '<path d="M0 3H8L17 16 8 29H0L9 16ZM14 3H22L31 16 22 29H14L23 16Z"/>',
  ammo: '<path d="M4 27V10L7 4 10 10V27ZM13 27V7L16 1 19 7V27ZM22 27V10L25 4 28 10V27ZM4 28H28V31H4Z"/>',
  bandage:
    '<g transform="rotate(-45 16 16)"><rect x="1" y="9" width="30" height="14" rx="6" fill="#ffe1b3"/><rect x="10" y="10" width="12" height="12" rx="2" fill="#fff"/><path fill="#dc4141" d="M15 12h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/></g>',
  frag: '<path fill-rule="evenodd" d="M12 2H20V5H26V8L23 9V17H20V8H12ZM16 10A10 10 0 1 1 15.9 10ZM10 18V20H22V18ZM10 23V25H22V23Z"/>',
  can: '<path fill-rule="evenodd" d="M10 1H22V4L25 7V26L22 31H10L7 26V7L10 4ZM17 9L11 19H15L14 26 21 15H17Z"/>',
  repair:
    '<path fill="#ffc15a" d="M2 25l13-13a9 9 0 0 1 11-11l-6 6 5 5 6-6a9 9 0 0 1-11 11L7 30z"/><circle cx="7" cy="25" r="2" fill="#343742"/>',
  med: '<rect x="1" y="8" width="30" height="21" rx="4" fill="#ff5750"/><path d="M9 9V4H23V9H20V7H12V9ZM13 11H19V15H23V21H19V25H13V21H9V15H13Z"/>',
  pouch:
    '<path fill-rule="evenodd" d="M5 9H27V28Q27 30 25 30H7Q5 30 5 28ZM9 3H23V9H9ZM11 5V7H21V5ZM9 13V16H23V13Z"/>',
  pack: '<path fill-rule="evenodd" d="M9 6V3Q9 1 11 1H21Q23 1 23 3V6Q29 7 29 14V27Q29 31 25 31H7Q3 31 3 27V14Q3 7 9 6ZM12 6H20V4H12ZM7 18V28H9V21H23V28H25V18ZM10 11V14H22V11Z"/>',
  fist: '<path d="M6 17V9Q9 6 12 9V6Q15 3 18 6V7Q21 4 24 8V10Q29 7 29 13V20L24 25V30H10V26L3 18Q1 13 6 14Z"/><path fill="#243548" d="M10 15H21L17 18H10Z"/>',
  knife:
    '<path d="M31 1Q30 12 22 19L16 13 26 3Q28 1 31 1Z"/><path d="M12 11L21 20 19 22 16 20 5 31 1 27 12 16 10 13Z"/>',
  gun3: '<path d="M1 12L17 9H28V7H51V9H55L57 13H72V16H53V18H39Q41 23 47 25L43 30Q35 26 33 18H26L22 26H16L19 17H14L3 22H1Z"/>',
  gun0: '<path d="M1 12L15 10H23V8H25V10H50V8H53V10H57V13H66V12H72V16H57V18H39L42 25L36 27L32 18H27L23 25H18L21 17H13L4 22H1Z"/>',
  helmet:
    '<path fill-rule="evenodd" d="M2 19Q2 3 16 3T30 19H22L19 28H7L5 21H2ZM6 15V17H26V15ZM9 20L11 25H16L17 20Z"/>',
  vest: '<path fill-rule="evenodd" d="M6 2H12Q16 10 20 2H26L25 10L29 14L27 30H5L3 14L7 10ZM10 11V14H22V11ZM8 19V26H11V19ZM14 19V26H18V19ZM21 19V26H24V19Z"/>',
  optic:
    '<path fill-rule="evenodd" d="M5 23V12Q5 3 16 3T27 12V23ZM9 20H23V12Q23 7 16 7T9 12ZM3 25H29V30H3Z"/><circle cx="16" cy="14" r="2"/>',
  scope:
    '<path d="M1 9H8V11H14V8H19V11H23L30 7V22L23 18H19V23H23V26H10V23H14V18H8V20H1Z"/>',
  zoomScope:
    '<path d="M1 13H8V15H14V12H19V15H23L30 11V26L23 22H19V26H23V29H10V26H14V22H8V24H1ZM11 2H14V5H17V8H14V11H11V8H8V5H11Z"/>',
  phantom:
    '<g transform="rotate(-32 16 16)"><path d="M0 12H32V20H0Z"/></g>',
  silencer:
    '<g transform="rotate(-32 16 16)"><path d="M1 11H5V21H1ZM7 10H25V22H7ZM26 10H30V22H26Z"/></g>',
  grip: '<path d="M6 3H26V8H6ZM9 10H23L21 15V25H23V29H9V25H11V15Z"/>',
  stock:
    '<path fill-rule="evenodd" d="M1 9H14L28 6H31V26H27L22 18H14V14H1ZM19 10V14H26V10Z"/>',
  brake:
    '<g transform="rotate(-32 16 16)"><path fill-rule="evenodd" d="M2 11H8V21H2ZM9 9H30V23H9ZM13 12V20H16V12ZM19 12V20H22V12ZM25 12V20H27V12Z"/></g>',
  angle:
    '<path fill-rule="evenodd" d="M1 6H31V12L25 24H16L5 14H1ZM13 13L19 20H22L25 13Z"/>',
  boltPart:
    '<path fill-rule="evenodd" d="M1 8H25V10H30V15H25V17H19L23 24A4 4 0 1 1 19 26L14 17H1ZM4 11V14H11V11Z"/>',
  bolt: '<path d="M18 1L4 18H14L11 31L28 12H18L22 1Z"/>',
  gun4: '<path d="M1 12L15 10H23V8H25V10H43V8H46V10H50V13H55V12H60V16H50V18H39L41 29L35 30L32 18H27L23 25H18L21 17H13L4 22H1Z"/>',
  gun1: '<path d="M16 5H57V14H39L36 20H29L26 30H15L20 14H16ZM30 14L29 18H35L37 14Z" fill-rule="evenodd"/>',
  gun2: '<path d="M1 12H17L20 10H46V12H71V16H48L46 18H33V23H26V18H21L18 24H13L15 17L1 23ZM14 3H21V4H34V2H42V9H34V7H21V9H14Z"/>',
  gym: '<path d="M1 13H4V19H1ZM5 9H10V23H5ZM11 14H21V18H11ZM22 9H27V23H22ZM28 13H31V19H28Z"/>',
  chip: '<path fill-rule="evenodd" d="M4 4H28V28H4ZM9 9V23H23V9ZM12 12H20V20H12Z"/>',
  gem: '<path d="M2 12L9 4H23L30 12 16 30ZM9 14L16 25 23 14Z" fill-rule="evenodd"/>',
  coin: '<circle cx="16" cy="16" r="12" stroke="currentColor" fill="none" stroke-width="4"/><path d="M16 7L23 16 16 25 9 16Z"/>',
  crate:
    '<path fill-rule="evenodd" d="M3 6H29V26H3ZM7 10V14H25V10ZM7 18V22H25V18ZM14 13H18V19H14Z"/>',
  key: '<path fill-rule="evenodd" d="M19 14a9 9 0 1 0-5 5l11 11h5v-6h-4v-4h-3v-3zM7 10a3 3 0 1 1 6 0 3 3 0 1 1-6 0"/>',
  bullion:
    '<path d="M2 23l4-9h13l-4 9zm16-9 4-5h6l-6 5zm0 9 5-7 6-5 2 6-9 6zM7 12l6-5h8l-5 5z"/>',
};
export function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 ' +
    (name.startsWith("gun") ? "74" : "32") +
    ' 32" fill="currentColor">' +
    shapes[name] +
    "</svg>"
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((n) => (n.innerHTML = icon(n.dataset.icon)));
const headings = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
for (let j = -54; j <= 54; j++) {
  const degree = (j * 5 + 720) % 360;
  const tick = document.createElement("span");
  if (!(degree % 45)) {
    tick.className = "dir";
    tick.textContent = headings[degree / 45];
  } else if (!(degree % 15)) tick.textContent = degree;
  $("ruler").append(tick);
}
export function resizeHud() {
  document.documentElement.style.setProperty(
    "--inventory-scale",
    Math.min(1, innerWidth / 1240, innerHeight / 840),
  );
  // The stash in the menu shares the height with the tab bar.
  document.documentElement.style.setProperty(
    "--hub-scale",
    Math.min(1, innerWidth / 1240, (innerHeight - 72) / 800),
  );
  // In the briefing also with the bar at the bottom.
  document.documentElement.style.setProperty(
    "--prep-scale",
    Math.min(1, innerWidth / 1240, (innerHeight - (innerHeight > 820 ? 168 : 132)) / 745),
  );
  const s = Math.min(1.25, innerWidth / 1230, innerHeight / 710);
  document.documentElement.style.setProperty("--s", s);
}
export function plateMeter(vest) {
  const segments = Array.from({ length: vest.plates }, (_, i) => {
    const fill = Math.min(1, Math.max(0, vest.hp / plateHP - i));
    return '<span><u style="width:' + fill * 100 + '%"></u></span>';
  }).join("");
  return (
    '<em class="plateMeter" aria-label="' +
    vest.hp / plateHP +
    " / " +
    vest.plates +
    ' plates">' +
    segments +
    "</em>"
  );
}
export function gear(p, supply, fragOut = false) {
  $("timer").textContent = [Math.floor(p.time / 60), Math.floor(p.time % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  $("kills").textContent = p.kills;
  const life = $("life"),
    track = life.parentElement;
  const hp = p.hp + "%";
  const previous = track.style.getPropertyValue("--hp");
  if (previous !== hp) {
    track.classList.toggle("losingHealth", p.hp < parseFloat(previous));
    track.style.setProperty("--hp", hp);
    track.closest(".line").classList.toggle("lowHealth", p.hp <= 30);
  }
  const heal = items[supply?.id]?.heal ? perk(p, supply.id) : 0;
  $("lifePreview").style.width = Math.min(100 - p.hp, heal) + "%";
  const bleeding = p.bleeding && p.hp > 0,
    wound = $("bleedEdges");
  wound.hidden = !bleeding;
  if (bleeding) {
    wound.style.setProperty("--loss", (1 - p.hp / 100).toFixed(2));
    // Every point lost to the wound lands as a heartbeat at the edges.
    if (previous !== hp)
      wound.firstElementChild.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 850,
        easing: "ease-out",
      });
  }
  const vest = items[p.worn.vest],
    bar = $("armor");
  if (bar.dataset.id !== (p.worn.vest ?? "")) {
    bar.dataset.id = p.worn.vest ?? "";
    bar.innerHTML = vest ? plateMeter(vest) : "";
  }
  const quickItems = p.quickSlots;
  $("bleeding").hidden = !p.bleeding;
  if (p.bleeding) {
    const cure = bleedCure(p);
    $("bleeding").textContent = cure
      ? "BLEEDING · [" + (quickItems.indexOf(cure) + quickKey) + "] " + items[cure].name
      : "BLEEDING · [Tab] Bandage";
  }
  $("lifeNum").textContent = p.hp;
  // A grenade in the hand shows how many are left, without end on the range.
  const endless = p.reserve[0] === Infinity;
  $("count").textContent = fragOut ? (endless ? "∞" : fragsAtHand(p)) : (p.ammo[p.index] ?? "");
  $("stock").textContent =
    p.index === FISTS || fragOut ? "" : spare(p) === Infinity ? "∞" : spare(p);
  const gun = arms[p.index],
    rounds = p.ammo[p.index],
    size = gunCap(p, p.index);
  // One mark per magazine, as high as it is full.
  const marks = fragOut || spare(p) === Infinity ? [] : magRounds(p),
    tallest = Math.max(size, ...marks),
    look = p.index + ":" + size + ":" + marks.join();
  if ($("mags").dataset.look !== look) {
    $("mags").dataset.look = look;
    $("mags").innerHTML =
      marks
        .slice(0, 6)
        .map((n) => '<i style="--full:' + n / tallest + '"></i>')
        .join("") + (marks.length > 6 ? "<b>+" + (marks.length - 6) + "</b>" : "");
  }
  $("ammo").dataset.level = !gun || fragOut
    ? ""
    : rounds === 0
      ? "empty"
      : rounds <= size * 0.2
        ? "low"
        : "";
  nameGun(fragOut ? items.frag.name : gun?.name ?? items[p.worn.melee]?.name ?? "Fists");
  const breath = staminaMax(p);
  $("stamina").style.width = (100 * p.stamina) / breath + "%";
  $("stamina").classList.toggle("tired", p.exhausted);
  $("stamina").classList.toggle("boosted", p.boost > 0);
  $("stamina").closest(".line").classList.toggle("rested", p.stamina >= breath);
  $("helmetStatus").hidden = !p.worn.helmet;
  $("vestStatus").hidden = !p.worn.vest;
  const helmet = durability(p);
  $("helmetStatus").dataset.wear =
    helmet <= 25 ? "bad" : helmet <= 60 ? "worn" : "";
  $("helmetStatus").ariaLabel = "Helmet " + helmet + "%";
  // Grenades without a slot of their own still answer to G from the backpack.
  const looseFrags = inQuick(p, "frag") ? 0 : fragsAtHand(p);
  const key = [
    p.index,
    p.primary,
    p.sidearm,
    p.worn.melee,
    ...mounts.map(slot => p.mods?.[p.primary]?.[slot]),
    ...mounts.map(slot => p.mods?.[p.sidearm]?.[slot]),
    ...quickItems,
    ...quickItems.map((id) => p[id]),
    looseFrags,
    p.lent,
    !!slotArt,
    !!fragOut,
  ].join();
  if ($("slots").dataset.key === key) return;
  $("slots").dataset.key = key;
  const active = fragOut ? -1 : p.index === FISTS ? 2 : p.index === 1 ? 1 : 0;
  const knife = items[p.worn.melee];
  $("slots").innerHTML = [
    weaponSlot(0, p.primary, active === 0, p.mods?.[p.primary], lentInHand(p, p.primary)),
    weaponSlot(1, p.sidearm, active === 1, p.mods?.[p.sidearm], lentInHand(p, p.sidearm)),
    '<div class="slot melee' +
      (active === 2 ? " active" : "") +
      '" title="' +
      (knife?.name ?? "Fists") +
      '"' +
      (knife ? ' data-product="' + p.worn.melee + '"' : "") +
      '><span>3</span>' +
      (knife ? "<i></i>" : icon("fist")) +
      "</div>",
    // An empty slot shows only its key.
    ...(looseFrags ? [...quickItems, "frag"] : quickItems).map(
      (id, i) =>
        !((id === "frag" ? p.frag || looseFrags : p[id]) || (id === "frag" && fragOut))
          ? '<div class="slot vacant"><span>' + (i + quickKey) + "</span></div>"
          : '<div class="slot' +
        (id === "frag" && fragOut ? " active" : "") +
        '" data-product="' +
        id +
        '"><span>' +
        (id === "frag" ? "G" : i + quickKey) +
        "</span><i></i>" +
        "<b>" +
        (id === "frag" ? p.frag || looseFrags : p[id]) +
        "</b></div>",
    ),
  ].join("");
  slotPaint?.($("slots"));
}

// The name shows for a moment after a swap, then leaves only the numbers.
let nameTimer;
function nameGun(name) {
  const label = $("gunName");
  if (label.textContent === name) return;
  label.textContent = name;
  label.classList.add("fresh");
  clearTimeout(nameTimer);
  nameTimer = setTimeout(() => label.classList.remove("fresh"), 2200);
}

// Quick slots show the same pictures as the inventory. game.js brings the painter.
let slotPaint = null;
export function useSlotPaint(paint) {
  slotPaint = paint;
  $("slots").dataset.key = "";
}
// The white base and its mounted parts share a projection, independent of skins.
let slotArt = null;
export function useSlotArt(images) {
  slotArt = images;
  const slots = document.getElementById("slots");
  if (slots) slots.dataset.key = "";
}
function weaponSlot(i, gun, active, mods, lent) {
  const empty = gun == null,
    shown = gun ?? (i === 0 ? 0 : 1);
  const classes =
    "slot weapon " +
    (i === 0 ? "main" : "side") +
    (empty ? " emptyWeapon" : "") +
    (active ? " active" : "");
  const grade = empty ? "" : items[gunItem(shown)].grade;
  return `<div class="${classes} ${grade}"><span>${i + 1}</span>${weaponArt(shown, mods, empty)}${lent ? lentMark() : ""}</div>`;
}
// The mark of a gun from a kit card.
export const lentMark = () =>
  '<s class="lentMark" title="From a kit card · Goes back after the raid">' + icon("lent") + "</s>";
export function weaponArt(shown, mods, empty = false) {
  const look = slotArt?.[shown];
  if (!look) return icon("gun" + shown);
  const layers = empty ? [] : mounts.map(slot => look.parts[mods?.[slot]]).filter(Boolean);
  return (
    '<img alt="" draggable="false" src="' +
    (empty ? look.outline : look.art) +
    '">' +
    layers.map(src => '<img class="mounted" alt="" draggable="false" src="' + src + '">').join("")
  );
}
const gunItem = (gun) => Object.keys(items).find((k) => items[k].gun === gun);
export function mapDraw(trees) {
  const tex = document.createElement("canvas");
  const width = 320,
    height = 272,
    left = -160,
    top = -136,
    pixels = 5;
  tex.width = width * pixels;
  tex.height = height * pixels;
  const t = tex.getContext("2d");
  t.scale(pixels, pixels);
  t.translate(-left, -top);
  t.fillStyle = "#233d43";
  t.fillRect(left, top, width, height);
  t.beginPath();
  t.rect(-limit, north, 2 * limit, south - north);
  for (const area of tunnels)
    t.rect(
      area.west,
      area.north,
      area.east - area.west,
      area.south - area.north,
    );
  t.fillStyle = "#536559";
  t.fill();
  t.lineWidth = 0.45;
  t.strokeStyle = "#b9c9a1";
  t.stroke();
  t.clip();
  for (let i = 0; i < 760; i++) {
    t.fillStyle = ["#a6bd604b", "#416e4b46", "#53804280"][i % 3];
    t.beginPath();
    t.arc(
      Math.sin(32 * i) * limit,
      Math.sin(i * 8) * south,
      3 + (i % 5),
      0,
      Math.PI * 2,
    );
    t.fill();
  }
  // Shade the same slopes the player walks, under roads and landmarks.
  for (let z = north; z < south; z++)
    for (let x = -limit; x < limit; x++) {
      const y = elevation(x, z);
      if (!y) continue;
      const light = y - elevation(x - 1, z - 1) + y * 0.08;
      t.fillStyle = light > 0 ? "#ffe5a0" : "#122c34";
      t.globalAlpha = Math.min(0.55, Math.abs(light) * 0.65);
      t.fillRect(x, z, 1, 1);
    }
  t.globalAlpha = 1;
  // Each location has the colour of its signs.
  for (const { x, z, w, d, color } of locations) {
    t.fillStyle = t.strokeStyle = "#" + color.toString(16).padStart(6, "0");
    t.globalAlpha = 0.5;
    t.fillRect(x - w / 2, z - d / 2, w, d);
    t.globalAlpha = 1;
    t.lineWidth = 0.7;
    t.strokeRect(x - w / 2, z - d / 2, w, d);
  }
  t.lineCap = t.lineJoin = "round";
  for (const path of roads) {
    t.strokeStyle = "#ae9f83";
    t.lineWidth = 3.4;
    t.beginPath();
    path.forEach(([x, z]) => t.lineTo(x, z));
    t.stroke();
  }
  for (const [x, z] of trees) {
    t.fillStyle = "#1f573e";
    t.beginPath();
    t.arc(x, z, 1.43, 0, Math.PI * 2);
    t.fill();
  }
  for (const [x, z, w, d] of buildings) {
    t.fillStyle = "#3c4848";
    t.fillRect(x - w / 2 - 1, z - d / 2, w + 1, d + 1);
    t.fillStyle = "#c9b6a1";
    t.fillRect(x - w / 2, z - d / 2, w, d);
    t.fillStyle = "#8c8380";
    t.fillRect(x, z - d / 2, w / 2, d);
  }
  // The bunker lies below its roof, so its plan is drawn with the rooms.
  t.fillStyle = "#2a3532";
  t.fillRect(west - 0.8, front - 0.8, east - west + 1.6, back - front + 1.6);
  t.fillStyle = "#c9b6a1";
  for (const { x0, x1, z0, z1 } of rooms)
    t.fillRect(x0 + 0.35, z0 + 0.35, x1 - x0 - 0.7, z1 - z0 - 0.7);
  for (const { x, z } of [...vaults, ...inner]) t.fillRect(x - 1.1, z - 0.5, 2.2, 1);
  t.fillStyle = "#84eacc";
  t.fillRect(entrance.x - entrance.w / 2, front - 1.4, entrance.w, 2);
  t.fillRect(east - 0.6, service.z - service.w / 2, 2, service.w);
  t.fillStyle = "#333b37";
  for (const [x, z, w, d] of barricades) t.fillRect(x - w / 2, z - d / 2, w, d);
  for (const [x, z] of vehicles) t.fillRect(x - 1.25, z - 2.5, 2.5, 5);
  t.fillStyle = "#433e36";
  for (const [x, z] of [tower, ...watchtowers])
    t.fillRect(x - 2.5, z - 2.5, 5, 5);
  for (const [x, z, w, d] of tents) {
    t.fillStyle = "#989763";
    t.fillRect(x - w / 2, z - d / 2, w, d);
    t.fillStyle = "#656a46";
    t.fillRect(x, z - d / 2, w / 2, d);
  }
  for (const [x, z, X, Z] of fence) {
    t.strokeStyle = "#ded3ad";
    t.lineWidth = 0.9;
    t.beginPath();
    t.moveTo(x, z);
    t.lineTo(X, Z);
    t.stroke();
  }
  for (const tunnel of tunnels) {
    t.fillStyle = "#304755";
    t.fillRect(tunnel.west, tunnel.north, 26, 10);
    t.fillStyle = "#84eacc";
    for (const z of [tunnel.north, tunnel.south])
      t.fillRect(tunnel.west, z, 26, 0.28);
  }
  t.lineWidth = 0.18;
  t.strokeStyle = "#efffd84a";
  for (let i = -150; i <= 150; i += 15) {
    t.beginPath();
    t.moveTo(i, top);
    t.lineTo(i, top + height);
    t.moveTo(left, i);
    t.lineTo(left + width, i);
    t.stroke();
  }
  const mini = $("map").getContext("2d");
  // What the small map shows now, and how often it could have been kept.
  let shown = "",
    kept = 0;
  return function (x, z, yaw, exit, golden, markSafe, canvas, drop = null) {
    const full = !!canvas,
      c = full ? canvas.getContext("2d") : mini;
    if (!full) {
      // Steps far below a pixel. A fresh drawing now and then costs little and
      // picks up a font that arrived late.
      const next = [x * 20, z * 20, yaw * 200, (drop?.x ?? 0) * 20, (drop?.z ?? 0) * 20]
        .map(Math.round)
        .concat(exit.x, exit.z, golden, markSafe, !!drop)
        .join();
      if (next === shown && ++kept < 40) return;
      shown = next;
      kept = 0;
    }
    c.save();
    if (full) {
      c.scale(pixels, pixels);
      c.translate(-left, -top);
    } else {
      c.fillStyle = "#233d43";
      c.fillRect(0, 0, 380, 380);
      const midX = Math.max(-101, Math.min(x, 101)),
        midZ = Math.max(-84, Math.min(69, z));
      c.translate(190, 166);
      c.scale(3.2, 3.2);
      c.translate(-midX, -midZ);
      // Only the ground inside the small map, with a rim for the smoothing.
      const west = Math.max(left, Math.floor(midX - 61)),
        north = Math.max(top, Math.floor(midZ - 53)),
        w = Math.min(left + width, west + 122) - west,
        d = Math.min(top + height, north + 122) - north;
      c.drawImage(tex, (west - left) * pixels, (north - top) * pixels, w * pixels, d * pixels, west, north, w, d);
    }
    if (full) c.drawImage(tex, left, top, width, height);
    const zone = locations.find((l) => l.id === golden);
    if (zone) {
      c.fillStyle = "#ffc53d66";
      c.strokeStyle = "#ffd157";
      c.lineWidth = 1.2;
      for (const paint of ["fillRect", "strokeRect"])
        c[paint](zone.x - zone.w / 2, zone.z - zone.d / 2, zone.w, zone.d);
    }
    c.strokeStyle = "#b9ffdf";
    c.lineWidth = 0.42;
    c.setLineDash([1.5, 1.6]);
    c.beginPath();
    c.moveTo(x, z);
    if (Math.abs(x) < limit) c.lineTo(Math.sign(exit.x) * limit, exit.z);
    c.lineTo(exit.x, exit.z);
    c.stroke();
    c.setLineDash([]);
    function tag(text, a, b, color = "#fff4d0") {
      c.font = "700 5.2px barlow-condensed,sans-serif";
      c.textAlign = "center";
      const w = c.measureText(text).width + 3;
      c.fillStyle = "#102536ed";
      c.fillRect(a - w / 2, b - 4.7, w, 7.2);
      c.fillStyle = color;
      c.fillText(text, a, b + 0.3);
    }
    if (full) {
      for (const l of locations)
        tag(l.name, l.x, l.z - l.d / 2 - 4, l === zone ? "#ffd157" : undefined);
      if (zone) tag("GOLD ZONE", zone.x, zone.z + zone.d / 2 + 7, "#ffd157");
      for (const [cx, cz] of cabins) tag("CABIN", cx, cz - 9);
      for (const [i, t] of tunnels.entries()) {
        const open = exits[i] === exit;
        tag(t.name, t.x, t.z - 17, open ? "#75ffce" : "#ff9a86");
        tag(open ? "OPEN EXIT" : "CLOSED", t.x, t.z - 9, open ? "#75ffce" : "#ff9a86");
      }
      tag("N ↑", 146, north);
      if (markSafe) tag("SAFE · 2F", -8, -105, "#ffd157");
      c.strokeStyle = "#ffd157";
      if (markSafe) {
        c.beginPath();
        c.moveTo(-20, -106);
        c.lineTo(safeSpot.x, safeSpot.z);
        c.stroke();
      }
      tag("BREACH", breach[0] - 21, breach[1] + 1, "#efb89a");
      for (const [gx, gz, a] of [
        [...gates[0].slice(0, 2), 0],
        [...gates[1].slice(0, 2), -Math.PI / 2],
        [...breach, Math.PI / 2],
      ]) {
        c.save();
        c.translate(gx, gz);
        c.rotate(a);
        c.strokeStyle = gx === breach[0] ? "#efb89a" : "#f1e4c6";
        c.lineWidth = 0.94;
        c.beginPath();
        c.moveTo(-2, 1.3);
        c.lineTo(0, -1);
        c.lineTo(2, 1.3);
        c.stroke();
        c.restore();
      }
    }
    if (markSafe) {
      c.save();
      c.translate(safeSpot.x, safeSpot.z);
      c.fillStyle = "#ffe082";
      c.strokeStyle = "#462e17";
      c.lineWidth = 0.64;
      c.beginPath();
      c.arc(0, 0, 3.2, 0, 7);
      c.fill();
      c.stroke();
      c.fillStyle = "#462e17";
      c.beginPath();
      c.arc(0, -0.65, 1.05, 0, 7);
      c.fill();
      c.fillRect(-0.49, -0.42, 0.98, 2.18);
      c.restore();
    }
    if (drop) {
      c.save();
      c.translate(drop.x, drop.z);
      c.fillStyle = "#c98bff";
      c.strokeStyle = "#2a1540";
      c.lineWidth = 0.7;
      // A small parachute over a crate.
      c.beginPath();
      c.arc(0, -1.2, 4, Math.PI, 0);
      c.lineTo(1.7, 2);
      c.lineTo(-1.7, 2);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#fff4d0";
      c.fillRect(-1.6, 1.6, 3.2, 2.6);
      c.strokeRect(-1.6, 1.6, 3.2, 2.6);
      c.restore();
      if (full) tag("SUPPLY DROP", drop.x, drop.z - 8, "#dcb4ff");
    }
    for (const point of exits) {
      c.save();
      c.translate(point.x, point.z);
      c.rotate(Math.PI / 4);
      c.fillStyle = "#194746";
      c.fillRect(-3, -3, 6, 6);
      c.strokeStyle = point === exit ? "#3dffb8" : "#e0604c";
      c.lineWidth = 1;
      c.strokeRect(-3, -3, 6, 6);
      if (point !== exit) {
        c.beginPath();
        c.moveTo(-3, 0);
        c.lineTo(3, 0);
        c.moveTo(0, -3);
        c.lineTo(0, 3);
        c.stroke();
      }
      c.restore();
    }
    c.translate(x, z);
    c.rotate(yaw);
    if (full) c.scale(0.65, 0.65);
    c.fillStyle = "#ffffff47";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-8, -14);
    c.lineTo(8, -14);
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = "#142034";
    c.fillStyle = "#f4ffff";
    c.beginPath();
    c.moveTo(0, -5);
    c.lineTo(3.9, 3.8);
    c.lineTo(0, 2.4);
    c.lineTo(-3.9, 3.8);
    c.closePath();
    c.stroke();
    c.fill();
    c.restore();
    if (full) return;
    c.font = "italic 800 36px barlow-condensed";
    c.fillStyle = "white";
    c.fillText("N", 17, 42);
    const tunnel = tunnels.find(
      (t) => x * t.side > limit - 10 && Math.abs(z - t.z) < 5,
    );
    const region = tunnel
      ? tunnel.name + " TUNNEL"
      : (locationAt(x, z)?.name ??
        (cabins.some(([a, b]) => Math.hypot(a - x, b - z) < 12)
          ? "CABIN"
          : z < -48
            ? "NORTH RIDGE"
            : z > 62
              ? "SOUTH WOODS"
              : x < 0
                ? "WEST FIELDS"
                : "EAST FIELDS"));
    if ($("place").textContent !== region) $("place").textContent = region;
  };
}
