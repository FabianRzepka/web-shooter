import {
  arms,
  compatible,
  durability,
  items,
  slotNames,
  clothing,
  mounts,
  capacity,
  protection,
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
function item(id, i, source) {
  if (!id) return '<div class="pocket empty"></div>';
  const data = items[id];
  return (
    '<button class="pocket ' +
    data.grade +
    '" data-act="' +
    source +
    '" data-i="' +
    i +
    '" data-item="' +
    id +
    '" draggable="true"><i>' +
    icon(data.icon) +
    "</i><span>" +
    data.name +
    "</span><small>" +
    (data.effect || (data.value ? data.value + " cr" : "Take")) +
    "</small></button>"
  );
}
function stats(p, candidate) {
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
      const a = convert(base[k]),
        b = convert(preview[k]);
      return (
        '<div class="measure ' +
        (a !== b ? "delta" : "") +
        '">' +
        title +
        '<em><u style="width:' +
        Math.min(100, (preview[k] / max) * 100) +
        '%"></u></em><b>' +
        (a === b ? "" : format(k, a) + " › ") +
        format(k, b) +
        "</b></div>"
      );
    })
    .join("");
}
export function inventory(p, loot) {
  const container = loot
    ? '<div class="lootList" data-drop="loot">' +
      (loot.loot.map((id, i) => item(id, i, "take")).join("") ||
        "<p>Empty container.</p>") +
      "</div>" +
      (loot.loot.length
        ? '<button class="collect" data-act="all">Take all</button>'
        : "")
    : '<p class="emptyText">Approach a chest or locker and press <kbd>E</kbd> to search.</p>';
  return `<header><h2>INVENTORY</h2><strong>${value(p)} cr</strong><button data-act="play">Resume <kbd>Tab</kbd></button></header>
 <div class="workshop">
 <section class="soldier"><h3>Operator <small>Body armor ${protection(p)}%</small></h3>
 <div class="display"><canvas id="operator" width="520" height="540" title="Drag to rotate"></canvas></div>
 <div class="sockets">${clothing.map((k) => slot(p, k)).join("")}</div>
 <div class="quick">${["med", "armor"].map((id) => '<button data-act="' + id + '"><i>' + icon(items[id].icon) + "</i> × " + p[id] + " <kbd>" + (id === "med" ? 3 : 4) + "</kbd></button>").join("")}</div></section>
 <section class="bench"><div class="tabs">${arms.map((a, i) => '<button data-act="gun" data-i="' + i + '" class="' + (p.index === i ? "selected" : "") + '">' + (i === 1 ? "2" : i === p.primary ? "1" : "X") + " · " + ["Rifle", "Pistol", "Sniper"][i] + "</button>").join("")}<small>${p.ammo[p.index]} / ${p.reserve[p.index]}</small></div>
 <div class="display"><canvas id="profile" width="840" height="300" title="Drag to rotate"></canvas></div>
 <div class="sockets">${mounts.map((k) => slot(p, k)).join("")}</div>
 <div id="metrics">${stats(p)}</div></section>
 <section class="cargo"><h3>${loot ? (loot.locker ? "Locker" : "Chest") : "Nearby"} <small>${loot?.loot.length ?? 0}</small></h3>${container}</section>
 <section class="pockets"><h3>${p.worn.pack ? "Field pack" : "Pockets"} <small>${p.bag.length} / ${capacity(p)}</small></h3>
 <div class="bagGrid" data-drop="bag">${Array.from({ length: 12 }, (_, i) => (i < capacity(p) ? item(p.bag[i], i, "bagItem") : '<div class="pocket locked" title="Equip a backpack to unlock"><i>' + icon("lock") + "</i></div>")).join("")}</div>
 </section></div>
 <div class="advice" id="advice">Click or drag to equip. Click equipped gear to remove. Drag models to rotate.</div>`;
}
export function bindInventory(root, getState, action, notify) {
  let drag = null;
  function hint(id) {
    const { p } = getState();
    const data = items[id],
      target = data?.slot;
    root
      .querySelectorAll(".socket")
      .forEach((el) =>
        el.classList.toggle(
          "match",
          el.dataset.slot === target && compatible(p.index, id),
        ),
      );
    $("metrics").innerHTML = stats(p, id);
    $("advice").textContent = data
      ? data.name +
        "  •  " +
        (data.effect || (data.value ? data.value + " cr" : "Supplies")) +
        (!compatible(p.index, id)
          ? " • Incompatible with " + arms[p.index].name
          : target
            ? "  •  " +
              (loadout(p, target)[target] ? "Click to swap" : "Click to equip")
            : "")
      : "Click or drag to equip. Click equipped gear to remove. Drag models to rotate.";
  }
  root.onmouseover = (e) => {
    if (drag || !$("metrics")) return;
    const b = e.target.closest("[data-item]");
    if (b && !b.contains(e.relatedTarget)) hint(b.dataset.item);
  };
  root.onmouseout = (e) => {
    const b = e.target.closest("[data-item]");
    if (!drag && b && !b.contains(e.relatedTarget) && $("metrics")) hint(null);
  };
  root.ondragstart = (e) => {
    const b = e.target.closest("[data-item]");
    if (!b) return;
    drag = b.dataset;
    e.dataTransfer.setData("text/plain", drag.item);
    e.dataTransfer.effectAllowed = "move";
    hint(drag.item);
  };
  root.ondragend = () => {
    drag = null;
    if ($("metrics")) hint(null);
  };
  root.ondragover = (e) => {
    if (drag && e.target.closest("[data-slot],[data-drop]")) e.preventDefault();
  };
  root.ondrop = (e) => {
    e.preventDefault();
    if (!drag) return;
    const { act, i, item } = drag;
    drag = null;
    const target = e.target.closest("[data-slot],[data-drop]")?.dataset;
    if (!target) return;
    if (target.slot && target.slot === items[item].slot) action(act, Number(i));
    else if (target.drop === "bag" && act === "take")
      action("store", Number(i));
    else if (target.drop === "loot" && act === "bagItem")
      action("deposit", Number(i));
    else {
      hint(null);
      notify("Choose a matching slot");
    }
  };
  root.oncontextmenu = (e) => {
    e.preventDefault();
    const b = e.target.closest("[data-item]");
    if (!b) return;
    action(b.dataset.act === "take" ? "store" : "deposit", +b.dataset.i);
  };
}
