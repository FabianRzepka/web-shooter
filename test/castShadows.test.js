import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { castShadows, castUniforms, reach } from "../src/castShadows.js";
import { moods } from "../src/mood.js";

const quiet = {
  shadowMap: { needsUpdate: false },
  getRenderTarget: () => null,
  setRenderTarget() {},
  render() {},
};
const axis = new T.Vector3(...[moods.dusk.sun.at ?? [-0.752, 0.345, -0.562]].flat()).normalize();
const person = (x, z) => {
  const mesh = new T.Mesh(new T.BoxGeometry(0.5, 1.8, 0.5));
  mesh.position.set(x, 0.9, z);
  mesh.castShadow = true;
  return mesh;
};
const inside = (x, y, z) => {
  const p = new T.Vector3(x, y, z).applyMatrix4(castUniforms.castMatrix.value);
  return [p.x, p.y, p.z].every((v) => v > 0 && v < 1);
};

test("the shadow map of characters covers everyone near the player", () => {
  const cast = castShadows(quiet);
  const movers = [person(0, 0), person(20, 5)];
  cast.draw(movers, new T.Vector3(30, 0, -12), axis);
  assert.equal(castUniforms.castState.value.x, 1);
  for (let a = 0; a < 6.28; a += 0.3)
    for (const y of [0, 1.8])
      assert.ok(inside(30 + 30 * Math.cos(a), y, -12 + 30 * Math.sin(a)), `angle ${a}`);
  assert.ok(reach > 30);
  cast.off();
  assert.equal(castUniforms.castState.value.x, 0);
});

test("everyone is marked at the start and later changes are picked up in turn", () => {
  const cast = castShadows(quiet);
  const movers = [person(0, 0), person(4, 0)];
  cast.draw(movers, new T.Vector3(), axis, true);
  assert.ok(movers.every((m) => m.layers.isEnabled(3) && m.layers.isEnabled(0)));
  const hat = person(0, 0);
  movers[1].add(hat);
  cast.draw(movers, new T.Vector3(), axis);
  cast.draw(movers, new T.Vector3(), axis);
  assert.ok(hat.layers.isEnabled(3));
  // The scene keeps its people: they are only listed for the shadow pass.
  assert.equal(movers[0].parent, null);
});
