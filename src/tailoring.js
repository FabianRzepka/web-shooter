import * as T from "three";
import { fieldFabric } from "./art.js";

// A single tube follows the bent arm. Both segments share the elbow rings,
// so no cut face is exposed as the hands move from rest to an aiming pose.
export function sleeveMesh(parent, side) {
  const steps = 24;
  // Segment position, width, depth, shading at the seam.
  const profile = [
    [-0.26, 0.012, 0.014, 0.85],
    [-0.23, 0.049, 0.054, 0.98],
    [-0.15, 0.077, 0.081, 1.05],
    [-0.04, 0.091, 0.098, 1.04],
    [0.13, 0.098, 0.101, 1],
    [0.28, 0.094, 0.096, 1],
    [0.322, 0.092, 0.094, 1],
    [0.329, 0.093, 0.095, 1],
    [0.407, 0.088, 0.09, 1],
    [0.414, 0.086, 0.089, 0.84],
    [0.435, 0.085, 0.088, 0.82],
    [0.46, 0.083, 0.086, 0.95],
    [0.56, 0.077, 0.082, 1],
    [0.64, 0.073, 0.077, 0.85],
    [0.69, 0.079, 0.081, 1.04],
    [0.72, 0.076, 0.078, 0.99],
    [0.76, 0.069, 0.07, 0.78],
    [0.8, 0.077, 0.08, 1.05],
    [0.84, 0.076, 0.079, 1],
    [0.9, 0.069, 0.074, 0.94],
    [0.96, 0.066, 0.071, 1],
    [1, 0.068, 0.071, 0.96],
    [1.06, 0.07, 0.072, 1],
    [1.14, 0.073, 0.075, 1],
    [1.24, 0.072, 0.076, 1],
    [1.36, 0.068, 0.07, 0.97],
    [1.44, 0.061, 0.064, 0.91],
    [1.49, 0.066, 0.07, 1.03],
    [1.54, 0.063, 0.065, 0.97],
    [1.57, 0.056, 0.058, 0.8],
    [1.61, 0.059, 0.06, 0.93],
    [1.66, 0.054, 0.055, 0.86],
    [1.72, 0.049, 0.051, 0.77],
    [1.76, 0.04, 0.04, 0.7],
  ];
  const indices = [],
    colors = [],
    print = [],
    uv = [],
    rings = [];
  const base = new T.Color(0x45675f),
    gold = new T.Color(0xe4ac52),
    piping = new T.Color(0x233d3a);
  for (const [j, [t, w, d, light]] of profile.entries()) {
    const ring = [];
    const tint =
      t >= 0.329 && t <= 0.407
        ? gold
        : t >= 0.414 && t <= 0.435
          ? piping
          : base;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const c = Math.cos(a),
        s = Math.sin(a);
      const fold =
        0.004 * Math.sin(3 * a + 9 * t) + 0.002 * Math.cos(6 * a - 5 * t);
      ring.push([(w + fold) * c, (d + fold) * s, Math.sin(a + 7 * t) * 0.008]);
      const edge = i === 6 || i === 18 ? 0.83 : 1;
      const shade = light * edge * (1 + 0.055 * Math.sin(a * 3 + 9 * t));
      colors.push(tint.r * shade, tint.g * shade, tint.b * shade);
      print.push(tint === base ? 1 : 0);
      uv.push(i / steps, t * 0.58);
      if (j) {
        const k = (j - 1) * steps + i,
          n = (j - 1) * steps + ((i + 1) % steps);
        indices.push(k, n, k + steps, n, n + steps, k + steps);
      }
    }
    rings.push(ring);
  }
  const geometry = new T.BufferGeometry();
  const position = new T.BufferAttribute(
    new Float32Array(colors.length),
    3,
  ).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.setAttribute("printMask", new T.Float32BufferAttribute(print, 1));
  const mesh = new T.Mesh(geometry, fieldFabric);
  geometry.userData.sleeve = true;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  const center = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    tangent = new T.Vector3(),
    xAxis = new T.Vector3(),
    zAxis = new T.Vector3();
  return (shoulder, elbow, wrist) => {
    a.subVectors(elbow, shoulder).normalize();
    b.subVectors(wrist, elbow).normalize();
    xAxis.set(side, 0, 0);
    let k = 0;
    for (const [j, [t]] of profile.entries()) {
      const mix = T.MathUtils.smoothstep(t, 0.72, 1.26);
      tangent.lerpVectors(a, b, mix).normalize();
      zAxis.crossVectors(tangent, xAxis).normalize();
      xAxis.crossVectors(zAxis, tangent).normalize();
      if (t <= 1) center.lerpVectors(shoulder, elbow, t);
      else center.lerpVectors(elbow, wrist, t - 1);
      if (t < 0) center.x += t * 0.175 * side;
      for (const [u, v, h] of rings[j]) {
        position.setXYZ(
          k++,
          center.x + xAxis.x * u + zAxis.x * v + tangent.x * h,
          center.y + xAxis.y * u + zAxis.y * v + tangent.y * h,
          center.z + xAxis.z * u + zAxis.z * v + tangent.z * h,
        );
      }
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

// Shape diagonal tension folds into the garment instead of stacking bands.
export function drape(mesh, regions) {
  const geo = mesh.geometry,
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i),
      a = Math.atan2(x, z);
    let offset = 0;
    for (const [level, slope, amplitude, span] of regions) {
      const u =
        (y - level - slope * Math.sin(a + 0.7) - 0.006 * Math.sin(2 * a)) /
        span;
      offset +=
        amplitude * (Math.exp(-u * u) - 0.64 * Math.exp(-((u - 1.42) ** 2)));
    }
    p.setXYZ(i, x + Math.sin(a) * offset, y, z + Math.cos(a) * offset);
  }
  geo.computeVertexNormals();
}

// Padded canvas panels with a soft rectangular cross-section and a stitched lip.
export function panel(parent, color, x, y, z, w, h, d) {
  const rings = [
    [-0.5, 0.72],
    [-0.47, 0.9],
    [-0.39, 0.98],
    [-0.24, 1],
    [0, 1.02],
    [0.2, 1],
    [0.36, 0.98],
    [0.455, 0.91],
    [0.49, 0.78],
    [0.5, 0.59],
  ];
  const vertices = [],
    indices = [],
    n = 32;
  const rounded = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.55);
  rings.forEach(([height, scale], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      const bulge = scale * (1 + 0.018 * Math.sin(5 * a + 11 * height));
      vertices.push(
        x + w * 0.5 * rounded(Math.sin(a)) * bulge,
        y + h * height,
        z + d * 0.5 * rounded(Math.cos(a)) * bulge,
      );
      if (j) {
        const k = (j - 1) * n + i,
          b = (j - 1) * n + ((i + 1) % n);
        indices.push(k, b, k + n, b, b + n, k + n);
      }
    }
  });
  const last = (rings.length - 1) * n;
  for (let j = 1; j < n - 1; j++)
    indices.push(0, j + 1, j, last, last + j, last + j + 1);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const shape = new T.Mesh(geometry, new T.MeshLambertMaterial({ color }));
  parent.add(shape);
  return shape;
}
