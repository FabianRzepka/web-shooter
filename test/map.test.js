import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import {
  drawGoldZone,
  drawPlaces,
  lockedPlaces,
  locationAt,
  locations,
  places,
  roadDistance,
  roadside,
  warehouses,
  wild,
} from "../src/locations.js";
import { dropsCard, rollSupply, stockPlace } from "../src/loot.js";
import { baseId, cargoLimit, drawExit, exits, items, spawnPoints } from "../src/rules.js";
import { barricades, fence, limit, sandbags, tunnels, vehicles } from "../src/sector.js";
import { cargoWalls, deliveries, sandbagStack } from "../src/freight.js";
import { bunkerWalls } from "../src/bunkerPlan.js";
import { posts } from "../src/ai.js";
import { navigation } from "../src/navigation.js";
import { footprint, setWall } from "../src/collision.js";

const between = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const mouths = exits.map(({ x, z }) => ({ x: Math.sign(x) * limit, z }));
function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

test("Five locations stand clearly apart and keep their guards", () => {
  assert.equal(locations.length, 5);
  for (const a of locations) {
    for (const b of locations)
      if (a !== b) assert.ok(between(a, b) >= 85, a.id + " " + b.id);
    for (const [x, z] of a.posts) assert.equal(locationAt(x, z), a);
  }
  assert.equal(posts.length, 16);
});

test("Insertions lie far from the exits and the bunker", () => {
  const bunker = locations.find((l) => l.id === "bunker");
  assert.equal(spawnPoints.length, 8);
  for (const p of spawnPoints) {
    for (const target of [...mouths, bunker])
      assert.ok(between(p, target) >= 60, JSON.stringify([p, target]));
    for (const [x, z] of posts) assert.ok(between(p, { x, z }) > 35);
  }
  // Either tunnel, whatever the start.
  assert.equal(drawExit(() => 0), exits[0]);
  assert.equal(drawExit(() => 0.499), exits[0]);
  assert.equal(drawExit(() => 0.5), exits[1]);
  assert.equal(drawExit(() => 0.999), exits[1]);
});

test("Every raid draws the planned supplies, mostly away from the roads", () => {
  const rng = random(4127),
    seen = new Set();
  for (let i = 0; i < 400; i++) {
    const start = spawnPoints[i % spawnPoints.length];
    const active = drawPlaces(rng, start);
    assert.equal(new Set(active).size, active.length);
    assert.equal(active.length, 35);
    for (const l of [...locations, { id: "wild", active: wild.active }])
      assert.equal(active.filter((p) => p.at === l.id).length, l.active);
    const starter = active.filter((p) => p.at === "start");
    assert.equal(starter.length, 1);
    assert.ok(between(starter[0], start) < 4);
    const near = active.filter((p) => roadDistance(p.x, p.z) < roadside);
    assert.ok(near.length <= active.length / 4);
    assert.equal(active.filter((p) => p.type === "cabin").length, 2);
    active.forEach((p) => seen.add(p));
    for (const id of ["A", "B", "C"]) lockedPlaces(id).forEach((p) => seen.add(p));
  }
  assert.equal(seen.size, places.length);
});

test("A third of the raids has a gold zone, far richer than a plain location, and an average map is worth as much as before", () => {
  const rng = random(9173),
    raids = 9000,
    sums = { all: 0, gold: 0, plain: 0 };
  const drawn = new Set();
  let zones = 0,
    plain = 0;
  for (let i = 0; i < raids; i++) {
    const golden = drawGoldZone(rng);
    if (golden) {
      zones++;
      drawn.add(golden);
    }
    plain += golden ? 4 : 5;
    for (const place of drawPlaces(rng, spawnPoints[i % 8])) {
      let worth = 0;
      for (const id of stockPlace(place, golden, rng)) worth += items[id].value ?? 0;
      sums.all += worth;
      if (place.at === golden) sums.gold += worth;
      else if (place.at !== "wild" && place.at !== "start") sums.plain += worth;
    }
  }
  assert.equal(drawn.size, 5);
  assert.ok(Math.abs(zones / raids - 0.35) < 0.02, String(zones / raids));
  // 154,000 cr before the bunker and the zone, see docs/ECONOMY.md.
  const all = sums.all / raids;
  assert.ok(all > 146000 && all < 160000, String(all));
  assert.ok(sums.gold / zones > 2.2 * (sums.plain / plain), JSON.stringify(sums));
});

