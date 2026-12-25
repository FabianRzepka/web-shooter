import * as T from "three";
import { mesh } from "./art.js";
import { patterns, skinTile } from "./skins.js";
import { redLimit, redLines } from "./redLines.js";
import { paintMap } from "./paintMaps.js";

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
export const matteRed = 0xe0262c;
// The rings of Matte Black on attachments glow like the lines on the weapon.
export const redRing = new T.MeshStandardMaterial({
  color: matteRed,
  emissive: matteRed,
  emissiveIntensity: 0.42,
  roughness: 0.8,
});
// Matte Black also dulls the bare hardware, more so with every painted zone.
const matteColor = `
        float lens = step(diffuseColor.r*1.6, diffuseColor.b) * step(.05, diffuseColor.b);
        float dull = mix(hardware * (1. - lens) * dot(zones, vec4(.25)), 1., step(.5,painted));
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(min(dot(diffuseColor.rgb, vec3(.33)) * .34, .028)), dull), paint, step(.5,painted));
        // Red lines along the edges of the parts, see redLines.js.
        vec3 flatFace = cross(dFdx(localPos), dFdy(localPos));
        float sideways = step(.35, abs(flatFace.x) / max(length(flatFace), 1e-12));
        vec2 at = localPos.zy;
        float blur = .5 * max(length(dFdx(at)), length(dFdy(at))) + .00015;
        float red = 0., halo = 0.;
        for (int i = 0; i < ${redLimit}; i++) {
          vec2 way = redLine[i].zw - redLine[i].xy;
          float t = clamp(dot(at - redLine[i].xy, way) / max(dot(way, way), 1e-9), 0., 1.);
          float off = length(at - redLine[i].xy - way * t);
          float on = redKind[i].x * max(sideways, redKind[i].y);
          red = max(red, on * (1. - smoothstep(-blur, blur, off - mix(.0009, .0017, redKind[i].y))));
          halo = max(halo, on * exp(-off * 260.));
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, redColor, red);`;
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
// Arctic White and Sunset Tiger also cover the hardware of the receiver and the
// stock. Barrel, sights and the darkest fittings stay black. The first also
// paints the rail and the grip of a rifle, the second keeps both black.
const wrapColor = (white) => `
        float on = step(.5,painted);
        float handle = rifle * step(localPos.y,${white ? "-.04" : "-.055"}) * step(-.045,localPos.z) * step(localPos.z,.13);
        float near = step(-.245,localPos.z) * step(localPos.z,.095) * step(-.09,localPos.y) * step(localPos.y,${white ? ".106" : ".08"});
        near *= max(step(-.04,localPos.y), step(-.137,localPos.z));
        float fittings = max(near * zones.z, step(.13,localPos.z) * zones.x) * step(.05,vColor.g);
        paint = texture2D(skinMap, paintUV * mix(2.25, ${white ? "2.25" : "1.55"}, rifle)).rgb;
        ${
          white
            ? "on = max(on, step(.5,hardware) * max(fittings, handle * zones.x));"
            : `on = max(on, step(.5,hardware) * fittings);
        paint = mix(paint, vec3(.013), handle);`
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, paint * (.88 + .22*tone), on);`;
const wrapLight = [
  ["#include <roughnessmap_fragment>", "\n roughnessFactor = mix(roughnessFactor, .66, on);"],
  ["#include <metalnessmap_fragment>", "\n metalnessFactor = mix(metalnessFactor, .03, on);"],
];
// Gold Prestige: polished gold handguard and grip panels, gold rings on the
// magazine and the muzzle, engraved black everywhere else.
const magLow = [-0.262, -0.2168, -0.16, -0.272, -0.292];
const muzzleRing = [-0.885, -0.279, -1.03, -0.78, -0.6];
const goldColor = `
        float front = step(.5,guard) * step(localPos.z, goldFrom);
        float on = step(.5,painted);
        // Finer than the camouflage, and only on the larger faces.
        paint = texture2D(skinMap, paintUV * 3.1).rgb;
        // Side panels of the pistol grip, inside a black rim.
        float grip = step(gripSide, abs(localPos.x)) * step(localPos.y,-.06) * step(-.19,localPos.y);
        grip *= smoothstep(-.034,-.031,localPos.z - .28*(-.06-localPos.y)) * (1.-smoothstep(.034,.037,localPos.z - .28*(-.06-localPos.y)));
        grip *= zones.x * (1.-magPart);
        float base = magPart * step(magEnd + .008, localPos.y) * (1.-step(magEnd + .024, localPos.y));
        float ring = hardware * zones.y * (1.-smoothstep(.0045,.0055,abs(localPos.z - ringAt)));
        float gold = clamp(max(max(front*on, grip), max(base, ring)), 0., 1.);
        float cut = smoothstep(.02,.12,paint.r) * on * (1.-gold);
        // Tan and brown hardware turns black as well.
        float warmth = smoothstep(1.15,1.5,vColor.r/max(vColor.b,.001));
        float dark = max(on, hardware * dot(zones,vec4(.25)) * max(warmth, .6*step(.03,vColor.g)));
        vec3 body = mix(diffuseColor.rgb, bodyColor * (.75 + .9*tone), dark);
        diffuseColor.rgb = mix(mix(body, amberDeep, cut), amberMid * (.92 + .16*tone), gold);
        float shine = max(gold, cut * .7);`;
