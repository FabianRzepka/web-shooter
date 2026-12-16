import {
  arms,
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
  return (
    '<button class="socket ' +
    (data ? data.grade : "empty") +
    '" data-slot="' +
    name +
    '" data-act="remove" title="' +
    (data
      ? data.effect + " • Zdejmij"
      : "Przeciągnij tutaj lub kliknij pasujący przedmiot") +
    '"><i>' +
    icon(data?.icon || (name === "muzzle" && "silencer") || name) +
    "</i><span>" +
    slotNames[name] +
    "</span><small>" +
    (data?.name || "Puste") +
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
    (data.effect || (data.value ? data.value + " kr" : "Zabierz")) +
    "</small></button>"
  );
}
function stats(p, candidate) {
  const base = weapon(p.index, p.mods);
  const slot = items[candidate]?.slot;
  const preview = mounts.includes(slot)
    ? weapon(
        p.index,
        p.mods.map((m, i) => (i === p.index ? { ...m, [slot]: candidate } : m)),
      )
    : base;
  const format = (k, v) =>
    k === "zoom"
      ? "×" + v.toFixed(2).replace(".", ",")
      : Math.round(v * 100) + "%";
  return [
    ["zoom", "Zoom", 3],
    ["kick", "Odrzut", arms[p.index].kick],
    ["spread", "Rozrzut", arms[p.index].spread],
    ["noise", "Hałas", 1],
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
        "<p>Pojemnik jest pusty.</p>") +
      "</div>" +
      (loot.loot.length
        ? '<button class="collect" data-act="all">Zabierz wszystko</button>'
        : "")
    : '<p class="emptyText">Podejdź do skrzyni lub szafki i naciśnij <kbd>E</kbd>, aby przeszukać zawartość.</p>';
  return `<header><h2>EKWIPUNEK</h2><strong>${value(p)} kr</strong><button data-act="play">Wróć do gry <kbd>Tab</kbd></button></header>
 <div class="workshop">
 <section class="soldier"><h3>Operator <small>Ochrona ${protection(p)}%</small></h3>
 <div class="display"><canvas id="operator" width="520" height="540" title="Przeciągnij, aby obrócić"></canvas></div>
 <div class="sockets">${clothing.map((k) => slot(p, k)).join("")}</div>
 <div class="quick">${["med", "armor"].map((id) => '<button data-act="' + id + '"><i>' + icon(items[id].icon) + "</i> × " + p[id] + " <kbd>" + (id === "med" ? 3 : 4) + "</kbd></button>").join("")}</div></section>
 <section class="bench"><div class="tabs">${arms.map((a, i) => '<button data-act="gun" data-i="' + i + '" class="' + (p.index === i ? "selected" : "") + '">' + (i + 1) + " · " + a.name + "</button>").join("")}<small>${p.ammo[p.index]} / ${p.reserve[p.index]}</small></div>
 <div class="display"><canvas id="profile" width="840" height="300" title="Przeciągnij, aby obrócić"></canvas></div>
 <div class="sockets">${mounts.map((k) => slot(p, k)).join("")}</div>
 <div id="metrics">${stats(p)}</div></section>
 <section class="cargo"><h3>${loot ? (loot.locker ? "Szafka" : "Skrzynia") : "W pobliżu"} <small>${loot?.loot.length ?? 0}</small></h3>${container}</section>
 <section class="pockets"><h3>${p.worn.pack ? "Plecak polowy" : "Kieszenie"} <small>${p.bag.length} / ${capacity(p)}</small></h3>
 <div class="bagGrid" data-drop="bag">${Array.from({ length: 12 }, (_, i) => (i < capacity(p) ? item(p.bag[i], i, "bagItem") : '<div class="pocket locked" title="Załóż plecak, aby odblokować"><i>' + icon("lock") + "</i></div>")).join("")}</div>
 </section></div>
 <div class="advice" id="advice">Kliknij przedmiot lub przeciągnij go na pole. Kliknij założony sprzęt, aby go zdjąć. Obracaj modele myszą.</div>`;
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
        el.classList.toggle("match", el.dataset.slot === target),
      );
    $("metrics").innerHTML = stats(p, id);
    $("advice").textContent = data
      ? data.name +
        "  •  " +
        (data.effect || (data.value ? data.value + " kr" : "Zapasy")) +
        (target
          ? "  •  " +
            (loadout(p, target)[target]
              ? "Kliknij, aby zamienić"
              : "Kliknij, aby założyć")
          : "")
      : "Kliknij przedmiot lub przeciągnij go na pole. Kliknij założony sprzęt, aby go zdjąć. Obracaj modele myszą.";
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
      notify("Wybierz pasujące pole");
    }
  };
  root.oncontextmenu = (e) => {
    e.preventDefault();
    const b = e.target.closest("[data-item]");
    if (!b) return;
    action(b.dataset.act === "take" ? "store" : "deposit", +b.dataset.i);
  };
}
