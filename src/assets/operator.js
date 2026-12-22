import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { unpackGLB } from "./unpack.js";
import { fieldFabric, mesh, projectTexture, smooth, weave } from "../art.js";
import { jointWeights } from "../waist.js";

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
    if (g.attributes._print) {
      const print = g.attributes._print;
      print.normalized = true;
      g.setAttribute("printMask", print);
      g.deleteAttribute("_print");
    }
    // Ring positions and the armhole that the sleeve continues from.
    if (node.userData.rings) Object.assign(g.userData, node.userData);
    templates.set(node.name, g);
  });
  patrol = patrolGeometry();
}

export function playerGeometry(name) {
  // Dye, knit and sleeve deformation must be private to each preview/player.
  return templates.get("Player_" + name).clone();
}

export function playerPart(parent, name, fabric = "plain") {
  const part = mesh(parent, playerGeometry(name), smooth, 0, 0, 0);
  if (fabric !== "plain") weave(parent, fabric);
  return part;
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
