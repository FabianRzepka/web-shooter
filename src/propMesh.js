import * as T from "three";
import { mesh } from "./art.js";
import { patterns, skinTile } from "./skins.js";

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
// Matte Black also dulls the bare hardware, more so with every painted zone.
const matteColor = `
        float lens = step(diffuseColor.r*1.6, diffuseColor.b) * step(.05, diffuseColor.b);
        float dull = mix(hardware * (1. - lens) * dot(zones, vec4(.25)), 1., step(.5,painted));
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(min(dot(diffuseColor.rgb, vec3(.33)) * .34, .028)), dull), paint, step(.5,painted));`;
const matteLight = [
  ["#include <roughnessmap_fragment>", "\n roughnessFactor = mix(roughnessFactor, .94, dull);"],
  ["#include <metalnessmap_fragment>", "\n metalnessFactor *= 1. - .9*dull;"],
];
// Amber Fade: the handguard runs from deep to light amber. The rest of the
// weapon is dark grey with a few small amber parts.
const guardSpan = [
  [-0.243, -0.583],
  [0.06, -0.268],
  [-0.29, -0.795],
  [-0.242, -0.478],
  [-0.243, -0.467],
];
const fadeColor = `
        float along = clamp((guardSpan.x - localPos.z) / (guardSpan.x - guardSpan.y), 0., 1.);
        float fade = clamp(.72*along + .28*smoothstep(-.05, .075, localPos.y), 0., 1.);
        vec3 amber = mix(mix(amberDeep, amberMid, smoothstep(0.,.55,fade)), amberLight, smoothstep(.5,1.,fade));
        float front = step(.5,guard) * step(localPos.z, guardSpan.x + .004);
        paint = mix(bodyColor, amber, front);
        float satin = front * step(.5,painted);
        diffuseColor.rgb = mix(diffuseColor.rgb, paint * (.9 + .3*tone), step(.5,painted));
        float near = step(-.245,localPos.z) * step(localPos.z,.095) * step(-.09,localPos.y) * step(localPos.y,.085);
        near *= max(step(localPos.y,.046), max(step(.04,abs(localPos.x)), max(step(localPos.z,-.225), step(.06,localPos.z))));
        near *= max(step(-.04,localPos.y), step(-.137,localPos.z));
        diffuseColor.rgb = mix(diffuseColor.rgb, amberMid, near * zones.z * step(.5,hardware) * step(.05,vColor.g));
        float butt = step(.3,localPos.z) * zones.x * step(.5,hardware) * step(.05,vColor.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, amberMid, butt);`;
