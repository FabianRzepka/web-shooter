import test from "node:test";
import assert from "node:assert/strict";
import { Float32BufferAttribute, Group, Mesh, Vector3 } from "three";
import { bindWaist } from "../src/waist.js";
import { advanceGait, newGait } from "../src/movement.js";

test("Jacket follows the belt at the hem and the chest above the waist", () => {
  const body = new Group(),
    pelvis = new Group(),
    chest = new Group();
  body.add(pelvis, chest);
  const jacket = new Mesh();
  chest.add(jacket);
  const positions = new Float32BufferAttribute(
    [0.17, 0.08, 0.11, 0.17, 0.206, 0.11, 0.17, 0.36, 0.11],
    3,
  );
  jacket.geometry.setAttribute("position", positions);
  const torso = bindWaist(jacket, pelvis, chest);
  body.position.set(13, 1, -22);
  body.rotation.y = 1.24;
  for (const sign of [-1, 1]) {
    body.scale.x = sign;
    pelvis.position.set(0.048, 0.82, 0.02);
    pelvis.rotation.set(0, 0.36 * sign, 0.08);
    chest.position.set(-0.02, 0.84, -0.02);
    chest.rotation.set(-0.38, -0.47 * sign, -0.1);
    body.updateMatrixWorld(true);
    for (const [i, fraction] of [0, 0.5, 1].entries()) {
      const local = new Vector3().fromBufferAttribute(positions, i);
      const expected = local
        .clone()
        .applyMatrix4(pelvis.matrixWorld)
        .lerp(local.applyMatrix4(chest.matrixWorld), fraction);
      const actual = torso
        .getVertexPosition(i, new Vector3())
        .applyMatrix4(torso.matrixWorld);
      assert.ok(actual.distanceTo(expected) < (i === 1 ? 0.002 : 1e-8));
    }
  }
});

test("Running hips trail turns across the yaw boundary and settle without overshoot", () => {
  for (const sign of [-1, 1]) {
    const gait = newGait();
    const run = (yaw) => advanceGait(gait, 0, 0.1, sign * yaw, 1 / 60, 1, 0);
    run(Math.PI - 0.05);
    run(-Math.PI + 0.05);
    assert.ok(sign * gait.hipLag < -0.08 && sign * gait.hipLag > -0.1);
    for (let frame = 0; frame < 30; frame++) {
      const previous = sign * gait.hipLag;
      run(-Math.PI + 0.05);
      assert.ok(sign * gait.hipLag > previous && sign * gait.hipLag <= 0);
    }
    assert.ok(Math.abs(gait.hipLag) < 0.001);
  }
});
