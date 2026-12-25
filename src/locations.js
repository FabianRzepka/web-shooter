// The raid map as plain data: locations, roads and the places where supplies
// can stand. No DOM or rendering here, so tests can read the layout.
import { spawnPoints } from "./rules.js";
import { drawSealed } from "./bunkerPlan.js";

// w and d span the area that counts as the location. Its supplies are drawn
// from `places`, and at most `roadside` of them stand close to a road.
// Guards never patrol away from their posts.
export const locations = [
  {
    id: "barracks",
    name: "BARRACKS",
    x: -53,
    z: -89,
    w: 60,
    d: 50,
    color: 0x5d6b45,
    active: 6,
    roadside: 2,
    posts: [
      [-63, -78],
      [-45, -74],
      [-44, -97],
    ],
    places: [
      [-71, -90, "arms"],
      [-35, -90, "medical"],
      [-72.2, -93.4, "locker"],
      [-62.5, -99, "arms"],
      [-45, -99, "arms"],
      [-28.4, -96, "locker"],
      [-77.5, -84, "locker"],
      [-62, -72, "field"],
      [-57, -63.42, "trunk"],
    ],
    signs: [[-45.4, -64, 0]],
  },
  {
    id: "hospital",
    name: "HOSPITAL",
    x: -90,
    z: 10,
    w: 46,
    d: 44,
    color: 0x2f8277,
    active: 6,
    roadside: 2,
    posts: [
      [-82, 3],
      [-94, 19],
      [-73, 12],
    ],
    places: [
      [-103, -4, "medical"],
      [-105.4, 1.6, "medical"],
      [-95.3, -5.2, "locker"],
      [-102, 20, "medical"],
      [-77, 20, "medical"],
      [-100, -9.6, "medical"],
      [-70, 27, "medical"],
      [-110, 9, "locker"],
      [-109.6, -8, "field"],
      [-85, 17, "medical"],
    ],
    signs: [
      [-85, 32, 0],
      [-65, 15.5, Math.PI / 2],
    ],
  },
  {
    id: "works",
    name: "WORKS",
    x: 90,
    z: -15,
    w: 52,
    d: 54,
    color: 0x3e6f9a,
    active: 6,
    roadside: 2,
    posts: [
      [86, -19],
      [97, -12],
      [87, 9],
    ],
    places: [
      [75, -29, "tools"],
      [106, -29, "tools"],
      [75, 1.5, "tools"],
      [108, -5.5, "tools"],
      [112, -16, "tools"],
      [69.4, -34, "tools"],
      [85, -20.5, "tools"],
      [106.5, -22.5, "arms"],
      [74, -24.5, "locker"],
      [108, -0.5, "locker"],
      [81, 3, "field"],
      [84, -34.42, "trunk"],
    ],
    signs: [
      [65, -17, -Math.PI / 2],
      [88.4, 14, 0],
      [102, -41, Math.PI],
    ],
  },
  {
    id: "depot",
    name: "DEPOT",
    x: 0,
    z: 0,
    w: 50,
    d: 42,
    color: 0xb65a35,
    active: 5,
    roadside: 2,
    posts: [
      [1, -18],
      [4, 6],
    ],
    places: [
      [-17, -12, "field"],
      [15, -13.4, "field"],
      [-12.6, 14.2, "field"],
      [-21.5, -17.5, "field"],
      [21, 9.5, "field"],
      [9.4, -13.6, "locker"],
      [-19, 16, "medical"],
      [16, 18, "tools"],
      [-15.5, -5, "field"],
      [7.2, 10, "field"],
    ],
    signs: [
      [-28.5, -4, -Math.PI / 2],
      [27, 3, Math.PI / 2],
      [2.4, -23.5, Math.PI],
      [11.5, 23, 0],
    ],
  },
  {
    id: "bunker",
    // The yard and the building, see bunkerPlan.js. The last six places belong
    // to the rooms that can be locked. The case only stands in the locked one.
    name: "BUNKER",
    x: 80,
    z: 93.5,
    w: 28,
    d: 29,
    color: 0xb08a3c,
    active: 5,
    roadside: 1,
    posts: [
      [74, 82.5],
      [90, 82],
      [80, 95],
      [73, 99.6],
      [88, 98.6],
    ],
    // Guards also walk between these, through both entrances.
    rounds: [
      [79.4, 84],
      [80.6, 88.6],
      [79, 98.6],
      [91.4, 99.4],
      [98.6, 98.8],
    ],
    places: [
      [84.7, 87.15, "arms"],
      [91.6, 87.15, "tools"],
      [67.1, 92.78, "locker"],
      [68.2, 92.78, "locker"],
      [92.7, 101.7, "arms", false, "A"],
      [82.7, 101.7, "medical", false, "B"],
      [72.9, 101.7, "field", false, "C"],
      [89.7, 104.6, "vault", false, "A"],
      [80, 104.6, "vault", false, "B"],
      [70.4, 104.6, "vault", false, "C"],
    ],
    signs: [[86, 80.6, Math.PI]],
  },
];

