import { supplyTypes } from "./loot.js";
import { ammoPool } from "./rules.js";
import { weight, gunIds, gunSlot, FISTS, used, width } from "./rules.js";
import { storageGrid, arrange } from "./profile.js";
import {
  arms,
  compatible,
  durability,
  items,
  slotNames,
  mounts,
  capacity,
  value,
  weapon,
  loadout,
} from "./rules.js";
import { $, icon } from "./hud.js";

function slot(p, name) {
  const id = loadout(p, name)[name],
    data = items[id];
  if ((name === "grip" && p.index === 1) || (name === "optic" && p.index === 2))
    return (
      '<button class="socket empty" disabled><i>' +
      icon("lock") +
      "</i><span>" +
      slotNames[name] +
      "</span><small>" +
      (name === "optic" ? "Built-in ×3.5" : "Unavailable") +
      "</small></button>"
    );
  return (
    '<button class="socket ' +
    (data ? data.grade : "empty") +
    '" data-slot="' +
    name +
    (data ? '" draggable="true" data-item="' + id : "") +
    '" data-act="remove" title="' +
    (data ? data.effect + " • Remove" : "Drop here or click a matching item") +
    '"><i>' +
    icon(data?.icon || (name === "muzzle" && "silencer") || name) +
    "</i><span>" +
    slotNames[name] +
    "</span><small>" +
    (name === "helmet" && data
      ? "K-2 • " + durability(p) + "%"
      : data?.name || "Empty") +
    "</small></button>"
  );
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
    "<small>ATTACHMENTS</small></header>" +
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
    if (source.act === "take") return action("store", +source.i);
    action("drag", source, { drop: "loot" });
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
  const scale = Math.min(
    (card.width - 6) / img.naturalWidth,
    (card.height - 6) / img.naturalHeight,
  );
  ctx.translate(card.width / 2, card.height / 2);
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
    "<span>" +
    data.name +
    "</span><small>" +
    (data.effect || (data.value ? data.value + " cr" : "Take")) +
    "</small></button>"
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
        return `<button class="socket mount ${id ? items[id].grade : "vacant"}" data-owner="${index}" data-slot="${k}" data-act="remove" aria-label="${label}" title="${label}" ${id ? 'draggable="true" data-item="' + id + '"' : ""}><i>${icon(items[id]?.icon ?? (k === "muzzle" ? "silencer" : k))}</i></button>`;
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
  panel.hidden = index == null || index === FISTS;
  if (panel.hidden) return;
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
 ${id ? "<b>" + p.ammo[i] + " / " + p.reserve[ammoPool(i)] + "</b>" : ""}</button>
 ${attachmentRow(p, i)}
 ${id ? '<button class="unstrap" data-act="unstrap" data-slot="' + name + '" title="Move to pack">×</button>' : ""}</div>`;
}
export function inventory(p, loot, credits = 0) {
  const base = !!loot?.global;
  const cells = arrange(p);

  const container = loot
    ? '<div class="lootList" data-drop="loot">' +
      grid(loot.loot, storageGrid(loot.loot), "take") +
      "</div>" +
      (base
        ? '<button class="collect" data-act="unload">Store pockets</button><button class="collect" data-act="sell">Sell valuables · ' +
          value({ bag: loot.loot }) +
          " cr</button>"
        : loot.loot.length
          ? '<button class="collect" data-act="all">Take all</button>'
          : "")
    : '<p class="emptyText">Approach a chest or locker and press <kbd>E</kbd> to search.</p>';
  return `<header><h2>${base ? "GLOBAL INVENTORY" : "INVENTORY"}</h2><strong>${weight(p).toFixed(1)} kg</strong><strong>${base ? credits : value(p)} cr</strong><button data-act="play">${base ? "Main menu" : "Resume"} <kbd>Tab</kbd></button></header>
 <div class="workshop">

 <section class="loadout"><h3>Equipment</h3>
 ${equippedSlot(p, "primary")}${equippedSlot(p, "sidearm")}
 <div class="sockets">${["helmet", "pack", "vest"].map((k) => slot(p, k)).join("")}</div></section>
 <section class="pockets"><h3>${p.worn.pack ? "Field pack" : "Backpack"} <small>${used(p.bag)} / ${capacity(p)}</small></h3>
 <div class="bagGrid" data-drop="bag">${grid(p.bag, cells, "bagItem") + Array.from({ length: 12 - capacity(p) }, () => '<div class="pocket locked" title="Equip a backpack to unlock"><i>' + icon("lock") + "</i></div>").join("")}</div>
 <h3 class="quickTitle">Quick use</h3> <div class="quick">${["med", "armor"].map((id) => '<button data-act="' + id + '" data-quick="' + id + '" ' + (p[id] ? 'draggable="true" data-item="' + id + '"' : "") + "><i>" + icon(items[id].icon) + "</i> × " + p[id] + " <kbd>" + (id === "med" ? 3 : 4) + "</kbd></button>").join("")}</div></section>
 <div hidden id="weaponStats" role="tooltip"></div>
 <section class="cargo" ${loot ? "" : "hidden"}><h3>${base ? "Stash" : loot ? (loot.drop ? "Field cache" : (supplyTypes[loot.type]?.[0] ?? "Chest")) : "Nearby"} <small>${loot?.loot.length ?? 0}</small></h3>${container}</section>
</div>
 <div class="advice" id="advice">Drag to move  ·  Right-click a modded weapon to detach  ·  Hover for stats</div>`;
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
            compatible(Number(el.dataset.owner ?? p.index), id),
        ),
      );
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
          : "Drag to move  ·  Right-click a modded weapon to detach  ·  Hover for stats";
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
    const wide = width(drag.item) === 3;
    if (cell != null && wide) {
      const start = Math.floor(+cell / 3) * 3;
      const row = [
        ...el.closest("[data-drop]").querySelectorAll("[data-cell]"),
      ].filter(
        (it) => +it.dataset.cell >= start && +it.dataset.cell < start + 3,
      );
      const full = row.some(
        (it) => it.dataset.item && !it.classList.contains("dragSource"),
      );
      const swap =
        width(el.dataset.item) === 3 && ["bagItem", "take"].includes(drag.act);
      for (const it of row) it.classList.add(full && !swap ? "reject" : "over");
      return;
    }
    const valid = slot
      ? el.classList.contains("match")
      : quick
        ? quick === drag.item
        : !el.classList.contains("locked") &&
          (!el.dataset.item ||
            (width(el.dataset.item) === 1 &&
              ["take", "bagItem"].includes(drag.act)));
    el.classList.add(valid ? "over" : "reject");
  };
  root.ondrop = (e) => {
    e.preventDefault();
    if (!drag) return;
    const source = drag;
    root.ondragend();
    const el = e.target.closest(
      "[data-cell],[data-slot],[data-quick],[data-drop]",
    );
    if (!el) return;
    const { slot, cell, quick, drop } = el.dataset;
    if (slot || quick) {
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
          (slot === items[source.item].slot && slot) ||
          quick === source.item) &&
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
    if (data?.gun != null) {
      const mods = source.act === "gun" ? p.mods[data.gun] : data.mods;
      if (mods && Object.keys(mods).length) {
        hint(null);
        return partsMenu(b, source, mods, loot, action);
      }
    }
    if (source.owner != null)
      return action("remove", 0, source.slot, Number(source.owner));
    if (source.quick) source.act = "quick";
    if (source.act === "take") action("store", +source.i);
    else action("drag", source, { drop: "loot" });
  };
}
