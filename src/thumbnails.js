import { thumbnailArt } from "virtual:weapon-assets";
import { skinChoice } from "./skins.js";
import { careModel } from "./fieldCare.js";
import { knifeModel } from "./knife.js";
import { isValuable, valuableModel } from "./valuables.js";
import * as T from "three";
import { box, cyl, ball, bake } from "./art.js";
import { items } from "./rules.js";
import { chipModel, stockModel, zoomModel } from "./models.js";

// Warm the shared image alongside the GLBs. A short URL also keeps a large
// base64 string out of the computed style of every inventory cell.
export async function prepareAtlas() {
  const atlas = thumbnailArt.atlas;
  if (!atlas) return;
  let url = new URL(atlas.url, document.baseURI).href;
  if (url.startsWith("data:")) {
    const bytes = Uint8Array.from(atob(url.split(",")[1]), c => c.charCodeAt(0));
    url = URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
  }
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    document.documentElement.style.setProperty(
      "--inventory-atlas",
      "url(" + url + ")",
    );
  } catch (error) {
    if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    thumbnailArt.atlas = null;
    console.warn("Inventory atlas unavailable, using model previews", error);
  }
}

function supplies(id) {
  if (id === "bandage" || id === "repair") return careModel(id);
  if (id === "knife") return knifeModel();
  if (isValuable(id)) return valuableModel(id);
  const g = new T.Group();
  const ink = 0x202838,
    metal = 0x8795a1,
    gold = 0xf5bd50;
  const block = (color, x, y, z, w, h, d) =>
    box(g, color, x, y, z, w, h, d, 0.025);
  if (id === "goldKey") {
    g.add(
      new T.Mesh(
        new T.TorusGeometry(0.26, 0.08, 10, 32),
        new T.MeshStandardMaterial({ color: gold }),
      ),
    );
    block(gold, 0.75, 0, 0, 1, 0.14, 0.13);
    for (const x of [0.83, 1.14]) block(gold, x, -0.13, 0, 0.14, 0.26, 0.13);
    block(0xffed94, 0.74, 0.03, 0.07, 0.82, 0.03, 0.016);
  } else if (id === "bullion") {
    block(gold, 0, 0, 0, 1, 0.42, 0.43);
    block(0xffed94, 0, 0.225, 0, 0.95, 0.04, 0.37);
    block(0xba7b19, 0, 0, 0.22, 0.33, 0.16, 0.025);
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
  } else if (id === "lightPouch" || id === "chestRig") {
    // Front view of a nylon carrier with one open pouch per magazine slot.
    const n = items[id].mags,
      cloth = id === "chestRig" ? 0x4a5236 : 0x3d4a3a,
      dark = 0x262b22,
      span = n * 0.32;
    block(cloth, 0, 0, 0, span + 0.14, 0.74, 0.12);
    if (n > 2) block(dark, 0, 0.47, -0.02, span * 0.7, 0.2, 0.06);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.32;
      block(cloth, x, -0.04, 0.11, 0.27, 0.58, 0.14);
      block(0x394859, x, 0.32, 0.11, 0.17, 0.2, 0.09);
      block(dark, x, 0.17, 0.19, 0.25, 0.06, 0.02);
    }
    block(dark, 0, -0.4, 0.02, span + 0.18, 0.06, 0.14);
  } else if (id === "gear") {
    block(0x358579, 0, 0, 0, 0.94, 0.76, 0.09);
    block(ink, 0, 0, 0.08, 0.51, 0.48, 0.12);
    block(metal, 0, 0, 0.15, 0.38, 0.34, 0.04);
    for (let i = -3; i <= 3; i++)
      for (const s of [-1, 1])
        block(gold, 0.36 * s, i * 0.09, 0.07, 0.17, 0.047, 0.05);
  } else {
    // Side profile with a bowed rifle body, straight pistol tube or short box.
    // The SMG mag is a longer, slimmer rifle mag.
    const smg = id === "badgerMag",
      big = id === "bigMag",
      rifle = id === "energy" || big || smg,
      pistol = id === "pulse";
    const w = smg ? 0.44 : rifle ? 0.54 : pistol ? 0.34 : 0.78,
      h = smg ? 1.5 : big ? 1.72 : rifle ? 1.32 : pistol ? 1.1 : 0.7,
      d = pistol ? 0.21 : smg ? 0.28 : 0.31;
    const finish = smg
      ? 0x5c5244
      : rifle
        ? 0x394859
        : pistol
          ? 0x69717d
          : 0x626449;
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
export function thumbnails(renderer, model, createGun) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 24);
  const light = new T.DirectionalLight(0xffefda, 3.8),
    rim = new T.DirectionalLight(0x99ccff, 4.2);
  light.position.set(-3, 6, 4);
  rim.position.set(1, 2, -3);
  scene.add(light, rim, new T.HemisphereLight(0xe6f4ff, 0xc0ad9e, 2.8));
  const cache = new Map(),
    targets = new Map();
  const guns = [];
  function render(id, mods, scale) {
    const mesh = thumbnailModel(id, model, guns, mods);
    const gun = items[id].gun;
    const long = gun != null && gun !== 1,
      w = scale * (long ? 500 : 180),
      h = scale * (long ? 166 : 144);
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
  return (p, skins, root = document) => {
    for (const holder of root.querySelectorAll(
      ".workshop [data-item] > i, [data-product] > i",
    )) {
      const { item, product, skin: shown, large } =
        holder.parentElement.dataset;
      const scale = large === undefined ? 1 : 3;
      const raw = item ?? product;
      const data = items[raw];
      const id = data.slot === "helmet" || data.plates ? data.base : raw;
      const mods = holder.parentElement.classList.contains("carry")
        ? p.mods[items[id].gun]
        : (items[id].mods ?? null);
      const gun = items[id].gun;
      const skin = shown ?? skins?.[gun];
      const base = items[id].stackBase ?? items[id].magBase ?? items[id].twin ?? id;
      const frame = thumbnailArt.atlas?.frames[base];
      if (
        frame &&
        scale === 1 &&
        (gun == null ||
          (!skinChoice(skin).mask && !Object.values(mods ?? {}).some(Boolean)))
      ) {
        showFrame(holder, frame);
        continue;
      }
      const variant = gun ?? 0;
      guns[variant] ??= createGun(variant);
      if (gun != null) guns[gun].setSkin(skin);
      const key = id + JSON.stringify([mods, skin, scale]);
      if (!cache.has(key)) cache.set(key, render(id, mods, scale));
      const img = new Image();
      img.draggable = false;
      img.alt = "";
      img.src = cache.get(key);
      img.style.transform = "scaleY(-1)";
      holder.replaceChildren(img);
    }
  };
}

