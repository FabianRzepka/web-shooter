import { finish } from "./surfaces.js";
import { box, cyl, rod, group, pi } from "./art.js";
import { locations, warehouses } from "./locations.js";
import { lumber, waterTank } from "./sector.js";

// Static props share the existing world batches, ground shadows and collision list.
export function outskirts(stat, { block, shadow, label }) {
  const steel = 0x304656,
    enamel = 0x397886,
    cream = 0xead8ae,
    safety = 0xeaa542;
  const [x, z] = waterTank;
  const tank = group(stat, x, 0, z);
  const pole = (a, b, r = 0.075, color = steel) =>
    rod(tank, color, a, b, r, r, 8);
  shadow(x, z, 11, 10, 0.5);
  for (const a of [-2, 2])
    for (const b of [-2, 2]) {
      box(tank, 0x848786, a, 0.34, b, 0.88, 0.68, 0.88, 0.055).userData.finish =
        finish.concrete;
      box(tank, steel, a, 3.8, b, 0.32, 7.2, 0.32);
      block(x + a, z + b, 0.76, 0.76, 7.4);
      for (const h of [0.84, 1.22, 5.8])
        box(tank, safety, a, h, b, 0.333, 0.18, 0.333);
      pole([a, 2.45, b], [-a, 6.85, b]);
      pole([a, 2.45, b], [a, 6.85, -b]);
    }
  cyl(tank, steel, 0, 7.05, 0, 3.35, 3.35, 0.3, 32);
  cyl(tank, enamel, 0, 9.21, 0, 2.82, 2.82, 4.1, 64);
  cyl(tank, cream, 0, 9.34, 0, 2.85, 2.85, 1.3, 64);
  for (const h of [7.28, 8.52, 10.15, 11.19])
    cyl(tank, steel, 0, h, 0, 2.92, 2.92, 0.1, 64);
  cyl(tank, 0xa04d33, 0, 11.77, 0, 0.62, 3.18, 1.1, 64);
  cyl(tank, steel, 0, 12.41, 0, 0.45, 0.45, 0.35, 16);
  for (let i = 0; i < 24; i++) {
    const point = (k, h) => [
      Math.cos((k * pi) / 12) * 3.24,
      h,
      Math.sin((k * pi) / 12) * 3.24,
    ];
    pole(point(i, 7.1), point(i, 8.16), 0.036);
    pole(point(i, 8.16), point(i + 1, 8.16), 0.04, safety);
    pole(point(i, 7.66), point(i + 1, 7.66), 0.024);
  }
  block(x, z, 6.6, 6.6, 12.48, 6.88);
  pole([0, 0.05, 0], [0, 7, 0], 0.46, enamel);
  block(x, z, 0.94, 0.94, 7.1);
  for (const h of [0.28, 1.5, 4.7, 6.46])
    cyl(tank, steel, 0, h, 0, 0.54, 0.54, 0.16, 14);
  label("H2O", x, 9.38, z + 2.89, 2.7, 0.96, "#e8d9b8", "#274351");
  // A worn red fascia and a cross identify the field clinic from the road.
  const [clinicX, clinicZ, clinicW, clinicD] = warehouses[0],
    front = clinicZ + clinicD / 2 + 0.45;
  label("CLINIC", clinicX, 5.3, front + 0.1, 3.6, 1.1, "#1f5b53", "#f5efdc");
  for (const s of [-1, 1]) {
    const X = clinicX + s * (clinicW / 4 + 1);
    box(stat, 0xa34030, X, 2.39, front, 2.06, 2.21, 0.13, 0.04);
    for (const [w, h] of [
      [1.45, 0.49],
      [0.49, 1.46],
    ])
      box(stat, cream, X, 2.39, front + 0.08, w, h, 0.06);
  }
  function timber(u, v, n) {
    const logs = group(stat, u, 0, v);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n - i; j++) {
        const X = (j - (n - i - 1) * 0.5) * 0.51,
          Y = 0.26 + i * 0.444;
        const length = 4.5 + 0.34 * Math.sin(i * 8 + j * 4 + u);
        const log = cyl(logs, 0x704732, X, Y, 0, 0.25, 0.25, length, 16);
        log.rotation.x = pi / 2;
        log.userData.finish = finish.boards;
        for (const s of [-1, 1]) {
          cyl(
            logs,
            0xd3a164,
            X,
            Y,
            (s * length) / 2,
            0.207,
            0.207,
            0.025,
            16,
          ).rotation.x = pi / 2;
          cyl(
            logs,
            0xba8147,
            X,
            Y,
            s * (length / 2 + 0.014),
            0.113,
            0.113,
            0.016,
            16,
          ).rotation.x = pi / 2;
        }
      }
    block(u, v, n * 0.51, 4.6, n * 0.45, 0, "wood");
    shadow(u, v, n * 0.87, 6.1);
  }
  lumber.forEach((pile) => timber(...pile));
  // A tall board in the colour of the location faces everyone who arrives.
  for (const { name, color, signs } of locations)
    for (const [u, v, yaw] of signs) {
      const post = group(stat, u, 0, v),
        c = Math.round(Math.cos(yaw)),
        n = Math.round(Math.sin(yaw));
      post.rotation.y = yaw;
      for (const s of [-1, 1]) {
        box(post, steel, s * 1.9, 2.05, 0, 0.2, 4.1, 0.2);
        for (const h of [0.55, 1.05, 1.55])
          box(post, h === 1.05 ? cream : color, s * 1.9, h, 0, 0.24, 0.5, 0.24);
        block(u + s * 1.9 * c, v - s * 1.9 * n, 0.24, 0.24, 4.1);
      }
      box(post, steel, 0, 3.15, 0, 4.4, 1.5, 0.14);
      box(post, color, 0, 4, 0, 4.4, 0.22, 0.24);
      box(post, color, 0, 2.3, 0, 4.4, 0.22, 0.24);
      block(u, v, c ? 4.4 : 0.24, c ? 0.24 : 4.4, 4.1, 2.2);
      const board = label(
        name,
        u + n * 0.08,
        3.15,
        v + c * 0.08,
        3.58,
        1.36,
        "#" + color.toString(16).padStart(6, "0"),
        "#fff4d8",
      );
      board.rotation.y = yaw;
    }
}
