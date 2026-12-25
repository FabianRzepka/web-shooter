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
  collarRim,
  kneeWeights,
  plates,
  camoPrint,
  pressedJacket,
  seatWeights,
  straps,
  wearOver,
} from "../src/waist.js";
import { advanceGait, newGait } from "../src/movement.js";
import { metres } from "../src/grasp.js";
import { sleeveBones } from "../src/tailoring.js";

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
      // Between the two the cloth is not straight but follows the waist bone.
      assert.ok(actual.distanceTo(expected) < (i === 1 ? 0.012 : 1e-8));
    }
  }
});

test("The jacket keeps its girth when the hips turn away from the chest", () => {
  const body = new Group(),
    pelvis = new Group(),
    chest = new Group();
  body.add(pelvis, chest);
  const jacket = new Mesh();
  chest.add(jacket);
  const ring = [0, 1, 2, 3].flatMap((i) => [
    0.17 * Math.cos((i * Math.PI) / 2),
    0.206,
    0.17 * Math.sin((i * Math.PI) / 2),
  ]);
  jacket.geometry.setAttribute("position", new Float32BufferAttribute(ring, 3));
  const torso = bindWaist(jacket, pelvis, chest);
  for (const twist of [-1, 1]) {
    pelvis.rotation.y = twist;
    body.updateMatrixWorld(true);
    for (let i = 0; i < 4; i++) {
      const { x, z } = torso
        .getVertexPosition(i, new Vector3())
        .applyMatrix4(torso.matrixWorld);
      // Two bones alone would leave 88% of it.
      const girth = Math.hypot(x, z) / 0.17;
      assert.ok(girth > 0.92 && girth < 1.001, String(girth));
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
  const [tint, print] = camoPrint(jacket.geometry);
  const pressed = pressedJacket(jacket.geometry);
  const { position, skinIndex, skinWeight, color } = pressed.attributes;
  // So does the camouflage, also when the dye is made later.
  assert.deepEqual(camoPrint(jacket.geometry), [tint, print]);
  assert.equal(pressed.attributes.camoTint, tint);
  assert.equal(pressed.attributes.camoOn, print);
  // The dye writes to one color buffer for both shapes.
  assert.equal(color, jacket.geometry.attributes.color);
  assert.equal(positions.getX(1), Math.fround(0.1));
  // The hem and the shoulders keep their shape, the part under the vest does not.
  assert.ok(Math.abs(position.getX(0) - 0.1) < 1e-6);
  assert.ok(position.getX(1) < 0.097 && position.getX(2) < 0.097);
  assert.ok(Math.abs(position.getX(3) - 0.1) < 1e-6);
  // The hem blends into the belt, the rest follows the chest only.
  assert.ok(skinWeight.getX(1) > 0.3 && skinWeight.getX(1) < 1);
  for (const i of [2, 3])
    assert.deepEqual([skinIndex.getX(i), skinWeight.getX(i)], [1, 1]);
});

test("Straps move with the cloth under them while the plates stay with the chest", () => {
  const pelvis = new Group(),
    chest = new Group(),
    jacket = new Mesh();
  chest.add(jacket);
  // A flat piece of the back that a raised right arm lifts by three centimetres.
  const points = [],
    arm = [],
    lift = [];
  for (let y = 0.08; y < 0.56; y += 0.02)
    for (let x = 0.02; x < 0.2; x += 0.02) {
      points.push(x, y, 0.1);
      arm.push(0.3);
      lift.push(0, 0.03, 0);
    }
  const attribute = (values, size) => new Float32BufferAttribute(values, size);
  jacket.geometry.setAttribute("position", attribute(points, 3));
  jacket.geometry.setAttribute("arm", attribute(arm, 1));
  jacket.geometry.setAttribute("raise", attribute(lift, 3));
  jacket.geometry.setAttribute("raiseNormal", attribute(lift.map(() => 0), 3));
  const joints = [0.16, 0.405, 0.018, 0.25, 0.19, 0.02, 0.34, -0.09, -0.02];
  const sleeves = [-1, 1].map((side) => sleeveBones(chest, side, joints));
  const torso = bindWaist(jacket, pelvis, chest, chest, sleeves);
  // The places of a vest in metres, a centimetre off the cloth.
  const places = [
    [0.1, 0.25, 0.11],
    [0.1, 0.53, 0.11],
  ];
  const cover = () => {
    const mesh = new Mesh();
    mesh.geometry.setAttribute(
      "position",
      attribute(
        places.flatMap((at) => new Vector3(...at).divide(metres).toArray()),
        3,
      ),
    );
    const gear = new Group().add(mesh);
    chest.add(gear);
    return gear;
  };
  const vest = cover(),
    harness = cover();
  wearOver(vest, torso, pressedJacket(torso.geometry, sleeves), plates);
  wearOver(harness, torso, torso.geometry, straps);
  const [layer] = vest.children,
    shift = ({ geometry }, i) => geometry.morphAttributes.position[1].getY(i);
  assert.equal(vest.children.length, 1);
  assert.equal(layer.skeleton, torso.skeleton);
  assert.equal(layer.morphTargetInfluences, torso.morphTargetInfluences);
  // On the trunk the vest is stiff, on the shoulder it is lifted with the cloth.
  assert.equal(shift(layer, 0), 0);
  assert.ok(Math.abs(shift(layer, 1) - 0.03) < 1e-4);
  const { skinIndex, skinWeight } = layer.geometry.attributes;
  assert.deepEqual([skinIndex.getX(0), skinWeight.getX(0)], [1, 1]);
  assert.ok(skinWeight.getX(1) < 1);
  // Behind the shoulders the straps of a pack end at the pack.
  assert.equal(shift(harness.children[0], 1), 0);
  assert.equal(straps({ y: 0.5, z: -0.05 }), 1);
  // At rest the gear is where it was made.
  pelvis.updateMatrixWorld(true);
  chest.updateMatrixWorld(true);
  const at = layer
    .getVertexPosition(0, new Vector3())
    .applyMatrix4(layer.matrixWorld)
    .multiply(metres);
  assert.ok(at.distanceTo(new Vector3(...places[0])) < 1e-3, at.toArray().join());
});

test("Only a raised thigh pushes the groin panel, and it sinks back slowly", () => {
  const body = new Group(),
    pelvis = new Group(),
    chest = new Group(),
    jacket = new Mesh(),
    hips = [new Group(), new Group()];
  body.scale.copy(metres);
  body.add(pelvis, chest);
  pelvis.add(...hips);
  chest.add(jacket);
  const attribute = (values, size) => new Float32BufferAttribute(values, size);
  jacket.geometry.setAttribute(
    "position",
    attribute([0, 0.1, -0.12, 0, 0.3, -0.12, 0, 0.5, -0.1], 3),
  );
  const torso = bindWaist(jacket, pelvis, chest, chest, [], hips);
  const place = new Vector3(0, -0.1, -0.15),
    mesh = new Mesh();
  mesh.geometry.setAttribute(
    "position",
    attribute(place.clone().divide(metres).toArray(), 3),
  );
  const vest = new Group().add(mesh);
  chest.add(vest);
  wearOver(vest, torso, torso.geometry, plates);
  const at = () => {
    body.updateMatrixWorld(true);
    const [layer] = vest.children;
    return layer
      .getVertexPosition(0, new Vector3())
      .applyMatrix4(layer.matrixWorld);
  };
  assert.ok(at().distanceTo(place) < 1e-3, at().toArray().join());
  // A short step leaves it alone, a high knee pushes the lower edge forwards.
  hips[1].rotation.x = 0.2;
  assert.ok(at().distanceTo(place) < 1e-3);
  hips[1].rotation.x = 1;
  const raised = at();
  assert.ok(raised.z < place.z - 0.08 && raised.y > place.y, raised.toArray().join());
  // It does not flap with the steps: it hardly moves until the next one.
  hips[1].rotation.x = 0;
  torso.apron.settle(0.1);
  const held = at();
  assert.ok(held.distanceTo(raised) < 0.04, held.toArray().join());
  for (let i = 0; i < 60; i++) torso.apron.settle(0.1);
  // It moves with the hips and not with the chest.
  chest.rotation.x = -0.4;
  assert.ok(at().distanceTo(place) < 1e-3);
});

test("A shoulder takes its second shape only while its own arm is raised", () => {
  const pelvis = new Group(),
    chest = new Group(),
    jacket = new Mesh();
  chest.add(jacket);
  const { geometry } = jacket;
  const attribute = (values, size) => new Float32BufferAttribute(values, size);
  geometry.setAttribute("position", attribute([-0.25, 0.48, 0, 0.25, 0.48, 0], 3));
  geometry.setAttribute("raise", attribute([0.01, 0.02, 0, 0.03, 0, 0.01], 3));
  geometry.setAttribute("raiseNormal", attribute([0, 0.5, 0, 0.5, 0, 0], 3));
  const joints = [0.16, 0.405, 0.018, 0.25, 0.19, 0.02, 0.34, -0.09, -0.02];
  const sleeves = [-1, 1].map((side) => sleeveBones(chest, side, joints));
  const torso = bindWaist(jacket, pelvis, chest, chest, sleeves);
  const pressed = pressedJacket(torso.geometry, sleeves);
  for (const { morphAttributes, morphTargetsRelative, attributes } of [
    torso.geometry,
    pressed,
  ]) {
    assert.ok(morphTargetsRelative && !attributes.raise);
    const moved = morphAttributes.position.map(({ array }) => [...array]);
    assert.deepEqual(moved[0].slice(3), [0, 0, 0]);
    assert.deepEqual(moved[1].slice(0, 3), [0, 0, 0]);
    assert.equal(moved[1][3], Math.fround(0.03));
    assert.equal(morphAttributes.normal[0].getY(0), 0.5);
  }
  // The left arm points forwards, the right one hangs.
  const pose = (side, elbow, wrist) =>
    sleeves[side < 0 ? 0 : 1](
      ...[[0.16, 0.405, 0.018], elbow, wrist].map(([x, y, z]) =>
        new Vector3(side * x, y, z).divide(metres),
      ),
    );
  pose(-1, [0.16, 0.4, -0.22], [0.1, 0.42, -0.45]);
  pose(1, [0.25, 0.19, 0.02], [0.34, -0.09, -0.02]);
  const [left, right] = torso.morphTargetInfluences;
  assert.ok(left > 0.95 && right === 0, `${left} ${right}`);
});

test("The edge of the collar is found all around the neck", () => {
  // A collar that is higher at the back, with a second layer outside.
  const points = [];
  for (let i = 0; i < 96; i++) {
    const angle = (i / 96) * 2 * Math.PI,
      top = 0.55 - 0.025 * Math.cos(angle);
    for (const [y, radius] of [[top, 0.065], [top, 0.07], [top - 0.04, 0.08]])
      points.push(radius * Math.sin(angle), y, -radius * Math.cos(angle));
  }
  const jacket = new Mesh();
  jacket.geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  const { height, radius } = collarRim(jacket.geometry);
  assert.equal(height.length, 48);
  assert.ok(Math.abs(height[0] - 0.525) < 0.003 && Math.abs(height[24] - 0.575) < 0.003);
  assert.ok(radius.every((r) => Math.abs(r - 0.065) < 1e-4));
});
