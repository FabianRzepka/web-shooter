import { BufferAttribute, Color } from "three";
import { maskPrints, printMask } from "./art.js";
import {
  camoOf,
  camoTone,
  cloth,
  extra,
  garments,
  mask,
  outfits,
  palette,
  printColor,
  printColors,
  tones,
} from "./dyes.js";
import maskPrintsUrl from "./assets/mask-prints.webp";
import {
  patchNames,
  patchSwatch,
  shoulderPatch,
  helmetPatch,
  packPatch,
} from "./patches.js";
import { goggles, goggleSwatches, wearGoggles } from "./outfit.js";

export const fleece = {
  base: cloth.Shirt,
  shadow: 0x696968,
  seam: 0x747372,
  edge: 0x93918e,
  tape: 0x4a4948,
};
export const canvas = {
  base: cloth.Pants,
  pocket: 0x916d49,
  flap: 0xaf895e,
  seam: 0x735637,
};
const colorsFor = (part) => ({ ...palette, ...extra[part] });
const parts = {
  Balaclava: Object.values(mask),
  Shirt: Object.values(fleece),
  Pants: Object.values(canvas),
};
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
  ["Backpack patch", badges(), "patch"],
  ["Goggles", { Default: "", ...Object.fromEntries(Object.keys(goggles).map((n) => [n, n])) }, "goggles"],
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
      // The print tints from the color of the cloth to the picked tone.
      const tone = tones[choices[camoOf[part]]];
      const on = tone === undefined ? 0 : 1;
      const ratio = new Color(tone ?? 0);
      ratio.setRGB(ratio.r / scale.r, ratio.g / scale.g, ratio.b / scale.b);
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

export { garments };
// Every choice of the Operator tab: key in the saved profile and its options.
export const wardrobe = Object.fromEntries(
  rows.map(([part, options, kind]) => [part, { options, kind }]),
);
export const inkKey = "Print color";
// Unknown or missing choices of a save fall back to the default. Older saves
// stored the camo as a switch, see camoTone.
export function readLook(saved) {
  const look = {};
  for (const [part, { options }] of Object.entries(wardrobe))
    look[part] = Object.hasOwn(options, saved?.[part]) ? saved[part] : "Default";
  look[inkKey] = Object.hasOwn(printColors, saved?.[inkKey])
    ? saved[inkKey]
    : "Auto";
  for (const part of ["Shirt", "Pants"])
    look[camoOf[part]] = camoTone(part, saved);
  return look;
}
// Patches, goggles and the balaclava print live in shared materials.
export function wearBadges(look, ready) {
  shoulderPatch.set(look.Patch);
  helmetPatch.set(look["Helmet patch"]);
  packPatch.set(look["Backpack patch"]);
  wearGoggles(look.Goggles);
  printMask(
    look["Balaclava print"],
    printColor(look[inkKey], look.Balaclava),
    ready,
  );
}
// Clothes that show one unlock, and where to look.
export function sampleLook(kind, name, own) {
  const look = readLook(own ?? (kind === "outfit" ? outfits[name] : {}));
  if (kind === "print") look["Balaclava print"] = name;
  else if (kind === "patch") look.Patch = name;
  else if (kind === "goggles") look.Goggles = name;
  const views = { print: "head", patch: "shoulder", goggles: "goggles" };
  return { look, view: views[kind] ?? "body" };
}
// Draw a color, patch, print or goggles into a picture holder.
export function lookSwatch(holder, kind, name) {
  holder.className = "look " + kind;
  const { style } = holder;
  if (kind === "patch") style.backgroundImage = "url(" + patchSwatch(name) + ")";
  else if (kind === "print") {
    style.backgroundImage = "url(" + maskPrintsUrl + ")";
    style.backgroundPosition = 50 * maskPrints.indexOf(name) + "% 50%";
  } else if (kind === "goggles") {
    const [ground, sky, band] = goggleSwatches[name];
    style.backgroundImage = `linear-gradient(115deg, transparent 34%, ${band} 44% 50%, transparent 60%), linear-gradient(${sky}, ${ground})`;
  } else style.backgroundColor = hex(
    { ...palette, ...extra.Balaclava, ...tones }[name],
  );
}
