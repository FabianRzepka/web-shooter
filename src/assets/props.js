import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { group, mesh, bake, weave } from "../art.js";
import { helmetMark, visorGlass } from "../outfit.js";
import { unpackGLB } from "./unpack.js";

const templates = new Map();
const botGear = new Map();
const loader = new GLTFLoader();

export async function loadProps(models) {
  await Promise.all(
    Object.entries(models).map(async ([id, encoded]) => {
      try {
        const { scene } = await loader.parseAsync(await unpackGLB(encoded), "");
        scene.updateMatrixWorld(true);
        for (const root of scene.children) {
          const parts = [];
          root.traverse((node) => {
            if (node.isMesh) parts.push(node);
          });
          parts.sort((a, b) => a.userData.order - b.userData.order);
          templates.set(id + "/" + root.name, parts);
        }
      } catch (cause) {
        throw new Error("Failed to load " + id, { cause });
      }
    }),
  );
}

// Keep the original spatial batching and shaders. Only the mesh, transform,
// material color and the part's role come from the Blender scene.
export function placeProp(parent, id, variant = "Model", tint) {
  const key = id + "/" + variant;
  const parts = templates.get(key);
  if (!parts) throw new Error("Missing prop " + key);
  for (const part of parts) {
    const { role, finish, tint: painted } = part.userData;
    const color = painted && tint != null ? tint : part.material.color.getHex();
    const material = role === "Lens" ? visorGlass(id === "heavyHelmet") : color;
    const obj = mesh(parent, part.geometry, material, 0, 0, 0);
    part.matrixWorld.decompose(obj.position, obj.quaternion, obj.scale);
    obj.userData.finish = finish;
    obj.userData.bevel = role === "Bevel";
    obj.userData.imported = true;
  }
  return parent;
}

function makeEquipment(parent, id) {
  const bot = parent.userData.simple;
  const root = placeProp(group(parent), id, bot ? "Bot" : "Player");
  root.name = id;
  if (id === "heavyHelmet" && !bot) helmetMark(root);
  bake(root);
  if (!bot) weave(root, /helmet/i.test(id) ? "shell" : undefined);
  for (const node of root.children) {
    if (node.isMesh && node.material.vertexColors)
      node.geometry.userData.equipment = true;
  }
  return root;
}

export function equipment(parent, id) {
  if (!parent.userData.simple) return makeEquipment(parent, id);
  if (!botGear.has(id))
    botGear.set(id, makeEquipment(parent, id).removeFromParent());
  const instance = botGear.get(id).clone();
  // enemy() recolors the baked buffers once per team / outfit.
  for (const node of instance.children)
    if (node.geometry?.userData.equipment)
      node.geometry = node.geometry.clone();
  parent.add(instance);
  return instance;
}
