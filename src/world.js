import { vegetation } from "./vegetation.js";
import { soil, finish } from "./surfaces.js";
import { supplyTypes } from "./loot.js";
import { outskirts } from "./outskirts.js";
import { skyShader, cloudTexture, boulder, ridges } from "./landscape.js";
import * as T from "three";
import {
  V,
  box,
  ball,
  cyl,
  rod,
  flat,
  group,
  mesh,
  bake,
  pi,
  glow,
} from "./art.js";
import { exit } from "./rules.js";
export const limit = 58;
export const buildings = [
  [-48, -40, 12, 10, 0x527877, "07"],
  [48, -46, 12, 10, 0x3e7685, "08"],
  [-11, 16, 12, 10, 0xab5341, "01"],
  [13, 10, 12, 12, 0x4b6972, "02"],
  [-14, -13, 15, 12, 0x68765b, "03"],
  [20, -21, 14, 10, 0xb65a35, "04"],
  [-26, 33, 12, 8, 0x5c7584, "05"],
  [-15, -44, 11, 8, 0x927249, "06"],
];
export const roads = [
  [
    [0, limit],
    [0, 36],
    [0.7, 30],
    [1, 24],
    [-1, 15],
    [2, 4],
    [1, -10],
    [5, -24],
    [7, -limit],
  ],
  [
    [-limit, 27],
    [-23, 25],
    [-15, 26],
    [0, 26],
    [15, 21],
    [limit, 24],
  ],
  [
    [-limit, 2],
    [-29, 2],
    [-9, -1],
    [0, 0],
    [17, -1],
    [limit, -7],
  ],
  [
    [-42, -26],
    [-16, -26],
    [4, -23],
    [16, -12],
    [42, -14],
  ],
  [
    [-25, 25],
    [-26, 5],
    [-28, -9],
    [-26, -26],
    [-21, -38],
    [-14, -38],
    [7, -44],
  ],
  [
    [30, 50],
    [28, 22],
    [33, -15],
    [29, -44],
  ],
];
roads.push(
  [
    [-48, -35],
    [-47, -26],
    [-42, -26],
  ],
  [
    [42, -14],
    [50, -14],
    [53, -20],
    [53, -32],
    [48, -41],
  ],
  [
    [-48, -26],
    [-53, -7],
    [-52, 2],
    [-51, 27],
    [-44, 49],
    [-26, 46],
    [0, 51],
    [30, 50],
    [44, 46],
    [53, 24],
    [53, -7],
  ],
  [
    [-48, -26],
    [-55, -35],
    [-55, -50],
    [-35, -53],
    [-10, -52],
    [7, -52],
    [30, -51],
    [39, -48],
    [40, -39],
    [48, -37],
  ],
);
let seed = 173;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function terrain() {
  const can = document.createElement("canvas");
  can.width = can.height = 3072;
  const c = can.getContext("2d", { willReadFrequently: true });
  c.translate(1536, 1536);
  c.scale(24, 24);
  c.fillStyle = "#828447";
  c.fillRect(-64, -64, 128, 128);
  for (let i = 0; i < 6200; i++) {
    c.fillStyle = ["#a7b35944", "#5284523a", "#d7c57944", "#5892643a"][i % 4];
    c.beginPath();
    c.ellipse(
      rand() * 120 - 60,
      rand() * 120 - 60,
      rand() * 3,
      rand() * 2,
      0,
      0,
      pi * 2,
    );
    c.fill();
  }
  c.lineJoin = c.lineCap = "round";
  for (const [w, color] of [
    [6.2, "#9a9856"],
    [5.6, "#91865c"],
    [5, "#a1895d"],
    [3.6, "#b39772"],
  ]) {
    for (const path of roads) {
      c.beginPath();
      path.forEach(([x, z]) => c.lineTo(x, z));
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke();
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i],
          n = Math.hypot(a[0] - b[0], a[1] - b[1]) * 10;
        for (let j = 0; j < n; j++) {
          c.beginPath();
          c.arc(
            a[0] + ((b[0] - a[0]) * j) / n + rand() * w - w / 2,
            a[1] + ((b[1] - a[1]) * j) / n + rand() * w - w / 2,
            0.08 + 0.47 * rand(),
            0,
            pi * 2,
          );
          c.fillStyle = color;
          c.fill();
        }
      }
    }
  }
  for (let i = 0; i < 82000; i++) {
    c.fillStyle = ["#78512917", "#ffeda031", "#fff7a120"][i % 3];
    c.fillRect(
      (rand() * 2 - 1) * limit,
      (rand() * 2 - 1) * limit,
      0.06 + rand() * 0.28,
      0.033 + rand() * 0.14,
    );
  }
  // Faded vehicle tracks follow the centre of each road.
  c.lineCap = "butt";
  for (const path of roads)
    for (const side of [-1, 1]) {
      c.beginPath();
      for (const [i, [x, z]] of path.entries()) {
        const a = path[Math.max(0, i - 1)],
          b = path[Math.min(path.length - 1, i + 1)];
        const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
        c.lineTo(
          x - side * 1.03 * Math.sin(heading),
          z + side * 1.03 * Math.cos(heading),
        );
      }
      c.setLineDash([]);
      for (const width of [0.56, 0.38, 0.26]) {
        c.lineWidth = width;
        c.strokeStyle = "#76503019";
        c.stroke();
      }
      c.setLineDash([0.074, 0.12]);
      c.lineWidth = 0.27;
      c.strokeStyle = "#67442b46";
      c.stroke();
      c.lineWidth = 0.086;
      c.strokeStyle = "#f3d9a737";
      c.stroke();
    }
  c.setLineDash([]);
  // Fine material grain is generated offline from the scene's own seed.
  let grain = 3717;
  const image = c.getImageData(0, 0, can.width, can.height);
  for (let i = 0; i < image.data.length; i += 4) {
    grain = (Math.imul(grain, 1664525) + 1013904223) >>> 0;
    const d = (grain >>> 27) - 15;
    for (let j = 0; j < 3; j++) image.data[i + j] += d;
  }
  c.putImageData(image, 0, 0);
  const t = new T.CanvasTexture(can);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}
