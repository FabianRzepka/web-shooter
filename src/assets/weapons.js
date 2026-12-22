import { BufferAttribute } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { unpackGLB } from "./unpack.js";

// Expand the integers written by scripts/pack-weapons.mjs to the existing
// vertex shader inputs, including the baked lighting term.
function prepare(geometry) {
  const { position, normal, color, _paint } = geometry.attributes;
  const count = position.count;
  const points = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const rgb = new Float32Array(count * 3);
  const zones = new Uint8Array(count * 4);
  const raw = ({ data, offset }, i, d) => data.array[i * data.stride + offset + d];
  for (let i = 0; i < count; i++) {
    for (let d = 0; d < 3; d++) {
      points[3 * i + d] = raw(position, i, d) / 20000;
      normals[3 * i + d] = raw(normal, i, d) / 127;
    }
    const mask = raw(_paint, i, 0);
    if (mask) zones[4 * i + mask - 1] = 1;
    const k =
      0.96 +
      0.16 * normals[3 * i + 1] +
      0.09 * Math.sin(points[3 * i + 2] * 23 + points[3 * i + 1] * 12);
    rgb[3 * i] = color.getX(i) * k;
    rgb[3 * i + 1] = color.getY(i) * k;
    rgb[3 * i + 2] = color.getZ(i) * k;
  }
  geometry.deleteAttribute("_paint");
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setAttribute("color", new BufferAttribute(rgb, 3));
  geometry.setAttribute("paintZone", new BufferAttribute(zones, 4));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const assets = new Map();
let pending;
async function decode({ root: name, encoded }) {
  const { scene } = await loader.parseAsync(await unpackGLB(encoded), "");
  const root = scene.getObjectByName(name);
  const geometry = {},
    sockets = {};
  for (const node of root.children) {
    if (node.isMesh) geometry[node.name] = prepare(node.geometry);
    else if (node.name.startsWith("Socket_"))
      sockets[node.name.slice(7)] = node.position;
  }
  return { geometry, sockets };
}

export function loadWeapons(weapons) {
  return (pending ??= Promise.all(
    weapons.map(async (weapon) => {
      try {
        assets.set(weapon.variant, await decode(weapon));
      } catch (cause) {
        throw new Error("Failed to load " + weapon.root, { cause });
      }
    }),
  ));
}

export function weaponAsset(variant) {
  const asset = assets.get(variant);
  if (!asset) throw new Error("Weapon not loaded: " + variant);
  return asset;
}
