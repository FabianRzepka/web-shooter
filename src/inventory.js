import { supplyTypes } from "./loot.js";
import {
  packedGun,
  plateHP,
  spare,
  itemInfo,
  baseId,
  count,
  quickItems,
  weightLimit,
} from "./rules.js";
import { minCells, fitsMod } from "./profile.js";
function meter(n, max = 100) {
  return `<em class="bar ${n > max ? "heavy" : ""}"><u style="width:${Math.min(100, (n / max) * 100)}%"></u></em>`;
}
import { weight, gunIds, gunSlot, FISTS, used, width } from "./rules.js";
import { storageGrid, arrange } from "./profile.js";
import {
  arms,
  compatible,
  items,
  slotNames,
  mounts,
  capacity,
  value,
  weapon,
  loadout,
} from "./rules.js";
import { $, icon, plateMeter } from "./hud.js";

function slot(p, name) {
  const id = loadout(p, name)[name],
    data = items[id];
  return `<button class="socket gearSlot ${data?.grade ?? "empty"}" data-slot="${name}" data-act="remove" ${id ? 'draggable="true" data-item="' + id + '"' : ""}><i>${icon(data?.icon ?? name)}</i><span>${data ? data.name.split(" •")[0] : slotNames[name]}</span>${name === "pack" ? "<b>" + used(p.bag) + "/" + capacity(p) + "</b>" + meter(used(p.bag), capacity(p)) : data?.plates ? "<b>" + data.durability + "%</b>" + plateMeter(data) : data ? "<b>" + data.durability + "%</b>" + meter(data.durability) : ""}</button>`;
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
function partsMenu(b, source, mods, loot, action) {
  const parent = b.closest(".workshop");
  const menu = document.createElement("div");
  menu.id = "partsMenu";
  menu.setAttribute("role", "group");
  const entries = mounts.filter((k) => mods[k]);
  menu.innerHTML =
    "<header>" +
    items[source.item].name +
    "<small>ACTIONS</small></header>" +
    ((source.item === "repair" || quickItems.includes(baseId(source.item))) &&
    !loot?.global
      ? '<button data-cmd="useOne">Use</button>'
      : "") +
    ((source.amount ?? count(source.item)) > 1
      ? '<button data-cmd="split">Split stack</button>'
      : "") +
    (["take", "bagItem"].includes(source.act) &&
    (items[source.item].slot ||
      items[source.item].gun != null ||
      quickItems.includes(baseId(source.item)))
      ? '<button data-cmd="equip">Equip</button>'
      : "") +
    (!loot?.global && !(loot?.ground && source.act === "take")
      ? '<button data-cmd="ground">Drop on ground</button>'
      : "") +
    entries
      .map(
        (k) =>
          '<button data-part="' +
          k +
          '"><i>' +
          icon(items[mods[k]].icon) +
          "</i>" +
          items[mods[k]].name +
          "<small>Detach</small></button>",
      )
      .join("") +
    (entries.length > 1 ? '<button data-part="all">Detach all</button>' : "") +
    (source.act === "take"
      ? "<button data-move>Move to backpack</button>"
      : loot
        ? "<button data-move>Move to " +
          (loot.global ? "stash" : "container") +
          "</button>"
        : "");
  parent.append(menu);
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
    (data.stackBase ? '<b class="qty">×' + count(id) + "</b>" : "") +
    (data.plates
      ? plateMeter(data)
      : data.durability
        ? meter(data.durability)
        : "") +
    "<span>" +
    data.name.split(" •")[0] +
    "</span></button>"
  );
}
function grid(list, slots, source) {
  return slots
    .map((i, k) => {
      if (i >= 0 && slots[k - 1] === i) return "";
      const id = list[i];
      return item(id, i, source, k).replace(
        'class="pocket',
        'style="grid-column:span ' + width(id) + '" class="pocket',
      );
    })
    .join("");
}
function stats(p, candidate) {
  if (p.index === FISTS) return "";
  const base = weapon(p.index, p.mods);
  const slot = items[candidate]?.slot;
  const preview =
    mounts.includes(slot) && compatible(p.index, candidate)
      ? weapon(
          p.index,
          p.mods.map((m, i) =>
            i === p.index ? { ...m, [slot]: candidate } : m,
          ),
        )
      : base;
  const format = (k, v) =>
    k === "zoom" ? "×" + v.toFixed(2) : Math.round(v * 100) + "%";
  return [
    ["zoom", "Zoom", 3.5],
    ["kick", "Recoil", arms[p.index].kick],
    ["spread", "Spread", arms[p.index].spread],
    ["noise", "Noise", 1],
  ]
    .map(([k, title, max]) => {
      const convert = (x) => (k === "zoom" ? x : x / max);
      const normal = k === "zoom" ? (p.index === 2 ? 3.5 : 1.44) : 1;
      const a = convert(base[k]),
        b = convert(preview[k]);
      const effect = Math.round((b / normal - 1) * 100);
      const delta = Math.round((b / a - 1) * 100);
      const pct = (n) => (n > 0 ? "+" : "−") + Math.abs(n) + "%";
      const change = a !== b ? delta : effect;
      const improved = k === "zoom" ? change > 0 : change < 0;
      return (
        '<div class="measure ' +
        (a !== b ? "delta" : "") +
        '">' +
        title +
        '<em><u style="width:' +
        Math.min(100, (preview[k] / max) * 100) +
        '%"></u></em><b>' +
        format(k, b) +
        (change
          ? ' <span class="' +
            (improved ? "plusStat" : "minusStat") +
            '">' +
            (a !== b ? "→ " : "") +
            pct(change) +
            "</span>"
          : "") +
        "</b></div>"
      );
    })
    .join("");
}
function attachmentRow(p, index) {
  if (index == null) return "";
  const slots = mounts.filter(
    (k) => !(index === 1 && k === "grip") && !(index === 2 && k === "optic"),
  );
  return (
    '<div class="mounts">' +
    slots
      .map((k) => {
        const id = p.mods[index][k];
        const label =
          slotNames[k] +
          (id ? " · " + items[id].name + " · Remove" : " · Drop attachment");
        return `<button class="socket mount ${id ? items[id].grade : "vacant"}" data-owner="${index}" data-slot="${k}" data-act="remove" aria-label="${label}"  ${id ? 'draggable="true" data-item="' + id + '"' : ""}><i>${icon(items[id]?.icon ?? (k === "muzzle" ? "silencer" : k))}</i></button>`;
      })
      .join("") +
    "</div>"
  );
}
function showStats(p, element) {
  const panel = $("weaponStats");
  if (!panel) return;
  const item = items[element?.dataset.item];
  const owner = element?.dataset.owner;
  const index =
    owner != null
      ? Number(owner)
      : (item?.gun ?? (item?.bonus ? p.index : null));
  panel.hidden = !item;
  if (!item) return;
  const info = itemInfo(
    element.dataset.act === "gun"
      ? packedGun(index, p.mods[index])
      : element.dataset.item,
  );
  const qty = Number(element.dataset.amount) || 1;
  if (item.gun == null) {
    panel.innerHTML = `<h3>${item.name.split(" •")[0]}<small>${item.plates ? item.hp / plateHP + " / " + item.plates + " plates · " + item.durability + "% vest" : item.durability ? item.durability + "% durability" : ""}</small></h3>${item.plates ? plateMeter(item) : ""}<div>${item.effect ?? (item.value ? "Sell at the stash" : item.stackBase ? "Stackable supply" : "")}</div>`;
  } else {
    const equipped = element.closest(".weaponRow");
    const view = { ...p, index };
    if (!equipped && item?.gun != null) {
      view.mods = arms.map(() => ({}));
      view.mods[index] = item.mods ?? {};
    }
    const gun = weapon(index, view.mods);
    panel.innerHTML = `<h3>${gun.name}<small>${gun.kind} · ${gun.rpm} RPM</small></h3>
 <div class="specs"><span>Damage <b>${gun.power}</b></span><span>Capacity <b>${gun.capacity}</b></span><span>Reload <b>${Number(gun.load.toFixed(2))}s</b></span></div>
 <div id="metrics">${stats(view, element.dataset.item)}</div>`;
  }
  panel.innerHTML += `<footer>${(info.mass * qty).toFixed(2)} kg <b>${info.price * qty} cr</b></footer>`;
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
  const label = primary ? "Rifle / sniper" : "Pistol / fists";
  return `<div class="weaponRow ${current === p.index ? "chosen" : ""}">
 <button data-slot="${name}" class="socket carry" data-act="gun" data-i="${current}" ${id ? 'draggable="true" data-item="' + id + '"' : ""}>
 <kbd>${primary ? 1 : 2}</kbd><i>${icon(id ? items[id].icon : primary ? "gun0" : "fist")}</i><span><small>${label}</small>${id ? items[id].name : primary ? "Empty" : "Fists"}</span>
 ${dots(p.mods[i])}
 ${id ? "<b>" + p.ammo[i] + " / " + spare(p, i) + "</b>" : ""}</button>
 ${attachmentRow(p, i)}
 ${id ? '<button class="unstrap" data-act="unstrap" data-slot="' + name + '" title="Move to pack">×</button>' : ""}</div>`;
}
export function inventory(p, loot, credits = 0) {
  const base = !!loot?.global;
  const cells = arrange(p);

  const sort = (dest) =>
    `<button class="tidy" data-act="sort" data-dest="${dest}" title="Sort and merge stacks">⇅ Sort</button>`;
  const mass = weight(p);
  const quick = p.quickSlots
    .map(
      (id, i) =>
        `<button class="pocket ${p[id] ? items[id].grade : "empty"}" data-act="${id}" data-quick="${id}" data-amount="${p[id]}" ${p[id] ? 'draggable="true" data-item="' + id + '"' : ""}><i>${icon(items[id].icon)}</i><kbd>${i + 3}</kbd><b class="qty">×${p[id]}</b></button>`,
    )
    .join("");
  const title = base
    ? "Stash"
    : loot?.ground
      ? "Dropped items"
      : loot?.drop
        ? "Field cache"
        : (supplyTypes[loot?.type]?.[0] ?? "Chest");
  return `<div class="floatBar"><strong>◈ &nbsp;${credits.toLocaleString("en-US")} cr</strong><button data-act="play"><kbd>ESC</kbd> Close</button></div>
 <div class="workshop">
 <section class="kitPanel"><div class="equipmentRail"><h3>Equipment <small class="mass">${mass.toFixed(1)} / ${weightLimit} kg ${meter(mass, weightLimit)}</small></h3>
 <div class="pair">${equippedSlot(p, "primary")}${equippedSlot(p, "sidearm")}</div>
 <div class="sockets">${["helmet", "pack", "vest"].map((k) => slot(p, k)).join("")}</div>
 <div class="hotbar"><h3>Quick use</h3>${quick}</div>
 </div><div class="packRail"><h3>Backpack <small>${used(p.bag)} / ${capacity(p)}</small>${sort("bag")}</h3>
 <div class="bagGrid" data-drop="bag">${grid(p.bag, cells, "bagItem") + '<div class="pocket locked" title="Equip a larger pack"></div>'.repeat(items.pack.cells - capacity(p))}</div></div></section>
 <div hidden id="weaponStats" role="tooltip"></div>
 <section class="cargo" ${loot ? "" : "hidden"}>${
   loot
     ? `<h3>${title}<small>${used(loot.loot)}</small>${sort("loot")}</h3>
 <div class="lootList" data-drop="loot">${grid(loot.loot, storageGrid(loot.loot, minCells(loot)), "take")}</div>
 ${base ? '<button class="collect" data-act="unload">Store pockets</button><button class="collect" data-act="sell">Sell valuables · ' + value({ bag: loot.loot }) + " cr</button>" : loot.loot.length ? '<button class="collect" data-act="all">Take all</button>' : ""}`
     : ""
 }</section>
 </div><div class="advice" id="advice">Ctrl + click to transfer · Right-click for actions${base ? "" : " · Drag outside to drop"}</div>`;
}
export function bindInventory(root, getState, action, notify) {
  let drag = null,
    over = null;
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
  root.addEventListener("scroll", () => $("partsMenu")?.remove(), true);
  function hint(id, element) {
    const { p } = getState();
    const data = items[id],
      target = data?.gun != null ? gunSlot(data.gun) : data?.slot;
    root
      .querySelectorAll(".socket")
      .forEach((el) =>
        el.classList.toggle(
          "match",
          el.dataset.slot === target &&
            (!el.dataset.owner || !el.dataset.item || element === el) &&
            compatible(Number(el.dataset.owner ?? p.index), id),
        ),
      );
    for (const el of root.querySelectorAll(
      ".carry[data-item],.pocket[data-item]",
    ))
      el.classList.toggle("match", fitsMod(p, id, el.dataset));
    showStats(p, drag || $("partsMenu") ? null : element);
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
            "  •  " +
            (data.effect || (data.value ? data.value + " cr" : "Supplies")) +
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
    drag = { ...b.dataset };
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
    const el = e.target.closest(
      "[data-cell],[data-slot],[data-quick],.lootList .pocket,[data-drop]",
    );
    if (el === over) return;
    clearOver();
    over = el;
    if (!el) return;
    const { slot, quick, cell } = el.dataset;
    const data = items[drag.item];
    if (el.classList.contains("match")) {
      el.classList.add("over");
      return;
    }
    const size = width(drag.item),
      wide = size > 1;
    if (cell != null && wide) {
      const start = size === 3 ? Math.floor(+cell / 3) * 3 : +cell;
      const row = [
        ...el.closest("[data-drop]").querySelectorAll("[data-cell]"),
      ].filter(
        (it) => +it.dataset.cell >= start && +it.dataset.cell < start + size,
      );
      const full =
        (start % 6) + size > 6 ||
        row.some(
          (it) => it.dataset.item && !it.classList.contains("dragSource"),
        );
      const swap =
        width(el.dataset.item) === size &&
        ["bagItem", "take"].includes(drag.act);
      for (const it of row) it.classList.add(full && !swap ? "reject" : "over");
      return;
    }
    const valid = slot
      ? el.classList.contains("match")
      : quick
        ? quickItems.includes(baseId(drag.item))
        : !el.classList.contains("locked") &&
          (!el.dataset.item ||
            (width(el.dataset.item) === 1 &&
              ["take", "bagItem"].includes(drag.act)));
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
    root.ondragend();
    const el = e.target.closest(
      "[data-cell],[data-slot],[data-quick],[data-drop]",
    );
    if (!el) return;
    const { slot, cell, quick, drop } = el.dataset;
    if (
      items[el.dataset.item]?.gun != null &&
      mounts.includes(items[source.item].slot)
    )
      return action("install", source, { ...el.dataset });
    if (
      slot &&
      source.owner == null &&
      el.dataset.owner != null &&
      el.dataset.item
    )
      return notify("Remove the current attachment first");
    if (quick && quickItems.includes(baseId(source.item)))
      return action("assignQuick", source, quick);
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
        ["take", "bagItem"].includes(source.act)
      )
        return action(source.act, +source.i, undefined, el.dataset.owner);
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
    const b = e.target.closest("[data-item]");
    if (!b) return;
    $("partsMenu")?.remove();
    const source = { ...b.dataset };
    const { p, loot } = getState();
    const data = items[source.item];
    const mods = source.act === "gun" ? p.mods[data.gun] : data.mods;
    hint(null);
    partsMenu(b, source, mods ?? {}, loot, action);
  };
}
