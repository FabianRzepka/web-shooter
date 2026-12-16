import { buildings, roads } from "./world.js";
import { exit, arms, items } from "./rules.js";
export const $ = (id) => document.getElementById(id);
const shapes = {
  badge:
    '<path fill="#14243a" stroke="#ffce34" stroke-width="2" d="M3 5L16 2 29 5V20L16 30 3 20Z"/><path fill="#ffce34" d="M6 17L14 7 19 14 22 10 27 17H22L19 19 14 13 11 17Z M8 19L16 22 24 19 16 26Z"/>',
  clock:
    '<circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 7H18V15L24 19 22 22 15 17Z"/>',
  skull:
    '<path fill-rule="evenodd" d="M4 20V12Q4 2 16 2T28 12V20L23 22V29H19V25H17V29H14V25H12V29H9V22ZM8 12V18H14V14ZM24 12V18H18V14Z"/>',
  shield: '<path d="M3 5L16 1 29 5V15Q28 24 16 31Q4 24 3 15Z"/>',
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
  med: '<rect x="1" y="8" width="30" height="21" rx="4" fill="#ff5750"/><path d="M9 9V4H23V9H20V7H12V9ZM13 11H19V15H23V21H19V25H13V21H9V15H13Z"/>',
  pack: '<path fill-rule="evenodd" d="M9 6V3Q9 1 11 1H21Q23 1 23 3V6Q29 7 29 14V27Q29 31 25 31H7Q3 31 3 27V14Q3 7 9 6ZM12 6H20V4H12ZM7 18V28H9V21H23V28H25V18ZM10 11V14H22V11Z"/>',
  gun0: '<path d="M2 16L13 13H25V10H37V8H30V4H48V8H41V10H60L65 14H72V17H65L64 20H50L52 27L45 29L41 20H34L29 29L23 28L26 19H17L4 25Z"/>',
  gun1: '<path d="M2 23L19 12H38V10H64V12H71V18H59V22H40V19H28L30 27H24L19 19 4 30Z"/>',
  chip: '<path fill-rule="evenodd" d="M4 4H28V28H4ZM9 9V23H23V9ZM12 12H20V20H12Z"/>',
  gem: '<path d="M2 12L9 4H23L30 12 16 30ZM9 14L16 25 23 14Z" fill-rule="evenodd"/>',
  coin: '<circle cx="16" cy="16" r="12" stroke="currentColor" fill="none" stroke-width="4"/><path d="M16 7L23 16 16 25 9 16Z"/>',
  prism: '<path fill-rule="evenodd" d="M16 1L31 29H1ZM16 10L8 25H24Z"/>',
  flux: '<path d="M17 1H26L19 12H27L8 31 13 19H4Z"/>',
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
  const s = Math.min(1.25, innerWidth / 1230, innerHeight / 710);
  document.documentElement.style.setProperty("--s", s);
}
export function gear(p) {
  $("timer").textContent = [Math.floor(p.time / 60), Math.floor(p.time % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  $("kills").textContent = p.kills;
  $("life").style.width = p.hp + "%";
  $("armor").style.width = p.shield * 2 + "%";
  $("lifeNum").textContent = p.hp;
  $("armorNum").textContent = p.shield;
  $("count").textContent = p.ammo[p.index];
  $("stock").textContent = "/ " + p.reserve[p.index];
  $("gunName").textContent = arms[p.index].name;
  const key = [p.index, p.med, p.bag.length].join();
  if ($("slots").dataset.key === key) return;
  $("slots").dataset.key = key;
  $("slots").innerHTML = ["gun0", "gun1", "med", "pack"]
    .map(
      (name, i) =>
        '<div class="slot ' +
        (i === p.index ? "active" : "") +
        '"><span>' +
        ["1", "2", "3", "Tab"][i] +
        "</span>" +
        icon(name) +
        (i >= 2
          ? "<b>" + (i === 2 ? p.med : p.bag.length + "/8") + "</b>"
          : "") +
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
  t.scale(4, 4);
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
  for (let i = -48; i <= 48; i += 16) {
    t.beginPath();
    t.moveTo(i, -48);
    t.lineTo(i, 48);
    t.moveTo(-48, i);
    t.lineTo(48, i);
    t.stroke();
  }
  const c = $("map").getContext("2d");
  return function (x, z, yaw) {
    c.drawImage(tex, 0, 0);
    c.save();
    c.translate(190, 165);
    c.scale(4, 4);
    c.drawImage(tex, -47.5, -47.5, 95, 95);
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
      z > 18
        ? "BAZA POŁUDNIOWA"
        : z > -9
          ? "WIEŻA STRAŻNICZA"
          : z > -28
            ? "MAGAZYNY"
            : "LĄDOWISKO";
    if ($("place").textContent !== region) $("place").textContent = region;
  };
}
export function tile(id, act, i, desc) {
  const data = items[id];
  if (!data) return '<div class="tile"></div>';
  return (
    '<button class="tile ' +
    data.grade +
    '" data-act="' +
    act +
    '" data-i="' +
    i +
    '"><i>' +
    icon(data.icon) +
    "</i>" +
    data.name +
    "<small>" +
    (desc || data.effect || (data.value ? data.value + " kr" : "Zabierz")) +
    "</small></button>"
  );
}
