import { cases, caseTakes, kindOf } from "./cases.js";
import { fullDamageRange, projectileRange, zoneDamage } from "./flight.js";
import { raiseTime, spreadRadius } from "./movement.js";
import { supplyTypes, searching, searchTime } from "./loot.js";
import {
  alertRadius,
  isLent,
  lentAt,
  lentInHand,
  packedGun,
  plateHP,
  spare,
  pourable,
  itemInfo,
  baseId,
  count,
  looseSupplies,
  quickTypes,
  inQuick,
  treatments,
  quickKey,
  quickMax,
  perk,
  magSlots,
  magOf,
  roundsIn,
  canReload,
  loadPace,
  weightLimit,
  carried,
  gearValue,
  saleValue,
  sellPrice,
  partMags,
  pocketFits,
  vaultFits,
  pocketSlots,
} from "./rules.js";
import { credits as money } from "./money.js";
import {
  minCells,
  fitsMod,
  reservedCells,
  reserveCells,
  releaseCells,
} from "./profile.js";
function meter(n, max = 100) {
  return `<em class="bar ${n > max ? "heavy" : ""}"><u style="width:${Math.min(100, (n / max) * 100)}%"></u></em>`;
}
import { waitText } from "./cards.js";
import { caseShape } from "./vault.js";
import {
  weight,
  gunIds,
  gunSlot,
  FISTS,
  used,
  width,
  height,
  area,
  footprint,
  fitsAt,
  COLUMNS,
  columnsOf,
} from "./rules.js";
import { storageGrid, arrange } from "./profile.js";
import {
  arms,
  compatible,
  items,
  slotNames,
  mounts,
  mountsFor,
  builtIn,
  capacity,
  value,
  weapon,
  loadout,
} from "./rules.js";
import { $, icon, lentMark, plateMeter, weaponArt } from "./hud.js";

