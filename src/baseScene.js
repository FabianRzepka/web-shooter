// The bunker behind the Base tab, seen from above at an angle. It is lit and
// graded only when a room, a module or the window changes. Every other frame
// draws one texture.
import * as T from "three";
import { bake, box, cyl, group, rod } from "./art.js";
import { equipment, placeProp } from "./assets/props.js";
import { placeFreight } from "./placeFreight.js";
import { cargo } from "./freight.js";
import { finish } from "./surfaces.js";
import { newBase } from "./base.js";

// Room 1 is the far corner. Each room is one square of a 3 × 2 field.
const size = 5;
const places = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
  [2, 0],
  [2, 1],
];
export const roomCentre = (room) => {
  const [col, row] = places[room - 1];
  return [col * size, 0, row * size];
};
const middle = new T.Vector3(size, 0, size / 2);
const cool = 0x86e8d2,
  warm = 0xffa552;
// Lamp over each module: color and power.
const lampOf = {
  crate: [0xffb45e, 34],
  workshop: [0xffa04a, 34],
  production: [0xd9fff4, 30],
  armor: [0x9fc4ff, 32],
  decoder: [0x58d8ff, 34],
  rig: [0x7dffa8, 30],
};

const lit = (color, power) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) });
const lamps = new Map();
const lamp = (color, power) => {
  const key = color + ":" + power;
  if (!lamps.has(key)) lamps.set(key, lit(color, power));
  return lamps.get(key);
};
function slab(parent, color, code, ...at) {
  const m = box(parent, color, ...at);
  m.userData.finish = code;
  return m;
}
function bright(parent, color, power, ...at) {
  const m = box(parent, lamp(color, power), ...at);
  m.castShadow = m.receiveShadow = false;
  return m;
}
function put(parent, id, x, y, z, turn = 0, scale = 1, tint, variant) {
  const node = group(parent, x, y, z);
  node.rotation.y = turn;
  node.scale.setScalar(scale);
  placeProp(node, id, variant, tint);
  return node;
}

