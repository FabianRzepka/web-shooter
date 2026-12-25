import { deliveries, cargoWalls, sandbagStack } from "./freight.js";
import { placeFreight } from "./placeFreight.js";
import { placeProp } from "./assets/props.js";
import { box, cyl, flat, group, pi, rod } from "./art.js";
import { finish } from "./surfaces.js";
import {
  barricades,
  sandbags,
  vehicles,
  fence,
  gates,
  breach,
  tents,
  cabins,
} from "./sector.js";

const iron = 0x323838,
  rust = 0x794635,
  canvas = 0x585f42,
  paint = 0xbcb297;
const signs = ["NORTH MILITARY BASE", "GATE  02"];

export function battlefield(scene, stat, { block, label, shadow, containers }) {
  for (const delivery of deliveries) {
    placeFreight(stat, delivery);
    for (const { x, z, w, d, h, y, surface } of cargoWalls(delivery))
      block(x, z, w, d, h, y, surface);
  }
  for (const place of sandbags) {
    const { item, walls } = sandbagStack(...place);
    placeFreight(stat, item);
    for (const { x, z, w, d, h, y, surface, angle } of walls)
      block(x, z, w, d, h, y, surface, angle);
  }
  // Separate low firing cover from full-height vision blockers.
  for (const [x, z, w, d, h] of barricades) {
    const wall = group(stat, x, 0, z),
      length = Math.max(w, d);
    if (w < d) wall.rotation.y = pi / 2;
    block(x, z, w, d, h, 0, "stone");
    box(wall, 0x84827a, 0, h / 2, 0, length, h, 0.5, 0.055).userData.finish =
      finish.concrete;
    box(
      wall,
      0x5c5b55,
      0,
      0.21,
      0,
      length + 0.12,
      0.42,
      0.76,
      0.055,
    ).userData.finish = finish.concrete;
    for (const s of [-1, 1]) {
      box(wall, rust, s * (length / 2 - 0.18), h / 2, 0, 0.11, h + 0.04, 0.53);
      for (const y of [0.55, h - 0.18])
        box(wall, 0x42413a, s * length * 0.35, y, 0, 0.085, 0.085, 0.51);
    }
    for (let i = 0; i < 5; i++) {
      const n = Math.sin(i * 17 + x + z);
      box(
        wall,
        0x625e55,
        n * length * 0.34,
        h - 0.12,
        0,
        0.038,
        0.23 + n * 0.19,
        0.505,
      );
    }
    shadow(x, z, w + 1.6, d + 1.6);
  }
  for (const [i, [x, z]] of vehicles.entries()) {
    placeProp(group(stat, x, 0, z), "humvee", "Model", i % 2 ? 0x655a49 : 0x50583f);
    shadow(x, z, 4.7, 7.3, 0.7);
    block(x, z, 2.52, 5.04, 1.22);
    block(x, z + 0.22, 2.34, 2.96, 2.13, 1.22);
    const fx = group(scene, x, 0, z + 2.56);
    box(fx, flat(0xc0e1cd), 0, 1.05, 0, 0.29, 0.055, 0.06);
    containers.push({
      x,
      z: z + 2.58,
      type: "trunk",
      h: 1.25,
      fx,
      sparkles: [],
      loot: [],
    });
  }
  for (const [x, z] of cabins) cottage(stat, x, z, block, shadow);
  for (const [x, z, , , name] of tents)
    fieldTent(stat, x, z, name, block, shadow, label);
  for (const [x, z, X, Z] of fence) {
    const len = Math.hypot(X - x, Z - z);
    const section = group(stat, (x + X) / 2, 0, (z + Z) / 2);
    if (x === X) section.rotation.y = pi / 2;
    block(
      (x + X) / 2,
      (z + Z) / 2,
      Math.abs(X - x) + 0.16,
      Math.abs(Z - z) + 0.16,
      3.16,
    );
    const bays = Math.ceil(len / 3.6),
      span = len / bays;
    for (let i = 0; i <= bays; i++) {
      const at = -len / 2 + i * span;
      box(section, iron, at, 1.64, 0, 0.18, 3.28, 0.18);
      box(section, 0x7d7b6f, at, 0.32, 0, 0.39, 0.64, 0.4);
      if (i === bays) break;
      box(
        section,
        i % 3 ? 0x566258 : 0x636454,
        at + span / 2,
        1.25,
        0,
        span,
        2.44,
        0.092,
      ).userData.finish = finish.siding;
      for (let j = 1; j < 10; j++)
        box(
          section,
          j === 2 ? rust : 0x41483e,
          at + (span * j) / 10,
          1.23,
          0,
          0.052,
          2.42,
          0.13,
        );
      for (let k = 0; k < 4; k++) {
        const a = at + (span * (k + 0.5)) / 4;
        for (const s of [-1, 1])
          box(section, iron, a, 2.89, 0, 0.025, 0.21, 0.025).rotation.z =
            s * 0.69;
      }
    }
    for (const y of [0.38, 2.27, 2.67, 2.89, 3.12])
      box(
        section,
        iron,
        0,
        y,
        0,
        len,
        y > 2.5 ? 0.032 : 0.11,
        y > 2.5 ? 0.032 : 0.16,
      );
  }
  // Bent stanchions and fallen sheets frame the western breach.
  for (const s of [-1, 1]) {
    box(
      stat,
      rust,
      breach[0],
      1.02,
      breach[1] + s * 2.35,
      0.15,
      2.43,
      0.17,
    ).rotation.x = -s * 0.53;
    box(
      stat,
      0x515747,
      breach[0],
      0.19,
      breach[1] + s * 2.18,
      2.3,
      0.09,
      1.68,
    ).rotation.x = s * 0.17;
    for (let i = 0; i < 4; i++)
      box(
        stat,
        iron,
        breach[0] - 0.9 + i * 0.6,
        0.24,
        breach[1] + s * 2.18,
        0.065,
        0.08,
        1.7,
      ).rotation.x = s * 0.17;
  }
  for (const [i, [x, z, width]] of gates.entries()) {
    const gate = group(stat, x, 0, z);
    if (i) gate.rotation.y = pi / 2;
    for (const s of [-1, 1]) {
      box(gate, iron, (s * width) / 2, 2.28, 0, 0.37, 4.56, 0.42);
      box(gate, rust, (s * width) / 2, 1.38, 0, 0.42, 0.57, 0.45);
      cyl(gate, 0xb45337, (s * width) / 2, 4.7, 0, 0.12, 0.17, 0.3);
    }
    box(gate, iron, 0, 3.95, 0, width + 0.4, 1.24, 0.34);
    block(x, z, i ? 0.34 : width, i ? width : 0.34, 4.57, 3.33);
    label(
      signs[i],
      x + (i ? 0.19 : 0),
      3.95,
      z + (i ? 0 : 0.19),
      width - 0.48,
      1.08,
      "#343c34",
      "#dbd3bc",
    ).rotation.y = i ? pi / 2 : 0;
  }
}

