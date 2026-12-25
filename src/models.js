import { reflex, coat, redRing, weaponFinish } from "./propMesh.js";
import { skinChoice, plainSkins } from "./skins.js";
import { weaponAsset } from "./assets/weapons.js";
import { paintMap } from "./paintMaps.js";
import { unwrap } from "./weaponUV.js";
import * as T from "three";
import { group, mesh, box, ball, rod, bake, pi } from "./art.js";

// Build a tapered silhouette from a sequence of elliptical cross-sections.
export function contour(parent, color, rings, n = 12, opening = null) {
  if (!parent.userData.simple && !opening) {
    n = Math.max(n, 28);
    // Blend adjacent fabric cross-sections while keeping the seam rings.
    if (rings.length > 2) {
      const curve = new T.CatmullRomCurve3(
        rings.map(([y, x, z]) => new T.Vector3(x, y, z)),
        false,
        "catmullrom",
        0.36,
      );
      const offsets = new T.CatmullRomCurve3(
        rings.map(([y, , , d = 0]) => new T.Vector3(d, y, 0)),
        false,
        "catmullrom",
        0.36,
      );
      rings = curve
        .getPoints((rings.length - 1) * 3)
        .map(({ x, y, z }, i, arr) => [
          y,
          x,
          z,
          offsets.getPoint(i / (arr.length - 1)).x,
        ]);
    }
  }
  const vertices = [],
    faces = [];
  for (const [y, rx, rz, offset = 0] of rings) {
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5) / n) * pi * 2;
      vertices.push(Math.sin(a) * rx, y, Math.cos(a) * rz + offset);
    }
  }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      if (opening?.(i, ((j + 1) * 2 * pi) / n)) continue;
      const a = i * n + j,
        b = i * n + ((j + 1) % n);
      faces.push(a, b, a + n, b, b + n, a + n);
    }
  let start = 0,
    end = (rings.length - 1) * n;
  // Flat cap normals must not bleed onto the belt and narrow leg straps.
  if (parent.userData.tailored && rings.length === 2) {
    start = n * 2;
    end += start;
    vertices.push(...vertices);
  }
  for (let j = 1; j < n - 1; j++)
    faces.push(start, start + j + 1, start + j, end, end + j, end + j + 1);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return mesh(parent, g, color, 0, 0, 0);
}

const ink = 0x141c25,
  slate = 0x38393d,
  steel = 0x727576,
  brass = 0xe0a963;
