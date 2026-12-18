import * as T from "three";
import props from "./props.json";
import { mesh } from "./art.js";
import { skinTile, paintChannel } from "./skins.js";

// Shared Blender assets. Positions and normals use signed 16/8 bit values.
const palette = props.colors.map((hex) => new T.Color("#" + hex));
const grain = new Uint8Array(256 * 256);
let seed = 123;
for (let i = 0; i < grain.length; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  grain[i] = 185 + (seed % 66);
}
for (let i = 0; i < 120; i++) {
  const start = (i * 1297) % grain.length;
  for (let j = 0; j < i % 32; j++)
    grain[start + j + 256 * Math.floor(j * 0.23)] = i % 2 ? 124 : 255;
}
const finish = new T.DataTexture(grain, 256, 256, T.RedFormat);
finish.wrapS = finish.wrapT = T.RepeatWrapping;
finish.generateMipmaps = true;
finish.minFilter = T.LinearMipmapLinearFilter;
finish.magFilter = T.LinearFilter;
finish.needsUpdate = true;
export const coat = new T.MeshStandardMaterial({
  vertexColors: true,
  metalness: 0.21,
  roughness: 0.51,
});
coat.onBeforeCompile = (shader) => {
  shader.uniforms.finish = { value: finish };
  shader.vertexShader =
    "varying vec3 localPos;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n localPos=position;",
    );
  shader.fragmentShader =
    "uniform sampler2D finish;varying vec3 localPos;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\n float grain=texture2D(finish,vec2(localPos.z+.58*localPos.x,localPos.y+.26*localPos.x)*2.1).r; diffuseColor.rgb*=.49+.59*grain;",
    );
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
 vec3 eyeDir=normalize(vViewPosition);
 float edge=pow(1.-clamp(dot(normal,eyeDir),0.,1.),3.);
 float lightBand=smoothstep(.43,.64,reflect(-eyeDir,normal).y);
 outgoingLight+=vec3(.057,.07,.092)*edge+vec3(.028,.03,.032)*lightBand;
 #include <opaque_fragment>`,
  );
};
const finishes = new Map();
export function weaponFinish({ name, mask }) {
  const tile = skinTile(name);
  if (!tile) return coat;
  const key = name + mask;
  if (!finishes.has(key)) {
    const material = coat.clone();
    material.onBeforeCompile = (shader) => {
      coat.onBeforeCompile(shader);
      shader.uniforms.skinMap = { value: tile };
      shader.uniforms.zones = {
        value: new T.Vector4(
          ...[1, 2, 4, 8].map((bit) => Number(Boolean(mask & bit))),
        ),
      };
      shader.vertexShader =
        "attribute vec4 paintZone; uniform vec4 zones; varying float painted;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n painted = dot(paintZone,zones);",
        );
      shader.fragmentShader =
        "uniform sampler2D skinMap; varying float painted;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec2 paintUV = vec2(localPos.z + .68*localPos.x, localPos.y + .47*localPos.x);
        vec3 paint = texture2D(skinMap, paintUV * 2.25).rgb;
        float tone = diffuseColor.g;
        diffuseColor.rgb = mix(diffuseColor.rgb, paint * (.86 + .38*tone), step(.5,painted));`,
        );
    };
    finishes.set(key, material);
  }
  return finishes.get(key);
}

const cache = new Map();
export function prop(parent, id, part) {
  const stream = props.streams[id][part];
  if (!cache.has(stream)) {
    const [count, data] = stream;
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    const zones = new Uint8Array(count * 4);
    const p = [],
      n = [],
      c = [];
    for (let i = 0; i < count * 10; i += 10) {
      for (let j = 0; j < 3; j++) {
        p.push(view.getInt16(i + 2 * j, true) / 20000);
        n.push(view.getInt8(i + 6 + j) / 127);
      }
      const col = palette[bytes[i + 9]];
      const channel = paintChannel(id, part, bytes[i + 9], -p.at(-1), p.at(-2));
      if (channel >= 0) zones[4 * (i / 10) + channel] = 1;
      const k =
        0.96 +
        0.16 * n[n.length - 2] +
        0.09 * Math.sin(p[p.length - 1] * 23 + p[p.length - 2] * 12);
      c.push(col.r * k, col.g * k, col.b * k);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("paintZone", new T.BufferAttribute(zones, 4));
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    // Blender's forward axis is reflected in the game coordinate system.
    const indices = new Uint16Array(bytes.buffer, count * 10);
    for (let j = 0; j < indices.length; j += 3)
      [indices[j], indices[j + 2]] = [indices[j + 2], indices[j]];
    geo.setIndex(new T.BufferAttribute(indices, 1));
    cache.set(stream, geo);
  }
  return mesh(parent, cache.get(stream), coat, 0, 0, 0);
}

const glass = new T.MeshStandardMaterial({
  color: 0x1dbaff,
  emissive: 0x055c8c,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
  roughness: 0.16,
  metalness: 0.27,
  side: T.DoubleSide,
});
const dot = new T.MeshBasicMaterial({ color: 0xff3215 });
const windowGeo = new T.CircleGeometry(0.045, 32);
const pointGeo = new T.SphereGeometry(0.0065, 12, 8);
export function reflex(parent) {
  for (const [z, r] of [
    [-0.081, 0.006],
    [-0.15, 0.006],
    [-0.095, 0.003],
  ]) {
    mesh(
      parent,
      new T.TorusGeometry(0.051, r, 8, 32),
      z === -0.095 ? 0x696460 : 0x1b2029,
      0,
      0.171,
      z,
    );
  }
  const rim = mesh(
    parent,
    new T.CylinderGeometry(0.051, 0.051, 0.07, 32, 1, true),
    0x262a31,
    0,
    0.171,
    -0.112,
  );
  rim.rotation.x = Math.PI / 2;
  mesh(parent, windowGeo, glass, 0, 0.171, -0.085).castShadow = false;
  mesh(parent, pointGeo, dot, 0, 0.171, -0.08).castShadow = false;
}
