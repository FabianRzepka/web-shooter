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
export const limit = 42;
export const buildings = [
  [-11, 16, 12, 10, 0xab5341, "01"],
  [13, 10, 12, 12, 0x4b6972, "02"],
  [-14, -13, 15, 12, 0x68765b, "03"],
  [20, -21, 14, 10, 0xb65a35, "04"],
  [-26, 33, 12, 8, 0x5c7584, "05"],
];
export const roads = [
  [
    [0, 50],
    [0, 36],
    [0.7, 30],
    [1, 24],
    [-1, 15],
    [2, 4],
    [1, -10],
    [5, -24],
    [7, -44],
  ],
  [
    [-44, 27],
    [-23, 25],
    [-15, 26],
    [0, 26],
    [15, 21],
    [43, 24],
  ],
  [
    [-44, 2],
    [-29, 2],
    [-9, -1],
    [0, 0],
    [17, -1],
    [44, -7],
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
    [-19, -45],
  ],
  [
    [30, 42],
    [28, 22],
    [33, -15],
    [29, -44],
  ],
];
let seed = 173;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function terrain() {
  const can = document.createElement("canvas");
  can.width = can.height = 3072;
  const c = can.getContext("2d", { willReadFrequently: true });
  c.translate(1536, 1536);
  c.scale(24, 24);
  c.fillStyle = "#778e44";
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
    [5.6, "#ad9862"],
    [5, "#be985f"],
    [3.6, "#cfa876"],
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
      rand() * 90 - 45,
      rand() * 90 - 45,
      0.06 + rand() * 0.28,
      0.033 + rand() * 0.14,
    );
  }
  // Faded vehicle tracks follow the centre of each road.
  c.setLineDash([0.085, 0.102]);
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
      c.lineWidth = 0.25;
      c.strokeStyle = "#73523335";
      c.stroke();
      c.lineWidth = 0.086;
      c.strokeStyle = "#73523325";
      c.stroke();
    }
  c.setLineDash([]);
  const t = new T.CanvasTexture(can);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}
