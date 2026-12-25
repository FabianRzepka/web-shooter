import { exits, spawnPoints } from "./rules.js";
import { cabins } from "./locations.js";

export { cabins };
export const limit = 120;
export const north = -125,
  south = 125;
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
// Sandbags before both exits, staggered left and right: metres past the mouth
// of the tunnel, metres off its middle, and a turn out of the square. The
// tunnel itself and a way past every stack stay free.
export const sandbags = tunnels.flatMap(({ side, z }) =>
  [
    [-13, 2.7, 0.22],
    [-8.6, -2.8, -0.16],
    [-4.2, 2.3, 0.12],
  ].map(([along, off, turn]) => [
    side * (limit + along),
    z + off,
    Math.PI / 2 + side * turn,
  ]),
);
export const barracks = [-53, -89, 12, 12, 0x535f53, "09"];
export const safeSpot = { x: barracks[0] + 3.5, z: barracks[1] - 4.8, y: 3.6 };
export const tents = [
  [-71, -89, 9, 11, "ARMORY"],
  [-35, -89, 9, 11, "AID STATION"],
  [-102, 21, 9, 11, "WARD A"],
  [-78, 20, 9, 11, "WARD B"],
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
export const watchtowers = [
  [24, -19],
  [19, 60],
];
// Each truck carries a trunk, listed with the places in locations.js.
export const vehicles = [
  [-57, -66],
  [84, -37],
];
// Screen each insertion from the center and neighboring spawns.
export const spawnCover = spawnPoints.flatMap(({ x, z, yaw }) => {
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
  // Barracks yard.
  [-70, -73, 5, 0.6, 1.32],
  [-40, -73, 4, 0.6, 1.25],
  // Hospital.
  [-76, 2, 0.6, 5, 1.45],
  [-99, 31, 6, 0.6, 1.2],
  [-83, 29, 5, 0.55, 1.82],
  [-70, 16, 0.6, 5, 1.3],
  // Works.
  [68, -4.5, 0.6, 5, 1.4],
  [83.5, 10, 5, 0.6, 1.85],
  [100.5, 9, 6, 0.6, 1.2],
  [88, -40, 0.6, 5, 1.6],
  [97, -17, 5, 0.6, 1.15],
  // Depot.
  [-25, 7, 0.6, 5, 1.3],
  [-8, -20, 5, 0.6, 1.66],
  [8, 20, 0.6, 5, 1.2],
  // Bunker yard.
  [70, 82.6, 5, 0.6, 1.2],
  [91.5, 79.6, 5, 0.6, 1.5],
  // Cover for the open ground, a few steps from the roads.
  [-66, -30, 5, 0.6, 1.5],
  [-84, -34, 0.6, 5, 1.7],
  [-46, -28, 6, 0.6, 2.1],
  [-14, -40, 0.6, 5, 1.6],
  [4, -56, 5, 0.6, 1.3],
  [-28, -66, 5, 0.6, 1.5],
  [18, -82, 5, 0.6, 1.4],
  [54, -78, 6, 0.6, 1.6],
  [76, -86, 0.6, 5, 1.9],
  [87, -74, 5, 0.6, 1.3],
  [110, -80, 5, 0.6, 1.5],
  [-36, 11, 0.6, 5, 1.4],
  [-56, -3, 5, 0.6, 1.7],
  [38, 3, 5, 0.6, 1.4],
  [54, -20, 0.6, 5, 1.8],
  [-3, 34, 5, 0.6, 1.5],
  [18, 42, 0.6, 5, 1.7],
  [42, 72, 6, 0.6, 1.4],
  [86, 48, 5, 0.6, 1.5],
  [106, 44, 0.6, 5, 1.8],
  [-5, 78, 0.6, 5, 1.6],
  [-36, 90, 5, 0.6, 1.3],
  [-66, 60, 5, 0.6, 1.7],
  [-84, 76, 0.6, 5, 1.9],
  [-98, 46, 5, 0.6, 1.4],
  // Walls that hide a cache.
  [-104, -74, 5, 0.6, 1.8],
  [-46, -36, 5, 0.6, 1.6],
  [53, -32, 5, 0.6, 1.7],
  [46, 16, 5, 0.6, 1.9],
  [-30, 56, 6, 0.6, 1.8],
  [72, 36, 5, 0.6, 1.6],
];
// Wooden crate stacks, three boxes each, from the corner given here.
export const stacks = [
  [-65, -96],
  [-42, -66],
  [-57.5, -98.6],
  [-108, 14],
  [-72, -1],
  [-81, 34],
  [70, -20],
  [98, -37],
  [84, -8],
  [98.5, 3.5],
  [69, 9],
  [-23, 9],
  [18.4, -18],
  [6.5, 5.5],
  [-26, -21],
  [63, 81],
  [96, 82.6],
  [-98, -86],
  [-92, -60],
  [-40, -52],
  [8, -34],
  [36, -72],
  [58, -92],
  [78, -52],
  [108, -60],
  [-60, 24],
  [-28, 26],
  [32, 18],
  [60, 4],
  [80, 26],
  [26, 72],
  [52, 88],
  [-6, 98],
  [-58, 88],
  [-78, 46],
];
// Rows of three boulders that grow away from the centre line.
export const outcrops = [
  [-88, -92],
  [-100, -52],
  [-64, -16],
  [-45, -57],
  [-26, -34],
  [28, -36],
  [44, -46],
  [2, -72],
  [42, -108],
  [84, -110],
  [104, -44],
  [-40, 22],
  [-108, 38],
  [20, 24],
  [58, 22],
  [104, 66],
  [44, 100],
  [-20, 72],
  [-44, 62],
  [-86, 104],
  [-22, 118],
];
// Low plank fences: x, z and the number of spans, away from the centre line.
export const rails = [
  [-59, 12, 4],
  [-30, -4, 3],
  [28, 4, 4],
  [52, -13, 4],
  [-12, 40, 4],
  [12, 34, 3],
  [40, 54, 4],
  [-30, 74, 5],
  [-9, -36, 3],
  [30, -86, 5],
];
export const lumber = [
  [-62, 40, 4],
  [-42, 46, 3],
  [40, -50, 4],
  [58, -64, 3],
  [-16, 96, 4],
];
export const waterTank = [74, -40];
export const alarmRoutes = [
  [[-84, -46], [-84, -76], breach, [-53, -76]],
  [
    [-54, -44],
    [-53, -70],
    [-53, -76],
  ],
  [
    [-8, -78],
    [-22, -80],
    [-53, -80],
  ],
]
  .map((path, i) => [...path, [-53, -82], [-53, -92.6], [-52 + i * 1.6, -92]])
  // Two more hold the yard in front of the only door.
  .concat([
    [
      [-14, -112],
      [-15.5, -103.5],
      [-25, -83.5],
      [-41.5, -82],
      [-50, -79],
    ],
    [
      [-20, -62],
      [-28, -64],
      [-36, -67],
      [-48, -68],
      [-56, -78],
    ],
  ]);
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
// Uses up one key and starts the alarm of a lock. `keep` is the chance that the
// key stays whole.
function unlock(lock, bag, id, seconds, keep, rng) {
  const index = bag.indexOf(id);
  if (lock.phase !== "locked" || index < 0) return false;
  if (rng() >= keep) bag.splice(index, 1);
  lock.phase = "opening";
  lock.remaining = seconds;
  return true;
}
export const turnKey = (safe, puzzle, bag, keep = 0, rng = Math.random) =>
  puzzle.target.every((n, i) => n === puzzle.teeth[i]) &&
  unlock(safe, bag, "goldKey", 30, keep, rng);
// The card reader of the sealed room in the bunker.
export const newCardLock = () => ({ phase: "locked", remaining: 0 });
export const swipeCard = (lock, bag, keep = 0, rng = Math.random) =>
  unlock(lock, bag, "keycard", 20, keep, rng);
// Where the backup of the bunker waits, out of sight of its corridor. They
// find their own way when the alarm starts.
export const backupPosts = [
  [48, 66],
  [98, 48],
  [46, 82],
  [110, 60],
  [40, 46],
];
export function tickSafe(safe, dt) {
  if (safe.phase !== "opening") return false;
  safe.remaining = Math.max(0, safe.remaining - dt);
  if (safe.remaining > 1e-8) return false;
  safe.remaining = 0;
  safe.phase = "open";
  return true;
}
