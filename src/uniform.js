import { BufferAttribute, Color } from "three";
import {
  patterns,
  skinTile,
  skinChoice,
  rifleZones,
  pistolZones,
} from "./skins.js";
import { arms } from "./rules.js";
import {
  patchNames,
  patchSwatch,
  shoulderPatch,
  helmetPatch,
} from "./patches.js";

const palette = {
  Black: 0x191c20,
  Slate: 0x444c53,
  Navy: 0x263953,
  Forest: 0x304938,
  Olive: 0x575b36,
  Earth: 0x594334,
  Tan: 0x8d7652,
  Rust: 0x74402a,
  Arctic: 0xc3c8cb,
};
export const fleece = {
  base: 0x858380,
  shadow: 0x696968,
  seam: 0x747372,
  edge: 0x93918e,
  tape: 0x4a4948,
};
export const canvas = {
  base: 0xa68056,
  pocket: 0x916d49,
  flap: 0xaf895e,
  seam: 0x735637,
};
export const mask = { base: 0x202129, edge: 0x36363d };
export const scarf = { base: 0x6e6b55, shadow: 0x5c5946 };
export const cap = { base: 0x5f5a41, band: 0x545039, under: 0x403d2c };
// Colors offered for one part only, on top of the shared palette.
const extra = { Balaclava: { Red: 0x7e1f22 } };
const colorsFor = (part) => ({ ...palette, ...extra[part] });
const parts = {
  Balaclava: Object.values(mask),
  Cap: Object.values(cap),
  Scarf: Object.values(scarf),
  Shirt: Object.values(fleece),
  Pants: Object.values(canvas),
};
// Camo toggle per garment ("On" / "Default" = plain). The print uses a
// shade of the garment's own color, so every combination stays coherent.
const camo = { Cap: "Cap camo", Shirt: "Shirt camo", Pants: "Pants camo" };
// What covers the head. Each look brings its own color rows.
const looks = { Default: "Balaclava", Cap: "Cap & scarf" };
const wornWith = { Balaclava: "Default", Cap: "Cap", Scarf: "Cap" };
function camoShade(color) {
  const light = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
  // Dark cloth gets lighter blotches; everything else a deeper tone.
  return light < 0.03 ? 2.6 : 0.6;
}
const hex = (h) => "#" + h.toString(16).padStart(6, "0");
// Picker rows in display order: key in the saved choices, swatches.
const rows = [
  ["Headwear", looks, "look"],
  ["Balaclava", { Default: hex(mask.base), ...map(colorsFor("Balaclava")) }],
  ["Cap", { Default: hex(cap.base), ...map(palette) }],
  ["Scarf", { Default: hex(scarf.base), ...map(palette) }],
  ["Shirt", { Default: hex(fleece.base), ...map(palette) }],
  ["Pants", { Default: hex(canvas.base), ...map(palette) }],
  ["Patch", badges(), "patch"],
  ["Helmet patch", badges(), "patch"],
];
function badges() {
  return { Default: "", ...Object.fromEntries(patchNames.map((n) => [n, n])) };
}
function map(colors) {
  return Object.fromEntries(
    Object.entries(colors).map(([name, h]) => [name, hex(h)]),
  );
}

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
        ? "Shirt"
        : lookup.get(sample.fromBufferAttribute(color, i).getHex());
      if (!part) continue;
      if (!groups.has(part)) groups.set(part, []);
      groups.get(part).push(i);
    }
    if (!groups.size) return;
    const original = color.clone();
    // Per-vertex print: tint ratio from the dyed color to the second color.
    const tint = new BufferAttribute(new Float32Array(color.count * 3), 3);
    const print = new BufferAttribute(new Float32Array(color.count), 1);
    geometry.setAttribute("camoTint", tint);
    geometry.setAttribute("camoOn", print);
    for (const [part, indices] of groups)
      batches.push({
        part,
        indices,
        color,
        original,
        tint,
        print,
        base: parts[part][0],
      });
  });
  return (choices) => {
    for (const batch of batches) {
      const { part, indices, color, original, base, tint, print } = batch;
      const selected = choices[part];
      const colors = colorsFor(part);
      const scale = new Color(
        Object.hasOwn(colors, selected) ? colors[selected] : base,
      );
      const on = camo[part] && choices[camo[part]] === "On" ? 1 : 0;
      const k = camoShade(scale);
      const ratio = new Color(k, k * 1.02, k * 0.97);
      for (const i of indices) {
        ratio.toArray(tint.array, i * 3);
        print.array[i] = on;
      }
      tint.needsUpdate = print.needsUpdate = true;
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
      if (active)
        label.textContent =
          (part === "Headwear"
            ? ""
            : name === "Default" && !parts[part]
              ? "None"
              : name) +
          (choices[camo[part]] === "On" ? " • Camo" : "");
    }
    for (const [part, box] of toggles) {
      box.checked = choices[camo[part]] === "On";
      box.closest("div").classList.toggle("camoOn", box.checked);
    }
    for (const [part, row] of headRows)
      row.classList.toggle("unworn", wornWith[part] !== choices.Headwear);
    shoulderPatch.set(choices.Patch);
    helmetPatch.set(choices["Helmet patch"]);
    apply({ ...choices }, changed);
  }
  const toggles = [];
  const headRows = [];
  for (const [part, options, kind] of rows) {
    choices[part] = Object.hasOwn(options, saved?.[part])
      ? saved[part]
      : "Default";
    const row = document.createElement("div");
    row.innerHTML = `<strong>${part}<span></span></strong>`;
    const label = row.querySelector("span");
    if (kind) row.className = kind;
    if (wornWith[part]) headRows.push([part, row]);
    if (camo[part]) {
      // Older saves stored a second color name here: treat it as on.
      const was = saved?.[camo[part]];
      choices[camo[part]] = was && was !== "Default" ? "On" : "Default";
      const toggle = document.createElement("label");
      toggle.className = "camoToggle";
      toggle.innerHTML = "<input type=checkbox> Camo";
      const box = toggle.firstChild;
      box.onchange = () => {
        choices[camo[part]] = box.checked ? "On" : "Default";
        update();
      };
      row.firstChild.append(toggle);
      toggles.push([part, box]);
    }
    for (const [name, look] of Object.entries(options)) {
      const button = document.createElement("button");
      const none = kind === "patch" && name === "Default";
      button.title = part + " • " + (kind === "look" ? look : none ? "None" : name);
      button.setAttribute("aria-label", button.title);
      if (kind === "look") button.textContent = look;
      else if (none) button.className = "none";
      else if (kind === "patch") {
        button.className = "patch";
        button.style.backgroundImage = `url(${patchSwatch(name)})`;
      } else {
        button.style.backgroundColor = look;
      }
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
          swatch.style.backgroundImage = "url(" + (tile.userData.swatch ?? tile.image).toDataURL() + ")";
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
    for (const [part] of rows) choices[part] = "Default";
    for (const part in camo) choices[camo[part]] = "Default";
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
