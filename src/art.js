import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const V = T.Vector3,
  pi = Math.PI;
const materials = new Map();
export function mat(color) {
  if (typeof color === "object") return color;
  if (!materials.has(color))
    materials.set(color, new T.MeshLambertMaterial({ color }));
  return materials.get(color);
}
export const flat = (color) => new T.MeshBasicMaterial({ color });
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.userData.simple = parent.userData.simple;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function mesh(p, geo, c, x, y, z) {
  const m = new T.Mesh(geo, mat(c));
  p.add(m);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const cube = new T.BoxGeometry(),
  stone = [new T.DodecahedronGeometry(1), new T.IcosahedronGeometry(1, 1)];
export function box(p, c, x, y, z, w, h, d, r = 0) {
  // Tiny bevels have subpixel coverage in the game camera.
  if (p.userData.simple || (r <= 0.007 && Math.min(w, h, d) < 0.03)) r = 0;
  const m = mesh(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : cube,
    c,
    x,
    y,
    z,
  );
  if (!r) m.scale.set(w, h, d);
  return m;
}
export function ball(p, c, x, y, z, w, h = w, d = w, detail = 0) {
  const m = mesh(p, stone[detail], c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const cones = new Map();
export function cyl(p, c, x, y, z, r, b, h, n = 10) {
  if (r === 0 || r === b) {
    const id = r === 0 ? n : -n;
    if (!cones.has(id))
      cones.set(id, new T.CylinderGeometry(r === 0 ? 0 : 1, 1, 1, n));
    const m = mesh(p, cones.get(id), c, x, y, z);
    m.scale.set(b, h, b);
    return m;
  }
  return mesh(p, new T.CylinderGeometry(r, b, h, n), c, x, y, z);
}
export function rod(p, c, a, b, r, r2 = r, n = 8) {
  const dir = new V(...b).sub(new V(...a));
  const m = cyl(p, c, ...a, r2, r, dir.length(), n);
  m.position.addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new V(0, 1, 0), dir.normalize());
  return m;
}
const smooth = new T.MeshLambertMaterial({ vertexColors: true });
const colored = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
});
// Fold static geometry into a single draw per spatial cell. Dynamic joints stay independent.
const templates = new WeakMap();
export function bake(root, cell = 0) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    bins = new Map();
  root.traverse((o) => {
    if (
      !o.isMesh ||
      o.material.type !== "MeshLambertMaterial" ||
      o.material.vertexColors
    )
      return;
    const trans = inv.clone().multiply(o.matrixWorld);
    const key = cell
      ? [
          Math.floor(trans.elements[12] / cell),
          Math.floor(trans.elements[14] / cell),
        ].join(",")
      : "all";
    if (!templates.has(o.geometry))
      templates.set(
        o.geometry,
        o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      );
    const g = templates.get(o.geometry);
    if (!bins.has(key)) bins.set(key, { size: 0, list: [] });
    const bin = bins.get(key);
    bin.list.push({ o, g, trans });
    bin.size += g.attributes.position.count * 3;
  });
  const point = new V(),
    normal = new V(),
    normalMatrix = new T.Matrix3();
  for (const { size, list } of bins.values()) {
    const geometry = new T.BufferGeometry(),
      positions = new Float32Array(size),
      normals = new Float32Array(size),
      colors = new Float32Array(size);
    let offset = 0;
    for (const { o, g, trans } of list) {
      normalMatrix.getNormalMatrix(trans);
      for (let i = 0; i < g.attributes.position.count; i++) {
        point
          .fromBufferAttribute(g.attributes.position, i)
          .applyMatrix4(trans)
          .toArray(positions, offset);
        normal
          .fromBufferAttribute(g.attributes.normal, i)
          .applyNormalMatrix(normalMatrix)
          .toArray(normals, offset);
        o.material.color.toArray(colors, offset);
        offset += 3;
      }
      o.removeFromParent();
    }
    geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new T.BufferAttribute(normals, 3));
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    mesh(root, geometry, cell ? colored : smooth, 0, 0, 0);
  }
}
export function shadeTexture() {
  const can = document.createElement("canvas");
  can.width = can.height = 64;
  const c = can.getContext("2d"),
    g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.55, "#ffffff8a");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(can);
}
const soft = shadeTexture();
export function blob(p, x, z, w, d, a = 0.48, y = 0.018) {
  const m = mesh(
    p,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: soft,
      color: 0x242046,
      transparent: true,
      opacity: a,
      depthWrite: false,
    }),
    x,
    y,
    z,
  );
  m.rotation.x = -pi / 2;
  m.castShadow = false;
  return m;
}
export function glow(p, x, y, z, r, color, a = 0.6) {
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color,
      opacity: a,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  m.position.set(x, y, z);
  m.scale.setScalar(r);
  p.add(m);
  return m;
}
