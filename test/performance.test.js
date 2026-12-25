import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { wallIndex } from "../src/collision.js";
import { fabricNormals, indexOperator } from "../src/operatorBuffers.js";
import {
  detailLevel,
  operatorDetail,
  restHidden,
  restHiddenParts,
  updateStaticDetail,
} from "../src/detail.js";
import { crateRows } from "../src/crates.js";

test("Operator indexing preserves hard edges, tint seams, cloth masks and skin weights", () => {
  const mesh = new T.SphereGeometry(0.3, 24, 16).toNonIndexed();
  const n = mesh.attributes.position.count;
  mesh.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
  mesh.setAttribute("printMask", new T.Uint8BufferAttribute(new Uint8Array(n), 1, true));
  mesh.setAttribute("skinWeight", new T.Uint8BufferAttribute(new Uint8Array(n * 4), 4, true));
  for (let i = 0; i < 36; i++) {
    mesh.attributes.color.setX(i, i / 36);
    mesh.attributes.printMask.setX(i + 36, 1);
    mesh.attributes.skinWeight.setY(i + 72, 0.6);
    mesh.attributes.normal.setZ(i + 108, -1);
  }
  const original = mesh.clone();
  indexOperator(mesh);
  assert.ok(mesh.attributes.position.count < n / 2);
  assert.equal(mesh.index.count, n);
  const expanded = mesh.toNonIndexed();
  for (const [name, attr] of Object.entries(original.attributes)) {
    assert.equal(expanded.attributes[name].normalized, attr.normalized);
    assert.deepEqual(expanded.attributes[name].array, attr.array);
  }
});

test("Patrol torso and weapon LOD preserve joint weights, paint and scope restoration", () => {
  const root = new T.Group();
  const torso = new T.SkinnedMesh(new T.SphereGeometry(0.2, 64, 48));
  const gun = new T.Mesh(new T.SphereGeometry(0.04, 64, 48));
  torso.geometry.userData.operator = true;
  for (const [part, attr] of [[torso, "skinWeight"], [gun, "paintZone"]]) {
    const n = part.geometry.attributes.position.count;
    part.geometry.setAttribute(attr, new T.Uint8BufferAttribute(new Uint8Array(n * 4), 4));
    root.add(part);
  }
  const full = root.children.map(n => n.geometry);
  const update = operatorDetail(root);
  update(30 ** 2, 1);
  const middle = root.children.map(n => n.geometry);
  update(60 ** 2, 1);
  for (const [i, node] of root.children.entries()) {
    assert.ok(node.geometry.index.count < middle[i].index.count);
    assert.ok(middle[i].index.count < full[i].index.count);
    for (const [name, attr] of Object.entries(full[i].attributes))
      assert.equal(node.geometry.attributes[name], attr);
  }
  update(60 ** 2, 3.5);
  root.children.forEach((node, i) => assert.equal(node.geometry, full[i]));
});

test("A distant patrol keeps the color of its belt and armbands", () => {
  const body = new T.CylinderGeometry(0.12, 0.12, 0.6, 24, 40, true);
  const { count } = body.attributes.position;
  const belt = (i) => Math.abs(body.attributes.position.getY(i) - 0.11) < 0.025;
  const tint = new Float32Array(3 * count);
  for (let i = 0; i < count; i++) tint.fill(belt(i) ? 0.02 : 0.4, 3 * i, 3 * i + 3);
  body.setAttribute("color", new T.BufferAttribute(tint, 3));
  body.setAttribute("skinIndex", new T.Uint8BufferAttribute(new Uint8Array(4 * count), 4));
  body.setAttribute("skinWeight", new T.Uint8BufferAttribute(new Uint8Array(4 * count), 4));
  body.userData.operator = true;
  const node = new T.SkinnedMesh(body);
  operatorDetail(node)(60 ** 2, 1);
  const { array } = node.geometry.index;
  assert.ok(array.length < body.index.count / 3);
  const dark = array.filter(belt).length;
  assert.ok(dark > 24, `${dark} corners of the belt left`);
});

