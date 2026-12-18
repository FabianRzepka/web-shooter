import { careModel } from "./fieldCare.js";
import * as T from "three";
import { box, cyl, ball, bake } from "./art.js";
import { items } from "./rules.js";

function supplies(id) {
  if (id === "bandage" || id === "repair") return careModel(id);
  const g = new T.Group();
  const ink = 0x202838,
    metal = 0x8795a1,
    gold = 0xf5bd50;
  const block = (color, x, y, z, w, h, d) =>
    box(g, color, x, y, z, w, h, d, 0.025);
  if (id === "core") {
    g.add(
      new T.Mesh(
        new T.OctahedronGeometry(0.56),
        new T.MeshStandardMaterial({
          color: 0xb472ff,
          emissive: 0x431d86,
          flatShading: true,
        }),
      ),
    );
    for (const y of [-0.31, 0.31]) cyl(g, gold, 0, y, 0, 0.27, 0.27, 0.065, 8);
  } else if (id === "coin") {
    for (let i = 0; i < 5; i++) {
      cyl(g, gold, i * 0.025, i * 0.095, 0, 0.38, 0.38, 0.08, 24);
      cyl(g, 0xc68023, i * 0.025, i * 0.095 + 0.04, 0, 0.31, 0.31, 0.024, 24);
    }
    block(0xffeb9a, 0.1, 0.465, 0, 0.26, 0.04, 0.26);
  } else if (id === "gear") {
    block(0x358579, 0, 0, 0, 0.94, 0.76, 0.09);
    block(ink, 0, 0, 0.08, 0.51, 0.48, 0.12);
    block(metal, 0, 0, 0.15, 0.38, 0.34, 0.04);
    for (let i = -3; i <= 3; i++)
      for (const s of [-1, 1])
        block(gold, 0.36 * s, i * 0.09, 0.07, 0.17, 0.047, 0.05);
  } else {
    // Side profile with a bowed rifle body, straight pistol tube or short box.
    const rifle = id === "energy",
      pistol = id === "pulse";
    const w = rifle ? 0.54 : pistol ? 0.34 : 0.78,
      h = rifle ? 1.32 : pistol ? 1.1 : 0.7,
      d = pistol ? 0.21 : 0.31;
    const finish = rifle ? 0x394859 : pistol ? 0x69717d : 0x626449;
    const curve = (x) => (rifle ? 0.31 * x * x : 0);
    const body = block(finish, 0, 0, 0, w, h, d);
    if (rifle) {
      const geo = new T.BoxGeometry(w, h, d, 1, 16, 1),
        v = geo.attributes.position;
      for (let i = 0; i < v.count; i++)
        v.setX(i, v.getX(i) + curve(0.5 - v.getY(i) / h));
      geo.computeVertexNormals();
      body.geometry = geo;
    }
    for (const t of [0, 0.12, 0.87, 1]) {
      const lip = block(
        t === 0.87 ? finish : ink,
        curve(t),
        (0.5 - t) * h,
        0,
        w + (t === 1 ? 0.1 : 0.035),
        t === 1 ? 0.105 : 0.045,
        d + 0.035,
      );
      lip.rotation.z = rifle ? 0.42 * t : 0;
    }
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * w * 0.255;
        if (pistol) {
          for (let k = 0; k < 6; k++)
            if (j === 1)
              block(
                ink,
                x,
                0.3 - k * 0.12,
                sign * (d / 2),
                0.052,
                0.052,
                0.022,
              );
        } else
          for (let k = 0; k < 8; k++) {
            const t = 0.2 + k * 0.08;
            const rib = block(
              ink,
              curve(t) + x,
              (0.5 - t) * h,
              (sign * d) / 2,
              0.055,
              h * 0.09,
              0.022,
            );
            rib.rotation.z = rifle ? 0.42 * t : 0;
          }
      }
      block(ink, 0, h / 2 + 0.03, sign * d * 0.41, w * 0.73, 0.084, 0.048);
    }
    const y = h / 2 + 0.07;
    cyl(g, gold, -0.035, y, 0, 0.065, 0.065, w * 0.86, 16).rotation.z =
      -Math.PI / 2;
    cyl(g, 0xe68b42, w * 0.43, y, 0, 0.012, 0.065, 0.14, 16).rotation.z =
      -Math.PI / 2;
    block(
      rifle ? 0x72b6dd : pistol ? 0xeb7041 : gold,
      curve(0.91),
      -0.41 * h,
      d / 2 + 0.01,
      w * 0.7,
      0.044,
      0.023,
    );
  }
  bake(g);
  return g;
}

