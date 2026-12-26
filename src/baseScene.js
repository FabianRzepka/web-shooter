// The bunker behind the Base tab, seen from above at an angle. It is lit and
// graded only when a room, a module or the window changes. Every other frame
// draws one texture. The marks of the chosen floors are a second, small picture
// that knows what stands in front of them.
import * as T from "three";
import { bake, box, cyl, group, rod } from "./art.js";
import { equipment, placeProp } from "./assets/props.js";
import { placeFreight } from "./placeFreight.js";
import { cargo } from "./freight.js";
import { finish } from "./surfaces.js";
import { fuelTime } from "./generator.js";
import { newBase, stashLevels } from "./base.js";
import { droneStash } from "./drone.js";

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
// The floor of a room around its centre: left, right, back and front edge. The
// first room is larger, because the stash, the generator and the computer share it.
export const floorOf = (room) => (room === 1 ? [-4.5, 2.5, -3.5, 2.5] : [-2.5, 2.5, -2.5, 2.5]);
export const spots = {
  stash: [-4.3, -1.75, -1.55, 2.3],
  generator: [-4.3, -1.75, -3.3, -1.75],
  computer: [-0.85, 2.25, -3.3, -1.05],
  // In front of the rooms.
  drone: [2.7, 5.9, 7.62, 9.95],
  gym: [-2.35, 1.9, 7.6, 9.55],
};
// Where a decoration will stand: a piece of floor like in spots, or of the wall
// as left, right, bottom and top edge. `at` is the place of its label.
export const lots = {
  neon: { wall: [4.05, 7.15, 2.3, 3.8], at: [5.6, 3.05, -6.8] },
  gym: { area: spots.gym, at: [-0.2, 0, 8.6] },
  bike: { area: [12.65, 15, 3.25, 5.95], at: [13.6, 0, 4.6] },
  statue: { area: [12.5, 14.7, -0.7, 1.5], at: [13.6, 0, 0.4] },
};
const middle = new T.Vector3(size - 0.4, 0, size / 2 - 0.4);
// How the bunker looks at every base level, see `look` of stashLevels. `light`
// scales the lamps of the rooms, `tube`, `wash` and `front` light the hall, `edge`
// is what the dark corners of the picture leave of it. The paint of a room does
// not belong here, it follows its module.
const styles = [
  { light: 0.62, bulb: 0xffb066, tube: 0.5, wash: 5 },
  { light: 0.88, tube: 1.5, wash: 11 },
  { light: 1, tube: 3, wash: 29, lines: 0xc79a2a },
  { light: 1, tube: 2.4, wash: 14, front: 17, edge: 0.65, lines: 0xc79a2a, clean: true },
  { light: 1, tube: 2.4, wash: 14, front: 17, edge: 0.65, lines: 0xe0a52c, clean: true, gold: true },
];
let look = 1,
  style = styles[look];
// Every module has its own color, and its level shows how much of the room wears
// it: raw concrete, then bands and a painted floor, then whole walls with gold.
const tones = {
  first: { band: 0x2f6a63, floor: 0x46605a, wall: 0x4a8a80, deep: 0x3b6a62, strip: 0x7dffe0 },
  crate: { band: 0xa07c2a, floor: 0x5f5638, wall: 0xb8923c, deep: 0x75632c, strip: 0xffd36b },
  workshop: { band: 0x96502a, floor: 0x5f483a, wall: 0xb0643a, deep: 0x74482f, strip: 0xff9d5a },
  production: { band: 0x3f8f98, floor: 0x465c60, wall: 0x7cc0c4, deep: 0x3d7078, strip: 0x9df4ff },
  armor: { band: 0x3f659a, floor: 0x434f60, wall: 0x5f8ac4, deep: 0x38537a, strip: 0x8fbaff },
  rig: { band: 0x3d8a4c, floor: 0x425a46, wall: 0x5aa868, deep: 0x356a42, strip: 0x7dff9a },
};
const raw = { wall: 0x6a6d68, trim: 0x3a4041, floor: 0x55564f };
// 1 to 3. The first room has no module, so its paint follows the base level.
const stepOf = (base, room) => {
  const id = base.modules[room - 2];
  return room === 1
    ? [1, 2, 2, 3, 3][base.stash - 1]
    : id === "rig"
      ? Math.max(1, base.cards)
      : (base.levels[id] ?? 1);
};
function paintOf(base, room) {
  const step = stepOf(base, room),
    tone = tones[room === 1 ? "first" : base.modules[room - 2]];
  if (step < 2 || !tone) return { ...raw, step: 1 };
  return step === 2
    ? { wall: 0x8b9691, trim: 0x9c7d2c, floor: tone.floor, band: tone.band, step }
    : { wall: tone.wall, trim: 0xd6a02e, floor: tone.deep, band: tone.band, strip: tone.strip, step };
}
const cool = 0x86e8d2,
  warm = 0xffa552;
// Lamp over each module: color and power.
const lampOf = {
  crate: [0xffd9a8, 15],
  workshop: [0xffcf9a, 15],
  production: [0xe4f6f0, 14],
  armor: [0xcfdfff, 14],
  rig: [0xc2f2d2, 13],
};

const lit = (color, power) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) });
const pane = new T.MeshBasicMaterial({ color: 0xbfe8e0, transparent: true, opacity: 0.09, depthWrite: false });
// Middle of the case with the golden rifle.
const trophyAt = [8.25, -5.75];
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