// A whole stock for the item icon; on the weapon only the pad and riser show.
export function stockModel(id) {
  const root = new T.Group();
  if (id === "heavyStock") {
    box(root, ink, 0, 0, 0, 0.05, 0.11, 0.26, 0.012);
    box(root, slate, 0, 0.068, 0.03, 0.046, 0.026, 0.15, 0.008);
    box(root, ink, 0, -0.005, 0.14, 0.054, 0.13, 0.024, 0.006);
    box(root, brass, 0, -0.005, 0.153, 0.056, 0.014, 0.006);
    box(root, slate, 0, -0.07, -0.06, 0.04, 0.03, 0.1, 0.006);
  } else {
    rod(root, slate, [0, 0.04, -0.13], [0, 0.04, 0.13], 0.014);
    rod(root, slate, [0, -0.05, -0.1], [0, -0.03, 0.13], 0.012);
    rod(root, slate, [0, 0.04, -0.02], [0, -0.04, 0.04], 0.009);
    box(root, ink, 0, -0.005, 0.14, 0.05, 0.12, 0.022, 0.006);
  }
  bake(root);
  for (const node of root.children)
    if (node.isMesh && node.material.vertexColors) node.material = coat;
  return root;
}
// Zoom optic of the SRR-200. It sits on the scope that is part of the gun,
// whose tube runs at a height of 0.171.
function zoomParts(root) {
  const y = 0.171;
  rod(root, ink, [0, y, -0.45], [0, y, -0.545], 0.0575, 0.0575, 32);
  rod(root, brass, [0, y, -0.462], [0, y, -0.47], 0.0585, 0.0585, 32);
  rod(root, 0x39aabd, [0, y, -0.52], [0, y, -0.5455], 0.047, 0.047, 28);
  // Prism housing on top, held by two rings.
  for (const z of [-0.205, -0.292]) rod(root, slate, [0, y, z - 0.009], [0, y, z + 0.009], 0.031, 0.031, 24);
  box(root, ink, 0, 0.217, -0.249, 0.042, 0.036, 0.118, 0.006);
  box(root, slate, 0, 0.2375, -0.249, 0.026, 0.006, 0.09, 0.002);
  box(root, 0x39aabd, 0, 0.219, -0.3085, 0.026, 0.02, 0.003);
  // Zoom ring with its lever, right in front of the eyepiece.
  rod(root, slate, [0, y, -0.084], [0, y, -0.012], 0.033, 0.033, 28);
  for (const z of [-0.074, -0.058, -0.042, -0.026]) rod(root, ink, [0, y, z - 0.004], [0, y, z + 0.004], 0.0355, 0.0355, 28);
  box(root, ink, 0, y + 0.047, -0.049, 0.013, 0.03, 0.022, 0.003);
  box(root, brass, 0, y + 0.0625, -0.049, 0.0135, 0.004, 0.0225, 0.001);
}
// The item icon adds the tube that otherwise belongs to the gun.
export function zoomModel() {
  const root = new T.Group();
  zoomParts(root);
  rod(root, slate, [0, 0.171, -0.45], [0, 0.171, -0.03], 0.023, 0.023, 24);
  rod(root, ink, [0, 0.171, -0.45], [0, 0.171, -0.36], 0.054, 0.03, 32);
  rod(root, ink, [0, 0.171, -0.02], [0, 0.171, 0.05], 0.04, 0.04, 28);
  bake(root);
  for (const node of root.children)
    if (node.isMesh && node.material.vertexColors) node.material = coat;
  return root;
}
// Handguard modules: one small box for every gun, clipped to the top of the
// handguard behind the front sight. The supporting hand holds the sides. The
// lamp shows which one it is.
export const chipLights = { rangeChip: 0x3f9dff, quickChip: 0x4fe07a, stableChip: 0xffb02e };
const chipPlaces = {
  0: [0, 0.079, -0.44],
  2: [0, 0.102, -0.62],
  3: [0, 0.083, -0.385],
  4: [0, 0.079, -0.355],
};
export function chipModel(id, root = new T.Group()) {
  const glow = new T.MeshStandardMaterial({
    color: chipLights[id],
    emissive: chipLights[id],
    emissiveIntensity: 1.1,
  });
  box(root, ink, 0, 0.009, 0, 0.034, 0.018, 0.086, 0.004);
  box(root, slate, 0, 0.0185, 0.004, 0.024, 0.004, 0.058, 0.0015);
  for (const z of [-0.036, 0.036]) box(root, steel, 0, -0.002, z, 0.042, 0.02, 0.01, 0.002);
  for (const z of [-0.016, -0.004, 0.008]) box(root, ink, 0.005, 0.0208, z, 0.01, 0.002, 0.005);
  bake(root);
  for (const node of root.children)
    if (node.isMesh && node.material.vertexColors) node.material = coat;
  // Strips on both sides and the top, and the rear end that the player sees.
  for (const [x, y, z, w, h, d] of [
    [-0.0175, 0.012, 0, 0.003, 0.006, 0.056],
    [0.0175, 0.012, 0, 0.003, 0.006, 0.056],
    [-0.006, 0.0205, 0.006, 0.005, 0.003, 0.046],
    [0, 0.011, 0.0435, 0.02, 0.008, 0.003],
  ]) {
    const lamp = new T.Mesh(new T.BoxGeometry(w, h, d), glow);
    lamp.position.set(x, y, z);
    root.add(lamp);
  }
  return root;
}
// Cosmetic webbing on the stock. Kept separate from functional mods.
function fieldTrim(root, variant) {
  const wrap = group(root);
  const top = [0.077, 0, 0.005, 0.024, 0.07][variant];
  // Rifle stocks are slim. The webbing hugs them (SRR-200: its rear block).
  const w = [0.054, 0, 0.048, 0.053, 0.026][variant],
    h = [0.074, 0.097, 0.136, 0.146, 0.024][variant];
  for (const z of [0.222, 0.249]) {
    box(wrap, 0x353931, 0, top - 0.045, z, w, h, 0.025, 0.004);
    box(wrap, 0x69674f, 0, top - 0.045, z, w + 0.002, h + 0.002, 0.017, 0.003);
  }
  for (const s of [-1, 1]) {
    box(wrap, 0x272b27, s * (w / 2 + 0.003), top - 0.042, 0.236, 0.009, 0.034, 0.056);
    box(wrap, 0x958667, s * (w / 2 + 0.008), top - 0.042, 0.236, 0.003, 0.014, 0.032);
  }
  bake(wrap);
  return wrap;
}

