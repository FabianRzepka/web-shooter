import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { haze, moods, setMood, skyUniforms } from "../src/mood.js";
import { interiors, lamps, lit } from "../src/hospitalPlan.js";
import { hospitalLight } from "../src/hospitalLight.js";

const lights = () => ({
  sun: new T.DirectionalLight(),
  hemi: new T.HemisphereLight(),
  fill: new T.DirectionalLight(),
});

test("both moods describe the same values", () => {
  const shape = (o) => Object.keys(o).sort();
  assert.deepEqual(shape(moods.day), shape(moods.dusk));
  for (const part of ["sun", "shadow", "sky"])
    assert.deepEqual(shape(moods.day[part]), shape(moods.dusk[part]), part);
});

test("the range and the TDM hall get their neutral light back after a raid", () => {
  const scene = { fog: new T.FogExp2() },
    rig = lights();
  setMood("dusk", scene, rig);
  assert.equal(haze.amount, 1);
  setMood("day", scene, rig);
  assert.equal(haze.amount, 0);
  assert.equal(skyUniforms.amount.value, 0);
  assert.equal(rig.sun.color.getHex(), 0xffe3be);
  assert.equal(rig.sun.intensity, 3.64);
  assert.deepEqual(rig.sun.position.toArray(), new T.Vector3(-61, 69, -50).multiplyScalar(1.42).toArray());
  assert.equal(rig.hemi.intensity, 1.53);
  assert.equal(scene.fog.density, 0.0088);
});

test("the sun map of every mood covers the playable map", () => {
  for (const [name, { sun, shadow }] of Object.entries(moods)) {
    const camera = new T.OrthographicCamera(shadow.left, shadow.right, shadow.top, shadow.bottom, shadow.near, shadow.far);
    camera.position.set(...sun.at).multiplyScalar(sun.reach);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    for (const x of [-120, 120])
      for (const z of [-120, 120])
        for (const y of [0, 12]) {
          const p = new T.Vector3(x, y, z).project(camera);
          assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1, `${name} ${x} ${y} ${z}`);
        }
  }
});

test("the light of every hospital lamp ends inside the lit area", () => {
  for (const { at: [x, , z], reach } of lamps) {
    assert.ok(x - reach >= lit.west - 1e-6 && x + reach <= lit.east + 1e-6);
    assert.ok(z - reach >= lit.north - 1e-6 && z + reach <= lit.south + 1e-6);
  }
  assert.equal(interiors.length, 3);
});

test("the generated shader has no broken numbers", () => {
  assert.doesNotMatch(hospitalLight, /NaN|undefined|Infinity|--/);
});