function conditionMeters(data) {
  return (data.plates ? plateMeter(data) : "") + meter(data.durability);
}
// Without a knife the same key uses the fists.
const emptyIcon = { melee: "fist" };
function slot(p, name) {
  const id = loadout(p, name)[name],
    data = items[id];
  return `<button class="socket gearSlot ${data?.grade ?? "empty"}" data-slot="${name}" data-act="remove" ${id ? 'draggable="true" data-item="' + id + '"' : ""}><i>${icon(data?.icon ?? emptyIcon[name] ?? name)}</i><span>${data ? data.name.split(" •")[0] : slotNames[name]}</span>${name === "pack" ? "<b>" + used(p.bag) + "/" + capacity(p) + "</b>" + meter(used(p.bag), capacity(p)) : name === "melee" ? "<kbd>" + (quickKey - 1) + "</kbd>" : name === "pouch" ? (data ? "<b>" + data.mags + "</b>" : "") : data ? "<b>" + data.durability + "%</b>" + conditionMeters(data) : ""}</button>`;
}
function dots(mods) {
  const ids = mounts.map((k) => mods?.[k]).filter(Boolean);
  if (!ids.length) return "";
  const names = ids.map((id) => items[id].name).join(", ");
  return (
    '<div class="modDots" aria-label="' +
    names +
    '" title="' +
    names +
    ' · Right-click to manage">' +
    ids.map((id) => '<u class="' + items[id].grade + '"></u>').join("") +
    "</div>"
  );
}
function partsMenu(b, source, mods, loot, action, preview, list, p) {
  const parent = b.closest(".workshop");
  const menu = document.createElement("div");
  menu.id = "partsMenu";
  menu.setAttribute("role", "group");
  const lent = p && lentAt(p, source);
  const entries = lent ? [] : mounts.filter((k) => mods[k]);
  // An empty quick slot only offers the choice of its type.
  const empty = source.quick && !(+source.amount);
  menu.innerHTML =
    "<header>" +
    items[source.item].name +
    "<small>ACTIONS</small></header>" +
    (lent ? "<small>FROM A KIT CARD · PARTS ARE LOCKED</small>" : "") +
    ([...looseSupplies, ...treatments].includes(baseId(source.item)) &&
    !loot?.global && !empty
      ? '<button data-cmd="useOne">Use</button>'
      : "") +
    ((source.amount ?? count(source.item)) > 1
      ? '<button data-cmd="split">Split stack</button>'
      : "") +
    (source.act === "gun" && p && items[source.item].gun != null
      ? (p.ammo[items[source.item].gun] > 0
          ? '<button data-cmd="unloadGun">Unload weapon</button>'
          : "") +
        (canReload(p, items[source.item].gun)
          ? '<button data-cmd="loadGun">Load magazine</button>'
          : "")
      : "") +
    (items[source.item].magBase &&
    partMags(["take", "case"].includes(source.act) ? [list] : [p.mags ?? [], p.pockets ?? [], p.bag], items[source.item].magBase) > 1
      ? '<button data-cmd="combine">Combine magazines</button>'
      : "") +
    (["take", "case", "bagItem"].includes(source.act) &&
    (items[source.item].slot ||
      items[source.item].gun != null ||
      inQuick(p, source.item))
      ? '<button data-cmd="equip">Equip</button>'
      : "") +
    (vaultFits(source.item) && source.act !== "vault"
      ? '<button data-cmd="vaultIn">Put in the safe case</button>'
      : "") +
    (!loot?.global && !empty && !(loot?.ground && source.act === "take")
      ? '<button data-cmd="ground">Drop on ground</button>'
      : "") +
    (loot?.global && ["take", "case"].includes(source.act)
      ? '<button data-cmd="sellOne">Sell · ' +
        money(sellPrice(source.item, perk(p, "buyback"))) +
        "</button>"
      : "") +
    entries
      .map((slot) => {
        const id = mods[slot],
          part = items[id];
        return `<button data-part="${slot}" data-product="${id}" class="partRow ${part.grade}">
        <i></i><span>${part.name}<small>${part.effect}</small></span>
        <small>Detach</small></button>`;
      })
      .join("") +
    (entries.length > 1 ? '<button data-part="all">Detach all</button>' : "") +
    (source.quick
      ? "<small>PUT IN THIS SLOT</small>" +
        quickTypes
          .filter((id) => id !== source.quick)
          .map((id) => {
            const at = p.quickSlots.indexOf(id);
            return `<button data-put="${id}" data-product="${id}" class="partRow ${items[id].grade}"><i></i><span>${items[id].name}<small>${at < 0 ? "Up to " + quickMax(p, id) : "Now on key " + (at + quickKey)}</small></span><small>${at < 0 ? "Choose" : "Swap"}</small></button>`;
          })
          .join("")
      : "") +
    (source.act === "case" ? '<button data-cmd="quickMove">Move to stash</button>' : "") +
    (["take", "case"].includes(source.act)
      ? "<button data-move>Move to backpack</button>"
      : loot && !empty
        ? "<button data-move>Move to " +
          (loot.global ? "stash" : "container") +
          "</button>"
        : "");
  parent.append(menu);
  if (entries.length || source.quick) preview(menu);
  const area = parent.getBoundingClientRect(),
    at = b.getBoundingClientRect();
  const scale = area.width / parent.offsetWidth;
  const bounds = parent.closest("#modal").getBoundingClientRect();
  const w = menu.offsetWidth * scale,
    h = menu.offsetHeight * scale;
  const x =
    at.right + w + 9 < bounds.right
      ? at.right + 8
      : Math.max(bounds.left + 6, at.left - w - 8);
  const y = Math.min(bounds.bottom - h - 8, Math.max(bounds.top + 8, at.top));
  menu.style.left = (x - area.left) / scale + "px";
  menu.style.top = (y - area.top) / scale + "px";
  menu.onclick = (e) => {
    e.stopPropagation();
    const button = e.target.closest("button");
    if (!button) return;
    menu.remove();
    if (button.dataset.part)
      return action("detach", source, button.dataset.part);
    if (button.dataset.put) return action("bindQuick", button.dataset.put, source.quick);
    if (button.dataset.cmd === "equip") return action(source.act, +source.i);
    action(button.dataset.cmd ?? "fast", source);
  };
  menu.querySelector("button").focus({ preventScroll: true });
}
function dragPreview(e, b) {
  const img = b.querySelector("img");
  if (!img?.naturalWidth) return;
  const rect = b.getBoundingClientRect();
  const card = document.createElement("canvas");
  card.width = Math.round(rect.width);
  card.height = Math.round(rect.height);
  const ctx = card.getContext("2d");
  ctx.fillStyle = "#101624ed";
  ctx.strokeStyle = "#ffcc32";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(1, 1, card.width - 2, card.height - 2, 7);
  ctx.fill();
  ctx.stroke();
  const imageBox = img.getBoundingClientRect();
  const scale = Math.min(
    imageBox.width / img.naturalWidth,
    imageBox.height / img.naturalHeight,
  );
  ctx.translate(
    imageBox.left - rect.left + imageBox.width / 2,
    imageBox.top - rect.top + imageBox.height / 2,
  );
  ctx.scale(scale, -scale);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  e.dataTransfer.setDragImage(
    card,
    e.clientX - rect.left,
    e.clientY - rect.top,
  );
}
function item(id, i, source, cell) {
  const attr = cell == null ? "" : ' data-cell="' + cell + '"';

  if (!id) return '<div class="pocket empty"' + attr + "></div>";
  const data = items[id];
  return (
    '<button class="pocket ' +
    data.grade +
    (wanted[baseId(id)] ? " wanted" : "") +
    (kindOf(id) ? " caseTile" : "") +
    '"' +
    attr +
    ' data-act="' +
    source +
    '" data-i="' +
    i +
    '" data-item="' +
    id +
    '" draggable="true"><i>' +
    icon(data.icon) +
    "</i>" +
    dots(data.mods) +
    (isLent(searcher, id) ? lentMark() : "") +
    (kindOf(id) ? '<b class="qty">' + used(contents[id] ?? []) + "/" + cases[kindOf(id)].cells + "</b>" : "") +
    (data.stackBase ? '<b class="qty">×' + count(id) + "</b>" : "") +
    (data.magBase
      ? '<b class="qty rounds">' + data.name.split(" • ")[1] + "</b>"
      : "") +
    (data.durability ? conditionMeters(data) : "") +
    "<span>" +
    data.name.split(" •")[0] +
    "</span></button>"
  );
}
// Tiles go out in row order and span their footprint, so CSS auto-placement
// puts each one on its own top-left cell.
const span = (id) =>
  "grid-column:span " +
  width(id) +
  (height(id) > 1 ? ";grid-row:span " + height(id) : "");
function grid(list, slots, source) {
  const seen = new Set();
  return slots
    .map((i, k) => {
      if (i >= 0) {
        if (seen.has(i)) return "";
        seen.add(i);
      }
      const id = i >= 0 ? list[i] : undefined;
      return item(id, i, source, k).replace(
        'class="pocket',
        'style="' + span(id) + '" class="pocket',
      );
    })
    .join("");
}
// Compare every weapon on the same scales, including guns in storage.
const stockGuns = arms.map((_, i) => weapon(i, { [i]: {} }));
const degrees = (angle) => (angle * 180) / Math.PI;
// Diameter in cm on a plane 25 m from the camera.
const spreadAt25 = (gun, ads) =>
  2 * 25 * 100 * spreadRadius(gun, { bloom: 0, series: 0 }, 0, ads, 0, false);
// Average pattern pull over the first ten rounds of a series.
const pull = (g, k) =>
  g.pattern
    ? g.pattern.slice(0, 10).reduce((sum, step) => sum + Math.abs(step[k]), 0) /
      10
    : k;
