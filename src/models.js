import * as T from "three";
import { group, mesh, box, ball, rod, bake, pi } from "./art.js";

// Build a tapered silhouette from a sequence of elliptical cross-sections.
export function contour(parent, color, rings, n = 12) {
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
    sand = variant ? 0xa95939 : 0xa99a76;
  const shape = (c, y, z, w, h, d, r = 0.005) =>
    box(root, c, 0, y, z, w, h, d, r);
  const end = variant ? -0.67 : -0.83;
  shape(ink, 0, -0.096, 0.088, 0.131, 0.318, 0.012);
  shape(slate, 0.035, -0.106, 0.102, 0.083, 0.32, 0.009);
  shape(ink, -0.03, 0.168, 0.066, 0.079, 0.263);
  shape(slate, -0.048, 0.251, 0.084, 0.144, 0.146, 0.016);
  shape(ink, -0.048, 0.33, 0.09, 0.169, 0.029);
  shape(sand, -0.001, 0.236, 0.086, 0.049, 0.166);
  shape(ink, -0.14, 0.005, 0.062, 0.166, 0.076, 0.01).rotation.x = -0.26;
  shape(slate, -0.077, -0.076, 0.05, 0.023, 0.131);
  shape(sand, -0.065, -0.177, 0.081, 0.065, 0.114);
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
  rod(root, slate, [0, 0.02, -0.52], [0, 0.02, end], variant ? 0.047 : 0.024);
  rod(root, ink, [0, 0.02, end + 0.077], [0, 0.02, end], 0.034);
  if (variant) {
    rod(root, ink, [0, -0.046, -0.25], [0, -0.046, end + 0.01], 0.035);
    shape(ink, -0.005, -0.458, 0.11, 0.143, 0.135, 0.017);
  } else {
    shape(ink, 0.078, -0.555, 0.041, 0.107, 0.04);
    shape(ink, 0.1, 0.005, 0.043, 0.049, 0.033);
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
    bake(part);
    part.visible = false;
  }
  return {
    root,
    end,
    update(slots) {
      for (const [name, node] of Object.entries(parts))
        node.visible = Object.values(slots).includes(name);
    },
  };
}
