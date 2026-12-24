import { orient } from "./collision.js";
// Dimensions of the Blender freight modules, in metres. The same records
// drive rendering, bullets, foot support, navigation and the tactical map.
export const deck = 2.8;
export function cargo(
  x,
  z,
  color,
  alongZ = false,
  open = false,
  y = 0,
  length = 8,
) {
  return { x, z, y, color, alongZ, length, model: open ? "Through" : "Sealed" };
}

function straightWalls({ x, z, y, alongZ, length, model }) {
  const size = (length, width) =>
    alongZ ? { w: width, d: length } : { w: length, d: width };
  const footprint = {
    x,
    z,
    ...size(length, 3),
    y,
    h: y + deck,
    surface: "metal",
  };
  if (model === "Sealed") return [{ ...footprint, kind: "container" }];
  const walls = [-1, 1].map((s) => ({
    ...footprint,
    ...size(length, 0.2),
    kind: "side",
    x: alongZ ? x + s * 1.4 : x,
    z: alongZ ? z : z + s * 1.4,
  }));
  walls.push({ ...footprint, kind: "lid", y: y + 2.62 });
  if (y) walls.push({ ...footprint, kind: "deck", y: y - 0.1, h: y });
  return walls;
}

export function cargoWalls(item) {
  const walls = straightWalls(item);
  if (!item.angle) return walls;
  const c = Math.cos(item.angle),
    s = Math.sin(item.angle);
  return walls.map((w) => {
    const u = w.x - item.x,
      v = w.z - item.z;
    w.x = item.x + c * u + s * v;
    w.z = item.z + c * v - s * u;
    return orient(w, item.angle);
  });
}

// Six courses shield a crouched head. Four courses leave a firing rest.
export function sandbagStack(x, z, angle, width = 2.16, y = 0) {
  return {
    item: { x, z, y, angle, model: "Sandbags", width },
    walls: [
      [-1 / 6, 2 / 3, 1.47],
      [1 / 3, 1 / 3, 0.98],
    ].map(([offset, w, height]) =>
      orient(
        {
          x: x + width * offset * Math.cos(angle),
          z: z - width * offset * Math.sin(angle),
          w: width * w,
          d: 0.6,
          y,
          h: y + height,
          kind: "sandbag",
          surface: "soil",
        },
        angle,
      ),
    ),
  };
}

export const deliveries = [
  cargo(-25, -11, 0x964832, true, true),
  cargo(22, -10, 0x446678, true),
  cargo(13, 14.6, 0x40655d, false, true),
  cargo(14, 9, 0xb47d30),
  cargo(114, -27, 0x486878, true),
];