// Each row says whether a lower value is the better one.
const metrics = [
  ["Aimed spread", " cm", (g) => spreadAt25(g, 1), true],
  ["Hip spread", " cm", (g) => spreadAt25(g, 0), true],
  ["Vertical recoil", "°", (g) => degrees(g.kick * g.lift * pull(g, 1)), true],
  [
    "Horizontal recoil",
    "°",
    (g) => degrees(g.kick * g.drift * pull(g, 0)),
    true,
  ],
  ["Recoil recovery", " ms", (g) => (1000 * Math.LN10) / g.returnSpeed, true],
  ["Aim time", " ms", (g) => (1000 * Math.LN10) / (18 * g.adsSpeed), true],
  ["Sprint to fire", " ms", (g) => (1000 * raiseTime) / g.raise, true],
  ["Zoom", "×", (g) => g.zoom, false],
  [
    "Spread / shot",
    "°",
    (g) => degrees((g.bloom * (g.lift + g.drift)) / 2),
    true,
  ],
  ["Alert radius", " m", alertRadius, true],
  [
    "Full damage to",
    " m",
    (g, i) => Math.min(projectileRange, fullDamageRange(i) * g.reach),
    false,
  ],
  ["Bullet speed", " m/s", (g) => g.pace, false],
].map(([label, unit, read, lower]) => ({
  label,
  unit,
  read,
  lower,
  max: Math.max(...stockGuns.map((gun, i) => read(gun, i))),
}));

// Rows of bars. The change is shown against `from`, the bare gun by default.
export function stats(index, gun, from = stockGuns[index]) {
  return metrics
    .map(({ label, unit, read, lower, max }) => {
      const value = read(gun, index);
      const stock = read(from, index);
      const digits = unit === " cm" ? 1 : unit === " ms" ? 0 : 2;
      const changed = Number(Math.abs(stock - value).toFixed(digits)) > 0;
      const better = changed && value < stock === lower;
      const format = (n) => Number(n.toFixed(digits)) + unit;
      const percent = (n) => (max ? Math.min(100, (100 * n) / max) : 0);
      const start = percent(Math.min(stock, value));
      const end = percent(Math.max(stock, value));
      const delta = changed
        ? '<small class="' +
          (better ? "good" : "bad") +
          '">' +
          (value > stock ? "+" : "−") +
          format(Math.abs(value - stock)) +
          "</small>"
        : // Keep every row the same height, changed or not.
          '<small class="none">&nbsp;</small>';
      return (
        '<div class="measure">' +
        label +
        "<b>" +
        format(value) +
        "</b>" +
        '<em><u style="width:' +
        start +
        '%"></u>' +
        (changed
          ? '<u class="gain ' +
            (better ? "good" : "bad") +
            '" style="width:' +
            (end - start) +
            '%"></u>'
          : "") +
        "</em>" +
        delta +
        "</div>"
      );
    })
    .join("");
}
function attachmentRow(p, index) {
  if (index == null) return "";
  const slots = mountsFor(index),
    lent = lentInHand(p, index);
  return (
    '<div class="mounts' + (lent ? " held" : "") + '">' +
    slots
      .map((k) => {
        const id = p.mods[index][k];
        const label =
          slotNames[k] +
          (lent ? (id ? " · " + items[id].name : "") + " · Locked, the gun is from a kit card" : id ? " · " + items[id].name + " · Remove" : builtIn(index, k) ? " · " + builtIn(index, k) + " · Drop attachment" : " · Drop attachment");
        return `<button class="socket mount ${id ? items[id].grade : "vacant"}" data-owner="${index}" data-slot="${k}" data-act="remove" aria-label="${label}" ${lent ? 'title="' + label + '"' : ""} ${id ? (lent ? "" : 'draggable="true" ') + 'data-item="' + id + '"' : ""}><i>${icon(items[id]?.icon ?? ({ muzzle: "silencer", bolt: "boltPart", module: "chip" }[k] ?? k))}</i></button>`;
      })
      .join("") +
    "</div>"
  );
}
// Attachment effects as rows: label, change and whether it helps.
const bonusRows = {
  zoom: ["Zoom", null],
  adsSpeed: ["Aim speed", false],
  raise: ["Sprint to fire", false],
  spread: ["Spread", true],
  kick: ["Recoil", true],
  lift: ["Vertical recoil", true],
  drift: ["Horizontal recoil", true],
  returnSpeed: ["Recoil recovery", false],
  noise: ["Noise", true],
  reach: ["Range", false],
  pace: ["Bullet speed", false],
  steady: ["Spread on the move", true],
};
function modStats(item) {
  return (
    '<div class="modStats">' +
    Object.entries(item.bonus)
      .map(([key, v]) => {
        const [label, lower] = bonusRows[key] ?? [key, true];
        const text =
          lower === null
            ? "×" + v
            : (v > 1 ? "+" : "−") + Math.round(Math.abs(v - 1) * 100) + "%";
        const tone = lower === null ? "" : v < 1 === lower ? "good" : "bad";
        return `<span>${label}</span><b class="${tone}">${text}</b>`;
      })
      .join("") +
    "</div>"
  );
}
function showStats(p, element) {
  const panel = $("weaponStats");
  if (!panel) return;
  const item = items[element?.dataset.item];
  const index = item?.gun;
  panel.hidden = !item;
  if (!item) return;
  const info = itemInfo(
    element.dataset.act === "gun"
      ? packedGun(index, p.mods[index])
      : element.dataset.item,
  );
  const qty = Number(element.dataset.amount) || 1;
  if (item.gun == null) {
    panel.innerHTML = `<h3>${item.name.split(" •")[0]}<small>${item.plates ? item.hp / plateHP + " / " + item.plates + " plates · " + item.durability + "% vest" : item.durability ? item.durability + "% durability" : ""}</small></h3>${item.plates ? plateMeter(item) : ""}${item.bonus ? modStats(item) : `<div>${item.effect ?? (item.value ? "Sell at the stash" : item.stackBase ? "Stackable supply" : "")}</div>`}`;
  } else {
    const mods =
      element.dataset.act === "gun" ? p.mods : { [index]: item.mods ?? {} };
    const gun = weapon(index, mods, element.dataset.act === "gun" ? p.loaded : null);
    const damage = [25, 60, 100]
      .map(
        (distance) =>
          `<span>${distance} m <b>${zoneDamage(gun.power, "body", distance, index, gun.reach)}</b></span>`,
      )
      .join("");
    panel.innerHTML = `<h3>${gun.name}<small>${gun.kind} · ${gun.rpm} RPM</small></h3>
      <div class="specs"><span>Damage <b>${gun.power}</b></span><span>Capacity <b>${gun.capacity}</b></span><span>Reload <b>${Number(gun.load.toFixed(2))}s</b></span></div>
      <div class="damageProfile">Torso damage ${damage}</div>
      <div id="metrics">${stats(index, gun)}</div>
      <div class="statNote">Spread diameter at 25 m, first shot standing still · Recoil per round, first 10 rounds</div>`;
  }
  const sale =
    element.dataset.act === "gun"
      ? 0
      : sellPrice(element.dataset.item, perk(p, "buyback")) * qty;
  if (!kindOf(element.dataset.item)) panel.innerHTML += `<footer>${(info.mass * qty).toFixed(2)} kg <b>${money(info.price * qty)}</b>${sale ? `<small>Sells for ${money(sale)}</small>` : ""}</footer>`;
  const box = panel.parentElement.getBoundingClientRect(),
    at = element.getBoundingClientRect();
  const scale = box.width / panel.parentElement.offsetWidth;
  const left =
    at.right + panel.offsetWidth * scale + 12 < box.right
      ? at.right + 10
      : at.left - panel.offsetWidth * scale - 10;
  panel.style.left = Math.max(0, (left - box.left) / scale) + "px";
  panel.style.top =
    Math.max(
      0,
      Math.min(
        (at.top - box.top) / scale,
        panel.parentElement.offsetHeight - panel.offsetHeight,
      ),
    ) + "px";
}
function equippedSlot(p, name) {
  const primary = name === "primary",
    i = p[name],
    id = gunIds[i],
    current = i ?? (primary ? -1 : FISTS);
  const label = primary ? "Rifle / sniper" : "Pistol";
  return `<div class="weaponRow ${current === p.index ? "chosen" : ""}">
 <button data-slot="${name}" class="socket carry ${items[id]?.grade ?? ""}" data-act="gun" data-i="${current}" ${id ? 'draggable="true" data-item="' + id + '"' : ""}>
 <kbd>${primary ? 1 : 2}</kbd><i class="${id ? "" : "weaponArt"}">${id ? icon(items[id].icon) : weaponArt(primary ? 0 : 1, null, true)}</i><span><small>${label}</small>${id ? items[id].name : primary ? "Empty" : "Fists"}</span>
 ${dots(p.mods[i])}
 ${lentInHand(p, i) ? lentMark() : ""}
 ${id ? "<b>" + p.ammo[i] + " / " + spare(p, i) + "</b>" : ""}</button>
 ${attachmentRow(p, i)}
 ${id && p.ammo[i] > 0 && Number.isFinite(p.ammo[i]) ? '<button class="unload" data-act="unloadGun" data-gun="' + id + '" title="Take the magazine out. It goes to a free magazine slot, else to the backpack">Unload</button>' : ""}
 ${id ? '<button class="unstrap" data-act="unstrap" data-slot="' + name + '" title="Move to pack">×</button>' : ""}</div>`;
}
// The operator and the items that missions ask for, for the tiles below.
let searcher = null,
  wanted = {},
  // What lies in the cases, for the badge on their tiles.
  contents = {};
