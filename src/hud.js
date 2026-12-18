import { FISTS, spare, plateHP, items } from "./rules.js";
import { buildings, roads, limit } from "./world.js";
import { exit, arms, durability } from "./rules.js";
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
  lock: '<path d="M8 13V9A8 8 0 0 1 24 9V13H27V29H5V13ZM12 13H20V9A4 4 0 0 0 12 9ZM14 18V24H18V18Z" fill-rule="evenodd"/>',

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
  repair:
    '<path fill="#ffc15a" d="M2 25l13-13a9 9 0 0 1 11-11l-6 6 5 5 6-6a9 9 0 0 1-11 11L7 30z"/><circle cx="7" cy="25" r="2" fill="#343742"/>',
  med: '<rect x="1" y="8" width="30" height="21" rx="4" fill="#ff5750"/><path d="M9 9V4H23V9H20V7H12V9ZM13 11H19V15H23V21H19V25H13V21H9V15H13Z"/>',
  pack: '<path fill-rule="evenodd" d="M9 6V3Q9 1 11 1H21Q23 1 23 3V6Q29 7 29 14V27Q29 31 25 31H7Q3 31 3 27V14Q3 7 9 6ZM12 6H20V4H12ZM7 18V28H9V21H23V28H25V18ZM10 11V14H22V11Z"/>',
  fist: '<path d="M6 17V9Q9 6 12 9V6Q15 3 18 6V7Q21 4 24 8V10Q29 7 29 13V20L24 25V30H10V26L3 18Q1 13 6 14Z"/><path fill="#243548" d="M10 15H21L17 18H10Z"/>',
  gun3: '<path d="M1 12L17 9H28V7H51V9H55L57 13H72V16H53V18H39Q41 23 47 25L43 30Q35 26 33 18H26L22 26H16L19 17H14L3 22H1Z"/>',
  gun0: '<path d="M1 12L15 10H23V8H25V10H50V8H53V10H57V13H66V12H72V16H57V18H39L42 25L36 27L32 18H27L23 25H18L21 17H13L4 22H1Z"/>',
  helmet:
    '<path fill-rule="evenodd" d="M2 19Q2 3 16 3T30 19H22L19 28H7L5 21H2ZM6 15V17H26V15ZM9 20L11 25H16L17 20Z"/>',
  vest: '<path fill-rule="evenodd" d="M6 2H12Q16 10 20 2H26L25 10L29 14L27 30H5L3 14L7 10ZM10 11V14H22V11ZM8 19V26H11V19ZM14 19V26H18V19ZM21 19V26H24V19Z"/>',
  optic:
    '<path fill-rule="evenodd" d="M5 23V12Q5 3 16 3T27 12V23ZM9 20H23V12Q23 7 16 7T9 12ZM3 25H29V30H3Z"/><circle cx="16" cy="14" r="2"/>',
  scope:
    '<path d="M1 9H8V11H14V8H19V11H23L30 7V22L23 18H19V23H23V26H10V23H14V18H8V20H1Z"/>',
  silencer:
    '<g transform="rotate(-32 16 16)"><path d="M1 11H5V21H1ZM7 10H25V22H7ZM26 10H30V22H26Z"/></g>',
  grip: '<path d="M6 3H26V8H6ZM9 10H23L21 15V25H23V29H9V25H11V15Z"/>',
  angle:
    '<path fill-rule="evenodd" d="M1 6H31V12L25 24H16L5 14H1ZM13 13L19 20H22L25 13Z"/>',
  bolt: '<path d="M18 1L4 18H14L11 31L28 12H18L22 1Z"/>',
  gun1: '<path d="M16 5H57V14H39L36 20H29L26 30H15L20 14H16ZM30 14L29 18H35L37 14Z" fill-rule="evenodd"/>',
  gun2: '<path d="M1 12H17L20 10H46V12H71V16H48L46 18H33V23H26V18H21L18 24H13L15 17L1 23ZM14 3H21V4H34V2H42V9H34V7H21V9H14Z"/>',
  chip: '<path fill-rule="evenodd" d="M4 4H28V28H4ZM9 9V23H23V9ZM12 12H20V20H12Z"/>',
  gem: '<path d="M2 12L9 4H23L30 12 16 30ZM9 14L16 25 23 14Z" fill-rule="evenodd"/>',
  coin: '<circle cx="16" cy="16" r="12" stroke="currentColor" fill="none" stroke-width="4"/><path d="M16 7L23 16 16 25 9 16Z"/>',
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
  const s = Math.min(1.25, innerWidth / 1230, innerHeight / 710);
  document.documentElement.style.setProperty("--s", s);
}
export function plateMeter(vest) {
  const segments = Array.from({ length: vest.plates }, (_, i) => {
    const fill = Number(i < vest.hp / plateHP);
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
export function gear(p) {
  $("timer").textContent = [Math.floor(p.time / 60), Math.floor(p.time % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  $("kills").textContent = p.kills;
  $("life").style.width = p.hp + "%";
  const vest = items[p.worn.vest],
    bar = $("armor");
  if (bar.dataset.id !== (p.worn.vest ?? "")) {
    bar.dataset.id = p.worn.vest ?? "";
    bar.innerHTML = vest ? plateMeter(vest) : "";
    $("vestCondition").textContent = vest ? vest.durability + "%" : "";
    $("armorNum").textContent = (vest?.hp ?? 0) / plateHP;
  }
  const quickItems = p.quickSlots;
  $("bleeding").hidden = !p.bleeding;
  if (p.bleeding)
    $("bleeding").textContent =
      "BLEEDING · [" + (quickItems.indexOf("bandage") + 3) + "] Bandage";
  $("lifeNum").textContent = p.hp;
  $("count").textContent = p.ammo[p.index] ?? "";
  $("stock").textContent =
    p.index === FISTS ? "" : "/ " + (spare(p) === Infinity ? "∞" : spare(p));
  $("gunName").textContent = arms[p.index]?.name ?? "Fists";
  $("staminaNum").textContent = Math.ceil(p.stamina);
  $("stamina").style.width = p.stamina + "%";
  $("stamina").classList.toggle("tired", p.exhausted);
  $("helmetStatus").hidden = !p.worn.helmet;
  $("vestStatus").hidden = !p.worn.vest;
  $("condition").textContent = durability(p) + "%";
  $("condition").style.color = durability(p) <= 25 ? "#ff996a" : "#fff";
  const key = [
    p.index,
    p.primary,
    p.sidearm,
    ...quickItems,
    ...quickItems.map((id) => p[id]),
  ].join();
  if ($("slots").dataset.key === key) return;
  $("slots").dataset.key = key;
  $("slots").innerHTML = [
    p.primary == null ? "gun0" : "gun" + p.primary,
    "gun1",
    ...quickItems.map((id) => items[id].icon),
  ]
    .map(
      (name, i) =>
        '<div class="slot ' +
        ((i === 0 && p.primary == null) || (i === 1 && p.sidearm == null)
          ? "emptyWeapon "
          : "") +
        (i === (p.index === 1 || p.index === FISTS ? 1 : 0) ? "active" : "") +
        '"><span>' +
        (i + 1) +
        "</span>" +
        icon(name) +
        (i >= 2 ? "<b>" + p[quickItems[i - 2]] + "</b>" : "") +
        "</div>",
    )
    .join("");
}
export function mapDraw(trees) {
  const tex = document.createElement("canvas");
  tex.width = tex.height = 380;
  const t = tex.getContext("2d");
  t.fillStyle = "#648953";
  t.fillRect(0, 0, 380, 380);
  t.translate(190, 190);
  const span = 2 * (limit + 5);
  t.scale(380 / span, 380 / span);
  for (let i = 0; i < 450; i++) {
    t.fillStyle = ["#a6bd604b", "#416e4b46", "#53804280"][i % 3];
    t.beginPath();
    t.arc(
      Math.sin(32 * i) * 45,
      Math.sin(i * 8) * 46,
      3 + (i % 5),
      0,
      Math.PI * 2,
    );
    t.fill();
  }
  t.lineCap = t.lineJoin = "round";
  for (const path of roads) {
    t.strokeStyle = "#c9b57a";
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
  t.lineWidth = 0.25;
  t.strokeStyle = "#efffd84a";
  const edge = span / 2;
  for (let i = -edge; i <= edge; i += span / 6) {
    t.beginPath();
    t.moveTo(i, -edge);
    t.lineTo(i, edge);
    t.moveTo(-edge, i);
    t.lineTo(edge, i);
    t.stroke();
  }
  const c = $("map").getContext("2d");
  return function (x, z, yaw) {
    c.fillStyle = "#182a2c";
    c.fillRect(0, 0, 380, 380);
    c.save();
    c.translate(190, 169);
    c.scale(332 / span, 332 / span);
    c.drawImage(tex, -span / 2, -span / 2, span, span);
    c.strokeStyle = "#b9ffdf";
    c.lineWidth = 0.57;
    c.setLineDash([1.5, 1.6]);
    c.beginPath();
    c.moveTo(x, z);
    c.lineTo(exit.x, exit.z);
    c.stroke();
    c.setLineDash([]);
    c.save();
    c.translate(exit.x, exit.z);
    c.rotate(Math.PI / 4);
    c.fillStyle = "#194746";
    c.fillRect(-3, -3, 6, 6);
    c.strokeStyle = "#3dffb8";
    c.lineWidth = 1;
    c.strokeRect(-3, -3, 6, 6);
    c.restore();
    c.translate(x, z);
    c.rotate(yaw);
    c.fillStyle = "#ffffff47";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-8, -14);
    c.lineTo(8, -14);
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = "#142034";
    c.fillStyle = "#ffdc24";
    c.beginPath();
    c.moveTo(0, -5);
    c.lineTo(3.9, 3.8);
    c.lineTo(0, 2.4);
    c.lineTo(-3.9, 3.8);
    c.closePath();
    c.stroke();
    c.fill();
    c.restore();
    c.font = "italic 800 36px barlow-condensed";
    c.fillStyle = "white";
    c.fillText("N", 17, 42);
    const region =
      x < -41 && z < -22
        ? "FIELD CLINIC"
        : x > 40 && z < -9
          ? "WATERWORKS"
          : z > 46
            ? "TIMBER YARD"
            : z < -37 && x < -5
              ? "NORTH DEPOT"
              : z > 18
                ? "SOUTH BASE"
                : z > -9
                  ? "WATCHTOWER"
                  : z > -28
                    ? "WAREHOUSES"
                    : "LANDING PAD";
    if ($("place").textContent !== region) $("place").textContent = region;
  };
}