test("A raid without a gold zone stocks every place, and no guard doubles the card", () => {
  assert.equal(drawGoldZone(() => 0.35), null);
  assert.equal(drawGoldZone(() => 0.34), locations[1].id);
  const rng = random(611);
  for (const place of places)
    for (let i = 0; i < 20; i++) {
      const list = stockPlace(place, null, rng);
      assert.ok(list.length && list.every((id) => items[baseId(id)]), place.type);
    }
  for (const post of ["hospital", "works", "depot"]) {
    assert.equal(dropsCard(post, null, () => 0.039), true);
    assert.equal(dropsCard(post, null, () => 0.041), false);
  }
});

test("Trunks keep their size, and entry crates and weapon cases their contents", () => {
  for (const golden of ["barracks", "works", null]) {
    const trunk = stockPlace({ type: "trunk", at: "barracks" }, golden, () => 0);
    assert.equal(cargoLimit(trunk), 12);
    for (const [type, at] of [["starter", "start"], ["cabin", "wild"], ["vault", "bunker"]])
      assert.deepEqual(stockPlace({ type, at }, golden, () => 0), rollSupply(type, () => 0));
  }
});

test("Single caches stand off the roads and at least 15 m apart", () => {
  const single = places.filter((p) => p.at === "wild");
  for (const p of single) {
    assert.ok(roadDistance(p.x, p.z) >= roadside);
    assert.equal(locationAt(p.x, p.z), undefined);
    for (const other of places)
      if (other !== p) assert.ok(between(p, other) >= 15);
  }
});

test("Every trunk belongs to a parked truck", () => {
  const trunks = places.filter((p) => p.type === "trunk");
  assert.equal(trunks.length, vehicles.length);
  for (const [x, z] of vehicles)
    assert.ok(trunks.some((p) => p.x === x && Math.abs(p.z - z - 2.58) < 0.01));
});

// Footprints from the layout data. scripts/ai-check.mjs repeats the routes
// with every wall and tree of the finished world.
function solids() {
  const walls = [];
  const add = (x, z, w, d, h, y = 0) =>
    walls.push({
      x,
      z,
      w,
      d,
      h,
      y,
      bounds: new Box3(
        new Vector3(x - w / 2, y, z - d / 2),
        new Vector3(x + w / 2, h, z + d / 2),
      ),
    });
  for (const [x, z, w, d, h] of barricades) add(x, z, w, d, h);
  for (const [x, z] of vehicles) add(x, z, 2.52, 5.04, 2.13);
  for (const [x, z, X, Z] of fence)
    add((x + X) / 2, (z + Z) / 2, X - x + 0.16, Z - z + 0.16, 3.16);
  for (const [x, z, w, d] of warehouses) {
    add(x, z - d / 2, w, 0.25, 4.4);
    for (const s of [-1, 1]) {
      add(x + (s * w) / 2, z, 0.24, d, 4.4);
      add(x + s * (w / 4 + 1), z + d / 2, w / 2 - 2, 0.25, 4.4);
    }
  }
  for (const { x, z, w, d, h, y } of bunkerWalls) add(x, z, w, d, h, y);
  walls.push(...deliveries.flatMap(cargoWalls));
  walls.push(...bags());
  return walls;
}
const bags = () => sandbags.flatMap((at) => sandbagStack(...at).walls);
const travelled = (from, path) =>
  path.reduce(
    ([length, last], p) => [length + between(last, p), p],
    [0, from],
  )[0];

