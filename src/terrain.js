import { spawnPoints } from "./rules.js";
import { locations, places } from "./locations.js";
import { back, east, earthwork, onRoof, top, west } from "./bunkerPlan.js";
import {
  barricades,
  lumber,
  outcrops,
  rails,
  stacks,
  tunnels,
  vehicles,
  watchtowers,
} from "./sector.js";

// One metre per cell. PlaneGeometry splits each quad from SW to NE.
export const groundWidth = 300,
  groundDepth = 276;
const stride = groundWidth + 1;
const heights = new Float32Array(stride * (groundDepth + 1));
let peak = 0;

// Overlapping shoulders break up the crests.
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
    }
  }
}

// Folds along the ridge road and the north woods.
hill(-6, -101, 11, 8, 2.6, 0.3);
hill(30, -78, 14, 8, 3.7, -0.35);
hill(46, -84, 9, 6, 1.9, 0.3);
hill(74, -108, 13, 9, 3.4, 0.25);
hill(96, -108, 10, 7, 2.6, -0.2);
hill(64, -50, 9, 10, 3.2, 0.3);
hill(36, -56, 9, 13, 4.1, -0.2);
hill(14, -46, 11, 12, 3.9, 0.2);
hill(-4, -70, 8, 6, 2.2, 0.4);
hill(-26, -46, 12, 11, 4.2, -0.2);
hill(-36, -56, 10, 6, 2.4, 0.4);
hill(114, -62, 7, 13, 3.1, 0.1);

// West, between the hospital, the barracks and the depot.
hill(-96, -82, 9, 10, 2.7, 0.3);
hill(-100, -56, 12, 9, 3.9, -0.2);
hill(-90, -26, 7, 9, 2.5, 0.25);
hill(-58, -22, 13, 10, 4.3, 0.25);
hill(-42, -14, 11, 8, 3.2, -0.4);
hill(-34, 18, 9, 9, 2.9, 0.2);
hill(-56, 20, 12, 10, 4.4, -0.3);
hill(-66, 52, 12, 9, 3.8, 0.35);
hill(-106, 46, 9, 9, 2.9, -0.2);

// East, between the depot, the works and the bunker site.
hill(42, -20, 12, 10, 4.2, 0.3);
hill(37, 14, 11, 10, 3.9, -0.3);
hill(56, 12, 12, 9, 4.3, 0.25);
hill(74, 26, 12, 9, 3.6, -0.2);
hill(112, 52, 8, 13, 3.4, 0.15);
hill(52, 44, 15, 12, 4.8, 0.2);
hill(80, 54, 9, 11, 3.2, 0.15);

// South woods.
hill(-26, 44, 14, 11, 4.4, -0.25);
hill(-46, 98, 15, 10, 4.7, 0.3);
hill(-74, 80, 10, 8, 3, 0.2);
hill(-90, 112, 13, 8, 3.2, 0.1);
hill(-2, 104, 13, 9, 3.6, -0.3);
hill(8, 80, 14, 10, 4.6, 0.25);
hill(36, 100, 14, 12, 4.4, 0.2);

// The bunker site is cut into a ridge, open to the road in the north-west.
hill(56, 96, 9, 17, 5.2, 0.1);
hill(66, 115, 15, 9, 5.8, -0.2);
hill(92, 116, 17, 9, 6.2, 0.1);
hill(107, 98, 11, 17, 6, -0.1);
hill(101, 80, 9, 8, 4.4, 0.2);

// Structures, supplies and props stand on level ground.
function level(x, z, w, d, rim) {
  const reach = rim + 1;
  for (let j = Math.floor(z - d / 2 - reach); j <= z + d / 2 + reach; j++)
    for (let i = Math.floor(x - w / 2 - reach); i <= x + w / 2 + reach; i++) {
      const a = i + groundWidth / 2,
        b = j + groundDepth / 2;
      if (a < 0 || b < 0 || a > groundWidth || b > groundDepth) continue;
      const t = Math.min(
        1,
        Math.hypot(
          Math.max(0, Math.abs(i - x) - w / 2 - 1),
          Math.max(0, Math.abs(j - z) - d / 2 - 1),
        ) / rim,
      );
      heights[b * stride + a] *= t * t * (3 - 2 * t);
    }
}
for (const { x, z, w, d } of locations) level(x, z, w, d, 7);
for (const { x, z } of spawnPoints) level(x, z, 10, 10, 6);
for (const t of tunnels) level(t.x - t.side * 8, t.z, 44, 14, 6);
for (const p of places)
  if (p.at === "wild")
    p.type === "cabin" ? level(p.x, p.z + 1, 13, 13, 7) : level(p.x, p.z, 4, 4, 6);