test("Local collision queries preserve wall order across cell seams, including wide walls and corners", () => {
  const walls = [
    { x: -16, z: 0, w: 0.1, d: 60 },
    { x: -8, z: -8, w: 32, d: 0.1 },
    { x: -16, z: -8, w: 0.2, d: 0.2 },
    { x: 73, z: 70, w: 10, d: 10 },
  ];
  const lookup = wallIndex(walls);
  for (const x of [-20, -16.01, -16, -15.99, 0, 8, 11.99, 12, 16, 70]) {
    for (const z of [-32, -8.01, -8, -7.99, 70]) {
      const local = lookup({ x, z }, 4);
      const intersects = (w) =>
        Math.abs(x - w.x) <= w.w / 2 + 4 && Math.abs(z - w.z) <= w.d / 2 + 4;
      assert.deepEqual(local.filter(intersects), walls.filter(intersects));
    }
  }
  assert.equal(lookup({ x: -16, z: -8 }).length, 3);
  assert.equal(lookup({ x: 0, z: 0 }, 120), walls);
});

test("Distant characters share a reduced mesh and return to full detail for scopes and close encounters", () => {
  const full = new T.SphereGeometry(0.13, 32, 20).toNonIndexed();
  const a = new T.Mesh(full),
    b = new T.Mesh(full);
  const updateA = operatorDetail(a),
    updateB = operatorDetail(b);
  updateA(60 ** 2, 1);
  assert.ok(
    a.geometry.index.count > 0 &&
      a.geometry.index.count < full.attributes.position.count,
  );
  assert.equal(a.geometry.attributes.position, full.attributes.position);
  assert.equal(b.geometry, full);
  updateB(60 ** 2, 1);
  assert.equal(a.geometry, b.geometry);
  updateA(60 ** 2, 3);
  assert.equal(a.geometry, full);
  updateB(36 ** 2, 1);
  assert.notEqual(b.geometry, full);
  updateB(25 ** 2, 1);
  assert.equal(b.geometry, full);
});

test("Indexed equipment has three shared detail levels and keeps its colors and pose", () => {
  const full = new T.SphereGeometry(0.13, 64, 40);
  full.userData.equipment = true;
  const a = new T.Mesh(full);
  const b = new T.Mesh(full);
  a.position.set(1, 2, 3);
  const first = operatorDetail(a);
  const second = operatorDetail(b);
  first(30 ** 2, 1);
  const middle = a.geometry;
  assert.ok(middle.index.count < full.index.count);
  second(30 ** 2, 1);
  assert.equal(b.geometry, middle);
  first(60 ** 2, 1);
  assert.ok(a.geometry.index.count < middle.index.count);
  assert.equal(a.geometry.attributes.normal, full.attributes.normal);
  assert.equal(a.geometry.attributes.uv, full.attributes.uv);
  assert.deepEqual(a.position.toArray(), [1, 2, 3]);
  const dropped = a.clone();
  const groundDetail = operatorDetail(dropped);
  groundDetail(5 ** 2, 1);
  assert.equal(dropped.geometry, full);
  assert.notEqual(a.geometry, full);
  first(60 ** 2, 3.5);
  assert.equal(a.geometry, full);
  assert.equal(b.geometry, middle);
});

test("Detail is stable across both transition bands and respects cell radius", () => {
  for (const [distance, current, expected] of [
    [23, 0, 0],
    [23, 1, 1],
    [20, 1, 0],
    [26, 0, 1],
    [36, 1, 1],
    [36, 2, 2],
    [33, 2, 1],
    [40, 0, 2],
  ])
    assert.equal(detailLevel(distance ** 2, 1, current), expected);
  const geometry = new T.BufferGeometry();
  geometry.setDrawRange(0, 240);
  const cell = {
    geometry,
    bounds: new T.Sphere(new T.Vector3(), 10),
    tiny: 30,
    nearOnly: 120,
    nearCount: 240,
    farCount: 156,
    level: 0,
  };
  const camera = new T.PerspectiveCamera();
  for (const [distance, zoom, start, count] of [
    [30, 1, 0, 240],
    [40, 1, 30, 210],
    [55, 1, 120, 156],
    [55, 3, 0, 240],
  ]) {
    camera.position.z = distance;
    updateStaticDetail([cell], camera, zoom);
    assert.deepEqual(geometry.drawRange, { start, count });
  }
});

test("Animated fabric normals match Three exactly after consecutive deformations", () => {
  const mesh = new T.CylinderGeometry(0.25, 0.07, 1, 32, 24);
  for (const bend of [0.2, -0.5, 0.1]) {
    const p = mesh.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + bend * p.getY(i) ** 2);
    const reference = mesh.clone();
    reference.computeVertexNormals();
    fabricNormals(mesh);
    assert.deepEqual(mesh.attributes.normal.array, reference.attributes.normal.array);
  }
});

