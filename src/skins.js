import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export const patterns = {
  "Desert Dune": ["#806347", "#ae8c62", "#c5a77b", "#ddc59c"],
  "Forest Grid": ["#222a21", "#444c36", "#6a704b", "#938666"],
  "Jungle Tiger": ["#20271f", "#414430", "#70724b", "#af9e74"],
  "Urban Shard": ["#252b2e", "#434b50", "#687070", "#92958c"],
  "Night Topo": ["#171e20", "#2d3837", "#58625a", "#92917b"],
};

// Bits correspond to the four paint channels in the imported weapon geometry.
export const rifleZones = ["Stock", "Handguard", "Receiver", "Magazine"];
export const pistolZones = ["Grip", "Frame", "Slide", "Mag base"];
const presets = {
  "Desert Dune": 3,
  "Forest Grid": 11,
  "Jungle Tiger": 7,
  "Urban Shard": 12,
  "Night Topo": 6,
};
const legacy = new Map([
  ["Ember Tiger", "Jungle Tiger"],
  ["Ice Shard", "Urban Shard"],
  ["Gold Contour", "Night Topo"],
]);
export function skinChoice(saved) {
  const raw = typeof saved === "string" ? saved : saved?.name;
  const name = legacy.get(raw) ?? raw;
  if (typeof name !== "string" || !Object.hasOwn(patterns, name))
    return { name: "Default", mask: 0 };
  const mask = saved?.mask;
  return {
    name,
    mask:
      Number.isInteger(mask) && mask > 0 && mask <= 15 ? mask : presets[name],
  };
}

// Both the swatch and the weapon sample the same seamless tile.
const tiles = new Map();
export function skinTile(name) {
  if (!Object.hasOwn(patterns, name)) return null;
  if (tiles.has(name)) return tiles.get(name);
  const canvas = document.createElement("canvas");
  const size = (canvas.width = canvas.height = 512);
  const ctx = canvas.getContext("2d");
  const colors = patterns[name];
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, size, size);
  let seed = 53;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  if (name === "Urban Shard" || name === "Forest Grid") {
    const grid = name === "Forest Grid";
    for (let i = 0; i < (grid ? 320 : 85); i++) {
      const x = Math.floor(random() * 32) * 16,
        y = Math.floor(random() * 32) * 16;
      const w = 16 * (1 + Math.floor(random() * (grid ? 4 : 11)));
      const h = 16 * (1 + Math.floor(random() * (grid ? 3 : 6)));
      ctx.fillStyle = colors[Math.floor(random() * 4)];
      for (const dx of [x, x - size])
        for (const dy of [y, y - size]) {
          if (grid) ctx.fillRect(dx, dy, w, h);
          else {
            ctx.beginPath();
            ctx.moveTo(dx, dy + h);
            ctx.lineTo(dx + w, dy);
            ctx.lineTo(dx + w * 0.68, dy + h * 0.81);
            ctx.fill();
          }
        }
    }
  } else {
    const tiger = name === "Jungle Tiger";
    const rgb = colors.map((hex) =>
      [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
    );
    const pixels = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x * 2 * Math.PI) / size,
          v = (y * 2 * Math.PI) / size;
        const field =
          Math.sin(2 * u + Math.cos(v)) +
          Math.cos(3 * v + Math.sin(2 * u)) +
          0.35 * Math.sin(5 * u + 4 * v);
        const phase = tiger
          ? (7 * u + 3 * v + 1.6 * field + 0.27 * Math.sin(13 * v + u)) /
            (2 * Math.PI)
          : field * 2.7;
        const f = phase - Math.floor(phase);
        const dune =
          field +
          0.12 * Math.sin(17 * u + 13 * v) +
          0.05 * Math.sin(29 * v - 19 * u);
        const band =
          name === "Desert Dune"
            ? dune < -1.32
              ? 0
              : dune < -0.25
                ? 1
                : dune < 1.18
                  ? 2
                  : 3
            : tiger
              ? f < 0.47
                ? 0
                : f < 0.62
                  ? 1
                  : f < 0.91
                    ? 2
                    : 3
              : f < 0.08
                ? 3
                : f < 0.15
                  ? 2
                  : f < 0.61
                    ? 0
                    : 1;
        const i = (y * size + x) * 4;
        pixels.data.set(rgb[band], i);
        pixels.data[i + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
  }
  const tile = new CanvasTexture(canvas);
  tile.colorSpace = SRGBColorSpace;
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.anisotropy = 4;
  tiles.set(name, tile);
  return tile;
}

// Palette IDs and longitudinal coordinates come from scripts/props.py.
// Leave steel hardware, sights, barrel, rubber and pins in their factory finish.
export function paintChannel(id, part, color, forward, height) {
  if (part === 1) return color === 1 ? 3 : -1;
  if (id === 1) {
    if (color === 6 && height < -0.05) return 0;
    if (color === 4) return height < -0.06 ? 0 : 1;
    return color === 1 && height > -0.04 ? 2 : -1;
  }
  if (height > 0.09 || forward > (id === 2 ? 0.68 : 0.555)) return -1;
  if ([4, 5, 6, 9, 10, 14, 15].includes(color)) {
    if (forward < -0.05) return 0;
    if (id === 2 && forward < 0.23) return 2;
    return 1;
  }
  if (color !== 1 || forward > 0.29) return -1;
  if (forward < -0.08) return 0;
  if (forward < 0.055 && height < -0.055) return -1;
  return height > -0.085 ? 2 : -1;
}
