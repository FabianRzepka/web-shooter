import { scenery, camouflage } from "./surfaces.js";
import { indexOperator } from "./operatorBuffers.js";
import * as T from "three";
import maskPrintsUrl from "./assets/mask-prints.webp";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const V = T.Vector3,
  pi = Math.PI;
const materials = new Map();
export function mat(color) {
  if (typeof color === "object") return color;
  if (!materials.has(color))
    materials.set(color, new T.MeshLambertMaterial({ color }));
  return materials.get(color);
}
export const flat = (color) => new T.MeshBasicMaterial({ color });
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.userData.simple = parent.userData.simple;
  g.userData.tailored = parent.userData.tailored;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function mesh(p, geo, c, x, y, z) {
  const m = new T.Mesh(geo, mat(c));
  p.add(m);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const orb = new T.SphereGeometry(1, 24, 16);
const cube = new T.BoxGeometry(),
  stone = [new T.DodecahedronGeometry(1), new T.IcosahedronGeometry(1, 1)];
export function box(p, c, x, y, z, w, h, d, r = 0) {
  // Tiny bevels have subpixel coverage in the game camera.
  if (
    (p.userData.simple && r < 0.016) ||
    (r <= 0.007 && Math.min(w, h, d) < 0.03)
  )
    r = 0;
  const m = mesh(
    p,
    r ? new RoundedBoxGeometry(w, h, d, p.userData.tailored ? 3 : 1, r) : cube,
    c,
    x,
    y,
    z,
  );
  if (!r) m.scale.set(w, h, d);
  return m;
}
export function ball(p, c, x, y, z, w, h = w, d = w, detail = 0) {
  const m = mesh(p, p.userData.tailored ? orb : stone[detail], c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const cones = new Map();
export function cyl(p, c, x, y, z, r, b, h, n = 10) {
  if (p.userData.tailored) n = Math.max(n, 24);
  else if (!p.userData.simple && n >= 8 && b > 0.095) n = Math.max(n, 16);
  if (r === 0 || r === b) {
    const id = r === 0 ? n : -n;
    if (!cones.has(id))
      cones.set(id, new T.CylinderGeometry(r === 0 ? 0 : 1, 1, 1, n));
    const m = mesh(p, cones.get(id), c, x, y, z);
    m.scale.set(b, h, b);
    return m;
  }
  return mesh(p, new T.CylinderGeometry(r, b, h, n), c, x, y, z);
}
export function rod(p, c, a, b, r, r2 = r, n = 8) {
  const dir = new V(...b).sub(new V(...a));
  const m = cyl(p, c, ...a, r2, r, dir.length(), n);
  m.position.addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new V(0, 1, 0), dir.normalize());
  return m;
}
// Mipmapped detail maps use local coordinates so the weave moves with each joint.
function detailMap() {
  const n = 256,
    pixels = new Uint8Array(n * n * 4);
  let seed = 391;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = seed / 4294967296;
      const u = (x * 2 * Math.PI) / n,
        v = (y * 2 * Math.PI) / n;
      const fleck =
        Math.sin(6 * u + 2 * Math.cos(v * 3)) +
        Math.cos(5 * v + Math.sin(4 * u));
      const thread =
        Math.cos(64 * u + 0.85 * Math.sin(32 * v)) *
        Math.cos(64 * v + 0.4 * Math.sin(32 * u));
      const level =
        215 + 22 * thread + 4 * fleck + 9 * grain + 5 * Math.sin(32 * (u - v));
      pixels.set([level, level, level, 255], 4 * (x + y * n));
    }
  const map = new T.DataTexture(pixels, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}
const weaveMap = detailMap();
export const fabric = new T.MeshStandardMaterial({
  vertexColors: true,
  map: weaveMap,
  bumpMap: weaveMap,
  bumpScale: 0.0026,
  roughness: 0.8,
});
// Soft cool rim keeps the character readable against shaded scenery. It is
// twice as strong in the dusk of a raid, see mood.js.
fabric.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    "float rim = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);\n#ifdef USE_FOG\nrim *= 1.+haze.amount;\n#endif\noutgoingLight += vec3(.059,.088,.106)*rim;\n#include <opaque_fragment>",
  );
  printCamo(shader);
};
// Player camo: blotches of a second color from two octaves of value noise
// over the garment UVs. Meshes without the attributes read camoOn = 0.
function printCamo(shader) {
  shader.vertexShader =
    "attribute vec3 camoTint; attribute float camoOn; varying vec3 vCamoTint; varying float vCamoOn;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvCamoTint=camoTint; vCamoOn=camoOn;",
    );
  shader.fragmentShader =
    `varying vec3 vCamoTint; varying float vCamoOn;
    float camoHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float camoNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(camoHash(i),camoHash(i+vec2(1,0)),f.x),mix(camoHash(i+vec2(0,1)),camoHash(i+1.),f.x),f.y);}
    ` +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
    if(vCamoOn>.5){
      // Woodland-style print: warped, horizontally stretched fbm, cut into
      // a mid tone (second color) and thin dark strokes on its edges.
      vec2 q=vMapUv*vec2(4.6,7.2);
      q+=vec2(camoNoise(q*.9+3.7),camoNoise(q*.9+11.3))*1.35;
      float n=.56*camoNoise(q)+.29*camoNoise(q*2.07+5.1)+.15*camoNoise(q*4.3+1.9);
      vec2 r=q*1.6+vec2(17.,4.);
      float m=.6*camoNoise(r)+.4*camoNoise(r*2.3);
      float w=fwidth(n)+.006, wm=fwidth(m)+.006;
      float mid=smoothstep(.56-w,.56+w,n);
      float dark=smoothstep(.62-wm,.62+wm,m)*smoothstep(.49,.53,n);
      vec3 print=mix(vec3(1.),vCamoTint,mid);
      print=mix(print,vCamoTint*.42,dark);
      diffuseColor.rgb*=print;
    }
    `,
    );
}
// Uniform cloth: a dull twill, finer than the shared weave. It scatters light
// instead of reflecting it, its nap catches some at the edges, and the folds are
// baked per vertex. The camo print keeps the unscaled garment UVs.
export const jacketFabric = fabric.clone();
jacketFabric.roughness = 1;
jacketFabric.bumpMap = weaveMap.clone();
jacketFabric.bumpMap.repeat.set(7.3, 7.3);
jacketFabric.bumpScale = 0.0012;
jacketFabric.onBeforeCompile = (shader) => {
  fabric.onBeforeCompile(shader);
  shader.vertexShader =
    "attribute float shade; attribute vec3 taut; varying float vShade;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
vShade=1.275*shade;
#ifdef USE_MORPHTARGETS
vShade=mix(vShade,1.275*taut.x,clamp(dot(taut.yz,vec2(morphTargetInfluences[0],morphTargetInfluences[1])),0.,1.));
#endif`,
    );
  shader.fragmentShader =
    "varying float vShade;\n" +
    shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        `// Fine threads up close, a slightly uneven dye further away.
    float threads=texture2D(map,vMapUv*7.3).r-.86;
    float dyed=camoNoise(vMapUv*11.)*.6+camoNoise(vMapUv*27.)*.4-.5;
    diffuseColor.rgb *= vShade*(.86+1.2*threads+.13*dyed);`,
      )
      .replace(
        "vec3(.059,.088,.106)*rim",
        "(.5*diffuseColor.rgb+vec3(.018,.027,.032))*rim",
      )
      .replace(
        "#include <opaque_fragment>",
        `// Cloth seen inside a fold, where its smooth normal points away, is dark.
    outgoingLight*=1.-.85*smoothstep(.08,.4,-dot(normal,normalize(vViewPosition)));
#include <opaque_fragment>`,
      );
};
export const fieldFabric = fabric.clone();
fieldFabric.onBeforeCompile = (shader) => {
  fabric.onBeforeCompile(shader);
  camouflage(shader);
};
const knit = fabric.clone();
const shell = fabric.clone();
knit.onBeforeCompile = (shader) => {
  fabric.onBeforeCompile(shader);
  shader.vertexShader =
    "attribute vec2 wale; varying vec2 vWale;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvWale=wale;",
    );
  shader.fragmentShader = "varying vec2 vWale;\n" + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <map_fragment>",
    `#include <map_fragment>
    // The azimuth wraps at the centre back. Filter the direction before atan.
    vec2 around=normalize(vWale+vec2(.0001));
    float ribAA=1.-smoothstep(.028,.075,length(fwidth(around)));
    float phase=atan(around.x,around.y)*60.+.28*sin(vMapUv.y*66.);
    float rib=cos(phase);
    diffuseColor.rgb *= 1.+ribAA*(.34*rib-.084*cos(2.*phase));
    `,
  );
};
// The player's balaclava can carry a drawing on its lower half. Bots keep the
// plain knit. `drawing` is the tile of the strip, or -1 for none.
const drawings = { value: null };
const drawing = { value: -1 };
const ink = { value: new T.Color() };
export const maskPrints = ["Stitched Smile", "Fangs", "Skull"];
let loading;
export const loadPrints = () =>
  (loading ??= new T.TextureLoader().loadAsync(maskPrintsUrl).then((map) => {
    map.anisotropy = 8;
    drawings.value = map;
  }));