export function createWorld(scene) {
  const stat = group(scene),
    land = group(scene),
    skyline = group(scene),
    walls = [],
    containers = [],
    trees = [];
  function block(x, z, w, d, h, y = 0) {
    walls.push({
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
    g.addColorStop(1, "rgba(24,22,55,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const floor = mesh(
    scene,
    new T.PlaneGeometry(128, 128),
    new T.MeshLambertMaterial({ map: ground }),
    0,
    0,
    0,
  );
  floor.rotation.x = -pi / 2;
  floor.castShadow = false;
  seed = 173;
  const sky = mesh(
    scene,
    new T.SphereGeometry(218, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;void main(){
 float h=normalize(v).y;
 vec3 col=mix(vec3(.91,.95,.94),vec3(.169,.491,.893),smoothstep(-.075,.24,h));
 col=mix(col,vec3(.074,.247,.647),smoothstep(.15,.64,h));
 float warmth=pow(max(0.,dot(normalize(v),normalize(vec3(-.6,.33,-.74)))),7.);
 col+=vec3(.43,.29,.12)*warmth;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
    0,
    0,
    0,
  );
  sky.castShadow = false;
  scene.fog = new T.FogExp2(0xb6d1de, 0.0114);
  const hemi = new T.HemisphereLight(0xe0edff, 0xebcba4, 1.59);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffedcd, 2.41);
  sun.position.set(-38, 53, 22);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -58,
    right: 58,
    top: 58,
    bottom: -58,
    near: 0.1,
    far: 155,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00034;
  sun.shadow.normalBias = 0.026;
  sun.shadow.radius = 2;
  scene.add(sun);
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
  const clouds = group(scene);
  for (let i = 0; i < 38; i++) {
    const a = (i / 38) * pi * 2,
      x = Math.sin(a),
      z = Math.cos(a),
      r = 74 + rand() * 17,
      h = 13 + rand() * 18;
    for (let j = 0; j < 3; j++) {
      const m = cyl(
        skyline,
        j === 2 ? 0xe5f1ff : [0x586895, 0x657eab, 0x7087aa][i % 3],
        x * r,
        [h * 0.29, h * 0.49, h * 0.88][j],
        z * r,
        [3, 2, 0.46][j],
        [25, 18, 6.6][j],
        [h * 1.23, h * 0.82, h * 0.33][j],
        7,
      );
      m.rotation.y = i;
      m.rotation.z = Math.sin(i * 3.59) * 0.21;
      m.position.x -= m.position.y * Math.sin(m.rotation.z);
    }
    ball(skyline, 0x467b79, x * 65, 1, z * 65, 22, 10 + rand() * 12, 24);
    if (i % 2 === 0) {
      const y = 25 + rand() * 32;
      for (let j = -3; j <= 3; j++)
        ball(
          clouds,
          0xffffff,
          x * 96 + j * 3,
          y + rand() * 1.7,
          z * 96,
          6 + rand() * 4,
          1.4 + rand() * 5,
          8,
          1,
        );
    }
  }
  bake(clouds);
  clouds.children[0].material = new T.MeshLambertMaterial({
    color: 0xb6cbda,
    emissive: 0x9caecc,
    fog: false,
  });
  bake(skyline);
  [clouds, skyline].forEach((g) =>
    g.children.forEach((m) => (m.castShadow = false)),
  );
  function pine(x, z, s, collision = true) {
    const color = [0x19534b, 0x275947, 0x295a47, 0x386948][
      Math.floor(rand() * 4)
    ];
    cyl(land, 0x684638, x, s * 0.28, z, s * 0.021, s * 0.05, s * 0.56, 7);
    for (let j = 0; j < 4; j++) {
      const r = s * (0.25 - j * 0.038);
      const m = cyl(
        land,
        j === 3 ? 0x558459 : color,
        x,
        s * (0.415 + j * 0.153),
        z,
        0.015,
        r,
        s * (0.421 - j * 0.017),
        8,
      );
      m.rotation.y = rand() * pi;
    }
    if (collision) {
      block(x, z, 0.54, 0.54, s * 0.63);
      trees.push([x, z]);
      shadow(x, z, 3.8, 3.1, 0.29);
    }
  }
  function oak(x, z, s) {
    const c = rand() > 0.35;
    rod(land, 0x724436, [x, 0, z], [x + 0.22, s * 0.73, z], 0.342, 0.172);
    for (let i = 0; i < 7; i++) {
      const dx = Math.cos(i * 2.39) * s * 0.26,
        dz = Math.sin(i * 2.39) * s * 0.24;
      rod(
        land,
        0x6f4535,
        [x + 0.06, s * 0.3, z],
        [x + dx, s * 0.72, z + dz],
        0.134,
        0.063,
      );
      ball(
        land,
        (c ? [0xe68c1b, 0xda923b, 0xf2b449] : [0xe35822, 0xe57639, 0xff9822])[
          i % 3
        ],
        x + dx,
        s * (0.6 + 0.053 * i),
        z + dz,
        s * 0.273,
        s * 0.228,
        s * 0.247,
        1,
      );
    }
    block(x, z, 0.67, 0.67, s * 0.63);
    trees.push([x, z]);
    shadow(x, z, 4, 3.7);
  }
  for (let i = 0; i < 158; i++) {
    const a = i * 2.4,
      r =
        (46 + rand() * 9) /
        Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    pine(r * Math.cos(a), r * Math.sin(a), 5 + rand() * 10, false);
  }
  for (const s of [-1, 1])
    for (let i = -43; i < 44; i += 3.2) {
      for (const [x, z] of [
        [s * 45, i],
        [i, s * 45],
      ])
        ball(land, 0x6e7c88, x, 0, z, 3.22, 1 + rand() * 4, 3.07);
    }
  for (const p of [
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
    oak(...p);
  for (let i = 0; i < 44; i++) {
    const x = (i % 2 ? 1 : -1) * (34 + rand() * 7),
      z = rand() * 79 - 40;
    pine(x, z, 4.7 + rand() * 6);
  }
  function base(x, z, w, d, c, id) {
    const y = 4.4,
      f = z + d / 2,
      r = z - d / 2,
      beam = 0xd8c6a9,
      metal = 0x304352;
    function wall(a, b, u, v) {
      box(stat, c, a, y / 2, b, u, y, v);
      block(a, b, u, v, y);
      box(stat, 0x58626a, a, 0.27, b, u + 0.084, 0.54, v + 0.084);
    }
    shadow(x, f, w + 3, 3, 0.43);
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
        0x5e8295,
        x + s * (w / 4 + 1),
        2.63,
        f + 0.286,
        1.88,
        0.569,
        0.015,
      );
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
        box(stat, beam, a, y / 2, f + 0.18, 0.135, y, 0.154);
      }
      const a = x + s * (w / 4 + 1);
      box(stat, beam, a, 2.16, f + 0.169, 2.08, 1.72, 0.1);
      box(stat, 0x28455d, a, 2.16, f + 0.234, 1.88, 1.53, 0.1);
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
    box(stat, c, x, 3.92, f, 4, 0.99, 0.25);
    block(x, f, 4, 0.25, 4.44, 3.43);
    box(stat, metal, x, 4.33, z, w, 0.16, d);
    block(x, z, w, d, 5.35, 4.25);
    for (let j = 0; j < 6; j++)
      box(stat, c, x, y + j * 0.178, f, w - 1.6 * j, 0.214, 0.22);
    box(stat, metal, x, 3.381, f + 0.484, 4.66, 0.136, 1.18);
    box(stat, 0xffc241, x, 3.311, f + 1.079, 4.65, 0.094, 0.04);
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
      box(stat, 0x243849, x + s * 1.964, 1.68, f + 0.16, 0.223, 3.34, 0.281);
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
        );
    }
    box(stat, 0x747c84, x, 0.04, z, w, 0.08, d);
    box(stat, metal, x - w * 0.26, 5.25, z, 1.13, 1.7, 0.87);
    box(stat, metal, x - w * 0.26, 6.14, z, 1.327, 0.17, 1.05);
  }
  buildings.forEach((b) => base(...b));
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
    box(stat, 0x25445d, x, 9.029, z, 3.92, 1.1, 3.92);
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
    if (!base) shadow(x, z, w * 2, d * 2);
    box(stat, wood, x, base + h / 2, z, w, h, d);
    block(x, z, w, d, h + base, base);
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
      );
      box(
        stat,
        0x544642,
        x + s * w * 0.338,
        base + h / 2,
        z,
        0.091,
        h + 0.028,
        d + 0.08,
      );
    }
  }
  for (const [x, z] of [
    [-6.3, 18.3],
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
      ball(
        stat,
        0x717777,
        x + s * 1.12 * i,
        0.135,
        z,
        1.12,
        0.84 + i * 0.34,
        1.06,
        1,
      );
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
      box(stat, 0x794736, x + s * 2 * j, 0.71, z, 0.208, 1.42, 0.206);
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
      );
    block(x + s * n, z, 2 * n, 0.18, 1.21);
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
    box(stat, 0x744434, x, 3.6, z, 0.17, 7.2, 0.19);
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
  function cache(x, z, locker = false) {
    const h = locker ? 2.16 : 0.91,
      w = locker ? 0.918 : 1.591,
      d = locker ? 0.672 : 0.896;
    const p = group(stat, x, 0, z),
      dark = 0x334456,
      trim = locker ? 0x75908b : 0xdd9528;
    block(x, z, w, d, h);
    box(p, dark, 0, h / 2, 0, w, h, d, 0.06);
    if (locker) {
      box(p, trim, 0, h / 2, 0.345, w - 0.107, h - 0.14, 0.03);
      for (let i = 0; i < 5; i++)
        box(p, dark, 0, 1.67 + i * 0.066, 0.371, 0.523, 0.036, 0.027);
      box(p, dark, 0.31, 1, 0.399, 0.083, 0.32, 0.074);
      box(p, 0xf6be43, 0, 0.392, 0.367, 0.795, 0.12, 0.021);
    } else {
      box(p, 0x61583b, 0, 0.4, 0, w + 0.022, 0.536, d + 0.014, 0.049);
      box(p, trim, 0, 0.765, 0, w + 0.063, 0.274, d + 0.08, 0.042);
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
        box(p, dark, s * 0.59, h / 2, 0, 0.143, 0.938, d + 0.108, 0.019);
        box(p, trim, s * 0.59, 0.497, 0.527, 0.101, 0.153, 0.036);
      }
      for (const x of [-0.75, 0.75]) {
        box(p, dark, x, 0.41, 0, 0.129, 0.56, 0.942, 0.014);
        for (const y of [0.23, 0.52, 0.76])
          box(p, 0x687075, x, y, 0.482, 0.051, 0.041, 0.016);
      }
      for (let i = 0; i < 5; i++)
        box(p, 0x7d6029, 0, 0.903, -0.29 + i * 0.14, 0.96, 0.033, 0.048);
      box(p, dark, 0, 0.558, 0.498, 0.319, 0.313, 0.094, 0.035);
      box(p, 0xffdb63, 0, 0.495, 0.548, 0.171, 0.075, 0.015);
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
    glow(fx, 0, h * 0.72, 0.577, locker ? 0.849 : 1.94, 0xffae19, 0.36);
    shadow(x, z, w * 1.65, d * 1.92);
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
    containers.push({ x, z, locker, h, fx, sparkles, loot: [] });
  }
  [
    [2.91, 29.3],
    [-8.3, 22.96],
    [9, 17.4],
    [-12, 14],
    [-22, 4],
    [12, 7],
    [-13, -15],
    [19, -19],
    [24, 4],
    [-3, -21],
    [10, -28],
    [-26, 32],
  ].forEach((p) => cache(...p));
  [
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
  ].forEach((p) => cache(...p, true));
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
  for (let i = 0; i < 1550; i++) {
    const x = rand() * 86 - 43,
      z = rand() * 86 - 43;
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
    for (let j = 0; j < 4; j++) {
      const h = 0.116 + rand() * 0.296;
      const m = cyl(
        land,
        [0x519732, 0x77aa2b, 0xb6cf32, 0x8dbd26][j],
        x + rand() * 0.41,
        h * 0.42,
        z + rand() * 0.33,
        0,
        0.046 + rand() * 0.047,
        h,
        3,
      );
      m.rotation.z = rand() - 0.5;
    }
    if (rand() < 0.115)
      for (let k = 0; k < 4; k++)
        ball(
          land,
          i % 3 ? 0xffdc27 : 0xfff8d7,
          x + rand() * 0.651,
          0.269 + rand() * 0.16,
          z + rand() * 0.45,
          0.072,
          0.062,
          0.07,
        );
  }
  for (let j = 0; j < 320; j++) {
    const z = 24 + rand() * 12;
    const x = (j % 2 ? 1 : -1) * (2.68 + rand() * 4) + 0.48;
    for (let k = 0; k < 4; k++) {
      const h = 0.12 + rand() * 0.32;
      cyl(
        land,
        k % 2 ? 0x95ac33 : 0x487535,
        x + 0.25 * rand(),
        0.43 * h,
        z + rand() * 0.22,
        0,
        0.066,
        h,
        3,
      ).rotation.z = rand() - 0.5;
    }
    if (j % 8 === 0) ball(land, 0xffde33, x, 0.32, z, 0.074, 0.061, 0.07);
  }
  for (let i = 0; i < 124; i++) {
    const x = (rand() - 0.5) * 6.5,
      z = 16 + rand() * 19;
    ball(
      land,
      i % 3 ? 0xc59055 : 0xf3cf88,
      x,
      0.004,
      z,
      0.04 + rand() * 0.097,
      0.012 + rand() * 0.027,
      0.06,
      0,
    );
  }
  bake(stat, 24);
  bake(land, 27);
  return { walls, containers, trees, sky, sun };
}