test("Patrol detail shares indices while keeping each uniform independent", () => {
  const source = new T.SphereGeometry(0.2, 48, 32);
  const skin = new T.Uint8BufferAttribute(new Uint8Array(source.attributes.position.count * 4), 4);
  const pair = [0, 1].map(() => {
    const g = source.clone();
    g.userData.operator = true;
    g.setAttribute("skinIndex", skin);
    g.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(skin.count * 3), 3));
    const mesh = new T.Mesh(g);
    return { mesh, update: operatorDetail(mesh) };
  });
  for (const d of [30, 60]) {
    for (const bot of pair) bot.update(d ** 2, 1);
    const [a, b] = pair.map(bot => bot.mesh.geometry);
    assert.equal(a.index, b.index);
    assert.notEqual(a.attributes.color, b.attributes.color);
  }
});

test("Hidden objects rest and catch up on the first visible frame", () => {
  const scene = new T.Scene(),
    root = new T.Group(),
    child = new T.Group();
  scene.add(root);
  root.add(child);
  child.position.x = 1;
  restHidden(root);
  scene.updateMatrixWorld();
  assert.equal(child.matrixWorld.elements[12], 1);
  root.visible = false;
  root.position.x = 5;
  scene.updateMatrixWorld();
  assert.equal(child.matrixWorld.elements[12], 1);
  root.visible = true;
  scene.updateMatrixWorld();
  assert.equal(child.matrixWorld.elements[12], 6);
});

test("Hidden guns and parts of a fighter cost nothing until they are shown", () => {
  const hold = new T.Group(),
    guns = [0, 1].map(() => {
      const root = new T.Group(),
        parts = [0, 1].map(() => new T.Group().add(new T.Mesh()));
      hold.add(root.add(...parts));
      restHiddenParts(root);
      return { root, parts };
    });
  const [shown, spare] = guns;
  spare.root.visible = shown.parts[1].visible = false;
  const x = (part) => part.children[0].matrixWorld.elements[12];
  hold.position.x = 3;
  hold.updateMatrixWorld();
  assert.deepEqual([shown, spare].map((g) => g.parts.map(x)), [[3, 0], [0, 0]]);
  // The next frame after a respawn with the other gun is already right.
  shown.root.visible = false;
  spare.root.visible = true;
  hold.updateMatrixWorld();
  assert.deepEqual(spare.parts.map(x), [3, 3]);
  // The same for a part that a new kit adds.
  shown.root.visible = shown.parts[1].visible = true;
  hold.position.x = 4;
  hold.updateMatrixWorld();
  assert.deepEqual(shown.parts.map(x), [4, 4]);
});

test("Crates of one location share a mesh and keep their detail sections", () => {
  // Four sections as bake() leaves them, marked in the red channel.
  function crate(sections, x) {
    const count = sections.reduce((a, b) => a + b);
    const geometry = new T.BufferGeometry();
    const color = sections.flatMap((n, k) => Array(n).fill([k, 0, 0]).flat());
    geometry.setAttribute("position", new T.Float32BufferAttribute(Array(count).fill([x, 0, 0]).flat(), 3));
    geometry.setAttribute("normal", new T.Float32BufferAttribute(new Float32Array(3 * count), 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    geometry.setAttribute("finishId", new T.Uint8BufferAttribute(new Uint8Array(count), 1));
    const [tiny, near, shared] = sections;
    return {
      mesh: new T.Mesh(geometry),
      level: { tiny, nearOnly: tiny + near, nearCount: tiny + near + shared },
    };
  }
  const parent = new T.Group(),
    rows = crateRows(parent);
  rows.show([[crate([3, 6, 9, 3], 1), crate([6, 3, 3, 6], 9)], [crate([3, 3, 3, 3], 40)]]);
  assert.equal(parent.children.length, 2);
  const { geometry, level, ...cut } = rows.levels[0];
  const section = [...geometry.attributes.color.array].filter((_, i) => i % 3 === 0);
  assert.deepEqual(section, [9, 9, 12, 9].flatMap((n, k) => Array(n).fill(k)));
  assert.deepEqual([cut.tiny, cut.nearOnly, cut.nearCount, cut.farCount], [9, 18, 30, 21]);
  rows.show([[crate([3, 3, 3, 3], 40)]]);
  assert.equal(parent.children.length, 1);
  assert.equal(rows.levels.length, 1);
});
