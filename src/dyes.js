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
};
export const mask = { base: 0x202129, edge: 0x36363d };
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
const light = (hex) =>
  [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const c = ((hex >> (16 - 8 * i)) & 255) / 255;
    return sum + weight * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  }, 0);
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