const fadeLight = [
  ["#include <roughnessmap_fragment>", "\n roughnessFactor = mix(roughnessFactor, .4, satin);"],
  ["#include <metalnessmap_fragment>", "\n metalnessFactor = mix(metalnessFactor, .38, satin);"],
];
// Frost Circuit: smoked shell with fine lines, ice blue furniture and a row of
// white blocks. Each block frames one handguard slot: start and pitch along
// the barrel, then the same for the upper handguard.
const blockRow = [
  [0.2611, 0.0774, 0.2611, 0.0774],
  [0.075, 0.03, 0.075, 0.03],
  [0.335, 0.088, 0.335, 0.088],
  [0.252, 0.072, 0.271, 0.056],
  [0.2585, 0.066, 0.2585, 0.066],
];
// Heights where the handguard walls meet the slopes: Spark, Kite (none), Ridge,
// K7, Honey Badger.
const seamRows = [
  [-0.006, 0.042],
  [9, 9],
  [0.018, 0.069],
  [0.016, 0.06],
  [-0.006, 0.042],
];
const frostColor = `
        float upper = step(.042, localPos.y);
        float cellAt = (-localPos.z - mix(blockRow.x, blockRow.z, upper)) / mix(blockRow.y, blockRow.w, upper);
        float gap = abs(fract(cellAt + .5) - .5) * mix(blockRow.y, blockRow.w, upper);
        float soft = fwidth(localPos.z) + .0004;
        vec3 block = vec3(.66,.72,.74);
        // True slope of the face: blended normals smear over long triangles.
        vec3 facet = cross(dFdx(localPos), dFdy(localPos));
        float slope = abs(facet.y) / max(length(facet), 1e-12) * sign(faceUp);
        float wall = 1. - smoothstep(.30,.42, abs(slope));
        float front = step(.5,guard);
        vec3 smoke = paint;
        vec3 rail = mix(smoke, mint * .84, smoothstep(.30,.42,slope));
        // A dark seam keeps the white blocks apart from the blue slopes.
        float toSeam = min(abs(localPos.y - seamRow.x), abs(localPos.y - seamRow.y));
        float seam = 1. - smoothstep(.0011, .0011 + fwidth(localPos.y) + .0002, toSeam);
        float blocks = wall * smoothstep(.0022 - soft, .0022 + soft, gap) * mix(1., step(localPos.z, -.075), pistol);
        rail = mix(rail, block, blocks);
        rail = mix(rail, smoke * .6, seam);
        rail = mix(rail, mint, pistol * step(-.075, localPos.z));
        float rear = step(.13, localPos.z);
        float wedge = rear * step(wedgeLow, localPos.y) * smoothstep(-soft, soft, .021 - abs(localPos.z - .222 - .75*localPos.y));
        float line = rear * step(wedgeLow, localPos.y) * smoothstep(-soft, soft, .0012 - abs(localPos.z - .222 - .75*localPos.y + .029));
        vec3 furniture = mix(mix(mint, warm, wedge * (1. - pistol)), smoke, line * (1. - pistol));
        paint = mix(smoke, rail, front);
        paint = mix(paint, furniture, step(.5, butt));
        paint = mix(paint, mint, pistol * step(.5, magPart));
        float on = step(.5,painted);
        float glassy = on * (1. - smoothstep(.1, .35, paint.g));
        // Chamfers light up like the rim of clear plastic.
        float bend = length(fwidth(vNormal)) / max(length(fwidth(localPos)), 1e-5);
        paint = mix(paint, lineColor, .75 * glassy * smoothstep(90., 190., bend));
        diffuseColor.rgb = mix(diffuseColor.rgb, paint * (.94 + .2*tone), on);
        float near = step(-.245,localPos.z) * step(localPos.z,.095) * step(-.09,localPos.y) * step(localPos.y,.106);
        near *= max(step(-.04,localPos.y), step(-.137,localPos.z));
        // Ribs of the black pistol grips.
        float ribs = step(.02,abs(localPos.x)) * step(localPos.y,-.055) * step(-.045,localPos.z) * step(localPos.z,.085) * step(.025,vColor.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, mint * .92, ribs * zones.x * step(.5,hardware));
        diffuseColor.rgb = mix(diffuseColor.rgb, mint * .92, max(near * zones.z, rear * zones.x) * step(.5,hardware) * step(.05,vColor.g));`;