function fieldTent(stat, x, z, name, block, shadow, label) {
  const g = group(stat, x, 0, z);
  shadow(x, z, 13, 15);
  box(g, 0x524e41, 0, 0.025, 0, 9, 0.05, 11);
  for (const s of [-1, 1]) {
    box(g, canvas, s * 4.5, 1.29, 0, 0.13, 2.58, 11);
    block(x + s * 4.5, z, 0.13, 11, 2.6);
    box(g, canvas, s * 2.25, 3.32, 0, 4.91, 0.13, 11.44).rotation.z = -s * 0.34;
    box(g, canvas, s * 2.96, 1.27, 5.5, 3.08, 2.54, 0.12);
    block(x + s * 2.96, z + 5.5, 3.08, 0.12, 2.54);
    cyl(g, 0x77785a, s * 1.47, 1.3, 5.65, 0.17, 0.17, 2.6);
    for (let j = 0; j <= 5; j++) {
      const Z = -5.58 + j * 2.23;
      rod(g, iron, [0, 4.2, Z], [s * 4.61, 2.57, Z], 0.052);
      rod(g, iron, [s * 4.61, 2.57, Z], [s * 4.61, 0, Z], 0.052);
      if (j % 2 === 0)
        rod(g, paint, [s * 4.5, 2.5, Z], [s * 5.45, 0, Z + 0.5], 0.023);
    }
    for (const Z of [-3, 1]) {
      box(g, 0x71624d, s * 3.23, 0.47, Z, 1.32, 0.94, 2.22).userData.finish =
        finish.boards;
      block(x + s * 3.23, z + Z, 1.32, 2.22, 0.94, 0, "wood");
    }
    for (const Z of [-5.5, 5.5])
      for (let i = 0; i < 16; i++)
        box(
          g,
          canvas,
          s * (i + 0.5) * 0.28,
          2.53 + (16 - i) * 0.05,
          Z,
          0.29,
          (16 - i) * 0.1,
          0.12,
        );
  }
  box(g, canvas, 0, 1.3, -5.5, 9, 2.6, 0.13);
  block(x, z - 5.5, 9, 0.13, 3.9);
  block(x, z, 9, 11, 4.15, 2.53);
  label(
    name,
    x,
    3.07,
    z + 5.65,
    3.44,
    0.73,
    "#33392b",
    "#e2dbc4",
  );
}

