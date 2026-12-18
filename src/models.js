import { prop, reflex, coat, weaponFinish } from "./propMesh.js";
import { skinChoice } from "./skins.js";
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
// Cosmetic webbing and vented rail covers. Kept separate from functional mods.
function fieldTrim(root, variant) {
  const wrap = group(root),
    covers = group(root);
  const top = [0.074, 0, 0.085, 0.063][variant];
  for (const z of [0.222, 0.249]) {
    box(wrap, 0x353931, 0, top - 0.045, z, 0.096, 0.097, 0.025, 0.004);
    box(wrap, 0x69674f, 0, top - 0.045, z, 0.098, 0.099, 0.017, 0.003);
  }
  for (const s of [-1, 1]) {
    box(wrap, 0x272b27, s * 0.051, top - 0.042, 0.236, 0.009, 0.034, 0.056);
    box(wrap, 0x958667, s * 0.056, top - 0.042, 0.236, 0.003, 0.014, 0.032);
    const z = variant === 2 ? -0.474 : -0.389;
    box(covers, 0x212528, s * 0.06, -0.005, z, 0.012, 0.042, 0.15);
    for (let i = -3; i <= 3; i++)
      box(
        covers,
        0x51534a,
        s * 0.068,
        -0.005,
        z + i * 0.014,
        0.005,
        0.033,
        0.009,
      ).rotation.x = 0.29;
    for (const d of [-0.063, 0.063])
      ball(covers, 0x88816a, s * 0.067, -0.005, z + d, 0.003, 0.005, 0.005);
  }
  bake(wrap);
  bake(covers);
  return { wrap, covers };
}

export function rifle(parent, variant) {
  const root = group(parent),
    end = [-0.83, -0.286, -1.08, -0.83][variant];
  const frame = prop(root, variant, 0);
  const magazine = prop(root, variant, 1);
  let trim;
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
    magazine,
    setSkin(saved) {
      const skin = skinChoice(saved);
      frame.material = magazine.material = weaponFinish(skin);
      if (variant !== 1 && skin.mask & 3) trim ??= fieldTrim(root, variant);
      if (trim) {
        trim.wrap.visible = !!(skin.mask & 1);
        trim.covers.visible = !!(skin.mask & 2);
      }
    },
    update(slots = {}) {
      for (const [name, node] of Object.entries(parts))
        node.visible = Object.values(slots).includes(name);
    },
  };
}
