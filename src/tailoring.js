import * as T from "three";
import { freeWrist, metres, slim } from "./grasp.js";

// The jacket and both sleeves are one mesh in metres on the bones of this file.
// The body is narrower than it is tall, so a turn in chest space would skew the
// cloth and its normals.
const place = new T.Matrix4();

// Free hands continue the sleeve. Both glove shapes are modelled for the left
// hand around the elbow, in the frame in which the sleeve ends. A hand that
// holds a weapon replaces both bones in grasp.js.
export function fitHand({ lower, hand, sleeve }, side) {
  const { x, tangent, z, elbow } = sleeve.end;
  place.makeBasis(x, tangent, z);
  const e = place.elements;
  for (let i = 0; i < 8; i++) e[i] = -e[i];
  for (let i = 8; i < 11; i++) e[i] *= side;
  place.setPosition(elbow);
  lower.updateMatrix();
  hand.palm.matrix.copy(lower.matrix).invert().multiply(slim).multiply(place);
  hand.cuff.matrix.copy(hand.palm.matrix);
  hand.palm.matrixWorldNeedsUpdate = hand.cuff.matrixWorldNeedsUpdate = true;
}

// Turn a fist about the forearm, thumb outwards, and tip it towards its
// knuckles, as with a knife in the hand. The cuff stays in the sleeve.
const tip = new T.Matrix4();
export function bendWrist({ palm }, roll, angle) {
  palm.matrix
    .multiply(place.makeTranslation(freeWrist))
    .multiply(tip.makeRotationY(roll))
    .multiply(tip.makeRotationZ(angle))
    .multiply(place.makeTranslation(-freeWrist.x, -freeWrist.y, -freeWrist.z));
}

const { smoothstep, lerp } = T.MathUtils;
const still = new T.Quaternion();

// Joints and directions of a hanging arm, as the sleeve is modelled.
function restingArm(side, joints) {
  const [shoulder, elbow, wrist] = [0, 3, 6].map(
    (i) => new T.Vector3(side * joints[i], joints[i + 1], joints[i + 2]),
  );
  const upper = elbow.clone().sub(shoulder),
    fore = wrist.clone().sub(elbow).normalize();
  const near = upper.length();
  upper.normalize();
  return {
    shoulder,
    elbow,
    near,
    upper,
    fore,
    // Middle direction at the elbow and the way into its crook.
    along: upper.clone().add(fore).normalize(),
    crook: fore.clone().sub(upper).normalize(),
    hinge: upper.clone().cross(fore).normalize(),
    fold: new T.Quaternion().setFromUnitVectors(upper, fore),
  };
}

// How far an upper arm is raised in front of the body, by its forward part.
export const raisedArm = (forward) => smoothstep(forward, 0.3, 1);

// Order of the bones of one arm in the skeleton of the jacket. The upper arm
// turns in three steps, so that the crook of the elbow faces the forearm while
// the cloth on the shoulder stays where it is. The fifth bone turns half as
// far as the elbow and keeps the sleeve round there.
export const armBones = ["yoke", "arm", "mid", "low", "half", "fore"];

// Shares of the bones after the yoke for a point of the resting sleeve.
export function sleeveShares(point, rest, out = []) {
  const at = shared.subVectors(point, rest.elbow);
  const y = at.dot(rest.along),
    hollow = smoothstep(at.dot(rest.crook), -0.06, -0.01);
  // Cloth in the crook folds close to the joint and rounds it outside. A wider
  // fold opens at its ends in a sharp bend.
  const from = lerp(0.03, 0, hollow),
    to = lerp(0.1, 0.026, hollow);
  const fore = smoothstep(y, from, to),
    above = (1 - fore) * smoothstep(-y, from, to);
  const t = at.subVectors(point, rest.shoulder).dot(rest.upper) / rest.near;
  // The patch in the middle of the upper arm turns in one piece.
  const turn = smoothstep(t, 0.1, 0.28) + smoothstep(t, 0.64, 0.86);
  out[0] = above * Math.max(0, 1 - turn);
  out[1] = above * (1 - Math.abs(1 - turn));
  out[2] = above * Math.max(0, turn - 1);
  out[3] = 1 - fore - above;
  out[4] = fore;
  return out;
}
const shared = new T.Vector3();

