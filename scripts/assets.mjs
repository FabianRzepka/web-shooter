import { strict as assert } from "node:assert";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  renameSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { createHash } from "node:crypto";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { packOperator } from "./pack-operator.mjs";
import { Matrix4, Vector3 } from "three";

const manifest = JSON.parse(readFileSync("assets/manifest.json"));
const props = JSON.parse(readFileSync("assets/props-manifest.json"));
const operator = JSON.parse(readFileSync("assets/operator-manifest.json"));
const action = process.argv[2];
assert(["build", "validate"].includes(action));
const version = manifest.blender.split(".").slice(0, 2).join(".");
const installed =
  "C:/Program Files/Blender Foundation/Blender " + version + "/blender.exe";
const blender =
  process.env.BLENDER || (existsSync(installed) ? installed : "blender");
const loader = new GLTFLoader();

function validateProp(scene, spec) {
  assert.equal(
    scene.children.length,
    Object.keys(spec.groups).length,
    spec.source,
  );
  for (const [name, expected] of Object.entries(spec.groups)) {
    const root = scene.children.find((node) => node.name === name);
    assert(root?.matrix.equals(new Matrix4()), spec.source + " " + name);
    let triangles = 0;
    root.traverse((node) => {
      if (!node.isMesh) return;
      const {
        index,
        attributes: { position, normal },
      } = node.geometry;
      assert(position && normal && normal.count === position.count, node.name);
      assert(
        position.array.every(Number.isFinite) &&
          normal.array.every(Number.isFinite),
        node.name,
      );
      assert(!index || index.array.every((i) => i < position.count), node.name);
      assert(node.material.color && !node.material.map, node.name);
      triangles += (index?.count ?? position.count) / 3;
    });
    assert.equal(triangles, expected, spec.source + " " + name);
  }
}

async function validate(path, spec) {
  const bytes = readFileSync(path);
  const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, "");
  if (spec === operator) {
    const packed = packOperator(bytes);
    const decoded = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(packed).buffer, "");
    const parts = {};
    for (const root of scene.children) {
      for (const node of root.children) {
        assert(node.name.startsWith(root.name + "_") && !parts[node.name], node.name);
        const g = node.geometry;
        const copy = decoded.scene.getObjectByName(node.name).geometry;
        const { position, normal, color } = g.attributes;
        assert(normal.count === position.count && color.count === position.count);
        for (const [name, attr] of Object.entries(g.attributes)) {
          assert(attr.array.every(Number.isFinite), node.name + " " + name);
          assert.deepEqual(copy.attributes[name].array, attr.array, node.name + " " + name);
        }
        assert(position.array.every(v => Math.abs(v) < 2), node.name + " scale");
        assert(g.index.array.every(i => i < position.count));
        assert.deepEqual(copy.index.array, g.index.array, node.name);
        if (node.name === "Player_chest") {
          const { arm, patch } = node.userData;
          assert(arm.length === 9 && patch.length === 12);
          assert([...arm, ...patch].every(Number.isFinite));
          assert(g.attributes._yoke && g.attributes._arm);
          assert(g.attributes._raise && g.attributes._raise_normal);
        }
        if (node.name === "Player_mask") assert.equal(position.count, 17 * 48);
        parts[node.name] = g.index.count / 3;
      }
    }
    assert.deepEqual(parts, spec.parts);
    console.log("Operator", Object.keys(parts).length, "parts, lossless Meshopt round trip");
    return createHash("sha256").update(bytes).digest("hex");
  }
  if (spec.groups) {
    validateProp(scene, spec);
    console.log(spec.source, spec.groups, bytes.length, "bytes");
    return createHash("sha256").update(bytes).digest("hex");
  }
  const [root] = scene.children;
  assert.equal(scene.children.length, 1);
  assert.equal(root.name, spec.root);
  assert(root.matrix.equals(new Matrix4()), "Unexpected root transform");
  assert.equal(
    root.children.length,
    Object.keys(spec.parts).length + Object.keys(spec.sockets).length,
  );
  for (const [name, point] of Object.entries(spec.sockets)) {
    const node = root.children.find((n) => n.name === name);
    assert(
      node &&
        !node.isMesh &&
        node.matrix.equals(new Matrix4().makeTranslation(node.position)) &&
        node.position.distanceTo(new Vector3(...point)) < 1e-5,
      name,
    );
  }
  let total = 0;
  for (const [name, expected] of Object.entries(spec.parts)) {
    const node = root.children.find((n) => n.name === name);
    assert(node?.isMesh && node.matrix.equals(new Matrix4()), name);
    const { attributes: a, index } = node.geometry;
    assert.equal(index.count, expected * 3, name);
    total += expected;
    for (const [key, size] of Object.entries({
      position: 3,
      normal: 3,
      color: 4,
      _paint: 1,
      _normal8: 1,
    })) {
      const attr = a[key];
      assert(
        attr &&
          attr.itemSize === size &&
          attr.count === a.position.count &&
          attr.array.every(Number.isFinite),
        name + " " + key,
      );
    }
    assert(
      index.array.every((i) => i < a.position.count),
      name + " indices",
    );
    assert.deepEqual(
      new Set(a._paint.array),
      new Set(name === "Magazine" ? spec.magazineMasks : [0, 1, 2, 3]),
      name + " paint",
    );
    node.geometry.computeBoundingBox();
    const { min, max } = node.geometry.boundingBox;
    assert(
      max.z - min.z > 0.01 && min.length() < 2 && max.length() < 2,
      name + " scale",
    );
  }
  console.log(spec.root, total, "triangles,", bytes.length, "bytes");
  return createHash("sha256").update(bytes).digest("hex");
}

const targets = process.argv.includes("--operator-only")
  ? [["operator", operator]]
  : process.argv.includes("--props-only")
  ? Object.entries(props)
  : [...Object.entries(manifest.models), ...Object.entries(props), ["operator",operator]];
for (const [id, spec] of targets) {
  const exporter = spec === operator ? "scripts/export-operator.py" : spec.groups
    ? "scripts/export-props.py"
    : "scripts/export.py";
  if (action === "validate") {
    await validate(spec.output, spec);
    continue;
  }
  const cache = "assets/.cache/" + id + ".sha256";
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([manifest.blender, spec]))
    .update(readFileSync(spec.source))
    .update(readFileSync(exporter))
    .digest("hex");
  if (
    existsSync(cache) &&
    existsSync(spec.output) &&
    readFileSync(cache, "utf8") ===
      fingerprint +
        ":" +
        createHash("sha256").update(readFileSync(spec.output)).digest("hex")
  ) {
    await validate(spec.output, spec);
    continue;
  }
  mkdirSync(dirname(spec.output), { recursive: true });
  mkdirSync(dirname(cache), { recursive: true });
  const temp = resolve(spec.output + "." + process.pid + ".tmp.glb");
  const result = spawnSync(
    blender,
    [
      "-b",
      "--factory-startup",
      "--disable-autoexec",
      resolve(spec.source),
      "--python-exit-code",
      "1",
      "-P",
      resolve(exporter),
      "--",
      manifest.blender,
      temp,
    ],
    { stdio: "inherit", windowsHide: true },
  );
  if (result.error) throw result.error;
  assert.equal(result.status, 0, "Blender export failed");
  const hash = await validate(temp, spec);
  renameSync(temp, spec.output);
  writeFileSync(cache, fingerprint + ":" + hash);
}
