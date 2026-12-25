import { orient, footprint } from "./collision.js";
// Team deathmatch rules: classes, bot skill, scoring, spawns and the arena
// layout. No DOM or rendering here, so the whole match can run in tests.
import { arms, compatible, fresh, items, mountsFor, packedGun } from "./rules.js";
import { cargo, cargoWalls, deck, sandbagStack } from "./freight.js";
import { aimError } from "./botAim.js";

export const teamSize = 8;
export const scoreLimit = 75;
export const matchTime = 600;
export const respawnTime = 3.5;
// Two ways to play: respawns with a shared score, or one life per round.
export const kinds = [
  {
    id: "respawn",
    name: "Respawns",
    note: "First to " + scoreLimit + " kills",
  },
  { id: "rounds", name: "Rounds", note: "One life, first to 5 rounds" },
];
export const kindChoice = (id) =>
  kinds.some((k) => k.id === id) ? id : kinds[0].id;
export const roundLimit = 5;
export const roundTime = 120;
export const roundIntro = 3;
export const roundBreak = 4;
export const home = "blue",
  away = "red";

// Heaviest helmet and vest with every plate. Backpacks are off in this mode.
export const fullArmor = { helmet: "heavyHelmet", vest: "vest" };
// What the menu offers. The choice applies to everybody, bots included. Null leaves the slot empty.
export const armorChoices = {
  helmet: [null, "lightHelmet", "helmet", "heavyHelmet"],
  vest: [null, "basicVest", "lightVest", "vest"],
};
// Fall back to full armor for anything missing or unknown in a saved choice.
export const armorChoice = (saved) =>
  Object.fromEntries(
    Object.entries(armorChoices).map(([slot, ids]) => [
      slot,
      ids.includes(saved?.[slot]) ? saved[slot] : fullArmor[slot],
    ]),
  );
// What a fighter puts on: the chosen parts without the empty slots.
export const wornArmor = (armor = fullArmor) =>
  Object.fromEntries(Object.entries(armor).filter(([, id]) => items[id]));
const sidearm = { optic: "greenDot", muzzle: "phantom" };
export const classes = [
  {
    name: "Assault",
    gun: 0,
    note: "Fast and steady",
    mods: {
      optic: "greenDot",
      grip: "grip",
      muzzle: "phantom",
      stock: "heavyStock",
    },
  },
  {
    name: "Breacher",
    gun: 3,
    note: "Hits harder, kicks harder",
    mods: {
      optic: "greenDot",
      grip: "grip",
      muzzle: "comp",
      stock: "heavyStock",
    },
  },
  {
    // Ridge has a fixed scope, so only its sidearm carries the green dot.
    name: "Marksman",
    gun: 2,
    note: "Built-in 3.5× scope",
    mods: { muzzle: "phantom", bolt: "quickBolt" },
  },
  {
    // Honey Badger: wins up close, 35-round mag, fades past 15 m.
    name: "Rusher",
    gun: 4,
    note: "Fastest up close, 35 rounds",
    mods: {
      optic: "greenDot",
      grip: "angle",
      muzzle: "phantom",
      stock: "lightStock",
    },
  },
];
// Drop anything a weapon stops accepting instead of failing to spawn.
export function classMods({ gun, mods }) {
  return Object.fromEntries(
    Object.entries(mods).filter(([, id]) => compatible(gun, id)),
  );
}
// The player's own loadouts next to the classes. Every gun and part is free in
// this mode, as in the classes. Handguard chips stay a reward for raids.
export const loadoutCount = 3;
export const loadoutGuns = [0, 3, 4, 2];
export const loadoutMounts = (gun) =>
  mountsFor(gun).filter((slot) => slot !== "module");
export const loadoutParts = (gun, slot) =>
  Object.keys(items).filter(
    (id) => items[id].slot === slot && compatible(gun, id),
  );
const readParts = (gun, saved) =>
  Object.fromEntries(
    loadoutMounts(gun)
      .filter((slot) => loadoutParts(gun, slot).includes(saved?.[slot]))
      .map((slot) => [slot, saved[slot]]),
  );
// A saved loadout without anything unknown, or null for an empty slot.
const readLoadout = (saved) =>
  loadoutGuns.includes(saved?.gun)
    ? {
        gun: saved.gun,
        mods: readParts(saved.gun, saved.mods),
        side: readParts(1, saved.side),
      }
    : null;