export function printMask(name, color, ready) {
  ink.value.setHex(color);
  drawing.value = maskPrints.indexOf(name);
  if (drawing.value >= 0 && !drawings.value) loadPrints().then(ready);
}
export const playerKnit = knit.clone();
playerKnit.customProgramCacheKey = () => "playerKnit";
playerKnit.onBeforeCompile = (shader) => {
  knit.onBeforeCompile(shader);
  Object.assign(shader.uniforms, { drawings, drawing, inkColor: ink });
  shader.vertexShader =
    "varying float vHeight;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvHeight=position.y;",
    );
  shader.fragmentShader =
    "uniform sampler2D drawings; uniform float drawing; uniform vec3 inkColor; varying float vHeight;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
    if(drawing>-.5){
      // Smiles sit on the mouth, clear of the goggles of a helmet. The skull
      // starts right below the eye opening.
      vec2 box=drawing>1.5?vec2(1.02,.150):drawing>.5?vec2(.82,.126):vec2(.84,.130);
      float low=drawing>1.5?-.130:-.146;
      vec2 at=vec2(atan(-around.x,-around.y)/(2.*box.x)+.5,(vHeight-low)/box.y);
      vec2 inside=step(vec2(0.),at)*step(at,vec2(1.));
      vec2 tile=vec2((clamp(at.x,.01,.99)+drawing)/3.,at.y);
      float t=textureGrad(drawings,tile,dFdx(vec2(at.x/3.,at.y)),dFdy(vec2(at.x/3.,at.y))).r;
      float ink=inside.x*inside.y*smoothstep(.16,.62,t);
      // The dye sits on the ribs and thins out between them. The large skull
      // is worn and darker, or it would outshine the face.
      bool skull=drawing>1.5;
      vec3 dye=inkColor*(skull?.3*(1.+ribAA*.34*rib):.8*(1.+ribAA*.22*rib));
      float worn=skull?mix(.62,1.,smoothstep(.25,.75,t))*(.86+ribAA*.14*rib):.9+ribAA*.1*rib;
      diffuseColor.rgb=mix(diffuseColor.rgb,dye,ink*worn);
    }`,
    );
};
shell.onBeforeCompile = fabric.onBeforeCompile;
shell.roughness = 0.54;
shell.metalness = 0.22;
export function knitted(geo, segments) {
  const count = geo.attributes.position.count;
  const direction = new T.BufferAttribute(new Float32Array(count * 2), 2);
  for (let i = 0; i < count; i++) {
    const angle = (((i % segments) + 0.5) * 2 * pi) / segments;
    direction.setXY(i, Math.sin(angle), Math.cos(angle));
  }
  geo.setAttribute("wale", direction);
  projectTexture(geo, 1.52);
  return playerKnit;
}
export function weave(root, kind) {
  for (const child of root.children)
    if (child.isMesh && child.material === smooth) {
      child.material =
        kind === "jacket"
          ? jacketFabric
          : kind === "shell"
            ? shell
            : child.geometry.hasAttribute("printMask")
              ? fieldFabric
              : fabric;
      projectTexture(child.geometry, 1.52);
    }
}
export function projectTexture(g, scale) {
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    uv[i * 2] = (x + 0.63 * z) * scale;
    uv[i * 2 + 1] = (y + 0.28 * z) * scale;
  }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
}
export const smooth = new T.MeshLambertMaterial({ vertexColors: true });

// Fold static geometry into a single draw per spatial cell. Dynamic joints stay independent.
const templates = new WeakMap();
export function bake(root, cell = 0, levels = null, propsOnly = false) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    bins = new Map();
  root.traverse((o) => {
    if (
      !o.isMesh ||
      o.material.type !== "MeshLambertMaterial" ||
      o.material.vertexColors
    )
      return;
    const trans = inv.clone().multiply(o.matrixWorld);
    const key = cell
      ? [
          Math.floor(trans.elements[12] / cell),
          Math.floor(trans.elements[14] / cell),
        ].join(",")
      : "all";
    if (!templates.has(o.geometry))
      templates.set(
        o.geometry,
        o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      );
    const g = templates.get(o.geometry);
    if (!bins.has(key)) bins.set(key, { size: 0, list: [] });
    const bin = bins.get(key);
    const part = { o, g, trans, level: 0 };
    bin.list.push(part);
    bin.size += g.attributes.position.count * 3;
    if (levels && (!propsOnly || o.userData.imported)) {
      // Keep solid silhouettes at distance. Small fixtures and bevels can
      // disappear, while the large rounded parts get a plain box instead.
      if (!g.boundingSphere) g.computeBoundingSphere();
      const radius = g.boundingSphere.radius * trans.getMaxScaleOnAxis();
      if (propsOnly) {
        bin.bounds ??= new T.Box3();
        bin.bounds.expandByPoint(new V().setFromMatrixPosition(trans));
      }
      if (o.userData.imported && radius < 0.095)
        part.level = -2;
      else if (radius < 0.26)
        part.level = -1;
      else if (g.type === "RoundedBoxGeometry" || o.userData.bevel) {
        part.level = -1;
        if (!templates.has(cube)) templates.set(cube, cube.toNonIndexed());
        const proxy = templates.get(cube);
        if (!g.boundingBox) g.computeBoundingBox();
        const center = g.boundingBox.getCenter(new V());
        const size = g.boundingBox.getSize(new V());
        bin.list.push({
          o,
          g: proxy,
          trans: trans.clone().multiply(new T.Matrix4().makeTranslation(center)).scale(size),
          level: 1,
        });
        bin.size += proxy.attributes.position.count * 3;
      }
    }
  });
  const point = new V(),
    normal = new V(),
    normalMatrix = new T.Matrix3();
  for (const { size, list, bounds } of bins.values()) {
    const geometry = new T.BufferGeometry(),
      positions = new Float32Array(size),
      normals = new Float32Array(size),
      colors = new Float32Array(size),
      finishes = cell ? new Uint8Array(size / 3) : null;
    const print =
      !cell && list.some(({ o }) => o.userData.print)
        ? new Uint8Array(size / 3)
        : null;
    // [tiny fittings | near+middle | shared | distant proxies] in one draw.
    if (levels) list.sort((a, b) => a.level - b.level);
    let offset = 0,
      tiny = 0,
      nearOnly = 0,
      farOnly = 0;
    for (const { o, g, trans, level } of list) {
      if (level === -2) tiny += g.attributes.position.count;
      if (level < 0) nearOnly += g.attributes.position.count;
      if (level > 0) farOnly += g.attributes.position.count;
      normalMatrix.getNormalMatrix(trans);
      if (print && o.userData.print)
        print.fill(
          Math.round(255 * o.userData.print),
          offset / 3,
          offset / 3 + g.attributes.position.count,
        );
      if (cell && o.userData.finish)
        finishes.fill(
          o.userData.finish,
          offset / 3,
          offset / 3 + g.attributes.position.count,
        );
      for (let i = 0; i < g.attributes.position.count; i++) {
        point
          .fromBufferAttribute(g.attributes.position, i)
          .applyMatrix4(trans)
          .toArray(positions, offset);
        normal
          .fromBufferAttribute(g.attributes.normal, i)
          .applyNormalMatrix(normalMatrix)
          .toArray(normals, offset);
        o.material.color.toArray(colors, offset);
        offset += 3;
      }
      o.removeFromParent();
    }
    geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new T.BufferAttribute(normals, 3));
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    if (print)
      geometry.setAttribute("printMask", new T.BufferAttribute(print, 1, true));
    if (!cell && root.userData.tailored) indexOperator(geometry);
    if (cell)
      geometry.setAttribute("finishId", new T.BufferAttribute(finishes, 1));
    const batch = mesh(root, geometry, cell ? scenery : smooth, 0, 0, 0);
    if (cell) {
      batch.updateMatrix();
      batch.matrixAutoUpdate = false;
    }
    if (nearOnly) {
      geometry.computeBoundingSphere();
      const nearCount = size / 3 - farOnly;
      geometry.setDrawRange(0, nearCount);
      levels.push({
        geometry,
        level: 0,
        bounds: bounds ? bounds.getBoundingSphere(new T.Sphere()) : geometry.boundingSphere,
        tiny,
        nearOnly,
        nearCount,
        farCount: size / 3 - nearOnly,
      });
    }
  }
}
export function shadeTexture() {
  const can = document.createElement("canvas");
  can.width = can.height = 64;
  const c = can.getContext("2d"),
    g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.55, "#ffffff8a");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(can);
}
const soft = shadeTexture();
export function blob(p, x, z, w, d, a = 0.48, y = 0.018) {
  const m = mesh(
    p,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: soft,
      color: 0x242046,
      transparent: true,
      opacity: a,
      depthWrite: false,
    }),
    x,
    y,
    z,
  );
  m.rotation.x = -pi / 2;
  m.castShadow = false;
  return m;
}
export function glow(p, x, y, z, r, color, a = 0.6) {
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color,
      opacity: a,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  m.position.set(x, y, z);
  m.scale.setScalar(r);
  p.add(m);
  return m;
}
