// The Weapons and Operator tabs: a list on the left, the 3D view behind and a
// tray of skins, attachments or clothes. A click tries a look on, also a locked
// one. Only an unlocked look can be equipped, and leaving the tab takes a look
// off that was only tried on.
import {
  arms,
  gunIds,
  itemInfo,
  gunSlot,
  items,
  mounts,
  mountsFor,
  builtIn,
  slotNames,
  weapon,
} from "./rules.js";
import { icon } from "./hud.js";
import {
  pistolZones,
  rifleZones,
  skinChoice,
  skinTile,
} from "./skins.js";
import {
  itemLevel,
  lockedLooks,
  lookState,
  featNames,
  skinKills,
  skinState,
} from "./unlocks.js";
import {
  inkKey,
  lookSwatch,
  readLook,
  wardrobe as looks,
  wearBadges,
} from "./uniform.js";
import {
  camoOf,
  garments,
  hardToSee,
  outfits,
  pickOutfit,
  printColor,
  printColors,
  sameOutfit,
  tones,
} from "./dyes.js";
import { progress } from "./ranks.js";
import { findGun, parts, togglePart } from "./fitting.js";
import { credits } from "./money.js";
import { trade } from "./shop.js";
import { bring, fillCases } from "./cases.js";
import { contacts, storyById } from "./missions.js";
import { freePoints } from "./skills.js";
import { recipeMission } from "./production.js";
import { stats } from "./inventory.js";
import { camoPicture } from "./camo.js";

const $ = (id) => document.getElementById(id);
const gunOrder = [1, 4, 0, 3, 2];
const partNames = { Pants: "Trousers" };
const hex = (color) => "#" + color.toString(16).padStart(6, "0");
// The two views of each tab.
const views = {
  weapons: { parts: "Attachments", skins: "Skins" },
  operator: { outfits: "Outfits", custom: "Custom", skills: "Skills" },
};
export const operatorViews = Object.entries(views.operator);
// Where the camera goes for a part. All others show the whole operator.
const places = {
  Balaclava: "head",
  "Balaclava print": "head",
  "Helmet patch": "helmet",
  "Backpack patch": "pack",
  Goggles: "goggles",
};
// Gear that carries a look.
const carriers = {
  "Backpack patch": "Shows on the Field pack and the Military pack",
  Goggles: "Shows on the K-2 and K-3 helmet",
};
// What a part without a choice is called.
const bareName = (part) => (part === "Goggles" ? "Standard" : "None");
const lock = (text) => icon("lock") + text;
// What is still missing for a locked skin.
function missing({ level, need, kills, feat }, reached) {
  const count = need && kills + " / " + need + " kills";
  return [
    level > reached && "Level " + level,
    kills < need && count,
    feat && feat.have < feat.need && feat.have + " / " + feat.need + " " + featNames[feat.on],
  ]
    .filter(Boolean)
    .join(" · ");
}
const swatches = new Map();
function skinSwatch(name) {
  if (!swatches.has(name)) {
    const tile = skinTile(name);
    swatches.set(
      name,
      tile
        ? "url(" + (tile.userData.swatch ?? tile.image).toDataURL() + ")"
        : "",
    );
  }
  return swatches.get(name);
}