export const loadoutChoice = (saved) =>
  Array.from({ length: loadoutCount }, (_, i) =>
    readLoadout(Array.isArray(saved) ? saved[i] : null),
  );
export const newLoadout = () => readLoadout({ ...classes[0], side: sidearm });
// Change the gun or one part. A new gun keeps the parts that also fit it.
export function editLoadout(loadout, { gun = loadout.gun, side, slot, id }) {
  const next = { gun, mods: { ...loadout.mods }, side: { ...loadout.side } };
  if (slot) next[side ? "side" : "mods"][slot] = id;
  return readLoadout(next);
}
// What the player can start with: the classes, then the loadouts or nulls.
export const choicesOf = (loadouts) => [
  ...classes,
  ...loadouts.map((l, i) => l && { ...l, name: "Loadout " + (i + 1) }),
];
export const classItem = (c) => packedGun(c.gun, classMods(c));
export function classKit(c, armor = fullArmor) {
  const p = fresh();
  p.primary = p.index = c.gun;
  p.sidearm = 1;
  p.mods[c.gun] = classMods(c);
  p.mods[1] = classMods({ gun: 1, mods: c.side ?? sidearm });
  p.ammo = arms.map((g) => g.capacity);
  p.issued.fill(true);
  p.reserve.fill(Infinity);
  Object.assign(p.worn, wornArmor(armor));
  Object.assign(p, { med: 1, armor: 2, bandage: 2 });
  return p;
}

// Bots in this mode react faster, settle sooner and hold longer bursts than
// the rival operators in a raid.
export const eliteAim = {
  error: (raider, engaged, round, gun) =>
    0.68 * aimError(true, engaged * 1.5, round, gun),
  burst: (raider, gun, random = Math.random) =>
    gun.auto ? 4 + Math.floor(random() * 4) : 1,
  pause: (raider, sniper, random = Math.random) =>
    sniper ? 2.4 : 0.34 + random() * 0.32,
  height: (raider, sniper, random = Math.random) =>
    !sniper && random() < 0.28 ? 1.645 : 1.16,
  reaction: (random = Math.random) => 0.17 + random() * 0.2,
};

const names = {
  [home]: ["Wolf", "Birch", "Hatch", "Moss", "Otter", "Pike", "Sable"],
  [away]: ["Viper", "Rust", "Crow", "Flint", "Ash", "Thorn", "Drake", "Jackal"],
};
// The player fills the last blue slot.
export const roster = [home, away].flatMap((team) =>
  names[team].map((name, i) => ({
    name,
    team,
  })),
);
const shuffled = (list, random) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// Draw a class for every bot of a match, in the order of the roster. Both teams
// get a marksman or neither does. The other classes come in shuffled sets, so
// no team is made of one class.
export function drawClasses(random = Math.random) {
  const sniper = classes.find((c) => c.gun === 2),
    others = classes.filter((c) => c !== sniper),
    marksmen = random() < 0.75;
  return [home, away].flatMap((team) => {
    const count = names[team].length,
      drawn = marksmen ? [sniper] : [];
    while (drawn.length < count) drawn.push(...shuffled(others, random));
    return shuffled(drawn.slice(0, count), random);
  });
}