for (const [x, z, w, d] of barricades) level(x, z, w, d, 5);
for (const [x, z] of vehicles) level(x, z, 3, 7, 5);
for (const [x, z] of watchtowers) level(x, z, 5, 5, 5);
for (const [x, z] of stacks) level(x + 0.7, z, 3, 2, 5);
for (const [x, z] of outcrops) level(x + Math.sign(x) * 1.1, z, 4, 2, 5);
for (const [x, z, n] of rails) level(x + Math.sign(x) * n, z, 2 * n, 1, 5);
for (const [x, z] of lumber) level(x, z, 3, 5, 5);
// Earth covers three sides of the bunker. The yard in front stays level.
level(80, 80, 40, 12, 6);
for (let z = 60; z <= back + 16; z++)
  for (let x = west - 20; x <= east + 26; x++) {
    const i = (z + groundDepth / 2) * stride + x + groundWidth / 2;
    if (z >= 80) heights[i] = earthwork(x, z, heights[i]);
  }
for (const h of heights) peak = Math.max(peak, h);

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

// Rise per metre of the terrain triangle under a point, uphill along x and z.
export function gradient(x, z, out) {
  x += groundWidth / 2;
  z += groundDepth / 2;
  out.x = out.z = 0;
  if (x < 0 || z < 0 || x >= groundWidth || z >= groundDepth) return out;
  const i = Math.floor(x),
    j = Math.floor(z);
  const k = j * stride + i;
  const b = heights[k + 1],
    c = heights[k + stride];
  if (x - i + z - j <= 1) {
    out.x = b - heights[k];
    out.z = c - heights[k];
  } else {
    out.x = heights[k + stride + 1] - c;
    out.z = heights[k + stride + 1] - b;
  }
  return out;
}
// Nobody walks up ground steeper than this, 45 degrees.
export const steepest = 1;
const incline = { x: 0, z: 0 };
export function tooSteep(x, z) {
  gradient(x, z, incline);
  return Math.hypot(incline.x, incline.z) > steepest;
}
// Turn a step that leads up a steep face along its foot. `v.y` is the height of
// the boots, so a jump cannot land higher on the face than it reaches.
export function climb(v, dx, dz, out) {
  // The grass on the bunker lies a centimetre above the edge of its roof.
  const ease = v.y > elevation(v.x, v.z) + 0.001 ? 0.02 : 0.0001;
  for (let i = 0; i < 3; i++) {
    const x = v.x + dx,
      z = v.z + dz;
    if (elevation(x, z) <= v.y + ease || !tooSteep(x, z)) {
      out.x = dx;
      out.z = dz;
      return out;
    }
    const uphill =
      Math.max(0, dx * incline.x + dz * incline.z) /
      (incline.x ** 2 + incline.z ** 2);
    dx -= uphill * incline.x;
    dz -= uphill * incline.z;
  }
  out.x = out.z = 0;
  return out;
}
const slideSpeed = 3.6;
// Boots on a steep face slip down it. Returns the step for this tick or null.
export function slip(v, dt, out) {
  if (Math.abs(v.y - elevation(v.x, v.z)) > 0.001 || !tooSteep(v.x, v.z))
    return null;
  const k = (-slideSpeed * dt) / Math.hypot(incline.x, incline.z);
  out.x = k * incline.x;
  out.z = k * incline.z;
  return out;
}

// The height that carries plants, which also grow on the roof of the bunker.
export const surface = (x, z) => (onRoof(x, z) ? top : elevation(x, z));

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
