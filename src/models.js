import { prop, reflex, coat } from "./propMesh.js";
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
  slate = 0x38393d,
  steel = 0x727576,
  brass = 0xe0a963;
export function rifle(parent, variant) {
  const root = group(parent),
    end = [-0.83, -0.286, -1.08, -0.83][variant];
  prop(root, variant, 0);
  const magazine = prop(root, variant, 1);
  const parts = {};
  for (const id of ["reflex", "scope", "grip", "angle", "silencer"]) {
    const part = (parts[id] = group(root));
    part.userData.tailored = true;
    if (id === "reflex" || id === "scope") {
      box(part, ink, 0, 0.112, -0.118, 0.077, 0.032, 0.128, 0.006);
      if (id === "reflex") {
        reflex(part);
        box(part, slate, 0, 0.228, -0.11, 0.029, 0.015, 0.028, 0.004);
        box(part, ink, 0.055, 0.17, -0.109, 0.021, 0.027, 0.035, 0.005);
      } else {
        part.scale.setScalar(0.81);
        part.position.y = 0.018;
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
      for (const z of [0.026, -0.036, -0.161]) {
        rod(part, slate, [0, 0.02, end + z], [0, 0.02, end + z - 0.012], 0.049);
      }
      rod(part, steel, [0, 0.02, end - 0.043], [0, 0.02, end - 0.047], 0.0495);
      rod(
        part,
        slate,
        [0, 0.02, end - 0.182],
        [0, 0.02, end - 0.19],
        0.047,
        0.042,
      );
      for (let j = 0; j < 3; j++)
        rod(
          part,
          slate,
          [0, 0.02, end - 0.104 - j * 0.024],
          [0, 0.02, end - 0.113 - j * 0.024],
          0.048,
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
      else {
        for (let j = 0; j < 6; j++)
          box(
            part,
            ink,
            0,
            -0.091 - j * 0.012,
            -0.397 - j * 0.001,
            0.072,
            0.005,
            0.066,
            0.002,
          );
        box(part, ink, 0, -0.18, -0.402, 0.071, 0.018, 0.077, 0.006);
        box(part, brass, 0, -0.169, -0.402, 0.069, 0.004, 0.074);
      }
    }
    if (id === "reflex") {
      const scale = variant === 1 ? 0.49 : 0.69;
      part.scale.set(scale, scale, scale * 1.22);
      part.position.set(
        0,
        (variant === 1 ? 0.053 : 0.101) - scale * 0.092,
        variant === 1 ? 0.078 : 0.01,
      );
    }
    if (variant === 1 && id === "silencer") part.scale.set(0.72, 0.72, 1);
    if (id === "grip" || id === "angle") {
      part.scale.set(0.84, 1, 0.91);
      part.position.z = -0.03;
    }
    bake(part);
    for (const node of part.children)
      if (node.isMesh && node.material.vertexColors) node.material = coat;
    part.visible = false;
  }
  return {
    root,
    end,
    parts,
    reload(t) {
      magazine.position.y = -0.19 * t;
      magazine.position.z = 0.044 * t;
      magazine.rotation.x = -0.19 * t;
    },
    update(slots = {}) {
      for (const [name, node] of Object.entries(parts))
        node.visible = Object.values(slots).includes(name);
    },
  };
}
