import { placeProp } from "./assets/props.js";
import { updateStaticDetail } from "./detail.js";
import { vegetation } from "./vegetation.js";
import { groundWidth, groundDepth, elevation } from "./terrain.js";
import { soil, finish } from "./surfaces.js";
import { spawnPoints } from "./rules.js";
import { orient, setWall } from "./collision.js";
import { drawGoldZone, drawPlaces, lockedPlaces, locations, places, roads, warehouses } from "./locations.js";
import { supplyTypes } from "./loot.js";
import { outskirts } from "./outskirts.js";
import { signs } from "./signs.js";
import { buildBunker } from "./bunker.js";
import { dropSpots } from "./airdrop.js";
import { crateSize } from "./airdropScene.js";
import { bunkerWalls, corridor, drawSealed, east, front, indoors, onRoof } from "./bunkerPlan.js";
import { crateRows } from "./crates.js";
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
import {
  limit,
  north,
  south,
  barracks,
  tunnels,
  tents,
  cabins,
  tower,
  vehicles,
  alarmRoutes,
  outcrops,
  rails,
  stacks,
  watchtowers,
} from "./sector.js";
import { battlefield } from "./battlefield.js";
import { gateways } from "./gateways.js";
import { structures } from "./structures.js";
export { roads };
export const buildings = [...warehouses, barracks, ...cabins, ...tents];
let seed = 173;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
// Segment bounds reject most trees and grass without a distance calculation.
const segments = roads.flatMap((path) =>
  path.slice(1).map(([x, z], i) => {
    const [a, b] = path[i],
      dx = x - a,
      dz = z - b;
    return {
      a,
      b,
      dx,
      dz,
      inv: 1 / (dx * dx + dz * dz),
      left: Math.min(x, a),
      right: Math.max(x, a),
      front: Math.min(z, b),
      back: Math.max(z, b),
    };
  }),
);
function nearRoad(x, z, radius) {
  for (const s of segments) {
    if (
      x < s.left - radius ||
      x > s.right + radius ||
      z < s.front - radius ||
      z > s.back + radius
    )
      continue;
    const u = x - s.a,
      v = z - s.b,
      t = T.MathUtils.clamp((u * s.dx + v * s.dz) * s.inv, 0, 1);
    if ((u - t * s.dx) ** 2 + (v - t * s.dz) ** 2 < radius * radius)
      return true;
  }
  return false;
}

function segmentDistance(x, z, a, b, c, d) {
  const u = c - a,
    v = d - b,
    t = T.MathUtils.clamp(
      ((x - a) * u + (z - b) * v) / (u * u + v * v),
      0,
      1,
    );
  return Math.hypot(x - a - t * u, z - b - t * v);
}
function insideBuilding(x, z) {
  return buildings.some(
    ([a, b, w, d]) => Math.abs(a - x) < w / 2 && Math.abs(z - b) < d / 2,
  );
}

export function stepSound(x, z, support, practice) {
  if (support) {
    if (support.surface === "wood") return "step";
    if (support.surface === "earth") return "stepGrass";
    return support.surface === "stone" ? "stepConcrete" : "stepMetal";
  }
  if (practice || insideBuilding(x, z) || indoors(x, z)) return "stepConcrete";
  return nearRoad(x, z, 2.5) ? "step" : "stepGrass";
}

