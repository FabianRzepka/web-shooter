import { exits, spawnPoints } from "./rules.js";

export const limit = 88;
export const north = -106,
  south = 94;
export const tunnels = exits.map(({ x, z, name }) => ({
  x,
  z,
  name,
  side: Math.sign(x),
  west: x - 13,
  east: x + 13,
  north: z - 5,
  south: z + 5,
}));
export const barracks = [-53, -89, 12, 12, 0x535f53, "09"];
export const safeSpot = { x: barracks[0] + 3.5, z: barracks[1] - 4.8, y: 3.6 };
export const tents = [
  [-71, -89, 9, 11],
  [-35, -89, 9, 11],
];
export const cabins = [
  [-35, 76, 10, 8],
  [35, 76, 10, 8],
];
export const tower = [-31, -73];
export const gates = [
  [-53, -69, 12],
  [-26, -80, 9],
];
export const breach = [-80, -76];
export const fence = [
  [-80, -101, -26, -101],
  [-80, -101, -80, -79],
  [-80, -73, -80, -69],
  [-80, -69, -59, -69],
  [-47, -69, -26, -69],
  [-26, -101, -26, -84.5],
  [-26, -75.5, -26, -69],
];
export const vehicles = [
  [-57, -66],
  [-48, -13],
  [36, 17],
  [4, -42],
  [-20, 34],
];
// Screen each reserve insertion from the center and neighboring spawns.
export const spawnCover = spawnPoints.slice(1).flatMap(({ x, z, yaw }) => {
  const u = Math.round(Math.sin(yaw)),
    v = -Math.round(Math.cos(yaw));
  return [
    [x + u * 3.5, z + v * 3.5, u ? 0.55 : 7, u ? 7 : 0.55, 2.4],
    ...[-1, 1].map((s) => [
      x + s * v * 4.5,
      z + s * u * 4.5,
      u ? 4 : 0.55,
      u ? 0.55 : 4,
      2.1,
    ]),
  ];
});
export const barricades = [
  ...spawnCover,
  [-51, -5, 6, 0.6, 1.66],
  [-43, -9, 0.6, 6, 1.18],
  [-52, -20, 4, 0.6, 1.23],
  [35, 9, 5, 0.54, 1.42],
  [29, 13, 0.55, 5, 1.95],
  [46, 23, 6, 0.5, 1.15],
  [-12, 42, 5, 0.6, 1.56],
  [12, 43, 6, 0.6, 1.12],
  [-24, 30, 0.55, 4, 1.8],
  [3, -34, 5, 0.6, 1.09],
  [13, -46, 0.6, 5, 1.7],
  [72, -17, 4, 0.62, 1.4],
  [77, -1, 6, 0.6, 1.85],
  [-78, -5, 6, 0.6, 1.45],
  [-73, 11, 5, 0.55, 1.82],
  [-70, -73, 5, 0.6, 1.32],
  [-40, -73, 4, 0.6, 1.25],
  [20, 57, 7, 0.6, 2.1],
  [-20, 56, 7, 0.6, 2.1],
];
export const alarmRoutes = [
  [[-84, -46], [-84, -76], breach, [-53, -76]],
  [
    [-51, -38],
    [-51, -70],
    [-53, -76],
  ],
  [
    [-8, -78],
    [-22, -80],
    [-53, -80],
  ],
].map((path, i) => [...path, [-53, -82], [-53, -92.6], [-52 + i * 1.6, -92]]);
// A gallery can only be entered through its mouth. Both far ends are sealed.
export function withinSector(v, dx, dz, r) {
  const x = v.x + dx,
    z = v.z + dz;
  const tunnel = x > limit ? tunnels[0] : x < -limit ? tunnels[1] : null;
  if (
    tunnel &&
    (v.x * tunnel.side > limit ||
      (z >= tunnel.north + r && z <= tunnel.south - r))
  ) {
    v.x = tunnel.side * Math.min(Math.abs(tunnel.x) + 13 - r, Math.abs(x));
    v.z = Math.min(tunnel.south - r, Math.max(tunnel.north + r, z));
    return;
  }
  v.x = Math.max(-limit, Math.min(limit, x));
  v.z = Math.max(north, Math.min(south, z));
}

export function newSafe() {
  return {
    ...safeSpot,
    type: "safe",
    h: 1.9,
    loot: [],
    phase: "locked",
    remaining: 0,
  };
}
export function lockPuzzle(rng = Math.random) {
  const target = Array.from({ length: 4 }, () => Math.floor(rng() * 5));
  const teeth = target.map((n) => (n + 1 + Math.floor(rng() * 4)) % 5);
  return { target, teeth, selected: 0 };
}
export function turnKey(safe, puzzle, bag) {
  const index = bag.indexOf("goldKey");
  if (
    safe.phase !== "locked" ||
    index < 0 ||
    puzzle.target.some((n, i) => n !== puzzle.teeth[i])
  )
    return false;
  bag.splice(index, 1);
  safe.phase = "opening";
  safe.remaining = 30;
  return true;
}
export function tickSafe(safe, dt) {
  if (safe.phase !== "opening") return false;
  safe.remaining = Math.max(0, safe.remaining - dt);
  if (safe.remaining > 1e-8) return false;
  safe.remaining = 0;
  safe.phase = "open";
  return true;
}