export function thumbnailModel(id, model, guns, mods) {
  id = items[id].stackBase ?? items[id].magBase ?? items[id].twin ?? id;
  const gun = items[id].gun;
  if (gun != null) guns[gun].update(mods ?? {});
  const source =
    guns[gun]?.root ??
    model.gearModels[id] ??
    (items[id].slot === "stock"
      ? stockModel(id)
      : items[id].slot === "module"
        ? chipModel(id)
        : id === "zoomScope"
          ? zoomModel()
          : guns[0].parts[id]);
  const mesh = source ? source.clone() : supplies(id);
  mesh.visible = true;
  // Pictures of items are kept, so they leave out the patch of the player.
  mesh.traverse((node) => {
    if (node.userData.badge) node.visible = false;
  });

  mesh.rotation.set(
    0.31,
    gun != null
      ? 1.38
      : items[id].slot === "module"
        ? -1.04
      : items[id].bonus
        ? 1.04
        : items[id].plates || items[id].slot === "helmet"
          ? 2.57
          : -0.49,
    gun != null
      ? -0.04
      : ["pulse", "ridge", "energy", "badgerMag", "bigMag"].includes(id)
        ? -0.44
        : id === "knife"
          ? -0.82
          : -0.14,
  );
  return mesh;
}

function showFrame(holder, [x, y, w, h]) {
  const { width, height } = thumbnailArt.atlas;
  const wrapper = document.createElement("div");
  wrapper.className = "thumbFrame";
  const crop = document.createElement("div");
  crop.style.width = "min(100cqw, " + (100 * w) / h + "cqh)";
  crop.style.aspectRatio = w + "/" + h;
  crop.style.backgroundSize =
    (100 * width) / w + "% " + (100 * height) / h + "%";
  crop.style.backgroundPosition =
    (100 * x) / (width - w) + "% " + (100 * y) / (height - h) + "%";
  wrapper.append(crop);
  holder.replaceChildren(wrapper);
}