// While a container is being searched, the item being uncovered is shown as a
// tile of its real footprint (a rifle already takes 3 cells) with a spinner and
// a bar that fills over its search time. Its cells are reserved, so the tile
// stays put while items are taken or added, and the item appears right there.
function seekTile(loot) {
  const time = searchTime(loot.hidden[0], searcher);
  return (
    '<div style="' +
    span(loot.hidden[0]) +
    '" class="pocket searching' +
    '" title="Searching…"><div class="seekSpin"></div><b class="seekBar" style="animation-duration:' +
    time +
    "s;animation-delay:-" +
    Math.min(loot.searchClock || 0, time).toFixed(2) +
    's"></b></div>'
  );
}
const shineTime = 1600;
// The item that was just uncovered settles in with a short fade.
function lootGrid(loot) {
  let html = searchGrid(loot);
  const cell = loot.found,
    { shine } = loot,
    age = shine ? performance.now() - shine.start : 0;
  loot.found = null;
  // The shine goes on while the next finds redraw the grid.
  if (shine && age < shineTime)
    html = html.replace(
      new RegExp('style="([^"]*)" class="(pocket [^"]*)(" data-cell="' + shine.cell + '"[^>]*data-item="' + shine.id + '")'),
      'style="$1;--age:-' + Math.round(age) + 'ms" class="$2 shine$3',
    );
  else loot.shine = null;
  if (cell == null) return html;
  return html.replace(
    new RegExp('(class="pocket [^"]*)(" data-cell="' + cell + '")'),
    "$1 found$2",
  );
}
function searchGrid(loot) {
  const list = loot.loot;
  if (!searching(loot)) {
    releaseCells(list);
    return grid(list, storageGrid(list, minCells(loot)), "take");
  }
  const id = loot.hidden[0];
  let slots = storageGrid(list, minCells(loot));
  const held = reservedCells(list);
  const kept =
    held?.id === id &&
    footprint(held.cell, id, slots.cols).every((k) => slots[k] === -2);
  if (!kept) {
    releaseCells(list);
    slots = storageGrid(list, minCells(loot));
    const cell = slots.findIndex((_, k) => fitsAt(slots, k, id));
    if (cell < 0) return grid(list, slots, "take") + seekTile(loot);
    reserveCells(list, cell, id);
    slots = storageGrid(list, minCells(loot));
  }
  const at = reservedCells(list).cell;
  const empty = (k) =>
    '<div style="grid-column:span 1" class="pocket empty" data-cell="' +
    k +
    '"></div>';
  let html = grid(list, slots, "take").replace(empty(at), seekTile(loot));
  for (const k of footprint(at, id, slots.cols).slice(1))
    html = html.replace(empty(k), "");
  return html;
}
// One magazine per slot: one slot without a pouch, up to four with a chest rig.
function magTiles(p) {
  return Array.from({ length: 4 }, (_, k) => {
    const id = p.mags?.[k];
    if (k >= magSlots(p))
      return '<div class="pocket locked magSlot" title="Equip a pouch for more magazine slots"></div>';
    if (!id)
      return `<div class="pocket empty magSlot" data-mag="${k}" title="Magazines only"></div>`;
    return `<button class="pocket magSlot ${items[id].grade}" data-act="mag" data-mag="${k}" data-i="${k}" data-item="${id}" draggable="true"><i>${icon(items[id].icon)}</i><b class="qty rounds">${roundsIn(id)}</b></button>`;
  }).join("");
}
// Where the Combine button looks for magazines: on the operator, in the menu
// also in the stash.
export const magLists = (p, loot) => [
  p.mags ?? [],
  p.pockets ?? [],
  p.bag,
  ...(loot?.global ? [loot.loot] : []),
];
// Single cells for small things, next to the backpack and apart from it.
function pocketTiles(p) {
  const most = 6;
  return Array.from({ length: Math.max(most, pocketSlots(p)) }, (_, k) => {
    const id = p.pockets?.[k];
    if (k >= pocketSlots(p))
      return '<div class="pocket locked" title="The skill Big pockets opens 3 more"><i>' + icon("lock") + "</i></div>";
    return item(id, k, "pocket").replace('class="pocket', 'data-pocket="' + k + '" class="pocket');
  }).join("");
}
// The safe case has up to four cells. The base opens the rest.
function vaultTiles(p, rent) {
  // The computer of the base rents it out. Here stands only where to go.
  if (!p.vaultCells)
    return (
      '<button class="noCase" data-act="toCase"' +
      (rent?.state === "menu" ? "" : " disabled") +
      ' title="Keys, cards and small valuables in the case survive your death"><b>Not rented</b><small>Rent it at the computer in the Base tab</small></button>'
    );
  const [columns, rows] = caseShape;
  return Array.from({ length: columns * rows }, (_, k) =>
    k >= p.vaultCells
      ? '<div class="pocket locked" title="Upgrade the case at the computer of the base"><i>' + icon("lock") + "</i></div>"
      : item(p.vault?.[k], k, "vault").replace('class="pocket', 'data-vault="' + k + '" class="pocket'),
  ).join("");
}
// The window of an open case. It lies over the equipment and can be moved.
function caseWindow(id, sort) {
  const list = contents[id],
    { cells, text } = cases[kindOf(id)];
  return `<section class="caseWindow" aria-label="${items[id].name}"><header><b>${items[id].name}</b><small>${used(list)} / ${cells}</small>${sort("case")}<button class="shut" data-act="closeCase" aria-label="Close the case">×</button></header>
 <div class="bagGrid caseGrid" data-drop="case" data-cols="${columnsOf(list)}" style="--cols:${columnsOf(list)}">${grid(list, storageGrid(list, cells), "case")}</div>
 <footer><small>${text}</small><button class="tidy" data-act="fillCase" title="Move everything from the stash that belongs here">Fill from stash</button></footer></section>`;
}
// `needs` are the items that missions ask for. `spare` is the value of the
// valuables that the bulk sale takes.
export function inventory(p, loot, credits = 0, { needs = {}, spare: sale = 0, rent, raid, cases: boxes } = {}) {
  searcher = p;
  wanted = needs;
  contents = boxes?.lists ?? {};
  const base = !!loot?.global;
  const cells = arrange(p);

  const sort = (dest) =>
    `<button class="tidy" data-act="sort" data-dest="${dest}" title="Sort and merge stacks">⇅ Sort</button>`;
  const mass = weight(p),
    slower = Math.round((1 - loadPace(p)) * 100);
  const quick = p.quickSlots
    .map(
      (id, i) =>
        `<button class="pocket ${p[id] ? items[id].grade : "empty"}" data-act="${id}" data-quick="${id}" data-amount="${p[id]}" ${p[id] ? 'draggable="true" data-item="' + id + '"' : 'data-product="' + id + '"'} title="${items[id].name} · Right-click to change"><i></i><kbd>${i + quickKey}</kbd><b class="qty">×${p[id]}/${quickMax(p, id)}</b></button>`,
    )
    .join("");
  const title = base
    ? "Stash"
    : loot?.ground
      ? "Dropped items"
      : loot?.drop
        ? "Field cache"
        : (supplyTypes[loot?.type]?.[0] ?? "Chest");
  return `<div class="floatBar"><strong title="${money(credits)}">◈ &nbsp;${money(credits, true)}</strong>${raid ? `<div class="worth"><span title="Shop value of everything you wear and hold">Gear <b>${money(gearValue(p))}</b></span><span title="Sale value of your backpack, pockets and safe case">Loot <b>${money(saleValue(carried(p)))}</b></span></div>` : ""}<button data-act="play"><kbd>ESC</kbd> Close</button></div>
 <div class="workshop">
 <section class="kitPanel"><div class="equipmentRail"><h3>Equipment <small class="mass" title="Every kilogram above ${weightLimit(p)} kg slows you down in raids">${slower ? `<b>−${slower}% speed</b> ` : ""}${mass.toFixed(1)} / ${weightLimit(p)} kg ${meter(mass, weightLimit(p))}</small></h3>
 <div class="pair">${equippedSlot(p, "primary")}${equippedSlot(p, "sidearm")}</div>
 <div class="sockets">${["helmet", "pack", "vest"].map((k) => slot(p, k)).join("")}</div>
 <div class="hotbar magBar"><h3>Magazines <small>${(p.mags ?? []).length} / ${magSlots(p)}</small>${pourable(magLists(p, loot)).length ? '<button class="tidy" data-act="combineMags" title="Pour partial magazines together">Combine</button>' : ""}</h3>${slot(p, "pouch")}${magTiles(p)}</div>
 <div class="hotbar"><h3>Quick use <small>Right-click to change</small></h3>${slot(p, "melee")}${quick}</div>
 </div><div class="packRail"><h3>Backpack <small>${used(p.bag)} / ${capacity(p)}</small>${sort("bag")}</h3>
 <div class="bagGrid" data-drop="bag">${grid(p.bag, cells, "bagItem")}</div>
 <h3 class="pocketTitle">Pockets <small>${(p.pockets ?? []).length} / ${pocketSlots(p)}</small></h3>
 <div class="bagGrid pockets">${pocketTiles(p)}</div>
 <div class="caseRow${p.vaultCells ? " rented" : ""}"><h3 class="pocketTitle vaultTitle">${icon("shield")}Safe case ${p.vaultCells ? `<small>${(p.vault ?? []).length} / ${p.vaultCells}</small>` : ""}${rent && p.vaultCells ? `<em>${rent.state === "raid" ? "Survives death" : waitText(rent.left) + " left"}</em>` : "<em>Survives death</em>"}</h3>
 <div class="bagGrid pockets vault"${p.vaultCells ? ` style="--cols:${caseShape[0]}"` : ""}>${vaultTiles(p, rent)}</div></div></div></section>
 <div hidden id="weaponStats" role="tooltip"></div>
 <section class="cargo" ${loot ? "" : "hidden"}>${
   loot
     ? `<h3>${title}<small>${searching(loot) ? "Searching…" : used(loot.loot) + (base ? " / " + minCells(loot) : "")}</small>${boxes?.more ? '<button class="tidy buyCase" data-act="toShelves" title="A case takes a few cells and holds many more">+ Buy case</button>' : ""}${sort("loot")}</h3>
 <div class="lootList" data-drop="loot" data-cols="${columnsOf(loot.loot)}" style="--cols:${columnsOf(loot.loot)}">${lootGrid(loot)}</div>
 ${base ? '<button class="collect" data-act="unload">Store all</button><button class="collect" data-act="sell">Sell valuables · ' + money(sale) + "</button>" : loot.loot.length ? '<button class="collect" data-act="all">Take all</button>' : ""}`
     : ""
 }</section>
 ${boxes?.open ? caseWindow(boxes.open, sort) : ""}</div><div class="advice" id="advice">Ctrl + click to transfer · Right-click for actions${base ? "" : " · Drag outside to drop"}</div>`;
}
// Pick the closest legal footprint under the cursor, respecting the grabbed cell.
function wideDrop(el, drag, x, y) {
  const w = width(drag.item),
    h = height(drag.item);
  const map = [];
  const box = el.closest("[data-drop]");
  const COLUMNS = Number(box.dataset.cols) || 6;
  for (const tile of box.querySelectorAll("[data-cell]"))
    for (const k of footprint(+tile.dataset.cell, tile.dataset.item, COLUMNS))
      map[k] = tile;
  const rows = Math.ceil(map.length / COLUMNS);
  // The cell under the cursor, also inside a tile that spans several cells.
  const rect = el.getBoundingClientRect();
  const ew = width(el.dataset.item),
    eh = height(el.dataset.item),
    base = +el.dataset.cell;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const cx =
    (base % COLUMNS) +
    clamp(Math.floor(((x - rect.left) * ew) / rect.width), 0, ew - 1);
  const cy =
    Math.floor(base / COLUMNS) +
    clamp(Math.floor(((y - rect.top) * eh) / rect.height), 0, eh - 1);
  const px = clamp(cx - (drag.grab ?? 0), 0, COLUMNS - w),
    py = clamp(cy - (drag.grabY ?? 0), 0, Math.max(0, rows - h));
  const candidates = [];
  for (let dy = 0; dy < h; dy++)
    for (let dx = 0; dx < w; dx++) {
      const col = cx - dx,
        row = cy - dy;
      if (col < 0 || row < 0 || col + w > COLUMNS || row + h > rows) continue;
      const cell = row * COLUMNS + col;
      const cover = footprint(cell, drag.item, COLUMNS).map((k) => map[k]);
      const swap =
        el.dataset.item &&
        width(el.dataset.item) === w &&
        height(el.dataset.item) === h &&
        base === cell &&
        cover.every((t) => t === el) &&
        ["bagItem", "take", "case"].includes(drag.act);
      const valid =
        cover.every(Boolean) &&
        (swap ||
          cover.every(
            (t) => !t.dataset.item || t.classList.contains("dragSource"),
          ));
      candidates.push({
        cell,
        tiles: [...new Set(cover.filter(Boolean))],
        valid,
        distance: Math.abs(col - px) + Math.abs(row - py),
      });
    }
  return (
    candidates.sort((a, b) => b.valid - a.valid || a.distance - b.distance)[0] ?? {
      cell: base,
      tiles: [el],
      valid: false,
    }
  );
}