// The hall around the rooms never changes.
function hall(root) {
  const solid = group(root);
  const far = -7.4;
  for (let i = -4; i < 6; i++)
    for (let j = -4; j < 6; j++) {
      const shade = 0x1c2528 + ((i * 7 + j * 13) & 3) * 0x020202;
      slab(solid, shade, finish.concrete, i * 4, -0.2, j * 4, 3.95, 0.2, 3.95);
    }
  slab(solid, 0x0b0f10, 0, 4, -0.33, 4, 60, 0.02, 60);
  // Two tall walls with ribs, a ledge and pipes.
  for (const across of [false, true]) {
    const wall = group(solid);
    if (across) wall.rotation.y = -Math.PI / 2;
    const face = across ? -far : far;
    const at = (color, code, u, y, off, w, h, d) =>
      slab(wall, color, code, u, y, face + (across ? -off : off), w, h, d);
    const side = across ? 1 : 1;
    at(0x233034, finish.concrete, 6 * side, 4, -0.2, 40, 9, 0.4);
    at(0x182225, 0, 6 * side, 0.35, 0.05, 40, 0.7, 0.2);
    for (let i = -4; i < 8; i++) {
      const u = i * 3 + 1;
      at(0x1a2427, finish.concrete, u, 4, 0.2, 0.42, 9, 0.5);
      if (i % 2) at(0x26343a, finish.siding, u + 1.5, 2.1, 0.06, 2.3, 2.7, 0.1);
    }
    for (const [y, r, color] of [
      [4.5, 0.12, 0x6b3a1e],
      [4.9, 0.07, 0x2c3b40],
      [5.12, 0.07, 0x2c3b40],
    ]) {
      const pipe = cyl(wall, color, 6, y, face + (across ? -0.55 : 0.55), r, r, 40, 10);
      pipe.rotation.z = Math.PI / 2;
    }
    for (const u of across ? [-1, 5, 11] : [-3, 3, 9]) {
      at(0x11181a, 0, u, 3.75, 0.42, 1.9, 0.26, 0.24);
      const tube = bright(root, cool, 2.6, 0, 0, 0, 1.7, 0.1, 0.1);
      if (across) {
        tube.position.set(far + 0.6, 3.72, u);
        tube.rotation.y = Math.PI / 2;
      } else tube.position.set(u, 3.72, far + 0.6);
    }
  }
  // Safety stripes frame the rooms.
  const stripe = (x, z, w, d) => slab(solid, 0x8c6a1c, finish.concrete, x, -0.095, z, w, 0.012, d);
  stripe(5, 9.6, 21, 0.13);
  stripe(5, -4.3, 21, 0.13);
  stripe(-4.4, 2.6, 0.13, 21);
  stripe(14.7, 2.6, 0.13, 21);

  const freight = (x, z, color, turn, alongZ = true, y = 0) =>
    placeFreight(solid, { ...cargo(x, z, color, alongZ, false, y - 0.1), angle: turn });
  freight(-6.1, 9.6, 0x8a3c22, 0.05);
  freight(16.4, -4.7, 0x7a3620, -0.05, false);
  put(solid, "humvee", 11.7, -0.1, 11.4, 0.55, 1, 0x7a6135);
  for (const [id, x, z, turn] of [
    ["woodCrate", -4.6, 14.2, 0.3],
    ["woodCrate", -2.7, 12.7, 1.1],
    ["crate", 0.6, 11.4, 0.4],
    ["crate", 6.3, 12.6, 1.4],
    ["woodCrate", -6, 4.6, 0.1],
    ["crate", -6, 2.9, 0],
    ["woodCrate", 6.6, -5.6, 0.1],
    ["woodCrate", 8.1, -5.7, -0.05],
    ["crate", 4.9, -5.6, 1.5],
  ])
    put(solid, id, x, -0.1, z, turn);
  for (let i = 0; i < 3; i++) put(solid, "locker", 10.5 + i * 0.94, -0.1, -6.2);
  bake(solid, 200);
}

const wallColor = 0x55676a,
  trim = 0xd9a92c;
function shell(solid, room, owned) {
  const [col, row] = places[room - 1],
    half = size / 2;
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const shade = room === 1 ? 0x3e5552 : 0x56564c;
      slab(
        solid,
        shade + ((i * 5 + j * 3) % 4) * 0x030303,
        finish.concrete,
        i - 2,
        0,
        j - 2,
        0.965,
        0.12,
        0.965,
      );
    }
  slab(solid, 0x15191a, 0, 0, -0.06, 0, size, 0.08, size);
  const wall = (along, u, side, length, h) => {
    const [x, z, w, d] = along ? [u, side, length, 0.14] : [side, u, 0.14, length];
    slab(solid, wallColor, finish.concrete, x, h / 2, z, w, h, d);
    slab(solid, trim, 0, x, h + 0.025, z, w, 0.05, d + 0.02);
  };
  for (const along of [true, false]) {
    if ((along ? row : col) === 0) wall(along, 0, -half, size, 1.75);
    else {
      // A partition with a doorway.
      wall(along, -1.7, -half, 1.6, 0.85);
      wall(along, 1.7, -half, 1.6, 0.85);
    }
    const next = places.findIndex(
      ([c, r]) => c === col + (along ? 0 : 1) && r === row + (along ? 1 : 0),
    );
    if (next < 0 || next + 1 > owned) {
      const [x, z, w, d] = along ? [0, half, size, 0.12] : [half, 0, 0.12, size];
      slab(solid, 0x20282a, 0, x, 0.09, z, w, 0.18, d);
    }
  }
}