const frostLight = [
  ["#include <roughnessmap_fragment>", "\n roughnessFactor = mix(roughnessFactor, .24, glassy);"],
  ["#include <metalnessmap_fragment>", "\n metalnessFactor = mix(metalnessFactor, .05, on);"],
];
const finishes = new Map();
export function weaponFinish({ name, mask }, variant = 0) {
  const tile = skinTile(name);
  if (!tile) return coat;
  const amber = name === "Amber Fade";
  const frost = name === "Frost Circuit";
  const key = name + mask + (amber || frost ? "-" + variant : "");
  if (!finishes.has(key)) {
    const material = coat.clone();
    const matte = name === "Matte Black";
    // The hook source is the same for every skin, so name the shader variant.
    material.customProgramCacheKey = () =>
      "skin" + (matte ? "Matte" : amber ? "Amber" : frost ? "Frost" : "");
    material.onBeforeCompile = (shader) => {
      coat.onBeforeCompile(shader);
      shader.uniforms.skinMap = { value: tile };
      shader.uniforms.zones = {
        value: new T.Vector4(
          ...[1, 2, 4, 8].map((bit) => Number(Boolean(mask & bit))),
        ),
      };
      shader.vertexShader =
        "attribute vec4 paintZone; uniform vec4 zones; varying float painted; varying float guard; varying float hardware;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n painted = dot(paintZone,zones); guard = paintZone.y; hardware = 1. - dot(paintZone,vec4(1.));",
        );
      shader.fragmentShader =
        "uniform sampler2D skinMap; uniform vec4 zones; uniform vec2 guardSpan; uniform vec3 bodyColor; uniform vec3 amberDeep; uniform vec3 amberMid; uniform vec3 amberLight; varying float painted; varying float guard; varying float hardware;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec2 paintUV = vec2(localPos.z + .68*localPos.x, localPos.y + .47*localPos.x);
        vec3 paint = texture2D(skinMap, paintUV * 2.25).rgb;
        float tone = diffuseColor.g;
        ${matte ? matteColor : amber ? fadeColor : frost ? frostColor : "diffuseColor.rgb = mix(diffuseColor.rgb, paint * (.86 + .38*tone), step(.5,painted));"}`,
        );
      if (frost) {
        shader.uniforms.blockRow = { value: new T.Vector4(...blockRow[variant]) };
        shader.uniforms.seamRow = { value: new T.Vector2(...seamRows[variant]) };
        shader.uniforms.wedgeLow = { value: variant === 0 || variant === 4 ? -0.004 : -1 };
        shader.uniforms.pistol = { value: Number(variant === 1) };
        ["lineColor", "warm", "mint"].forEach((key, i) => {
          shader.uniforms[key] = { value: new T.Color(patterns[name][i + 1]) };
        });
        const shared = "varying float faceUp; varying float butt; varying float magPart;\n";
        shader.vertexShader = shared + shader.vertexShader.replace(
          " painted = dot", " faceUp = normal.y; butt = paintZone.x; magPart = paintZone.w; painted = dot",
        );
        shader.fragmentShader =
          shared +
          "uniform vec4 blockRow; uniform vec2 seamRow; uniform float wedgeLow; uniform float pistol; uniform vec3 lineColor; uniform vec3 warm; uniform vec3 mint;\n" +
          shader.fragmentShader.replace(
            " outgoingLight+=", " outgoingLight += glassy * vec3(.20,.24,.25) * edge;\n outgoingLight+=",
          );
        for (const [chunk, code] of frostLight)
          shader.fragmentShader = shader.fragmentShader.replace(chunk, chunk + code);
      }
      if (amber) {
        shader.uniforms.guardSpan = { value: new T.Vector2(...guardSpan[variant]) };
        ["bodyColor", "amberDeep", "amberMid", "amberLight"].forEach((key, i) => {
          shader.uniforms[key] = { value: new T.Color(patterns[name][i]) };
        });
        for (const [chunk, code] of fadeLight)
          shader.fragmentShader = shader.fragmentShader.replace(chunk, chunk + code);
      }
      if (matte) {
        for (const [chunk, code] of matteLight)
          shader.fragmentShader = shader.fragmentShader.replace(chunk, chunk + code);
        shader.fragmentShader = shader.fragmentShader.replace(
          " outgoingLight+=vec3(.057,.07,.092)*edge+vec3(.028,.03,.032)*lightBand;",
          " outgoingLight+=(vec3(.057,.07,.092)*edge+vec3(.028,.03,.032)*lightBand)*(1.-.8*dull);",
        );
      }
    };
    finishes.set(key, material);
  }
  return finishes.get(key);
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
const dots = {};
const windowGeo = new T.CircleGeometry(0.045, 32);
const pointGeo = new T.SphereGeometry(0.0065, 12, 8);
export function reflex(parent, color = 0xff3215) {
  const dot = (dots[color] ??= new T.MeshBasicMaterial({ color }));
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
