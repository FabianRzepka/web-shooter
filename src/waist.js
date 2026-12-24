import {
  Bone,
  Float32BufferAttribute,
  MathUtils,
  Matrix4,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Uint8BufferAttribute,
  Vector3,
} from "three";
import { girth, metres, slim } from "./grasp.js";
import { armBones, sleeveShares } from "./tailoring.js";

// The two joints share a bind origin in body space. Blend the baked jacket,
// zipper and webbing together so the hem stays tucked into the moving belt.
// Cloth between low and high passes from the pelvis to the chest.
export function jointWeights(geometry, joint, low = 0.091, high = 0.321) {
  const positions = geometry.getAttribute("position");
  bindWeights(geometry, (i) => {
    if (joint !== 1) return [[joint, 1]];
    const upper = MathUtils.smoothstep(positions.getY(i), low, high);
    return [
      [0, 1 - upper],
      [1, upper],
    ];
  });
}

// Stores the four strongest bones of every point.
function bindWeights(geometry, shares) {
  const { count } = geometry.getAttribute("position");
  const joints = new Uint8BufferAttribute(new Uint8Array(4 * count), 4),
    weights = new Uint8BufferAttribute(new Uint8Array(4 * count), 4);
  for (let i = 0; i < count; i++) {
    const strongest = shares(i)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 4);
    const sum = strongest.reduce((total, [, share]) => total + share, 0);
    let left = 255;
    for (const [k, [joint, share]] of [...strongest.entries()].reverse()) {
      // The strongest bone takes what rounding leaves.
      const w = k ? Math.round((255 * share) / sum) : left;
      left -= w;
      joints.setComponent(i, k, w ? joint : 0);
      weights.setComponent(i, k, w);
    }
  }
  weights.normalized = true;
  geometry.setAttribute("skinIndex", joints);
  geometry.setAttribute("skinWeight", weights);
}

const point = new Vector3();
// The jacket also follows the collar, the shoulders and the arms. How far it
// goes with each arm is stored in the asset, the bones along the sleeve share
// it by the place on the arm.
function jacketWeights(
  geometry,
  sleeves,
  low = 0.091,
  high = 0.321,
  loose = () => 1,
) {
  const positions = geometry.getAttribute("position"),
    yoke = geometry.getAttribute("yoke"),
    arm = geometry.getAttribute("arm"),
    split = [];
  bindWeights(geometry, (i) => {
    // The collar leans with the neck.
    const neck = collarWeight(positions, i),
      free = sleeves.length ? (1 - neck) * loose(i) : 0,
      pulled = arm ? arm.getX(i) * free : 0,
      lifted = yoke ? yoke.getX(i) * free : 0,
      rest = Math.max(0, 1 - pulled - lifted - neck),
      upper = MathUtils.smoothstep(positions.getY(i), low, high);
    // The angle grows with "upper", as if only two bones shared the cloth.
    const shares = [
      [0, rest * (1 - upper) ** 2],
      [1, rest * upper ** 2],
      [2, neck],
      [3 + sleeves.length * armBones.length, rest * 2 * upper * (1 - upper)],
    ];
    if (pulled + lifted) {
      const side = positions.getX(i) < 0 ? 0 : 1,
        first = 3 + side * armBones.length;
      sleeveShares(
        point.fromBufferAttribute(positions, i),
        sleeves[side].rest,
        split,
      );
      shares.push(
        [first, lifted],
        ...split.map((share, k) => [first + 1 + k, share * pulled]),
      );
    }
    return shares;
  });
}
function collarWeight(positions, i) {
  const y = positions.getY(i);
  if (y < 0.48) return 0;
  const away = Math.hypot(positions.getX(i), positions.getZ(i) + 0.005);
  return (
    MathUtils.smoothstep(y, 0.48, 0.545) *
    (1 - MathUtils.smoothstep(away, 0.095, 0.13))
  );
}
// Inner edge of the resting collar all around the neck, in metres. The angle
// starts in front.
export function collarRim(geometry, count = 48) {
  const position = geometry.getAttribute("position"),
    step = (2 * Math.PI) / count,
    height = [],
    radius = [];
  const cloth = [];
  for (let i = 0; i < position.count; i++)
    if (collarWeight(position, i) > 0.4) {
      const x = position.getX(i),
        z = position.getZ(i);
      cloth.push([Math.atan2(x, -z), position.getY(i), Math.hypot(x, z)]);
    }
  for (let k = 0; k < count; k++) {
    const near = cloth.filter(([angle]) => Math.cos(angle - k * step) > 0.985);
    const top = Math.max(...near.map(([, y]) => y));
    height.push(top);
    radius.push(
      Math.min(...near.filter(([, y]) => y > top - 0.012).map(([, , r]) => r)),
    );
  }
  return { step, height, radius };
}

