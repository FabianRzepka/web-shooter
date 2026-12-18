import * as T from "three";
import { V, mesh, group, box, ball, bake, weave } from "./art.js";
import { contour } from "./models.js";
import { panel } from "./tailoring.js";

const rubber = 0x14191f,
  web = 0x292d31,
  brass = 0xc39759;
const sides = [-1, 1];
function cord(root, color, r, points, closed = false) {
  const path = new T.CatmullRomCurve3(
    points.map((p) => new V(...p)),
    closed,
  );
  mesh(
    root,
    new T.TubeGeometry(path, Math.max(14, points.length * 2), r, 6, closed),
    color,
    0,
    0,
    0,
  );
}

let marking;
export function helmetMark(parent) {
  if (!marking) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext("2d");
    ctx.font = "900 82px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e1e6e9";
    ctx.fillText("K-3", 128, 78);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    marking = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    });
  }
  const stamp = mesh(
    parent,
    new T.PlaneGeometry(0.115, 0.043),
    marking,
    0,
    0.119,
    0.2175,
  );
  stamp.castShadow = stamp.receiveShadow = false;
}

// A single curved lens with a raised bridge and a flexible perimeter seal.
export function visor(parent, mirrored = false) {
  const positions = [],
    faces = [],
    top = [],
    bottom = [];
  const cols = 40,
    rows = mirrored ? 10 : 1;
  for (let i = 0; i <= cols; i++) {
    const t = (i / cols) * 2 - 1;
    const z = -0.212 + 0.105 * t * t;
    const corner = 0.021 * Math.pow(t, 12);
    const a = [t * 0.16, 0.088 - 0.01 * t * t - corner, z];
    const b = [
      t * 0.16,
      -0.008 + 0.041 * Math.exp(-52 * t * t) + corner,
      z + 0.009,
    ];
    top.push(a);
    bottom.push(b);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      positions.push(
        a[0],
        a[1] + (b[1] - a[1]) * v,
        z + 0.009 * v - 0.017 * v * (1 - v),
      );
      const k = i * (rows + 1) + j,
        prev = k - rows - 1;
      if (i && j) faces.push(prev - 1, prev, k - 1, prev, k - 1, k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  const glass = new T.MeshStandardMaterial({
    color: mirrored ? 0x071831 : 0x101c25,
    roughness: mirrored ? 0.16 : 0.27,
    metalness: 0.34,
    side: T.DoubleSide,
  });
  if (mirrored) glass.defines.K3_MIRROR = 1;
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    vec3 reflection = reflect(-normalize(vViewPosition), normal);
    #ifdef K3_MIRROR
    float horizon = reflection.y + .14 * reflection.x;
    float edge = 1. - abs(dot(normal,normalize(vViewPosition)));
    vec3 coating = mix(vec3(.015,.07,.29),vec3(.012,.5,.68),smoothstep(-.25,.25,horizon));
    coating = mix(coating,vec3(.14,.06,.36),smoothstep(.12,.72,edge));
    float glint = exp(-85. * pow(abs(horizon - .2),2.)) * smoothstep(-.85,.35,reflection.x);
    outgoingLight += coating*(.34+.55*smoothstep(-.04,.4,horizon)) + vec3(.32,.68,.78)*glint;
    #else
    float skyBand = smoothstep(-.18,.32,reflection.y + .22 * reflection.x);
    outgoingLight += vec3(.026,.066,.094)*skyBand + vec3(.038,.06,.076)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    #endif
    #include <opaque_fragment>`,
    );
  };
  mesh(parent, g, glass, 0, 0, 0);
  const outline = [...top, ...bottom.reverse()];
  cord(parent, rubber, 0.012, outline, true);
  cord(
    parent,
    0x444b4c,
    0.003,
    outline.map(([x, y, z]) => [x, y, z - 0.0115]),
    true,
  );
  for (const s of sides) {
    box(
      parent,
      rubber,
      s * 0.162,
      0.041,
      -0.05,
      0.029,
      0.054,
      0.135,
      0.009,
    ).rotation.y = s * 0.19;
    box(parent, 0x404646, s * 0.175, 0.041, -0.079, 0.018, 0.062, 0.032, 0.006);
    box(
      parent,
      mirrored ? 0x222c36 : 0x53583d,
      s * 0.176,
      0.13,
      0.024,
      0.021,
      0.039,
      0.159,
      0.009,
    );
    for (const z of [-0.045, 0.081])
      ball(parent, 0x99977d, s * 0.19, 0.131, z, 0.006, 0.008, 0.008);
    for (const y of [0.117, 0.159])
      ball(parent, 0x85836c, s * 0.037, y, -0.206, 0.006, 0.006, 0.005);
  }
  box(parent, rubber, 0, 0.142, -0.216, 0.043, 0.03, 0.006);
  box(parent, 0x878268, 0, 0.123, -0.218, 0.052, 0.007, 0.006);
}