export function createMatch(classIndex = 0, kind = "respawn") {
  const rounds = kind === "rounds";
  const line = (name, team) => ({ name, team, kills: 0, deaths: 0 });
  return {
    classIndex,
    kind,
    rounds,
    // Rounds go through intro, live and over. Respawn matches stay live.
    phase: rounds ? "intro" : "live",
    phaseTime: roundIntro,
    round: 1,
    roundWinner: null,
    time: rounds ? roundTime : matchTime,
    score: { [home]: 0, [away]: 0 },
    player: line("You", home),
    lines: roster.map((r) => line(r.name, r.team)),
    // The weapon of each kill by the player, for the TDM cards.
    guns: [],
    heads: [],
    downed: false,
    wait: 0,
    winner: null,
  };
}
// Scores go to the opposing team even when nobody can be credited.
export function scoreKill(match, killer, victim) {
  if (match.winner) return;
  victim.deaths++;
  if (killer && killer.team !== victim.team) killer.kills++;
  if (match.rounds) return;
  const team = victim.team === home ? away : home;
  if (++match.score[team] >= scoreLimit) match.winner = team;
}
export function tickMatch(match, dt) {
  if (match.winner) return;
  match.time = Math.max(0, match.time - dt);
  if (match.time) return;
  const { [home]: a, [away]: b } = match.score;
  match.winner = a === b ? "draw" : a > b ? home : away;
}
// Advance a round. Returns true when everybody has to start the next one.
export function tickRound(match, dt, living) {
  if (match.winner) return false;
  if (match.phase === "live") {
    match.time = Math.max(0, match.time - dt);
    const blue = living[home],
      red = living[away];
    if (match.time && blue && red) return false;
    // On time the team with more fighters left takes the round.
    match.roundWinner = blue === red ? "draw" : blue > red ? home : away;
    if (match.roundWinner !== "draw") match.score[match.roundWinner]++;
    match.phase = "over";
    match.phaseTime = roundBreak;
    return false;
  }
  if ((match.phaseTime -= dt) > 0) return false;
  if (match.phase === "intro") {
    match.phase = "live";
    return false;
  }
  if (match.score[match.roundWinner] >= roundLimit) {
    match.winner = match.roundWinner;
    return false;
  }
  match.round++;
  match.time = roundTime;
  match.roundWinner = null;
  match.phase = "intro";
  match.phaseTime = roundIntro;
  return true;
}
export const standings = (match, team) =>
  [match.player, ...match.lines]
    .filter((x) => x.team === team)
    .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);

// Freight hall. Blue approaches from +Z. Rotate the playable half so
// entrances, first contact distances and rooftop access match on both sides.
export const arenaWidth = 52,
  arenaDepth = 64,
  wallHeight = 12;
const blue = 0x246db3,
  red = 0xc94831,
  amber = 0xeaa126,
  slate = 0x476170;