function bench(solid, color, x, z, w, d, turn = 0, h = 0.86) {
  const node = group(solid, x, 0.06, z);
  node.rotation.y = turn;
  slab(node, 0x2a2f30, 0, 0, h / 2, 0, w - 0.12, h - 0.08, d - 0.14);
  slab(node, color, finish.boards, 0, h, 0, w, 0.09, d);
  for (let i = 0; i < 3; i++)
    slab(node, 0x3d4446, 0, (i - 1) * (w / 3.2), h * 0.55, d / 2 - 0.05, w / 3.6, h * 0.5, 0.04);
  const top = group(node, 0, h + 0.045, 0);
  return top;
}
function screen(root, solid, x, y, z, w, h, turn, color = cool) {
  const node = group(solid, x, y, z);
  node.rotation.y = turn;
  slab(node, 0x0e1213, 0, 0, h / 2 + 0.1, 0, w, h, 0.07);
  slab(node, 0x0e1213, 0, 0, 0.05, -0.02, 0.08, 0.12, 0.08);
  slab(node, 0x0e1213, 0, 0, 0.01, 0, w * 0.4, 0.03, 0.22);
  const face = group(root, x, y, z);
  face.rotation.y = turn;
  bright(face, color, 0.62, 0, h / 2 + 0.1, 0.04, w - 0.08, h - 0.08, 0.01);
  for (let i = 0; i < 4; i++)
    bright(face, color, 2.1, -w * (0.12 + 0.03 * (i % 3)), h * 0.32 + i * h * 0.17, 0.05, w * (0.3 + 0.11 * ((i * 2) % 3)), 0.022, 0.01);
}

// Lockers and crates grow with the stash. The desk stands on the right.
function stashRoom(root, solid, { stash }) {
  for (let i = 0; i < Math.min(4, stash + 1); i++)
    put(solid, "locker", -1.95 + i * 0.94, 0.06, -2.02);
  const stack = [
    ["woodCrate", -1.75, 0.06, 0.55, 0.1, 0.92],
    ["crate", -1.75, 0.06, 1.72, 1.6, 0.8],
    ["crate", -1.75, 1.24, 0.5, 0.2, 0.75],
    ["woodCrate", -0.45, 0.06, 0.95, 0.35, 0.72],
    ["crate", -0.4, 0.98, 0.95, 0.8, 0.62],
  ];
  for (const [id, x, y, z, turn, scale] of stack.slice(0, stash))
    put(solid, id, x, y, z, turn, scale);
  const top = bench(solid, 0x4c5f61, 1.75, 0.55, 1.9, 0.8, -Math.PI / 2);
  slab(top, 0x1a2022, 0, 0, 0.02, 0.2, 0.62, 0.03, 0.2);
  screen(root, solid, 1.85, 1, 0.95, 0.78, 0.46, -Math.PI / 2 + 0.25 + Math.PI);
  screen(root, solid, 1.85, 1, 0.1, 0.78, 0.46, -Math.PI / 2 - 0.25 + Math.PI);
  const seat = cyl(solid, 0x20282a, 0.85, 0.5, 0.5, 0.26, 0.26, 0.08, 14);
  seat.userData.finish = 0;
  cyl(solid, 0x30393b, 0.85, 0.27, 0.5, 0.04, 0.04, 0.42, 8);
  slab(solid, 0x20282a, 0, 0.6, 0.82, 0.5, 0.07, 0.5, 0.42);
}

