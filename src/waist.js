import {
  Bone,
  MathUtils,
  Matrix4,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Uint8BufferAttribute,
  Vector3,
} from "three";

// The two joints share a bind origin in body space. Blend the baked jacket,
// zipper and webbing together so the hem stays tucked into the moving belt.
// Cloth between low and high passes from the pelvis to the chest.
export function jointWeights(geometry, joint, low = 0.091, high = 0.321) {
  const positions = geometry.getAttribute("position");
  const joints = new Uint8BufferAttribute(
    new Uint8Array(4 * positions.count),
    4,
  );
  const weights = new Uint8BufferAttribute(
    new Uint8Array(4 * positions.count),
    4,
  );
  for (let i = 0; i < positions.count; i++) {
    if (joint !== 1) {
      joints.setX(i, joint);
      weights.setX(i, 255);
      continue;
    }
    const upper = Math.round(
      255 * MathUtils.smoothstep(positions.getY(i), low, high),
    );
    joints.setY(i, 1);
    weights.setXY(i, 255 - upper, upper);
  }
  weights.normalized = true;
  geometry.setAttribute("skinIndex", joints);
  geometry.setAttribute("skinWeight", weights);
}
export function bindWaist(mesh, pelvis, chest) {
  const { geometry, material } = mesh;
  jointWeights(geometry, 1);
  const torso = new SkinnedMesh(geometry, material);
  torso.bind(
    new Skeleton([pelvis, chest], [new Matrix4(), new Matrix4()]),
    new Matrix4(),
  );
  torso.castShadow = mesh.castShadow;
  torso.receiveShadow = mesh.receiveShadow;
  mesh.removeFromParent();
  chest.add(torso);
  return torso;
}

// How far a point of the trousers follows a thigh, and which one. The same
// field moves cloth, pockets and straps, so nothing cuts through the seat.
export function seatWeights(x, y, z) {
  // Cloth far in front of or behind the joint needs a longer transition,
  // otherwise it folds over itself when the thigh swings. The pocket and the
  // holster on the outside stay rigid.
  const far =
    MathUtils.smoothstep(Math.abs(z), 0.06, 0.13) *
    (1 - MathUtils.smoothstep(Math.abs(x), 0.18, 0.212));
  const leg = MathUtils.smoothstep(
    -y,
    -0.05 * far,
    MathUtils.lerp(0.11, z > 0 ? 0.3 : 0.2, far),
  );
  // Trousers hang between the legs, so the inner cloth lets go of them slowly.
  const seam = MathUtils.lerp(
    0.06,
    0.002,
    MathUtils.smoothstep(-y, 0.05, 0.27),
  );
  const right = MathUtils.smoothstep(x, -seam, seam);
  return [1 - leg, leg * (1 - right), leg * right];
}

// Turns half as far as the knee does. Cloth and the guard on the kneecap follow
// it, so the leg keeps its volume when it folds.
class Kneecap extends Bone {
  constructor({ hip, knee }) {
    super();
    this.knee = knee;
    hip.add(this);
  }
  updateMatrixWorld() {
    // Ragdolls write world matrices, so the angle is read from them.
    const { matrixWorld: thigh } = this.parent;
    turned.copy(thigh).invert().multiply(this.knee.matrixWorld);
    turned.decompose(at, half, size);
    half.slerp(still, 0.5);
    this.matrixWorld.compose(at, half, size.setScalar(1)).premultiply(thigh);
  }
}
const turned = new Matrix4(),
  at = new Vector3(),
  size = new Vector3(),
  half = new Quaternion(),
  still = new Quaternion();

// Share of the kneecap and the shin at a height measured from the knee.
export function kneeWeights(y) {
  const shin = MathUtils.smoothstep(-y, 0.035, 0.14);
  return [(1 - shin) * (1 - MathUtils.smoothstep(y, 0.045, 0.14)), shin];
}

// The seat and both trouser legs are one mesh modelled around the pelvis.
export function bindSeat(mesh, pelvis, legs) {
  const { geometry, material } = mesh;
  const position = geometry.getAttribute("position");
  const joints = new Uint8BufferAttribute(
    new Uint8Array(4 * position.count),
    4,
  );
  const weights = new Uint8BufferAttribute(
    new Uint8Array(4 * position.count),
    4,
  );
  const bend = legs[0].knee.position.y;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const [, left, right] = seatWeights(position.getX(i), y, position.getZ(i));
    const [cap, shin] = kneeWeights(y - bend);
    if (cap + shin > 0) {
      // Below the seat every point belongs to one leg.
      const side = Number(right > left),
        a = Math.round(255 * cap),
        b = Math.round(255 * shin);
      joints.setXYZ(i, 1 + side, 3 + side, 5 + side);
      weights.setXYZ(i, 255 - a - b, a, b);
      continue;
    }
    const a = Math.round(255 * left),
      b = Math.min(255 - a, Math.round(255 * right));
    joints.setXYZ(i, 0, 1, 2);
    weights.setXYZ(i, 255 - a - b, a, b);
  }
  weights.normalized = true;
  geometry.setAttribute("skinIndex", joints);
  geometry.setAttribute("skinWeight", weights);
  const seat = new SkinnedMesh(geometry, material);
  const origin = (...path) => {
    const sum = new Vector3();
    for (const joint of path) sum.add(joint.position);
    return new Matrix4().makeTranslation(sum.negate());
  };
  seat.bind(
    new Skeleton(
      [
        pelvis,
        ...legs.map(({ hip }) => hip),
        ...legs.map((leg) => new Kneecap(leg)),
        ...legs.map(({ knee }) => knee),
      ],
      [
        new Matrix4(),
        ...legs.map(({ hip }) => origin(hip)),
        ...legs.map(({ hip, knee }) => origin(hip, knee)),
        ...legs.map(({ hip, knee }) => origin(hip, knee)),
      ],
    ),
    new Matrix4(),
  );
  // Legs swing well outside the bind pose.
  seat.boundingSphere = new Sphere(new Vector3(0, -0.35, 0), 1.1);
  seat.castShadow = mesh.castShadow;
  seat.receiveShadow = mesh.receiveShadow;
  mesh.removeFromParent();
  pelvis.add(seat);
  return seat;
}

// A plate carrier presses the jacket flat and carries it along. The vest is
// rigid, so cloth that bends at the waist would show through its lower edge.
export function pressedJacket(geometry) {
  const pressed = geometry.clone();
  for (const [name, attribute] of Object.entries(geometry.attributes))
    if (name !== "position") pressed.setAttribute(name, attribute);
  pressed.setIndex(geometry.index);
  jointWeights(pressed, 1, 0.05, 0.13);
  const position = pressed.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    // The sleeves continue from the armholes, so their edges stay in place.
    const armhole =
      MathUtils.smoothstep(Math.abs(position.getX(i)), 0.15, 0.19) *
      MathUtils.smoothstep(y, 0.29, 0.33);
    const k =
      1 -
      0.035 *
        (1 - armhole) *
        MathUtils.smoothstep(y, 0.055, 0.1) *
        (1 - MathUtils.smoothstep(y, 0.42, 0.5));
    position.setX(i, position.getX(i) * k);
    position.setZ(i, position.getZ(i) * k);
  }
  return pressed;
}