// Bones alone leave a dent under a raised arm and a corner on top of the
// shoulder. The asset stores where the cloth of both shoulders belongs, and each
// side becomes a shape that is blended in as its arm comes up.
function raisedShapes(geometry) {
  const position = geometry.getAttribute("position");
  for (const [stored, target] of [
    ["raise", "position"],
    ["raiseNormal", "normal"],
  ]) {
    const { array } = geometry.getAttribute(stored);
    geometry.morphAttributes[target] = [-1, 1].map(
      (side) =>
        new Float32BufferAttribute(
          array.map((v, i) =>
            position.getX(Math.floor(i / 3)) * side > 0 ? v : 0,
          ),
          3,
        ),
    );
    geometry.deleteAttribute(stored);
  }
  geometry.morphTargetsRelative = true;
}

// Turns half as far as the chest does over the hips. Cloth between two bones
// alone would shrink around the waist when the body twists.
const middle = new Vector3(0, 0.2, 0);
class Waist extends Bone {
  constructor(pelvis, chest) {
    super();
    this.pelvis = pelvis;
    chest.add(this);
  }
  updateMatrixWorld() {
    // Ragdolls write world matrices, so the angle is read from them.
    const { matrixWorld: chest } = this.parent;
    turned.copy(chest).invert().multiply(this.pelvis.matrixWorld);
    turned.decompose(at, half, size);
    half.slerp(still, 0.5);
    at.copy(middle).applyMatrix4(turned).add(middle).multiplyScalar(0.5);
    size.copy(middle).applyQuaternion(half);
    this.matrixWorld
      .compose(at.sub(size), half, size.setScalar(1))
      .premultiply(chest);
  }
}
// The groin panel of a heavy vest hangs from the belt line. It is stiff: only a
// thigh that touches it pushes it out, and it sinks back slowly, so it does not
// flap with every step.
const belt = new Vector3(0, 0.1, -0.145);
class Apron extends Bone {
  constructor(pelvis, chest, hips) {
    super();
    this.pelvis = pelvis;
    this.hips = hips;
    this.push = 0;
    chest.add(this);
  }
  settle(dt) {
    this.push *= Math.exp(-dt / 0.7);
  }
  updateMatrixWorld() {
    const { matrixWorld: pelvis } = this.pelvis;
    for (const hip of this.hips) {
      turned.copy(pelvis).invert().multiply(hip.matrixWorld);
      // The thigh points along -y of its joint. The panel narrows downwards, so
      // a thigh that crosses to the middle meets it earlier.
      const [, , , , out, along, ahead] = turned.elements,
        angle = Math.atan2(ahead * metres.z, along),
        inward = out * Math.sign(hip.position.x);
      this.push = Math.max(this.push, 1.1 * angle + 0.7 * inward - 0.4);
    }
    turned.makeRotationX(this.push);
    at.copy(belt).applyMatrix4(turned);
    turned.setPosition(at.subVectors(belt, at));
    this.matrixWorld
      .multiplyMatrices(pelvis, slim)
      .multiply(turned)
      .multiply(girth);
  }
}
export function bindWaist(
  mesh,
  pelvis,
  chest,
  collar = chest,
  sleeves = [],
  hips = [],
) {
  const { geometry, material } = mesh;
  geometry.applyMatrix4(girth);
  jacketWeights(geometry, sleeves);
  if (sleeves.length) raisedShapes(geometry);
  const arms = sleeves.flatMap((sleeve) => sleeve.bones);
  const torso = new SkinnedMesh(geometry, material);
  torso.apron = new Apron(pelvis, chest, hips);
  torso.bind(
    new Skeleton(
      [pelvis, chest, collar, ...arms, new Waist(pelvis, chest), torso.apron],
      [slim, slim, slim, ...arms.map(() => new Matrix4()), slim, slim],
    ),
    new Matrix4(),
  );
  torso.matrixAutoUpdate = false;
  torso.matrix.copy(slim);
  // Raised arms reach well outside the bind pose.
  if (sleeves.length)
    torso.boundingSphere = new Sphere(new Vector3(0, 0.3, 0), 1.1);
  torso.castShadow = mesh.castShadow;
  torso.receiveShadow = mesh.receiveShadow;
  mesh.removeFromParent();
  chest.add(torso);
  for (const [i, sleeve] of sleeves.entries())
    sleeve.lift = (share) => (torso.morphTargetInfluences[i] = share);
  return torso;
}