const builders = {
  crate(root, solid) {
    const top = bench(solid, 0x9a6a35, -0.1, -0.35, 2.7, 1.25);
    put(top, "crate", -0.35, 0, 0, 0.12, 0.72);
    slab(top, 0x222a2c, 0, 0.95, 0.14, 0.05, 0.42, 0.28, 0.36);
    bright(root, 0xffd36b, 1.8, 0.85, 1.13, -0.11, 0.3, 0.16, 0.02);
    // A shelf with bins along the wall.
    slab(solid, 0x2c3436, 0, 0, 0.75, -2.2, 3.6, 1.4, 0.4);
    [0xb7502c, 0xc99534, 0x3d7a74, 0xb7502c, 0x7b8587, 0xc99534].forEach((color, i) => {
      slab(solid, color, 0, -1.45 + i * 0.58, 1.58, -2.18, 0.46, 0.26, 0.36);
      slab(solid, 0x151a1b, 0, -1.45 + i * 0.58, 1.03, -1.99, 0.46, 0.22, 0.03);
    });
    put(solid, "woodCrate", 1.7, 0.06, 1.55, 0.2, 0.68);
    put(solid, "crate", -1.75, 0.06, 1.5, 1.2, 0.72);
  },
  workshop(root, solid) {
    const top = bench(solid, 0x8a5a30, 0, -0.5, 3.2, 1.1);
    for (let i = 0; i < 3; i++)
      rod(top, 0x596468, [-1.3, 0.05, -0.25 + i * 0.16], [-0.1 + i * 0.12, 0.05, -0.25 + i * 0.16], 0.035);
    slab(top, 0xb4512b, 0, 1.05, 0.17, 0, 0.5, 0.34, 0.42);
    slab(top, 0x2d3638, 0, 0.45, 0.13, 0.25, 0.3, 0.26, 0.2);
    slab(top, 0x7d8a8e, 0, 0.45, 0.3, 0.25, 0.42, 0.08, 0.26);
    // Pillar drill.
    slab(solid, 0x2c4b50, 0, 1.8, 0.16, 1.3, 0.7, 0.2, 0.7);
    cyl(solid, 0x8a979b, 1.8, 0.95, 1.15, 0.07, 0.07, 1.5, 10);
    slab(solid, 0x3a6b70, 0, 1.8, 1.6, 1.3, 0.42, 0.5, 0.75);
    cyl(solid, 0xb6c1c4, 1.8, 1.18, 1.52, 0.03, 0.05, 0.4, 8);
    slab(solid, 0x50605f, 0, 1.8, 0.8, 1.45, 0.6, 0.06, 0.5);
    // Tool board on the partition.
    slab(solid, 0x37291c, finish.boards, 0, 0.95, -2.3, 3.4, 1.1, 0.08);
    for (let i = 0; i < 8; i++)
      slab(solid, i % 3 ? 0x9aa7aa : 0xb4512b, 0, -1.4 + i * 0.4, 1.05, -2.22, 0.07, 0.34 + 0.1 * (i % 3), 0.05);
    put(solid, "crate", -1.7, 0.06, 1.55, 0.5, 0.75);
    bright(root, warm, 2.4, 0, 1.47, -2.2, 2.2, 0.05, 0.07);
  },
  production(root, solid) {
    // White counter with medicine on one side, the press on the other.
    const top = bench(solid, 0xc9d3d0, -1.2, -0.9, 2, 0.9);
    [0xd1584a, 0xe6ece9, 0xe0bd4c, 0x5bb59b, 0xd1584a].forEach((color, i) => {
      cyl(top, color, -0.72 + i * 0.34, 0.14, 0.02 + 0.12 * (i % 2), 0.09, 0.09, 0.28, 12);
      cyl(top, 0xf0f3f1, -0.72 + i * 0.34, 0.31, 0.02 + 0.12 * (i % 2), 0.06, 0.06, 0.07, 10);
    });
    put(solid, "medical", -1.6, 0.06, 1.35, 0.5, 0.85);
    slab(solid, 0x3c4a4d, 0, 1.35, 0.5, -0.7, 1.35, 0.9, 1.2);
    slab(solid, 0x2a3537, 0, 1.35, 1.35, -1.05, 1.1, 0.8, 0.45);
    const hopper = cyl(solid, 0xc08a34, 1.35, 1.98, -1.05, 0.44, 0.16, 0.5, 14);
    hopper.userData.finish = 0;
    slab(solid, 0x8c9a9e, 0, 1.35, 1.0, -0.45, 0.5, 0.1, 0.5);
    for (let i = 0; i < 4; i++)
      slab(solid, 0x1c2324, 0, 0.95 + i * 0.26, 0.24, 1.3, 0.17, 0.36, 0.42);
    slab(solid, 0x5d4a2c, finish.wood, 1.35, 0.1, 1.3, 1.25, 0.08, 0.8);
    bright(root, 0x7dffd4, 2.2, 1.35, 1.42, -0.81, 0.5, 0.14, 0.02);
    bright(root, 0xffffff, 1.9, -1.2, 1.5, -2.36, 1.9, 0.06, 0.06);
    slab(solid, 0xd8dfdd, 0, -1.2, 0.95, -2.25, 2, 0.95, 0.24);
    slab(solid, 0xc14a3e, 0, -1.2, 0.98, -2.12, 0.44, 0.13, 0.02);
    slab(solid, 0xc14a3e, 0, -1.2, 0.98, -2.12, 0.13, 0.44, 0.02);
  },
  armor(root, solid) {
    // Real vests and helmets on their stands.
    [["vest", "heavyHelmet", -1.35], ["lightVest", "helmet", 0.1]].forEach(([vest, helmet, x]) => {
      cyl(solid, 0x2a3234, x, 0.1, -1.35, 0.36, 0.36, 0.08, 16);
      cyl(solid, 0x59666a, x, 0.75, -1.35, 0.05, 0.05, 1.3, 8);
      slab(solid, 0x1b2122, 0, x, 1.16, -1.35, 0.42, 0.52, 0.22);
      for (const [id, y] of [[vest, 1.15], [helmet, 1.68]]) {
        const node = group(root, x, y, -1.35);
        node.rotation.y = Math.PI + 0.5;
        const part = equipment(node, id);
        node.updateWorldMatrix(true, true);
        const middle = new T.Box3().setFromObject(part).getCenter(new T.Vector3());
        part.position.sub(node.worldToLocal(middle));
        node.traverse((o) => (o.castShadow = o.receiveShadow = true));
      }
    });
    const top = bench(solid, 0x5a6d7a, 0.2, 1.15, 2.4, 0.95);
    slab(top, 0x7f8d92, 0, -0.55, 0.05, 0, 0.6, 0.08, 0.5);
    slab(top, 0x3c5a78, 0, 0.45, 0.06, 0.05, 0.55, 0.1, 0.42);
    slab(solid, 0x36464f, 0, 1.75, 0.95, -1.6, 0.9, 1.8, 0.9);
    slab(solid, 0x1c2529, 0, 1.75, 1.2, -1.12, 0.62, 0.7, 0.05);
    bright(root, 0xff8a3c, 2.6, 1.75, 1.2, -1.09, 0.5, 0.5, 0.02);
    bright(root, 0x9fc4ff, 1.9, -0.6, 1.62, -2.36, 2.6, 0.06, 0.06);
  },
  decoder(root, solid) {
    for (const x of [-1.6, -0.6]) {
      slab(solid, 0x1d2629, 0, x, 0.98, -1.75, 0.9, 1.85, 0.8);
      for (let i = 0; i < 6; i++) {
        slab(solid, 0x344246, 0, x, 0.36 + i * 0.27, -1.33, 0.78, 0.2, 0.04);
        for (let j = 0; j < 4; j++)
          if ((i * 3 + j * 5) % 4)
            bright(root, j % 3 ? 0x4fd6ff : 0xffc24a, 3, x - 0.28 + j * 0.1, 0.36 + i * 0.27, -1.3, 0.05, 0.05, 0.02);
      }
    }
    const top = bench(solid, 0x3a4e55, 0.95, 0.1, 1.3, 2, 0);
    slab(top, 0x222c2f, 0, 0, 0.13, 0.1, 0.8, 0.26, 0.9);
    slab(top, 0x0f1415, 0, 0, 0.27, 0.1, 0.55, 0.03, 0.5);
    // The key card under the reader.
    bright(root, 0xffcc32, 1.5, 0.95, 1.26, 0.2, 0.34, 0.02, 0.22);
    rod(top, 0x8a979b, [0.25, 0.26, -0.15], [0.05, 0.62, 0.1], 0.03);
    bright(root, 0x4fd6ff, 3, 0.99, 1.6, 0.21, 0.1, 0.1, 0.1);
    screen(root, solid, 1.05, 0.98, -0.72, 0.95, 0.55, 0.1, 0x4fd6ff);
    for (let i = 0; i < 3; i++)
      rod(solid, 0x0e1213, [-1 + i * 0.12, 0.1, -1.3], [0.5, 0.1, -0.5 + i * 0.12], 0.03);
    put(solid, "crate", -1.55, 0.06, 1.5, 0.3, 0.7);
  },
  rig(root, solid, { cards }) {
    // Two frames. Every installed card fills and lights two columns.
    for (const z of [-1.6, 0.35]) {
      for (const x of [-1.7, 1.7]) slab(solid, 0x59666a, 0, x, 0.86, z, 0.07, 1.6, 0.6);
      for (const y of [0.3, 0.95, 1.6]) slab(solid, 0x59666a, 0, 0, y, z, 3.4, 0.05, 0.6);
      for (const y of [0.6, 1.25])
        for (let i = 0; i < 6; i++) {
          const x = -1.35 + i * 0.54;
          if (i >= cards * 2) continue;
          slab(solid, 0x182022, 0, x, y, z, 0.42, 0.46, 0.5);
          const fan = cyl(solid, 0x39474b, x, y, z + 0.26, 0.16, 0.16, 0.03, 16);
          fan.rotation.x = Math.PI / 2;
          bright(root, (i + y * 4) % 3 < 1 ? 0xffcc32 : 0x6dff9f, 2.6, x, y - 0.2, z + 0.26, 0.3, 0.035, 0.02);
        }
    }
    slab(solid, 0x2b3a34, 0, 1.75, 0.55, 1.7, 0.8, 1, 0.7);
    bright(root, 0x6dff9f, 1.4, 1.75, 0.8, 2.06, 0.5, 0.26, 0.02);
    for (let i = 0; i < 4; i++)
      rod(solid, 0x0e1213, [-1.4 + i * 0.2, 0.1, 0.7], [1.4, 0.1, 1.5 + i * 0.1], 0.035);
  },
};
function emptyRoom(root, solid) {
  put(solid, "woodCrate", -1.6, 0.06, -1.55, 0.2, 0.7);
  slab(solid, 0x5d4a2c, finish.wood, 0.9, 0.12, 0.7, 1.5, 0.1, 1.1);
  slab(solid, 0x5d4a2c, finish.wood, 0.9, 0.24, 0.7, 1.5, 0.06, 1.1);
}
function lot(solid, room, next) {
  const half = size / 2 - 0.12;
  slab(solid, next ? 0x262a22 : 0x14191b, finish.concrete, 0, -0.085, 0, size - 0.2, 0.03, size - 0.2);
  if (!next) return;
  for (const x of [-half, half])
    for (const z of [-half, half]) {
      slab(solid, 0x1c2324, 0, x, 0, z, 0.3, 0.16, 0.3);
      slab(solid, trim, 0, x, 0.36, z, 0.12, 0.7, 0.12);
    }
}

