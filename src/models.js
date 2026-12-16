import * as T from "three";
import { group, mesh, box, ball, rod, bake, pi } from "./art.js";

// Build a tapered silhouette from a sequence of elliptical cross-sections.
export function contour(parent, color, rings, n = 12, opening = null) {
  if (!parent.userData.simple && !opening) {
    n = Math.max(n, 28);
    // Blend adjacent fabric cross-sections while keeping the seam rings.
    if (rings.length > 2) {
      const curve = new T.CatmullRomCurve3(
        rings.map(([y, x, z]) => new T.Vector3(x, y, z)),
        false,
        "catmullrom",
        0.36,
      );
      const offsets = new T.CatmullRomCurve3(
        rings.map(([y, , , d = 0]) => new T.Vector3(d, y, 0)),
        false,
        "catmullrom",
        0.36,
      );
      rings = curve
        .getPoints((rings.length - 1) * 3)
        .map(({ x, y, z }, i, arr) => [
          y,
          x,
          z,
          offsets.getPoint(i / (arr.length - 1)).x,
        ]);
    }
  }
  const vertices = [],
    faces = [];
  for (const [y, rx, rz, offset = 0] of rings) {
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5) / n) * pi * 2;
      vertices.push(Math.sin(a) * rx, y, Math.cos(a) * rz + offset);
    }
  }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      if (opening?.(i, ((j + 1) * 2 * pi) / n)) continue;
      const a = i * n + j,
        b = i * n + ((j + 1) % n);
      faces.push(a, b, a + n, b, b + n, a + n);
    }
  const end = (rings.length - 1) * n;
  for (let j = 1; j < n - 1; j++)
    faces.push(0, j + 1, j, end, end + j, end + j + 1);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return mesh(parent, g, color, 0, 0, 0);
}

const ink = 0x141c25,
  slate = 0x344452,
  steel = 0x5b6971,
  brass = 0xc4995b;
