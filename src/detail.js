import * as T from "three";

// Distances are measured to the near edge of a cell. Zooming in can jump
// directly back to full detail. Separate return thresholds prevent flicker.
export function detailLevel(distanceSq, zoom, current, radius = 0) {
  const far = radius + (current === 2 ? 34 : 39) * zoom;
  const middle = radius + (current > 0 ? 21 : 25) * zoom;
  return distanceSq > far * far ? 2 : distanceSq > middle * middle ? 1 : 0;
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
      ? 0.009
      : 0.018
    : geometry.userData.operator
      ? level === 1
        ? 0.024
        : 0.044
      : level === 1
        ? 0.016
        : 0.035;
  const pos = geometry.attributes.position;
  const cells = new Map(),
    indices = [];
  function vertex(i) {
    if (geometry.index) i = geometry.index.getX(i);
    const x = Math.round(pos.getX(i) / size);
    const y = Math.round(pos.getY(i) / size);
    const z = Math.round(pos.getZ(i) / size);
    // The merged patrol body uses joint-local coordinates. Never collapse
    // a knee onto an elbow just because their local positions match.
    const joints = geometry.attributes.skinIndex;
    const joint = joints ? joints.getX(i) + 32 * joints.getY(i) : 0;
    const key = x + 1024 * (y + 1024 * (z + 1024 * joint));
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
