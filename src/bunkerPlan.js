// Floor plan of the bunker as plain data, in metres. The same records drive
// collisions, bullets, navigation, light, the terrain and the tactical map.
// The front faces north, towards the road.
export const west = 66,
  east = 94,
  front = 86,
  back = 108;
// Height of the rooms, and of the grass on the roof.
export const clear = 3.4,
  top = 4.6;
// The buried walls reach one metre into the earth, where the ground drops from
// the roof to the floor within a single cell of the terrain.
const bury = 1,
  thin = 0.3,
  lintel = 2.4;
export const corridor = { north: 97, south: 101 };
export const entrance = { x: 80, z: front, w: 3.6, h: 2.9 };
export const service = { x: east, z: 99, w: 2.4, h: 2.6 };
// Retaining walls hold the earth beside the front and the service exit.
export const retaining = 6;

export const rooms = [
  { id: "crew", x0: 66, x1: 74, z0: 86, z1: 97 },
  { id: "hall", x0: 74, x1: 86, z0: 86, z1: 97 },
  { id: "machine", x0: 86, x1: 94, z0: 86, z1: 97 },
  { id: "corridor", x0: 66, x1: 94, z0: 97, z1: 101 },
  { id: "C", x0: 66, x1: 75, z0: 101, z1: 108 },
  { id: "B", x0: 75, x1: 85, z0: 101, z1: 108 },
  { id: "A", x0: 85, x1: 94, z0: 101, z1: 108 },
];
// Doorways between the front rooms and the corridor.
export const inner = [
  { x: 70, z: corridor.north, w: 2.2 },
  { x: 80, z: corridor.north, w: 3 },
  { x: 90, z: corridor.north, w: 2.2 },
];
// One of these is locked in every raid.
export const vaults = [
  { id: "A", x: 90 },
  { id: "B", x: 80 },
  { id: "C", x: 70 },
].map((door) => ({ ...door, z: corridor.south, w: 2.2, h: lintel }));
export function drawSealed(rng = Math.random) {
  return vaults[Math.floor(rng() * vaults.length)].id;
}

// A centimetre below the grass, so that no wall edge stops a walk onto the roof.
const roofline = top - 0.01;
const wall = (x0, x1, z0, z1, h = roofline, y = 0, kind = "wall") => ({
  x: (x0 + x1) / 2,
  z: (z0 + z1) / 2,
  w: x1 - x0,
  d: z1 - z0,
  y,
  h,
  kind,
  surface: "stone",
});
// An inner wall along x or z with openings: [centre, width].
function partition(at, from, to, gaps = [], across = false) {
  const out = [];
  const add = (a, b, h, y) => {
    const s = [at - thin / 2, at + thin / 2];
    out.push(
      across
        ? wall(...s, a, b, h, y, y ? "lintel" : "partition")
        : wall(a, b, ...s, h, y, y ? "lintel" : "partition"),
    );
  };
  let last = from;
  for (const [center, width] of gaps) {
    add(last, center - width / 2, clear, 0);
    add(center - width / 2, center + width / 2, clear, lintel);
    last = center + width / 2;
  }
  add(last, to, clear, 0);
  return out;
}
const parapet = 5.2;
const shell = [
  wall(west - bury, west + thin, front + 0.6, back + bury),
  wall(east - thin, east + bury, front + 0.6, service.z - service.w / 2),
  wall(east - thin, east + bury, service.z + service.w / 2, back + bury),
  wall(
    east - thin,
    east + bury,
    service.z - service.w / 2,
    service.z + service.w / 2,
    roofline,
    service.h,
    "lintel",
  ),
  wall(west + thin, east - thin, back - thin, back + bury),
  wall(west - bury, entrance.x - entrance.w / 2, front - 0.4, front + 0.6, parapet),
  wall(entrance.x + entrance.w / 2, east + bury, front - 0.4, front + 0.6, parapet),
  wall(
    entrance.x - entrance.w / 2,
    entrance.x + entrance.w / 2,
    front - 0.4,
    front + 0.6,
    parapet,
    entrance.h,
    "lintel",
  ),
  {
    ...wall(west - bury, east + bury, front + 0.6, back + bury, roofline, clear, "roof"),
    surface: "earth",
  },
];
const middle = [
  ...partition(
    corridor.north,
    west + thin,
    east - thin,
    inner.map((door) => [door.x, door.w]),
  ),
  ...partition(
    corridor.south,
    west + thin,
    east - thin,
    [...vaults].reverse().map((v) => [v.x, v.w]),
  ),
  ...[74, 86].map((x) => partition(x, front + 0.6, corridor.north - thin / 2, [], true)),
  ...[75, 85].map((x) => partition(x, corridor.south + thin / 2, back - thin, [], true)),
  // The lockers of the crew stand against this one.
  wall(west + thin, 69, 92.1, 92.4, clear, 0, "partition"),
].flat();
// The leaf of the open blast door stands against the front wall.
export const blastDoor = { x: 75.9, z: front - 0.62, w: 3.5, d: 0.4, h: 3 };
const steps = [
  [0, 3, 0.45],
  [3, retaining, 0.08],
];
const banks = steps.flatMap(([a, b, over]) => [
  wall(west - bury - b, west - bury - a, front - 0.1, front + 1.05, top + over, 0, "bank"),
  wall(east + bury + a, east + bury + b, front - 0.1, front + 1.05, top + over, 0, "bank"),
  wall(east + bury + a, east + bury + b, corridor.north - 1.05, corridor.north, top + over, 0, "bank"),
  wall(east + bury + a, east + bury + b, corridor.south, corridor.south + 1.05, top + over, 0, "bank"),
]);
// Cover and furniture: x, z, w, d, h and the surface.
export const furniture = [
  { id: "barrier", x: 78, z: 90.6, w: 3, d: 0.6, h: 1.2, surface: "stone" },
  { id: "barrier", x: 82.8, z: 93.4, w: 0.6, d: 2.8, h: 1.2, surface: "stone" },
  { id: "generator", x: 91.7, z: 91.7, w: 2, d: 3.4, h: 1.9 },
  { id: "tank", x: 87.1, z: 88.4, w: 1.3, d: 2.6, h: 1.7 },
  ...[87.8, 90.2].map((z) => ({ id: "bunk", x: 66.95, z, w: 1.1, d: 2.1, h: 1.85 })),
  ...[87.8, 90.4, 93].map((z) => ({ id: "bunk", x: 73.2, z, w: 1.1, d: 2.1, h: 1.85 })),
  { id: "cover", x: 75.2, z: 97.72, w: 1.7, d: 0.9, h: 1.15, surface: "wood" },
  { id: "cover", x: 85.6, z: 100.3, w: 1.7, d: 0.9, h: 1.15, surface: "wood" },
  { id: "shelf", x: 87.4, z: 107.3, w: 3, d: 0.6, h: 2 },
  { id: "shelf", x: 91.9, z: 107.3, w: 3, d: 0.6, h: 2 },
  { id: "table", x: 78.4, z: 107, w: 2.6, d: 1, h: 0.86, surface: "wood" },
  { id: "shelf", x: 83, z: 107.3, w: 3, d: 0.6, h: 2 },
  { id: "barrels", x: 67.4, z: 106.7, w: 1.7, d: 1.6, h: 1.05 },
  { id: "shelf", x: 72.6, z: 107.3, w: 3, d: 0.6, h: 2 },
].map((item) => ({ y: 0, surface: "metal", kind: "furniture", ...item }));
// Two air shafts stand on the roof.
export const shafts = [
  [72, 92],
  [88.5, 103],
].map(([x, z]) => ({ x, z, w: 1.3, d: 1.3, y: top, h: top + 1.1, kind: "shaft", surface: "stone" }));