// Meshes with the coordinates of the painted skins, shared by all copies of a
// gun and made when one is first shown.
const mapped = new Map();
function mappedGeometry(variant) {
  if (!mapped.has(variant)) {
    const { Body, Magazine } = weaponAsset(variant).geometry;
    mapped.set(
      variant,
      unwrap([{ geometry: Body }, { geometry: Magazine, magazine: true }]),
    );
  }
  return mapped.get(variant);
}

export function rifle(parent, variant) {
  const root = group(parent),
    { geometry, sockets } = weaponAsset(variant),
    end = sockets.Muzzle.z;
  const frame = mesh(root, geometry.Body, coat, 0, 0, 0);
  const magazine = mesh(root, geometry.Magazine, coat, 0, 0, 0);
  frame.name = "Body";
  magazine.name = "Magazine";
  let trim;
  const redRings = {};
  const bands = {};
  const parts = {};
  // Stocks sit on the butt of the frame: measure the last 12 cm of the model.
  frame.geometry.computeBoundingBox();
  const butt = {
    back: frame.geometry.boundingBox.max.z,
    low: Infinity,
    top: -Infinity,
  };
  {
    const at = frame.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) {
      if (at.getZ(i) < butt.back - 0.12) continue;
      butt.low = Math.min(butt.low, at.getY(i));
      butt.top = Math.max(butt.top, at.getY(i));
    }
  }
  for (const id of [
    "reflex",
    "greenDot",
    "scope",
    "zoomScope",
    "grip",
    "angle",
    "silencer",
    "phantom",
    "comp",
    "lightStock",
    "heavyStock",
    "quickBolt",
  ]) {
    const part = (parts[id] = group(root));
    part.userData.tailored = true;
    const dotSight = id === "reflex" || id === "greenDot";
    if (dotSight || id === "scope") {
      // Narrow clamp, as wide as the top rails.
      box(part, ink, 0, 0.112, -0.118, dotSight ? 0.056 : 0.048, 0.032, 0.128, 0.006);
      if (dotSight) {
        const green = id === "greenDot";
        reflex(part, green ? 0x39ff6a : 0xff3215);
        box(part, slate, 0, 0.228, -0.11, 0.029, 0.015, 0.028, 0.004);
        box(part, ink, 0.055, 0.17, -0.109, 0.021, 0.027, 0.035, 0.005);
        if (green)
          box(part, 0x2f6b3c, -0.055, 0.17, -0.109, 0.018, 0.024, 0.03);
      } else {
        part.scale.setScalar(0.81);
        part.position.y = 0.018;
        rod(part, slate, [0, 0.167, -0.254], [0, 0.167, -0.007], 0.046);
        for (const z of [-0.26, -0.006]) {
          rod(part, ink, [0, 0.167, z - 0.04], [0, 0.167, z + 0.04], 0.058);
          rod(
            part,
            0x39aabd,
            [0, 0.167, z - 0.041],
            [0, 0.167, z + 0.041],
            0.041,
          );
        }
        box(part, brass, 0, 0.212, -0.142, 0.052, 0.044, 0.04);
      }
    } else if (id === "zoomScope") {
      zoomParts(part);
    } else if (id === "lightStock" || id === "heavyStock") {
      const { back, low, top } = butt,
        tall = top - low,
        mid = (top + low) / 2;
      // Recoil pad on the butt, plus a cheek riser on the tactical stock.
      box(part, ink, 0, mid, back + 0.008, 0.05, tall * 0.92, 0.02, 0.006);
      if (id === "heavyStock") {
        box(part, slate, 0, top + 0.008, back - 0.07, 0.044, 0.02, 0.1, 0.006);
        box(part, brass, 0, mid, back + 0.019, 0.052, 0.012, 0.004);
      } else box(part, slate, 0, mid, back + 0.019, 0.048, tall * 0.3, 0.004);
    } else if (id === "quickBolt") {
      // Polished body in the receiver with a bent handle on the right.
      rod(part, steel, [0.024, 0.032, -0.15], [0.024, 0.032, 0.03], 0.013);
      rod(part, slate, [0.026, 0.032, 0.004], [0.078, 0.006, 0.02], 0.0075);
      rod(part, brass, [0.072, 0.009, 0.018], [0.096, -0.003, 0.025], 0.0155);
    } else if (id === "comp") {
      // Short muzzle brake with side ports.
      rod(part, ink, [0, 0.02, end + 0.03], [0, 0.02, end - 0.075], 0.038);
      for (const z of [-0.012, -0.036, -0.06])
        box(part, slate, 0, 0.02, end + z, 0.082, 0.024, 0.01);
      rod(part, slate, [0, 0.02, end - 0.07], [0, 0.02, end - 0.08], 0.04);
    } else if (id === "phantom") {
      // Keep the tube on local Y=0 so pistol scaling preserves the bore axis.
      rod(part, 0x141518, [0, 0, end + 0.036], [0, 0, end - 0.28], 0.034, 0.034, 40);
      rod(part, 0x050506, [0, 0, end - 0.28], [0, 0, end - 0.281], 0.013, 0.013, 24);
    } else if (id === "silencer") {
      rod(
        part,
        ink,
        [0, 0.02, end + 0.036],
        [0, 0.02, end - 0.187],
        0.046,
        0.046,
        14,
      );
      for (const z of [0.026, -0.036, -0.161]) {
        rod(part, slate, [0, 0.02, end + z], [0, 0.02, end + z - 0.012], 0.049);
      }
      rod(part, steel, [0, 0.02, end - 0.043], [0, 0.02, end - 0.047], 0.0495);
      rod(
        part,
        slate,
        [0, 0.02, end - 0.182],
        [0, 0.02, end - 0.19],
        0.047,
        0.042,
      );
      for (let j = 0; j < 3; j++)
        rod(
          part,
          slate,
          [0, 0.02, end - 0.104 - j * 0.024],
          [0, 0.02, end - 0.113 - j * 0.024],
          0.048,
        );
    } else if (id === "angle") {
      // Open triangular frame with a ribbed palm ramp and a rear stop.
      box(part, ink, 0, -0.054, -0.397, 0.054, 0.035, 0.179, 0.006);
      box(part, slate, 0, -0.099, -0.400, 0.05, 0.032, 0.166, 0.009).rotation.x = 0.5;
      box(part, ink, 0, -0.102, -0.334, 0.048, 0.096, 0.031, 0.006).rotation.x = -0.1;
      box(part, ink, 0, -0.144, -0.335, 0.053, 0.021, 0.048, 0.006);
      for (let j = -3; j <= 3; j++)
        box(part, ink, 0, -0.113 + j * 0.0072, -0.408 - j * 0.0132,
          0.052, 0.008, 0.007, 0.002).rotation.x = 0.5;
      for (const z of [-0.337, -0.46])
        rod(part, steel, [-0.028, -0.054, z], [0.028, -0.054, z], 0.006);
    } else {
      box(part, ink, 0, -0.055, -0.397, 0.054, 0.043, 0.126);
      box(
        part,
        slate,
        0,
        -0.121,
        -0.398,
        0.05,
        0.137,
        0.058,
        0.01,
      ).rotation.x = 0.09;
      for (let j = 0; j < 6; j++)
        box(
          part,
          ink,
          0,
          -0.091 - j * 0.012,
          -0.397 - j * 0.001,
          0.053,
          0.005,
          0.061,
          0.002,
        );
      box(part, ink, 0, -0.18, -0.402, 0.052, 0.018, 0.064, 0.006);
      box(part, brass, 0, -0.169, -0.402, 0.051, 0.004, 0.062);
    }
    if (dotSight) {
      const scale = variant === 1 ? 0.49 : 0.69;
      // Short housing. The lens keeps its size and the sight stays centred.
      const depth = scale * 0.78;
      part.scale.set(scale, scale, depth);
      part.position.set(
        0,
        (variant === 1 ? 0.053 : 0.101) - scale * 0.092,
        (variant === 1 ? 0.078 : 0.01) + 0.112 * (depth - scale * 1.22),
      );
    }
    const muzzle = id === "silencer" || id === "phantom" || id === "comp";
    if (variant === 1 && muzzle)
      part.scale.set(0.63, 0.63, 1);
    if (id === "grip" || id === "angle") {
      part.scale.set(0.84, 1, 0.91);
      part.position.z = -0.03;
    }
    // Procedural attachments are already modelled in weapon space.
    // Apply only the displacement from their original mounting points.
    if (muzzle) {
      part.position.x += sockets.Muzzle.x;
      // The GLB bore sits slightly above the legacy muzzle socket.
      part.position.y = id === "phantom"
        ? sockets.Muzzle.y + (variant === 1 ? 0.002 : 0.004)
        : sockets.Muzzle.y - 0.02;
    } else if (id === "grip" || id === "angle") {
      part.position.add(sockets.Grip);
      part.position.y += 0.055;
      part.position.z += 0.39127;
    } else if (dotSight || id === "scope") {
      part.position.add(sockets.Optic);
      part.position.y -= variant === 1 ? 0.053 : 0.101;
      part.position.z -= variant === 1 ? 0.00746 : -0.118;
    }
    bake(part);
    for (const node of part.children)
      if (node.isMesh && node.material.vertexColors) node.material = coat;
    if (id === "silencer") {
      // Coloured rings that belong to the finish of this weapon, not to the
      // silencer item: start and width along the tube.
      for (const [name, color, rings] of [
        ["Amber Fade", 0xc4701a, [[-0.037, 0.01], [-0.162, 0.01]]],
        ["Gold Prestige", 0xd99a1c, [[-0.037, 0.01], [-0.162, 0.01]]],
        ["Frost Circuit", 0x72b2c9, [variant === 1 ? [-0.002, 0.022] : [0.037, 0.026], [-0.16, 0.024]]],
      ]) {
        const set = (bands[name] = group(root));
        // As many sides as the tube itself.
        set.userData.tailored = true;
        set.position.copy(part.position);
        set.scale.copy(part.scale);
        for (const [z, width] of rings)
          rod(set, color, [0, 0.02, end + z], [0, 0.02, end + z - width], 0.0505);
        bake(set);
        for (const node of set.children) node.material = coat;
        set.visible = false;
      }
    }
    if (id === "silencer" || id === "phantom" || id === "grip") {
      // Red ring of Matte Black at the rear of the tube or the foot of the grip.
      const set = (redRings[id] = group(root));
      set.position.copy(part.position);
      set.scale.copy(part.scale);
      if (id === "grip") box(set, 0, 0, -0.169, -0.402, 0.0535, 0.006, 0.0655, 0.001);
      else {
        const [y, radius] = id === "phantom" ? [0, 0.0355] : [0.02, 0.0475];
        rod(set, 0, [0, y, end + 0.031], [0, y, end + 0.023], radius, radius, 28);
      }
      bake(set);
      for (const node of set.children) node.material = redRing;
      set.visible = false;
    }
    part.visible = false;
  }
  if (chipPlaces[variant])
    for (const id in chipLights) {
      const part = (parts[id] = group(root));
      part.userData.tailored = true;
      chipModel(id, part).position.set(...chipPlaces[variant]);
      part.visible = false;
    }
  // The extended magazine is the same one with a longer foot.
  let foot = null;
  function longFoot() {
    const at = geometry.Magazine.attributes.position;
    geometry.Magazine.computeBoundingBox();
    const { min, max } = geometry.Magazine.boundingBox;
    let from = Infinity,
      to = -Infinity;
    for (let i = 0; i < at.count; i++)
      if (at.getY(i) < min.y + 0.03) {
        from = Math.min(from, at.getZ(i));
        to = Math.max(to, at.getZ(i));
      }
    const part = box(magazine, 0x23282c, 0, min.y - 0.022, (from + to) / 2 - 0.006, (max.x - min.x) * 1.04, 0.062, (to - from) * 0.96, 0.004);
    box(part, 0xb98a35, 0, -0.012, 0, (max.x - min.x) * 1.06, 0.008, (to - from) * 0.98);
    return part;
  }
  let ringed = null;
  const showBands = () => {
    for (const name in bands)
      bands[name].visible = name === ringed && parts.silencer.visible;
    for (const id in redRings)
      redRings[id].visible = ringed === "Matte Black" && parts[id].visible;
  };
  return {
    root,
    sockets,
    end,
    parts,
    magazine,
    setSkin(saved) {
      const skin = skinChoice(saved);
      frame.material = magazine.material = weaponFinish(skin, variant);
      [frame.geometry, magazine.geometry] = paintMap(skin.name, variant)
        ? mappedGeometry(variant)
        : [geometry.Body, geometry.Magazine];
      ringed = skin.mask & 2 ? skin.name : null;
      showBands();
      // Webbing belongs to the camouflage finishes.
      const plain = plainSkins.includes(skin.name);
      if (variant !== 1 && !plain && skin.mask & 1)
        trim ??= fieldTrim(root, variant);
      if (trim) trim.visible = !plain && !!(skin.mask & 1);
    },
    extend(on) {
      if (on) foot ??= longFoot();
      if (foot) foot.visible = on;
    },
    update(slots = {}) {
      for (const [name, node] of Object.entries(parts))
        node.visible = Object.values(slots).includes(name);
      showBands();
    },
  };
}
