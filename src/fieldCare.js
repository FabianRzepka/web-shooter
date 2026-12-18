import * as T from "three";
import { group, box, cyl, bake, weave, pi, V } from "./art.js";

// Use the same materials and shapes in the inventory and the character's hands.
export function careModel(id) {
  const g = new T.Group();
  g.userData.tailored = true;
  if (id === "bandage") {
    const ring = (color, radius, length, x = 0) =>
      (cyl(g, color, x, 0, 0, radius, radius, length, 36).rotation.z = pi / 2);
    ring(0xfff4da, 0.053, 0.118);
    for (const s of [-1, 1]) {
      ring(0xe1d1b3, 0.054, 0.005, s * 0.055);
      ring(0xc0ad8e, 0.036, 0.003, s * 0.059);
      ring(0xfff7dc, 0.032, 0.003, s * 0.061);
      ring(0x513f33, 0.019, 0.003, s * 0.063);
      ring(0xc52c33, 0.054, 0.005, s * 0.025);
      box(g, 0xb51e26, 0, 0, s * 0.054, 0.034, 0.011, 0.003);
      box(g, 0xb51e26, 0, 0, s * 0.054, 0.011, 0.034, 0.003);
    }
    ring(0xfaf9ee, 0.054, 0.045);
  } else {
    const dark = 0x202935,
      yellow = 0xf5a323;
    box(g, dark, 0, 0, 0, 0.255, 0.155, 0.095, 0.013);
    box(g, yellow, 0, 0.043, 0, 0.258, 0.056, 0.098, 0.008);
    box(g, dark, 0, 0.104, 0, 0.115, 0.019, 0.026, 0.006);
    for (const s of [-1, 1]) {
      box(g, dark, 0.05 * s, 0.089, 0, 0.019, 0.035, 0.026);
      box(g, 0x15191f, s * 0.088, 0.013, 0.052, 0.03, 0.044, 0.014, 0.004);
      box(g, 0xadb8ba, s * 0.088, 0.013, 0.061, 0.024, 0.016, 0.005);
      box(g, yellow, s * 0.108, -0.045, 0, 0.016, 0.063, 0.1);
      // Raised crossed spanners on the face.
      box(g, 0xffcf62, 0, -0.021, 0.051, 0.096, 0.012, 0.005).rotation.z =
        s * 0.71;
      cyl(
        g,
        0xffcf62,
        0.035 * s,
        0.009,
        0.051,
        0.017,
        0.017,
        0.006,
        6,
      ).rotation.x = pi / 2;
      cyl(g, dark, 0.035 * s, 0.009, 0.055, 0.009, 0.009, 0.003, 6).rotation.x =
        pi / 2;
    }
  }
  bake(g);
  weave(g, id === "repair" ? "shell" : undefined);
  return g;
}

