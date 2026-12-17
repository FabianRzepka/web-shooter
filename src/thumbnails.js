import * as T from "three";
import { box, cyl, ball, bake } from "./art.js";
import { items } from "./rules.js";

function supplies(id) {
  const g = new T.Group();
  const ink = 0x202838,
    metal = 0x8795a1,
    gold = 0xf5bd50;
  const block = (color, x, y, z, w, h, d) =>
    box(g, color, x, y, z, w, h, d, 0.025);
  if (id === "med") {
    block(ink, 0, 0.4, 0, 0.42, 0.18, 0.12);
    block(0xb93138, 0, 0, 0, 1.15, 0.78, 0.46);
    block(0xea4e42, 0, 0.22, 0, 1.18, 0.27, 0.48);
    for (const s of [-1, 1]) block(ink, s * 0.4, 0, 0, 0.09, 0.8, 0.5);
    block(0xffeed9, 0, 0, 0.25, 0.13, 0.43, 0.045);
    block(0xffeed9, 0, 0, 0.25, 0.43, 0.13, 0.045);
  } else if (id === "armor") {
    cyl(g, 0x378fde, 0, 0, 0, 0.29, 0.29, 0.86, 24);
    for (const y of [-0.42, 0.42]) cyl(g, metal, 0, y, 0, 0.32, 0.32, 0.15, 24);
    for (const y of [-0.24, 0, 0.24])
      block(0x9efdff, 0, y, 0.29, 0.24, 0.064, 0.03);
  } else if (id === "core") {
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
    const c = { energy: 0x4a6686, pulse: 0xb45034, ridge: 0x708052 }[id];
    block(c, 0, 0, 0, 1, 0.46, 0.64);
    block(ink, 0, 0.16, 0, 1.04, 0.046, 0.68);
    block(0xe4d6ab, 0, 0, 0, 0.48, 0.48, 0.67);
    for (let i = -1; i <= 1; i++)
      block(c, i * 0.105, 0, 0.342, 0.065, 0.16, 0.03);
    for (let i = 0; i < 3; i++) {
      cyl(g, gold, -0.43 + i * 0.135, -0.06, 0.43, 0.059, 0.059, 0.29, 12);
      cyl(g, 0xde8f55, -0.43 + i * 0.135, 0.15, 0.43, 0.014, 0.056, 0.13, 12);
    }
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
          : id === "vest" || id === "helmet"
            ? 2.57
            : -0.49,
      gun != null ? -0.04 : -0.14,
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
  return (p) => {
    for (const holder of document.querySelectorAll(
      ".workshop [data-item] > i",
    )) {
      const id = holder.parentElement.dataset.item.replace(
        /^(helmet|vest)(?:HP)?\d+$/,
        "$1",
      );
      const mods = holder.parentElement.classList.contains("carry")
        ? p.mods[items[id].gun]
        : (items[id].mods ?? null);
      const key = id + JSON.stringify(mods);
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
