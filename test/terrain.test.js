import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import R from "@dimforge/rapier3d-compat";
import { elevation, terrainDistance, terrainCollider } from "../src/terrain.js";
import { spawnPoints } from "../src/rules.js";
import { cabins, tunnels, barracks, tents } from "../src/sector.js";
import { locations, places, warehouses } from "../src/locations.js";

test("Insertions, locations, cabins, supplies and extraction lanes stay level", () => {
  for (const { x, z } of spawnPoints) assert.equal(elevation(x, z), 0);
  for (const [x, z, w, d] of [
    ...cabins,
    ...tents,
    ...warehouses,
    ...locations.map((l) => [l.x, l.z, l.w, l.d]),
    barracks,
  ])
    for (let i = x - w / 2; i <= x + w / 2; i++)
      for (let j = z - d / 2; j <= z + d / 2; j++)
        assert.equal(elevation(i, j), 0);
  for (const { x, z } of places) assert.equal(elevation(x, z), 0);
  for (const t of tunnels)
    for (let x = t.west; x <= t.east; x++)
      for (let z = t.north; z <= t.south; z++) assert.equal(elevation(x, z), 0);
});

test("The ridge shields the bunker site and breaks low lines of fire", () => {
  const { x, z } = locations.find((l) => l.id === "bunker");
  const eye = new Vector3(x, 1.35, z);
  // Hills close the west, the south and the east. The road enters from the north.
  for (const [dx, dz] of [
    [-1, 0.05],
    [0.45, 1],
    [1, 0.1],
  ])
    assert.ok(terrainDistance(eye, new Vector3(dx, 0, dz).normalize(), 45) < 40);
  assert.equal(terrainDistance(eye, new Vector3(0, 0, -1), 30), 30);
  const south = new Vector3(0, 0, 1),
    low = new Vector3(8, 1.35, 64);
  const hit = terrainDistance(low, south, 30);
  assert.ok(hit > 4 && hit < 17);
  assert.ok(Math.abs(elevation(8, low.z + hit) - low.y) < 1e-6);
  assert.equal(terrainDistance(low, south, 4), 4);
  const crest = new Vector3(8, elevation(8, 80) + 1.35, 80);
  assert.ok(crest.y > 5);
  assert.equal(terrainDistance(crest, new Vector3(0, 1, 0), 30), 30);
});

test("Ragdolls and grazing projectiles follow the same terrain triangles", async () => {
  await R.init();
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  try {
    world.createCollider(terrainCollider(R));
    world.step();
    for (const [x, z] of [
      [6.4, 77.9],
      [51.1, 43.4],
      [29.5, -78.6],
    ]) {
      const start = new Vector3(x, 10, z);
      const down = new Vector3(0, -1, 0);
      const hit = world.castRay(new R.Ray(start, down), 15, true);
      assert.ok(
        Math.abs(hit.timeOfImpact - terrainDistance(start, down, 15)) < 0.0001,
      );
    }
    const start = new Vector3(38.1, 2.4, 49.6);
    const dir = new Vector3(1, 0.02, -0.75).normalize();
    const hit = world.castRay(new R.Ray(start, dir), 30, true);
    assert.ok(
      Math.abs(hit.timeOfImpact - terrainDistance(start, dir, 30)) < 0.0001,
    );
  } finally {
    world.free();
  }
});