function cottage(stat, x, z, block, shadow) {
  const g = group(stat, x, 0, z),
    boards = x < 0 ? 0x756052 : 0x686f63;
  shadow(x, z, 14, 12);
  function wall(X, Z, w, d, h) {
    box(g, boards, X, h / 2, Z, w, h, d).userData.finish = finish.boards;
    block(x + X, z + Z, w, d, h, 0, "wood");
  }
  wall(0, -4, 10, 0.22, 3.2);
  box(g, 0x63564b, 0, 0.03, 0, 10, 0.06, 8).userData.finish = finish.wood;
  for (const s of [-1, 1]) {
    wall(s * 5, 0, 0.23, 8, 3.2);
    wall(s * 3.14, 4, 3.72, 0.2, 3.2);
    box(g, iron, s * 3.1, 1.89, 4.13, 2.06, 1.56, 0.09);
    for (let i = -1; i <= 1; i++)
      box(
        g,
        i ? 0x8c795e : 0x53463c,
        s * 3.1,
        1.89 + i * 0.47,
        4.21,
        2.46,
        0.24,
        0.11,
      ).rotation.z = s * (i * 0.14 + 0.17);
    for (const X of [1.32, 4.92])
      box(g, 0x443b34, X * s, 1.6, 4.18, 0.18, 3.23, 0.23);
    for (let i = 0; i < 13; i++) {
      if (s === 1 && (i === 2 || i === 3)) continue;
      box(
        g,
        i % 4 ? 0x504840 : 0x634337,
        s * 2.65,
        4.12,
        -4.5 + i * 0.75,
        5.84,
        0.15,
        0.75,
      ).rotation.z = -s * 0.36;
    }
    for (const Z of [-4, 4])
      for (let j = 0; j < 14; j++)
        box(
          g,
          boards,
          s * (j + 0.5) * 0.36,
          3.08 + (14 - j) * 0.067,
          Z,
          0.36,
          (14 - j) * 0.135,
          0.16,
        );
    box(g, 0x463d35, s * 2.59, 4.12, 4.8, 5.87, 0.21, 0.22).rotation.z =
      -s * 0.36;
    box(g, boards, s * 3.8, 0.57, -1, 1.65, 1.14, 2.4).userData.finish =
      finish.wood;
    block(x + s * 3.8, z - 1, 1.65, 2.4, 1.14, 0, "wood");
  }
  block(x, z, 10, 8, 5.12, 3.18);
  box(g, boards, 0, 2.93, 4, 2.64, 0.54, 0.23);
  block(x, z + 4, 2.64, 0.23, 3.2, 2.66, "wood");
  box(g, 0x6a483d, -3.3, 4.29, -1.3, 0.82, 3, 0.84).userData.finish =
    finish.concrete;
  box(g, iron, -3.3, 5.81, -1.3, 0.97, 0.2, 1);
  box(g, rust, -1.7, 1.28, 4.53, 0.15, 2.51, 1.72).rotation.y = -0.42;
}