// `kit` returns the operator in the menu and the stash. `changed` saves the
// profile, `refit` also saves the kit after an attachment moved.
export function wardrobePanel({
  account,
  dress,
  setSkins,
  inspectGun,
  closeUp,
  kit,
  changed,
  refit,
  paint,
  picture,
  deny,
  skills,
}) {
  const panel = $("uniform"),
    list = $("lookList"),
    tray = $("lookTray"),
    tiles = $("lookTiles"),
    name = $("lookName"),
    condition = $("lookState"),
    extras = $("lookExtras"),
    equip = $("lookEquip"),
    more = $("lookMore"),
    figures = $("lookStats"),
    slots = $("lookSlots"),
    lines = $("lookLines"),
    title = $("lookTitle"),
    tabs = $("lookTabs");
  let look = readLook(account.uniform),
    skins = arms.map((_, i) => skinChoice(account.skins?.[i]));
  // The look or skin that is tried on now.
  let tried = null,
    view = null,
    gun = 0,
    fitting = false,
    mount = "optic",
    trial = null,
    custom = false,
    part = "Outfit";
  const level = () => progress(account.xp).level;

  function wear(next) {
    dress({ ...next });
    wearBadges(next, () => dress({ ...next }));
  }
  const showSkin = (choice) =>
    setSkins(skins.map((skin, i) => (i === gun ? choice : skin)));
  function takeOff() {
    if (tried === null) return;
    tried = null;
    if (view === "weapons") setSkins(skins);
    else wear(look);
  }

  function weaponList() {
    list.innerHTML = gunOrder
      .map((i) => {
        const id = gunIds[i],
          kills = account.kills[id] ?? 0;
        const { p, stash } = kit();
        const closed =
          itemLevel(id) > level() &&
          !account.unlocked.includes(id) &&
          !findGun(p, stash, i);
        return (
          '<button data-gun="' +
          i +
          '" data-product="' +
          id +
          '" aria-pressed="' +
          (i === gun) +
          '"><i></i><b>' +
          arms[i].name +
          "</b><small>" +
          (closed
            ? lock("Level " + itemLevel(id))
            : kills + (kills === 1 ? " kill" : " kills")) +
          "</small></button>"
        );
      })
      .join("");
    paint(list);
  }
  function operatorList() {
    const current = tried ?? look;
    const kept = Object.keys(looks).filter((key) => !garments.includes(key));
    list.innerHTML = (custom ? Object.keys(looks) : ["Outfit", ...kept])
      .map((key) => {
        const camo = current[camoOf[key]] ?? "Default";
        return (
          '<button data-part="' +
          key +
          '" aria-pressed="' +
          (key === part) +
          '"><i></i><b>' +
          (partNames[key] ?? key) +
          "</b><small>" +
          (key === "Outfit"
            ? outfitName(current)
            : current[key] === "Default" && looks[key].kind
              ? bareName(key)
              : current[key]) +
          (camo === "Default" ? "" : " · " + camo) +
          "</small></button>"
        );
      })
      .join("");
    for (const button of list.children) {
      const { part: key } = button.dataset;
      if (key === "Outfit") outfitStrip(button.firstChild, current);
      else swatch(button.firstChild, key, current[key]);
    }
  }
  const outfitName = (current) =>
    Object.keys(outfits).find((id) => sameOutfit(outfits[id], current)) ??
    "Custom";
  // The three colors of an outfit in one swatch.
  function outfitStrip(holder, current) {
    const [a, b, c] = garments.map((key) => {
      const { Default } = looks[key].options;
      return looks[key].options[current[key]] ?? Default;
    });
    holder.className = "look";
    holder.style.background = `linear-gradient(${a} 28%, ${b} 28% 62%, ${c} 62%)`;
  }
  function swatch(holder, key, choice) {
    const { options, kind } = looks[key];
    if (choice !== "Default" || kind === "goggles") lookSwatch(holder, kind ?? "dye", choice);
    else if (kind) holder.className = "look none";
    else {
      holder.className = "look dye";
      holder.style.backgroundColor = options.Default;
    }
  }
  function heading() {
    title.hidden = view !== "weapons";
    const chosen =
      view === "weapons"
        ? fitting
          ? "parts"
          : "skins"
        : custom
          ? "custom"
          : "outfits";
    tabs.innerHTML = Object.entries(views[view])
      .map(
        ([value, label]) =>
          '<button value="' +
          value +
          '" aria-pressed="' +
          (value === chosen) +
          '">' +
          label +
          (value === "skills" && freePoints(account) ? "<b>" + freePoints(account) + "</b>" : "") +
          "</button>",
      )
      .join("");
    if (view !== "weapons") return;
    const kills = account.kills[gunIds[gun]] ?? 0;
    const next = Object.keys(skinKills)
      .map((skin) => [skin, skinState(account, skin, gun)])
      .filter(([, state]) => !state.open)
      .sort(([, a], [, b]) => a.need - b.need)[0];
    title.innerHTML =
      "<h2>" +
      arms[gun].name +
      "</h2><p>Mastery · " +
      kills +
      (kills === 1 ? " kill" : " kills") +
      '<span class="xpBar"><i style="transform:scaleX(' +
      (next ? Math.min(1, kills / next[1].need) : 1) +
      ')"></i></span>' +
      (next
        ? "Next: " +
          next[0] +
          (kills < next[1].need
            ? " at " + next[1].need
            : " • " + missing(next[1], level()))
        : "All skins earned") +
      "</p>";
  }
  function tile(value, label, note, { chosen, worn, locked }) {
    const button = document.createElement("button");
    button.value = value;
    button.setAttribute("aria-pressed", chosen);
    button.classList.toggle("locked", !!locked);
    button.classList.toggle("worn", !!worn);
    button.innerHTML =
      "<i></i><b>" + label + "</b><small>" + (locked ? lock(note) : note) + "</small>";
    tiles.append(button);
    return button.firstChild;
  }
  function footer(label, state, open, worn) {
    name.textContent = label;
    condition.innerHTML = state;
    condition.classList.toggle("locked", !open);
    equip.hidden = false;
    equip.disabled = !open || worn;
    equip.textContent = worn ? "Equipped" : open ? "Equip" : "Locked";
  }
  function skinTray() {
    const current = tried ?? skins[gun],
      worn = skins[gun];
    // In the order in which they open.
    for (const skin of ["Default", ...Object.keys(skinKills)]) {
      const state = skinState(account, skin, gun);
      const holder = tile(
        skin,
        skin,
        skin === worn.name
          ? "Equipped"
          : state.open
            ? "Unlocked"
            : state.level > level()
              ? "Level " + state.level
              : state.kills < state.need
                ? state.kills + " / " + state.need
                : state.feat.have + " / " + state.feat.need + "<em>" + (state.feat.on === "heads" ? " heads" : " raiders") + "</em>",
        {
          chosen: skin === current.name,
          worn: skin === worn.name,
          locked: !state.open,
        },
      );
      holder.style.backgroundImage = skinSwatch(skin);
      if (state.level > 1) holder.parentElement.classList.add("rare");
      if (!state.open)
        holder.style.setProperty(
          "--done",
          Math.min(1, state.kills / state.need, state.feat ? state.feat.have / state.feat.need : 1),
        );
    }
    const state = skinState(account, current.name, gun);
    const same = current.name === worn.name && current.mask === worn.mask;
    footer(
      current.name,
      state.open
        ? state.need
          ? "Unlocked with " +
            state.need +
            " kills" +
            (state.feat ? " and " + state.feat.need + " " + featNames[state.feat.on] : "") +
            (state.level > 1 ? " and level " + state.level : "")
          : ""
        : lock("Unlocks with: " + missing(state, level())),
      state.open,
      same,
    );
    if (!current.mask) return;
    (gun === 1 ? pistolZones : rifleZones).forEach((label, i) => {
      const button = document.createElement("button");
      button.dataset.zone = i;
      button.textContent = label;
      button.setAttribute("aria-pressed", !!(current.mask & (1 << i)));
      extras.append(button);
    });
  }
  // Attachments that are tried on now, null while the gun is as fitted.
  const fittedMods = () => {
    const { p, stash } = kit();
    return findGun(p, stash, gun)?.mods ?? {};
  };
  const changedSlots = () =>
    trial
      ? mounts.filter((slot) => trial[slot] !== fittedMods()[slot])
      : [];
  // One box for every mount of the gun, joined with its place on the model.
  function slotBoxes(worn, list) {
    slots.replaceChildren(
      ...mountsFor(gun).map((slot) => {
        const box = document.createElement("button"),
          id = worn[slot],
          fits = list.filter((item) => items[item.id].slot === slot).length;
        box.value = slot;
        box.setAttribute("aria-pressed", slot === mount);
        box.classList.toggle("vacant", !id);
        box.classList.toggle("changed", id !== fittedMods()[slot]);
        if (id) box.dataset.product = id;
        box.innerHTML =
          "<i>" +
          (id ? "" : icon(builtIn(gun, slot) ? "scope" : "plus")) +
          "</i><small>" +
          slotNames[slot] +
          "</small><b>" +
          (id ? items[id].name : (builtIn(gun, slot) ?? "Empty")) +
          "</b><em>" +
          fits +
          (fits === 1 ? " part" : " parts") +
          "</em>";
        return box;
      }),
    );
    paint(slots);
  }
  // Lines from the boxes to the mounts. `places` are in window pixels.
  function join(places) {
    if (slots.hidden) return;
    const from = lines.getBoundingClientRect();
    lines.innerHTML = [...slots.children]
      .map((box) => {
        const rect = box.getBoundingClientRect(),
          [x, y] = places[box.value] ?? [];
        if (x === undefined) return "";
        const above = rect.bottom < y,
          startX = Math.min(rect.right - 14, Math.max(rect.left + 14, x)),
          startY = above ? rect.bottom : rect.top;
        const at = [startX, startY, x, y].map((n, i) =>
          (n - (i % 2 ? from.top : from.left)).toFixed(1),
        );
        return (
          '<g class="' +
          (box.value === mount ? "on" : "") +
          '"><path d="M' +
          at.slice(0, 2) +
          "L" +
          at.slice(2) +
          '"/><circle cx="' +
          at[2] +
          '" cy="' +
          at[3] +
          '" r="4"/></g>'
        );
      })
      .join("");
  }
  function partTray() {
    const { p, stash } = kit();
    const held = findGun(p, stash, gun),
      list = parts(p, stash, gun),
      fitted = fittedMods(),
      worn = trial ?? fitted;
    // Handguard modules are made in the base, no shop sells them.
    const made = (id) => items[id].slot === "module";
    const makeText = (id) => {
      const mission = recipeMission(id);
      return account.missions.done.includes(mission)
        ? "Make it in the Workshop"
        : contacts[storyById.get(mission).contact].name + ": " + storyById.get(mission).title;
    };
    const closed = (id) =>
      made(id) || (itemLevel(id) > level() && !account.unlocked.includes(id));
    if (!mountsFor(gun).includes(mount)) mount = mountsFor(gun)[0];
    slotBoxes(worn, list);
    const bare = tile("", builtIn(gun, mount) ?? "None", fitted[mount] ? "" : "Fitted", {
      chosen: !worn[mount],
      worn: !fitted[mount],
    });
    if (builtIn(gun, mount)) bare.innerHTML = icon("scope");
    else bare.className = "look none";
    for (const item of list) {
      if (items[item.id].slot !== mount) continue;
      const locked = !item.fitted && !item.stored && closed(item.id);
      const button = tile(
        item.id,
        item.name,
        item.fitted
          ? "Fitted"
          : item.stored
            ? "In stash ×" + item.stored
            : locked
              ? made(item.id)
                ? makeText(item.id)
                : "Level " + itemLevel(item.id)
              : credits(itemInfo(item.id).price),
        { chosen: worn[mount] === item.id, worn: item.fitted, locked },
      ).parentElement;
      button.dataset.product = item.id;
      const effect = document.createElement("em");
      effect.textContent = items[item.id].effect;
      button.append(effect);
    }
    paint(tiles);
    const changes = changedSlots(),
      added = changes.map((slot) => worn[slot]).filter(Boolean),
      // Parts that are neither fitted nor in the stash have to be bought.
      buy = added.filter((id) => !stash.includes(id)),
      locked = buy.filter(closed),
      price = buy.reduce((sum, id) => sum + itemInfo(id).price, 0);
    name.textContent = added.length
      ? added.map((id) => items[id].name).join(" + ")
      : changes.length
        ? "Taken off"
        : slotNames[mount];
    const needs = locked.length
      ? locked
          .map((id) => items[id].name + (made(id) ? " • " + makeText(id) : " at level " + itemLevel(id)))
          .join(", ")
      : "";
    condition.classList.toggle("locked", !!needs || !held);
    condition.innerHTML = !changes.length
      ? "Click a part to try it on"
      : needs
        ? lock((locked.every(made) ? "" : "Unlocks: ") + needs)
        : held
          ? ""
          : "You do not own this weapon yet";
    equip.hidden = !changes.length;
    equip.disabled = !held || !!needs || price > account.credits;
    equip.textContent = needs
      ? "Locked"
      : price
        ? "Buy and fit · " + credits(price)
        : added.length
          ? "Fit"
          : "Take off";
    if (changes.length) action("undo", "", "Reset");
    const now = weapon(gun, { [gun]: fitted });
    figures.innerHTML =
      "<h3>" +
      arms[gun].name +
      "<small>" +
      (changes.length ? "Compared with the parts fitted now" : "Compared with no attachments") +
      "</small></h3>" +
      (changes.length ? stats(gun, weapon(gun, { [gun]: worn }), now) : stats(gun, now));
    // The boxes keep clear of the tray below them.
    slots.style.bottom = lines.style.bottom = tray.offsetHeight + "px";
  }
  function acceptParts() {
    const { p } = kit(),
      next = trial,
      { stash } = account;
    for (const slot of changedSlots()) {
      const id = next[slot];
      if (id && !kit().stash.includes(id) && !trade(account, id)) return deny();
      // Guns and parts may lie in a case. They go back there afterwards.
      bring(account, (x) => x === id || (p[gunSlot(gun)] !== gun && items[x].gun === gun));
      const done = togglePart(p, stash, gun, id ?? fittedMods()[slot]);
      fillCases(account);
      if (!done) return deny();
    }
    trial = null;
    refit();
    model();
    render();
  }
  // Footer of the Operator tab. Everything that is tried on has to be open.
  function lookFooter(label, current, opened) {
    const closed = lockedLooks(account, current);
    // Looks that a level opens, then those with a task of their own.
    const waiting = closed.filter((state) => !state.hint),
      need = Math.max(...waiting.map((state) => state.level)),
      names = [...new Set(waiting.map((state) => state.name))],
      tasks = closed.filter((state) => state.hint).map((state) => state.hint);
    const byLevel =
      names.length > 0 &&
      (names.includes(label) || part === "Outfit"
        ? "Unlocks"
        : names.join(", ") + (names.length > 1 ? " unlock" : " unlocks")) +
        " at level " +
        need;
    footer(
      label,
      closed.length
        ? lock([byLevel, ...tasks].filter(Boolean).join(" · "))
        : [opened > 1 && "Unlocked at level " + opened, carriers[part]]
            .filter(Boolean)
            .join(" · "),
      !closed.length,
      Object.keys(look).every((key) => current[key] === look[key]),
    );
  }
  const action = (data, value, label) => {
    const button = document.createElement("button");
    button.dataset[data] = value;
    button.textContent = label;
    extras.append(button);
    return button;
  };
  function outfitTray() {
    const current = tried ?? look;
    const own = account.outfits
      .map((slot, i) => [slot, "My outfit " + (i + 1), i])
      .filter(([slot]) => slot);
    for (const [slot, label, i] of [
      ...own,
      ...Object.keys(outfits).map((id) => [outfits[id], id]),
    ]) {
      const state =
        i === undefined
          ? lookState(account, "Outfit", label)
          : { open: !lockedLooks(account, slot).length };
      const worn = sameOutfit(slot, look);
      const holder = tile(
        i === undefined ? label : "own" + i,
        label,
        worn ? "Equipped" : state.open ? "Unlocked" : "Level " + state.level,
        { chosen: sameOutfit(slot, current), worn, locked: !state.open },
      );
      picture(holder, label, i === undefined ? null : slot);
    }
    const label = outfitName(current);
    action("edit", "", "Edit");
    lookFooter(
      label === "Custom"
        ? (own.find(([slot]) => sameOutfit(slot, current))?.[1] ?? label)
        : label,
      current,
      lookState(account, "Outfit", label).level,
    );
  }
  function lookTray() {
    if (part === "Outfit") return outfitTray();
    const { options, kind } = looks[part];
    const current = tried ?? look,
      cloth = garments.includes(part);
    tiles.classList.toggle("colors", cloth);
    for (const choice of Object.keys(options)) {
      const state = lookState(account, part, choice);
      const holder = tile(
        choice,
        choice === "Default" && kind ? bareName(part) : choice,
        choice === look[part]
          ? cloth
            ? "Worn"
            : "Equipped"
          : state.open
            ? cloth
              ? ""
              : "Unlocked"
            : (state.note ?? (cloth ? "Lv " : "Level ") + state.level),
        {
          chosen: choice === current[part],
          worn: choice === look[part],
          locked: !state.open,
        },
      );
      swatch(holder, part, choice);
    }
    const choice = current[part],
      camo = camoOf[part];
    if (camo) camoRow(camo, current);
    if (part === "Balaclava print" && choice !== "Default") inkRow(current);
    if (cloth) slotRow(current);
    lookFooter(
      choice === "Default" && kind ? bareName(part) : choice,
      current,
      lookState(account, part, choice).level,
    );
  }
  // A titled group of buttons below the tiles.
  function row(text, look = "") {
    const label = document.createElement("h4"),
      group = document.createElement("div");
    label.innerHTML = text;
    group.className = look;
    more.append(label, group);
    return (data, value, content) => {
      const button = document.createElement("button");
      button.dataset[data] = value;
      button.innerHTML = content;
      group.append(button);
      return button;
    };
  }
  // The camouflage is drawn on the color that is worn now.
  function camoRow(key, current) {
    const add = row("Camo", "camos"),
      { options } = looks[part],
      cloth = options[current[part]] ?? options.Default;
    for (const tone of ["Default", ...Object.keys(tones)]) {
      const state = lookState(account, key, tone),
        title = tone === "Default" ? "Off" : tone;
      const button = add(
        "tone",
        tone,
        "<i></i><b>" +
          title +
          "</b>" +
          (state.open ? "" : "<small>" + "Lv " + state.level + "</small>"),
      );
      button.classList.toggle("locked", !state.open);
      button.setAttribute("aria-pressed", tone === current[key]);
      const { style } = button.firstChild;
      style.backgroundColor = cloth;
      if (tone !== "Default")
        style.backgroundImage = camoPicture(cloth, hex(tones[tone]));
    }
  }
  function slotRow(current) {
    const add = row("Save as my outfit", "slots");
    account.outfits.forEach((slot, i) => {
      const button = add("slot", i, "Slot " + (i + 1));
      button.title = slot ? "Replace my outfit " + (i + 1) : "Empty slot";
      button.classList.toggle("filled", !!slot);
      button.setAttribute(
        "aria-pressed",
        !!slot && sameOutfit(slot, current),
      );
      button.disabled = lockedLooks(account, pickOutfit(current)).length > 0;
    });
  }
  // Colors of the drawing. One that is close to the mask is dimmed.
  function inkRow(current) {
    const faint = "Hard to see on this mask";
    const add = row(
      "Color · " +
        current[inkKey] +
        (hardToSee(current[inkKey], current.Balaclava)
          ? "<em>" + faint + "</em>"
          : ""),
      "inks",
    );
    for (const choice of Object.keys(printColors)) {
      const dim = hardToSee(choice, current.Balaclava);
      const button = add("ink", choice, choice === "Auto" ? "A" : "");
      button.title = choice + (dim ? " • " + faint : "");
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", choice === current[inkKey]);
      button.classList.toggle("faint", dim);
      const color = printColor(choice, current.Balaclava);
      button.style.setProperty("--ink", hex(color));
    }
  }
  function render(lists = true) {
    const focus = document.activeElement?.value,
      inside = tiles.contains(document.activeElement);
    tiles.replaceChildren();
    tiles.className = "";
    extras.replaceChildren();
    more.replaceChildren();
    const trying = view === "weapons" && fitting;
    figures.hidden = slots.hidden = !trying;
    lines.toggleAttribute("hidden", !trying);
    tray.classList.toggle("parts", trying);
    heading();
    if (view === "weapons") {
      if (lists) weaponList();
      if (fitting) partTray();
      else skinTray();
    } else {
      if (lists) operatorList();
      lookTray();
    }
    if (inside)
      [...tiles.children].find((x) => x.value === focus)?.focus({ preventScroll: true });
  }
  const model = () => inspectGun(gun, trial ?? fittedMods(), join);
  function dropTrial() {
    if (!trial) return;
    trial = null;
    if (view === "weapons") model();
  }
  function tryOn(next) {
    tried = next;
    if (view === "weapons") showSkin(next);
    else wear(next);
    render(view === "operator");
  }
  function accept() {
    if (view === "weapons" && fitting) {
      if (!equip.disabled && !equip.hidden) acceptParts();
      return;
    }
    if (tried === null || equip.disabled || equip.hidden) return;
    if (view === "weapons") {
      skins = skins.map((skin, i) => (i === gun ? tried : skin));
      account.skins = skins;
    } else account.uniform = look = tried;
    tried = null;
    changed();
    render();
  }
  list.onclick = ({ target }) => {
    const { gun: nextGun, part: nextPart } =
      target.closest("button")?.dataset ?? {};
    if (nextGun === undefined && !nextPart) return;
    if (nextPart) {
      dropLocked();
      part = nextPart;
      closeUp(places[part]);
    } else {
      takeOff();
      trial = null;
      gun = Number(nextGun);
      model();
    }
    render(!!nextPart);
    for (const button of list.children)
      button.setAttribute(
        "aria-pressed",
        nextPart ? button.dataset.part === part : +button.dataset.gun === gun,
      );
    tray.scrollTop = 0;
  };
  tiles.onclick = ({ target }) => {
    const value = target.closest("button")?.value;
    if (value === undefined) return;
    if (view === "operator") {
      const current = tried ?? look;
      return tryOn({
        ...current,
        ...(part === "Outfit"
          ? value.startsWith("own")
            ? account.outfits[value.slice(3)]
            : outfits[value]
          : { [part]: value }),
      });
    }
    if (!fitting)
      return tryOn(
        value === skins[gun].name ? skins[gun] : skinChoice(value),
      );
    const next = { ...(trial ?? fittedMods()) };
    if (!value || next[mount] === value) delete next[mount];
    else next[mount] = value;
    trial = next;
    if (!changedSlots().length) trial = null;
    model();
    render(false);
  };
  slots.onclick = ({ target }) => {
    const box = target.closest("button");
    if (!box) return;
    mount = box.value;
    model();
    render(false);
    slots.querySelector("[aria-pressed=true]").focus({ preventScroll: true });
  };
  // A locked print or patch is only tried on while its own list is open.
  // Clothes stay, so a copied outfit can be changed part by part.
  function dropLocked() {
    if (!tried) return;
    const next = { ...tried };
    for (const { part: key } of lockedLooks(account, tried))
      if (looks[key]?.kind) next[key] = look[key];
    tried = next;
    wear(next);
  }
  tiles.ondblclick = accept;
  equip.onclick = accept;
  more.onclick = extras.onclick = ({ target }) => {
    const button = target.closest("button");
    if (!button) return;
    const { zone, tone, ink, slot, edit, undo } = button.dataset;
    if (undo !== undefined) {
      dropTrial();
      return render(false);
    }
    if (edit !== undefined) return openView("custom");
    if (slot !== undefined) {
      account.outfits[slot] = pickOutfit(tried ?? look);
      changed();
      return render();
    }
    if (ink) {
      tryOn({ ...(tried ?? look), [inkKey]: ink });
      return more.querySelector('[data-ink][aria-pressed="true"]').focus();
    }
    if (tone) {
      tryOn({ ...(tried ?? look), [camoOf[part]]: tone });
      return more.querySelector("[data-tone][aria-pressed=true]").focus();
    }
    const { name: skin, mask } = tried ?? skins[gun];
    const next = mask ^ (1 << zone);
    tryOn(next ? { name: skin, mask: next } : skinChoice("Default"));
  };
  function openView(value) {
    if (view === "weapons") {
      takeOff();
      dropTrial();
      fitting = value === "parts";
      model();
      return render(false);
    }
    custom = value === "custom";
    if (custom && part === "Outfit") part = "Shirt";
    else if (!custom && garments.includes(part)) part = "Outfit";
    closeUp(places[part]);
    render();
    tray.scrollTop = 0;
  }
  tabs.onclick = ({ target }) =>
    target.value === "skills"
      ? skills()
      : target.value && openView(target.value);
  // `next` is "weapons", "operator" or null to put the panel away.
  function show(next) {
    if (next === view) return;
    takeOff();
    trial = null;
    const { p } = kit();
    if (next === "weapons") {
      gun = arms[p.index] ? p.index : 0;
      fitting = false;
      model();
    } else if (view === "weapons") inspectGun(null);
    closeUp(next === "operator" && places[part]);
    view = next;
    panel.hidden = !next;
    panel.className = next ?? "";
    if (next) render();
    tray.scrollTop = 0;
  }
  // Open the place of an unlock and try it on.
  function point({ kind, id }) {
    if (kind === "skin") tryOn(skinChoice(id));
    else {
      part = { print: "Balaclava print", patch: "Patch", goggles: "Goggles" }[kind] ?? "Outfit";
      custom = false;
      closeUp(places[part]);
      tryOn({ ...look, ...(kind === "outfit" ? outfits[id] : { [part]: id }) });
    }
  }
  setSkins(skins);
  wear(look);
  return {
    show,
    openView,
    point,
    // Put the current look back after a picture of another one.
    rewear: () => wear(view === "operator" ? (tried ?? look) : look),
    get view() {
      return view;
    },
  };
}