// The hall around the rooms changes with the base level only.
function hall(parent) {
  const root = group(parent),
    solid = group(root),
    { tube: power, lines, clean, gold } = style;
  const far = -7.4;
  // The light at the front reaches further, so the renewed floor does too.
  const reach = clean ? 10 : 6;
  for (let i = -4; i < reach; i++)
    for (let j = -4; j < reach; j++) {
      // Even epoxy without joints. Canvas is the finish without rust or cracks.
      if (clean) {
        slab(solid, 0x626f7c, finish.canvas, i * 4, -0.2, j * 4, 4, 0.2, 4);
        continue;
      }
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
    at(clean ? 0x2f4045 : 0x233034, finish.concrete, 6 * side, 4, -0.2, 40, 9, 0.4);
    at(clean ? 0x25343a : 0x182225, 0, 6 * side, 0.35, 0.05, 40, 0.7, 0.2);
    if (gold) at(0xb98f2e, 0, 6 * side, 0.74, 0.08, 40, 0.07, 0.2);
    for (let i = -4; i < 8; i++) {
      const u = i * 3 + 1;
      at(clean ? 0x2a383d : 0x1a2427, finish.concrete, u, 4, 0.2, 0.42, 9, 0.5);
      // Worn siding here and there, later a whole row of clean light panels.
      if (clean) at(0x7b8a90, finish.canvas, u + 1.5, 2.05, 0.06, 2.44, 2.3, 0.1);
      else if (i % 2) at(0x26343a, finish.siding, u + 1.5, 2.1, 0.06, 2.3, 2.7, 0.1);
    }
    // A line of light along the upper edge of the panels, the ribs divide it.
    if (clean) {
      const [x, z, w, d] = across ? [far + 0.12, 6, 0.05, 40] : [6, far + 0.12, 40, 0.05];
      bright(root, cool, 1.1, x, 3.24, z, w, 0.06, d);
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
      const tube = bright(root, cool, power, 0, 0, 0, 1.7, 0.1, 0.1);
      if (across) {
        tube.position.set(far + 0.6, 3.72, u);
        tube.rotation.y = Math.PI / 2;
      } else tube.position.set(u, 3.72, far + 0.6);
    }
  }
  // Safety stripes frame the rooms.
  const stripe = (x, z, w, d) => slab(solid, lines ?? 0x5e4a1c, lines ? 0 : finish.concrete, x, -0.095, z, w, 0.012, d);
  stripe(5, 9.6, 21, 0.13);
  stripe(5, -4.5, 21, 0.13);
  stripe(-5.3, 2.6, 0.13, 21);
  stripe(14.7, 2.6, 0.13, 21);
  // Fresh paint adds a second line and hatched corners.
  if (lines) {
    stripe(5, 10, 21.8, 0.07);
    stripe(5, -4.9, 21.8, 0.07);
    stripe(-5.7, 2.6, 0.07, 21.8);
    stripe(15.1, 2.6, 0.07, 21.8);
    for (let i = 0; i < 12; i++) {
      const dash = slab(solid, lines, 0, 7.6 + i * 0.42, -0.094, 10.45, 0.13, 0.012, 0.7);
      dash.rotation.y = -0.6;
    }
  }
  // The last level frames the rooms with a line of light.
  if (gold)
    for (const [x, z, w, d] of [[4.6, 7.62, 14.4, 0.05], [12.62, 2.5, 0.05, 10.2]])
      bright(root, 0xffc24a, 0.9, x, -0.08, z, w, 0.03, d);

  const freight = (x, z, color, turn, alongZ = true, y = 0) =>
    placeFreight(solid, { ...cargo(x, z, color, alongZ, false, y - 0.1), angle: turn });
  freight(-6.1, 9.6, 0x8a3c22, 0.05);
  if (!gold) freight(16.4, -4.7, 0x7a3620, -0.05, false);
  put(solid, "humvee", 11.7, -0.1, 11.4, 0.55, 1, 0x7a6135);
  // The renewed hall is tidy: nothing loose in front of the rooms or by the left wall.
  const loose = [
    ["woodCrate", -4.6, 14.2, 0.3],
    ["woodCrate", -2.7, 12.7, 1.1],
    ["crate", 0.6, 11.4, 0.4],
    ["crate", 6.3, 12.6, 1.4],
    ["woodCrate", -6, 4.6, 0.1],
    ["crate", -6, 2.9, 0],
  ];
  for (const [id, x, z, turn] of [
    ...(clean ? [] : loose),
    ...(gold ? [] : [["woodCrate", 6.6, -5.6, 0.1], ["woodCrate", 8.1, -5.7, -0.05], ["crate", 4.9, -5.6, 1.5]]),
  ])
    put(solid, id, x, -0.1, z, turn);
  for (let i = 0; i < 3; i++) put(solid, "locker", 10.5 + i * 0.94, -0.1, -6.2);
  if (gold) trophies(root, solid, far);
  bake(solid, 200);
  return root;
}
// The golden rifle of the outpost under glass, and banners on the walls.
function trophies(root, solid, far) {
  const trim = 0xb98f2e,
    [x, z] = trophyAt;
  slab(solid, 0x232b2d, 0, x, -0.02, z, 3.3, 0.16, 1.45);
  slab(solid, trim, 0, x, 0.07, z, 3.34, 0.03, 1.49);
  slab(solid, 0x1c2426, 0, x, 0.42, z, 3.1, 0.7, 1.25);
  slab(solid, trim, 0, x, 0.79, z, 3.2, 0.06, 1.35);
  // Dark cloth, so the gold on it stands out.
  slab(solid, 0x10262b, 0, x, 0.83, z, 2.96, 0.03, 1.11);
  bright(root, 0xffd98a, 1, x, 0.3, z + 0.635, 2.8, 0.04, 0.02);
  // Posts and rails hold the glass.
  for (const dx of [-1.52, 1.52])
    for (const dz of [-0.59, 0.59]) slab(solid, trim, 0, x + dx, 1.52, z + dz, 0.05, 1.42, 0.05);
  for (const dz of [-0.59, 0.59]) slab(solid, trim, 0, x, 2.24, z + dz, 3.09, 0.05, 0.05);
  for (const dx of [-1.52, 1.52]) slab(solid, trim, 0, x + dx, 2.24, z, 0.05, 0.05, 1.23);
  const glass = box(root, pane, x, 1.52, z, 3, 1.4, 1.14);
  glass.castShadow = glass.receiveShadow = false;
  const gun = group(solid, x - 0.12, 1.6, z);
  gun.scale.setScalar(2);
  gun.rotation.x = -0.35;
  const gold = (...at) => slab(gun, 0xe0a52c, 0, ...at);
  gold(0, 0, 0, 0.62, 0.15, 0.08);
  gold(0.52, 0.02, 0, 0.5, 0.05, 0.05);
  gold(0.38, 0.02, 0, 0.26, 0.1, 0.09);
  gold(-0.48, -0.03, 0, 0.36, 0.16, 0.07);
  gold(0.12, -0.17, 0, 0.12, 0.24, 0.06).rotation.z = 0.2;
  gold(-0.18, -0.14, 0, 0.09, 0.18, 0.06).rotation.z = -0.25;
  slab(gun, 0x8a6418, 0, 0, 0.12, 0, 0.26, 0.07, 0.06);
  for (const dx of [-0.6, 0.6]) slab(solid, 0x59666a, 0, x + dx, 1.05, z, 0.06, 0.5, 0.06);
  // Between the ribs, away from the tubes and the place of the neon sign.
  const banner = (u, across) => {
    const at = (color, y, w, h, off) =>
      across ? slab(solid, color, 0, far + off, y, u, 0.03, h, w) : slab(solid, color, 0, u, y, far + off, w, h, 0.03);
    at(trim, 3.55, 1.5, 0.08, 0.24);
    at(0x9b3424, 2.35, 1.3, 2.3, 0.25);
    at(0xe0b040, 2.55, 0.6, 0.6, 0.275);
    at(0x9b3424, 2.55, 0.28, 0.28, 0.3);
    at(0xe0b040, 1.4, 1.3, 0.12, 0.275);
  };
  banner(-0.5, false);
  banner(11.5, false);
  banner(2.5, true);
  banner(8.5, true);
}

