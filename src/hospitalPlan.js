import { locations, warehouses } from "./locations.js";
import { barricades, stacks, tents } from "./sector.js";

// Lamps of the hospital as plain data. hospitalLamps.js builds the fixtures and
// hospitalLight.js writes the same list into the materials as light.
const [x, z, w, d] = warehouses[0];
const front = z + d / 2;
const wards = tents.filter(([, , , , name]) => name.startsWith("WARD"));
const boards = locations.find((l) => l.id === "hospital").signs;
// Walls and crates that carry a field lantern.
const on = (list, a, b) => list.find(([u, v]) => u === a && v === b);
const ledges = [
  [-76, 2],
  [-70, 16],
  [-99, 31],
].map(([a, b]) => [a, on(barricades, a, b)[4], b]);
const crates = [
  [-72, -1],
  [-81, 34],
  [-108, 14],
].map(([a, b]) => [on(stacks, a, b)[0] + 0.45, 2.58, b]);

// Rooms keep their light inside. It only leaves through the door in the south.
export const interiors = [
  { x, z, w: w + 0.1, d: d + 0.1, top: 4.35, door: 2, power: 8.5, at: [x, 3.7, z] },
  ...wards.map(([a, b, width, depth]) => ({
    x: a,
    z: b,
    w: width + 0.2,
    d: depth + 0.5,
    top: 4.4,
    door: 1.42,
    power: 7.5,
    at: [a, 3.2, b],
    // Canvas lets the light shine through.
    canvas: true,
  })),
];

const amber = [1, 0.62, 0.27];
const wall = { reach: 7.5, power: 11 };
// `normal` is the side a wall lamp hangs on. Nothing behind it is lit.
export const lamps = [
  // Under the canopy of the clinic and over the two crosses.
  { kind: "canopy", at: [x, 3.1, front + 0.85], normal: [0, 1], reach: 10, power: 10 },
  ...[-1, 1].map((s) => ({ kind: "hood", at: [x + s * (w / 4 + 1), 3.85, front + 1], normal: [0, 1], ...wall })),
  // The clinic board and the two sides.
  { kind: "hood", at: [x, 6.15, front + 0.95], normal: [0, 1], reach: 6, power: 9 },
  { kind: "cage", at: [x + w / 2 + 0.42, 2.75, z + 2.9], normal: [1, 0], ...wall },
  { kind: "cage", at: [x - w / 2 - 0.42, 2.75, z - 2.4], normal: [-1, 0], ...wall },
  ...wards.map(([a, b, , depth]) => ({ kind: "cage", at: [a + 1.75, 2.3, b + depth / 2 + 0.42], normal: [0, 1], reach: 6.5, power: 9 })),
  ...boards.map(([a, b, yaw]) => {
    const n = [Math.round(Math.sin(yaw)), Math.round(Math.cos(yaw))];
    return { kind: "hood", at: [a + n[0] * 0.8, 4.3, b + n[1] * 0.8], normal: n, reach: 6.5, power: 9 };
  }),
  ...[...ledges, ...crates].map(([a, y, b]) => ({ kind: "lantern", at: [a, y + 0.2, b], reach: 7, power: 9 })),
].map((lamp) => ({ color: amber, ...lamp }));

const reach = (axis, sign) =>
  Math.max(...lamps.map((l) => sign * l.at[axis] + l.reach), ...interiors.map((r) => sign * (axis ? r.z : r.x) + 14));
export const lit = { west: -reach(0, -1), east: reach(0, 1), north: -reach(2, -1), south: reach(2, 1) };
export const clinic = { x, z, w, d, front };
