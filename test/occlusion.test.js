import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { shadowInView } from "../src/castShadows.js";
import { moods } from "../src/mood.js";
import { covers, hiddenPerson, occlusion, solidWalls } from "../src/occlusion.js";

const wall = (x, z, w, d, h = 4.4, extra = {}) => ({
  x, z, w, d, h, y: 0,
  bounds: new T.Box3(new T.Vector3(x - w / 2, 0, z - d / 2), new T.Vector3(x + w / 2, h, z + d / 2)),
  ...extra,
});
const at = (x, z, y = 0) => new T.Vector3(x, y, z);

test("a person is left out only when one wall covers all of them", () => {
  const house = wall(0, 0, 12, 0.25);
  const eye = at(0, 8, 1.7);
  assert.equal(hiddenPerson(at(0, -5), eye, [house]), house);
  // Beside the wall, in front of it, and half behind its end.
  assert.equal(hiddenPerson(at(14, -5), eye, [house]), null);
  assert.equal(hiddenPerson(at(0, 3), eye, [house]), null);
  assert.equal(hiddenPerson(at(9.2, -4), eye, [house]), null);
});

test("a person behind a low wall or seen from above stays in the picture", () => {
  assert.equal(hiddenPerson(at(0, -20), at(0, 3, 2.6), [wall(0, 0, 12, 0.6, 2)]), null);
  assert.equal(hiddenPerson(at(0, -5), at(0, 8, 9), [wall(0, 0, 12, 0.25)]), null);
});

test("two walls with a gap between them hide nobody", () => {
  const walls = [wall(-4, 0, 7, 0.25), wall(4, 0, 7, 0.25)];
  assert.equal(hiddenPerson(at(0, -5), at(0, 8, 1.7), walls), null);
});

test("every point of a covered box is behind the wall", () => {
  let seed = 5;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let covered = 0;
  for (let k = 0; k < 4000; k++) {
    const { bounds } = wall(0, 0, 3 + rnd() * 12, 0.25 + rnd() * 3);
    const eye = at(rnd() * 20 - 10, 3 + rnd() * 12, 0.5 + rnd() * 2);
    const lo = at(rnd() * 20 - 10, -3 - rnd() * 30, 0),
      hi = lo.clone().add(new T.Vector3(1 + rnd(), 2, 1 + rnd()));
    if (!covers(bounds, eye, lo, hi)) continue;
    covered++;
    for (let i = 0; i < 20; i++) {
      const p = new T.Vector3(lo.x + rnd() * (hi.x - lo.x), lo.y + rnd() * (hi.y - lo.y), lo.z + rnd() * (hi.z - lo.z));
      const way = p.clone().sub(eye),
        hit = new T.Ray(eye, way.clone().normalize()).intersectBox(bounds, new T.Vector3());
      // A ray along the bottom edge may slip under the wall into the ground.
      assert.ok((hit && hit.distanceTo(eye) <= way.length()) || p.y < 0.01);
    }
  }
  assert.ok(covered > 100);
});

test("only standing, closed walls count as solid", () => {
  const good = wall(0, 0, 6, 0.25);
  const list = [good, wall(0, 0, 9, 0.1), wall(0, 0, 6, 0.6, 1.2), wall(0, 0, 5.7, 5.6, 10, { y: 7 }), wall(0, 0, 6, 1, 4, { angle: 0.4 })];
  assert.deepEqual(solidWalls(list), [good]);
});

test("a covered person is only away while the picture is collected", () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    root = new T.Group();
  camera.position.set(0, 1.7, 8);
  camera.updateMatrixWorld();
  root.position.set(0, 0, -5);
  scene.add(root);
  const cover = occlusion(scene, camera),
    bot = { hp: 100, root };
  cover.watch([wall(0, 0, 12, 0.25)], [bot]);
  // A later arrival must not end up behind the curtain.
  scene.add(new T.Group());
  const collect = () => {
    scene.onBeforeRender(null, scene, camera);
    const during = root.visible;
    assert.ok(scene.children.at(-1).isLOD);
    scene.children.at(-1).update(camera);
    return [during, root.visible];
  };
  assert.deepEqual(collect(), [false, true]);
  bot.hp = 0;
  assert.deepEqual(collect(), [true, true]);
  bot.hp = 100;
  cover.stop();
  assert.deepEqual(collect(), [true, true]);
});

test("a shadow is drawn while it or its person can be seen", () => {
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.045, 500);
  camera.position.set(0, 2, 0);
  camera.updateMatrixWorld();
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
  const sun = new T.Vector3(...moods.dusk.sun.at).normalize();
  assert.ok(shadowInView(at(0, -20), sun, frustum));
  assert.ok(!shadowInView(at(0, 20), sun, frustum));
  // The person stands left of the picture and the shadow falls into it.
  const from = at(-13.5, -10);
  assert.ok(!frustum.containsPoint(from));
  assert.ok(shadowInView(from, sun, frustum));
});

test("fog lets the far side of the map through in a raid", () => {
  const seen = (d) => Math.exp(-((moods.dusk.fog[1] * d) ** 2));
  assert.ok(seen(100) > 0.85);
  assert.ok(seen(200) > 0.5);
});