function shell(root, solid, room, owned, paint) {
  const [col, row] = places[room - 1],
    [left, right, back, front] = floorOf(room),
    wide = right - left,
    deep = front - back;
  for (let i = 0; i < wide; i++)
    for (let j = 0; j < deep; j++) {
      // Raw concrete is patchy, painted floors are even.
      const patch = ((i * 5 + j * 3) % 4) * 0x030303 + (paint.step > 1 ? 0 : ((i * 7 + j * 11) % 5) * 0x030302);
      slab(
        solid,
        paint.floor + patch,
        finish.concrete,
        left + 0.5 + i,
        0,
        back + 0.5 + j,
        0.965,
        0.12,
        0.965,
      );
    }
  slab(solid, 0x15191a, 0, (left + right) / 2, -0.06, (back + front) / 2, wide, 0.08, deep);
  // A golden line around the floor of the last level.
  if (paint.step > 2) {
    const inset = 0.2;
    for (const z of [back + inset, front - inset])
      slab(solid, paint.trim, 0, (left + right) / 2, 0.062, z, wide - inset * 2, 0.012, 0.07);
    for (const x of [left + inset, right - inset])
      slab(solid, paint.trim, 0, x, 0.062, (back + front) / 2, 0.07, 0.012, deep - inset * 2);
  }
  const wall = (along, u, side, length, h) => {
    const at = (color, code, y, tall, thick, off = 0) => {
      const [x, z, w, d] = along ? [u, side + off, length, thick] : [side + off, u, thick, length];
      slab(solid, color, code, x, y, z, w, tall, d);
    };
    at(paint.wall, finish.concrete, h / 2, h, 0.14);
    if (paint.band) at(paint.band, 0, Math.min(h * 0.28, 0.45), Math.min(h * 0.56, 0.9), 0.17);
    at(paint.trim, 0, h + 0.025, 0.05, 0.16);
    if (paint.strip) {
      const y = Math.min(h * 0.56, 0.9) + 0.05,
        [x, z, w, d] = along ? [u, side + 0.09, length - 0.1, 0.03] : [side + 0.09, u, 0.03, length - 0.1];
      bright(root, paint.strip, 1.1, x, y, z, w, 0.045, d);
    }
    // Cables run along the high walls once somebody has laid them.
    if (look && h > 1) {
      at(0x2a3235, 0, 1.6, 0.09, 0.08, 0.1);
      at(0x8c5426, 0, 1.51, 0.03, 0.03, 0.1);
    }
  };
  // A bare bulb at first, a proper lamp later.
  const lampOn = (along, u, side) => {
    const [x, z] = along ? [u, side + 0.16] : [side + 0.16, u];
    if (!look) {
      slab(solid, 0x1c2122, 0, x, 1.46, z, 0.1, 0.1, 0.1);
      bright(root, style.bulb, 1.5, x, 1.36, z, 0.1, 0.12, 0.1);
    } else {
      slab(solid, 0x1c2122, 0, x, 1.42, z, along ? 1.3 : 0.12, 0.12, along ? 0.12 : 1.3);
      bright(root, 0xeaf6f1, 1.05, x, 1.35, z, along ? 1.2 : 0.09, 0.04, along ? 0.09 : 1.2);
    }
  };
  const high = room === 1 ? 1.95 : 1.75;
  for (const along of [true, false]) {
    const side = along ? back : left,
      [from, to] = along ? [left, right] : [back, front];
    if ((along ? row : col) === 0) {
      wall(along, (from + to) / 2, side, to - from, high);
      if (room !== 1 || along) lampOn(along, room === 1 ? -1.35 : 0, side);
    } else {
      // A partition with a doorway.
      wall(along, -1.7, side, 1.6, 0.85);
      wall(along, 1.7, side, 1.6, 0.85);
    }
    const next = places.findIndex(
      ([c, r]) => c === col + (along ? 0 : 1) && r === row + (along ? 1 : 0),
    );
    const kerb = (a, b) => {
      const mid = (a + b) / 2,
        [x, z, w, d] = along ? [mid, front, b - a, 0.12] : [right, mid, 0.12, b - a];
      slab(solid, 0x20282a, 0, x, 0.09, z, w, 0.18, d);
    };
    if (next < 0 || next + 1 > owned) kerb(from, to);
    else if (from < -2.5) kerb(from, -2.5);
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
  bright(face, color, 0.4, 0, h / 2 + 0.1, 0.04, w - 0.08, h - 0.08, 0.01);
  for (let i = 0; i < 4; i++)
    bright(face, color, 1.2, -w * (0.12 + 0.03 * (i % 3)), h * 0.32 + i * h * 0.17, 0.05, w * (0.3 + 0.11 * ((i * 2) % 3)), 0.022, 0.01);
}

// Lockers and crates along the left wall grow with the stash.
function stashSpot(solid, { stash }) {
  for (let i = 0; i < Math.min(4, stash + 1); i++)
    put(solid, "locker", -4.02, 0.06, -1.05 + i * 0.94, Math.PI / 2);
  const stack = [
    ["woodCrate", -2.6, 0.06, 1.55, 0.1, 0.8],
    ["crate", -2.55, 0.06, 0.3, 1.6, 0.72],
    ["crate", -2.6, 1.08, 1.5, 0.2, 0.68],
    ["woodCrate", -2.6, 0.06, -0.85, 0.05, 0.62],
    ["crate", -2.55, 0.86, 0.3, 1.45, 0.62],
  ];
  for (const [id, x, y, z, turn, scale] of stack.slice(0, stash)) put(solid, id, x, y, z, turn, scale);
}
// An engine on a frame, its exhaust up the wall and one canister per hour of fuel.
function generatorSpot(root, solid, { fuel }) {
  const x = -3.2,
    z = -2.75,
    on = fuel > 0;
  for (const dz of [-0.36, 0.36]) slab(solid, 0x1d2325, 0, x, 0.13, z + dz, 1.7, 0.1, 0.1);
  for (const dx of [-0.8, 0.8])
    for (const dz of [-0.36, 0.36]) slab(solid, 0x1d2325, 0, x + dx, 0.6, z + dz, 0.07, 1, 0.07);
  for (const dz of [-0.36, 0.36]) slab(solid, 0x1d2325, 0, x, 1.1, z + dz, 1.67, 0.07, 0.07);
  slab(solid, 0xa8662a, 0, x - 0.36, 0.52, z, 0.8, 0.62, 0.62);
  slab(solid, 0x8a5120, 0, x - 0.36, 0.95, z, 0.84, 0.24, 0.66);
  const block = cyl(solid, 0x5a666a, x + 0.42, 0.5, z, 0.27, 0.27, 0.62, 16);
  block.rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) slab(solid, 0x79868a, 0, x + 0.2 + i * 0.12, 0.5, z, 0.03, 0.62, 0.6);
  rod(solid, 0x6d4a34, [x + 0.45, 0.75, z - 0.2], [x + 0.45, 1.9, z - 0.55], 0.06);
  slab(solid, 0x14191a, 0, x - 0.36, 0.55, z + 0.32, 0.5, 0.34, 0.03);
  bright(root, on ? 0x6dff9f : 0xff6a4a, on ? 1.5 : 0.7, x - 0.5, 0.62, z + 0.345, 0.1, 0.1, 0.02);
  if (on) bright(root, 0xffcf6a, 1.1, x - 0.25, 0.55, z + 0.345, 0.2, 0.05, 0.02);
  for (let i = 0; i < Math.ceil(fuel / fuelTime); i++) {
    const at = x + 1.15,
      side = z - 0.3 + i * 0.36;
    slab(solid, 0xa83d27, 0, at, 0.32, side, 0.42, 0.5, 0.22);
    slab(solid, 0x7d2b1b, 0, at, 0.61, side, 0.2, 0.06, 0.08);
  }
}
function computerSpot(root, solid) {
  const top = bench(solid, 0x4c5f61, 0.8, -2.85, 2.4, 0.85);
  slab(top, 0x1a2022, 0, 0, 0.02, 0.22, 0.66, 0.03, 0.2);
  screen(root, solid, 0.36, 1, -2.95, 0.82, 0.48, 0.2);
  screen(root, solid, 1.24, 1, -2.95, 0.82, 0.48, -0.2);
  slab(solid, 0x252c2e, 0, 1.72, 0.32, -2.05, 0.26, 0.52, 0.5);
  const seat = cyl(solid, 0x20282a, 0.7, 0.5, -1.75, 0.26, 0.26, 0.08, 14);
  seat.userData.finish = 0;
  cyl(solid, 0x30393b, 0.7, 0.27, -1.75, 0.04, 0.04, 0.42, 8);
  slab(solid, 0x20282a, 0, 0.7, 0.82, -1.5, 0.5, 0.5, 0.07);
}
const builders = {
  crate(root, solid) {
    const top = bench(solid, 0x9a6a35, -0.1, -0.35, 2.7, 1.25);
    put(top, "crate", -0.35, 0, 0, 0.12, 0.72);
    slab(top, 0x222a2c, 0, 0.95, 0.14, 0.05, 0.42, 0.28, 0.36);
    bright(root, 0xffd36b, 0.9, 0.85, 1.13, -0.11, 0.3, 0.16, 0.02);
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
    bright(root, warm, 1.2, 0, 1.47, -2.2, 2.2, 0.05, 0.07);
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
    bright(root, 0x7dffd4, 1.1, 1.35, 1.42, -0.81, 0.5, 0.14, 0.02);
    bright(root, 0xffffff, 0.95, -1.2, 1.5, -2.36, 1.9, 0.06, 0.06);
    slab(solid, 0xd8dfdd, 0, -1.2, 0.95, -2.25, 2, 0.95, 0.24);
    slab(solid, 0x2f9e63, 0, -1.2, 0.98, -2.12, 0.44, 0.13, 0.02);
    slab(solid, 0x2f9e63, 0, -1.2, 0.98, -2.12, 0.13, 0.44, 0.02);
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
    bright(root, 0xff8a3c, 1.3, 1.75, 1.2, -1.09, 0.5, 0.5, 0.02);
    bright(root, 0x9fc4ff, 0.95, -0.6, 1.62, -2.36, 2.6, 0.06, 0.06);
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
          bright(root, (i + y * 4) % 3 < 1 ? 0xffcc32 : 0x6dff9f, 1.3, x, y - 0.2, z + 0.26, 0.3, 0.035, 0.02);
        }
    }
    slab(solid, 0x2b3a34, 0, 1.75, 0.55, 1.7, 0.8, 1, 0.7);
    bright(root, 0x6dff9f, 0.7, 1.75, 0.8, 2.06, 0.5, 0.26, 0.02);
    for (let i = 0; i < 4; i++)
      rod(solid, 0x0e1213, [-1.4 + i * 0.2, 0.1, 0.7], [1.4, 0.1, 1.5 + i * 0.1], 0.035);
  },
};
// Decorations stand in the hall around the rooms. `lamp` lights the piece.
// The bar lies on the rack and moves during a set, so it is baked on its own. A
// better condition loads it with more plates. The man under it only shows up then.
const benchX = 0.95,
  rack = [1.12, -0.4],
  top = [1.24, 0],
  chest = [0.88, 0.04];