// Gear strapped over the jacket is one more layer of cloth: every point takes
// the bones and the raised shape of the jacket under it, so nothing underneath
// cuts through when the body bends or an arm comes up. "follow" tells how much
// of a bone a place keeps. The chest takes the rest.
export function wearOver(gear, torso, jacket, follow) {
  const under = jacketUnder(jacket),
    { bones } = torso.skeleton,
    { skinIndex, skinWeight } = jacket.attributes,
    sides = jacket.morphAttributes.position ?? [],
    joints = bones.map((_, i) => i),
    waist = bones.length - 2,
    apron = bones.length - 1,
    whole = new Float32Array(bones.length),
    shift = new Float32Array(3 * sides.length);
  for (const mesh of gear.children.filter((child) => child.isMesh)) {
    const geometry = mesh.geometry.applyMatrix4(girth),
      { position } = geometry.attributes,
      moved = sides.map(() => new Float32Array(3 * position.count)),
      seen = new Map();
    // What the cloth under a place does. Points on a hard edge share it.
    const touch = () => {
      const near = under(point);
      whole.fill(0);
      shift.fill(0);
      for (let n = 0; n < near.length; n += 2) {
        const j = near[n],
          share = near[n + 1];
        for (let k = 0; k < 4; k++)
          whole[skinIndex.array[4 * j + k]] +=
            share * skinWeight.getComponent(j, k);
        for (let k = 0; k < shift.length; k++)
          shift[k] += share * sides[Math.floor(k / 3)].array[3 * j + (k % 3)];
      }
      const limb = follow(point, true),
        trunk = follow(point, false);
      let chest = 0;
      const shares = joints.map((joint) => {
        const kept = joint > 2 && joint < waist ? limb : trunk;
        chest += whole[joint] * (1 - kept);
        return [joint, whole[joint] * kept];
      });
      shares[1][1] += chest;
      // Only the groin panel reaches below the hem. It hangs on its own bone.
      const hung = 1 - MathUtils.smoothstep(point.y, 0.1, 0.125);
      for (const share of shares) share[1] *= 1 - hung;
      shares[apron][1] = hung;
      return {
        shares: shares.filter(([joint, share]) => joint === 1 || share > 0),
        shift: shift.map((v) => v * limb),
      };
    };
    bindWeights(geometry, (i) => {
      point.fromBufferAttribute(position, i);
      const place = [point.x, point.y, point.z]
        .map((v) => Math.round(v * 2000))
        .join();
      if (!seen.has(place)) seen.set(place, touch());
      const { shares, shift } = seen.get(place);
      moved.forEach((array, side) =>
        array.set(shift.subarray(3 * side, 3 * side + 3), 3 * i),
      );
      return shares;
    });
    if (sides.length)
      geometry.morphAttributes.position = moved.map(
        (array) => new Float32BufferAttribute(array, 3),
      );
    geometry.morphTargetsRelative = true;
    const layer = new SkinnedMesh(geometry, layered(mesh.material));
    layer.bind(torso.skeleton, new Matrix4());
    layer.matrixAutoUpdate = false;
    layer.matrix.copy(slim);
    layer.boundingSphere = torso.boundingSphere;
    layer.castShadow = mesh.castShadow;
    layer.receiveShadow = mesh.receiveShadow;
    layer.morphTargetInfluences = torso.morphTargetInfluences;
    gear.add(layer);
    mesh.removeFromParent();
  }
}
// A material shared by skinned and rigid meshes changes its program twice in
// every frame, so the layers get their own copy.
const layers = new WeakMap();
function layered(material) {
  if (!layers.has(material)) {
    const copy = material.clone();
    copy.onBeforeCompile = material.onBeforeCompile;
    copy.customProgramCacheKey = material.customProgramCacheKey;
    layers.set(material, copy);
  }
  return layers.get(material);
}
// Plates keep the trunk of a vest stiff. Only its straps follow a shoulder.
export const plates = ({ y }, limb) =>
  limb ? MathUtils.smoothstep(y, 0.33, 0.52) : 1;
// The straps of a pack lie on the jacket, but behind the shoulders they end at
// the pack.
export const straps = ({ y, z }) =>
  1 - MathUtils.smoothstep(z, 0, 0.09) * MathUtils.smoothstep(y, 0.25, 0.35);
