import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { Box3, Group, MeshBasicMaterial, Object3D, Ray, Vector3 } from "three";
import {
  bunkerWalls,
  clear,
  corridor,
  drawSealed,
  entrance,
  furniture,
  indoors,
  inner,
  onRoof,
  rooms,
  service,
  top,
  vaults,
  vaultWalls,
} from "../src/bunkerPlan.js";
import { doorSet } from "../src/doors.js";
import { drawPlaces, locations } from "../src/locations.js";
import { navigation } from "../src/navigation.js";
import { pushOutside } from "../src/collision.js";
import { elevation, surface } from "../src/terrain.js";

const solid = (w) => ({
  ...w,
  bounds: new Box3(
    new Vector3(w.x - w.w / 2, w.y, w.z - w.d / 2),
    new Vector3(w.x + w.w / 2, w.h, w.z + w.d / 2),
  ),
});
function building() {
  const walls = bunkerWalls.map(solid),
    leaves = vaultWalls.map(solid);
  walls.push(...leaves);
  const doors = doorSet(vaults.map(({ id }, i) => ({ id, wall: leaves[i] })));
  return { walls, leaves, doors };
}
const plug = (gate, across) =>
  solid({
    x: gate.x,
    z: gate.z,
    w: across ? 1 : gate.w,
    d: across ? gate.w : 1,
    y: 0,
    h: 3,
  });
const inside = { x: 80, z: 99 };
const yard = { x: 80, z: 80 },
  lane = { x: 108, z: 99 };
const middleOf = (id) => {
  const { x0, x1, z0, z1 } = rooms.find((r) => r.id === id);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
};
const { posts, places, rounds } = locations.find((l) => l.id === "bunker");

test("The bunker keeps the size of its floor plan", () => {
  assert.ok(entrance.w >= 3 && service.w >= 2);
  assert.ok(clear >= 3.2 && clear <= 3.6);
  assert.equal(corridor.south - corridor.north, 4);
  assert.equal(posts.length, 5);
  assert.equal(posts.filter(([x, z]) => indoors(x, z)).length, 3);
  for (const [x, z] of [...posts, ...places])
    for (const w of bunkerWalls)
      assert.ok(
        w.y > 1.9 ||
          Math.abs(x - w.x) > w.w / 2 + 0.3 ||
          Math.abs(z - w.z) > w.d / 2 + 0.3,
        JSON.stringify([x, z, w]),
      );
});

test("Any of the three rooms can be locked, and a locked one holds no supplies", () => {
  const seen = new Set(Array.from({ length: 30 }, (_, i) => drawSealed(() => i / 30)));
  assert.deepEqual([...seen].sort(), ["A", "B", "C"]);
  for (const { id } of vaults)
    for (let i = 0; i < 40; i++) {
      const own = drawPlaces(undefined, undefined, id).filter((p) => p.at === "bunker");
      assert.equal(own.length, 6);
      assert.ok(own.every((p) => p.room !== id));
      assert.equal(own.filter((p) => p.room).length, 2);
    }
});

test("Bots reach every open room through both entrances and never the locked one", () => {
  for (const { id: sealed } of vaults)
    for (const closed of [null, "entrance", "service"]) {
      const { walls, doors } = building();
      if (closed === "entrance") walls.push(plug(entrance));
      if (closed === "service") walls.push(plug(service, true));
      doors.seal(sealed);
      const nav = navigation(walls);
      for (const from of [yard, lane, inside])
        for (const { id } of rooms) {
          const path = nav.route(from, middleOf(id));
          assert.equal(!!path, id !== sealed, [sealed, closed, id].join());
        }
      // Guards walk between their posts and up to all supplies.
      for (const [x, z] of [...posts, ...rounds]) assert.ok(nav.open(x, z), [x, z].join());
      for (const [x, z, , , room] of places)
        assert.equal(!!nav.route(yard, { x, z: z + 1.5 }), room !== sealed);
    }
});

test("A door agrees with movement, bullets, sight and routes on being shut", () => {
  const { walls, leaves, doors } = building();
  doors.seal("B");
  const nav = navigation(walls);
  let told = 0;
  doors.watch(nav.refresh);
  doors.watch(() => told++);
  const index = vaults.findIndex((v) => v.id === "B"),
    { x, z } = vaults[index];
  const shot = new Ray(new Vector3(x, 1.4, z - 2), new Vector3(0, 0, 1));
  const stopped = () =>
    walls.some((w) => {
      const at = shot.intersectBox(w.bounds, new Vector3());
      return at && at.z < z + 2;
    });
  function walk() {
    const v = { x, y: 0, z: z - 1 };
    for (let i = 0; i < 60; i++) {
      v.z += 0.04;
      for (const w of walls)
        if (v.y < w.h && v.y + 1.91 >= w.y) pushOutside(w, v, 0.33);
    }
    return v.z > z + 0.5;
  }
  const state = () => [
    doors.isShut("B"),
    stopped(),
    !walk(),
    !nav.route(inside, { x, z: z + 3 }),
    leaves[index].h > 0,
  ];
  assert.deepEqual(state(), Array(5).fill(true));
  doors.set("B", false);
  assert.deepEqual(state(), Array(5).fill(false));
  doors.set("B", false);
  assert.equal(told, 1);
  doors.set("B", true);
  assert.deepEqual(state(), Array(5).fill(true));
  assert.equal(told, 2);
});

