// One metre per cell. PlaneGeometry splits each quad from SW to NE.
export const groundWidth = 240,
  groundDepth = 224;
const stride = groundWidth + 1;
const heights = new Float32Array(stride * (groundDepth + 1));
let peak = 0;

// Overlapping shoulders break up the crests. Leave level pads for structures,
// insertion cover, loot and the tunnel mouths.
function hill(x, z, width, depth, rise, skew = 0) {
  for (let j = -depth; j <= depth; j++) {
    const center = x + j * skew;
    for (let i = Math.ceil(center - width); i <= center + width; i++) {
      const r2 = ((i - center) / width) ** 2 + (j / depth) ** 2;
      if (r2 >= 1) continue;
      const index = (z + j + groundDepth / 2) * stride + i + groundWidth / 2;
      const ripple =
        Math.sin(i * 0.53 + z + j * 0.24) * Math.cos((z + j) * 0.67 - i * 0.18);
      heights[index] += (rise + 0.19 * ripple) * (1 - r2) ** 2;
      peak = Math.max(peak, heights[index]);
    }
  }
}

// South saddle, with a clear view down both cottage approaches.
hill(-1, 81, 21, 13, 5.7, 0.18);
hill(12, 83, 14, 10, 1.45, -0.38);
hill(-13, 79, 11, 7, 0.95, 0.42);
hill(-61, 79, 16, 13, 3.6, -0.45);
hill(58, 78, 15, 9, 2.5, 0.55);
hill(74, 63, 9, 17, 2.9, -0.31);

// Staggered folds along the road and the two forest flanks.
hill(-6, 49, 5, 8, 1.35, -0.26);
hill(9, 51, 6, 7, 1.4, 0.42);
hill(-50, 41, 8, 16, 2.75, -0.3);
hill(-59, 34, 10, 8, 1.8, 0.28);
hill(-59, 7, 12, 10, 2.6, 0.36);
hill(-72, -12, 12, 6, 1.6, 0.15);
hill(48, 37, 10, 13, 3.25, -0.23);
hill(39, 32, 9, 8, 1.45, -0.48);
hill(53, 6, 14, 15, 3.1, 0.35);
hill(64, 13, 12, 8, 1.75, -0.3);
hill(-35, 24, 10, 6, 1.55, 0.65);
hill(25, 1, 8, 5, 1.25, -0.5);
hill(-28, -5, 6, 6, 1.6, 0.35);

// North woods and the approach to the compound.
hill(-62, -25, 10, 5, 1.45, 0.5);
hill(-78, -52, 8, 16, 3.35, -0.18);
hill(-6, -57, 6, 11, 2.3, 0.1);
hill(24, -54, 10, 8, 1.95, 0.2);
hill(46, -56, 8, 12, 2.5, 0.28);
hill(14, -84, 18, 19, 4.1, -0.25);
hill(29, -79, 13, 10, 2.2, -0.48);
hill(58, -94, 11, 11, 2.35, 0.22);

export function elevation(x, z) {
  x += groundWidth / 2;
  z += groundDepth / 2;
  if (x < 0 || z < 0 || x >= groundWidth || z >= groundDepth) return 0;
  const i = Math.floor(x),
    j = Math.floor(z);
  const k = j * stride + i;
  const u = x - i,
    v = z - j;
  const b = heights[k + 1],
    c = heights[k + stride];
  return u + v <= 1
    ? heights[k] * (1 - u - v) + b * u + c * v
    : heights[k + stride + 1] * (u + v - 1) + b * (1 - v) + c * (1 - u);
}

// Rapier stores the Z samples of each X column consecutively.
export function terrainCollider(R) {
  const columns = new Float32Array(heights.length);
  for (let x = 0; x <= groundWidth; x++)
    for (let z = 0; z <= groundDepth; z++)
      columns[x * (groundDepth + 1) + z] = heights[z * stride + x];
  return R.ColliderDesc.heightfield(groundDepth, groundWidth, columns, {
    x: groundWidth,
    y: 1,
    z: groundDepth,
  });
}

function firstEdge(p, d) {
  if (!d) return Infinity;
  return (d > 0 ? Math.floor(p) + 1 - p : Math.ceil(p) - 1 - p) / d;
}

// A ray's clearance is linear inside each triangle. Visit only crossings of
// the three grid line families, including diagonals, so grazing shots stop too.
export function terrainDistance(a, d, max, pad = 0) {
  const y = a.y - pad;
  if (Math.min(y, y + max * d.y) > peak) return max;
  let gap = y - elevation(a.x, a.z);
  if (gap <= 0) return 0;
  let tx = firstEdge(a.x, d.x),
    tz = firstEdge(a.z, d.z);
  let diag = firstEdge(a.x + a.z, d.x + d.z);
  const dx = 1 / Math.abs(d.x),
    dz = 1 / Math.abs(d.z);
  const step = 1 / Math.abs(d.x + d.z);
  let t = 0;
  while (t < max) {
    const end = Math.min(max, tx, tz, diag);
    const next = y + end * d.y - elevation(a.x + end * d.x, a.z + end * d.z);
    if (next <= 0) return t + ((end - t) * gap) / (gap - next);
    if (end === tx) tx += dx;
    if (end === tz) tz += dz;
    if (end === diag) diag += step;
    t = end;
    gap = next;
  }
  return max;
}
