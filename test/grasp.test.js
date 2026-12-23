import test from "node:test";
import assert from "node:assert/strict";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  MeshBasicMaterial,
  Uint8BufferAttribute,
  Vector3 as V,
} from "three";
import {
  girth,
  grasp,
  handModel,
  magazineGrip,
  metres,
  supportGrip,
  triggerGrip,
  wristWeight,
} from "../src/grasp.js";

const down = new V(0, -1, 0);
const wrist = [0.04, -0.12, 0.12],
  along = [-0.29, 0.39, -0.88],
  // Hands on their way from the pouch come from the other side.
  crossing = [0.29, 0.39, -0.88];
// A finger on the grip and a point of the glove inside the sleeve.
const finger = new V(0.03, -0.1, -0.02);
function glove(name) {
  const g = new BufferGeometry(),
    direction = name.startsWith("mag") ? crossing : along,
    inside = new V(...wrist).addScaledVector(new V(...direction), -0.09);
  g.setAttribute("position", new Float32BufferAttribute([...finger, ...inside, ...wrist], 3));
  g.setAttribute("skinIndex", new Uint8BufferAttribute([0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0], 4));
  g.setAttribute("skinWeight", new Float32BufferAttribute([1, 0, 0, 0, 0, 1, 0, 0, 0.5, 0.5, 0, 0], 4));
  Object.assign(g.userData, { wrist, along: direction, side: 1 });
  return g;
}
function rig(side = 1) {
  const chest = new Group();
  const limb = { upper: new Group(), lower: new Group() };
  limb.upper.position.set(0.224 * side, 0.453, -0.017);
  chest.add(limb.upper, limb.lower);
  const shapes = {};
  limb.hand = handModel(
    chest,
    limb.lower,
    side,
    (name) => (shapes[name] ??= glove(name)),
    new MeshBasicMaterial(),
  );
  const solve = (target) => {
    limb.lower.position.set(0.36 * side, 0.2, 0.05);
    const to = target.clone().sub(limb.lower.position);
    limb.lower.scale.set(0.91, to.length() / 0.305, 0.94);
    limb.lower.quaternion.setFromUnitVectors(down, to.normalize());
  };
  const hold = new Group();
  hold.scale.setScalar(0.81);
  chest.add(hold);
  const point = (i) => {
    chest.updateMatrixWorld(true);
    return limb.hand.mesh.getVertexPosition(i, new V()).applyMatrix4(limb.hand.mesh.matrixWorld);
  };
  return { limb, solve, hold, point };
}

test("Hands stay fixed to the weapon while the arm and the gun move", () => {
  const { limb, solve, hold, point } = rig();
  const anchor = new V(0, 0.02, 0);
  for (const turn of [0, 0.4, -0.25]) {
    hold.position.set(0.15, 0.39, -0.3 + turn * 0.1);
    hold.rotation.set(turn, -turn, 0.2);
    grasp(limb, 1, "trigger0", anchor, hold, solve);
    const due = finger.clone().add(anchor);
    assert.ok(point(0).distanceTo(due.applyMatrix4(hold.matrixWorld)) < 1e-6);
    assert.equal(limb.hand.shape, "trigger0");
  }
});

test("The glove bends at the wrist and runs into the sleeve", () => {
  const { limb, solve, hold, point } = rig();
  for (const turn of [0, 0.5, -0.2]) {
    hold.position.set(0.15, 0.39, -0.3);
    hold.rotation.set(turn, turn, 0);
    grasp(limb, 1, "trigger0", new V(), hold, solve);
    const joint = point(2);
    assert.ok(joint.distanceTo(new V(...wrist).applyMatrix4(hold.matrixWorld)) < 1e-6);
    const forearm = joint.clone().sub(limb.lower.position).normalize();
    // Compare directions the way the player sees them.
    const seen = (v) => v.multiply(metres).normalize();
    const cuff = seen(joint.sub(point(1)));
    assert.ok(cuff.angleTo(seen(forearm)) < 0.12, String(cuff.angleTo(forearm)));
  }
  assert.equal(wristWeight(-0.03), 0);
  assert.equal(wristWeight(0.05), 1);
});

test("Swapping shoulders mirrors the hand but not the weapon", () => {
  const { limb, solve, hold, point } = rig(-1);
  hold.position.set(-0.15, 0.39, -0.3);
  grasp(limb, -1, "trigger0", new V(), hold, solve);
  const due = new V(-0.03, -0.1, -0.02).applyMatrix4(hold.matrix);
  assert.ok(point(0).distanceTo(due) < 1e-6);
  assert.ok(limb.hand.mesh.matrixWorld.determinant() < 0);
});

// The angle between the forearm and the direction in which a hand was modelled.
function wristBend({ limb, point }, direction) {
  const joint = point(2);
  return new V(...direction)
    .transformDirection(limb.hand.palm.matrixWorld.clone().premultiply(girth))
    .angleTo(joint.sub(limb.lower.position).multiply(metres));
}
// A hand that turns keeps hold of the same place.
function assertHeld({ point }, hold) {
  const reach = point(2).sub(hold.position).multiply(metres).length();
  const due = new V(...wrist).applyMatrix4(hold.matrixWorld).sub(hold.position);
  assert.ok(Math.abs(reach - due.multiply(metres).length()) < 1e-6);
}

test("A hand turns on the magazine before its wrist folds", () => {
  const arm = rig(),
    { limb, solve, hold } = arm;
  hold.position.set(0.15, 0.39, -0.3);
  for (const turn of [0, 1, 2, 3]) {
    hold.rotation.set(0, turn, 0);
    grasp(limb, 1, "mag0", new V(), hold, solve);
    assertHeld(arm, hold);
    const bend = wristBend(arm, crossing);
    assert.ok(bend < 0.95, `${turn}: ${bend}`);
  }
});

test("The support hand stays in line with the forearm", () => {
  const arm = rig(),
    { limb, solve, hold } = arm;
  hold.position.set(0.15, 0.39, -0.3);
  for (const turn of [0, 0.5, -0.5]) {
    hold.rotation.set(turn / 2, turn, 0);
    grasp(limb, 1, "guard0", new V(), hold, solve);
    assertHeld(arm, hold);
    const bend = wristBend(arm, along);
    assert.ok(bend < 0.65, `${turn}: ${bend}`);
  }
});

test("Every weapon has its own grip and the support hand follows attachments", () => {
  const sockets = { LeftHand: new V(0, -0.071, -0.316), Grip: new V(0, -0.055, -0.417) };
  const at = new V();
  assert.equal(supportGrip(sockets, 0, false, undefined, at), "guard0");
  assert.ok(Math.abs(at.y + 0.035) < 1e-9);
  assert.equal(supportGrip(sockets, 0, false, "grip", at), "wrap");
  assert.ok(at.z < -0.4);
  assert.equal(supportGrip(sockets, 3, false, "angle", at), "guard3");
  assert.equal(supportGrip(sockets, 1, true, undefined, at), "cup");
  assert.deepEqual([0, 1, 2, 3, 4].map(triggerGrip), [0, 1, 2, 3, 4].map((i) => "trigger" + i));
  assert.deepEqual([0, 1, 2].map(magazineGrip), ["mag0", "mag1", "mag1"]);
});