export function rifle(parent, variant) {
  const root = group(parent),
    sand = variant === 2 ? 0x738472 : 0x367aa0;
  const shape = (c, y, z, w, h, d, r = 0.005) =>
    box(root, c, 0, y, z, w, h, d, r);
  const end = [-0.83, -0.286, -1.08][variant];
  if (variant === 1) {
    shape(ink, -0.089, 0.007, 0.075, 0.189, 0.096, 0.016).rotation.x = -0.19;
    shape(slate, -0.182, 0.024, 0.083, 0.028, 0.107, 0.005);
    shape(ink, -0.013, -0.106, 0.084, 0.078, 0.304, 0.011);
    shape(0x5b666c, 0.033, -0.112, 0.082, 0.068, 0.328, 0.008);
    shape(ink, 0.031, -0.27, 0.065, 0.043, 0.039);
    shape(ink, -0.078, -0.082, 0.031, 0.018, 0.115);
    shape(ink, -0.056, -0.137, 0.034, 0.061, 0.017);
    shape(ink, 0.069, -0.245, 0.024, 0.026, 0.015);
    shape(ink, 0.072, 0.022, 0.069, 0.021, 0.028);
    for (const sign of [-1, 1]) {
      box(
        root,
        0x333e46,
        sign * 0.038,
        -0.105,
        0.01,
        0.009,
        0.101,
        0.063,
        0.004,
      ).rotation.x = -0.19;
      box(root, brass, sign * 0.042, -0.011, -0.038, 0.009, 0.014, 0.028);
      for (let j = 0; j < 6; j++)
        box(
          root,
          slate,
          sign * 0.041,
          0.031,
          0.025 - 0.012 * j,
          0.006,
          0.049,
          0.006,
        ).rotation.x = 0.23;
    }
  } else {
    shape(ink, 0, -0.096, 0.088, 0.131, 0.318, 0.012);
    shape(slate, 0.035, -0.106, 0.102, 0.083, 0.32, 0.009);
    shape(ink, -0.03, 0.168, 0.066, 0.079, 0.263);
    shape(slate, -0.048, 0.251, 0.084, 0.144, 0.146, 0.016);
    shape(ink, -0.048, 0.33, 0.09, 0.169, 0.029);
    shape(sand, -0.001, 0.236, 0.086, 0.049, 0.166);
    shape(ink, -0.14, 0.005, 0.062, 0.166, 0.076, 0.01).rotation.x = -0.26;
    shape(slate, -0.077, -0.076, 0.05, 0.023, 0.131);
    shape(sand, -0.065, -0.177, 0.081, 0.065, 0.114);
    if (!variant) {
      shape(ink, -0.146, -0.177, 0.074, 0.158, 0.09).rotation.x = 0.12;
      shape(ink, -0.232, -0.205, 0.072, 0.062, 0.099).rotation.x = 0.51;
      for (let j = -1; j < 2; j++)
        box(
          root,
          slate,
          0,
          -0.151,
          -0.182 + 0.024 * j,
          0.077,
          0.11,
          0.008,
        ).rotation.x = 0.12;
    } else shape(ink, -0.086, -0.175, 0.07, 0.091, 0.109, 0.008);
    shape(steel, 0.058, -0.118, 0.092, 0.03, 0.325);
    shape(ink, 0.083, -0.085, 0.065, 0.022, 0.284);
    shape(sand, 0.019, -0.405, 0.093, 0.122, 0.31, 0.012);
    for (let j = 0; j < 7; j++) {
      shape(ink, 0.031, -0.289 - j * 0.039, 0.098, 0.025, 0.023, 0.004);
      shape(slate, 0.087, -0.29 - j * 0.039, 0.079, 0.014, 0.028, 0);
    }
    for (const s of [-1, 1]) {
      box(root, ink, s * 0.052, 0.022, -0.131, 0.009, 0.038, 0.113, 0.004);
      box(root, steel, s * 0.058, 0.021, -0.11, 0.009, 0.012, 0.06);
      box(root, brass, s * 0.055, 0.043, -0.021, 0.009, 0.031, 0.023);
    }
    rod(root, slate, [0, 0.02, -0.52], [0, 0.02, end], variant ? 0.021 : 0.024);
    rod(root, ink, [0, 0.02, end + 0.077], [0, 0.02, end], 0.034);
    if (variant) {
      shape(sand, 0, -0.599, 0.084, 0.099, 0.156, 0.009);
      shape(ink, 0.019, -1.049, 0.069, 0.061, 0.098, 0.005);
      shape(sand, 0.022, 0.212, 0.088, 0.084, 0.212, 0.016);
      rod(root, ink, [0, 0.171, -0.358], [0, 0.171, 0.093], 0.042);
      for (const z of [-0.339, 0.053]) {
        rod(root, slate, [0, 0.171, z - 0.068], [0, 0.171, z + 0.068], 0.063);
        rod(
          root,
          0x275360,
          [0, 0.171, z - 0.069],
          [0, 0.171, z + 0.069],
          0.051,
        );
      }
      for (const z of [-0.206, -0.039])
        shape(ink, 0.142, z, 0.098, 0.154, 0.052, 0.009);
      shape(sand, 0.218, -0.122, 0.079, 0.064, 0.053, 0.008);
      shape(ink, -0.031, 0.144, 0.069, 0.107, 0.041, 0.005);
    } else {
      shape(ink, 0.078, -0.555, 0.041, 0.107, 0.04);
      shape(ink, 0.1, 0.005, 0.043, 0.049, 0.033);
    }
  }
  if (variant === 0) {
    // Contrasting insets, highlights and recessed panels on the game model.
    for (const sign of [-1, 1]) {
      box(root, ink, sign * 0.044, -0.058, 0.253, 0.009, 0.061, 0.093, 0.004);
      box(root, 0x625e51, sign * 0.05, -0.055, 0.248, 0.007, 0.028, 0.075);
      box(root, 0xddd0a8, sign * 0.045, 0.008, 0.233, 0.005, 0.006, 0.136);
      box(root, 0x796c52, sign * 0.047, -0.019, -0.405, 0.005, 0.012, 0.283);
      box(root, sand, sign * 0.044, -0.036, -0.093, 0.006, 0.012, 0.084, 0.003);
      for (let j = 0; j < 7; j++) {
        box(
          root,
          0x403e36,
          sign * 0.047,
          -0.014,
          -0.29 - 0.039 * j,
          0.006,
          0.014,
          0.019,
        );
        box(
          root,
          0xd4bf91,
          sign * 0.047,
          0.057,
          -0.29 - 0.039 * j,
          0.004,
          0.006,
          0.031,
        );
      }
      for (const z of [-0.235, -0.184, -0.034, 0.025]) {
        rod(
          root,
          0x9b9586,
          [sign * 0.042, -0.018, z],
          [sign * 0.055, -0.018, z],
          0.007,
        );
      }
      for (let j = 0; j < 5; j++)
        box(
          root,
          slate,
          sign * 0.031,
          -0.098 - j * 0.022,
          -0.006 + j * 0.006,
          0.006,
          0.007,
          0.068,
        );
    }
    for (let j = 0; j < 10; j++)
      shape(ink, 0.099, -0.221 + j * 0.024, 0.071, 0.014, 0.015, 0);
    for (let j = 0; j < 4; j++)
      shape(steel, 0.02, -0.769 - j * 0.016, 0.064, 0.062, 0.006, 0);
    shape(slate, -0.252, -0.213, 0.079, 0.019, 0.101, 0.006).rotation.x = 0.42;
    shape(0x5b584a, -0.043, -0.402, 0.059, 0.013, 0.31, 0);
    shape(ink, -0.088, 0.138, 0.047, 0.037, 0.119, 0.007).rotation.x = 0.39;
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      box(
        root,
        i === 0 ? brass : steel,
        sign * (variant === 1 ? 0.043 : 0.049),
        0.013,
        -0.118 - i * 0.016,
        0.004,
        0.031,
        0.009,
        0.001,
      ).rotation.x = 0.34;
    if (variant !== 1)
      for (let j = 0; j < 7; j++)
        box(
          root,
          ink,
          sign * 0.047,
          0.018,
          -0.32 - j * 0.031,
          0.005,
          0.018,
          0.02,
          0.004,
        );
  }
  bake(root);
  const parts = {};
  for (const id of ["reflex", "scope", "grip", "angle", "silencer"]) {
    const part = (parts[id] = group(root));
    if (id === "reflex" || id === "scope") {
      box(part, ink, 0, 0.112, -0.118, 0.087, 0.043, 0.119, 0.006);
      if (id === "reflex") {
        box(part, ink, 0, 0.16, -0.116, 0.104, 0.104, 0.067, 0.017);
        box(part, 0x24afc4, 0, 0.164, -0.116, 0.074, 0.069, 0.069, 0.008);
        box(part, 0xf15034, 0, 0.16, -0.079, 0.012, 0.012, 0.009);
      } else {
        rod(part, slate, [0, 0.167, -0.254], [0, 0.167, -0.007], 0.046);
        for (const z of [-0.26, -0.006]) {
          rod(part, ink, [0, 0.167, z - 0.04], [0, 0.167, z + 0.04], 0.058);
          rod(
            part,
            0x39aabd,
            [0, 0.167, z - 0.041],
            [0, 0.167, z + 0.041],
            0.041,
          );
        }
        box(part, brass, 0, 0.212, -0.142, 0.052, 0.044, 0.04);
      }
    } else if (id === "silencer") {
      rod(
        part,
        ink,
        [0, 0.02, end + 0.036],
        [0, 0.02, end - 0.187],
        0.046,
        0.046,
        14,
      );
      rod(part, steel, [0, 0.02, end - 0.029], [0, 0.02, end - 0.047], 0.048);
      for (let j = 0; j < 3; j++)
        rod(
          part,
          slate,
          [0, 0.02, end - 0.104 - j * 0.024],
          [0, 0.02, end - 0.113 - j * 0.024],
          0.047,
        );
    } else {
      const angle = id === "angle";
      box(part, ink, 0, -0.055, -0.397, 0.076, 0.043, 0.147);
      box(
        part,
        slate,
        0,
        -0.121,
        -0.398,
        0.069,
        0.137,
        0.071,
        0.01,
      ).rotation.x = angle ? 0.87 : 0.09;
      if (angle) box(part, ink, 0, -0.149, -0.345, 0.068, 0.071, 0.054);
      else box(part, brass, 0, -0.173, -0.402, 0.07, 0.012, 0.077);
    }
    if (variant === 1 && id === "reflex") {
      part.scale.setScalar(0.68);
      part.position.set(0, 0.004, 0.071);
    }
    if (variant === 1 && id === "silencer") part.scale.set(0.72, 0.72, 1);
    bake(part);
    part.visible = false;
  }
  return {
    root,
    end,
    parts,
    update(slots) {
      for (const [name, node] of Object.entries(parts))
        node.visible = Object.values(slots).includes(name);
    },
  };
}