export function createWorld(scene) {
  const stat = group(scene),
    land = group(scene),
    walls = [],
    containers = [],
    trees = [];
  function block(x, z, w, d, h, y = 0, surface = "metal") {
    walls.push({
      surface,
      x,
      z,
      w,
      d,
      h,
      y,
      bounds: new T.Box3(
        new V(x - w / 2, y, z - d / 2),
        new V(x + w / 2, h, z + d / 2),
      ),
    });
  }
  const ground = terrain(),
    ctx = ground.image.getContext("2d", { willReadFrequently: true });
  function shadow(x, z, w, d, a = 0.38) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(w / 2, d / 2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(24,22,55," + a + ")");
    g.addColorStop(0.42, "rgba(24,22,45," + a * 0.79 + ")");
    g.addColorStop(1, "rgba(24,22,55,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const floor = mesh(
    scene,
    new T.PlaneGeometry(128, 128),
    soil(ground),
    0,
    0,
    0,
  );
  floor.rotation.x = -pi / 2;
  floor.castShadow = false;
  ground.anisotropy = 4;

  seed = 173;
  const sky = mesh(
    scene,
    new T.SphereGeometry(218, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      uniforms: { clouds: { value: cloudTexture() } },
      fragmentShader: skyShader,
    }),
    0,
    0,
    0,
  );
  sky.castShadow = false;
  scene.fog = new T.FogExp2(0xaccadb, 0.0085);
  const hemi = new T.HemisphereLight(0xc0dfff, 0xffd7b6, 1.53);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffe3b6, 4.12);
  sun.position.set(-61, 69, -50);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -84,
    right: 84,
    top: 62,
    bottom: -62,
    near: 0.1,
    far: 192,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00014;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 1.45;
  scene.add(sun);
  const fill = new T.DirectionalLight(0xe3f5ff, 0.86);
  fill.position.set(4, 2, 3);
  scene.add(fill);
  function label(text, x, y, z, w, h, bg = "#24353a", fg = "#fff3ce") {
    const can = document.createElement("canvas");
    can.width = 512;
    can.height = 160;
    const ctx = can.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = fg;
    ctx.font = "900 119px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text, 256, 123, 476);
    const map = new T.CanvasTexture(can);
    map.colorSpace = T.SRGBColorSpace;
    const m = mesh(
      scene,
      new T.PlaneGeometry(w, h),
      new T.MeshLambertMaterial({ map }),
      x,
      y,
      z,
    );
    m.castShadow = false;
  }
  // Broken mountain ridges, distant clouds and wooded slopes.
  const plants = vegetation(scene);
  ridges(scene);
  // Keep the remaining seeded scenery independent from mountain detail.
  for (let i = 0; i < 665; i++) rand();
  function pine(x, z, s, collision = true) {
    const phase = rand() * 6.28;
    cyl(
      land,
      0x684638,
      x,
      s * 0.488,
      z,
      s * 0.003,
      s * 0.032,
      s * 0.976,
      8,
    ).userData.finish = finish.bark;
    for (let j = 0; j < 4; j++) rand();
    plants.branches(x, z, s, phase, collision);
    if (collision) {
      block(x, z, 0.54, 0.54, s * 0.63, 0, "wood");
      trees.push([x, z]);
      shadow(x, z, 3.8, 3.1, 0.29);
    }
  }
  for (let i = 0; i < 158; i++) {
    const a = i * 2.4,
      r =
        (limit + 4 + rand() * 9) /
        Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    pine(r * Math.cos(a), r * Math.sin(a), 5 + rand() * 10, false);
  }
  for (const s of [-1, 1])
    for (let i = -limit - 2; i < limit + 3; i += 3.2) {
      for (const [x, z] of [
        [s * (limit + 3.5), i],
        [i, s * (limit + 3.5)],
      ])
        boulder(land, x, z, 3.22, 1 + rand() * 4, 3.07);
    }
  for (const p of [
    [-54, 40, 9],
    [-52, 36, 7],
    [-46, 54, 10],
    [-42, 53, 8],
    [-36, 54, 6],
    [-29, 55, 7],
    [-7, 56, 11],
    [6, 54, 8],
    [17, 52, 10],
    [24, 56, 8],
    [35, 54, 12],
    [44, 55, 8],
    [54, 38, 10],
    [50, 32, 8],
    [49, 8, 11],
    [53, 5, 7],
    [49, -2, 9],
    [41, -21, 8],
    [54, -54, 9],
    [42, -53, 7],
    [26, -54, 11],
    [17, -50, 8],
    [-4, -48, 10],
    [-27, -49, 9],
    [-36, -46, 7],
    [-54, -21, 10],
    [-48, -6, 9],
    [-49, 9, 10],
    [-45, 42, 10],
    [-42, 45, 8],
    [-53, -31, 9],
    [-52, -23, 8],
    [-46, -18, 8],
    [47, 17, 10],
    [45, 12, 8],
    [48, -35, 7],
    [44, -33, 10],
    [35, -45, 10],
    [23, 47, 9],
    [18, 45, 7],
    [-4, 46, 8],
    [-19, 45, 8],
    [-27, -44, 9],
    [-10, 28, 8],
    [-19, 24, 12],
    [-20, 18, 8],
    [-5, 12, 7],
    [-7, 6, 9],
    [9, 22, 6],
    [12, 24, 10],
    [20, 18, 12],
    [23, 16, 8],
    [-10, -4, 9],
    [9, -7, 7],
    [9, -14, 9],
    [-4, -27, 10],
    [18, -31, 10],
    [24, -30, 9],
    [-7, 39, 7],
    [6, 38, 10],
  ])
    pine(...p);
  for (const p of [
    [-8.75, 26, 5.8],
    [10.5, 26, 6.6],
    [18, 19, 7],
    [-4, 6, 6.2],
    [11, -4, 6],
    [-8, -24, 7],
    [22, -11, 6],
    [-16, 39, 7],
  ])
    pine(...p);
  for (let i = 0; i < 44; i++) {
    const x = (i % 2 ? 1 : -1) * (34 + rand() * 7),
      z = rand() * 79 - 40;
    pine(x, z, 4.7 + rand() * 6);
  }
  function shrub(x, z, h) {
    plants.tuft(x, z, h * 1.22, x * 0.94 + z * 0.48);
    plants.tuft(x + h * 0.43, z + 0.12, h * 0.8, z * 0.37, true);
    plants.tuft(x - h * 0.6, z - 0.12, h * 0.74, x * 0.21);
    shadow(x, z, 2 * h, 1.8 * h, 0.39);
  }
  for (const [x, z] of trees) {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.4 + x * 0.32 + z;
      shrub(
        x + Math.cos(a) * 1.02,
        z + Math.sin(a),
        0.51 + 0.21 * Math.cos(x + i),
      );
    }
  }
  // Wispy patches along the road margins, kept out of the running lanes.
  for (const path of roads)
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1],
        [c, d] = path[j];
      const l = Math.hypot(c - a, d - b);
      for (let k = 2; k < l; k += 4.2) {
        const offset = 3.45 * Math.sign(Math.cos(k * 12.7 + c));
        const x = a + ((c - a) * k - (d - b) * offset) / l,
          z = b + ((d - b) * k + (c - a) * offset) / l;
        if (
          buildings.some(
            ([u, v, w, h]) =>
              Math.abs(x - u) < w * 0.5 + 0.5 &&
              Math.abs(z - v) < h * 0.5 + 0.5,
          )
        )
          continue;
        shrub(x, z, 0.38 + 0.15 * Math.sin(k * 3.1 + d));
      }
    }
  function base(x, z, w, d, c, id) {
    const y = 4.4,
      f = z + d / 2,
      r = z - d / 2,
      beam = 0xd8c6a9,
      metal = 0x304352;
    function wall(a, b, u, v) {
      box(stat, c, a, y / 2, b, u, y, v, 0.034).userData.finish = finish.siding;
      block(a, b, u, v, y);
      box(
        stat,
        0x58626a,
        a,
        0.27,
        b,
        u + 0.084,
        0.54,
        v + 0.084,
        0.024,
      ).userData.finish = finish.concrete;
    }
    shadow(x, f, w + 3, 3, 0.43);
    // Deep soffit, tubular rain gutters and strapped downpipes.
    for (const s of [-1, 1]) {
      const X = x + s * (w * 0.5 + 0.29);
      rod(
        stat,
        metal,
        [X, 4.24, r - 0.39],
        [X, 4.24, f + 0.41],
        0.105,
        0.105,
        16,
      );
      const Z = f - 0.58;
      cyl(stat, 0x829497, X, 2.13, Z, 0.086, 0.086, 4.2, 16);
      for (const h of [0.26, 1.73, 3.87, 4.14])
        cyl(stat, metal, X, h, Z, 0.105, 0.105, 0.068, 16);
      // Louvred ventilation grille inset into each long elevation.
      const vent = X - s * 0.087;
      box(stat, metal, vent, 3.18, z, 0.13, 0.94, 2.28, 0.052);
      box(stat, 0x172b33, vent + s * 0.07, 3.18, z, 0.02, 0.79, 2.09);
      for (let j = 0; j < 6; j++)
        box(
          stat,
          0x647981,
          vent + s * 0.103,
          2.89 + j * 0.12,
          z,
          0.086,
          0.048,
          2.08,
        ).rotation.z = s * 0.48;
    }
    for (const s of [-1, 1]) {
      shadow(x + (s * w) / 2, z, 3.8, d * 1.45, 0.56);
      shrub(x + s * (w / 2 + 0.63), f - 0.42, 0.81);
      shrub(x + s * (w / 2 + 0.86), f - 1.08, 0.64);
    }
    wall(x, r, w, 0.25);
    for (const s of [-1, 1]) {
      wall(x + (s * w) / 2, z, 0.24, d);
      wall(x + s * (w / 4 + 1), f, w / 2 - 2, 0.25);
      for (let j = 0; j < d / 0.41; j++) {
        box(
          stat,
          c,
          x + s * (w * 0.5 + 0.132),
          2.36,
          z - d / 2 + j * 0.41,
          0.046,
          3.69,
          0.048,
        );
      }
      for (const j of [0, 1]) {
        const X = x + s * (w / 2 + 0.088);
        box(stat, metal, X, 2.38, z + (j - 0.5) * (d - 1), 0.213, 4.14, 0.159);
        box(stat, metal, X, 4.29, z, 0.269, 0.18, d + 0.37);
      }
      box(
        stat,
        0x263e47,
        x + s * (w / 4 + 1),
        3.12,
        f + 0.359,
        2.33,
        0.115,
        0.505,
      ).rotation.x = 0.14;
      box(
        stat,
        0x384f62,
        x + s * (w / 4 + 1),
        2.63,
        f + 0.286,
        1.88,
        0.569,
        0.015,
      ).userData.finish = finish.glass;
      for (let j = 0; j < 9; j++)
        box(
          stat,
          c,
          x + s * (2.08 + j * 0.422),
          3.73,
          f + 0.124,
          0.034,
          1.29,
          0.041,
        );

      for (let j = 0; j < 2; j++) {
        const a = x + s * (2.5 + j * (w / 2 - 3));
        box(stat, beam, a, y / 2, f + 0.18, 0.135, y, 0.154, 0.02);
      }
      const a = x + s * (w / 4 + 1);
      box(stat, beam, a, 2.16, f + 0.169, 2.08, 1.72, 0.1, 0.035);
      box(
        stat,
        0x19314a,
        a,
        2.16,
        f + 0.234,
        1.88,
        1.53,
        0.1,
        0.032,
      ).userData.finish = finish.glass;
      box(stat, 0x708d96, a, 2.15, f + 0.301, 0.076, 1.52, 0.05);
      box(stat, 0x708d96, a, 2.3, f + 0.301, 1.93, 0.083, 0.05);
      for (let j = 0; j < w / 2 - 2; j++)
        box(stat, c, x + s * (2.28 + j), 2.18, f + 0.14, 0.051, 4.32, 0.063);
      box(
        stat,
        metal,
        x + (s * w) / 4,
        y + 0.495,
        z,
        w * 0.54,
        0.266,
        d + 0.974,
      ).rotation.z = -s * 0.195;
      box(
        stat,
        beam,
        x + (s * w) / 4,
        y + 0.425,
        f + 0.495,
        w * 0.54,
        0.172,
        0.12,
      ).rotation.z = -s * 0.195;
    }
    box(stat, c, x, 3.92, f, 4, 0.99, 0.25).userData.finish = finish.siding;
    block(x, f, 4, 0.25, 4.44, 3.43);
    box(stat, metal, x, 4.33, z, w, 0.16, d);
    block(x, z, w, d, 5.35, 4.25);
    for (let j = 0; j < 6; j++)
      box(stat, c, x, y + j * 0.178, f, w - 1.6 * j, 0.214, 0.22);
    box(stat, metal, x, 3.381, f + 0.484, 4.66, 0.136, 1.18);
    box(stat, 0xffc241, x, 3.311, f + 1.079, 4.65, 0.094, 0.04);
    // Recessed strip lights, an illuminated entrance and a ribbed interior.
    for (const s of [-1, 1]) {
      box(stat, metal, x + s * 1.18, 3.264, f + 0.69, 1.31, 0.1, 0.26, 0.034);
      box(
        stat,
        0xffdea1,
        x + s * 1.18,
        3.2,
        f + 0.69,
        1.16,
        0.045,
        0.155,
        0.018,
      );
      box(
        scene,
        flat(0xffedc7),
        x + s * 1.18,
        3.2,
        f + 0.771,
        1.12,
        0.039,
        0.018,
      ).castShadow = false;
      glow(scene, x + s * 1.18, 3.18, f + 0.81, 1.16, 0xffce73, 0.085);
      for (let j = 0; j < 4; j++) {
        const Z = z + (j - 1.5) * d * 0.242;
        box(
          stat,
          metal,
          x + s * (w * 0.5 - 0.19),
          2.1,
          Z,
          0.23,
          4.2,
          0.19,
          0.021,
        );
        box(stat, metal, x + s * w * 0.25, 4.12, Z, w * 0.5, 0.27, 0.19);
      }
      box(stat, 0xd4973a, x + s * (w * 0.5 - 0.135), 1.27, z, 0.042, 0.14, d);
      box(stat, metal, x + s * (w * 0.5 - 0.16), 1.14, z, 0.069, 0.094, d);
      box(stat, 0xd4973a, x + s * 1.84, 0.084, z, 0.058, 0.007, d);
    }
    box(stat, 0xd4973a, x, 1.27, r + 0.14, w, 0.14, 0.05);
    box(stat, metal, x, 1.14, r + 0.15, w, 0.088, 0.07);
    label("B – " + id, x, 4.073, f + 0.172, 3.21, 0.95);
    for (const s of [-1, 1]) {
      const X = x + s * (w / 4 + 1);
      box(stat, metal, X, 1.28, f + 0.361, 2.25, 0.105, 0.36);
      box(stat, metal, X, 3.46, f + 0.22, 2.46, 0.38, 0.085);
      for (let j = -1; j <= 1; j++)
        box(
          stat,
          0xffbb39,
          X + j * 0.216,
          3.46,
          f + 0.271,
          0.114,
          0.262,
          0.015,
        ).rotation.z = -0.53;
    }

    for (const s of [-1, 1]) {
      box(
        stat,
        0x243849,
        x + s * 1.964,
        1.68,
        f + 0.16,
        0.223,
        3.34,
        0.281,
        0.036,
      );
      for (let j = 0; j < 4; j++)
        box(
          stat,
          0xffb734,
          x + s * 1.964,
          0.328 + j * 0.613,
          f + 0.16,
          0.24,
          0.254,
          0.293,
          0.035,
        );
    }
    box(stat, 0x747c84, x, 0.04, z, w, 0.08, d).userData.finish =
      finish.concrete;
    box(stat, metal, x - w * 0.26, 5.25, z, 1.13, 1.7, 0.87);
    box(stat, metal, x - w * 0.26, 6.14, z, 1.327, 0.17, 1.05);
  }
  buildings.forEach((b) => base(...b));
  outskirts(stat, { shadow, block, label });
  // Observation post, antenna and windsock.
  function watch(x, z) {
    const dark = 0x424454;
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        const X = x + s * 1.75,
          Z = z + k * 1.75;
        box(stat, dark, X, 3.65, Z, 0.269, 7.3, 0.269);
        block(X, Z, 0.29, 0.29, 7.3);
        rod(stat, dark, [X, 0.24, Z], [x - s * 1.75, 3.84, Z], 0.081);
        rod(stat, dark, [X, 3.84, Z], [x - s * 1.75, 7.28, Z], 0.081);
      }
    box(stat, dark, x, 7.3, z, 5.65, 0.42, 5.58);
    block(x, z, 5.65, 5.58, 10.43, 7.1);
    box(stat, 0x9d4736, x, 7.98, z, 4.05, 1.08, 4.05);
    box(stat, 0x152d42, x, 9.029, z, 3.92, 1.1, 3.92, 0.1).userData.finish =
      finish.glass;
    for (const s of [-1, 1])
      for (let i = -2; i <= 2; i++) {
        box(stat, 0xffca80, x + i, 9, z + s * 2, 0.087, 1.21, 0.086);
        box(stat, dark, x + i * 1.32, 7.942, z + s * 2.67, 0.074, 1, 0.074);
      }
    for (const s of [-1, 1])
      box(stat, dark, x, 8.43, z + s * 2.67, 5.39, 0.088, 0.08);
    box(stat, dark, x, 9.69, z, 4.73, 0.26, 4.73);
    cyl(stat, 0x516374, x, 10.26, z, 0.891, 3.372, 1, 4).rotation.y = pi / 4;
    cyl(stat, dark, x, 12, z, 0.051, 0.081, 4);
    for (let j = 0; j < 5; j++)
      rod(
        stat,
        j % 2 ? 0xffffff : 0xff4821,
        [x + j * 0.48, 13.93 - j * 0.067, z],
        [x + (j + 1) * 0.48, 13.86 - j * 0.067, z],
        0.36 - j * 0.043,
        0.317 - j * 0.043,
      );
  }
  watch(-3.3, -4);
  watch(24, 33);
  function supply(x, z, w = 1.36, h = 1.33, d = w, base = 0) {
    const wood = 0xb8783f,
      trim = 0xe6a45b;
    if (!base) shadow(x, z, w * 2.1, d * 2.1, 0.66);
    box(stat, wood, x, base + h / 2, z, w, h, d, 0.036).userData.finish =
      finish.wood;
    block(x, z, w, d, h + base, base, "wood");
    for (const side of [-1, 1]) {
      const front = z + side * (d / 2 + 0.011);
      for (const s of [-1, 1]) {
        for (const t of [-1, 1])
          box(
            stat,
            0x35373a,
            x + s * w * 0.338,
            base + h * 0.5 + t * (h * 0.5 - 0.084),
            front + 0.048 * side,
            0.127,
            0.097,
            0.012,
          );
        box(
          stat,
          0xa46c40,
          x + side * (w * 0.5 + 0.018),
          base + h * 0.5,
          z + s * 0.24 * d,
          0.036,
          h * 0.76,
          0.068,
        ).rotation.x = 0.64 * s;
      }
      for (let j = 1; j <= 4; j++) {
        box(
          stat,
          0x965836,
          x - w * 0.5 + (j * w) / 5,
          base + h / 2,
          front,
          0.015,
          h - 0.2,
          0.012,
        );
        box(
          stat,
          0x975e3c,
          x + side * (w / 2 + 0.007),
          base + h / 2,
          z - d * 0.5 + (j * d) / 5,
          0.013,
          h - 0.2,
          0.015,
        );
      }
      box(stat, 0xe6bb83, x + 0.15, base + h * 0.64, front, 0.32, 0.195, 0.024);
      for (let j = 0; j < 5; j++)
        box(
          stat,
          0x674331,
          x + 0.049 + j * 0.041,
          base + h * 0.64,
          front + side * 0.015,
          j % 2 ? 0.013 : 0.025,
          0.111,
          0.008,
        );
      box(stat, 0x582e1d, x, base + 0.163, front, w, 0.026, 0.014);
    }
    for (const s of [-1, 1]) {
      box(
        stat,
        trim,
        x,
        base + h / 2 + s * (h / 2 - 0.084),
        z,
        w + 0.078,
        0.161,
        d + 0.066,
        0.018,
      ).userData.finish = finish.boards;
      box(
        stat,
        0x544642,
        x + s * w * 0.338,
        base + h / 2,
        z,
        0.091,
        h + 0.028,
        d + 0.08,
        0.012,
      );
    }
  }
  for (const [x, z] of [
    [50, -37],
    [-45, -32],
    [42, -25],
    [-50, 34],
    [15, 53],
    [22, -48],
    [-35, -50],
    [-6.3, 18.3],
    [-42, 19],
    [-46, -12],
    [46, 27],
    [-23, -42],
    [32, 46],
    [-33, 47],
    [41, -15],
    [-31, -42],
    [35, 39],
    [5.84, 13],
    [-11.8, 24],
    [16, 18],
    [-3, 1],
    [7, 1],
    [12, -13],
    [-12, -5],
    [-9, -4],
    [2, -19],
    [14, 29],
    [25, 6],
    [-19, 9],
    [-21, -20],
    [-11, -31],
    [17, -35],
  ]) {
    supply(x, z);
    supply(x + 1.44, z + 0.1);
    supply(x + 0.45, z, 1.24, 1.23, 1.26, 1.35);
  }
  for (const [x, z] of [
    [-4, 30],
    [5, 26],
    [18, 26],
    [5, 6],
    [-14, 6],
    [24, -4],
    [-22, -16],
    [-8, -22],
    [14, -28],
    [-3, -34],
  ]) {
    const s = Math.sign(x);
    for (let i = 0; i < 3; i++) {
      boulder(stat, x + s * 1.12 * i, z, 1.12, 0.84 + i * 0.34, 1.06, true);
      block(x + s * 1.12 * i, z, 1.49, 1.58, 0.85 + i * 0.34);
      shadow(x + s * 1.12 * i, z, 3.55, 3.46);
    }
  }
  for (const [x, z, n] of [
    [-6, 29, 4],
    [5, 29, 3],
    [-13, 3, 4],
    [7, 4, 3],
    [-10, -25, 4],
    [17, -10, 5],
  ]) {
    const s = Math.sign(x);
    for (let j = 0; j <= n; j++)
      box(
        stat,
        0x794736,
        x + s * 2 * j,
        0.71,
        z,
        0.208,
        1.42,
        0.206,
        0.029,
      ).userData.finish = finish.wood;
    for (let j = 0; j < 2; j++)
      box(
        stat,
        0xb77b46,
        x + s * n,
        0.51 + j * 0.56,
        z,
        n * 2 + 0.4,
        0.198,
        0.142,
        0.022,
      ).userData.finish = finish.boards;
    block(x + s * n, z, 2 * n, 0.18, 1.21, 0, "wood");
  }
  let last;
  for (const [x, z] of [
    [-9, 38],
    [-5.1, 22.3],
    [-4.2, 9],
    [4, -1],
    [6, -17],
    [11, -31],
    [10, -43],
  ]) {
    box(stat, 0x744434, x, 3.6, z, 0.17, 7.2, 0.19, 0.037).userData.finish =
      finish.wood;
    block(x, z, 0.22, 0.21, 7.2);
    box(stat, 0x584140, x, 6.746, z, 2.14, 0.161, 0.176);
    for (const s of [-1, 1]) {
      cyl(stat, 0x263855, x + s * 0.84, 6.946, z, 0.075, 0.075, 0.279);
      if (last) {
        const [a, b] = last;
        const curve = new T.QuadraticBezierCurve3(
          new V(a + s * 0.84, 7, b),
          new V((x + a) * 0.5 + s * 0.84, 4.82, (z + b) * 0.5),
          new V(x + s * 0.84, 7, z),
        );
        mesh(
          stat,
          new T.TubeGeometry(curve, 10, 0.019, 4, false),
          0x242536,
          0,
          0,
          0,
        );
      }
    }
    last = [x, z];
  }
  function cache(x, z, type = "field") {
    const locker = type === "locker";
    const h = locker ? 2.16 : 0.91,
      w = locker ? 0.918 : 1.591,
      d = locker ? 0.672 : 0.896;
    const p = group(stat, x, 0, z),
      dark = 0x334456,
      trim = supplyTypes[type][1];
    block(x, z, w, d, h);
    box(p, dark, 0, h / 2, 0, w, h, d, 0.06);
    if (locker) {
      box(p, trim, 0, h / 2, 0.345, w - 0.107, h - 0.14, 0.03);
      for (let i = 0; i < 5; i++)
        box(p, dark, 0, 1.67 + i * 0.066, 0.371, 0.523, 0.036, 0.027);
      box(p, dark, 0.31, 1, 0.399, 0.083, 0.32, 0.074);
      box(p, 0xf6be43, 0, 0.392, 0.367, 0.795, 0.12, 0.021);
    } else {
      box(p, 0x555044, 0, 0.4, 0, w + 0.022, 0.536, d + 0.014, 0.049);
      box(p, trim, 0, 0.765, 0, w + 0.063, 0.274, d + 0.08, 0.073);
      box(p, dark, 0, 0.148, 0, w + 0.04, 0.184, d + 0.051, 0.038);
      for (let i = -1; i <= 1; i += 2) {
        box(p, dark, 0.328 * i, 0.35, 0.467, 0.236, 0.156, 0.013, 0.004);
        for (let j = 0; j < 3; j++)
          box(
            p,
            0xfebb30,
            0.328 * i + 0.067 * (j - 1),
            0.35,
            0.476,
            0.037,
            0.103,
            0.015,
          ).rotation.z = -0.49;
      }
      for (const s of [-1, 1]) {
        box(p, dark, s * 0.59, h / 2, 0, 0.143, 0.938, d + 0.108, 0.033);
        box(p, trim, s * 0.59, 0.497, 0.527, 0.101, 0.153, 0.036, 0.016);
      }
      for (const x of [-0.75, 0.75]) {
        box(p, dark, x, 0.41, 0, 0.129, 0.56, 0.942, 0.014);
        for (const y of [0.23, 0.52, 0.76])
          box(p, 0x687075, x, y, 0.482, 0.051, 0.041, 0.016);
      }
      for (let i = 0; i < 5; i++)
        box(p, 0xac803a, 0, 0.903, -0.29 + i * 0.14, 0.96, 0.033, 0.048, 0.013);
      for (const sign of [-1, 1]) {
        for (const y of [0.23, 0.58, 0.82]) {
          box(p, 0x192a3b, sign * 0.59, y, 0.508, 0.074, 0.058, 0.018, 0.006);
          box(p, 0x839492, sign * 0.59, y, 0.521, 0.038, 0.024, 0.016);
        }
        box(p, 0x344354, sign * 0.345, 0.776, 0.493, 0.26, 0.064, 0.012);
        for (let i = 0; i < 5; i++)
          box(
            p,
            0xe1b664,
            sign * 0.345 + (i - 2) * 0.038,
            0.776,
            0.501,
            0.018,
            0.043,
            0.009,
          );
      }
      // Recessed side grips, rubber bumpers and latch pins.
      for (const s of [-1, 1]) {
        box(p, dark, s * 0.815, 0.421, 0, 0.048, 0.29, 0.49, 0.022);
        box(p, 0x172536, s * 0.844, 0.421, 0, 0.017, 0.19, 0.36);
        rod(
          p,
          0x879099,
          [s * 0.865, 0.432, -0.18],
          [s * 0.865, 0.432, 0.18],
          0.035,
          0.035,
          12,
        );
        for (const y of [0.425, 0.568])
          rod(
            p,
            0x768088,
            [s * 0.59 - 0.061, y, 0.545],
            [s * 0.59 + 0.061, y, 0.545],
            0.015,
            0.015,
            10,
          );
      }
      box(p, dark, 0, 0.558, 0.498, 0.319, 0.313, 0.094, 0.035);
      box(p, 0xffdb63, 0, 0.495, 0.548, 0.171, 0.075, 0.015);
    }
    if (type === "medical") {
      for (const [w, d] of [
        [0.45, 0.14],
        [0.14, 0.45],
      ])
        box(p, 0xf5ebcf, 0, 0.91, 0, w, 0.016, d);
    }
    const fx = group(scene, x, 0, z);
    if (!locker)
      box(fx, flat(0xffed74), 0, 0.626, 0.003, w + 0.057, 0.058, d + 0.065);
    box(
      fx,
      flat(0xffed72),
      0,
      locker ? 1.369 : 0.61,
      0.561,
      0.169,
      0.052,
      0.026,
    );
    glow(fx, 0, h * 0.72, 0.577, locker ? 0.849 : 1.94, 0xffbd36, 0.22);
    shadow(x, z, w * 1.85, d * 2.1, 0.69);
    const sparkles = [];
    for (let i = 0; i < 6; i++)
      sparkles.push(
        box(
          fx,
          flat(0xfff89b),
          rand() * w - w / 2,
          h + rand() * 0.63,
          rand() * 0.7 - 0.35,
          0.037,
          0.081,
          0.037,
        ),
      );
    containers.push({ x, z, type, locker, h, fx, sparkles, loot: [] });
  }
  [
    [2.91, 29.3, "starter"],
    [-49, -41, "medical"],
    [-45, -38, "medical"],
    [47, -47, "tools"],
    [50, -45, "arms"],
    [48, -27, "tools"],
    [-28, 51, "tools"],
    [45, 51, "field"],
    [20, -51, "arms"],
    [-43, 16, "medical"],
    [42, -12, "arms"],
    [-34, -42, "arms"],
    [36, 42, "tools"],
    [-8.3, 22.96],
    [9, 17.4],
    [-12, 14, "medical"],
    [-22, 4],
    [12, 7, "tools"],
    [-13, -15, "arms"],
    [19, -19, "arms"],
    [24, 4],
    [-3, -21],
    [10, -28],
    [-26, 32],
    [-15, -45, "arms"],
    [-47, -15],
    [46, 23],
    [29, 46],
  ].forEach((p) => cache(...p));
  [
    [-51, -44],
    [51, -50],
    [-14, 13],
    [-12.96, 13],
    [15, 5],
    [16, 5],
    [-10, -18],
    [18, -25],
    [17, -25],
    [-28, 30],
    [7.54, 16.56],
    [-16, 22.6],
  ].forEach((p) => cache(...p, "locker"));
  const zone = group(scene, exit.x, 0, exit.z);
  cyl(zone, 0x405b62, 0, 0.036, 0, exit.r, exit.r, 0.07, 32);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * pi * 2;
    box(
      zone,
      flat(0x54ffcb),
      Math.sin(a) * 3.41,
      0.08,
      Math.cos(a) * 3.41,
      0.714,
      0.026,
      0.186,
    ).rotation.y = a;
  }
  for (const s of [-1, 1])
    box(zone, 0xedf6d8, s * 0.8, 0.079, 0, 0.368, 0.016, 2.77);
  box(zone, 0xedf6d8, 0, 0.079, 0, 1.44, 0.016, 0.412);
  const beam = cyl(
    zone,
    new T.MeshBasicMaterial({
      color: 0x33ffbe,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    0,
    16,
    0,
    0.42,
    0.29,
    32,
    12,
  );
  const circle = cyl(
    zone,
    new T.MeshBasicMaterial({
      color: 0x33ffbe,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    }),
    0,
    0.36,
    0,
    3.55,
    3.55,
    0.72,
    32,
  );
  beam.castShadow = circle.castShadow = false;
  for (let i = 0; i < 4250; i++) {
    const x = (rand() * 2 - 1) * (limit - 1),
      z = (rand() * 2 - 1) * (limit - 1);
    if (
      roads.some((path) =>
        path.some(([a, b], j) => {
          if (!j) return false;
          const [u, v] = path[j - 1],
            dx = a - u,
            dz = b - v,
            t = T.MathUtils.clamp(
              ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz),
              0,
              1,
            );
          return (
            Math.hypot(u + dx * t - x, v + dz * t - z) < 2.57 + rand() * 0.53
          );
        }),
      ) ||
      buildings.some(
        ([a, b, w, d]) => Math.abs(a - x) < w / 2 && Math.abs(z - b) < d / 2,
      )
    )
      continue;
    const h = 0.18 + rand() ** 1.6 * 0.36;
    const flowers = rand() < 0.085;
    plants.tuft(x, z, h, rand() * 6.28, flowers);
    plants.tuft(x + 0.36, z + 0.21, h * 0.79, rand() * 6.28);
    plants.tuft(x - 0.44, z - 0.36, 0.17 + rand() * 0.13, i * 3);
    plants.tuft(x + 0.51, z - 0.24, 0.15 + rand() * 0.13, i * 0.37);
    if (i % 3 === 0) plants.tuft(x - 0.39, z + 0.34, h * 0.95, i);
    shadow(x + 0.1, z, 0.99, 0.92, 0.28);
  }
  for (let j = 0; j < 830; j++) {
    const z = 24 + rand() * 12;
    const x = (j % 2 ? 1 : -1) * (2.68 + rand() * 4) + 0.48;
    plants.tuft(x, z, 0.18 + rand() ** 1.45 * 0.36, j * 2.39, j % 18 === 0);
    shadow(x, z, 0.81, 0.76, 0.24);
  }
  for (let i = 0; i < 210; i++) {
    const x = (rand() - 0.5) * 6.5,
      z = 16 + rand() * 19;
    ball(
      land,
      i % 3 ? 0x998267 : 0xc4ad8b,
      x,
      0.004,
      z,
      0.024 + rand() * 0.058,
      0.008 + rand() * 0.024,
      0.043,
      1,
    ).rotation.y = i * 2.39;
    shadow(x, z, 0.21, 0.15, 0.46);
  }
  bake(stat, 24);
  plants.build();
  bake(land, 27);
  return { walls, containers, trees, sky, sun };
}