export const bunkerWalls = [
  ...shell,
  ...middle,
  ...banks,
  { ...blastDoor, y: 0, kind: "blast", surface: "metal" },
  ...furniture,
  ...shafts,
];
// The three doors to the locked rooms, in the order of `vaults`.
export const vaultWalls = vaults.map(({ x, z, w, h }) => ({
  x,
  z,
  w,
  d: thin,
  y: 0,
  h,
  kind: "door",
  surface: "metal",
}));

export const indoors = (x, z) => x > west && x < east && z > front && z < back;
export const onRoof = (x, z) =>
  x > west - bury && x < east + bury && z > front + 0.6 && z < back + bury;

// Earth against three sides, and level lanes to both entrances. `natural` is
// the height that the hills give this vertex of the terrain.
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export function earthwork(x, z, natural) {
  if (x >= west && x <= east && z >= front && z <= back) return 0;
  const beside = Math.max(0, west - bury - x, x - east - bury);
  const away = Math.hypot(beside, Math.max(0, z - back - bury));
  // Upright beside the retaining walls, then sloping ever more gently.
  const slope = (off) => {
    const run = (beside - retaining + 1) * 0.9;
    return run <= 0.9 ? (off >= 1 ? 1 : 0) : ease(off / run);
  };
  let bank = top * (1 - ease((away - 3) / 9));
  if (z < front + 1) bank *= x < west || x > east ? 1 - slope(front + 1 - z) : 0;
  let h = Math.max(natural, bank);
  if (x > east) {
    const end = Math.max(0, x - 113);
    h *= Math.max(slope(Math.abs(z - service.z) - 2), ease(end / 5));
  }
  return h;
}

// Emergency lights: x, y, z, colour and strength. They light their own room.
const cool = [0.62, 0.95, 0.88],
  red = [1, 0.13, 0.07];
export const lamps = [
  { room: "hall", at: [77.2, 3.2, 92.4], color: cool, power: 2.3 },
  { room: "hall", at: [83.6, 3.2, 89.4], color: cool, power: 2 },
  { room: "hall", at: [80, 2.8, 96.6], color: red, power: 1.7 },
  { room: "crew", at: [70.2, 3.2, 91.6], color: cool, power: 2.4 },
  { room: "crew", at: [70, 2.8, 96.6], color: red, power: 0.9 },
  { room: "machine", at: [89.2, 3.2, 91.4], color: cool, power: 2.4 },
  { room: "machine", at: [90, 2.8, 96.6], color: red, power: 1.4 },
  { room: "corridor", at: [70, 3.2, 99], color: cool, power: 1.7 },
  { room: "corridor", at: [78, 3.2, 99], color: cool, power: 1.7 },
  { room: "corridor", at: [86.4, 3.2, 99], color: cool, power: 1.7 },
  { room: "corridor", at: [93.4, 2.9, 99], color: red, power: 1.6 },
  { room: "A", at: [89.6, 3.2, 104.4], color: cool, power: 2.3 },
  { room: "B", at: [80, 3.2, 104.4], color: cool, power: 2.3 },
  { room: "C", at: [70.4, 3.2, 104.4], color: cool, power: 2.3 },
];
export const isRed = ({ color }) => color === red;