// One arm of the jacket. The returned function takes the shoulder, the elbow
// and the wrist in chest space.
export function sleeveBones(chest, side, joints) {
  const rest = restingArm(side, joints);
  const bones = armBones.map(() => {
    const bone = new T.Bone();
    bone.matrixAutoUpdate = false;
    chest.add(bone);
    return bone;
  });
  const [yoke, upper, mid, low, half, fore] = bones;
  const S = new T.Vector3(),
    E = new T.Vector3(),
    W = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    hinge = new T.Vector3(),
    now = new T.Vector3(),
    offset = new T.Vector3();
  const swing = new T.Quaternion(),
    twist = new T.Quaternion(),
    turned = new T.Quaternion(),
    bent = new T.Quaternion(),
    unfold = rest.fold.clone().invert();
  // Turn a bone around a joint that moved from one place to another.
  function pose(bone, rotation, from, to) {
    offset.copy(from).negate().applyQuaternion(rotation).add(to);
    place.makeRotationFromQuaternion(rotation).setPosition(offset);
    bone.matrix.copy(slim).multiply(place);
    bone.matrixWorldNeedsUpdate = true;
  }
  // The frame in which the glove of an empty hand continues the sleeve.
  const across = new T.Vector3(side, 0, 0),
    back = new T.Vector3();
  for (let i = 0; i <= 12; i++) {
    now.lerpVectors(rest.upper, rest.fore, i / 12).normalize();
    back.crossVectors(now, across).normalize();
    across.crossVectors(back, now).normalize();
  }
  const solve = (shoulder, elbow, wrist) => {
    S.copy(shoulder).multiply(metres);
    E.copy(elbow).multiply(metres);
    W.copy(wrist).multiply(metres);
    a.subVectors(E, S).normalize();
    b.subVectors(W, E).normalize();
    // The jacket has a second shape for a shoulder with its arm up.
    solve.lift?.(raisedArm(-a.z));
    swing.setFromUnitVectors(rest.upper, a);
    // The collarbone carries the shoulder and rises a little with the arm.
    pose(yoke, turned.slerpQuaternions(still, swing, 0.2), rest.shoulder, S);
    pose(upper, swing, rest.shoulder, S);
    // Turn of the upper arm that brings the crook to the side of the forearm.
    hinge.crossVectors(a, b);
    const bend = hinge.length();
    now.copy(rest.hinge).applyQuaternion(swing);
    const angle =
      Math.atan2(offset.crossVectors(now, hinge).dot(a), now.dot(hinge)) *
      smoothstep(bend, 0.04, 0.3);
    twist.setFromAxisAngle(a, angle / 2);
    pose(mid, turned.multiplyQuaternions(twist, swing), rest.shoulder, S);
    turned.premultiply(twist);
    pose(low, turned, rest.shoulder, S);
    bent.setFromUnitVectors(a, b).multiply(turned).multiply(unfold);
    pose(fore, bent, rest.elbow, E);
    pose(half, turned.slerp(bent, 0.5), rest.elbow, E);
    solve.end.x.copy(across).applyQuaternion(bent);
    solve.end.z.copy(back).applyQuaternion(bent);
    solve.end.tangent.copy(b);
    solve.end.elbow.copy(E);
  };
  solve.rest = rest;
  solve.bones = bones;
  // The patch field in the middle of the upper arm.
  solve.badge = mid;
  // Where the sleeve ends and which way it points, for the loose hand.
  solve.end = {
    x: new T.Vector3(),
    tangent: new T.Vector3(),
    z: new T.Vector3(),
    elbow: new T.Vector3(),
  };
  return solve;
}