const rad = Math.PI / 180;
function load(
  x,
  z,
  color,
  deg,
  open = false,
  y = 0,
  length = 8,
  alongZ = false,
) {
  return { ...cargo(x, z, color, alongZ, open, y, length), angle: deg * rad };
}
export const freight = [load(0, 0, amber, -20, true, deck, 11.2)];
export const layout = [];
function crate(x, z, y = 0, deg = 0) {
  const angle = deg * rad;
  freight.push({ x, z, y, angle, model: "woodCrate" });
  layout.push(
    orient(
      { x, z, y, w: 1.6, d: 1.6, h: y + 1.3, kind: "crate", surface: "wood" },
      angle,
    ),
  );
}
function sandbags(x, z, angle, width) {
  const stack = sandbagStack(x, z, angle, width, deck);
  freight.push(stack.item);
  layout.push(...stack.walls);
}
function bridge(x1, z1, x2, z2) {
  const x = (x1 + x2) / 2,
    z = (z1 + z2) / 2,
    angle = Math.atan2(x2 - x1, z2 - z1);
  const length = Math.hypot(x2 - x1, z2 - z1);
  // Set boards just above roof corrugations where the ends overlap.
  freight.push({ x, z, y: deck + 0.042, angle, model: "Gangway", length });
  layout.push(
    orient(
      {
        x,
        z,
        y: deck - 0.18,
        h: deck,
        w: 1.94,
        d: length,
        kind: "plank",
        surface: "wood",
      },
      angle,
    ),
  );
}
for (const s of [-1, 1]) {
  const team = s > 0 ? blue : red;
  const put = (x, z, ...args) => freight.push(load(s * x, s * z, ...args));
  const span = (x, z, u, v) => bridge(s * x, s * z, s * u, s * v);
  // A leaning stack over the entrance divides the first sight lines.
  put(-15.4, 26.5, slate, 8);
  put(0.9, 24.1, team, -9);
  put(14.9, 26.1, team, -8);
  put(6.9, 18.1, amber, -14, false, 0, 7);
  put(3.95, 20.85, team, 48, false, deck, 11);
  put(-5.9, 18, team, 18, false, 0, 6.2);
  for (const [x, end, color] of [
    [-14, 14, amber],
    [15.5, 13, team],
  ]) {
    put(x, end - 3, color, 0, false, 0, 6, true);
    freight.push({
      model: "Flight",
      x: x * s,
      z: s * (end + 2.8),
      y: 0,
      reverse: s < 0,
    });
    for (let i = 0; i < 16; i++)
      layout.push({
        x: s * x,
        z: s * (end + 5.6 - (i + 0.5) * 0.35),
        w: 2.4,
        d: 0.35,
        h: ((i + 1) * deck) / 16,
        y: 0,
        stair: true,
        kind: "stair",
        surface: "metal",
      });
  }
  // Face the opposite dock. Leave the outside shoulder of each roof
  // free for runners and keep the lower firing rest beside that lane.
  const turn = s < 0 ? Math.PI : 0;
  sandbags(s * 14.86, s * 10.78, turn, 1.56);
  sandbags(-s * 13.36, s * 11.25, turn + Math.PI, 1.56);
  const a = 22 * rad;
  sandbags(
    s * (14 - 1.08 * Math.cos(a) + 2.04 * Math.sin(a)),
    s * (1.08 * Math.sin(a) + 2.04 * Math.cos(a)),
    turn + Math.PI / 2 + a,
  );
  // Opposite bends on the two wings. One is a tunnel, the other forms
  // a solid pocket with space to circle back to the stairs.
  put(-5.9, 9.9, team, -31, false, 0, 6.4);
  put(7.2, 9.6, amber, 25, true, 0, 7);
  span(14.65, 8.9, 9.6, 8.5);
  span(2.88, 4.6, 4.85, 10.75);
  crate(-s * 8.7, s * 14.2, 0, -8);
  crate(s * 6.91, s * 8.99, deck, 25);
  // The upper tunnel and its piers share an axis perpendicular to the
  // ground passage. The diagonal walks terminate on solid roof sections.
  put(4.06, 1.48, team, -20, false, 0, 8, true);
  put(14, 0, slate, 22, true, 0, 8, true);
  span(5.35, 1.95, 14, 0);
  span(15.5, 7.35, 15.53, 3.38);
  span(-14, 8.45, -12.65, 3.25);
  put(21.6, 3.25, team, -9, false, 0, 6, true);
  put(-20.8, 11.6, slate, -17, false, 0, 6.5, true);
  crate(s * 25, -s * 6, 0, 10);
  crate(s * 25, -s * 6, 1.3, 10);
  crate(s * 20.2, -s * 3.2, 0, -12);
  crate(s * 21, s * 11.2, 0, 24);
  crate(s * 21, s * 11.2, 1.3, 24);
  crate(s * 7.2, -s * 3.6, 0, -20);
  crate(-s * 7.2, s * 3.6, 1.3, -20);
  crate(s * 0.6, s * 14, 0, 9);
  crate(s * 0.6, s * 14, 1.3, 9);
  crate(s * 22.6, s * 18.5, 0, -12);
}
for (const item of freight)
  if (item.model === "Through" || item.model === "Sealed")
    layout.push(...cargoWalls(item));
const X = arenaWidth / 2,
  Z = arenaDepth / 2;
