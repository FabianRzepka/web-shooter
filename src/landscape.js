import * as T from "three";
import { finish } from "./surfaces.js";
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
uniform vec3 sunDir, low, mid, top, lit, shade, edge, flare, hazeLow, hazeGlow;
uniform float amount;
void main(){
 vec3 d=normalize(v);
 float h=max(.0,d.y);
 float glow=max(.0,dot(d,sunDir));
 vec3 sky=mix(low,mid,smoothstep(.0,.41,h));
 sky=mix(sky,top,smoothstep(.36,1.,h));
 vec2 uv=d.xz/(h+.105)*.16+vec2(.31,.77);
 vec2 density=texture2D(clouds,uv).rg*.77+texture2D(clouds,uv*2.35).rg*.23;
 float cover=smoothstep(.26,.65,density.r);
 vec3 bright=mix(lit,mix(lit*vec3(.42,.5,.66),lit,.12+.88*glow*glow),amount);
 vec3 cloud=mix(bright,shade,smoothstep(.39,.91,density.g));
 cloud+=edge*max(.0,density.r-density.g);
 sky=mix(sky,cloud,cover*mix(.92,.8,amount));
 // The haze over the ground hides the horizon in the same colour as the map.
 float toward=max(.0,dot(d,sunDir));
 sky=mix(sky,mix(hazeLow,hazeGlow,.45*toward*toward),amount*.9*(1.-smoothstep(.02,.24,h)));
 sky+=flare*(.32*pow(glow,9.)+.68*pow(glow,54.)+1.04*pow(glow,490.));
 // At dusk the sun has no disc, only a soft glow behind the clouds.
 sky=mix(sky,vec3(2.,1.62,1.31),smoothstep(.9992,.9996,glow)*(1.-amount));
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
}`;

// Weathered granite. Shared variants keep the boundary and cover inexpensive.
const rocks = new Map();
export function boulder(parent, x, z, w, h, d, close = false) {
  const variant = Math.floor(Math.abs(13 * x + 29 * z)) % 7;
  const key = variant + (close ? 7 : 0);
  if (!rocks.has(key)) {
    const geo = new T.IcosahedronGeometry(1, close ? 5 : 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i),
        b = pos.getY(i),
        c = pos.getZ(i);
      const r =
        1 +
        0.088 * Math.sin(a * 4 + b * 3 + variant) * Math.cos(c * 4 - b * 2) +
        0.047 *
          Math.sin(7 * c - 5 * a + variant * 3) *
          Math.sin(7 * b + variant);
      const shape = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.83);
      pos.setXYZ(
        i,
        shape(a) * r + 0.085 * b,
        shape(b) * r + 0.11 * a - 0.05 * c,
        shape(c) * r,
      );
    }
    // Blend face and radial normals, retaining the chipped planes.
    const radial = geo.attributes.normal.clone();
    geo.computeVertexNormals();
    const normal = geo.attributes.normal;
    const v = new T.Vector3(),
      n = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(normal, i)
        .lerp(n.fromBufferAttribute(radial, i), 0.74)
        .normalize();
      normal.setXYZ(i, v.x, v.y, v.z);
    }
    rocks.set(key, geo);
  }
  const rock = mesh(
    parent,
    rocks.get(key),
    close ? 0x85817b : 0x78838b,
    x,
    close ? 0.135 : 0,
    z,
  );
  rock.userData.finish = finish.stone;
  rock.scale.set(w, h, d);
  rock.rotation.y = variant * 2.39;
}

// Distant layers use a continuous silhouette to avoid gaps between peaks.
export function ridges(scene) {
  for (let layer = 0; layer < 2; layer++) {
    const vertices = [],
      colors = [];
    const divisions = 1440;
    function sample(i, j) {
      const a = (2 * Math.PI * i) / divisions;
      const rough =
        Math.sin(47 * a + layer) * 1.5 +
        Math.sin(91 * a) * 0.69 +
        Math.sin(123 * a + layer * 7) * 0.45 +
        Math.sin(247 * a) * 0.31 +
        Math.sin(525 * a) * 0.14;
      const top =
        (layer ? 14 : 22) +
        Math.sin(a * 7 + layer) * 4.7 +
        Math.sin(a * 16 + 1.5 * layer) * 3.2 +
        rough;
      const radius =
        (layer ? 180 : 199) /
          Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) -
        j * 3 +
        1.5 * Math.sin(26 * a + 0.15 * j) +
        0.47 * rough;
      const y =
        top * (1 - j / 5) + Math.sin(62 * a + j * 0.9) * j * 0.12 - j * 0.54;
      const x = radius * Math.sin(a),
        z = radius * Math.cos(a);
      return [x, y, z];
    }
    for (let i = 0; i < divisions; i++)
      for (let j = 0; j < 5; j++) {
        const a = sample(i, j),
          b = sample(i + 1, j),
          c = sample(i, j + 1),
          d = sample(i + 1, j + 1);
        for (const v of [a, b, c, c, b, d]) {
          vertices.push(...v);
          const angle = Math.atan2(v[0], v[2]);
          const crease =
            Math.sin(62 * angle + v[1] * 0.23) +
            0.55 * Math.cos(151 * angle - v[1] * 0.32) +
            0.33 * Math.sin(386 * angle + v[1]);
          const light = 0.9 + 0.21 * crease + 0.12 * Math.sin(angle * 22);
          const col = new T.Color(layer ? 0x415750 : 0x455475);
          const snow = T.MathUtils.smoothstep(
            v[1] + 1.9 * crease + 1.6 * Math.cos(33 * angle),
            18,
            23,
          );
          if (!layer) col.lerp(new T.Color(0xf1f1ef), snow);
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
