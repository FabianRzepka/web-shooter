import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 as V } from "three";
import { metres, slim } from "../src/grasp.js";
import { armBones, sleeveBones, sleeveShares } from "../src/tailoring.js";

// Shoulder, elbow and wrist of the hanging arm, in metres.
const joints = [0.16, 0.405, 0.018, 0.25, 0.19, 0.02, 0.34, -0.09, -0.02];
const at = (i, side = 1) =>
  new V(side * joints[i], joints[i + 1], joints[i + 2]);
const chestSpace = (v) => v.clone().divide(metres);

function sleeve(side = 1) {
  const chest = new Group();
  const solve = sleeveBones(chest, side, joints);
  // Where the cloth at a resting point goes when it follows the bones, in metres.
  const moved = (rest) => {
    const shares = [0, ...sleeveShares(rest, solve.rest)];
    const sum = new V();
    solve.bones.forEach(({ matrix }, k) => {
      const place = matrix.clone().premultiply(slim.clone().invert());
      sum.addScaledVector(rest.clone().applyMatrix4(place), shares[k]);
    });
    return sum;
  };
  return { solve, moved };
}

test("The sleeve keeps its shape while the arm hangs as it was modelled", () => {
  for (const side of [-1, 1]) {
    const { solve, moved } = sleeve(side);
    assert.equal(solve.bones.length, armBones.length);
    const [S, E, W] = [0, 3, 6].map((i) => at(i, side));
    solve(chestSpace(S), chestSpace(E), chestSpace(W));
    for (let t = 0; t <= 1; t += 0.1)
      for (const [from, to] of [
        [S, E],
        [E, W],
      ]) {
        const point = from
          .clone()
          .lerp(to, t)
          .add(new V(0.03, 0.01, -0.02));
        assert.ok(moved(point).distanceTo(point) < 1e-6);
      }
  }
});

test("Shares along the sleeve are smooth and add up to one", () => {
  const { solve } = sleeve();
  const { rest } = solve;
  for (const across of [new V(), rest.crook, rest.crook.clone().negate()]) {
    let last;
    for (let t = -0.1; t <= 2; t += 0.02) {
      const middle =
        t < 1
          ? at(0).lerp(at(3), t)
          : at(3).addScaledVector(rest.fore, 0.3 * (t - 1));
      const shares = sleeveShares(middle.addScaledVector(across, 0.04), rest);
      assert.ok(Math.abs(shares.reduce((a, b) => a + b) - 1) < 1e-9);
      assert.ok(shares.every((share) => share > -1e-9));
      if (last)
        assert.ok(shares.every((share, i) => Math.abs(share - last[i]) < 0.35));
      last = shares;
    }
  }
});

test("The end of the sleeve stays round and on the forearm in every pose", () => {
  const { solve, moved } = sleeve();
  const { rest } = solve;
  const cuff = rest.elbow.clone().addScaledVector(rest.fore, 0.2);
  const side = new V(1, 0, 0).cross(rest.fore).normalize();
  for (const [E, W] of [
    [new V(0.32, 0.25, -0.1), new V(0.12, 0.3, -0.32)],
    [new V(0.2, 0.42, -0.24), new V(0.05, 0.44, -0.5)],
    [new V(0.3, 0.2, 0.16), new V(0.36, 0.05, -0.08)],
  ]) {
    solve(chestSpace(at(0)), chestSpace(E), chestSpace(W));
    const axis = W.clone().sub(E).normalize();
    const middle = moved(cuff).sub(E);
    assert.ok(middle.distanceTo(axis.clone().multiplyScalar(0.2)) < 1e-6);
    const edge = moved(cuff.clone().addScaledVector(side, 0.04)).sub(E);
    assert.ok(Math.abs(edge.distanceTo(middle) - 0.04) < 1e-6);
    assert.ok(Math.abs(edge.sub(middle).dot(axis)) < 1e-6);
  }
});

test("The crook of the elbow faces the forearm, the shoulder does not twist", () => {
  const { solve } = sleeve();
  const { rest } = solve;
  const E = new V(0.32, 0.25, -0.1),
    W = new V(0.12, 0.3, -0.32);
  solve(chestSpace(at(0)), chestSpace(E), chestSpace(W));
  const turned = (name, v) => {
    const place = solve.bones[armBones.indexOf(name)].matrix.clone();
    return v
      .clone()
      .transformDirection(place.premultiply(slim.clone().invert()));
  };
  const upper = E.clone().sub(at(0)).normalize(),
    hinge = upper.clone().cross(W.clone().sub(E)).normalize();
  assert.ok(turned("low", rest.hinge).angleTo(hinge) < 1e-6);
  assert.ok(turned("low", rest.upper).angleTo(upper) < 1e-6);
  // The upper arm turns in steps, so the cloth on the shoulder does not wring.
  const [none, half, whole] = ["arm", "mid", "low"].map((name) =>
    turned(name, rest.hinge),
  );
  assert.ok(Math.abs(none.angleTo(half) - half.angleTo(whole)) < 1e-6);
});