let gymBar = null;
function barbell(root, condition) {
  const bar = group(root, benchX, ...rack),
    half = Math.max(0.9, 0.8 + 0.1 * condition);
  rod(bar, 0xb6c1c4, [-half, 0, 0], [half, 0, 0], 0.025);
  for (let i = 0; i <= condition; i++)
    for (const side of [-1, 1]) {
      const r = i > 1 ? 0.22 : 0.26;
      const disc = cyl(bar, i > 1 ? 0x9b3424 : 0x15191a, side * (0.65 + i * 0.1), 0, 0, r, r, 0.07, 18);
      disc.rotation.z = Math.PI / 2;
    }
  bake(bar, 200);
  const man = group(root),
    body = group(man),
    [skin, shirt, cloth, boot] = [0xb98a6a, 0x3f6a62, 0x3a4234, 0x1b2022];
  slab(body, shirt, 0, benchX, 0.64, 0.06, 0.38, 0.2, 0.5);
  slab(body, cloth, 0, benchX, 0.62, 0.4, 0.34, 0.18, 0.24);
  slab(body, skin, 0, benchX, 0.62, -0.23, 0.12, 0.12, 0.12);
  slab(body, skin, 0, benchX, 0.64, -0.36, 0.18, 0.2, 0.22);
  slab(body, 0x2a1f18, 0, benchX, 0.63, -0.45, 0.19, 0.18, 0.07);
  for (const side of [-1, 1]) {
    rod(body, cloth, [benchX + side * 0.1, 0.62, 0.45], [benchX + side * 0.24, 0.6, 0.86], 0.08);
    rod(body, cloth, [benchX + side * 0.24, 0.6, 0.86], [benchX + side * 0.26, 0.12, 0.9], 0.065);
    slab(body, boot, 0, benchX + side * 0.26, 0.07, 0.96, 0.12, 0.12, 0.28);
  }
  bake(body, 200);
  // Upper arm, forearm and glove of both sides, one unit long until they are posed.
  const arms = [-1, 1].map((side) => ({
    side,
    upper: cyl(man, shirt, 0, 0, 0, 0.055, 0.06, 1, 10),
    fore: cyl(man, skin, 0, 0, 0, 0.045, 0.05, 1, 10),
    hand: slab(man, boot, 0, 0, 0, 0, 0.1, 0.1, 0.1),
  }));
  for (const holder of [bar, man]) holder.traverse((o) => (o.castShadow = false));
  gymBar = { bar, man, arms };
  poseBar(0, 0, 0);
}
const between = new T.Vector3(),
  straight = new T.Vector3(0, 1, 0);
