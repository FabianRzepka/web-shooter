import * as T from "three";
import { elevation } from "./terrain.js";

// Draw fine silhouettes once. Keep texture space local to each spray so
// the branches turn with the tree and cast the same cutout into the shadows.
function foliageMap(paint) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  let seed = 783;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  ctx.lineCap = "round";
  function stroke(x, y, u, v, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  paint(ctx, rand, stroke);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const spruce = foliageMap((ctx, rand, line) => {
  line(0, 256, 462, 256, 10, "#6b5543");
  for (let i = 0; i < 32; i++) {
    const side = i % 2 ? 1 : -1,
      t = i / 32;
    const x = t * 428,
      y = 256 + rand() * 12 - 6;
    const dx = (75 + rand() * 63) * (1 - 0.67 * t);
    const dy = side * (158 - 128 * t) * (0.68 + 0.5 * rand());
    line(x, y, x + dx, y + dy, 5, "#486343");
    for (let j = 0; j < 11; j++) {
      const s = j / 11;
      const a = x + s * dx,
        b = y + s * dy;
      const angle =
        Math.atan2(dy, dx) + (j % 2 ? 1 : -1) * (0.35 + rand() * 0.77);
      const len = (29 + rand() * 48) * (1 - 0.49 * t) * (1 - 0.48 * s);
      const u = Math.cos(angle) * len,
        v = Math.sin(angle) * len;
      line(a, b, a + u, b + v, 6, "#578357");
      for (let k = 0; k < 16; k++) {
        const f = k / 16,
          px = a + u * f,
          py = b + v * f;
        const dir = angle + (k % 2 ? 1 : -1) * (0.39 + 0.9 * rand());
        const l = (7 + rand() * 13) * (1 - 0.45 * f);
        line(
          px,
          py,
          px + l * Math.cos(dir),
          py + l * Math.sin(dir),
          2 + rand() * 1.8,
          ["#527851", "#68995a", "#82a962", "#365f47", "#9ebd67"][
            Math.floor(rand() * 3 + 1.25 * s)
          ],
        );
      }
    }
  }
});

const meadow = foliageMap((ctx, rand, line) => {
  // Two half-width tiles, plain grasses and flowering meadow.
  for (let tile = 0; tile < 2; tile++) {
    const center = 128 + tile * 256;
    for (let i = 0; i < 46; i++) {
      const x = center + rand() * 174 - 87;
      const h = 67 + rand() ** 1.5 * 335;
      const bend = (x - center) * 0.42 + rand() * 117 - 58;
      const tip = Math.max(center - 124, Math.min(center + 124, x + bend));
      const g = ctx.createLinearGradient(0, 512, 0, 512 - h);
      g.addColorStop(0, "#354328");
      g.addColorStop(0.52, ["#89943d", "#839e47", "#68843e", "#b1a34b"][i % 4]);
      g.addColorStop(1, i % 3 ? "#c9ce66" : "#f2d077");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 3, 529);
      ctx.quadraticCurveTo(x - 3, 512 - h * 0.66, tip, 512 - h);
      ctx.quadraticCurveTo(x + 7, 512 - h * 0.66, x + 4, 512);
      ctx.fill();
    }
    for (let j = 0; j < 4; j++) {
      const x = center + rand() * 180 - 90,
        y = 70 + rand() * 254;
      line(x, 512, x + 12, y, 2.4, "#9b9f4f");
      if (!tile) {
        for (let i = 0; i < 9; i++)
          line(
            x + 12,
            y + 5 * i,
            x + 12 + (i % 2 ? 6 : -6),
            y + 5 * i - 15,
            2.3,
            "#d1b25f",
          );
      } else {
        for (let k = 0; k < 8; k++) {
          const a = k * 0.785;
          line(
            x + 12,
            y,
            x + 12 + Math.cos(a) * 14,
            y + Math.sin(a) * 11,
            6,
            j % 3 ? "#fff1c1" : "#ffbd30",
          );
        }
        line(x + 12, y, x + 13, y, 12, "#ed9517");
      }
    }
  }
});

function cutout(map) {
  const mat = new T.MeshLambertMaterial({
    map,
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.24,
    alphaToCoverage: true,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <clipping_planes_fragment>",
        `
      #include <clipping_planes_fragment>
      float distanceToEye=1./gl_FragCoord.w;
      if(distanceToEye<2.2){
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        if(noise>smoothstep(.85,2.2,distanceToEye))discard;
      }`,
      )
      .replace(
        "#include <normal_fragment_begin>",
        `
      #include <normal_fragment_begin>
      // Orient both sides toward the sky for soft transmitted light.
      normal=normalize(normal*faceDirection);
    `,
      );
  };
  return mat;
}

