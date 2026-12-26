import { cases, caseTakes, groupOf, kindOf } from "./cases.js";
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
  vaultList,
  vaultTakes,
  canTurn,
  markOf,
  sameShape,
  setColumns,
  freeQuick,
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
import { storageGrid, arrange, layout } from "./profile.js";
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
// Where items lie in a grid and can be turned.
const grids = ["bagItem", "take", "case", "vault"];
function partsMenu(b, source, mods, loot, action, preview, list, p) {
  const parent = b.closest(".workshop");
  const menu = document.createElement("div");
  menu.id = "partsMenu";
  menu.setAttribute("role", "group");
  const lent = p && lentAt(p, source);
  // Parts of a gun in the safe case wait until it is taken out.
  const locked = source.act === "vault";
  const entries = lent || locked ? [] : mounts.filter((k) => mods[k]);
  // An empty quick slot only offers the choice of its type.
  const empty = source.quick && !(+source.amount);
  // A slot can take what the player has: in another slot, in the backpack and
  // the pockets, or in the open stash.
  const near = source.quick ? [...p.bag, ...(p.pockets ?? []), ...(loot?.global ? loot.loot : [])] : [];
  const choices = !source.quick ? "" : quickTypes
    .map((id) => ({
      id,
      at: p[id] > 0 ? p.quickSlots.indexOf(id) : -1,
      n: near.reduce((sum, x) => sum + (baseId(x) === id ? count(x) : 0), 0),
    }))
    .filter(({ id, at, n }) => (id !== source.quick || empty) && (at >= 0 || n))
    .map(({ id, at, n }) => `<button data-put="${id}" data-product="${id}" class="partRow ${items[id].grade}"><i></i><span>${items[id].name}<small>${at < 0 ? n + " at hand · up to " + quickMax(p, id) : "Now on key " + (at + quickKey)}</small></span><small>${at < 0 ? "Choose" : "Swap"}</small></button>`)
    .join("");
  menu.innerHTML =
    "<header>" +
    (empty ? "Quick slot " + (p.quickSlots.indexOf(source.quick) + quickKey) + "<small>EMPTY</small></header>" : items[source.item].name + "<small>ACTIONS</small></header>") +
    (lent ? "<small>FROM A KIT CARD · PARTS ARE LOCKED</small>" : "") +
    ([...looseSupplies, ...treatments].includes(baseId(source.item)) &&
    !loot?.global && !empty && !locked
      ? '<button data-cmd="useOne">Use</button>'
      : "") +
    (canTurn(source.item) && grids.includes(source.act)
      ? '<button data-cmd="turn">Rotate <kbd>R</kbd></button>'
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
      inQuick(p, source.item) || (quickTypes.includes(baseId(source.item)) && freeQuick(p)))
      ? '<button data-cmd="equip">Equip</button>'
      : "") +
    (p && vaultTakes(p, source.item) && ["take", "case", "bagItem", "pocket", "mag"].includes(source.act)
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
    (source.quick ? "<small>PUT IN THIS SLOT</small>" + (choices || "<small>No other supplies at hand</small>") : "") +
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
  menu.querySelector("button")?.focus({ preventScroll: true });
}
// The picture that follows the cursor. It has the size of the place that the item
// takes in a grid, also when it comes from a slot of the operator.
const plainShape = (drag) => markOf(drag.item, drag.turned);
function dragGhost(root, b) {
  const el = document.createElement("div");
  el.className = "dragGhost";
  el.append(b.querySelector("i").cloneNode(true));
  document.body.append(el);
  const tile = root.querySelector(".packRail .bagGrid"),
    cell = tile.getBoundingClientRect().width / columnsOf([]);
  return {
    move(drag, x, y) {
      const w = width(plainShape(drag)) * cell,
        h = height(plainShape(drag)) * cell;
      el.classList.toggle("turned", !!drag.turned);
      el.style.width = w + "px";
      el.style.height = h + "px";
      el.style.transform = `translate(${x - drag.px * w}px, ${y - drag.py * h}px)`;
    },
    remove: () => el.remove(),
  };
}
// The cell of the item that the cursor holds, from the place inside its picture.
function grabCell(drag) {
  const part = (share, n) => Math.max(0, Math.min(n - 1, Math.floor(share * n)));
  drag.grab = part(drag.px, width(plainShape(drag)));
  drag.grabY = part(drag.py, height(plainShape(drag)));
}
function item(id, i, source, cell, turned = false) {
  const attr = (cell == null ? "" : ' data-cell="' + cell + '"') + (turned ? ' data-turned="1"' : "");

  if (!id) return '<div class="pocket empty"' + attr + "></div>";
  const data = items[id];
  return (
    '<button class="pocket ' +
    data.grade +
    (wanted[baseId(id)] ? " wanted" : "") +
    (kindOf(id) ? " caseTile" : "") +
    (turned ? " turned" : "") +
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
function grid(list, slots, source, tile = (id, i, k, turned) => item(id, i, source, k, turned)) {
  const seen = new Set();
  return slots
    .map((i, k) => {
      if (i >= 0) {
        if (seen.has(i)) return "";
        seen.add(i);
      }
      const id = i >= 0 ? list[i] : undefined;
      const turned = slots.turned.has(i);
      return tile(id, i, k, turned).replace(
        'class="pocket',
        'style="' + span(id && markOf(id, turned)) + '" class="pocket',
      );
    })
    .join("");
}
// The icons above the stash. Each shows only its own kind of things, moved together.
const shelves = [
  ["", "Everything", "cube"],
  ["guns", "Weapons", "gun0"],
  ["gear", "Armor, helmets and packs", "vest"],
  ["supplies", "Medical supplies, plates and magazines", "med"],
  ["parts", "Attachments", "scope"],
  ["loot", "Valuables and materials", "gem"],
];
const shelfBar = (list, shelf) =>
  '<div class="shelves" role="group" aria-label="Show in the stash">' +
  shelves
    .map(([id, name, sign]) => {
      const n = id ? list.filter((x) => groupOf(x) === id).length : list.length;
      return `<button data-act="shelf" data-i="${id}" aria-pressed="${shelf === id}" title="${name} · ${n}"${n || shelf === id ? "" : " disabled"}>${icon(sign)}</button>`;
    })
    .join("") +
  "</div>";
function shelfGrid(list, shelf) {
  const own = [...list.keys()].filter((i) => groupOf(list[i]) === shelf),
    cols = columnsOf(list),
    some = setColumns(own.map((i) => list[i]), cols);
  let rows = Math.max(8, Math.ceil(used(some) / cols)),
    slots;
  // Without a cell on the tiles a drop here lands on the first free place.
  do slots = layout(some, cols * rows++, [], null, cols);
  while (new Set(slots.filter((i) => i >= 0)).size < some.length);
  return grid(some, slots, "take", (id, i, k, turned) => item(id, own[i], "take", null, turned));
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
      ' title="What lies in the case survives your death"><b>Not rented</b><small>Rent it at the computer in the Base tab</small></button>'
    );
  const [columns, rows] = caseShape,
    list = vaultList(p);
  return (
    grid(list, storageGrid(list), "vault") +
    ('<div class="pocket locked" title="Upgrade the case at the computer of the base"><i>' + icon("lock") + "</i></div>").repeat(columns * rows - p.vaultCells)
  );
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
export function inventory(p, loot, credits = 0, { needs = {}, spare: sale = 0, rent, raid, cases: boxes, shelf = "" } = {}) {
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
        p[id] > 0
          ? `<button class="pocket ${items[id].grade}" data-act="${id}" data-quick="${id}" data-amount="${p[id]}" draggable="true" data-item="${id}" title="${items[id].name} · Right-click to change"><i></i><kbd>${i + quickKey}</kbd><b class="qty">×${p[id]}/${quickMax(p, id)}</b></button>`
          : `<button class="pocket empty" data-act="${id}" data-quick="${id}" data-amount="0" title="Empty · Takes any medical supply, plate, grenade or repair kit"><kbd>${i + quickKey}</kbd></button>`,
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
 <div class="caseRow${p.vaultCells ? " rented" : ""}"><h3 class="pocketTitle vaultTitle">${icon("shield")}Safe case ${p.vaultCells ? `<small>${used(p.vault ?? [])} / ${p.vaultCells}</small>` : ""}${rent && p.vaultCells ? `<em>${rent.state === "raid" ? "Survives death" : waitText(rent.left) + " left"}</em>` : "<em>Survives death</em>"}</h3>
 <div class="bagGrid pockets vault"${p.vaultCells ? ` data-drop="vault" data-cols="${caseShape[0]}" style="--cols:${caseShape[0]}"` : ""}>${vaultTiles(p, rent)}</div></div></div></section>
 <div hidden id="weaponStats" role="tooltip"></div>
 <section class="cargo" ${loot ? "" : "hidden"}>${
   loot
     ? `<h3>${title}<small>${searching(loot) ? "Searching…" : used(loot.loot) + (base ? " / " + minCells(loot) : "")}</small>${boxes?.more ? '<button class="tidy buyCase" data-act="toShelves" title="A case takes a few cells and holds many more">+ Buy case</button>' : ""}${shelf ? "" : sort("loot")}</h3>${boxes ? shelfBar(loot.loot, shelf) : ""}
 <div class="lootList" data-drop="loot" data-cols="${columnsOf(loot.loot)}" style="--cols:${columnsOf(loot.loot)}">${shelf ? shelfGrid(loot.loot, shelf) : lootGrid(loot)}</div>
 ${base ? '<button class="collect" data-act="unload">Store all</button><button class="collect" data-act="sell">Sell valuables · ' + money(sale) + "</button>" : loot.loot.length ? '<button class="collect" data-act="all">Take all</button>' : ""}`
     : ""
 }</section>
 ${boxes?.open ? caseWindow(boxes.open, sort) : ""}</div><div class="advice" id="advice">${advice}${base ? "" : " · Drag outside to drop"}</div>`;
}
const advice = "Ctrl + click to transfer · Right-click for actions · R rotates an item";
// Pick the closest legal footprint under the cursor, respecting the grabbed cell.
function wideDrop(el, drag, x, y) {
  const shape = plainShape(drag),
    lies = (el) => el.dataset.item && markOf(el.dataset.item, el.dataset.turned);
  const w = width(shape),
    h = height(shape);
  const map = [];
  const box = el.closest("[data-drop]");
  const COLUMNS = Number(box.dataset.cols) || 6;
  for (const tile of box.querySelectorAll("[data-cell]"))
    for (const k of footprint(+tile.dataset.cell, lies(tile), COLUMNS))
      map[k] = tile;
  const rows = Math.ceil(map.length / COLUMNS);
  // The cell under the cursor, also inside a tile that spans several cells.
  const rect = el.getBoundingClientRect();
  const ew = width(lies(el)),
    eh = height(lies(el)),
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
      const cover = footprint(cell, shape, COLUMNS).map((k) => map[k]);
      // Items change places between two grids, never within one: the other would jump away.
      const swap =
        el.dataset.item &&
        el.dataset.act !== drag.act &&
        !el.classList.contains("dragSource") &&
        sameShape(lies(el), shape) &&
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
    "[data-cell],[data-pocket],[data-slot],[data-quick],[data-mag],.locked,.pocket[data-item],[data-drop]",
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
  const inVault = (el) => !!el.closest('[data-drop="vault"]');
  const vaultOpen = (source) =>
    ["take", "case", "bagItem", "pocket", "mag", "quick", "vault"].includes(source.act) && vaultTakes(getState().p, source.item);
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
      el.classList.toggle("match", el.dataset.act !== "vault" && fitsMod(p, id, el.dataset));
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
          : advice;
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
  // Dragging follows the pointer instead of the browser's own drag and drop, which
  // swallows every key until the item is let go. R turns the item meanwhile.
  let ghost = null,
    press = null,
    at = { x: 0, y: 0 };
  root.ondragstart = (e) => e.preventDefault();
  function begin() {
    const { b, x, y } = press;
    press = null;
    if (!b.isConnected) return;
    const rect = b.getBoundingClientRect();
    drag = { ...b.dataset, px: (x - rect.left) / rect.width, py: (y - rect.top) / rect.height };
    if (drag.quick) drag.act = "quick";
    grabCell(drag);
    ghost = dragGhost(root, b);
    root.classList.add("dragging");
    b.classList.add("dragSource");
    hint(drag.item);
    requestAnimationFrame(scrollEdge);
  }
  function endDrag() {
    root.classList.remove("dragging");
    clearOver();
    root.querySelector(".dragSource")?.classList.remove("dragSource");
    ghost?.remove();
    drag = ghost = press = null;
    if ($("weaponStats")) hint(null);
  }
  const under = () => document.elementFromPoint(at.x, at.y) ?? document.body;
  function follow() {
    ghost.move(drag, at.x, at.y);
    const target = under();
    if (root.contains(target)) dragOver({ target, clientX: at.x, clientY: at.y });
    else clearOver();
  }
  // Near the upper or lower edge of a grid the list scrolls on.
  function scrollEdge() {
    if (!drag) return;
    requestAnimationFrame(scrollEdge);
    const list = under().closest(".lootList, .bagGrid");
    if (!list || list.scrollHeight <= list.clientHeight + 2) return;
    const box = list.getBoundingClientRect(),
      edge = 34,
      push = at.y < box.top + edge ? at.y - box.top - edge : at.y > box.bottom - edge ? at.y - box.bottom + edge : 0;
    const before = list.scrollTop;
    list.scrollTop += push * 0.3;
    if (list.scrollTop !== before) follow();
  }
  root.addEventListener("pointerdown", (e) => {
    const b = e.target.closest('[draggable="true"][data-item]');
    if (drag) endDrag();
    press = b && e.button === 0 && e.pointerType !== "touch" ? { b, x: e.clientX, y: e.clientY } : null;
  });
  window.addEventListener("pointermove", (e) => {
    if (!press && !drag) return;
    at = { x: e.clientX, y: e.clientY };
    // A few pixels tell a drag from a click.
    if (press && Math.hypot(at.x - press.x, at.y - press.y) > 4) begin();
    if (!drag) return;
    if (!root.querySelector(".workshop") || !(e.buttons & 1)) return endDrag();
    follow();
  });
  window.addEventListener("pointerup", (e) => {
    press = null;
    if (!drag || e.button !== 0) return;
    at = { x: e.clientX, y: e.clientY };
    // The click that follows belongs to the drag.
    const stop = (e) => (e.stopPropagation(), e.preventDefault());
    window.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", stop, true));
    const target = under();
    if (!root.querySelector(".workshop")) return endDrag();
    if (root.contains(target) && target.closest("section")) return dropOn({ target, clientX: at.x, clientY: at.y });
    const source = drag;
    endDrag();
    if (!getState().loot?.global) action("ground", source);
  });
  window.addEventListener("pointercancel", () => (drag || press) && endDrag());
  window.addEventListener("blur", () => (drag || press) && endDrag());
  window.addEventListener(
    "keydown",
    (e) => {
      if (drag && e.code === "Escape") {
        e.stopImmediatePropagation();
        e.preventDefault();
        return endDrag();
      }
      if (e.code !== "KeyR" || e.repeat || e.ctrlKey || e.metaKey || !root.querySelector(".workshop")) return;
      if (drag) {
        if (!canTurn(drag.item)) return;
        // The picture turns to the right around the cursor.
        drag.turned = drag.turned ? undefined : "1";
        [drag.px, drag.py] = [1 - drag.py, drag.px];
        grabCell(drag);
        clearOver();
        return follow();
      }
      const b = root.querySelector(".pocket[data-item]:hover");
      if (b && grids.includes(b.dataset.act) && canTurn(b.dataset.item)) action("turn", { ...b.dataset });
    },
    true,
  );
  function dragOver(e) {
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
    const { slot, quick, mag, pocket } = el.dataset;
    if (inVault(el) && !vaultOpen(drag)) return el.classList.add("reject");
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
              ["take", "case", "bagItem", "pocket"].includes(drag.act)));
    el.classList.add(valid ? "over" : "reject");
  }
  function dropOn(e) {
    const source = drag;
    const el = dropTarget(e, source);
    const box = el && boxUnder(el);
    if (box && (kindOf(el.dataset.item) || (!caseTakes(box, source.item) && !fitting(el)))) {
      endDrag();
      return action("intoCase", source, box);
    }
    const wide =
      el?.dataset.cell != null && area(source.item) > 1
        ? wideDrop(el, source, e.clientX, e.clientY)
        : null;
    endDrag();
    if (!el || el.classList.contains("locked")) return;
    if (wide && !wide.valid)
      return notify("Not enough free space here");
    const { slot, quick, drop } = el.dataset;
    const cell = wide?.cell ?? el.dataset.cell;
    if (inVault(el)) return cell === undefined ? undefined : action("vaultIn", source, +cell);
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
    } else if (cell !== undefined || drop === "loot" || el.closest('[data-drop="loot"]')) {
      // A shelf of the stash has no cells of its own to move things around in.
      if (cell === undefined && source.act === "take") return;
      return action("drag", source, {
        drop: el.closest("[data-drop]")?.dataset.drop || "bag",
        cell,
        at: Number(e.target.closest("[data-i]")?.dataset.i),
      });
    }
    notify("Choose a compatible slot");
  }
  root.oncontextmenu = (e) => {
    e.preventDefault();
    const b = e.target.closest("[data-item],[data-quick]");
    if (!b) return;
    $("partsMenu")?.remove();
    const source = { ...b.dataset };
    if (drag) return;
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