export const perimeter = [
  [0, Z + 0.5, arenaWidth + 2, 1],
  [0, -Z - 0.5, arenaWidth + 2, 1],
  [X + 0.5, 0, 1, arenaDepth],
  [-X - 0.5, 0, 1, arenaDepth],
].map(([x, z, w, d]) => ({
  x,
  z,
  w,
  d,
  h: wallHeight,
  y: 0,
  kind: "edge",
  surface: "stone",
}));
perimeter.push({
  x: 0,
  z: 0,
  w: arenaWidth,
  d: arenaDepth,
  y: 12,
  h: 12.2,
  kind: "ceiling",
  surface: "metal",
});
export const navWalls = [
  ...layout,
  ...[-1, 1].flatMap((s) => [
    { x: s * (X + 50), z: 0, w: 100, d: 260, h: 1, y: 0 },
    { x: 0, z: s * (Z + 50), w: 260, d: 100, h: 1, y: 0 },
  ]),
];
// Face a clear exit on spawn, including when the base changes hands.
// Each row lists [x, yaw in degrees] from left to right at one depth.
const homeSpots = [
  [
    30.85,
    [
      [-17, 70],
      [-14, 65],
      [-11, 35],
      [-3, -35],
      [0, -45],
      [3, 35],
      [11, -35],
      [14, -70],
      [17, -70],
    ],
  ],
  [
    29.5,
    [
      [-16, 80],
      [-12, 75],
      [-2, -40],
      [2, 55],
      [12, -80],
      [16, -80],
    ],
  ],
];
export const spawns = homeSpots.flatMap(([z, row]) =>
  row.flatMap(([x, a]) => [
    { x, z, team: home, yaw: a * rad },
    { x: -x, z: -z, team: away, yaw: a * rad + Math.PI },
  ]),
);
const laneOf = (x) => (x < -8 ? "west" : x > 8 ? "east" : "mid");
export const goals = [
  [-21.5, 18],
  [-17.2, 5],
  [-14, 0],
  [-13, 3],
  [-17, 14],
  [23.4, 12],
  [15, 3],
  [11.8, 12.6],
  [17.2, 2],
  [0, 18.4],
  [-1, 7.6],
  [0, 2],
  [7.2, 0],
  [-5.6, 13.6],
  [4.4, 20.8],
].flatMap(([x, z]) => [
  { x, z, lane: laneOf(x) },
  { x: -x, z: -z, lane: laneOf(-x) },
]);
// The navigation grid covers the floor. Route one runner per flank onto
// a signed flight, across the high path and back down to the opposite grid.
export function highRoute(nav, spot, lane, cross) {
  const s = Math.sign(spot.z);
  const wing = lane === "west" ? -1 : 1;
  const approach = (side, flank) => {
    const east = side === flank;
    const x = flank * (east ? 15.5 : 14);
    return [
      { x, z: side * 20.5 },
      { x: x + flank * 0.79, z: side * (east ? 12.2 : 12.8) },
      { x: x + flank * 0.79, z: side * (east ? 9.6 : 10.1) },
      { x, z: side * (east ? 7.6 : 8.7) },
      { x: flank * (east ? 15.3 : 12.65), z: side * 3.25 },
      { x: flank * 14, z: 0 },
    ];
  };
  const entry = approach(s, wing);
  const path = nav.route(spot, entry.shift());
  if (!path) return [];
  path.push(...entry);
  const exit = approach(-s, cross ? -wing : wing);
  if (cross)
    path.push(
      { x: 5.35 * wing, z: 1.95 * wing },
      { x: -5.35 * wing, z: -1.95 * wing },
    );
  else exit.pop();
  return path.concat(exit.reverse());
}

// A capsule can reach one riser but cannot climb the side of the flight.
export function arenaStep(p, r, walls) {
  let top = 0;
  for (const w of walls) {
    if (!footprint(w, p.x, p.z, r)) continue;
    if (w.h <= p.y + (w.stair ? 0.18 : 0.001)) top = Math.max(top, w.h);
  }
  return Math.abs(top - p.y) < 0.18 ? top : p.y;
}
// Two of eight fighters take the middle, the rest work the flanks.
const laneShare = { west: 3, east: 3, mid: 2 };
export function pickLane(mates, random = Math.random) {
  const load = Object.entries(laneShare).map(([lane, share]) => ({
    lane,
    load:
      (mates.filter((b) => b.lane === lane).length + 0.5) / share +
      random() * 0.02,
  }));
  return load.sort((a, b) => a.load - b.load)[0].lane;
}
export const spawnYaw = ({ x, z, yaw }) => yaw ?? Math.atan2(-x, z);

// Prefer the own base, but leave it once opponents hold it or watch it.
export function pickSpawn(team, fighters, clear = null, random = Math.random) {
  let best = -Infinity,
    found = spawns[0];
  for (const s of spawns) {
    let nearest = 40,
      score = random() * 5 + (s.team === team ? 14 : 0);
    for (const f of fighters) {
      const d = Math.hypot(f.x - s.x, f.z - s.z);
      if (d < 1.6) score -= 200;
      if (f.team === team) continue;
      nearest = Math.min(nearest, d);
      if (d < 45 && clear?.(f, 1.35, s, 1.2)) score -= 16;
    }
    score += nearest - (nearest < 12 ? 40 : 0);
    if (score > best) {
      best = score;
      found = s;
    }
  }
  return found;
}