export function carrier(vest) {
  panel(vest, 0x353639, 0, 0.291, -0.177, 0.415, 0.381, 0.097);
  panel(vest, web, 0, 0.401, -0.217, 0.252, 0.089, 0.028);
  for (const s of sides) {
    const strap = group(vest, s * 0.152, 0.433, -0.165);
    strap.rotation.set(-0.37, -s * 0.15, -s * 0.24);
    box(strap, rubber, 0, 0, 0, 0.077, 0.235, 0.059, 0.014);
    box(strap, 0x393a39, 0, 0.007, -0.03, 0.059, 0.201, 0.01);
    for (const y of [0.044, 0.078, -0.027, -0.064])
      box(strap, 0x171b1f, 0, y, -0.038, 0.074, 0.014, 0.017);
    box(strap, 0x515453, 0, 0.014, -0.042, 0.078, 0.043, 0.023, 0.009);
    box(strap, rubber, 0, 0.014, -0.056, 0.059, 0.021, 0.009);
    for (let i = 0; i < 4; i++)
      box(
        vest,
        web,
        s * 0.233,
        0.162 + i * 0.048,
        0,
        0.043,
        0.031,
        0.18,
        0.012,
      );
  }
  box(vest, rubber, 0, 0.338, -0.237, 0.386, 0.044, 0.024);
  box(vest, 0x515152, 0, 0.338, -0.253, 0.091, 0.053, 0.019, 0.008);
  box(vest, 0x1b1f23, 0, 0.338, -0.264, 0.062, 0.032, 0.007);
  for (const x of [-0.129, 0, 0.129]) {
    const pouch = group(vest, x, 0.204, -0.243 + Math.abs(x) * 0.105);
    pouch.rotation.y = -x * 0.84;
    panel(pouch, 0x22262b, 0, 0, 0, 0.124, 0.211, 0.085);
    panel(pouch, 0x37393a, 0, 0.04, -0.04, 0.121, 0.121, 0.029);
    cord(pouch, 0x545450, 0.002, [
      [0.051, 0.083, -0.052],
      [0.051, 0.003, -0.052],
      [0.041, -0.011, -0.053],
      [-0.041, -0.011, -0.053],
      [-0.051, 0.003, -0.052],
      [-0.051, 0.083, -0.052],
    ]);
    box(pouch, 0x171b1e, 0, -0.046, -0.044, 0.036, 0.059, 0.012);
    box(pouch, brass, 0, -0.036, -0.052, 0.026, 0.032, 0.01);
  }
}

export function seams(pack) {
  cord(pack, 0x23252a, 0.015, [
    [-0.072, 0.514, 0.237],
    [-0.061, 0.561, 0.243],
    [0, 0.573, 0.246],
    [0.061, 0.561, 0.243],
    [0.072, 0.514, 0.237],
  ]);
  for (const z of [0.21, 0.29])
    cord(pack, 0x15191e, 0.006, [
      [-0.181, 0.119, z],
      [-0.179, 0.423, z],
      [-0.153, 0.495, z],
      [-0.09, 0.52, z],
      [0.09, 0.52, z],
      [0.153, 0.495, z],
      [0.179, 0.423, z],
      [0.181, 0.119, z],
    ]);
  cord(pack, 0x15191e, 0.005, [
    [-0.146, 0.146, 0.379],
    [-0.143, 0.286, 0.381],
    [-0.118, 0.342, 0.387],
    [0, 0.35, 0.386],
    [0.118, 0.342, 0.387],
    [0.143, 0.286, 0.381],
    [0.146, 0.146, 0.379],
  ]);
  cord(pack, 0x555352, 0.003, [
    [-0.159, 0.471, 0.378],
    [-0.157, 0.405, 0.38],
    [-0.116, 0.387, 0.382],
    [0.116, 0.387, 0.382],
    [0.157, 0.405, 0.38],
    [0.159, 0.471, 0.378],
  ]);
  for (const s of sides) {
    box(pack, brass, s * 0.18, 0.39, 0.306, 0.011, 0.036, 0.013);
    for (let i = 0; i < 9; i++)
      box(
        pack,
        0x6c6659,
        s * 0.101,
        0.422 + i * 0.009,
        0.407,
        0.002,
        0.005,
        0.003,
      );
  }
}
export function foldedHood(chest) {
  const hood = group(chest);
  contour(hood, 0x2d5452, [
    [0.35, 0.05, 0.033, 0.162],
    [0.37, 0.102, 0.049, 0.156],
    [0.397, 0.144, 0.069, 0.154],
    [0.422, 0.151, 0.058, 0.151],
    [0.453, 0.175, 0.08, 0.144],
    [0.488, 0.187, 0.066, 0.135],
    [0.52, 0.174, 0.071, 0.122],
    [0.55, 0.14, 0.059, 0.106],
    [0.556, 0.096, 0.041, 0.092],
  ]).userData.print = 1;
  cord(hood, 0x406562, 0.013, [
    [-0.161, 0.532, 0.108],
    [-0.126, 0.499, 0.188],
    [0, 0.474, 0.218],
    [0.126, 0.5, 0.187],
    [0.161, 0.532, 0.108],
  ]);
  cord(hood, 0x21413f, 0.004, [
    [0, 0.356, 0.198],
    [0, 0.396, 0.224],
    [0, 0.424, 0.21],
    [0, 0.455, 0.224],
    [0, 0.47, 0.222],
  ]);
  bake(hood);
  weave(hood);
  return hood;
}
