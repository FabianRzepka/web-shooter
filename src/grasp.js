import { Bone, Matrix4, Quaternion, SkinnedMesh, Skeleton, Vector3 as V } from "three";

// The hands are modelled on the guns, one shape per weapon and grip, in weapon
// units. Every shape is a single glove from the fingertips to the inside of the
// sleeve. "wrist" and "along" say where it bends and which way it was modelled,
// "side" is the hand it was modelled for: the other one draws it mirrored.
const fitted = [0, 1, 2, 3, 4];
// The sleeve ends this far before the end of the lower arm.
const cuff = 0.085;
// The body is scaled in width and depth only, see tailoring.js.
const squash = 0.78;

// Distance from the support socket down to the handguard's lower face.
const drops = { 2: 0.022 };
const drop = 0.036;

export const triggerGrip = (index) => "trigger" + (index in fitted ? index : 0);
// Short straight magazines of the pistol and the bolt-action, or a curved one.
export const magazineGrip = (index) => (index === 1 || index === 2 ? "mag1" : "mag0");

// Where the support hand holds the weapon, in weapon units.
export function supportGrip(sockets, index, pistol, mount, out) {
  if (pistol) {
    out.set(0, 0, 0);
    return "cup";
  }
  if (mount === "grip") {
    out.copy(sockets.Grip);
    out.y -= 0.066;
    out.z -= 0.003;
    return "wrap";
  }
  out.copy(sockets.LeftHand);
  out.y += drops[index] ?? drop;
  return "guard" + (index in fitted ? index : 0);
}

// How much of the glove follows the forearm, by the distance behind the wrist
// in metres.
export function wristWeight(behind) {
  const t = Math.min(1, Math.max(0, (behind + 0.016) / 0.05));
  return t * t * (3 - 2 * t);
}

// One draw per hand. The palm bone is fixed to the gun and the cuff bone to the
// forearm, so the glove bends at the wrist instead of being cut there.
export function handModel(parent, lower, side, geometry, material) {
  const palm = new Bone(),
    cuffed = new Bone();
  for (const bone of [palm, cuffed]) {
    bone.matrixAutoUpdate = false;
    lower.add(bone);
  }
  const mesh = new SkinnedMesh(geometry("open"), material);
  mesh.bind(new Skeleton([palm, cuffed], [new Matrix4(), new Matrix4()]), new Matrix4());
  mesh.castShadow = mesh.receiveShadow = true;
  // The hands leave their bind pose completely.
  mesh.frustumCulled = false;
  parent.add(mesh);
  const hand = { mesh, palm, cuff: cuffed, side, geometry, shape: "" };
  showHand(hand, "open");
  return hand;
}

export function showHand(hand, name) {
  if (hand.shape === name) return;
  hand.shape = name;
  hand.mesh.geometry = hand.geometry(name);
  // The bones carry the mirror, the mesh only tells which way its faces turn.
  hand.mesh.scale.x = hand.side === (hand.mesh.geometry.userData.side ?? -1) ? 1 : -1;
}

const wrist = new V(),
  along = new V(),
  arm = new V(),
  inverse = new Matrix4(),
  place = new Matrix4(),
  metric = new Matrix4(),
  bend = new Matrix4(),
  shift = new Matrix4(),
  offset = new V(),
  size = new V(),
  still = new Quaternion(),
  turn = new Quaternion();

// Solve the arm so that the sleeve ends at the wrist of a hand fixed to the
// gun, then pin the hand to the weapon and the glove's cuff to the forearm.
export function grasp(limb, side, name, anchor, hold, solve) {
  const { hand, lower } = limb;
  showHand(hand, name);
  const shape = hand.mesh.geometry.userData;
  const mirror = side === shape.side ? 1 : -1;
  wrist.fromArray(shape.wrist);
  wrist.x *= mirror;
  wrist
    .add(anchor)
    .multiplyScalar(hold.scale.x)
    .applyQuaternion(hold.quaternion)
    .add(hold.position);
  // The elbow moves very little between passes, two are enough.
  along.copy(wrist).sub(limb.upper.position).normalize();
  for (let pass = 0; pass < 2; pass++) {
    solve(offset.copy(wrist).addScaledVector(along, cuff), pass === 1);
    along.copy(wrist).sub(lower.position).normalize();
  }
  lower.updateMatrix();
  hold.updateMatrix();
  inverse.copy(lower.matrix).invert();
  place.compose(anchor, still, size.set(mirror, 1, 1));
  hand.palm.matrix.copy(inverse).multiply(hold.matrix).multiply(place);
  hand.palm.matrixWorldNeedsUpdate = true;
  // Turn the cuff about the wrist in the proportions the player sees.
  metric.makeScale(1, 1 / squash, 1).multiply(hold.matrix).multiply(place).setPosition(0, 0, 0);
  arm.fromArray(shape.along).transformDirection(metric);
  along.y /= squash;
  turn.setFromUnitVectors(arm, along.normalize());
  bend
    .copy(metric)
    .invert()
    .multiply(shift.makeRotationFromQuaternion(turn))
    .multiply(metric);
  wrist.fromArray(shape.wrist);
  bend.setPosition(offset.copy(wrist).applyMatrix4(bend).negate().add(wrist));
  hand.cuff.matrix.copy(hand.palm.matrix).multiply(bend);
  hand.cuff.matrixWorldNeedsUpdate = true;
}
