import { gzipSync } from "node:zlib";
import { MeshoptEncoder } from "meshoptimizer/encoder";

await MeshoptEncoder.ready;
const arrays = {
  5121: Uint8Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const padding = (n) => (4 - (n % 4)) % 4;

// Store exactly what the game keeps after loading: positions on a 50 micrometre
// grid, signed 8-bit normals, 16-bit colors and the paint mask. Integers pass
// through Meshopt without loss. Triangle order and winding stay the same.
export function compressWeapon(file) {
  const jsonSize = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonSize));
  const bin = file.subarray(28 + jsonSize);
  const read = (id) => {
    const { bufferView, byteOffset = 0, componentType, count, type } = json.accessors[id];
    const view = json.bufferViews[bufferView];
    const Type = arrays[componentType];
    if (!Type || view.byteStride) throw new Error("Unexpected weapon accessor");
    const start = (view.byteOffset ?? 0) + byteOffset;
    const size = count * widths[type] * Type.BYTES_PER_ELEMENT;
    return new Type(Uint8Array.from(bin.subarray(start, start + size)).buffer);
  };
  const views = [], accessors = [], chunks = [];
  let size = 0, rawSize = 0;
  const add = (data, stride, accessor) => {
    const indices = stride === 2;
    const mode = indices ? "TRIANGLES" : "ATTRIBUTES";
    const bytes = new Uint8Array(data.buffer);
    const { count } = accessor;
    const packed = Buffer.from(MeshoptEncoder.encodeGltfBuffer(bytes, count, stride, mode));
    views.push({
      buffer: 1,
      byteOffset: rawSize,
      byteLength: bytes.length,
      ...(indices ? { target: 34963 } : { byteStride: stride, target: 34962 }),
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0, byteOffset: size, byteLength: packed.length, byteStride: stride, count, mode,
        },
      },
    });
    chunks.push(packed, Buffer.alloc(padding(packed.length)));
    size += packed.length + padding(packed.length);
    rawSize += bytes.length + padding(bytes.length);
    accessors.push({ bufferView: views.length - 1, ...accessor });
    return accessors.length - 1;
  };

  const meshes = json.meshes.map(({ name, primitives }) => {
    if (primitives.length !== 1) throw new Error("Expected one primitive in " + name);
    const [{ attributes, indices }] = primitives;
    const position = read(attributes.POSITION), color = read(attributes.COLOR_0);
    const paint = read(attributes._PAINT), normal8 = read(attributes._NORMAL8);
    const unique = new Map(), vertices = [];
    const remap = Array.from(paint, (mask, i) => {
      const v = [0, 1, 2].map((d) => Math.round(position[3 * i + d] * 20000));
      for (let d = 0; d < 3; d++) v.push(((normal8[i] >>> (8 * d)) & 255) - 127);
      v.push(...color.subarray(4 * i, 4 * i + 4), mask);
      if (v.some((n, d) => d < 3 && Math.abs(n) > 32767)) throw new Error(name + " is too large");
      const key = v.join();
      if (!unique.has(key)) {
        unique.set(key, vertices.length);
        vertices.push(v);
      }
      return unique.get(key);
    });
    const count = vertices.length;
    if (count > 65535) throw new Error(name + " has too many vertices");
    const P = new Int16Array(4 * count), N = new Int8Array(4 * count);
    const C = new Uint16Array(4 * count), M = new Uint8Array(4 * count);
    vertices.forEach((v, i) => {
      P.set(v.slice(0, 3), 4 * i);
      N.set(v.slice(3, 6), 4 * i);
      C.set(v.slice(6, 10), 4 * i);
      M[4 * i] = v[10];
    });
    const bound = (pick) =>
      [0, 1, 2].map((d) => vertices.reduce((a, v) => pick(a, v[d]), vertices[0][d]));
    const index = Uint16Array.from(read(indices), (i) => remap[i]);
    return {
      name,
      primitives: [{
        attributes: {
          POSITION: add(P, 8, {
            componentType: 5122, count, type: "VEC3", min: bound(Math.min), max: bound(Math.max),
          }),
          NORMAL: add(N, 4, { componentType: 5120, count, type: "VEC3", normalized: true }),
          COLOR_0: add(C, 8, { componentType: 5123, count, type: "VEC4", normalized: true }),
          _PAINT: add(M, 4, { componentType: 5121, count, type: "SCALAR" }),
        },
        indices: add(index, 2, { componentType: 5123, count: index.length, type: "SCALAR" }),
      }],
    };
  });

  const extensions = ["KHR_mesh_quantization", "EXT_meshopt_compression"];
  const head = Buffer.from(JSON.stringify({
    ...json, meshes, accessors, bufferViews: views,
    buffers: [
      { byteLength: size },
      { byteLength: rawSize, extensions: { EXT_meshopt_compression: { fallback: true } } },
    ],
    extensionsUsed: extensions, extensionsRequired: extensions,
  }));
  const text = Buffer.concat([head, Buffer.alloc(padding(head.length), " ")]);
  const header = Buffer.alloc(20), binary = Buffer.alloc(8);
  [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((n, i) =>
    header.writeUInt32LE(n, 4 * i));
  binary.writeUInt32LE(size, 0);
  binary.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, text, binary, ...chunks]);
}

export function packWeapons(read, encode = (_, bytes) => bytes.toString("base64")) {
  const { models } = JSON.parse(read("assets/manifest.json"));
  const variants = new Set();
  return Object.values(models).map(({ variant, root, output }) => {
    if (!Number.isInteger(variant) || variant < 0 || variants.has(variant))
      throw new Error("Invalid or duplicate weapon variant for " + root);
    variants.add(variant);
    return {
      variant,
      root,
      encoded: encode(root, gzipSync(compressWeapon(read(output)), { level: 9 })),
    };
  });
}
