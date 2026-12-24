import * as T from "three";
import { bake, box, cyl, mesh, weave } from "./art.js";

const steel = 0x454d54,
  ground = 0xc3ccd1,
  dark = 0x262b30,
  leather = 0x6a4a30,
  seam = 0x2f231a;
const { lerp, smoothstep } = T.MathUtils;

// Outline of the clip point blade: [height above the guard, spine, grind line,
// edge, thickness]. The teeth sit at the root of the edge.
const length = 0.172;
function outline() {
  const rows = [];
  const row = (t, tooth = 0) => {
    const clip = smoothstep(t, 0.6, 1),
      belly = Math.max(0, (t - 0.66) / 0.34) ** 2;
    const spine = lerp(
        -0.0165,
        0.0035,
        clip * 0.6 + 0.4 * Math.max(0, (t - 0.6) / 0.4),
      ),
      edge = lerp(0.0165, 0.0035, belly) - tooth;
    rows.push([
      t * length,
      spine,
      lerp(lerp(0.003, 0.0045, t), 0.0035, belly),
      edge,
      0.0055 * (1 - 0.75 * belly),
    ]);
  };
  row(0);
  for (let i = 0; i < 5; i++) {
    row(0.05 + i * 0.038);
    row(0.066 + i * 0.038, 0.0032);
  }
  for (const t of [0.26, 0.6, 0.68, 0.76, 0.84, 0.91, 0.96, 1]) row(t);
  return rows;
}
// One strip of the blade between two of its lines, on both faces.
function strip(rows, from, to) {
  const pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 1; i < rows.length; i++)
    for (const s of [1, -1]) {
      const [a, b] = [rows[i - 1], rows[i]];
      const at = (r, k) => [r[k], r[0], k === 3 ? 0 : (s * r[4]) / 2];
      const face = [at(a, from), at(a, to), at(b, to), at(b, from)];
      quad(...(s > 0 ? face : face.reverse()));
    }
  if (from === 1)
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = [rows[i - 1], rows[i]];
      const at = (r, s) => [r[1], r[0], (s * r[4]) / 2];
      quad(at(a, -1), at(a, 1), at(b, 1), at(b, -1));
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

// Military knife in metres. The origin is the middle of the handle, the blade
// points along +Y and its edge faces +X.
export function knifeModel() {
  const g = new T.Group();
  const blade = 0.062;
  const rows = outline();
  mesh(g, strip(rows, 1, 2), steel, 0, blade, 0);
  mesh(g, strip(rows, 2, 3), ground, 0, blade, 0);
  // Fuller, a little proud of the steel so that it needs no cut.
  box(g, dark, -0.0062, blade + 0.052, 0, 0.0052, 0.08, 0.0059);
  box(g, dark, 0.002, 0.058, 0, 0.064, 0.008, 0.018, 0.0025);
  const oval = (color, y, r, h) => {
    const ring = cyl(g, color, 0, y, 0, r, r, h, 14);
    ring.scale.z *= 0.78;
  };
  oval(leather, 0, 0.0142, 0.108);
  for (let i = -2; i <= 2; i++) oval(seam, i * 0.02, 0.0148, 0.0035);
  oval(dark, -0.059, 0.0165, 0.012);
  bake(g);
  weave(g, "shell");
  return g;
}
