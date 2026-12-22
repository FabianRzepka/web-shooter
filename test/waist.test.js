import test from "node:test";
import assert from "node:assert/strict";
import { Float32BufferAttribute, Group, Mesh, Vector3 } from "three";
import { bindSeat, bindWaist, seatWeights } from "../src/waist.js";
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

test("Trousers stay whole at the seam and follow their own thigh below it", () => {
  for (const x of [-0.2, -0.05, 0, 0.05, 0.2])
    for (const z of [-0.15, 0, 0.15]) {
      const belt = seatWeights(x, 0.05, z),
        thigh = seatWeights(x || 0.02, -0.31, z);
      assert.deepEqual(belt, [1, 0, 0]);
      assert.equal(thigh[x < 0 ? 1 : 2], 1);
    }
  const pelvis = new Group(),
    legs = [-0.11, 0.11].map((x) => {
      const hip = new Group();
      hip.position.x = x;
      pelvis.add(hip);
      return { hip };
    });
  const cloth = new Mesh();
  pelvis.add(cloth);
  const points = [0, -0.14, 0.02, 0.2, -0.3, 0.05, -0.2, 0.06, 0.1];
  cloth.geometry.setAttribute(
    "position",
    new Float32BufferAttribute(points, 3),
  );
  const seat = bindSeat(cloth, pelvis, legs);
  const weights = seat.geometry.getAttribute("skinWeight");
  for (let i = 0; i < 3; i++) {
    const sum = weights.getX(i) + weights.getY(i) + weights.getZ(i);
    assert.ok(Math.abs(sum - 1) < 1e-6);
  }
  legs[1].hip.rotation.x = 0.9;
  pelvis.updateMatrixWorld(true);
  const moved = seat.getVertexPosition(1, new Vector3());
  const expected = new Vector3(0.09, -0.3, 0.05).applyMatrix4(
    legs[1].hip.matrix,
  );
  assert.ok(moved.distanceTo(expected) < 1e-6);
});