function reach(limb, from, to) {
  between.subVectors(to, from);
  limb.scale.y = between.length();
  limb.quaternion.setFromUnitVectors(straight, between.normalize());
  limb.position.addVectors(from, to).multiplyScalar(0.5);
}
// `taken` leads the bar from the rack over the chest and down to it, `lift` presses
// it up again.
function poseBar(taken, lift, shake) {
  if (!gymBar) return;
  const { bar, man, arms } = gymBar,
    mix = (a, b, t) => a + (b - a) * t,
    low = [0, 1].map((i) => mix(chest[i], top[i], lift)),
    [y, z] = [0, 1].map((i) =>
      taken < 0.5 ? mix(rack[i], top[i], taken * 2) : mix(top[i], low[i], taken * 2 - 1),
    );
  bar.position.set(benchX, y, z);
  bar.rotation.z = shake * 0.03;
  man.visible = taken > 0;
  const length = 0.31;
  for (const { side, upper, fore, hand } of arms) {
    const shoulder = new T.Vector3(benchX + side * 0.21, 0.67, -0.1),
      grip = new T.Vector3(benchX + side * 0.33, y + side * 0.33 * Math.sin(bar.rotation.z), z);
    const way = grip.clone().sub(shoulder),
      bend = Math.sqrt(Math.max(0, length ** 2 - way.lengthSq() / 4));
    // The elbow points outwards and down, square to the line of the arm.
    const out = new T.Vector3(side, -0.6, 0);
    way.normalize();
    out.addScaledVector(way, -out.dot(way)).normalize();
    const elbow = shoulder.clone().add(grip).multiplyScalar(0.5).addScaledVector(out, bend);
    reach(upper, shoulder, elbow);
    reach(fore, elbow, grip);
    hand.position.copy(grip);
  }
}
const statuePart = (node, ...at) => slab(node, 0xe0a52c, 0, ...at);
const pieces = {
  neon: {
    at: [5.6, 0, -6.85],
    turn: 0,
    tall: 3,
    lamp: [0xff6a3c, 16],
    build(root, solid) {
      slab(solid, 0x12181a, 0, 0, 3.05, 0, 3.1, 1.5, 0.12);
      for (const y of [2.28, 3.82]) slab(solid, 0x8c6a1c, 0, 0, y, 0.02, 3.2, 0.06, 0.14);
      const bar = (x, y, w, h, color = 0xff5a2a) => bright(root, color, 2.4, x, y, 0.1, w, h, 0.05);
      // 07 in tubes.
      bar(-0.55, 3.6, 0.72, 0.08);
      bar(-0.55, 2.5, 0.72, 0.08);
      bar(-0.91, 3.05, 0.08, 1.18);
      bar(-0.19, 3.05, 0.08, 1.18);
      bar(0.5, 3.6, 0.8, 0.08);
      bar(0.86, 3.05, 0.08, 1.18);
    },
  },
  gym: {
    at: [-0.4, -0.1, 8.55],
    turn: 0,
    tall: 1.1,
    lamp: [0xffd9a8, 7],
    build(root, solid, { condition = 1, gym: { level } }) {
      slab(solid, level > 2 ? 0x2b2f3a : 0x20302f, 0, 0, 0.015, 0, 3.6, 0.03, 1.7);
      // Level 2: a stand with three more dumbbells.
      if (level > 1) {
        for (const x of [-1.6, -0.75]) slab(solid, 0x59666a, 0, x, 0.24, 0.42, 0.06, 0.48, 0.34);
        slab(solid, 0x30393b, 0, -1.175, 0.47, 0.42, 0.95, 0.04, 0.36);
        for (const x of [-1.45, -1.175, -0.9]) {
          rod(solid, 0xb6c1c4, [x, 0.57, 0.3], [x, 0.57, 0.54], 0.022);
          for (const z of [0.29, 0.55]) slab(solid, 0x9b3424, 0, x, 0.57, z, 0.15, 0.15, 0.09);
        }
      }
      // Level 3: a mat with a painted edge and two kettlebells.
      if (level > 2) {
        for (const z of [-0.82, 0.82]) slab(solid, 0xb98f2e, 0, 0, 0.032, z, 3.6, 0.012, 0.06);
        for (const x of [-1.77, 1.77]) slab(solid, 0xb98f2e, 0, x, 0.032, 0, 0.06, 0.012, 1.7);
        for (const [x, z, r] of [[1.42, 0.28, 0.13], [1.44, 0.6, 0.1]]) {
          cyl(solid, r > 0.12 ? 0x15191a : 0x9b3424, x, 0.03 + r, z, r * 0.8, r, r * 2, 14);
          for (const dx of [-0.06, 0.06]) rod(solid, 0x8a979b, [x + dx, r * 2, z], [x + dx, r * 2 + 0.12, z], 0.016);
          rod(solid, 0x8a979b, [x - 0.07, r * 2 + 0.12, z], [x + 0.07, r * 2 + 0.12, z], 0.018);
        }
      }
      // Level 4: gold on the frame, the bench and the bag, and light along the mat.
      if (level > 3) {
        slab(solid, 0xd6a02e, 0, -1, 2.16, -0.35, 1.3, 0.05, 0.12);
        for (const x of [-1.55, -0.45]) slab(solid, 0xd6a02e, 0, x, 0.08, -0.35, 0.16, 0.12, 0.16);
        for (const x of [0.5, 1.4]) slab(solid, 0xd6a02e, 0, x, 0.08, -0.4, 0.14, 0.12, 0.14);
        slab(solid, 0xd6a02e, 0, 0.95, 0.42, 0.1, 0.38, 0.03, 1.27);
        cyl(solid, 0xd6a02e, -1, 1.28, -0.35, 0.206, 0.206, 0.05, 16);
        bright(root, 0xffc24a, 1.1, 0, 0.03, 0.88, 3.6, 0.035, 0.03);
        bright(root, 0xffc24a, 1.1, 1.83, 0.03, 0, 0.03, 0.035, 1.75);
      }
      // A frame with the bag.
      for (const x of [-1.55, -0.45]) slab(solid, 0x59666a, 0, x, 1.05, -0.35, 0.08, 2.1, 0.08);
      slab(solid, 0x59666a, 0, -1, 2.1, -0.35, 1.2, 0.08, 0.08);
      rod(solid, 0x8a979b, [-1, 2.08, -0.35], [-1, 1.8, -0.35], 0.02);
      cyl(solid, 0x9b3424, -1, 1.28, -0.35, 0.2, 0.2, 1.02, 16);
      cyl(solid, 0x1c2324, -1, 1.62, -0.35, 0.205, 0.205, 0.1, 16);
      cyl(solid, 0x1c2324, -1, 0.94, -0.35, 0.205, 0.205, 0.1, 16);
      // The bench with its bar.
      slab(solid, 0x20282a, 0, 0.95, 0.24, 0.1, 0.12, 0.42, 1);
      slab(solid, 0x9b3424, 0, 0.95, 0.48, 0.1, 0.36, 0.09, 1.25);
      for (const x of [0.5, 1.4]) slab(solid, 0x59666a, 0, x, 0.55, -0.4, 0.07, 1.1, 0.07);
      barbell(root, condition);
      for (const z of [0.3, 0.6]) {
        rod(solid, 0x8a979b, [-0.3, 0.13, z], [0.1, 0.13, z], 0.025);
        for (const x of [-0.32, 0.12]) slab(solid, 0x15191a, 0, x, 0.13, z, 0.13, 0.2, 0.2);
      }
    },
  },
  bike: {
    at: [13.6, -0.1, 4.6],
    turn: 1.2,
    tall: 0.6,
    lamp: [0xffe0b8, 9],
    build(root, solid) {
      cyl(solid, 0x232b2d, 0, 0.05, 0, 1.35, 1.35, 0.1, 32);
      const rim = cyl(solid, 0x8c6a1c, 0, 0.075, 0, 1.38, 1.38, 0.03, 32);
      rim.userData.finish = 0;
      const wheel = (x) => {
        for (const [color, r, w] of [[0x101415, 0.34, 0.16], [0x8a979b, 0.22, 0.17], [0x1b2122, 0.17, 0.175], [0xb98f2e, 0.06, 0.2]]) {
          const disc = cyl(solid, color, x, 0.44, 0, r, r, w, 24);
          disc.rotation.x = Math.PI / 2;
        }
      };
      wheel(-0.72);
      wheel(0.76);
      const part = (color, x, y, w, h, d, tilt = 0) => {
        const m = slab(solid, color, 0, x, y, 0, w, h, d);
        m.rotation.z = tilt;
        return m;
      };
      part(0x4c585c, 0.02, 0.5, 0.52, 0.36, 0.3);
      for (let i = 0; i < 4; i++) part(0x7a878c, 0.06, 0.62 + i * 0.05, 0.3, 0.022, 0.32);
      part(0x9b3424, 0.16, 0.92, 0.56, 0.24, 0.26, 0.08);
      part(0xb98f2e, 0.16, 0.93, 0.5, 0.035, 0.27, 0.08);
      part(0x15191a, -0.38, 0.87, 0.6, 0.11, 0.24, -0.08);
      part(0x9b3424, -0.72, 0.86, 0.36, 0.06, 0.2, -0.3);
      part(0x9b3424, 0.76, 0.82, 0.4, 0.04, 0.18);
      for (const z of [-0.1, 0.1]) {
        rod(solid, 0xb6c1c4, [0.76, 0.44, z], [0.5, 1.12, z], 0.03);
        rod(solid, 0x59666a, [-0.72, 0.44, z], [-0.15, 0.5, z], 0.03);
        rod(solid, 0x59666a, [-0.72, 0.44, z], [-0.42, 0.84, z], 0.022);
      }
      rod(solid, 0x20282a, [0.42, 1.16, -0.34], [0.42, 1.16, 0.34], 0.022);
      rod(solid, 0xa9b4b7, [0.1, 0.36, 0.2], [-0.95, 0.46, 0.2], 0.05);
      const lampShell = cyl(solid, 0x20282a, 0.62, 1.03, 0, 0.11, 0.09, 0.14, 16);
      lampShell.rotation.z = Math.PI / 2;
      bright(root, 0xfff0cf, 1.8, 0.7, 1.03, 0, 0.02, 0.14, 0.14);
      bright(root, 0xff3a2a, 1.2, -0.91, 0.92, 0, 0.02, 0.05, 0.14);
    },
  },
  statue: {
    at: [13.6, -0.1, 0.4],
    turn: 0.78,
    tall: 1.2,
    lamp: [0xfff0d0, 7],
    build(root, solid) {
      slab(solid, 0x232b2d, 0, 0, 0.14, 0, 1.6, 0.28, 1.6);
      slab(solid, 0x1a2123, 0, 0, 0.45, 0, 1.2, 0.36, 1.2);
      slab(solid, 0xb98f2e, 0, 0, 0.65, 0, 1.28, 0.05, 1.28);
      slab(solid, 0xb98f2e, 0, 0, 0.45, 0.61, 0.7, 0.16, 0.02);
      bright(root, 0xffd98a, 1, 0, 0.3, 0.81, 1.3, 0.025, 0.02);
      const man = group(solid, 0, 0.67, 0);
      for (const side of [-1, 1]) {
        statuePart(man, side * 0.14, 0.05, 0.05, 0.17, 0.1, 0.32);
        statuePart(man, side * 0.13, 0.32, 0, 0.17, 0.5, 0.2);
        statuePart(man, side * 0.115, 0.74, 0, 0.2, 0.42, 0.23);
        statuePart(man, side * 0.13, 0.52, 0.11, 0.15, 0.13, 0.05);
      }
      statuePart(man, 0, 0.98, 0, 0.42, 0.14, 0.25);
      statuePart(man, 0, 1.28, 0, 0.44, 0.5, 0.25);
      statuePart(man, 0, 1.28, 0.15, 0.36, 0.4, 0.08);
      for (const x of [-0.11, 0, 0.11]) statuePart(man, x, 1.16, 0.21, 0.09, 0.16, 0.06);
      statuePart(man, 0, 1.3, -0.2, 0.34, 0.44, 0.16);
      statuePart(man, 0, 1.58, 0, 0.13, 0.1, 0.13);
      statuePart(man, 0, 1.71, 0.01, 0.2, 0.22, 0.22);
      statuePart(man, 0, 1.82, 0, 0.27, 0.14, 0.3);
      statuePart(man, 0, 1.77, 0.15, 0.24, 0.06, 0.06);
      for (const side of [-1, 1]) statuePart(man, side * 0.28, 1.45, 0, 0.16, 0.2, 0.2);
      const limb = (a, b) => rod(man, 0xe0a52c, a, b, 0.065);
      limb([-0.29, 1.42, 0], [-0.36, 1.12, 0.08]);
      limb([-0.36, 1.12, 0.08], [-0.12, 1.06, 0.32]);
      limb([0.29, 1.42, 0], [0.38, 1.16, 0.1]);
      limb([0.38, 1.16, 0.1], [0.2, 1.26, 0.34]);
      const gun = group(man, 0.04, 1.17, 0.36);
      gun.rotation.z = 0.5;
      const steel = (...at) => slab(gun, 0xc98d1c, 0, ...at);
      steel(0, 0, 0, 0.42, 0.11, 0.07);
      steel(0.38, 0.02, 0, 0.4, 0.045, 0.045);
      steel(-0.31, -0.03, 0, 0.24, 0.12, 0.06);
      steel(0.07, -0.13, 0, 0.08, 0.17, 0.05);
      steel(0, 0.085, 0, 0.15, 0.05, 0.05);
    },
  },
};
// The light of the pad tells from afar what the drone does.
const padLight = {
  ready: [0x6dff9f, 13],
  charging: [0xffa030, 11],
  loaded: [0xffd34a, 18],
  flying: [0x86e8d2, 5],
};
// The drone itself around its own middle: `body` gets baked, `shine` glows.
function droneParts(body, shine, color) {
  slab(body, 0xd2d8d4, 0, 0, 0, 0, 0.5, 0.2, 0.72);
  slab(body, 0x2a3336, 0, 0, 0.13, -0.04, 0.36, 0.09, 0.46);
  slab(body, 0xc9682c, 0, 0, 0.02, 0.3, 0.52, 0.08, 0.1);
  slab(body, 0x15191a, 0, 0, -0.04, 0.4, 0.2, 0.14, 0.12);
  bright(shine, color, 1.6, 0, -0.04, 0.465, 0.1, 0.07, 0.01);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      rod(body, 0x59666a, [x * 0.2, 0.04, z * 0.24], [x * 0.66, 0.1, z * 0.6], 0.035);
      cyl(body, 0x20282a, x * 0.66, 0.13, z * 0.6, 0.07, 0.08, 0.16, 12);
      cyl(body, 0x8a979b, x * 0.66, 0.225, z * 0.6, 0.35, 0.35, 0.012, 24);
      cyl(body, 0x20282a, x * 0.66, 0.235, z * 0.6, 0.06, 0.06, 0.02, 10);
      bright(shine, color, 1.8, x * 0.66, 0.03, z * 0.6, 0.07, 0.04, 0.07);
    }
  for (const x of [-0.27, 0.27]) {
    slab(body, 0x59666a, 0, x, -0.38, 0, 0.04, 0.04, 0.8);
    for (const z of [-0.22, 0.22]) slab(body, 0x59666a, 0, x, -0.22, z, 0.035, 0.32, 0.035);
  }
}
const padAt = [4, -0.1, 8.8];
// The drone on its way out, seconds after the start: the rotors spin up, it rises
// and turns, then it tips forward and leaves over the rooms.
const away = new T.Vector3(3.5, 6.5, -12).normalize();
function flightPose(t) {
  const smooth = (from, to) => {
    const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
    return x * x * (3 - 2 * x);
  };
  const up = smooth(0.6, 1.7),
    gone = Math.max(0, t - 1.6),
    shiver = t < 0.8 ? Math.sin(t * 70) * 0.008 * smooth(0, 0.5) : 0;
  return {
    at: new T.Vector3(...padAt)
      .add(new T.Vector3(shiver, 0.62 + up * 1.5 + Math.sin(t * 5) * 0.04 * up, 0))
      .addScaledVector(away, 3.4 * gone * gone),
    turn: 0.35 + (Math.atan2(away.x, away.z) - 0.35) * smooth(0.9, 1.9),
    tilt: 0.42 * smooth(1.4, 2.1),
    spin: 40 * Math.min(t, 0.7) * Math.min(t, 0.7) + 56 * Math.max(0, t - 0.7),
    // Dust that the air drives over the floor.
    dust: Math.min(1, Math.max(0, (t - 0.45) / 1.1)),
  };
}
function flyingDrone(root) {
  const node = group(root),
    solid = group(node),
    shine = group(node),
    [color] = padLight.flying;
  node.rotation.order = "YXZ";
  droneParts(solid, shine, color);
  bake(solid, 200);
  const blades = [];
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const blade = slab(node, 0x20282a, 0, x * 0.66, 0.24, z * 0.6, 0.68, 0.012, 0.06);
      blades.push([blade, x * z]);
    }
  const strobe = bright(node, 0xffffff, 3, 0, 0.19, -0.2, 0.07, 0.05, 0.07);
  const puffs = Array.from({ length: 14 }, () => {
    const puff = new T.Mesh(
      new T.IcosahedronGeometry(0.2, 1),
      new T.MeshBasicMaterial({ color: 0x8fa39f, transparent: true, depthWrite: false }),
    );
    root.add(puff);
    return puff;
  });
  const show = (on) => {
    node.visible = on;
    for (const puff of puffs) puff.visible = on;
  };
  show(false);
  return {
    node,
    show,
    pose(t) {
      const { at, turn, tilt, spin, dust } = flightPose(t);
      node.position.copy(at);
      node.rotation.set(tilt, turn, 0);
      for (const [blade, way] of blades) blade.rotation.y = spin * way;
      strobe.visible = t % 0.5 < 0.1;
      puffs.forEach((puff, i) => {
        const a = (i / puffs.length) * Math.PI * 2 + (i % 3) * 0.2,
          far = 1.1 + dust * (1.1 + (i % 4) * 0.25);
        puff.position.set(padAt[0] + Math.cos(a) * far, 0.02 + dust * 0.12, padAt[2] + Math.sin(a) * far);
        puff.scale.set(0.6 + dust * 1.6, 0.4 + dust * 0.7, 0.6 + dust * 1.6);
        puff.material.opacity = dust * (1 - dust) * 0.9;
      });
    },
  };
}
function dronePad(root, { pad = "ready", levels }) {
  const holder = group(root, ...padAt),
    solid = group(holder),
    [color] = padLight[pad],
    level = levels.drone ?? 1;
  const base = cyl(solid, 0x2a3336, 0, 0.09, 0, 1.12, 1.2, 0.18, 32);
  base.userData.finish = 0;
  cyl(solid, 0x171d1f, 0, 0.185, 0, 0.98, 0.98, 0.02, 32);
  // A ring of lamps and the letter of a landing place.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dot = bright(holder, color, pad === "flying" && i % 2 ? 0.25 : 1.7, Math.cos(a) * 1.02, 0.2, Math.sin(a) * 1.02, 0.17, 0.035, 0.06);
    dot.rotation.y = Math.PI / 2 - a;
  }
  for (const x of [-0.24, 0.24]) slab(solid, 0xb9c4c2, 0, x, 0.198, 0, 0.09, 0.012, 0.7);
  slab(solid, 0xb9c4c2, 0, 0, 0.198, 0, 0.42, 0.012, 0.09);
  // The charger with one lamp per level.
  slab(solid, 0x30393b, 0, 1.45, 0.55, -0.6, 0.42, 1.1, 0.42);
  slab(solid, 0x0e1213, 0, 1.45, 0.78, -0.37, 0.3, 0.4, 0.03);
  for (let i = 0; i < 3; i++)
    bright(holder, i < level ? color : 0x39474b, i < level ? 1.4 : 0.4, 1.45, 0.66 + i * 0.12, -0.35, 0.2, 0.06, 0.02);
  rod(solid, 0x0e1213, [1.4, 0.1, -0.35], [0.9, 0.1, -0.1], 0.035);
  if (pad !== "flying") {
    const body = group(solid, 0, 0.62, 0);
    body.rotation.y = 0.35;
    const shine = group(holder, 0, 0.62, 0);
    shine.rotation.y = 0.35;
    droneParts(body, shine, color);
    // What it brought hangs in a box below.
    if (pad === "loaded") {
      slab(body, 0xb98f2e, 0, 0, -0.24, 0, 0.42, 0.26, 0.42);
      bright(shine, 0xffd34a, 1.4, 0, -0.24, 0.215, 0.3, 0.05, 0.01);
    }
  }
  bake(solid, 200);
}
function decorate(root, id, base) {
  const { at, turn, build } = pieces[id];
  const holder = group(root, ...at),
    solid = group(holder);
  holder.rotation.y = turn;
  build(holder, solid, base);
  bake(solid, 200);
}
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
      slab(solid, 0xb98f2e, 0, x, 0.36, z, 0.12, 0.7, 0.12);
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
    vec3 color=texture2D(frame,at).rgb+texture2D(glow,at).rgb*.35;
    color=clamp(color*(2.51*color+.03)/(color*(2.43*color+.59)+.14),0.,1.);
    float luma=dot(color,vec3(.2126,.7152,.0722));
    color=mix(color*vec3(.82,1.04,1.02),color,smoothstep(.02,.42,luma));
    gl_FragColor=vec4(pow(color,vec3(1./2.2)),1.);
  }`;
const shown = `uniform sampler2D steady, marks; uniform float time, edge; varying vec2 at;
  float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
    vec3 color=texture2D(steady,at).rgb;
    vec2 q=at*vec2(3.,2.)+vec2(time*.018,-time*.007);
    float haze=.6*noise(q+noise(q*1.7))+.4*noise(q*2.3-time*.011);
    vec4 mark=texture2D(marks,at);
    color=color*(1.-mark.a)+mark.rgb;
    color*=.93+.15*haze;
    color+=vec3(.006,.014,.013)*haze;
    vec2 v=(at-vec2(.47,.52))*vec2(1.,.95);
    color*=mix(1.,edge,smoothstep(.12,.62,dot(v,v)*1.75));
    color+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.014;
    gl_FragColor=vec4(max(color,0.),1.);
  }`;

export function baseScene(renderer) {
  const scene = new T.Scene(),
    root = group(scene);
  scene.background = new T.Color(0x020404);
  let around = null,
    aroundLook = null;
  // Every light exists from the start, so rooms never recompile a shader.
  const lights = places.map((_, i) => {
    const light = new T.PointLight(cool, 0, 8, 1.5);
    const [x, , z] = roomCentre(i + 1);
    light.position.set(i ? x + 0.2 : x - 0.8, i ? 3.1 : 3.5, i ? z + 0.5 : z);
    root.add(light);
    return light;
  });
  const gleams = Object.entries(pieces).map(([id, { at: [x, y, z], lamp: [color] }]) => {
    const light = new T.PointLight(color, 0, 6, 1.6);
    light.position.set(x, y + 2.9, z + 1.1);
    root.add(light);
    return [id, light];
  });
  const gymLight = gleams.find(([id]) => id === "gym")[1];
  const pad = new T.PointLight(0xffffff, 0, 7, 1.5);
  pad.position.set(4, 2.2, 9.6);
  root.add(pad);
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
  const washes = [[-6, -1], [-6, 9], [3, -6], [11, -6]].map(([x, z]) => {
    const wash = new T.PointLight(cool, 15, 11, 1.5);
    wash.position.set(x, 3.4, z);
    root.add(wash);
    return wash;
  });
  // Even light over the floor in front of the rooms, only in the renewed hall.
  const fronts = [[-3.5, 10.5], [3.5, 12], [11, 12], [16.5, 7], [16, 0], [2, 18], [18, 13]].map(([x, z]) => {
    const light = new T.PointLight(0xcfe4f6, 0, 10, 1.3);
    light.position.set(x, 4.2, z);
    root.add(light);
    return light;
  });
  const prize = new T.PointLight(0xffe2a8, 0, 5, 1.6);
  prize.position.set(trophyAt[0], 3.1, trophyAt[1] + 1.2);
  root.add(prize);
  root.add(new T.HemisphereLight(0x7fb5aa, 0x101a18, 0.34));

  let content = null;
  const clear = (old) => {
    old?.removeFromParent();
    old?.traverse((o) => o.isMesh && o.material.vertexColors && o.geometry.dispose());
  };
  function furnish(base) {
    gymBar = null;
    if (aroundLook !== look) {
      clear(around);
      around = hall(root);
      aroundLook = look;
      for (const wash of washes) wash.intensity = style.wash;
      for (const light of fronts) light.intensity = style.front ?? 0;
      prize.intensity = style.gold ? 7 : 0;
    }
    clear(content);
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
        shell(holder, solid, room, base.rooms, paintOf(base, room));
        if (room === 1) {
          stashSpot(solid, base);
          generatorSpot(holder, solid, base);
          computerSpot(holder, solid);
        } else (builders[id] ?? emptyRoom)(holder, solid, base);
        const [color, power] = room === 1 ? [0xd6f1e8, 21] : (lampOf[id] ?? [0xbfd8d2, 9]);
        light.color.setHex(style.bulb ?? color);
        light.intensity = power * style.light;
      }
      bake(solid, 200);
    });
    pad.intensity = 0;
    if (base.stash >= droneStash) {
      const [color, power] = padLight[base.pad ?? "ready"];
      pad.color.setHex(color);
      pad.intensity = power;
      dronePad(content, base);
    }
    for (const [id, light] of gleams) {
      const mine = base.decor.includes(id);
      light.intensity = mine ? pieces[id].lamp[1] : 0;
      if (mine) decorate(content, id, base);
    }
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
  const marks = new T.WebGLRenderTarget(1, 1, {
    samples: Math.min(4, renderer.capabilities.maxSamples),
  });
  const show = shader(shown, {
    steady: { value: steady.texture },
    marks: { value: marks.texture },
    time: { value: 0 },
    edge: { value: 0.3 },
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), show),
    ortho = new T.OrthographicCamera();
  quad.frustumCulled = false;
  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, ortho);
    renderer.setRenderTarget(null);
  }
  const buffers = (w, h) => ({
    raw: new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      samples: Math.min(4, renderer.capabilities.maxSamples),
    }),
    glow: new T.WebGLRenderTarget(w >> 2 || 1, h >> 2 || 1, {
      type: T.HalfFloatType,
      depthBuffer: false,
    }),
  });
  // During a set the picture changes every frame. It then keeps its buffers and
  // the shadows, which the bar does not throw.
  let live = null;
  function endLive() {
    if (live) gymLight.intensity = pieces.gym.lamp[1];
    live?.raw.dispose();
    live?.glow.dispose();
    live = null;
    poseBar(0, 0, 0);
  }
  function expose(target, w, h, kept) {
    const { raw, glow } = kept ?? buffers(w, h);
    const shadows = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = true;
    if (!kept?.used) renderer.shadowMap.needsUpdate = true;
    if (kept) kept.used = true;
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
    if (kept) return;
    glow.dispose();
    raw.dispose();
  }

  // Colored floors. The bunker only fills the depth, so whatever stands on a
  // floor also covers its mark.
  const blocker = new T.MeshBasicMaterial({ colorWrite: false });
  const patches = new T.Scene();
  let marked = [],
    unmarked = true;
  function drawMarks() {
    unmarked = false;
    layMarks();
    paintMarks();
  }
  function layMarks() {
    for (const old of [...patches.children]) {
      old.removeFromParent();
      old.geometry.dispose();
      old.material.dispose();
    }
    for (const { area, wall, room = 1, color, fill, low } of marked) {
      const [left, right, back, front] = area ?? wall,
        [x, , z] = roomCentre(room),
        w = right - left - 0.1,
        d = front - back - 0.1;
      const patch = new T.Mesh(
        new T.PlaneGeometry(w, d),
        new T.ShaderMaterial({
          uniforms: { color: { value: new T.Color(color).convertLinearToSRGB() }, size: { value: new T.Vector2(w, d) }, fill: { value: fill } },
          vertexShader: `varying vec2 at; void main(){at=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `uniform vec3 color; uniform vec2 size; uniform float fill; varying vec2 at;
            void main(){
              vec2 near=min(at,1.-at)*size;
              float edge=1.-smoothstep(.06,.08,min(near.x,near.y));
              float a=mix(fill,.95,edge);
              gl_FragColor=vec4(color*a,a);
            }`,
          transparent: true,
          premultipliedAlpha: true,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      if (wall) patch.position.set((left + right) / 2, (back + front) / 2, -6.85);
      else {
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(x + (left + right) / 2, low ? -0.05 : 0.095, z + (back + front) / 2);
      }
      patches.add(patch);
    }
  }
  function paintMarks() {
    const { background } = scene,
      alpha = renderer.getClearAlpha(),
      clear = renderer.getClearColor(new T.Color()),
      auto = renderer.autoClear;
    scene.background = null;
    scene.overrideMaterial = blocker;
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(marks);
    renderer.render(scene, camera);
    renderer.autoClear = false;
    renderer.render(patches, camera);
    renderer.autoClear = auto;
    renderer.setRenderTarget(null);
    renderer.setClearColor(clear, alpha);
    scene.overrideMaterial = null;
    scene.background = background;
  }

  let craft = null;
  const buffer = new T.Vector2(),
    point = new T.Vector3();
  let built = null,
    seen = null;
  const [gymX, gymY, gymZ] = pieces.gym.at,
    close = new T.Vector3(gymX + benchX, gymY + 0.72, gymZ + 0.1);
  const build = (base) => {
    look = base.stash - 1;
    style = styles[look];
    show.uniforms.edge.value = style.edge ?? 0.3;
    const key = JSON.stringify([base.pad, base.levels, base.rooms, base.stash, base.modules, base.cards, Math.ceil(base.fuel / fuelTime), base.decor, base.condition, base.gym.level]);
    if (key !== built) furnish(base);
    built = key;
  };
  return {
    // Light the rooms for this window. Afterwards `project` gives positions.
    prepare(base, view) {
      endLive();
      seen = view;
      build(base);
      renderer.getDrawingBufferSize(buffer);
      const scale = Math.min(1, 1440 / buffer.y);
      frame(middle, view.height, view.aspect, view.x, view.y);
      const w = Math.max(1, Math.round(buffer.x * scale)),
        h = Math.max(1, Math.round(buffer.y * scale));
      expose(steady, w, h);
      marks.setSize(w, h);
      unmarked = true;
    },
    // A point in front of the bench, the strip of a set hangs below it.
    bench: [gymX + benchX + 0.55, gymY, gymZ + 1.1],
    // Both ends of the bar at the top of a repetition, sparks fly from there.
    plates: [-0.72, 0.72].map((x) => [gymX + benchX + x, gymY + top[0], gymZ + top[1]]),
    // One frame of a set: `zoom` from the whole base to the bench, `lift` of the bar.
    // `punch` from 1 to 0 follows a repetition: the light flares and the camera kicks.
    train({ zoom, lift, shake, punch }) {
      gymLight.intensity = pieces.gym.lamp[1] * (1 + 2.2 * punch);
      renderer.getDrawingBufferSize(buffer);
      const scale = Math.min(1, 1080 / buffer.y),
        w = Math.max(1, Math.round(buffer.x * scale)),
        h = Math.max(1, Math.round(buffer.y * scale));
      if (live?.raw.width !== w || live.raw.height !== h) {
        endLive();
        live = buffers(w, h);
        marked = [];
        unmarked = true;
      }
      poseBar(zoom, lift, shake);
      const mix = (a, b) => a + (b - a) * zoom;
      frame(
        middle.clone().lerp(close, zoom),
        seen.height * (3.6 / seen.height) ** zoom * (1 - 0.045 * punch),
        buffer.x / buffer.y,
        mix(seen.x, 0.5),
        mix(seen.y, 0.42),
      );
      expose(steady, w, h, live);
    },
    // One frame of the drone that leaves, `t` seconds after the start. False once it
    // is out of the picture. Ask for a new picture with `prepare` then.
    fly(t) {
      craft ??= flyingDrone(root);
      const { width: w, height: h } = steady;
      if (live?.raw.width !== w || live.raw.height !== h) {
        endLive();
        live = buffers(w, h);
      }
      frame(middle, seen.height, seen.aspect, seen.x, seen.y);
      craft.pose(t);
      craft.show(true);
      // The light of the pad goes with it and comes back alone. The shadow of the
      // drone runs over the floor.
      const home = pad.position.clone(),
        { intensity } = pad,
        { position } = craft.node,
        [u, v] = this.project(...position);
      if (t < 3) {
        pad.position.add(position).sub(new T.Vector3(padAt[0], padAt[1] + 0.62, padAt[2]));
        pad.intensity = padLight.ready[1] * Math.min(1, (3 - t) / 0.4);
      } else pad.intensity *= Math.min(1, (t - 3) / 0.6);
      live.used = false;
      expose(steady, w, h, live);
      // Floors keep their color below the drone.
      if (unmarked) drawMarks();
      else paintMarks();
      craft.show(false);
      pad.position.copy(home);
      pad.intensity = intensity;
      return t < 6 && u > -0.12 && u < 1.12 && v > -0.12;
    },
    // Floors to color: `area` as in floorOf and spots, `low` for an empty lot, or a
    // `wall` as in lots.
    mark(list) {
      if (JSON.stringify(list) === JSON.stringify(marked)) return;
      marked = list;
      unmarked = true;
    },
    draw(seconds, still) {
      if (unmarked) drawMarks();
      show.uniforms.time.value = still ? 0 : seconds % 3600;
      pass(show, null);
    },
    // Share of the window, from the top left corner.
    project(x, y, z) {
      point.set(x, y, z).project(camera);
      return [(point.x + 1) / 2, (1 - point.y) / 2];
    },
    // Picture of a module, a decoration or a base level for the unlock lists and the shop.
    picture(kind, id, w, h) {
      const base = newBase();
      if (kind === "decor") {
        base.stash = 2;
        base.decor = [id];
        build(base);
        const [x, , z] = pieces[id].at;
        frame(new T.Vector3(x, pieces[id].tall, z), id === "neon" ? 3.4 : 2.9, w / h);
        return snapshot(w, h);
      }
      const place = Math.min(Object.keys(builders).indexOf(id) + 2, base.modules.length + 1);
      if (kind === "module") {
        base.rooms = place;
        base.cards = 3;
        base.modules[place - 2] = id;
        base.levels[id] = 2;
        base.stash = 2;
      } else {
        base.stash = +id;
        base.rooms = stashLevels[id - 1].rooms;
      }
      build(base);
      if (kind === "stash") {
        frame(new T.Vector3(2.2, 0.6, -0.6), 13.5, w / h);
        return snapshot(w, h);
      }
      const [x, , z] = roomCentre(place);
      frame(new T.Vector3(x, 0.55, z), 5.4, w / h);
      return snapshot(w, h);
    },
  };
  function snapshot(w, h) {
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
  }
}