const plate = `varying vec2 at; void main(){at=uv; gl_Position=vec4(position.xy,0.,1.);}`;
const glowing = `uniform sampler2D frame; uniform float aspect; varying vec2 at;
  void main(){
    vec3 sum=vec3(0.);
    for(int i=0;i<48;i++){
      float a=float(i)*2.39996, r=sqrt((float(i)+.5)/48.);
      vec2 d=vec2(cos(a)/aspect,sin(a))*r;
      sum+=max(vec3(0.),min(textureLod(frame,at+d*.045,2.).rgb,vec3(6.))-.6)*(1.-r*.85);
      sum+=max(vec3(0.),min(textureLod(frame,at+d*.2,4.).rgb,vec3(6.))-.35)*(1.-r)*.55;
    }
    gl_FragColor=vec4(sum/48.,1.);
  }`;
const developed = `uniform sampler2D frame, glow; varying vec2 at;
  void main(){
    vec3 color=texture2D(frame,at).rgb+texture2D(glow,at).rgb*.9;
    color=clamp(color*(2.51*color+.03)/(color*(2.43*color+.59)+.14),0.,1.);
    float luma=dot(color,vec3(.2126,.7152,.0722));
    color=mix(color*vec3(.82,1.04,1.02),color,smoothstep(.02,.42,luma));
    gl_FragColor=vec4(pow(color,vec3(1./2.2)),1.);
  }`;