// Render one transparent thumbnail per item type. Reuse it across all grids.
export function thumbnails(renderer, model, guns) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 24);
  const light = new T.DirectionalLight(0xffefda, 3.8),
    rim = new T.DirectionalLight(0x99ccff, 4.2);
  light.position.set(-3, 6, 4);
  rim.position.set(1, 2, -3);
  scene.add(light, rim, new T.HemisphereLight(0xe6f4ff, 0xc0ad9e, 2.8));
  const cache = new Map(),
    targets = new Map();
  function render(id, mods) {
    id = items[id].stackBase ?? id;
    const gun = items[id].gun;
    if (gun != null) guns[gun].update(mods ?? {});
    const source = guns[gun]?.root ?? model.gearModels[id] ?? guns[0].parts[id];
    const mesh = source ? source.clone() : supplies(id);
    mesh.visible = true;

    const long = gun != null && gun !== 1,
      w = long ? 500 : 180,
      h = long ? 166 : 144;
    mesh.rotation.set(
      0.31,
      gun != null
        ? 1.38
        : items[id].bonus
          ? 1.04
          : items[id].plates || items[id].slot === "helmet"
            ? 2.57
            : -0.49,
      gun != null
        ? -0.04
        : ["pulse", "ridge", "energy"].includes(id)
          ? -0.44
          : -0.14,
    );
    scene.add(mesh);
    mesh.updateMatrixWorld(true);
    const bounds = new T.Box3().makeEmpty();
    mesh.traverseVisible((o) => {
      if (o.isMesh) {
        o.geometry.computeBoundingBox();
        bounds.union(
          o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld),
        );
      }
    });
    const size = bounds.getSize(new T.Vector3());
    mesh.position.sub(bounds.getCenter(new T.Vector3()));
    camera.top = Math.max(size.y, (size.x * h) / w) * 0.54;
    camera.right = (camera.top * w) / h;
    camera.left = -camera.right;
    camera.bottom = -camera.top;
    camera.position.z = 5;
    camera.updateProjectionMatrix();
    if (!targets.has(w)) {
      const target = new T.WebGLRenderTarget(w, h, { samples: 4 });
      target.texture.colorSpace = T.SRGBColorSpace;
      targets.set(w, target);
    }
    const target = targets.get(w);
    const bytes = new Uint8Array(w * h * 4);
    renderer.setRenderTarget(target);
    renderer.setClearAlpha(0);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, bytes);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(1);
    scene.remove(mesh);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas
      .getContext("2d")
      .putImageData(
        new ImageData(new Uint8ClampedArray(bytes.buffer), w, h),
        0,
        0,
      );
    return canvas.toDataURL();
  }
  return (p, skins) => {
    for (const holder of document.querySelectorAll(
      ".workshop [data-item] > i, .stockCard > i",
    )) {
      const { item, product } = holder.parentElement.dataset;
      const raw = item ?? product;
      const data = items[raw];
      const id = data.slot === "helmet" || data.plates ? data.base : raw;
      const mods = holder.parentElement.classList.contains("carry")
        ? p.mods[items[id].gun]
        : (items[id].mods ?? null);
      const gun = items[id].gun;
      const skin = skins?.[gun];
      if (gun != null) guns[gun].setSkin(skin);
      const key = id + JSON.stringify([mods,skin]);
      if (!cache.has(key)) cache.set(key, render(id, mods));
      const img = new Image();
      img.draggable = false;
      img.alt = "";
      img.src = cache.get(key);
      img.style.transform = "scaleY(-1)";
      holder.replaceChildren(img);
    }
  };
}
