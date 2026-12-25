import * as T from "three";

// Distances are measured to the near edge of a cell. Zooming in can jump
// directly back to full detail. Separate return thresholds prevent flicker.
export function detailLevel(distanceSq, zoom, current, radius = 0) {
  const far = radius + (current === 2 ? 34 : 39) * zoom;
  const middle = radius + (current > 0 ? 21 : 25) * zoom;
  return distanceSq > far * far ? 2 : distanceSq > middle * middle ? 1 : 0;
}

// Hidden objects still update the matrices of all their children every frame.
// Skip that until they are shown again: the first visible frame catches up.
export function restHidden(node) {
  const update = node.updateMatrixWorld;
  node.updateMatrixWorld = function (force) {
    if (this.visible) update.call(this, force);
  };
}

// The same for every group inside, such as the spare parts of a gun.
export function restHiddenParts(root) {
  root.traverse((node) => {
    if (node.children.length) restHidden(node);
  });
}

export function updateStaticDetail(levels, camera, zoom) {
  for (const cell of levels) {
    const { center, radius } = cell.bounds;
    const next = detailLevel(
      center.distanceToSquared(camera.position),
      zoom,
      cell.level,
      radius,
    );
    if (cell.level === next) continue;
    cell.level = next;
    const start = next === 2 ? cell.nearOnly : next === 1 ? cell.tiny : 0;
    cell.geometry.setDrawRange(
      start,
      next === 2 ? cell.farCount : cell.nearCount - start,
    );
  }
}

// Each variant shares its attribute buffers. Only the triangle indices change.
const reduced = new WeakMap();
const originals = new WeakMap();
// Patrol meshes have private dye buffers but identical topology and weights.
const patrolIndices = new WeakMap();
function reducedIndex(geometry, level, low) {
  const skin = geometry.userData.operator && geometry.attributes.skinIndex;
  let shared;
  if (skin) {
    shared = patrolIndices.get(skin);
    if (!shared) patrolIndices.set(skin, (shared = []));
    if (shared[level]) return shared[level];
  }
  const size = geometry.hasAttribute("paintZone")
    ? level === 1
      ? 0.011
      : 0.028
    : geometry.userData.operator
      ? level === 1
        ? 0.024
        : 0.06
      : level === 1
        ? 0.016
        : 0.042;
  const pos = geometry.attributes.position;
  const cells = new Map(),
    tones = new Map(),
    indices = [];
  // The belt, boots and armbands of a patrol keep their outline and color.
  const dye = skin && geometry.attributes.color;
  function tone(i) {
    if (!dye) return 0;
    const id = dye.getX(i) + 4 * dye.getY(i) + 16 * dye.getZ(i);
    if (!tones.has(id)) tones.set(id, tones.size);
    return tones.get(id);
  }
  function vertex(i) {
    if (geometry.index) i = geometry.index.getX(i);
    const x = Math.round(pos.getX(i) / size);
    const y = Math.round(pos.getY(i) / size);
    const z = Math.round(pos.getZ(i) / size);
    // Never collapse points of the patrol body across two main joints. The legs
    // nearly touch, and a joint without cloth of its own would lose its shape.
    const joint = geometry.attributes.skinIndex?.getX(i) ?? 0;
    const part = joint + 32 * tone(i);
    const key = x + 1024 * (y + 1024 * (z + 1024 * part));
    if (!cells.has(key)) cells.set(key, i);
    return cells.get(key);
  }
  const count = geometry.index?.count ?? pos.count;
  for (let i = 0; i < count; i += 3) {
    const a = vertex(i),
      b = vertex(i + 1),
      c = vertex(i + 2);
    if (a !== b && a !== c && b !== c) indices.push(a, b, c);
  }
  if (!indices.length || indices.length === count) return null;
  const index = low.setIndex(indices).index;
  if (shared) shared[level] = index;
  return index;
}
function distantPart(geometry, level) {
  let variants = reduced.get(geometry);
  if (!variants) reduced.set(geometry, (variants = []));
  if (variants[level]) return variants[level];
  const low = new T.BufferGeometry();
  const index = reducedIndex(geometry, level, low);
  if (!index) return (variants[level] = geometry);
  for (const [name, attr] of Object.entries(geometry.attributes))
    low.setAttribute(name, attr);
  low.setIndex(index);
  originals.set(low, geometry);
  variants[level] = low;
  return low;
}
export function operatorDetail(root) {
  const parts = [];
  root.traverse((node) => {
    if (!node.isMesh) return;
    // A helmet or dropped pack may have been cloned from a distant bot.
    const full = originals.get(node.geometry) ?? node.geometry;
    if (node.isSkinnedMesh && !full.userData.operator) return;
    node.geometry = full;
    const middle =
      full.userData.equipment ||
      full.userData.operator ||
      full.hasAttribute("paintZone");
    if (!middle && (full.index || full.attributes.position.count < 600)) return;
    parts.push({ node, full, middle });
  });
  let level = 0;
  return (distanceSq, zoom) => {
    const next = detailLevel(distanceSq, zoom, level);
    if (next === level) return;
    level = next;
    for (const { node, full, middle } of parts)
      node.geometry =
        level === 2 || (middle && level === 1)
          ? distantPart(full, level)
          : full;
  };
}