const shown = `uniform sampler2D steady; uniform float time; varying vec2 at;
  float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
    vec3 color=texture2D(steady,at).rgb;
    vec2 q=at*vec2(3.,2.)+vec2(time*.018,-time*.007);
    float haze=.6*noise(q+noise(q*1.7))+.4*noise(q*2.3-time*.011);
    color*=.93+.15*haze;
    color+=vec3(.006,.014,.013)*haze;
    vec2 v=(at-vec2(.47,.52))*vec2(1.,.95);
    color*=mix(1.,.3,smoothstep(.12,.62,dot(v,v)*1.75));
    color+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.014;
    gl_FragColor=vec4(max(color,0.),1.);
  }`;

export function baseScene(renderer) {
  const scene = new T.Scene(),
    root = group(scene);
  scene.background = new T.Color(0x020404);
  hall(root);
  // Every light exists from the start, so rooms never recompile a shader.
  const lights = places.map((_, i) => {
    const light = new T.PointLight(cool, 0, 8, 1.5);
    const [x, , z] = roomCentre(i + 1);
    light.position.set(x + 0.2, 3.1, z + 0.5);
    root.add(light);
    return light;
  });
  const spot = (color, power, from, to, angle, shadow) => {
    const light = new T.SpotLight(color, power, 0, angle, 0.8, 1.2);
    light.position.set(...from);
    light.target.position.set(...to);
    if (shadow) {
      light.castShadow = true;
      light.shadow.mapSize.set(2048, 2048);
      light.shadow.normalBias = 0.04;
      light.shadow.camera.near = 2;
      light.shadow.camera.far = 40;
      light.shadow.radius = 2;
    }
    root.add(light, light.target);
  };
  spot(0xb9f0e2, 46, [-2, 15, 9], [4.6, 0, 2.4], 0.62, true);
  spot(warm, 60, [15, 9, 13], [10.5, 0, 9], 0.7, true);
  spot(warm, 34, [-7, 8, 13], [-5, 0, 9.5], 0.75, false);
  spot(warm, 40, [18, 8, -1], [15.5, 0, -4], 0.7, false);
  for (const [x, z] of [[-6, -1], [-6, 9], [3, -6], [11, -6]]) {
    const wash = new T.PointLight(cool, 15, 11, 1.5);
    wash.position.set(x, 3.4, z);
    root.add(wash);
  }
  root.add(new T.HemisphereLight(0x7fb5aa, 0x101a18, 0.34));

  let content = null;
  function furnish(base) {
    if (content) {
      content.removeFromParent();
      content.traverse((o) => o.isMesh && o.material.vertexColors && o.geometry.dispose());
    }
    content = group(root);
    places.forEach((_, i) => {
      const room = i + 1,
        at = roomCentre(room),
        id = base.modules[room - 2];
      const holder = group(content, ...at),
        solid = group(holder);
      const light = lights[i];
      light.intensity = 0;
      if (room > base.rooms) lot(solid, room, room === base.rooms + 1);
      else {
        shell(solid, room, base.rooms);
        if (room === 1) stashRoom(holder, solid, base);
        else (builders[id] ?? emptyRoom)(holder, solid, base);
        const [color, power] = room === 1 ? [cool, 24] : (lampOf[id] ?? [0xbfd8d2, 13]);
        light.color.setHex(color);
        light.intensity = power;
      }
      bake(solid, 200);
    });
  }

  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 90);
  const aim = new T.Vector3(1, 0.86, 1).normalize();
  // `x` is the middle of the free part of the view, `y` the same from the top.
  function frame(target, height, aspect, x = 0.5, y = 0.5) {
    camera.position.copy(target).addScaledVector(aim, 40);
    camera.lookAt(target);
    camera.top = y * height;
    camera.bottom = camera.top - height;
    camera.left = -x * aspect * height;
    camera.right = camera.left + aspect * height;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  const shader = (fragmentShader, uniforms) =>
    new T.ShaderMaterial({
      uniforms,
      fragmentShader,
      vertexShader: plate,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
  const develop = shader(developed, {
    frame: { value: null },
    glow: { value: null },
    aspect: { value: 1 },
  });
  const shine = shader(glowing, develop.uniforms);
  const steady = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const show = shader(shown, { steady: { value: steady.texture }, time: { value: 0 } });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), show),
    ortho = new T.OrthographicCamera();
  quad.frustumCulled = false;
  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, ortho);
    renderer.setRenderTarget(null);
  }
  function expose(target, w, h) {
    const raw = new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      samples: Math.min(4, renderer.capabilities.maxSamples),
    });
    const glow = new T.WebGLRenderTarget(w >> 2 || 1, h >> 2 || 1, {
      type: T.HalfFloatType,
      depthBuffer: false,
    });
    const shadows = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(raw);
    renderer.render(scene, camera);
    renderer.shadowMap.enabled = shadows;
    target.setSize(w, h);
    develop.uniforms.frame.value = raw.texture;
    develop.uniforms.aspect.value = w / h;
    pass(shine, glow);
    develop.uniforms.glow.value = glow.texture;
    pass(develop, target);
    develop.uniforms.glow.value = null;
    glow.dispose();
    raw.dispose();
  }

  const buffer = new T.Vector2(),
    point = new T.Vector3();
  let built = null;
  const build = (base) => {
    const key = JSON.stringify([base.rooms, base.stash, base.modules, base.cards]);
    if (key !== built) furnish(base);
    built = key;
  };
  return {
    // Light the rooms for this window. Afterwards `project` gives positions.
    prepare(base, view) {
      build(base);
      renderer.getDrawingBufferSize(buffer);
      const scale = Math.min(1, 1440 / buffer.y);
      frame(middle, view.height, view.aspect, view.x, view.y);
      expose(steady, Math.max(1, Math.round(buffer.x * scale)), Math.max(1, Math.round(buffer.y * scale)));
    },
    draw(seconds, still) {
      show.uniforms.time.value = still ? 0 : seconds % 3600;
      pass(show, null);
    },
    // Share of the window, from the top left corner.
    project(x, y, z) {
      point.set(x, y, z).project(camera);
      return [(point.x + 1) / 2, (1 - point.y) / 2];
    },
    // Picture of a module or a stash size for the unlock lists and the shop.
    picture(kind, id, w, h) {
      const base = newBase();
      const place = Math.min(Object.keys(builders).indexOf(id) + 2, base.modules.length + 1);
      if (kind === "module") {
        base.rooms = place;
        base.cards = 3;
        base.modules[place - 2] = id;
      } else base.stash = +id;
      build(base);
      const [x, , z] = roomCentre(kind === "module" ? place : 1);
      frame(new T.Vector3(x, 0.55, z), 5.4, w / h);
      const target = new T.WebGLRenderTarget(w, h, { depthBuffer: false });
      expose(target, w, h);
      const bytes = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, bytes);
      target.dispose();
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const pixels = new Uint8ClampedArray(bytes.length);
      for (let row = 0; row < h; row++)
        pixels.set(bytes.subarray((h - 1 - row) * w * 4, (h - row) * w * 4), row * w * 4);
      canvas.getContext("2d").putImageData(new ImageData(pixels, w, h), 0, 0);
      return canvas.toDataURL();
    },
  };
}