const smooth = T.MathUtils.smoothstep;
export function fieldCare(chest, head, arms, reach) {
  const roll = careModel("bandage"),
    kit = careModel("repair");
  chest.add(roll, kit);
  const tool = group(chest);
  // Driver origin is its tip, local +X points along the handle.
  for (const [color, x, r, length] of [
    [0xbfcbd0, 0.05, 0.013, 0.1],
    [0x25292e, 0.104, 0.029, 0.035],
    [0xffab22, 0.187, 0.042, 0.14],
    [0x303940, 0.264, 0.041, 0.017],
  ])
    cyl(tool, color, x, 0, 0, r, r, length, 12).rotation.z = pi / 2;
  for (const z of [-0.032, 0.032])
    box(tool, 0x292f33, 0.17, 0, z, 0.078, 0.012, 0.006);
  box(tool, 0xffad25, 0.195, -0.083, 0, 0.052, 0.144, 0.055, 0.009);
  box(tool, 0x262b32, 0.185, -0.164, 0, 0.105, 0.038, 0.078, 0.008);
  box(tool, 0xffc44a, 0.185, -0.176, 0, 0.107, 0.009, 0.08);
  bake(tool);
  weave(tool, "shell");
  // A continuous strip follows the lower-arm joint. Expose successive triangles
  // as the roll unwinds, keeping the free end aligned with the orbiting hand.
  const wraps = arms.map(({ lower }) => {
    const pos = [],
      uv = [],
      indices = [];
    for (let i = 0; i <= 96; i++) {
      const t = i / 96,
        a = t * 4 * pi,
        radius = 0.091 - 0.009 * t;
      for (const edge of [-1, 1]) {
        pos.push(
          radius * Math.cos(a),
          -0.084 - 0.083 * t + 0.024 * edge,
          radius * Math.sin(a),
        );
        uv.push(8 * t, (edge + 1) / 2);
      }
      const j = 2 * i;
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const cloth = new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ color: 0xfff0ce, side: T.DoubleSide }),
    );
    lower.add(cloth);
    return cloth;
  });
  const point = new V(),
    home = new V(),
    axis = new V(1, 0, 0),
    along = new V(0, -1, 0);
  function pose(id, t, s) {
    const wrapping = id === "bandage",
      fixing = id === "repair";
    roll.visible = wrapping;
    kit.visible = tool.visible = fixing;
    const index = s > 0 ? 1 : 0;
    wraps.forEach((m, i) => (m.visible = wrapping && i === index));
    if (!wrapping && !fixing) return false;
    const lift = smooth(t, 0, 0.2),
      release = smooth(t, 0.82, 1),
      active = lift * (1 - release);
    const move = (side, target) => {
      target.lerp(home.set(0.235 * side, 0.063, -0.24), 1 - active);
      reach(arms[side > 0 ? 1 : 0], side, target, 0, 0.26 * active);
    };
    chest.rotation.y = T.MathUtils.lerp(
      chest.rotation.y,
      -s * (wrapping ? 1.19 : 0.18),
      active,
    );
    head.rotation.x = T.MathUtils.lerp(
      head.rotation.x,
      wrapping ? -0.54 : -0.23,
      active,
    );
    head.rotation.y = T.MathUtils.lerp(
      head.rotation.y,
      wrapping ? -0.26 * s : 0.12 * s,
      active,
    );
    if (wrapping) {
      const progress = smooth(t, 0.19, 0.81),
        angle = progress * 4 * pi;
      move(s, point.set(0.067 * s, 0.46, -0.452));
      const lower = arms[index].lower;
      wraps[index].geometry.setDrawRange(0, 6 * Math.round(progress * 96));
      point.set(
        0.133 * Math.cos(angle),
        (-0.084 - 0.083 * progress) * lower.scale.y,
        0.133 * Math.sin(angle),
      );
      point.applyQuaternion(lower.quaternion).add(lower.position);
      roll.position
        .copy(point)
        .lerp(home.set(-s * 0.19, 0.07, -0.29), 1 - active);
      roll.quaternion
        .setFromUnitVectors(axis, along)
        .premultiply(lower.quaternion);
      roll.rotateX(-angle * 2);
      roll.scale
        .set(1, 1 - 0.34 * progress, 1 - 0.34 * progress)
        .multiplyScalar(1 - release);
      point
        .copy(roll.position)
        .addScaledVector(
          home.copy(along).applyQuaternion(lower.quaternion),
          0.086,
        );
      reach(arms[1 - index], -s, point, 0, 0.23);
    } else {
      const cycle = smooth(t, 0.23, 0.77) * pi * 8;
      const shift = smooth(t, 0.46, 0.54);
      const retract = Math.sin(pi * shift);
      kit.position.set(-s * 0.095, 0.14, -0.29);
      kit.rotation.set(-0.19, pi, 0.03 * s);
      kit.scale.setScalar(1 - release);
      move(-s, point.set(-s * 0.207, 0.75, 0.007));
      point.set(s * (0.19 + 0.075 * retract), 0.137, 0.087 - 0.155 * shift);
      point
        .multiply(head.scale)
        .applyQuaternion(head.quaternion)
        .add(head.position);
      tool.position
        .copy(point)
        .lerp(home.set(0.05 * s, 0.24, -0.31), 1 - active);
      tool.rotation.set(
        0.52 * Math.sin(cycle),
        s > 0 ? 0 : pi,
        s * (0.42 * (1 - active) + 0.09 * Math.cos(cycle)),
        "YZX",
      );
      tool.scale.setScalar(1 - release);
      point
        .set(0.193, -0.095, 0)
        .applyQuaternion(tool.quaternion)
        .add(tool.position);
      reach(arms[index], s, point, 0, 0.55 * active);
    }
    return true;
  }
  pose(null, 0, 1);
  return pose;
}
