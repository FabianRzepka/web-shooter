import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { unpackGLB } from "./unpack.js";
import { fieldFabric, mesh, projectTexture, smooth, weave } from "../art.js";
import { jointWeights } from "../waist.js";
import { wristWeight } from "../grasp.js";

// Metres per weapon unit on the player, whose body is slimmer than it is tall.
const seen = new T.Vector3(0.604, 0.81, 0.661);
// Attributes of the asset and their names in the game.
const extras = {
  _print: "printMask",
  _shade: "shade",
  _leg: "ownLeg",
  _yoke: "yoke",
  _arm: "arm",
  _raise: "raise",
  _raise_normal: "raiseNormal",
};
const templates = new Map();
let patrol;

export async function loadOperator(encoded) {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    await unpackGLB(encoded),
    "",
  );
  scene.traverse((node) => {
    if (!node.isMesh) return;
    const g = node.geometry;
    for (const [stored, name] of Object.entries(extras)) {
      const values = g.attributes[stored];
      if (!values) continue;
      values.normalized = values.itemSize === 1;
      g.setAttribute(name, values);
      g.deleteAttribute(stored);
    }
    // Hanging arm and patch of the jacket, or the wrist of a hand.
    if (node.userData.arm || node.userData.wrist)
      Object.assign(g.userData, node.userData);
    templates.set(node.name, g);
  });
  patrol = patrolGeometry();
}

export function playerGeometry(name) {
  // Dye and skin weights must be private to each preview/player.
  return templates.get("Player_" + name).clone();
}

export function playerPart(parent, name, fabric = "plain") {
  const part = mesh(parent, playerGeometry(name), smooth, 0, 0, 0);
  if (fabric !== "plain") weave(parent, fabric);
  return part;
}

// The gloves are never dyed or deformed on the CPU, so all previews share them.
const gloves = new Map();
export function gloveGeometry(name) {
  let g = gloves.get(name);
  if (g) return g;
  g = playerGeometry("hand_" + name);
  projectTexture(g, 1.52);
  if (!g.hasAttribute("shade")) {
    const flat = new Uint8Array(g.attributes.position.count).fill(200);
    g.setAttribute("shade", new T.BufferAttribute(flat, 1, true));
  }
  const { wrist, along } = g.userData;
  const { position } = g.attributes;
  const joints = new Uint8Array(4 * position.count),
    weights = new Float32Array(4 * position.count);
  const point = new T.Vector3(),
    origin = new T.Vector3().fromArray(wrist ?? [0, 0, 0]),
    axis = new T.Vector3().fromArray(along ?? [0, 0, 0]);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).sub(origin).multiply(seen);
    const behind = -point.dot(axis);
    const b = wrist ? wristWeight(behind) : 0;
    // The sleeve is oval. A glove as wide as its narrow side stays inside
    // however the forearm is turned.
    const wide = Math.sqrt(point.lengthSq() - behind ** 2);
    const room = 0.026 + 0.8 * Math.max(0, 0.008 - behind);
    if (wrist && behind > -0.01 && wide > room) {
      point.addScaledVector(axis, behind).multiplyScalar(room / wide);
      point.addScaledVector(axis, -behind).divide(seen).add(origin);
      position.setXYZ(i, point.x, point.y, point.z);
    }
    joints[4 * i + 1] = 1;
    weights[4 * i] = 1 - b;
    weights[4 * i + 1] = b;
  }
  g.setAttribute("skinIndex", new T.BufferAttribute(joints, 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
  gloves.set(name, g);
  return g;
}

// One local vertex stream per joint. The first two indices retain the
// existing pelvis/chest blend. The other parts move as rigid bones.
const labels = [
  "pelvis",
  "chest",
  "face",
  "arm0_upper",
  "arm0_lower",
  "arm1_upper",
  "arm1_lower",
  "leg0_hip",
  "leg0_knee",
  "leg0_foot",
  "leg1_hip",
  "leg1_knee",
  "leg1_foot",
];

function patrolGeometry() {
  const parts = labels.map((name, joint) => {
    const g = templates.get("Bot_" + name);
    if (!g.hasAttribute("printMask"))
      g.setAttribute(
        "printMask",
        new T.Uint8BufferAttribute(
          new Uint8Array(g.attributes.position.count),
          1,
          true,
        ),
      );
    jointWeights(g, joint);
    return g;
  });
  const result = mergeGeometries(parts);
  result.userData.operator = true;
  projectTexture(result, 1.52);
  return result;
}

export function patrolBody(body, pelvis, chest, head, arms, legs) {
  const bones = [
    pelvis,
    chest,
    head,
    ...arms.flatMap((a) => [a.upper, a.lower]),
    ...legs.flatMap((l) => [l.hip, l.knee, l.foot]),
  ];
  // The palette is the only mutable buffer. Each rig has its own skeleton.
  const g = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(patrol.attributes))
    g.setAttribute(name, name === "color" ? attr.clone() : attr);
  g.setIndex(patrol.index);
  g.userData.operator = true;
  const torso = new T.SkinnedMesh(g, fieldFabric);
  torso.bind(
    new T.Skeleton(
      bones,
      bones.map(() => new T.Matrix4()),
    ),
    new T.Matrix4(),
  );
  torso.castShadow = torso.receiveShadow = true;
  // Joint-local vertices have overlapping bind origins. Cover walking,
  // crouching, IK and the horizontal ragdoll without scanning every vertex.
  torso.boundingSphere = new T.Sphere(new T.Vector3(0, 0.8, 0), 2.6);
  body.add(torso);
  return torso;
}

export function patrolHair(parent) {
  const geo = templates.get("Bot_hair").clone();
  geo.userData.operator = true;
  mesh(parent, geo, smooth, 0, 0, 0);
}
