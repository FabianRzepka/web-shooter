// Colors of the player's clothes and of the drawing on the balaclava.
export const palette = {
  Black: 0x191c20,
  Slate: 0x444c53,
  Navy: 0x263953,
  Forest: 0x304938,
  Olive: 0x575b36,
  Earth: 0x594334,
  Tan: 0x8d7652,
  Rust: 0x74402a,
  Arctic: 0xc3c8cb,
  Wine: 0x4e1620,
};
export const mask = { base: 0x202129, edge: 0x36363d };
// Undyed cloth of every garment.
export const cloth = { Balaclava: mask.base, Shirt: 0x858380, Pants: 0xa68056 };
// Second color of the camouflage.
export const tones = {
  Moss: 0x5e5a3a,
  Coal: 0x24272b,
  Bark: 0x33231c,
  Clay: 0x5f4a35,
  Graphite: 0x383c42,
  Stone: 0x7f888d,
  Mud: 0x3a3527,
  Smoke: 0x45464a,
};
export const garments = ["Balaclava", "Shirt", "Pants"];
export const camoOf = { Shirt: "Shirt camo", Pants: "Pants camo" };
export const outfitKeys = [...garments, ...Object.values(camoOf)];
const outfit = (Balaclava, Shirt, Pants, tone = "Default") => ({
  Balaclava,
  Shirt,
  Pants,
  "Shirt camo": tone,
  "Pants camo": tone,
});
// Complete outfits. Each one also opens its colors for the custom mode.
export const outfits = {
  Recruit: outfit("Default", "Default", "Default"),
  "Night Watch": outfit("Black", "Navy", "Black"),
  Timber: outfit("Olive", "Forest", "Forest", "Moss"),
  Concrete: outfit("Black", "Slate", "Slate", "Coal"),
  "Rust Belt": outfit("Black", "Rust", "Black", "Bark"),
  Dust: outfit("Tan", "Tan", "Tan", "Clay"),
  Blackout: outfit("Black", "Black", "Black", "Graphite"),
  Whiteout: outfit("Arctic", "Arctic", "Arctic", "Stone"),
  Wasteland: outfit("Black", "Olive", "Earth", "Mud"),
  Crimson: outfit("Slate", "Wine", "Wine", "Smoke"),
  "Night Raid": outfit("Navy", "Black", "Navy", "Smoke"),
  "Deep Woods": outfit("Forest", "Olive", "Forest", "Mud"),
};
export const pickOutfit = (look) =>
  Object.fromEntries(outfitKeys.map((key) => [key, look[key] ?? "Default"]));
export const sameOutfit = (a, b) =>
  outfitKeys.every((key) => (a[key] ?? "Default") === (b[key] ?? "Default"));

// The player's own outfits: three slots, null while empty.
export const readOutfits = (saved) =>
  Array.from({ length: 3 }, (_, i) => {
    const slot = Array.isArray(saved) ? saved[i] : null;
    if (!slot || typeof slot !== "object") return null;
    const known = (part, name) =>
      Object.hasOwn({ ...palette, ...extra[part] }, name) ? name : "Default";
    const look = Object.fromEntries(
      garments.map((part) => [part, known(part, slot[part])]),
    );
    for (const key of Object.values(camoOf))
      look[key] = Object.hasOwn(tones, slot[key]) ? slot[key] : "Default";
    return look;
  });

const linear = (hex) =>
  [16, 8, 0].map((shift) => {
    const c = ((hex >> shift) & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
// Camouflage used to be a switch that shaded the cloth. Such a choice becomes
// the tone closest to that shade.
export function camoTone(part, look) {
  const saved = look?.[camoOf[part]];
  if (!saved || saved === "Default") return "Default";
  if (Object.hasOwn(tones, saved)) return saved;
  const base = linear(
    Object.hasOwn(palette, look[part]) ? palette[look[part]] : cloth[part],
  );
  const light = 0.2126 * base[0] + 0.7152 * base[1] + 0.0722 * base[2];
  const shade = base.map((c) => c * (light < 0.03 ? 2.6 : 0.6));
  const far = (hex) =>
    linear(hex).reduce((sum, c, i) => sum + (c ** 0.45 - shade[i] ** 0.45) ** 2, 0);
  return Object.keys(tones).reduce((best, name) =>
    far(tones[name]) < far(tones[best]) ? name : best,
  );
}
// Colors offered for one part only, on top of the shared palette.
export const extra = { Balaclava: { Red: 0x7e1f22 } };

// Auto picks Bone or Black for the mask, the rest stay as picked.
export const printColors = {
  Auto: null,
  Bone: 0xe4dfd0,
  Black: 0x17191c,
  Red: 0xa3262b,
  Amber: 0xd9a02e,
  Green: 0x6fae4a,
  Ice: 0x8fc4d8,
};
const light = (hex) => {
  const [r, g, b] = linear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a, b) {
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}
const maskColor = (name) =>
  ({ ...palette, ...extra.Balaclava })[name] ?? mask.base;
// Color of the drawing for a mask. Unknown choices count as Auto.
export function printColor(choice, balaclava) {
  const cloth = maskColor(balaclava);
  const { Bone, Black } = printColors;
  return (
    (Object.hasOwn(printColors, choice) ? printColors[choice] : null) ??
    (contrast(Bone, cloth) >= contrast(Black, cloth) ? Bone : Black)
  );
}
export const hardToSee = (choice, balaclava) =>
  contrast(printColor(choice, balaclava), maskColor(balaclava)) < 2;