const goldLight = [
  ["#include <roughnessmap_fragment>", "\n roughnessFactor = mix(roughnessFactor, .27, shine);"],
  ["#include <metalnessmap_fragment>", "\n metalnessFactor = mix(metalnessFactor, .62, shine);"],
];
// A drawing made for one gun. Its mask holds the cover of the paint, clear
// areas keep the original finish, and the metal.
const drawnColor = `
        vec3 drawn = texture2D(paintColor, drawnAt).rgb;
        vec2 cover = texture2D(paintMask, drawnAt).rg;
        cover.r *= max(step(.5,painted), step(.5,hardware) * zones.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, drawn * (.86 + .16*grain), cover.r);
        float shine = cover.r * cover.g;`;
const drawnLight = [
  ["#include <roughnessmap_fragment>", "\n roughnessFactor = mix(roughnessFactor, .27, shine);"],
  ["#include <metalnessmap_fragment>", "\n metalnessFactor = mix(metalnessFactor, .62, shine);"],
];
// A soft studio reflection, as the scenes have no environment map.
const polish = (base, bright) => ` vec3 bounce=reflect(-eyeDir,normal);
 float sky=smoothstep(-.25,.55,bounce.y), strip=smoothstep(.12,.2,bounce.y)*(1.-smoothstep(.34,.5,bounce.y));
 float glint=smoothstep(.72,.95,bounce.y)+.8*strip+.5*smoothstep(.55,.9,abs(bounce.x));
 outgoingLight *= 1.-shine*.55*(1.-sky);
 outgoingLight += shine * (${base}*.16*sky + ${bright}*(.26*glint+.2*edge));
 outgoingLight+=`;
function drawnFinish(maps, mask) {
  const material = coat.clone();
  material.customProgramCacheKey = () => "skinDrawn";
  material.onBeforeCompile = (shader) => {
    coat.onBeforeCompile(shader);
    shader.uniforms.paintColor = { value: maps.color };
    shader.uniforms.paintMask = { value: maps.mask };
    shader.uniforms.zones = { value: zoneVector(mask) };
    const shared =
      "uniform vec4 zones; varying float painted; varying float hardware; varying vec2 drawnAt;\n";
    shader.vertexShader =
      "attribute vec4 paintZone; attribute vec2 paintUV;\n" +
      shared +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n painted = dot(paintZone,zones); hardware = 1. - dot(paintZone,vec4(1.)); drawnAt = paintUV;",
      );
    shader.fragmentShader =
      "uniform sampler2D paintColor; uniform sampler2D paintMask;\n" +
      shared +
      shader.fragmentShader
        .replace(" diffuseColor.rgb*=.49+.59*grain;", (code) => code + drawnColor)
        .replace(" outgoingLight+=", polish("drawn", "min(drawn*1.4+.04,vec3(1.))"));
    for (const [chunk, code] of drawnLight)
      shader.fragmentShader = shader.fragmentShader.replace(chunk, chunk + code);
  };
  return material;
}
const zoneVector = (mask) =>
  new T.Vector4(...[1, 2, 4, 8].map((bit) => Number(Boolean(mask & bit))));