// A partial magazine over another one of the same kind.
const pours = (drag, el) =>
  !!items[drag.item]?.magBase &&
  items[el.dataset.item]?.magBase === items[drag.item].magBase &&
  !el.classList.contains("dragSource");
function dropTarget(event, drag) {
  const target = event.target;
  const slot = items[drag.item].slot;
  if (mounts.includes(slot)) {
    const row = target.closest(".weaponRow");
    // A neighbouring mount or the gap between mounts is still part of the weapon.
    if (row && target.closest(".mount")?.dataset.slot !== slot)
      return row.querySelector(".carry");
  }
  return target.closest(
    "[data-cell],[data-pocket],[data-vault],[data-slot],[data-quick],[data-mag],.locked,[data-drop]",
  );
}

export const lentText = "Gun from a kit card • Its attachments are locked";
export function bindInventory(root, getState, action, notify, preview) {
  let drag = null,
    over = null;
  // The case under the cursor: its tile in the stash or its open window.
  // A part over a gun gets fitted instead.
  const fitting = (el) => items[el.dataset.item]?.gun != null && mounts.includes(items[drag.item].slot);
  const boxUnder = (el) =>
    kindOf(drag.item) ? null : kindOf(el.dataset.item) ? el.dataset.item : el.closest('[data-drop="case"]') ? getState().openCase : null;
  function clearOver() {
    root
      .querySelectorAll(".over,.reject")
      .forEach((el) => el.classList.remove("over", "reject"));
    over = null;
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.target.closest("#partsMenu")) $("partsMenu")?.remove();
    },
    true,
  );
  root.addEventListener(
    "scroll",
    (event) => {
      if (event.target !== $("partsMenu")) $("partsMenu")?.remove();
    },
    true,
  );
  function hint(id, element) {
    const { p, loot } = getState();
    const data = items[id],
      target = data?.gun != null ? gunSlot(data.gun) : data?.slot;
    root
      .querySelectorAll(".socket")
      .forEach((el) =>
        el.classList.toggle(
          "match",
          id === "repair"
            ? !loot?.global &&
                el.dataset.slot === "helmet" &&
                items[el.dataset.item]?.durability < 100
            : el.dataset.slot === target &&
                compatible(Number(el.dataset.owner ?? p.index), id),
        ),
      );
    for (const el of root.querySelectorAll(
      ".carry[data-item],.pocket[data-item]",
    ))
      el.classList.toggle("match", fitsMod(p, id, el.dataset));
    showStats(p, drag || $("partsMenu") ? null : element);
    if (!drag && data?.gun != null && element && lentAt(p, element.dataset)) {
      $("advice").textContent = data.name + " · From a kit card · Goes back after the raid, so swap it for a gun you find";
      return;
    }
    const mods = element?.classList.contains("carry")
      ? p.mods[data?.gun]
      : data?.mods;
    if (!drag && mods && Object.keys(mods).length) {
      $("advice").textContent =
        Object.values(mods)
          .map((id) => items[id].name)
          .join(" · ") + "   /   Right-click weapon to detach";
      return;
    }
    $("advice").textContent =
      data?.gun != null && p[gunSlot(data.gun)] === data.gun
        ? data.name + " · Select to equip · Drag to a free space to store"
        : data
          ? data.name +
            (wanted[baseId(id)] ? "  •  A mission needs it" : "") +
            "  •  " +
            (data.effect || (data.value ? money(data.value) : "Supplies")) +
            (!compatible(p.index, id)
              ? " • Incompatible with " + (arms[p.index]?.name ?? "fists")
              : target
                ? "  •  " +
                  ((
                    data.gun != null
                      ? p[target] != null
                      : loadout(p, target)?.[target]
                  )
                    ? "Click to swap"
                    : "Click to equip")
                : "")
          : "Ctrl + click to transfer · Right-click for actions";
  }
  root.onmouseover = (e) => {
    if (drag || !$("weaponStats")) return;
    const b = e.target.closest("[data-item]");
    if (b && !b.contains(e.relatedTarget)) hint(b.dataset.item, b);
  };
  root.onmouseout = (e) => {
    const b = e.target.closest("[data-item]");
    if (!drag && b && !b.contains(e.relatedTarget) && $("weaponStats"))
      hint(null);
  };
  root.onfocusin = (e) => {
    if (e.target.dataset.item && $("weaponStats"))
      hint(e.target.dataset.item, e.target);
  };
  root.onfocusout = () => {
    if ($("weaponStats")) hint(null);
  };
  root.ondragstart = (e) => {
    const b = e.target.closest("[data-item]");
    if (!b) return;
    const rect = b.getBoundingClientRect();
    const size = width(b.dataset.item),
      tall = height(b.dataset.item);
    const grab = Math.floor((size * (e.clientX - rect.left)) / rect.width);
    const grabY = Math.floor((tall * (e.clientY - rect.top)) / rect.height);
    drag = {
      ...b.dataset,
      grab: Math.max(0, Math.min(size - 1, grab)),
      grabY: Math.max(0, Math.min(tall - 1, grabY)),
    };
    if (drag.quick) drag.act = "quick";
    dragPreview(e, b);
    root.classList.add("dragging");
    b.classList.add("dragSource");
    e.dataTransfer.setData("text/plain", drag.item);
    e.dataTransfer.effectAllowed = "move";
    hint(drag.item);
  };
  root.ondragend = () => {
    root.classList.remove("dragging");
    clearOver();
    root.querySelector(".dragSource")?.classList.remove("dragSource");
    drag = null;
    if ($("weaponStats")) hint(null);
  };
  root.ondragover = (e) => {
    if (!drag) return;
    e.preventDefault();
    const el = dropTarget(e, drag);
    const wide = el?.dataset.cell != null && area(drag.item) > 1;
    if (el === over && !wide) return;
    clearOver();
    over = el;
    if (!el) return;
    const box = boxUnder(el);
    if (box) {
      if (!caseTakes(box, drag.item) && !fitting(el)) return el.classList.add("reject");
      if (kindOf(el.dataset.item)) return el.classList.add("over");
    }
    if (kindOf(drag.item) && !el.closest('[data-drop="loot"]')) return el.classList.add("reject");
    const { slot, quick, mag, pocket, vault } = el.dataset;
    if (vault != null) {
      el.classList.add(vaultFits(drag.item) && drag.act !== "vault" ? "over" : "reject");
      return;
    }
    if (mag != null) {
      const fits = pours(drag, el) || (magOf(drag.item) && drag.act !== "mag" && !el.dataset.item);
      el.classList.add(fits ? "over" : "reject");
      return;
    }
    if (pours(drag, el)) {
      el.classList.add("over");
      return;
    }
    if (pocket != null && !el.classList.contains("match")) {
      el.classList.add(pocketFits(drag.item) && !["remove", "gun"].includes(drag.act) ? "over" : "reject");
      return;
    }
    if (el.classList.contains("match")) {
      el.classList.add("over");
      return;
    }
    if (wide) {
      const { tiles, valid } = wideDrop(el, drag, e.clientX, e.clientY);
      for (const tile of tiles) tile.classList.add(valid ? "over" : "reject");
      return;
    }
    const valid = slot
      ? el.classList.contains("match")
      : quick
        ? quickTypes.includes(baseId(drag.item))
        : !el.classList.contains("locked") &&
          (!el.dataset.item ||
            (area(el.dataset.item) === 1 &&
              ["take", "case", "bagItem", "pocket", "vault"].includes(drag.act)));
    el.classList.add(valid ? "over" : "reject");
  };
  root.parentElement.ondragover = (e) => {
    if (drag && !getState().loot?.global) e.preventDefault();
  };
  root.parentElement.ondrop = (e) => {
    if (!drag || getState().loot?.global || e.target.closest("section")) return;
    e.preventDefault();
    const source = drag;
    root.ondragend();
    action("ground", source);
  };
  root.ondrop = (e) => {
    if (!e.target.closest("section")) return;
    e.preventDefault();
    if (!drag) return;
    const source = drag;
    const el = dropTarget(e, source);
    const box = el && boxUnder(el);
    if (box && (kindOf(el.dataset.item) || (!caseTakes(box, source.item) && !fitting(el)))) {
      root.ondragend();
      return action("intoCase", source, box);
    }
    const wide =
      el?.dataset.cell != null && area(source.item) > 1
        ? wideDrop(el, source, e.clientX, e.clientY)
        : null;
    root.ondragend();
    if (!el || el.classList.contains("locked")) return;
    if (wide && !wide.valid)
      return notify("Not enough free space here");
    const { slot, quick, drop } = el.dataset;
    const cell = wide?.cell ?? el.dataset.cell;
    if (
      slot === "helmet" &&
      source.item === "repair" &&
      !getState().loot?.global
    )
      return action("useOne", source);
    const gun = items[el.dataset.item]?.gun;
    if (gun != null && mounts.includes(items[source.item].slot)) {
      if (lentAt(getState().p, el.dataset)) return notify(lentText);
      if (!compatible(gun, source.item))
        return notify("Incompatible attachment");
      if (!fitsMod(getState().p, source.item, el.dataset))
        return notify("This attachment is already on it");
      return action("install", source, { ...el.dataset });
    }
    // A magazine dropped on an equipped weapon loads it.
    if (gun != null && el.dataset.act === "gun" && magOf(source.item))
      return action("loadGun", { item: el.dataset.item }, source);
    // On a taken mount the new part changes places with the old one.
    if (
      slot === items[source.item].slot &&
      source.owner == null &&
      el.dataset.owner != null &&
      el.dataset.item
    ) {
      if (el.dataset.item === source.item) return notify("This attachment is already on it");
      const at = { act: "gun", item: gunIds[el.dataset.owner] };
      return compatible(+el.dataset.owner, source.item)
        ? action("install", source, at)
        : notify("Incompatible attachment");
    }
    if (quick && quickTypes.includes(baseId(source.item)))
      return action("assignQuick", source, quick);
    if (pours(source, el))
      return action("mergeMag", source, { ...el.dataset });
    if (el.dataset.vault != null) return source.act === "vault" ? undefined : action("vaultIn", source, +el.dataset.vault);
    if (el.dataset.pocket != null) {
      if (["remove", "gun"].includes(source.act)) return notify("Put it in the backpack first");
      return action("pocketIn", source, +el.dataset.pocket);
    }
    if (el.dataset.mag != null) {
      if (source.act === "mag") return;
      if (!magOf(source.item)) return notify("Only magazines fit here");
      return action("magIn", source);
    }
    if (slot) {
      if (
        source.owner != null &&
        el.dataset.owner != null &&
        source.slot === slot
      )
        return action(
          "swapMod",
          Number(source.owner),
          slot,
          Number(el.dataset.owner),
        );
      if (
        ((items[source.item].gun != null &&
          slot === gunSlot(items[source.item].gun)) ||
          (slot === items[source.item].slot && slot)) &&
        ["take", "case", "bagItem"].includes(source.act)
      )
        return action(source.act, +source.i, undefined, el.dataset.owner);
      if (source.act === "pocket" && slot === items[source.item].slot)
        return action("pocketWear", source, undefined, el.dataset.owner);
    } else if (cell !== undefined || drop === "loot") {
      return action("drag", source, {
        drop: el.closest("[data-drop]")?.dataset.drop || "bag",
        cell,
        at: Number(e.target.closest("[data-i]")?.dataset.i),
      });
    }
    notify("Choose a compatible slot");
  };
  root.oncontextmenu = (e) => {
    e.preventDefault();
    const b = e.target.closest("[data-item],[data-quick]");
    if (!b) return;
    $("partsMenu")?.remove();
    const source = { ...b.dataset };
    source.item ??= source.quick;
    const { p, loot } = getState();
    if (kindOf(source.item)) return action("openCase", source.item);
    const data = items[source.item];
    const mods = source.act === "gun" ? p.mods[data.gun] : data.mods;
    hint(null);
    const list =
      source.act === "case"
        ? getState().box
        : source.act === "take"
        ? loot?.loot
        : source.act === "bagItem"
          ? p.bag
          : source.act === "pocket"
            ? p.pockets
            : source.act === "vault"
              ? p.vault
              : null;
    partsMenu(b, source, mods ?? {}, loot, action, preview, list, p);
  };
}
