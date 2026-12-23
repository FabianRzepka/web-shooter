import test from "node:test";
import assert from "node:assert/strict";
import {
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  Vector3,
} from "three";
import {
  bindSeat,
  bindWaist,
  kneeWeights,
  pressedJacket,
  seatWeights,
} from "../src/waist.js";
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
  // The jacket is kept in metres, its points are given in chest space.
  jacket.geometry.setAttribute("position", positions.clone());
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
      const knee = new Group();
      knee.position.y = -0.428;
      hip.add(knee);
      return { hip, knee };
    });
  const cloth = new Mesh();
  pelvis.add(cloth);
  const points = [0, -0.14, 0.02, 0.2, -0.24, 0.05, -0.2, 0.06, 0.1, -0.11, -0.428, -0.07, 0.11, -0.6, 0];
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
  const expected = new Vector3(0.09, -0.24, 0.05).applyMatrix4(
    legs[1].hip.matrix,
  );
  assert.ok(moved.distanceTo(expected) < 1e-6);
  // The back of a folded knee keeps its distance to the joint, the calf stays
  // rigid on the shin.
  legs[0].knee.rotation.x = -1.6;
  legs[1].knee.rotation.x = -1.6;
  pelvis.updateMatrixWorld(true);
  const joint = legs[0].knee.getWorldPosition(new Vector3());
  assert.ok(Math.abs(seat.getVertexPosition(3, new Vector3()).distanceTo(joint) - 0.07) < 1e-6);
  const calf = new Vector3(0, -0.172, 0).applyMatrix4(legs[1].knee.matrixWorld);
  assert.ok(seat.getVertexPosition(4, new Vector3()).distanceTo(calf) < 1e-6);
});

test("The knee passes smoothly from the thigh over the kneecap to the shin", () => {
  assert.deepEqual(kneeWeights(0.2), [0, 0]);
  assert.deepEqual(kneeWeights(0), [1, 0]);
  assert.deepEqual(kneeWeights(-0.2), [0, 1]);
  let last = 0;
  for (let y = 0.2; y > -0.2; y -= 0.005) {
    const [cap, shin] = kneeWeights(y);
    // Turned share of the knee angle, half of it on the kneecap.
    const share = cap / 2 + shin;
    assert.ok(cap + shin < 1 + 1e-9 && share >= last - 1e-9 && share - last < 0.06);
    last = share;
  }
  // The hollow behind the knee folds at the joint, so the back of the thigh
  // stays with the hip.
  assert.ok(kneeWeights(0.08, -0.08)[0] > 0.5);
  assert.deepEqual(kneeWeights(0.08, 0.08), [0, 0]);
  assert.deepEqual(kneeWeights(-0.08, 0.08), [0, 1]);
});

test("A bent knee pulls the folds in front of it tight and leaves the rest", () => {
  const pelvis = new Group();
  const legs = [-1, 1].map((side) => {
    const hip = new Group(),
      knee = new Group();
    hip.position.set(side * 0.116, -0.05, 0);
    knee.position.y = -0.4;
    pelvis.add(hip.add(knee));
    return { hip, knee };
  });
  // A pleated tube around the left leg.
  const cloth = new Mesh(new CylinderGeometry(0.08, 0.08, 0.6, 24, 40, true));
  const position = cloth.geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const pleat = 1 + 0.1 * Math.sin(position.getY(i) * 110);
    position.setXYZ(
      i,
      position.getX(i) * pleat - 0.116,
      position.getY(i) - 0.4,
      position.getZ(i) * pleat,
    );
  }
  cloth.geometry.computeVertexNormals();
  const seat = bindSeat(cloth, pelvis, legs);
  legs[0].knee.rotation.x = -0.2;
  legs[1].knee.rotation.x = -1.6;
  seat.userData.tense();
  assert.deepEqual(seat.morphTargetInfluences, [0, 1]);
  const [left, right] = seat.geometry.morphAttributes.position;
  assert.ok(right.array.every((v) => v === 0));
  const girth = { loose: [], tight: [] };
  for (let i = 0; i < position.count; i++) {
    const moved = Math.hypot(left.getX(i), left.getY(i), left.getZ(i)),
      y = position.getY(i) + 0.4;
    if (position.getZ(i) > 0.05 || y > 0.27) assert.equal(moved, 0);
    assert.ok(moved < 0.025);
    if (position.getZ(i) > -0.06 || Math.abs(y) > 0.05) continue;
    const at = (part) =>
      Math.hypot(position.getX(i) + 0.116 + part * left.getX(i), position.getZ(i) + part * left.getZ(i));
    girth.loose.push(at(0));
    girth.tight.push(at(1));
  }
  const spread = (list) => Math.max(...list) - Math.min(...list);
  assert.ok(spread(girth.tight) < 0.6 * spread(girth.loose));
});

test("A worn vest presses the jacket flat and carries it rigidly", () => {
  const jacket = new Mesh();
  const positions = new Float32BufferAttribute(
    [0.1, 0.04, 0.1, 0.1, 0.15, 0.1, 0.1, 0.28, 0.1, 0.1, 0.52, 0.1],
    3,
  );
  jacket.geometry.setAttribute("position", positions);
  jacket.geometry.setAttribute("color", positions.clone());
  jacket.geometry.setIndex([0, 1, 2, 1, 2, 3]);
  const pressed = pressedJacket(jacket.geometry);
  const { position, skinIndex, skinWeight, color } = pressed.attributes;
  // The dye writes to one color buffer for both shapes.
  assert.equal(color, jacket.geometry.attributes.color);
  assert.equal(positions.getX(1), Math.fround(0.1));
  // The hem and the shoulders keep their shape, the part under the vest does not.
  assert.ok(Math.abs(position.getX(0) - 0.1) < 1e-6);
  assert.ok(position.getX(1) < 0.097 && position.getX(2) < 0.097);
  assert.ok(Math.abs(position.getX(3) - 0.1) < 1e-6);
  // Everything above the belt follows the chest only.
  for (const i of [1, 2, 3])
    assert.deepEqual([skinIndex.getX(i), skinWeight.getX(i)], [1, 1]);
});