// Keep the procedural ground texture within a fixed pixel budget.
function terrain() {
  const can = document.createElement("canvas");
  can.width = groundWidth * 10;
  can.height = groundDepth * 10;
  const c = can.getContext("2d", { willReadFrequently: true });
  c.translate(can.width / 2, can.height / 2);
  c.scale(10, 10);
  c.fillStyle = "#757954";
  c.fillRect(-groundWidth / 2, -groundDepth / 2, groundWidth, groundDepth);
  for (let i = 0; i < 14500; i++) {
    c.fillStyle = ["#a7b35944", "#5284523a", "#d7c57944", "#5892643a"][i % 4];
    c.beginPath();
    c.ellipse(
      (rand() - 0.5) * groundWidth,
      (rand() - 0.5) * groundDepth,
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
    [5, "#82755e"],
    [3.6, "#998671"],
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
  for (let i = 0; i < 135000; i++) {
    c.fillStyle = ["#78512917", "#ffeda031", "#fff7a120"][i % 3];
    c.fillRect(
      (rand() * 2 - 1) * limit,
      north + rand() * (south - north),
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
export async function createWorld(scene, loading) {
  const stat = group(scene),
    land = group(scene),
    walls = [],
    containers = [],
    trees = [],
    boards = [];
  stat.userData.simple = true;
  function block(x, z, w, d, h, y = 0, surface = "metal", angle = 0) {
    const bounds = new T.Box3(
      new V(x - w / 2, y, z - d / 2),
      new V(x + w / 2, h, z + d / 2),
    );
    walls.push(orient({ surface, x, z, w, d, h, y, bounds }, angle));
    return walls.at(-1);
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
  const relief = new T.PlaneGeometry(groundWidth, groundDepth, groundWidth, groundDepth);
  const vertices = relief.attributes.position;
  for (let i = 0; i < vertices.count; i++)
    vertices.setZ(i, elevation(vertices.getX(i), -vertices.getY(i)));
  relief.computeVertexNormals();
  // The parts share their vertices, so those behind the camera cost nothing.
  const floor = group(scene),
    earth = soil(ground),
    parts = 4;
  floor.rotation.x = -pi / 2;
  for (let row = 0; row < parts; row++)
    for (let column = 0; column < parts; column++) {
      const part = new T.BufferGeometry(),
        index = [],
        bounds = new T.Box3(),
        at = new V();
      for (const name of ["position", "normal", "uv"])
        part.setAttribute(name, relief.attributes[name]);
      const [left, right] = [0, 1].map((n) => ((column + n) * groundWidth) / parts);
      const [top, bottom] = [0, 1].map((n) => ((row + n) * groundDepth) / parts);
      for (let j = top; j < bottom; j++) {
        // Two triangles per cell, in the order of PlaneGeometry.
        const first = 6 * (j * groundWidth + left);
        for (let k = first; k < first + 6 * (right - left); k++)
          index.push(relief.index.getX(k));
      }
      for (const i of index) bounds.expandByPoint(at.fromBufferAttribute(vertices, i));
      part.setIndex(index);
      part.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
      mesh(floor, part, earth, 0, 0, 0).castShadow = false;
    }
  ground.anisotropy = 4;

  seed = 173;
  const sky = mesh(
    scene,
    new T.SphereGeometry(470, 32, 20),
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
  sky.renderOrder = 10;
  scene.fog = new T.FogExp2(0xb8bcb4, 0.0088);
  const hemi = new T.HemisphereLight(0xc0dfff, 0xffd7b6, 1.53);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffe3be, 3.64);
  sun.position.set(-61, 69, -50).multiplyScalar(1.42);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -180,
    right: 180,
    top: 128,
    bottom: -128,
    near: 0.1,
    far: 292,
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
    const scale = text.length > 10 ? 2 : 1;
    can.width = 512 * scale;
    can.height = 160 * scale;
    const ctx = can.getContext("2d");
    ctx.scale(scale, scale);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = fg;
    ctx.font = "900 119px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text, 256, 123, 476);
    ctx.fillStyle = "#10141652";
    for (let i = 0; i < 1750; i++) {
      const X = 256 + 255 * Math.sin(53 * i + x),
        Y = 80 + 79 * Math.cos(23.8 * i + z);
      ctx.fillRect(X, Y, i % 5 === 0 ? 2 : 0.9, 1.34);
    }
    for (const X of [8, 504])
      for (const Y of [9, 151]) {
        ctx.fillStyle = "#151c1c";
        ctx.beginPath();
        ctx.arc(X, Y, 4, 0, 2 * pi);
        ctx.fill();
        ctx.fillStyle = "#8b897a";
        ctx.fillRect(X - 1.6, Y - 2, 3, 2);
      }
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
    boards.push(m);
    return m;
  }
  // Broken mountain ridges, distant clouds and wooded slopes.
  await loading(30, "Growing vegetation…");
  const plants = vegetation(scene);
  const porchLights = [],
    porchTubes = [];
  ridges(scene);
  // Keep the remaining seeded scenery independent from mountain detail.
  for (let i = 0; i < 665; i++) rand();
  function pine(x, z, s, collision = true) {
    if (
      (collision &&
        (insideBuilding(x, z) ||
          nearRoad(x, z, 3.1) ||
          locations.some(
            (l) =>
              Math.abs(l.x - x) < l.w / 2 + 1 &&
              Math.abs(l.z - z) < l.d / 2 + 1,
          ) ||
          spawnPoints.some(
            (p) => Math.abs(p.x - x) < 6.5 && Math.abs(p.z - z) < 6.5,
          ) ||
          alarmRoutes.some((path) =>
            path.some(
              ([a, b], i) =>
                i && segmentDistance(x, z, ...path[i - 1], a, b) < 1.6,
            ),
          ) ||
          // Leave room to walk between trunks and around every prop.
          walls.some(
            (w) =>
              w.y < 3 &&
              Math.abs(w.x - x) < (w.rx ?? w.w / 2) + 1.35 &&
              Math.abs(w.z - z) < (w.rz ?? w.d / 2) + 1.35,
          ))) ||
      tunnels.some((t) => t.side * x > limit - 10 && Math.abs(z - t.z) < 6)
    )
      return;
    const phase = rand() * 6.28, y = elevation(x, z);
    cyl(
      land,
      0x684638,
      x,
      y + s * 0.488 - 0.12,
      z,
      s * 0.003,
      s * 0.032,
      s * 0.976 + 0.24,
      8,
    ).userData.finish = finish.bark;
    for (let j = 0; j < 4; j++) rand();
    plants.branches(x, z, s, phase, collision, y);
    if (collision) {
      block(x, z, 0.54, 0.54, y + s * 0.63, 0, "wood");
      trees.push([x, z]);
      shadow(x, z, 3.8, 3.1, 0.29);
    }
  }
  // A continuous rocky perimeter, cut away only at the two portals.
  for (const s of [-1, 1]) {
    for (let x = -limit - 3; x <= limit + 4; x += 3.1) {
      const z = s > 0 ? south + 3.4 : north - 3.4;
      boulder(land, x, z, 3.2, 1.8 + rand() * 4, 3);
      pine(x, z + s * (1 + rand() * 6), 6 + rand() * 10, false);
    }
    for (let z = north; z <= south; z += 3.1) {
      if (tunnels.some((t) => t.side === s && Math.abs(z - t.z) < 8.6))
        continue;
      boulder(land, s * (limit + 3.5), z, 3.2, 1.7 + rand() * 4, 3);
      pine(s * (limit + 5 + rand() * 5), z, 6 + rand() * 9, false);
    }
  }
  const crown = group(land, 0, 6.65, 0);
  for (const t of tunnels)
    for (let i = 3; i < 26; i += 3.1)
      for (const s of [-1, 1]) {
        const x = t.side * (limit + i);
        boulder(land, x, t.z + s * 10, 3.7, 7 + rand() * 3, 4);
        boulder(crown, x, t.z + s * 3, 3.8, 0.84 + rand() * 0.13, 4.7);
      }
  function shrub(x, z, h) {
    plants.tuft(x, z, h * 1.22, x * 0.94 + z * 0.48);
    plants.tuft(x + h * 0.43, z + 0.12, h * 0.8, z * 0.37, true);
    plants.tuft(x - h * 0.6, z - 0.12, h * 0.74, x * 0.21);
    shadow(x, z, 2 * h, 1.8 * h, 0.39);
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
        if (Math.abs(x) > limit - 8) continue;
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
    box(stat, 0x785542, x, 3.311, f + 1.079, 4.65, 0.094, 0.04);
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
      porchTubes.push([x + s * 1.18, 3.2, f + 0.771]);
      porchLights.push(
        glow(scene, x + s * 1.18, 3.18, f + 0.81, 1.16, 0xffce73, 0.085),
      );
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
      box(stat, 0x845d49, x + s * (w * 0.5 - 0.135), 1.27, z, 0.042, 0.14, d);
      box(stat, metal, x + s * (w * 0.5 - 0.16), 1.14, z, 0.069, 0.094, d);
      box(stat, 0x845d49, x + s * 1.84, 0.084, z, 0.058, 0.007, d);
    }
    box(stat, 0x845d49, x, 1.27, r + 0.14, w, 0.14, 0.05);
    box(stat, metal, x, 1.14, r + 0.15, w, 0.088, 0.07);
    label("B – " + id, x, 4.073, f + 0.172, 3.21, 0.95);
    for (const s of [-1, 1]) {
      const X = x + s * (w / 4 + 1);
      box(stat, metal, X, 1.28, f + 0.361, 2.25, 0.105, 0.36);
      box(stat, metal, X, 3.46, f + 0.22, 2.46, 0.38, 0.085);
      for (let j = -1; j <= 1; j++)
        box(
          stat,
          0xb8a385,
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
          0x94614a,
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
  warehouses.forEach((b) => base(...b));
  const bunker = buildBunker(scene, stat, { block, label, earth });
  const tubes = new T.InstancedMesh(
    new T.BoxGeometry(1.12, 0.039, 0.018),
    flat(0xffedc7),
    porchTubes.length,
  );
  porchTubes.forEach((at, i) =>
    tubes.setMatrixAt(i, new T.Matrix4().makeTranslation(...at)),
  );
  scene.add(tubes);
  await loading(40, "Building the outpost…");
  const vault = structures(scene, stat, { block, shadow, label });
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
        box(stat, 0x9b9481, x + i, 9, z + s * 2, 0.087, 1.21, 0.086);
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
  watch(...tower);
  // Power line from the ridge road through the depot to the bunker site.
  const poles = [
    [-19, -62],
    [-12, -45],
    [-7, -26],
    [2.4, -16.5],
    [4.5, 4],
    [7.5, 22],
    [14, 40],
    [33, 53],
    [55, 66],
    [70, 75],
  ];
  for (const spot of watchtowers) watch(...spot);
  function supply(x, z, w = 1.36, h = 1.33, d = w, base = 0) {
    const wood = 0x805d44,
      trim = 0xa28666;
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
  for (const [x, z] of stacks) {
    supply(x, z);
    supply(x + 1.44, z + 0.1);
    supply(x + 0.45, z, 1.24, 1.23, 1.26, 1.35);
  }
  for (const [x, z] of outcrops) {
    const s = Math.sign(x);
    for (let i = 0; i < 3; i++) {
      boulder(stat, x + s * 1.12 * i, z, 1.12, 0.84 + i * 0.34, 1.06, true);
      block(x + s * 1.12 * i, z, 1.49, 1.58, 0.85 + i * 0.34, 0, "stone");
      shadow(x + s * 1.12 * i, z, 3.55, 3.46);
    }
  }
  for (const [x, z, n] of rails) {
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
        0x826149,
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
  for (const [x, z] of poles) {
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
  // Every place owns a crate and a wall. arrange() shows those of this raid.
  const crates = crateRows(group(scene)),
    caches = [];
  function cache(place) {
    const { x, z, type } = place;
    const locker = type === "locker";
    const h = locker ? 2.16 : 0.91,
      w = locker ? 0.918 : 1.591,
      d = locker ? 0.672 : 0.896;
    const wall = block(x, z, w, d, h),
      root = new T.Group();
    const model = locker ? "locker" : type === "medical" ? "medical" : "crate";
    placeProp(group(root, x, 0, z), model, "Model", supplyTypes[type][1]);
    const levels = [];
    bake(root, 1e4, levels);
    const fx = group(scene, x, 0, z);
    if (!locker)
      box(fx, flat(0xbbccc2), 0, 0.626, 0.003, w + 0.057, 0.058, d + 0.065);
    box(
      fx,
      flat(0xbbccc2),
      0,
      locker ? 1.369 : 0.61,
      0.561,
      0.169,
      0.052,
      0.026,
    );
    const halo = glow(fx, 0, h * 0.72, 0.577, locker ? 0.849 : 1.94, 0xb2cfc0, 0.22);
    const sparkles = [];
    for (let i = 0; i < 6; i++)
      sparkles.push(
        box(
          fx,
          flat(0xd8ded0),
          rand() * w - w / 2,
          h + rand() * 0.63,
          rand() * 0.7 - 0.35,
          0.037,
          0.081,
          0.037,
        ),
      );
    // The lamps glow, so they cast no shadow.
    fx.traverse((node) => (node.castShadow = false));
    const crate = { mesh: root.children.at(-1), level: levels[0] };
    caches.push({ x, z, type, locker, h, fx, sparkles, loot: [], place, wall, crate, halo });
  }
  for (const place of places) if (place.type !== "trunk") cache(place);
  // Solid only while the crate of a supply drop stands there.
  const landings = dropSpots.map(([x, z]) => block(x, z, crateSize.w, crateSize.d, crateSize.h));
  const gates = gateways(scene, stat, { block, label });
  await loading(50, "Placing battlefield details…");
  battlefield(scene, stat, { block, label, shadow, containers: caches });
  for (const c of caches)
    c.place ??= places.find(
      (p) => p.type === c.type && Math.hypot(p.x - c.x, p.z - c.z) < 0.1,
    );
  // Concrete of the bunker that no plant grows through.
  const slabs = bunkerWalls.filter((w) => ["bank", "blast", "shaft"].includes(w.kind));
  const paved = (x, z, r) =>
    (x > east && x < east + 8 + r && Math.abs(z - (corridor.north + corridor.south) / 2) < 2 + r) ||
    (Math.abs(x - 80) < 15 && z > front - 0.7 - r && z < front + 0.7 + r) ||
    slabs.some((w) => Math.abs(x - w.x) < w.w / 2 + r && Math.abs(z - w.z) < w.d / 2 + r);
  // Woods cover the ground between the locations. Clearings follow a slow
  // wave, and the belt along the edge stays denser.
  for (let i = 0; i < 2600 && trees.length < 360; i++) {
    const x = (rand() * 2 - 1) * (limit - 2),
      z = north + 2 + rand() * (south - north - 4),
      h = 5 + rand() * 7.5;
    if (paved(x, z, 1.6) || onRoof(x, z)) continue;
    const edge = Math.max(Math.abs(x) / limit, Math.abs(z) / south);
    const wood =
      Math.sin(x * 0.061 + 1.3 * Math.sin(z * 0.043)) +
      Math.cos(z * 0.067 - x * 0.021);
    if (wood + (edge > 0.82 ? 0.7 : 0) > 0.25 + rand() * 0.6) pine(x, z, h);
  }
  for (const [x, z] of trees)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.4 + x * 0.32 + z;
      shrub(
        x + Math.cos(a) * 1.02,
        z + Math.sin(a),
        0.51 + 0.21 * Math.cos(x + i),
      );
    }
  for (let i = 0; i < 8800; i++) {
    const x = (rand() * 2 - 1) * (limit - 1),
      z = north + rand() * (south - north);
    if (
      tunnels.some((t) => t.side * x > limit - 8 && Math.abs(z - t.z) < 5.1) ||
      caches.some(
        (c) => Math.abs(c.x - x) < 1.45 && Math.abs(c.z - z) < 1.15,
      ) ||
      vehicles.some(([a, b]) => Math.abs(a - x) < 1.72 && Math.abs(b - z) < 2.9)
    )
      continue;
    if (nearRoad(x, z, 2.57 + rand() * 0.53) || insideBuilding(x, z)) continue;
    if (paved(x, z, 0.4)) continue;
    const h = 0.18 + rand() ** 1.6 * 0.36;
    const flowers = rand() < 0.085;
    plants.tuft(x, z, h, rand() * 6.28, flowers);
    plants.tuft(x + 0.36, z + 0.21, h * 0.79, rand() * 6.28);
    plants.tuft(x - 0.44, z - 0.36, 0.17 + rand() * 0.13, i * 3);
    plants.tuft(x + 0.51, z - 0.24, 0.15 + rand() * 0.13, i * 0.37);
    if (i % 3 === 0) plants.tuft(x - 0.39, z + 0.34, h * 0.95, i);
    shadow(x + 0.1, z, 0.99, 0.92, 0.28);
  }
  // Taller tufts and loose stones along the roads.
  function verge(reach) {
    const s = segments[Math.floor(rand() * segments.length)],
      t = rand(),
      side = rand() < 0.5 ? -1 : 1,
      k = (side * reach) * Math.sqrt(s.inv);
    return [s.a + t * s.dx - k * s.dz, s.b + t * s.dz + k * s.dx];
  }
  for (let j = 0; j < 1100; j++) {
    const [x, z] = verge(2.9 + rand() * 3);
    if (Math.abs(x) > limit - 8 || insideBuilding(x, z) || nearRoad(x, z, 2.7))
      continue;
    plants.tuft(x, z, 0.18 + rand() ** 1.45 * 0.36, j * 2.39, j % 18 === 0);
    shadow(x, z, 0.81, 0.76, 0.24);
  }
  for (let i = 0; i < 320; i++) {
    const [x, z] = verge(rand() * 3.2);
    if (Math.abs(x) > limit - 2) continue;
    ball(
      land,
      i % 3 ? 0x998267 : 0xc4ad8b,
      x,
      elevation(x, z) + 0.004,
      z,
      0.024 + rand() * 0.058,
      0.008 + rand() * 0.024,
      0.043,
      1,
    ).rotation.y = i * 2.39;
    shadow(x, z, 0.21, 0.15, 0.46);
  }
  await loading(60, "Optimizing scenery…");
  const levels = [];
  // Rocks and trunks share the batches of the buildings around them.
  stat.add(land);
  bake(stat, 34, levels);
  const grass = plants.build();
  signs(scene, boards.filter((m) => m.parent === scene));
  function updateDetail(camera, zoom) {
    grass(camera);
    for (const light of porchLights)
      light.visible =
        light.position.distanceToSquared(camera.position) < (42 * zoom) ** 2;
    updateStaticDetail(levels, camera, zoom);
    updateStaticDetail(crates.levels, camera, zoom);
    bunker.update(camera, zoom);
  }
  // Choose the supplies of a raid. The list keeps its identity for the bots.
  // `golden` is the gold zone, or null in a raid without one.
  function arrange(insertion, exit, rng, golden = drawGoldZone(rng)) {
    const sealed = drawSealed(rng);
    bunker.sealed = sealed;
    bunker.reader = bunker.readerAt(sealed);
    bunker.doors.seal(sealed);
    const chosen = new Set(drawPlaces(rng, insertion, sealed)),
      kept = new Set(lockedPlaces(sealed));
    this.golden = golden;
    for (const wall of landings) setWall(wall, false);
    containers.length = 0;
    // Nobody can reach these before the door opens.
    bunker.locked = caches.filter((c) => kept.has(c.place));
    const rows = new Map();
    for (const c of caches) {
      const locked = kept.has(c.place),
        on = locked || chosen.has(c.place);
      if (c.wall) {
        setWall(c.wall, on);
      }
      c.golden = c.place.at === this.golden && !locked;
      c.halo?.material.color.setHex(c.golden ? 0xffc53d : 0xb2cfc0);
      c.fx.visible = on && !locked;
      if (on && !locked) containers.push(c);
      else c.loot = [];
      if (!on || !c.crate) continue;
      // Single caches stand too far apart to share a mesh.
      const row = locations.some((l) => l.id === c.place.at) ? c.place.at : c;
      if (!rows.has(row)) rows.set(row, []);
      rows.get(row).push(c.crate);
    }
    crates.show([...rows.values()]);
    gates.open(exit);
  }
  // Slides the door of the sealed room open, and its supplies join the raid.
  function openRoom() {
    bunker.doors.set(bunker.sealed, false);
    for (const c of bunker.locked) {
      c.fx.visible = true;
      containers.push(c);
    }
    return bunker.locked.splice(0);
  }
  return {
    arrange,
    landings,
    openRoom,
    walls,
    containers,
    trees,
    sky,
    sun,
    vault,
    bunker,
    animateFlares: gates.animate,
    updateDetail,
  };
}
