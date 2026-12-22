import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 as V } from "three";
import { bulk, grasp, supportGrip } from "../src/grasp.js";

const down = new V(0, -1, 0);
function rig() {
  const limb = { upper: new Group(), lower: new Group(), hand: { forms: {} } };
  limb.upper.position.set(0.224, 0.441, -0.017);
  for (const name of ["fist", "trigger", "cup", "guard", "wrap"]) {
    limb.hand.forms[name] = new Group();
    limb.lower.add(limb.hand.forms[name]);
  }
  const solve = (target) => {
    limb.lower.position.set(0.36, 0.2, 0.05);
    const to = target.clone().sub(limb.lower.position);
    limb.lower.scale.set(0.91, to.length() / 0.305, 0.94);
    limb.lower.quaternion.setFromUnitVectors(down, to.normalize());
  };
  const hold = new Group();
  hold.scale.setScalar(0.81);
  return { limb, solve, hold };
}

test("Hands stay fixed to the weapon while the arm and the gun move", () => {
  const { limb, solve, hold } = rig();
  const anchor = new V(0, 0.02, 0);
  for (const turn of [0, 0.4, -0.7]) {
    hold.position.set(0.15, 0.39, -0.3 + turn * 0.1);
    hold.rotation.set(turn, -turn, 0.2);
    grasp(limb, 1, "trigger", anchor, hold, 0, solve);
    limb.lower.updateMatrixWorld(true);
    hold.updateMatrixWorld(true);
    const finger = new V(0.03, -0.1, -0.02);
    const seen = finger.clone().applyMatrix4(limb.hand.forms.trigger.matrixWorld);
    const due = finger.clone().multiplyScalar(bulk).add(anchor).applyMatrix4(hold.matrixWorld);
    assert.ok(seen.distanceTo(due) < 1e-6);
    assert.equal(limb.hand.forms.trigger.visible, true);
    assert.equal(limb.hand.forms.fist.visible, false);
  }
});

test("Swapping shoulders mirrors the hand but not the weapon", () => {
  const { limb, solve, hold } = rig();
  grasp(limb, -1, "trigger", new V(), hold, 0, solve);
  limb.lower.updateMatrixWorld(true);
  const seen = new V(0.03, -0.1, 0).applyMatrix4(limb.hand.forms.trigger.matrixWorld);
  assert.ok(seen.distanceTo(new V(-0.0243, -0.081, 0).multiplyScalar(bulk)) < 1e-6);
});

test("The support hand follows the foregrip and the pistol", () => {
  const sockets = { LeftHand: new V(0, -0.071, -0.316), Grip: new V(0, -0.055, -0.417) };
  const at = new V();
  assert.equal(supportGrip(sockets, 0, false, undefined, at), "guard");
  assert.ok(Math.abs(at.y + 0.035) < 1e-9);
  assert.equal(supportGrip(sockets, 0, false, "grip", at), "wrap");
  assert.ok(at.z < -0.4);
  assert.equal(supportGrip(sockets, 0, false, "angle", at), "guard");
  assert.equal(supportGrip(sockets, 1, true, undefined, at), "cup");
});