test("Bots find a way between all locations, insertions and both exits", () => {
  const nav = navigation(solids());
  const goals = [
    ...locations.map((l) => ({ x: l.posts[0][0], z: l.posts[0][1] })),
    ...exits,
  ];
  for (const from of [...goals, ...spawnPoints])
    for (const to of goals) {
      if (from === to) continue;
      const path = nav.route(from, to);
      assert.ok(path, JSON.stringify([from, to]));
      assert.ok(between(path.at(-1), to) < 0.8);
      assert.ok(travelled(from, path) >= between(from, to) - 1);
    }
});

test("Sandbags cover the way to both tunnels and leave the tunnels free", () => {
  const nav = navigation(solids());
  for (const t of tunnels) {
    const own = sandbags.filter(([, z]) => Math.abs(z - t.z) < 5);
    assert.equal(own.length, 3);
    assert.ok(own.every(([x]) => x * t.side > limit - 15 && x * t.side < limit - 3));
    for (const [x, z] of own)
      for (const p of [...spawnPoints, ...places])
        assert.ok(between(p, { x, z }) > 4);
    const walls = bags();
    const blocked = (x, z, pad = 0) => walls.some((w) => footprint(w, x, z, pad));
    for (let along = -15; along <= 25; along += 0.1) {
      const x = t.side * (limit + along);
      let free = 0,
        widest = 0;
      for (let off = -5; off <= 5; off += 0.05) {
        free = blocked(x, t.z + off) ? 0 : free + 0.05;
        widest = Math.max(widest, free);
        if (Math.hypot(along - 13, off) < 3.6) assert.ok(!blocked(x, t.z + off));
        // The shutter comes down here.
        if (Math.abs(along - 1.4) < 0.6) assert.ok(!blocked(x, t.z + off));
      }
      assert.ok(widest >= 1.6, [t.name, along, widest].join());
    }
    // Around the bags up to the far end, not only to the flare.
    const end = { x: t.side * (limit + 24), z: t.z };
    assert.ok(nav.route({ x: t.side * (limit - 16), z: t.z }, end));
  }
});

test("A length limit and a walled-in goal give the same answer without a long search", () => {
  const box = { x: 40, z: 30, y: 0, h: 2 };
  const walls = [
    ...solids(),
    ...[-1, 1].flatMap((s) => [
      { ...box, x: 40 + 3 * s, w: 0.4, d: 6.4 },
      { ...box, z: 30 + 3 * s, w: 6.4, d: 0.4 },
    ]),
  ];
  const nav = navigation(walls);
  assert.ok(nav.open(40, 30));
  assert.equal(nav.route({ x: 0, z: 0 }, { x: 40, z: 30 }), null);
  const from = { x: -63, z: -78 },
    rng = random(77);
  let short = 0;
  for (let i = 0; i < 300; i++) {
    const to = { x: -53 + (rng() - 0.5) * 70, z: -85 + (rng() - 0.5) * 60 };
    const path = nav.route(from, to),
      bounded = nav.route(from, to, 30);
    if (path && travelled(from, path) <= 30) {
      short++;
      assert.deepEqual(bounded, path);
    }
  }
  assert.ok(short > 50);
});

test("A shutter and an unused crate leave navigation and return", () => {
  const [east] = tunnels;
  const walls = solids();
  const x = east.side * (limit + 1.4);
  const gate = {
    x,
    z: east.z,
    w: 0.5,
    d: 10,
    y: 0,
    h: 5.6,
    bounds: new Box3(
      new Vector3(x - 0.25, 0, east.z - 5),
      new Vector3(x + 0.25, 5.6, east.z + 5),
    ),
  };
  walls.push(gate);
  const nav = navigation(walls),
    from = { x: 100, z: -90 };
  assert.equal(nav.route(from, exits[0]), null);
  setWall(gate, false);
  nav.refresh();
  assert.ok(nav.route(from, exits[0]));
  assert.ok(gate.h < 0 && gate.bounds.max.y < 0);
  setWall(gate, true);
  nav.refresh();
  assert.equal(nav.route(from, exits[0]), null);
  assert.deepEqual([gate.y, gate.h, gate.bounds.max.y], [0, 5.6, 5.6]);
});