// Finds the points of the jacket near a place and their shares, closest first
// in weight. Pockets stand off the cloth, so the search widens until it finds
// some.
function jacketUnder(jacket) {
  const { array } = jacket.attributes.position,
    size = 0.04,
    cells = new Map(),
    cell = (v) => Math.floor(v / size) + 64,
    key = (a, b, c) => (a * 128 + b) * 128 + c;
  for (let i = 0; i < array.length; i += 3) {
    const at = key(cell(array[i]), cell(array[i + 1]), cell(array[i + 2]));
    if (!cells.has(at)) cells.set(at, []);
    cells.get(at).push(i / 3);
  }
  return ({ x, y, z }) => {
    for (let reach = size; reach < 4 * size; reach += size / 2) {
      const found = [],
        limit = reach * reach;
      let total = 0;
      for (let a = cell(x - reach); a <= cell(x + reach); a++)
        for (let b = cell(y - reach); b <= cell(y + reach); b++)
          for (let c = cell(z - reach); c <= cell(z + reach); c++)
            for (const i of cells.get(key(a, b, c)) ?? []) {
              const away =
                (array[3 * i] - x) ** 2 +
                (array[3 * i + 1] - y) ** 2 +
                (array[3 * i + 2] - z) ** 2;
              if (away >= limit) continue;
              const share = (1 - away / limit) ** 2;
              total += share;
              found.push(i, share);
            }
      if (found.length > 6) {
        for (let k = 1; k < found.length; k += 2) found[k] /= total;
        return found;
      }
    }
    return [0, 1];
  };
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

// Share of the kneecap and the shin at a height measured from the knee. In
// front the cloth rounds the knee, in the hollow behind it folds close to the
// joint. A wide transition there would push the back of the thigh out.
export function kneeWeights(y, z = -1) {
  const hollow = MathUtils.smoothstep(z, -0.03, 0.05),
    shin = MathUtils.smoothstep(
      -y,
      MathUtils.lerp(0.035, 0, hollow),
      MathUtils.lerp(0.14, 0.075, hollow),
    );
  const thigh = MathUtils.smoothstep(
    y,
    MathUtils.lerp(0.045, 0, hollow),
    MathUtils.lerp(0.14, 0.075, hollow),
  );
  return [(1 - shin) * (1 - thigh), shin];
}

// Folds of a standing leg are part of the mesh. A bent knee pulls the cloth in
// front of it tight, so each leg gets a second shape without those folds. The
// shape is blended in by the angle of the knee.
function tighten(geometry, knees) {
  const position = geometry.getAttribute("position"),
    normal = geometry.getAttribute("normal"),
    shade = geometry.getAttribute("shade"),
    index = geometry.index.array,
    count = position.count;
  // Vertices on a hard edge share one place in the cloth.
  const places = new Map(),
    place = new Uint32Array(count),
    near = [];
  for (let i = 0; i < count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)]
      .map((v) => Math.round(v * 1e5))
      .join();
    if (!places.has(key)) places.set(key, near.push(new Set()) - 1);
    place[i] = places.get(key);
  }
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = place[index[i + k]],
        b = place[index[i + ((k + 1) % 3)]];
      if (a !== b) (near[a].add(b), near[b].add(a));
    }
  const first = new Uint32Array(near.length + 1);
  near.forEach((around, i) => (first[i + 1] = first[i] + around.size));
  const around = Uint32Array.from(near.flatMap((set) => [...set]));
  // Position and shade together. The alternating signs keep the leg's girth.
  let cloth = new Float32Array(near.length * 4),
    next = new Float32Array(near.length * 4);
  for (let i = 0; i < count; i++) {
    const at = 4 * place[i];
    cloth[at] = position.getX(i);
    cloth[at + 1] = position.getY(i);
    cloth[at + 2] = position.getZ(i);
    cloth[at + 3] = shade ? shade.getX(i) : 1;
  }
  for (let pass = 0; pass < 120; pass++) {
    const step = pass % 2 ? -0.52 : 0.5;
    for (let i = 0; i < near.length; i++) {
      let x = 0,
        y = 0,
        z = 0,
        tone = 0;
      for (let j = first[i]; j < first[i + 1]; j++) {
        const at = 4 * around[j];
        x += cloth[at];
        y += cloth[at + 1];
        z += cloth[at + 2];
        tone += cloth[at + 3];
      }
      const at = 4 * i,
        share = step / Math.max(1, first[i + 1] - first[i]);
      next[at] = (1 - step) * cloth[at] + share * x;
      next[at + 1] = (1 - step) * cloth[at + 1] + share * y;
      next[at + 2] = (1 - step) * cloth[at + 2] + share * z;
      next[at + 3] = (1 - step) * cloth[at + 3] + share * tone;
    }
    [cloth, next] = [next, cloth];
  }
  const smooth = geometry.clone(),
    calm = smooth.getAttribute("position");
  smooth.morphAttributes = {};
  for (let i = 0; i < count; i++)
    calm.setXYZ(i, ...cloth.subarray(4 * place[i], 4 * place[i] + 3));
  smooth.computeVertexNormals();
  const turned = smooth.getAttribute("normal");
  const taut = new Float32Array(3 * count);
  const shapes = knees.map(() => [
    new Float32Array(3 * count),
    new Float32Array(3 * count),
  ]);
  for (let i = 0; i < count; i++) {
    const side = position.getX(i) < 0 ? 0 : 1,
      y = position.getY(i) - knees[side],
      z = position.getZ(i);
    const share =
      MathUtils.smoothstep(-z, -0.045, 0.02) *
      MathUtils.smoothstep(y, -0.17, -0.06) *
      (1 - MathUtils.smoothstep(y, 0.12, 0.26));
    taut[3 * i] = cloth[4 * place[i] + 3];
    if (!share) continue;
    taut[3 * i + 1 + side] = share;
    // The kneecap presses against the cloth.
    const press = 0.006 * (1 - MathUtils.smoothstep(Math.abs(y), 0.02, 0.09));
    const [moved, facing] = shapes[side];
    for (const [k, axis] of ["getX", "getY", "getZ"].entries()) {
      moved[3 * i + k] =
        share * (calm[axis](i) - position[axis](i) - (k === 2 ? press : 0));
      facing[3 * i + k] = share * (turned[axis](i) - normal[axis](i));
    }
  }
  geometry.setAttribute("taut", new Float32BufferAttribute(taut, 3));
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = shapes.map(
    ([moved]) => new Float32BufferAttribute(moved, 3),
  );
  geometry.morphAttributes.normal = shapes.map(
    ([, facing]) => new Float32BufferAttribute(facing, 3),
  );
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
  // Straight legs overlap at the inner thigh, so the cloth stores its leg.
  const ownLeg = geometry.getAttribute("ownLeg");
  const bend = legs[0].knee.position.y;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    let [hips, left, right] = seatWeights(
      position.getX(i),
      y,
      position.getZ(i),
    );
    if (ownLeg) {
      right = (1 - hips) * ownLeg.getX(i);
      left = 1 - hips - right;
    }
    const [cap, shin] = kneeWeights(y - bend, position.getZ(i));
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
  geometry.deleteAttribute("ownLeg");
  geometry.setAttribute("skinIndex", joints);
  geometry.setAttribute("skinWeight", weights);
  if (geometry.index)
    tighten(
      geometry,
      legs.map(() => bend),
    );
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
  // Pull the cloth tight over each knee by how far it is bent.
  seat.userData.tense = () => {
    if (!seat.morphTargetInfluences) return;
    for (const [i, { knee }] of legs.entries())
      seat.morphTargetInfluences[i] = MathUtils.smoothstep(
        -knee.rotation.x,
        0.4,
        1.5,
      );
  };
  return seat;
}