const finishes = new Map();
export function weaponFinish({ name, mask }, variant = 0) {
  const tile = skinTile(name);
  if (!tile) return coat;
  const maps = paintMap(name, variant);
  if (maps) {
    const key = name + mask + "-drawn" + variant;
    if (!finishes.has(key)) finishes.set(key, drawnFinish(maps, mask));
    return finishes.get(key);
  }
  const matte = name === "Matte Black";
  const amber = name === "Amber Fade";
  const frost = name === "Frost Circuit";
  const gilded = name === "Gold Prestige";
  const arctic = name === "Arctic White";
  const striped = name === "Sunset Tiger";
  const key = name + mask + (matte || amber || frost || gilded || arctic || striped ? "-" + variant : "");
  if (!finishes.has(key)) {
    const material = coat.clone();
    // The hook source is the same for every skin, so name the shader variant.
    material.customProgramCacheKey = () =>
      "skin" + (matte ? "Matte" : amber ? "Amber" : frost ? "Frost" : gilded ? "Gold" : arctic ? "Arctic" : striped ? "Striped" : "");
    material.onBeforeCompile = (shader) => {
      coat.onBeforeCompile(shader);
      shader.uniforms.skinMap = { value: tile };
      shader.uniforms.zones = {
        value: zoneVector(mask),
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
        ${matte ? matteColor : amber ? fadeColor : frost ? frostColor : gilded ? goldColor : arctic || striped ? wrapColor(arctic) : "diffuseColor.rgb = mix(diffuseColor.rgb, paint * (.86 + .38*tone), step(.5,painted));"}`,
        );
      if (arctic || striped) {
        shader.uniforms.rifle = { value: Number(variant !== 1) };
        shader.fragmentShader = "uniform float rifle;\n" + shader.fragmentShader;
        for (const [chunk, code] of wrapLight)
          shader.fragmentShader = shader.fragmentShader.replace(chunk, chunk + code);
      }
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
      if (gilded) {
        shader.uniforms.gripSide = { value: [0.0165, 0.0235, 0.0165, 0.0195, 0.0195][variant] };
        // The pistol only has a gold rail under the muzzle.
        shader.uniforms.goldFrom = {
          value: variant === 1 ? -0.13 : guardSpan[variant][0] + 0.004,
        };
        shader.uniforms.magEnd = { value: magLow[variant] };
        shader.uniforms.ringAt = { value: muzzleRing[variant] };
        shader.vertexShader =
          "varying float magPart;\n" +
          shader.vertexShader.replace(
            " painted = dot",
            " magPart = paintZone.w; painted = dot",
          );
        shader.fragmentShader =
          "varying float magPart; uniform float goldFrom; uniform float gripSide; uniform float magEnd; uniform float ringAt;\n" +
          shader.fragmentShader.replace(
            " outgoingLight+=",
            polish("amberMid", "amberLight"),
          );
      }
      if (amber || gilded) {
        shader.uniforms.guardSpan = { value: new T.Vector2(...guardSpan[variant]) };
        ["bodyColor", "amberDeep", "amberMid", "amberLight"].forEach((key, i) => {
          shader.uniforms[key] = { value: new T.Color(patterns[name][i]) };
        });
        for (const [chunk, code] of gilded ? goldLight : fadeLight)
          shader.fragmentShader = shader.fragmentShader.replace(chunk, chunk + code);
      }
      if (matte) {
        const lines = Array.from({ length: redLimit }, (_, i) => redLines[variant][i]);
        shader.uniforms.redLine = {
          value: lines.map((x) => new T.Vector4(...(x ? [...x.from, ...x.to] : [9, 9, 9, 9]))),
        };
        // Shown with the zone it belongs to, and whether it is a ring.
        shader.uniforms.redKind = {
          value: lines.map((x) => new T.Vector2(x && mask & (1 << x.zone) ? 1 : 0, x?.ring ?? 0)),
        };
        shader.uniforms.redColor = { value: new T.Color(matteRed) };
        shader.fragmentShader =
          `uniform vec4 redLine[${redLimit}]; uniform vec2 redKind[${redLimit}]; uniform vec3 redColor;\n` +
          shader.fragmentShader;
        for (const [chunk, code] of matteLight)
          shader.fragmentShader = shader.fragmentShader.replace(chunk, chunk + code);
        shader.fragmentShader = shader.fragmentShader.replace(
          " outgoingLight+=vec3(.057,.07,.092)*edge+vec3(.028,.03,.032)*lightBand;",
          " outgoingLight+=(vec3(.057,.07,.092)*edge+vec3(.028,.03,.032)*lightBand)*(1.-.8*dull);\n outgoingLight+=redColor*(.42*red+.035*halo);",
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
