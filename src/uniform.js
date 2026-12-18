import { Color } from "three";
import {
  patterns,
  skinTile,
  skinChoice,
  rifleZones,
  pistolZones,
} from "./skins.js";
import { arms } from "./rules.js";

const palette = {
  Black: 0x191c20,
  Slate: 0x444c53,
  Navy: 0x263953,
  Forest: 0x304938,
  Olive: 0x575b36,
  Earth: 0x594334,
};
const parts = {
  Balaclava: [0x1b2634, 0x31445b],
  Shirt: [0x385452, 0x243b3d, 0x2d4643, 0x2d5452, 0x406562, 0x21413f, 0x416260],
  Pants: [0x786952, 0x615644, 0x746750, 0x483e30],
};

// Index the baked fabric once. Always dye from the original vertex shades.
export function uniformDye(body) {
  const lookup = new Map();
  for (const [part, shades] of Object.entries(parts))
    for (const hex of shades) lookup.set(hex, part);
  const batches = [];
  const sample = new Color();
  body.traverse(({ geometry }) => {
    const color = geometry?.attributes.color;
    if (!color) return;
    const sleeve = geometry.userData.sleeve;
    const groups = new Map();
    for (let i = 0; i < color.count; i++) {
      const part = sleeve
        ? geometry.attributes.printMask.getX(i) && "Shirt"
        : lookup.get(sample.fromBufferAttribute(color, i).getHex());
      if (!part) continue;
      if (!groups.has(part)) groups.set(part, []);
      groups.get(part).push(i);
    }
    if (!groups.size) return;
    const original = color.clone();
    for (const [part, indices] of groups)
      batches.push({
        part,
        indices,
        color,
        original,
        base: sleeve ? 0x45675f : parts[part][0],
      });
  });
  return (choices) => {
    for (const { part, indices, color, original, base } of batches) {
      const selected = choices[part];
      const scale = new Color(
        Object.hasOwn(palette, selected) ? palette[selected] : base,
      );
      const source = new Color(base);
      scale.setRGB(scale.r / source.r, scale.g / source.g, scale.b / source.b);
      for (const i of indices)
        sample
          .fromBufferAttribute(original, i)
          .multiply(scale)
          .toArray(color.array, i * 3);
      color.needsUpdate = true;
    }
  };
}

export function uniformPicker(
  saved,
  apply,
  savedSkins,
  applySkins,
  inspectGun,
  equipped,
) {
  const panel = document.getElementById("uniform");
  const trigger = document.getElementById("customize");
  const menu = document.getElementById("startbar");
  const choices = {};
  const buttons = [];
  function update(changed = true) {
    for (const { button, part, name, label } of buttons) {
      const active = choices[part] === name;
      button.setAttribute("aria-pressed", active);
      if (active) label.textContent = name;
    }
    apply({ ...choices }, changed);
  }
  for (const [part, [base]] of Object.entries(parts)) {
    choices[part] = Object.hasOwn(palette, saved?.[part])
      ? saved[part]
      : "Default";
    const row = document.createElement("div");
    row.innerHTML = `<strong>${part}<span></span></strong>`;
    const label = row.querySelector("span");
    for (const [name, hex] of Object.entries({ Default: base, ...palette })) {
      const button = document.createElement("button");
      button.title = part + " • " + name;
      button.setAttribute("aria-label", button.title);
      button.style.backgroundColor = "#" + hex.toString(16).padStart(6, "0");
      button.onclick = () => {
        choices[part] = name;
        update();
      };
      row.append(button);
      buttons.push({ button, part, name, label });
    }
    panel.insertBefore(row, panel.lastElementChild);
  }
  const picker = document.getElementById("skinPicker");
  const weapon = document.getElementById("skinWeapon");
  const list = document.getElementById("skinList");
  const zones = document.getElementById("skinZones");
  const outfitTab = document.getElementById("outfitTab");
  const weaponTab = document.getElementById("weaponTab");
  const reset = document.getElementById("uniformReset");
  const skins = arms.map(({ name }, i) => {
    weapon.add(new Option(name, i));
    return skinChoice(savedSkins?.[i]);
  });
  applySkins([...skins], false);
  function choose(choice) {
    skins[weapon.selectedIndex] = skinChoice(choice);
    applySkins([...skins], true);
    markSkin();
  }
  function markSkin() {
    const { name, mask } = skins[weapon.selectedIndex];
    for (const button of list.children)
      button.setAttribute("aria-pressed", button.value === name);
    zones.hidden = !mask;
    const labels = weapon.selectedIndex === 1 ? pistolZones : rifleZones;
    labels.forEach((label, i) => {
      const button = zones.children[i];
      button.textContent = label;
      button.setAttribute("aria-pressed", !!(mask & (1 << i)));
    });
  }
  rifleZones.forEach((_, i) => {
    const button = document.createElement("button");
    button.onclick = () => {
      const { name, mask } = skins[weapon.selectedIndex];
      const next = mask ^ (1 << i);
      choose(next ? { name, mask: next } : "Default");
    };
    zones.append(button);
  });
  function switchWeapon() {
    inspectGun(weapon.selectedIndex);
    markSkin();
  }
  weapon.onchange = switchWeapon;
  function weapons(active) {
    if (active && !list.childElementCount) {
      for (const name of ["Default", ...Object.keys(patterns)]) {
        const button = document.createElement("button");
        button.value = name;
        const swatch = document.createElement("i");
        const tile = skinTile(name);
        if (tile)
          swatch.style.backgroundImage = "url(" + tile.image.toDataURL() + ")";
        button.append(swatch, name);
        button.onclick = () => choose(name);
        list.append(button);
      }
    }
    for (const row of panel.querySelectorAll(":scope > div"))
      row.hidden = active;
    picker.hidden = !active;
    outfitTab.setAttribute("aria-pressed", !active);
    weaponTab.setAttribute("aria-pressed", active);
    reset.textContent = active ? "Reset skin" : "Reset colors";
    if (active) switchWeapon();
    else inspectGun(null);
  }
  weaponTab.onclick = () => weapons(true);
  outfitTab.onclick = () => weapons(false);
  function show(open) {
    if (!picker.hidden) weapons(false);
    if (open) weapon.selectedIndex = arms[equipped()] ? equipped() : 0;
    menu.hidden = trigger.hidden = open;
    panel.hidden = !open;
    (open ? panel.querySelector('[aria-pressed="true"]') : trigger).focus();
  }
  trigger.onclick = () => show(true);
  document.getElementById("uniformDone").onclick = () => show(false);
  reset.onclick = () => {
    if (!picker.hidden) return choose("Default");
    for (const part in parts) choices[part] = "Default";
    update();
  };
  window.addEventListener("keydown", (event) => {
    if (
      !panel.hidden &&
      event.key === "Escape" &&
      document.getElementById("veil").hidden
    )
      show(false);
  });
  update(false);
}
