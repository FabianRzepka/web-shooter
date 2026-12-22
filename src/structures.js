import { placeProp } from "./assets/props.js";
import { box, cyl, rod, group, flat, pi } from "./art.js";
import { finish } from "./surfaces.js";
import { start } from "./rules.js";
import { barracks, safeSpot } from "./sector.js";

const steel = 0x273c49,
  trim = 0x9d694d,
  yellow = 0xe9ad43,
  concrete = 0x879293,
  ivory = 0xeddfba;
export function structures(scene, stat, { block, label, shadow }) {
  function solid(
    x,
    z,
    w,
    d,
    bottom,
    top,
    color = concrete,
    material = "stone",
  ) {
    const part = box(stat, color, x, (bottom + top) / 2, z, w, top - bottom, d);
    part.userData.finish =
      material === "stone" ? finish.concrete : finish.siding;
    return block(x, z, w, d, top, bottom, material);
  }
  // Protected insertion bay with two offset exits.
  const screenZ = start.z - 7;
  solid(0, screenZ, 9, 0.65, 0, 2.7);
  for (const s of [-1, 1]) {
    solid(s * 5.8, start.z, 0.64, 7, 0, 2.45);
    box(stat, steel, s * 5.8, 2.5, start.z, 0.76, 0.14, 7.1);
  }
  box(stat, steel, 0, 2.7, screenZ, 9.2, 0.16, 0.8);
  label("OUTPOST  07", start.x, 1.56, screenZ + 0.36, 4, 0.89);
  shadow(0, screenZ, 13, 3);

  const light = flat(0xe4e2ca);
  const [x, z, w, d, tint] = barracks,
    front = z + d / 2,
    back = z - d / 2,
    level = safeSpot.y;
  // Central stairwell with a continuous landing across the north wall.
  solid(x, back, w, 0.32, 0, 7.25, tint, "metal");
  solid(x, front, 3.6, 0.32, 2.96, 7.25, tint, "metal");
  solid(x, z, 12.8, 12.8, 7.25, 7.58, steel, "metal");
  box(stat, concrete, x, 0.02, z, w, 0.04, d);
  solid(x, z - 4, w, 4, level - 0.22, level);
  for (const s of [-1, 1]) {
    const side = x + (s * w) / 2;
    solid(side, z, 0.32, d, 0, 7.25, tint, "metal");
    solid(x + s * 3.9, front, 4.2, 0.32, 0, 7.25, tint, "metal");
    solid(x + s * 3.8, z + 2, 4.4, 8, level - 0.22, level);
    for (const h of [1.85, 5.45]) {
      const X = x + s * 3.91;
      box(stat, steel, X, h, front + 0.19, 3.22, 1.82, 0.14);
      box(
        stat,
        0x7cadbc,
        X,
        h,
        front + 0.27,
        2.92,
        1.52,
        0.05,
      ).userData.finish = finish.glass;
      for (const n of [-0.5, 0.5])
        box(stat, steel, X + n, h, front + 0.31, 0.09, 1.62, 0.08);
      box(stat, ivory, X, h - 0.91, front + 0.25, 3.36, 0.14, 0.36);
      box(stat, steel, side, h + 1.65, z, 0.48, 0.21, d + 0.36);
    }
    for (const Z of [front, back])
      box(stat, steel, side, 3.6, Z, 0.48, 7.35, 0.51);
    box(stat, trim, x + s * 1.78, 1.45, front + 0.19, 0.17, 2.9, 0.15);
    // Filing cabinets split each upstairs aisle into cover and a firing lane.
    const deskX = x + s * 4.54;
    solid(deskX, z + 0.4, 2.4, 0.93, level, level + 1.31, steel, "metal");
    for (const k of [-1, 1])
      for (let row = 0; row < 3; row++) {
        const height = level + 0.24 + row * 0.42;
        box(
          stat,
          0x597475,
          deskX + k * 0.58,
          height,
          z + 0.88,
          1.09,
          0.36,
          0.065,
        );
        box(stat, ivory, deskX + k * 0.58, height, z + 0.95, 0.34, 0.049, 0.12);
      }
    box(stat, 0xc98e52, deskX, level + 1.33, z + 0.4, 2.5, 0.08, 1.04, 0.03);
    for (const h of [3.77, 5.02, 6.99]) {
      box(stat, steel, side - s * 0.18, h, z, 0.11, 0.15, d);
      if (s > 0) box(stat, steel, x, h, back + 0.18, w, 0.15, 0.11);
    }
    // Guard rails protect the edges of the floor opening.
    const rx = x + s * 1.57;
    block(rx, z + 2, 0.1, 7.96, 4.59, level);
    for (let j = 0; j < 6; j++)
      box(stat, steel, rx, 4.08, front - j * 1.58, 0.08, 1, 0.08);
    for (const h of [4, 4.59])
      box(stat, h === 4 ? steel : trim, rx, h, z + 2, 0.09, 0.09, 8);
    for (const h of [3.3, 7.06])
      box(stat, light, x + s * 3.55, h, z, 0.29, 0.09, 3.9);
    for (const Z of [z + 3, z - 1]) {
      const X = x + s * 4.76;
      block(X, Z, 1.7, 2.6, 1.92);
      for (const k of [-1, 1])
        for (const j of [-1, 1])
          box(stat, steel, X + k * 0.8, 0.95, Z + j * 1.24, 0.09, 1.9, 0.09);
      for (const h of [0.46, 1.49]) {
        box(stat, steel, X, h, Z, 1.65, 0.14, 2.56);
        box(stat, 0x82815a, X, h + 0.15, Z, 1.55, 0.17, 2.46, 0.04);
        box(stat, ivory, X, h + 0.31, Z - 0.88, 1.12, 0.17, 0.49, 0.08);
      }
    }
  }
  label(
    "2F   /   VAULT   ›",
    x,
    5.82,
    back + 0.25,
    3.8,
    0.82,
    "#213a46",
    "#ffd16b",
  );
  label("SECURE   09", safeSpot.x, 5.96, back + 0.25, 2.57, 0.58);
  for (const X of [safeSpot.x - 1.29, safeSpot.x + 1.29]) {
    box(stat, steel, X, 4.92, back + 0.23, 0.16, 2.65, 0.15);
    for (let i = 0; i < 7; i++)
      box(stat, trim, X, 3.86 + 0.36 * i, back + 0.32, 0.16, 0.16, 0.04);
  }
  for (let i = 0; i < 18; i++) {
    const h = (i + 1) * 0.2,
      Z = z + 5 - ((i + 0.5) * 7) / 18;
    solid(x, Z, 3.14, 7 / 18, 0, h).stair = true;
    box(stat, trim, x, h + 0.008, Z + 0.14, 3.14, 0.016, 0.082);
  }
  box(stat, steel, x, 4.78, front + 0.23, 3.99, 2.02, 0.18);
  label("BARRACKS", x, 4.48, front + 0.34, 3.86, 0.81);
  label("B – 09", x, 5.32, front + 0.34, 2, 0.74, "#283b43", "#ded8b9");
  shadow(x, front, w + 3, 4);
  return buildSafe(scene, stat, block);
}

function buildSafe(scene, stat, block) {
  const { x, y, z } = safeSpot;
  const frame = group(stat, x, y, z),
    bars = group(scene, x, y, z);
  block(x, z, 1.78, 1.24, y + 1.9, y);
  placeProp(frame, "safe", "Frame");
  for (const s of [-1, 1])
    box(bars, yellow, s * 0.39, 0.32, 0.14, 0.62, 0.27, 0.55, 0.04);
  const door = group(scene, x - 0.76, y + 0.95, z + 0.59);
  placeProp(door, "safe", "Door");
  const lamp = box(door, flat(0xffcb49), 1.2, 0.32, 0.16, 0.22, 0.085, 0.05);
  return { door, lamp, bars };
}
