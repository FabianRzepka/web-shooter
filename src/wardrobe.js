// The Weapons and Operator tabs: a list on the left, the 3D view behind and a
// tray of skins, attachments or clothes. A click tries a look on, also a locked
// one. Only an unlocked look can be equipped, and leaving the tab takes a look
// off that was only tried on.
import { arms, gunIds } from "./rules.js";
import { icon } from "./hud.js";
import {
  patterns,
  pistolZones,
  rifleZones,
  skinChoice,
  skinTile,
} from "./skins.js";
import {
  itemLevel,
  lockedLooks,
  lookState,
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
const headParts = ["Balaclava", "Balaclava print", "Helmet patch"];
const lock = (text) => icon("lock") + text;
// What is still missing for a locked skin.
function missing({ level, need, kills }, reached) {
  const count = need && kills + " / " + need + " kills";
  return [level > reached && "Level " + level, kills < need && count]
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
    title = $("lookTitle"),
    tabs = $("lookTabs");
  let look = readLook(account.uniform),
    skins = arms.map((_, i) => skinChoice(account.skins?.[i]));
  // The look or skin that is tried on now.
  let tried = null,
    view = null,
    gun = 0,
    fitting = false,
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
              ? "None"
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
    if (choice !== "Default") lookSwatch(holder, kind ?? "dye", choice);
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
            : " at level " + next[1].level)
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
    for (const skin of ["Default", ...Object.keys(patterns)]) {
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
              : state.kills + " / " + state.need,
        {
          chosen: skin === current.name,
          worn: skin === worn.name,
          locked: !state.open,
        },
      );
      holder.style.backgroundImage = skinSwatch(skin);
    }
    const state = skinState(account, current.name, gun);
    const same = current.name === worn.name && current.mask === worn.mask;
    footer(
      current.name,
      state.open
        ? state.need
          ? "Unlocked with " + state.need + " kills"
          : state.level > 1
            ? "Unlocked at level " + state.level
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
  function partTray() {
    const { p, stash } = kit();
    const held = findGun(p, stash, gun);
    for (const item of parts(p, stash, gun)) {
      const closed =
        itemLevel(item.id) > level() && !account.unlocked.includes(item.id);
      tile(
        item.id,
        item.name,
        item.fitted
          ? "Fitted"
          : item.stored
            ? "In stash ×" + item.stored
            : closed
              ? "Level " + itemLevel(item.id)
              : "In the shop",
        {
          chosen: item.fitted,
          worn: item.fitted,
          locked: !item.fitted && !item.stored && closed,
        },
      ).parentElement.dataset.product = item.id;
    }
    paint(tiles);
    name.textContent = "Attachments";
    condition.classList.remove("locked");
    condition.textContent = held
      ? "Click a part from your stash to fit it, click a fitted one to take it off."
      : "You do not own this weapon yet.";
    equip.hidden = true;
  }
  // Footer of the Operator tab. Everything that is tried on has to be open.
  function lookFooter(label, current, opened) {
    const closed = lockedLooks(account, current);
    const need = Math.max(...closed.map((state) => state.level));
    const names = [...new Set(closed.map((state) => state.name))];
    footer(
      label,
      closed.length
        ? lock(
            (names.includes(label) || part === "Outfit"
              ? "Unlocks"
              : names.join(", ") + (names.length > 1 ? " unlock" : " unlocks")) +
              " at level " +
              need,
          )
        : opened > 1
          ? "Unlocked at level " + opened
          : "",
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
      picture(holder, label, slot);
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
    const current = tried ?? look;
    for (const choice of Object.keys(options)) {
      const state = lookState(account, part, choice);
      const holder = tile(
        choice,
        choice === "Default" && kind ? "None" : choice,
        choice === look[part]
          ? "Equipped"
          : state.open
            ? "Unlocked"
            : "Level " + state.level,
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
    if (garments.includes(part)) slotRow(current);
    lookFooter(
      choice === "Default" && kind ? "None" : choice,
      current,
      lookState(account, part, choice).level,
    );
  }
  function row(text) {
    extras.classList.add("inks");
    const label = document.createElement("span");
    label.innerHTML = text;
    extras.append(label);
  }
  function camoRow(key, current) {
    row("Camo · " + (current[key] === "Default" ? "Off" : current[key]));
    for (const tone of ["Default", ...Object.keys(tones)]) {
      const state = lookState(account, key, tone);
      const button = action("tone", tone, "");
      button.title =
        (tone === "Default" ? "Off" : tone) +
        (state.open ? "" : " • Level " + state.level);
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", tone === current[key]);
      if (tone === "Default") continue;
      button.style.setProperty("--ink", hex(tones[tone]));
      if (!state.open) button.innerHTML = icon("lock");
    }
  }
  function slotRow(current) {
    row("Save as my outfit");
    account.outfits.forEach((slot, i) => {
      const button = action("slot", i, i + 1);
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
    row(
      "Color · " +
        current[inkKey] +
        (hardToSee(current[inkKey], current.Balaclava)
          ? "<em>" + faint + "</em>"
          : ""),
    );
    for (const choice of Object.keys(printColors)) {
      const button = document.createElement("button");
      const dim = hardToSee(choice, current.Balaclava);
      button.dataset.ink = choice;
      button.title = choice + (dim ? " • " + faint : "");
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", choice === current[inkKey]);
      button.classList.toggle("faint", dim);
      if (choice === "Auto") button.textContent = "A";
      const color = printColor(choice, current.Balaclava);
      button.style.setProperty("--ink", hex(color));
      extras.append(button);
    }
  }
  function render(lists = true) {
    const focus = document.activeElement?.value,
      inside = tiles.contains(document.activeElement);
    tiles.replaceChildren();
    extras.replaceChildren();
    extras.className = "";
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
  const model = () => {
    const { p, stash } = kit();
    inspectGun(gun, findGun(p, stash, gun)?.mods);
  };
  function tryOn(next) {
    tried = next;
    if (view === "weapons") showSkin(next);
    else wear(next);
    render(view === "operator");
  }
  function accept() {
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
      closeUp(headParts.includes(part), part === "Helmet patch");
    } else {
      takeOff();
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
    const { p, stash } = kit();
    if (!togglePart(p, stash, gun, value)) return deny();
    refit();
    model();
    render();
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
  extras.onclick = ({ target }) => {
    const button = target.closest("button");
    if (!button) return;
    const { zone, tone, ink, slot, edit } = button.dataset;
    if (edit !== undefined) return openView("custom");
    if (slot !== undefined) {
      account.outfits[slot] = pickOutfit(tried ?? look);
      changed();
      return render();
    }
    if (ink) {
      tryOn({ ...(tried ?? look), [inkKey]: ink });
      return extras.querySelector('[aria-pressed="true"]').focus();
    }
    if (tone) {
      tryOn({ ...(tried ?? look), [camoOf[part]]: tone });
      return extras.querySelector("[data-tone][aria-pressed=true]").focus();
    }
    const { name: skin, mask } = tried ?? skins[gun];
    const next = mask ^ (1 << zone);
    tryOn(next ? { name: skin, mask: next } : skinChoice("Default"));
  };
  function openView(value) {
    if (view === "weapons") {
      takeOff();
      fitting = value === "parts";
      return render(false);
    }
    custom = value === "custom";
    if (custom && part === "Outfit") part = "Shirt";
    else if (!custom && garments.includes(part)) part = "Outfit";
    closeUp(headParts.includes(part), part === "Helmet patch");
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
    const { p } = kit();
    if (next === "weapons") {
      gun = arms[p.index] ? p.index : 0;
      fitting = false;
      model();
    } else if (view === "weapons") inspectGun(null);
    closeUp(
      next === "operator" && headParts.includes(part),
      part === "Helmet patch",
    );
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
      part = { print: "Balaclava print", patch: "Patch" }[kind] ?? "Outfit";
      custom = false;
      closeUp(headParts.includes(part));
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
