import { BufferAttribute, Color } from "three";
import { maskPrints, printMask } from "./art.js";
import maskPrintsUrl from "./assets/mask-prints.webp";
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
// Colors offered for one part only, on top of the shared palette.
const extra = { Balaclava: { Red: 0x7e1f22 } };
const colorsFor = (part) => ({ ...palette, ...extra[part] });
const parts = {
  Balaclava: Object.values(mask),
  Shirt: Object.values(fleece),
  Pants: Object.values(canvas),
};
// Camo toggle per garment ("On" / "Default" = plain). The print uses a
// shade of the garment's own color, so every combination stays coherent.
const camo = { Shirt: "Shirt camo", Pants: "Pants camo" };
function camoShade(color) {
  const light = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
  // Dark cloth gets lighter blotches; everything else a deeper tone.
  return light < 0.03 ? 2.6 : 0.6;
}
const hex = (h) => "#" + h.toString(16).padStart(6, "0");
// Picker rows in display order: key in the saved choices, swatches.
const rows = [
  ["Balaclava", { Default: hex(mask.base), ...map(colorsFor("Balaclava")) }],
  [
    "Balaclava print",
    { Default: "", ...Object.fromEntries(maskPrints.map((n) => [n, n])) },
    "print",
  ],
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
    const groups = new Map();
    for (let i = 0; i < color.count; i++) {
      const part = lookup.get(sample.fromBufferAttribute(color, i).getHex());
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

// Every choice of the Operator tab: key in the saved profile and its options.
export const wardrobe = Object.fromEntries(
  rows.map(([part, options, kind]) => [part, { options, kind }]),
);
export const camoOf = camo;
// Unknown or missing choices of a save fall back to the default. Older saves
// stored a second color name for the camo: treat it as on.
export function readLook(saved) {
  const look = {};
  for (const [part, { options }] of Object.entries(wardrobe))
    look[part] = Object.hasOwn(options, saved?.[part]) ? saved[part] : "Default";
  for (const key of Object.values(camo)) {
    const was = saved?.[key];
    look[key] = was && was !== "Default" ? "On" : "Default";
  }
  return look;
}
// Patches and the balaclava print live in shared materials.
export function wearBadges(look, ready) {
  shoulderPatch.set(look.Patch);
  helmetPatch.set(look["Helmet patch"]);
  printMask(look["Balaclava print"], ready);
}
// Draw a color, patch or print into a picture holder.
export function lookSwatch(holder, kind, name) {
  holder.className = "look " + kind;
  const { style } = holder;
  if (kind === "patch") style.backgroundImage = "url(" + patchSwatch(name) + ")";
  else if (kind === "print") {
    style.backgroundImage = "url(" + maskPrintsUrl + ")";
    style.backgroundPosition = 50 * maskPrints.indexOf(name) + "% 50%";
  } else if (kind === "camo")
    style.backgroundColor = hex(name.startsWith("Shirt") ? fleece.base : canvas.base);
  else style.backgroundColor = hex({ ...palette, ...extra.Balaclava }[name]);
}
