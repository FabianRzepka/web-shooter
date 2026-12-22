import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import R from "@dimforge/rapier3d-compat";
import { elevation, terrainDistance, terrainCollider } from "../src/terrain.js";
import { spawnPoints } from "../src/rules.js";
import { cabins, tunnels, barracks, tents } from "../src/sector.js";

test("Raid insertions, cabin floors, compound and extraction lanes stay level", () => {
  for (const { x, z } of spawnPoints) assert.equal(elevation(x, z), 0);
  for (const [x, z, w, d] of [...cabins, ...tents, barracks])
    for (let i = x - w / 2; i <= x + w / 2; i++)
      for (let j = z - d / 2; j <= z + d / 2; j++)
        assert.equal(elevation(i, j), 0);
  for (const t of tunnels)
    for (let x = t.west; x <= t.east; x++)
      for (let z = t.north; z <= t.south; z++) assert.equal(elevation(x, z), 0);
});

test("The south crest overlooks both cabins and breaks low lines of fire", () => {
  const top = elevation(0, 81);
  assert.ok(top > 5);
  const eye = new Vector3(0, top + 1.35, 81);
  for (const [x, z] of cabins) {
    const dir = new Vector3(x, 1, z).sub(eye);
    const length = dir.length();
    assert.equal(terrainDistance(eye, dir.normalize(), length), length);
  }
  const low = new Vector3(0, 1.35, 64);
  const south = new Vector3(0, 0, 1);
  const hit = terrainDistance(low, south, 30);
  assert.ok(hit > 4 && hit < 17);
  assert.ok(Math.abs(elevation(0, low.z + hit) - low.y) < 1e-6);
  assert.equal(terrainDistance(low, south, 4), 4);
  assert.equal(terrainDistance(eye, new Vector3(0, 1, 0), 30), 30);
});

test("Ragdolls and grazing projectiles follow the same terrain triangles", async () => {
  await R.init();
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  try {
    world.createCollider(terrainCollider(R));
    world.step();
    for (const [x, z] of [
      [-3.4, 74.9],
      [49.1, 39.4],
      [14.5, -82.6],
    ]) {
      const start = new Vector3(x, 10, z);
      const down = new Vector3(0, -1, 0);
      const hit = world.castRay(new R.Ray(start, down), 15, true);
      assert.ok(
        Math.abs(hit.timeOfImpact - terrainDistance(start, down, 15)) < 0.0001,
      );
    }
    const start = new Vector3(38.1, 2.4, 44.6);
    const dir = new Vector3(1, 0.02, -0.75).normalize();
    const hit = world.castRay(new R.Ray(start, dir), 30, true);
    assert.ok(
      Math.abs(hit.timeOfImpact - terrainDistance(start, dir, 30)) < 0.0001,
    );
  } finally {
    world.free();
  }
});