// A plate carrier presses the jacket flat and carries it along. The vest is
// rigid, so cloth that bends at the waist would show through its lower edge.
export function pressedJacket(geometry, sleeves = []) {
  const pressed = geometry.clone();
  for (const [name, attribute] of Object.entries(geometry.attributes))
    if (name !== "position") pressed.setAttribute(name, attribute);
  pressed.setIndex(geometry.index);
  const position = pressed.getAttribute("position"),
    arm = pressed.getAttribute("arm");
  // A strapped trunk no longer gives way to a raised arm. Only the shoulders
  // and the sleeves do.
  const loose = Array.from({ length: position.count }, (_, i) =>
    Math.max(
      MathUtils.smoothstep(position.getY(i), 0.4, 0.46),
      arm ? MathUtils.smoothstep(arm.getX(i), 0.15, 0.5) : 0,
    ),
  );
  jacketWeights(pressed, sleeves, 0.05, 0.2, (i) => loose[i]);
  pressed.morphAttributes = Object.fromEntries(
    Object.entries(geometry.morphAttributes).map(([name, sides]) => [
      name,
      sides.map(
        ({ array }) =>
          new Float32BufferAttribute(
            array.map((v, i) => v * loose[Math.floor(i / 3)]),
            3,
          ),
      ),
    ]),
  );
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    // The sleeves and the cloth around the armholes stay in place.
    const armhole = Math.max(
      MathUtils.smoothstep(Math.abs(position.getX(i)), 0.112, 0.142) *
        MathUtils.smoothstep(y, 0.29, 0.33),
      arm ? MathUtils.smoothstep(arm.getX(i), 0, 0.4) : 0,
    );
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