// Single caches between the locations. They stand off the roads, behind rocks,
// walls and trees. The weapon cases in the two cottages are always there.
export const cabins = [
  [-52, 40, 10, 8],
  [48, -58, 10, 8],
];
export const wild = {
  active: 6,
  places: [
    ...cabins.map(([x, z]) => [x, z, "cabin", true]),
    [-104, -72, "field"],
    [-97, -36, "locker"],
    [-46, -34, "tools"],
    [-39, -20, "field"],
    [22, -46, "arms"],
    [16, -72, "field"],
    [74, -98, "locker"],
    [53, -30, "field"],
    [46, 18, "medical"],
    [72, 38, "field"],
    [34, 86, "locker"],
    [-30, 58, "field"],
    [-72, 96, "arms"],
    [-28, 108, "tools"],
    [-108, 58, "locker"],
    [30, 34, "locker"],
  ],
};

// An entry crate beside every insertion point. Only the player's is filled.
export const starters = spawnPoints.map(({ x, z, yaw }) => [
  x + 3.1 * Math.round(Math.cos(yaw)),
  z + 3.1 * Math.round(Math.sin(yaw)),
  "starter",
]);

const record = (at, places) =>
  places.map(([x, z, type, always = false, room]) => ({
    x,
    z,
    type,
    at,
    always,
    ...(room && { room }),
  }));
export const places = [
  ...locations.flatMap((l) => record(l.id, l.places)),
  ...record("wild", wild.places),
  ...record("start", starters),
];

export const roads = [
  // Barracks, south gate to the hospital.
  [
    [-53, -83],
    [-53, -60],
    [-61, -53],
    [-72, -45],
    [-80, -14],
    [-87.5, 5],
    [-90, 12],
  ],
  // Barracks, east gate along the northern ridge to the works.
  [
    [-53, -78],
    [-36, -79],
    [-20, -81],
    [10, -90],
    [40, -95],
    [70, -78],
    [96, -60],
  ],
  // North-east exit, works, bunker site.
  [
    [146, -100],
    [120, -100],
    [108, -99],
    [101, -82],
    [96, -60],
    [91.5, -30],
    [90, -15],
    [93, 4],
    [98, 40],
    [92, 62],
    [81, 84],
  ],
  // The ridge road to the depot.
  [
    [-20, -81],
    [-14, -62],
    [-6, -45],
    [-2, -20],
    [0, 0],
  ],
  // Hospital, depot, works.
  [
    [-90, 12],
    [-70, 8],
    [-45, 4],
    [-20, 1],
    [0, 0],
    [20, -1.5],
    [45, -6],
    [70, -12],
    [90, -15],
  ],
  // Hospital to the south-west exit.
  [
    [-90, 12],
    [-91, 35],
    [-92, 60],
    [-108, 92],
    [-120, 95],
    [-146, 95],
  ],
  // Depot to the bunker site.
  [
    [0, 0],
    [3, 14],
    [6, 30],
    [10, 45],
    [30, 56],
    [55, 70],
    [80, 82],
  ],
  // Southern loop.
  [
    [10, 45],
    [-4, 66],
    [-20, 85],
    [-55, 74],
    [-92, 60],
  ],
];
export function roadDistance(x, z) {
  let best = Infinity;
  for (const path of roads)
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        dx = path[i][0] - a,
        dz = path[i][1] - b;
      const t = Math.max(
        0,
        Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)),
      );
      best = Math.min(best, Math.hypot(x - a - t * dx, z - b - t * dz));
    }
  return best;
}
export const roadside = 10;

// [x, z, w, d, color, id]. Every hall opens to the south.
export const warehouses = [
  [-99, -1, 16, 12, 0x4d8f86, "01"],
  [79, -27, 14, 10, 0x3e7685, "02"],
  [103, -26, 12, 12, 0x46699a, "03"],
  [79, 0, 12, 10, 0x4b6972, "04"],
  [104, -4, 12, 10, 0x527894, "05"],
  [-13, -9, 15, 12, 0xab5341, "06"],
  [12, -10.5, 14, 10, 0xb65a35, "07"],
  [-9, 12, 12, 8, 0x927249, "08"],
];

export const locationAt = (x, z) =>
  locations.find(
    (l) => Math.abs(x - l.x) <= l.w / 2 && Math.abs(z - l.z) <= l.d / 2,
  );

function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length; i > 1; i--) {
    const j = Math.floor(rng() * i);
    [out[i - 1], out[j]] = [out[j], out[i - 1]];
  }
  return out;
}
// The share of raids with a gold zone.
export const goldChance = 0.35;
// The location with the richest supplies of a raid, or null.
export const drawGoldZone = (rng = Math.random) =>
  rng() < goldChance ? locations[Math.floor(rng() * locations.length)].id : null;
// The supplies in the locked room of the bunker, for whoever opens it.
export const lockedPlaces = (sealed) => places.filter((p) => p.room === sealed);
// The other places that hold supplies in one raid.
export function drawPlaces(
  rng = Math.random,
  insertion = spawnPoints[0],
  sealed = drawSealed(rng),
) {
  const active = [];
  for (const { id, active: wanted, roadside: near } of [
    ...locations,
    { id: "wild", active: wild.active, roadside: 0 },
  ]) {
    const own = places.filter(
      (p) => p.at === id && p.room !== sealed && p.type !== "vault",
    );
    const chosen = own.filter((p) => p.always);
    let left = near;
    for (const p of shuffled(own, rng)) {
      if (chosen.length === wanted) break;
      if (p.always) continue;
      if (roadDistance(p.x, p.z) < roadside && left-- <= 0) continue;
      chosen.push(p);
    }
    active.push(...chosen);
  }
  active.push(
    places.filter((p) => p.at === "start")[spawnPoints.indexOf(insertion)],
  );
  return active;
}