test("Earth lies against three sides, and every steep drop hides in a wall", () => {
  for (const [x, z] of [
    [64, 97],
    [96, 92],
    [96, 105],
    [80, 110],
  ])
    assert.ok(Math.abs(elevation(x, z) - top) < 1e-3);
  for (let x = 66; x <= 94; x++)
    for (let z = 79; z <= 108; z++) assert.equal(elevation(x, z), 0);
  for (let x = 95; x < 112; x++) assert.equal(elevation(x, service.z), 0);
  assert.equal(surface(80, 97), top);
  assert.ok(onRoof(80, 97) && !onRoof(80, 84));
  for (let x = 52; x < 112; x++)
    for (let z = 76; z < 118; z++)
      for (const [u, v] of [
        [1, 0],
        [0, 1],
      ]) {
        const drop = Math.abs(elevation(x, z) - elevation(x + u, z + v));
        if (drop < 2.4) continue;
        const at = [x + u / 2, z + v / 2];
        assert.ok(
          bunkerWalls.some(
            (w) =>
              w.y === 0 &&
              w.h + 0.02 >= Math.max(elevation(x, z), elevation(x + u, z + v)) &&
              Math.abs(at[0] - w.x) <= w.w / 2 &&
              Math.abs(at[1] - w.z) <= w.d / 2,
          ),
          at.join() + " drops " + drop,
        );
      }
});

test("Furniture leaves the doorways free", () => {
  for (const gate of [entrance, ...vaults, ...inner])
    for (const w of furniture)
      assert.ok(
        Math.abs(w.x - gate.x) > w.w / 2 + 0.9 || Math.abs(w.z - gate.z) > w.d / 2 + 1.1,
        w.id + JSON.stringify(gate),
      );
});

// Two surfaces of different paint in one plane flicker against each other.
test("No two visible surfaces of the bunker lie in the same plane", async () => {
  // Vite turns pictures into addresses, and the glow texture is drawn while the
  // module loads. Neither has a part in this.
  const pictures = `export const load = (url, context, next) =>
    /\\.(webp|png|jpg)$/.test(url)
      ? { format: "module", source: "export default ''", shortCircuit: true }
      : next(url, context);`;
  register("data:text/javascript," + encodeURIComponent(pictures));
  const context = {
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {},
  };
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  const { buildBunker } = await import("../src/bunker.js");
  delete globalThis.document;
  const stat = new Group(),
    scene = new Group();
  buildBunker(scene, stat, {
    block: (x, z, w, d, h, y = 0) => solid({ x, z, w, d, h, y }),
    label: () => new Object3D(),
    earth: new MeshBasicMaterial(),
  });
  const parts = [];
  stat.updateMatrixWorld(true);
  stat.traverse((o) => {
    if (!o.isMesh || o.geometry.type === "CylinderGeometry") return;
    parts.push({ box: new Box3().setFromObject(o), color: o.material.color.getHex() });
  });
  assert.ok(parts.length > 200);
  const axes = ["x", "y", "z"],
    middle = new Vector3();
  for (const [i, a] of parts.entries())
    for (const b of parts.slice(i + 1)) {
      if (a.color === b.color || !a.box.intersectsBox(b.box)) continue;
      const shared = a.box.clone().intersect(b.box);
      for (const n of axes)
        for (const side of ["min", "max"]) {
          if (Math.abs(a.box[side][n] - b.box[side][n]) > 0.001) continue;
          const [u, v] = axes.filter((k) => k !== n);
          if ((shared.max[u] - shared.min[u]) * (shared.max[v] - shared.min[v]) < 0.02) continue;
          // Seen only if nothing covers it and it is above the ground.
          shared.getCenter(middle);
          middle[n] = a.box[side][n] + (side === "max" ? 0.005 : -0.005);
          if (middle.y < 0 || parts.some(({ box }) => box.containsPoint(middle))) continue;
          assert.fail(`${n} ${side} at ${middle.toArray().map((k) => k.toFixed(2))}`);
        }
    }
});