export function vegetation(scene) {
  // Indexed quads share the folded edge. Batch by area, texture and shadow cost.
  const pine = cutout(spruce),
    grass = cutout(meadow),
    cells = new Map();
  // Sink individual clumps before hiding their whole batch at 55 m.
  const prepareGrass = grass.onBeforeCompile;
  grass.customProgramCacheKey = () => "meadow-distance";
  grass.onBeforeCompile = (shader, renderer) => {
    prepareGrass(shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      transformed.y -= 1.6*smoothstep(35.,54.,distance(cameraPosition,position));
    `,
    );
  };
  function batch(x, z, material, shadow) {
    // Grass is hidden batch by batch at a short distance, trees never are.
    const size = material === pine ? 44 : 28;
    const key = [
      Math.floor(x / size),
      Math.floor(z / size),
      material.id,
      shadow,
    ].join();
    if (!cells.has(key))
      cells.set(key, {
        position: [],
        color: [],
        uv: [],
        normal: [],
        indices: [],
        material,
        shadow,
      });
    return cells.get(key);
  }
  function branches(x, z, height, phase, detailed, base = 0) {
    const cell = batch(x, z, pine, detailed);
    const tiers = detailed ? 12 : 8,
      count = detailed ? 8 : 6;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      for (let j = 0; j < count; j++) {
        const a =
          (j * 6.283) / count + i * 2.4 + phase + 0.14 * Math.sin(i + j * 3.1);
        const cos = Math.cos(a),
          sin = Math.sin(a);
        const len =
          height * (0.248 - 0.223 * t) * (1 + 0.22 * Math.sin(7 * a + i));
        const y = height * (0.39 + 0.61 * t + 0.018 * Math.sin(5 * a));
        const dip = height * (0.14 - 0.18 * t + 0.042 * Math.cos(a * 4));
        const light =
          (0.49 + 0.67 * t + 0.13 * Math.cos(a * 3 + phase)) *
          (0.92 + 0.19 * Math.cos(phase));
        const start = cell.position.length / 3;
        for (const s of [-1, 0, 1]) {
          for (const f of [0, 1]) {
            const w = s * len * (0.68 - 0.24 * f);
            const reach = f * len;
            cell.position.push(
              x + cos * reach - sin * w,
              base + y - f * dip - Math.abs(w) * 0.61,
              z + sin * reach + cos * w,
            );
            cell.uv.push(f, (s + 1) * 0.5);
            const k = light * (f ? 1.39 : 0.41);
            cell.color.push(
              k * 0.69,
              k * 0.94,
              k * (1.09 + 0.26 * Math.cos(phase)),
            );
            cell.normal.push(
              cos * 0.82 - sin * s * 0.42,
              0.63,
              sin * 0.82 + cos * s * 0.42,
            );
          }
          if (s < 1) {
            const k = start + (s + 1) * 2;
            cell.indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
          }
        }
      }
    }
  }
  function tuft(x, z, h, phase, flowers = false) {
    const cell = batch(x, z, grass, false);
    const tint = 0.61 + 0.18 * Math.cos(phase * 7);
    for (let j = 0; j < 3; j++) {
      const a = phase + j * 2.094,
        u = Math.cos(a),
        v = Math.sin(a);
      const start = cell.position.length / 3;
      for (const s of [-1, 1])
        for (const f of [0, 1]) {
          const w = s * h * (0.58 + 0.27 * f);
          const offset = h * (0.16 + 0.27 * f);
          cell.position.push(
            x + u * w - v * offset,
            elevation(x + u * w - v * offset, z + v * w + u * offset) + f * h - 0.036,
            z + v * w + u * offset,
          );
          const tile = flowers && j !== 1 ? 1 : 0;
          cell.uv.push(tile * 0.5 + (s < 0 ? 0.003 : 0.497), f);
          const k = f ? tint * 1.28 : tint * 1.07;
          cell.color.push(k, k, k);
          cell.normal.push(-v * 0.38, 1, u * 0.38);
        }
      const k = start;
      cell.indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  function build() {
    const patches = [];
    for (const cell of cells.values()) {
      const geo = new T.BufferGeometry();
      for (const name of ["position", "color", "normal", "uv"])
        geo.setAttribute(
          name,
          new T.Float32BufferAttribute(cell[name], name === "uv" ? 2 : 3),
        );
      geo.setIndex(cell.indices);
      const leaves = new T.Mesh(geo, cell.material);
      leaves.receiveShadow = true;
      leaves.castShadow = cell.shadow;
      leaves.matrixAutoUpdate = false;
      if (cell.material === grass) {
        geo.computeBoundingSphere();
        patches.push(leaves);
      }
      scene.add(leaves);
    }
    cells.clear();
    return (camera) => {
      for (const patch of patches) {
        const { center, radius } = patch.geometry.boundingSphere;
        patch.visible =
          center.distanceToSquared(camera.position) < (55 + radius) ** 2;
      }
    };
  }
  return { branches, tuft, build };
}
