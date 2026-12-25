import { Bone, Matrix4, Quaternion, SkinnedMesh, Skeleton, Vector3 as V } from "three";

// The body is scaled in width and depth only. Arms and hands are posed in
// metres, chest space times this scale, so they keep their shape in every
// direction.
export const metres = new V(0.746, 1, 0.816);
export const girth = new Matrix4().makeScale(metres.x, metres.y, metres.z),
  slim = girth.clone().invert();

// The hands are modelled on the guns, one shape per weapon and grip, in weapon
// units. Every shape is a single glove from the fingertips to the inside of the
// sleeve. "wrist" and "along" say where it bends and which way it was modelled,
// "side" is the hand it was modelled for: the other one draws it mirrored.
const fitted = [0, 1, 2, 3, 4];
// The sleeve ends this far before the end of the lower arm.
const cuff = 0.1;

// Distance from the support socket down to the handguard's lower face.
const drops = { 2: 0.022 };
const drop = 0.036;
// The player reaches further forward than the socket, less on short handguards.
const ahead = [0.08, 0, 0.08, 0.06, 0.055];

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
  out.z -= ahead[index] ?? 0;
  return "guard" + (index in fitted ? index : 0);
}

// A free hand is modelled around the elbow and in metres instead. It bends here
// when it holds a knife.
export const freeWrist = new V(0.006, -0.225, -0.004);

// How much of the glove follows the forearm, by the distance behind the wrist
// in metres.
export function wristWeight(behind) {
  const t = Math.min(1, Math.max(0, (behind + 0.03) / 0.045));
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

// A wrist bends this far, then the hand turns on what it holds. The support
// hand turns first, so that it stays in line with the forearm. The other one
// keeps its finger at the trigger.
const wristLimits = { guard: 0.35, wrap: 0.35, cup: 0.5, trigger: 0.65, mag: 0.85 };
const wristLimit = (shape) => wristLimits[shape.replace(/\d/, "")];

const wrist = new V(),
  along = new V(),
  arm = new V(),
  pivot = new V(),
  knuckles = new V(),
  offset = new V(),
  size = new V(),
  still = new Quaternion(),
  turn = new Quaternion(),
  give = new Quaternion(),
  inverse = new Matrix4(),
  place = new Matrix4(),
  metric = new Matrix4();

// Turn a matrix in metres about a point.
function turnAbout(matrix, point, rotation) {
  matrix.premultiply(place.makeTranslation(offset.copy(point).negate()));
  matrix.premultiply(place.makeRotationFromQuaternion(rotation));
  return matrix.premultiply(place.makeTranslation(point));
}

// Solve the arm so that the sleeve ends at the wrist of a hand fixed to the
// gun, then pin the hand to the weapon and the glove's cuff to the forearm.
export function grasp(limb, side, name, anchor, hold, solve) {
  const { hand, lower } = limb;
  showHand(hand, name);
  const shape = hand.mesh.geometry.userData;
  const mirror = side === shape.side ? 1 : -1;
  const limit = wristLimit(name);
  hold.updateMatrix();
  metric
    .copy(girth)
    .multiply(hold.matrix)
    .multiply(place.compose(anchor, still, size.set(mirror, 1, 1)));
  pivot.setFromMatrixPosition(metric);
  arm.fromArray(shape.along).transformDirection(metric);
  knuckles.fromArray(shape.wrist).applyMatrix4(metric).sub(pivot);
  wrist.copy(pivot).add(knuckles);
  along.copy(limb.upper.position).multiply(metres).sub(wrist).negate().normalize();
  // The elbow moves very little between passes, two are enough.
  for (let pass = 0; pass < 2; pass++) {
    give.identity();
    const bend = arm.angleTo(along);
    if (bend > limit) give.slerp(turn.setFromUnitVectors(arm, along), 1 - limit / bend);
    wrist.copy(knuckles).applyQuaternion(give).add(pivot);
    if (limb.late) {
      // The hand is still on its way to the gun.
      offset.copy(limb.from).multiply(metres).sub(wrist).addScaledVector(along, -cuff);
      offset.multiplyScalar(limb.late);
      pivot.add(offset);
      wrist.add(offset);
    }
    solve(offset.copy(along).multiplyScalar(cuff).add(wrist).divide(metres), pass === 1);
    along.copy(lower.position).multiply(metres).sub(wrist).negate().normalize();
  }
  if (limb.late) metric.setPosition(pivot);
  turnAbout(metric, pivot, give);
  lower.updateMatrix();
  inverse.copy(lower.matrix).invert().multiply(slim);
  hand.palm.matrix.copy(inverse).multiply(metric);
  // The cuff bone turns about the wrist until it lies in the sleeve.
  turn.setFromUnitVectors(arm.applyQuaternion(give), along);
  hand.cuff.matrix.copy(inverse).multiply(turnAbout(metric, wrist, turn));
  hand.palm.matrixWorldNeedsUpdate = hand.cuff.matrixWorldNeedsUpdate = true;
}
