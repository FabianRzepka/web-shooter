import * as T from "three";
import { mesh } from "./art.js";

// Tileable cloud density, generated once and sampled on the sky dome.
export function cloudTexture() {
  const canvas = document.createElement("canvas");
  const n = 512;
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d"),
    im = ctx.createImageData(n, n);
  const values = new Float32Array(n * n);
  let seed = 812;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let k = 4; k <= 256; k *= 2) {
    const grid = Float32Array.from({ length: k * k }, noise);
    const scale = k / n,
      amp = Math.pow(4 / k, 0.56);
    for (let y = 0; y < n; y++) {
      const a = (y * scale) | 0,
        b = (a + 1) % k;
      let v = y * scale - a;
      v = v * v * (3 - 2 * v);
      for (let x = 0; x < n; x++) {
        const i = (x * scale) | 0,
          j = (i + 1) % k;
        let u = x * scale - i;
        u = u * u * (3 - 2 * u);
        const low = grid[a * k + i] * (1 - u) + grid[a * k + j] * u;
        const high = grid[b * k + i] * (1 - u) + grid[b * k + j] * u;
        values[y * n + x] += amp * (low * (1 - v) + v * high - 0.5);
      }
    }
  }
  for (let i = 0; i < values.length; i++) {
    im.data[4 * i] = 128 + values[i] * 209;
    im.data[4 * i + 1] = 128 + values[(i + 2 + 3 * n) % values.length] * 209;
    im.data[4 * i + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  return texture;
}
export const skyShader = `varying vec3 v;
uniform sampler2D clouds;
void main(){
 vec3 d=normalize(v);
 float h=max(.0,d.y);
 vec3 sun=normalize(vec3(-.395,.315,-.92));
 float glow=max(.0,dot(d,sun));
 vec3 sky=mix(vec3(.94,.78,.55),vec3(.16,.405,.68),smoothstep(.0,.49,h));
 sky=mix(sky,vec3(.045,.157,.37),smoothstep(.36,1.,h));
 vec2 uv=d.xz/(h+.105)*.16+vec2(.31,.77);
 vec2 density=texture2D(clouds,uv).rg*.77+texture2D(clouds,uv*2.35).rg*.23;
 float edge=smoothstep(.35,.68,density.r);
 vec3 cloud=mix(vec3(1.,.945,.84),vec3(.36,.45,.59),smoothstep(.39,.91,density.g));
 cloud+=vec3(.75,.55,.31)*max(.0,density.r-density.g);
 sky=mix(sky,cloud,edge*.92);
 sky+=vec3(1.,.61,.28)*(.32*pow(glow,9.)+.68*pow(glow,54.)+1.85*pow(glow,490.));
 sky=mix(sky,vec3(1.,.96,.79),smoothstep(.9992,.9996,glow));
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
}`;

// A canopy uses a single set of folded, tapered silhouettes per tree.
export function branches(parent, x, z, height, phase, detailed) {
  const verts = [],
    colors = [];
  const tiers = detailed ? 8 : 5,
    count = detailed ? 9 : 6;
  const add = (a, b, c, color, light) => {
    verts.push(...a, ...b, ...c);
    for (const factor of [0.65, light, 1.08])
      colors.push(color.r * factor, color.g * factor, color.b * factor);
  };
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const leaf = new T.Color().setHSL(
      0.405 + 0.019 * Math.cos(phase),
      0.32,
      0.161 + 0.15 * t,
    );
    for (let j = 0; j < count; j++) {
      const a = (j / count) * Math.PI * 2 + i * 2.4 + phase;
      const radius = (0.235 - 0.184 * t) * (1 + 0.27 * Math.sin(a * 7 + i * 2));
      const y = 0.32 + 0.657 * t + 0.021 * Math.sin(a * 5);
      const p = (angle, r, h) => [Math.cos(angle) * r, h, Math.sin(angle) * r];
      const base = p(a, 0.012, y + 0.084),
        tip = p(a, radius, y - 0.097 + 0.052 * t);
      const ridge = p(a, radius * 0.7, y + 0.018);
      for (const s of [-1, 1]) {
        const flank = p(a + s * 0.42, radius * 0.61, y - 0.052);
        add(base, ridge, flank, leaf, 0.92);
        add(ridge, tip, flank, leaf, 1.25);
        if (detailed)
          add(
            base,
            flank,
            p(a + s * 0.25, radius * 0.49, y - 0.086),
            leaf,
            0.69,
          );
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const tree = mesh(parent, geo, leafMaterial, x, 0, z);
  tree.scale.setScalar(height);
  tree.castShadow = detailed;
  tree.receiveShadow = true;
  return tree;
}
const leafMaterial = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});

// Merge foliage in spatial cells while preserving its baked color gradient.
export function forest(scene, trees) {
  const cells = new Map();
  for (const tree of trees) {
    const { x, z } = tree.position;
    const id = [Math.floor(x / 25), Math.floor(z / 25)].join();
    if (!cells.has(id)) cells.set(id, []);
    cells.get(id).push(tree);
  }
  for (const group of cells.values()) {
    const size = group.reduce(
      (n, t) => n + t.geometry.attributes.position.array.length,
      0,
    );
    const positions = new Float32Array(size),
      colors = new Float32Array(size);
    let index = 0;
    for (const tree of group) {
      const attrs = tree.geometry.attributes;
      colors.set(attrs.color.array, index);
      const src = attrs.position.array,
        s = tree.scale.x;
      for (let i = 0; i < src.length; i += 3) {
        positions[index++] = src[i] * s + tree.position.x;
        positions[index++] = src[i + 1] * s;
        positions[index++] = src[i + 2] * s + tree.position.z;
      }
      tree.removeFromParent();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const leaves = mesh(scene, geo, leafMaterial, 0, 0, 0);
    leaves.castShadow = group.some((t) => t.castShadow);
  }
}

// Distant layers use a continuous silhouette to avoid gaps between peaks.
export function ridges(scene) {
  for (let layer = 0; layer < 2; layer++) {
    const vertices = [],
      colors = [];
    const divisions = 460;
    function sample(i, j) {
      const a = (2 * Math.PI * i) / divisions;
      const rough =
        Math.sin(47 * a + layer) * 1.5 +
        Math.sin(91 * a) * 0.69 +
        Math.sin(123 * a + layer * 7) * 0.45;
      const top =
        (layer ? 14 : 22) +
        Math.sin(a * 7 + layer) * 4.7 +
        Math.sin(a * 16 + 1.5 * layer) * 3.2 +
        rough;
      const radius =
        (layer ? 69 : 90) -
        j * 3 +
        1.5 * Math.sin(26 * a + 0.15 * j) +
        0.47 * rough;
      const y =
        top * (1 - j / 5) + Math.sin(62 * a + j * 0.9) * j * 0.12 - j * 0.54;
      return [radius * Math.sin(a), y, radius * Math.cos(a)];
    }
    for (let i = 0; i < divisions; i++)
      for (let j = 0; j < 5; j++) {
        const a = sample(i, j),
          b = sample(i + 1, j),
          c = sample(i, j + 1),
          d = sample(i + 1, j + 1);
        const light =
          0.9 + 0.21 * Math.sin(i * 3.1 + j * 0.31) + 0.17 * Math.sin(i * 0.48);
        for (const v of [a, b, c, c, b, d]) {
          vertices.push(...v);
          const col = new T.Color(layer ? 0x4a615b : 0x495773);
          if (!layer && v[1] > 23 + 2 * Math.cos(i * 0.8)) col.set(0xd8d7ce);
          col.multiplyScalar(light).toArray(colors, colors.length);
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const strip = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    );
    scene.add(strip);
  }
}
