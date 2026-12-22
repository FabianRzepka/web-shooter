import { BufferAttribute } from "three";

// Compact baked triangle lists before generating UVs, dye and skin weights.
// Hash collisions only extend a chain. All attributes must match exactly.
export function indexOperator(geometry) {
  const count = geometry.attributes.position.count;
  if (geometry.index || count < 3) return;
  const attributes = Object.entries(geometry.attributes);
  const position = geometry.attributes.position.array;
  const bits = new Uint32Array(
    position.buffer,
    position.byteOffset,
    position.length,
  );
  const heads = new Int32Array(count).fill(-1);
  const next = new Int32Array(count);
  const indices =
    count <= 65535 ? new Uint16Array(count) : new Uint32Array(count);
  let size = 0;
  function same(a, b) {
    for (const [, { array, itemSize }] of attributes)
      for (let k = 0; k < itemSize; k++)
        if (array[a * itemSize + k] !== array[b * itemSize + k]) return false;
    return true;
  }
  for (let i = 0; i < count; i++) {
    const hash =
      Math.imul(bits[i * 3], 73856093) ^
      Math.imul(bits[i * 3 + 1], 19349663) ^
      Math.imul(bits[i * 3 + 2], 83492791);
    const bucket = ((hash ^ (hash >>> 16)) >>> 0) % count;
    let j = heads[bucket];
    while (j !== -1 && !same(i, j)) j = next[j];
    if (j === -1) {
      j = size++;
      next[j] = heads[bucket];
      heads[bucket] = j;
      if (i !== j)
        for (const [, { array, itemSize }] of attributes)
          for (let k = 0; k < itemSize; k++)
            array[j * itemSize + k] = array[i * itemSize + k];
    }
    indices[i] = j;
  }
  if (size === count) return;
  for (const [name, { array, itemSize, normalized }] of attributes)
    geometry.setAttribute(
      name,
      new BufferAttribute(
        array.slice(0, size * itemSize),
        itemSize,
        normalized,
      ),
    );
  geometry.setIndex(new BufferAttribute(indices, 1));
}

// Indexed, packed float attributes from the operator GLB. Keep Three's face
// order and float32 accumulation so the animated fabric shades identically.
export function fabricNormals({ index, attributes: { position, normal } }) {
  const p = position.array, n = normal.array, faces = index.array;
  n.fill(0);
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i] * 3, b = faces[i + 1] * 3, c = faces[i + 2] * 3;
    const x = p[c] - p[b], y = p[c + 1] - p[b + 1], z = p[c + 2] - p[b + 2];
    const u = p[a] - p[b], v = p[a + 1] - p[b + 1], w = p[a + 2] - p[b + 2];
    const nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
    for (let j = i; j < i + 3; j++) {
      const k = faces[j] * 3;
      n[k] += nx;
      n[k + 1] += ny;
      n[k + 2] += nz;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i], y = n[i + 1], z = n[i + 2];
    const inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    n[i] *= inv;
    n[i + 1] *= inv;
    n[i + 2] *= inv;
  }
  normal.needsUpdate = true;
}
