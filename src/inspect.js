import * as T from "three";
import { hero } from "./hero.js";
import { rifle } from "./models.js";

// Reuse the game's context. Render only when a model or its viewing angle changes.
export function studio(renderer) {
  const scene = new T.Scene();
  const sun = new T.DirectionalLight(0xffedce, 2.52);
  sun.position.set(-2, 4, 3);
  const rim = new T.DirectionalLight(0x87d6ff, 3.8);
  rim.position.set(1, 2, -2);
  scene.add(sun, rim, new T.HemisphereLight(0xf2faff, 0x9399b8, 1.95));
  const model = hero(scene);
  model.shadow.visible = false;
  const weapon = new T.Group();
  const guns = [rifle(weapon, 0), rifle(weapon, 1), rifle(weapon, 2)];
  scene.add(weapon);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  const cache = new Map();
  const angles = { operator: 3.88, profile: -1.57 };
  function draw(canvas, p) {
    const { id, width, height } = canvas;
    const body = id === "operator";
    model.root.visible = body;
    weapon.visible = !body;
    if (body) {
      model.dress(p);
      model.animate(0, 0, 0, false, 0, 0, -0.11);
      model.root.rotation.y = angles[id];
    } else {
      guns.forEach((g, i) => {
        g.root.visible = i === p.index;
        g.root.position.z =
          [0.249, 0.116, 0.374][i] + (p.mods[i].muzzle ? 0.095 : 0);
        g.update(p.mods[i]);
      });
      weapon.rotation.set(0.13, angles[id], 0.023, "XYZ");
    }
    camera.top = body ? 1.012 : [0.301, 0.184, 0.333][p.index];
    camera.bottom = -camera.top;
    camera.right = (camera.top * width) / height;
    camera.left = -camera.right;
    camera.position.set(0, body ? 0.954 : -0.007, 4);
    camera.updateProjectionMatrix();
    if (!cache.has(id)) {
      const target = new T.WebGLRenderTarget(width, height, { samples: 2 });
      target.texture.colorSpace = T.SRGBColorSpace;
      cache.set(id, { target, bytes: new Uint8Array(width * height * 4) });
    }
    const { target, bytes } = cache.get(id);
    renderer.setRenderTarget(target);
    renderer.setClearAlpha(0);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, width, height, bytes);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(1);
    const image = new ImageData(
      new Uint8ClampedArray(bytes.buffer),
      width,
      height,
    );
    canvas.getContext("2d").putImageData(image, 0, 0);
  }
  return function update(p) {
    for (const id of ["operator", "profile"]) {
      const canvas = document.getElementById(id);
      draw(canvas, p);
      let last = null,
        queued = false;
      canvas.onpointerdown = (e) => {
        last = e.clientX;
        canvas.setPointerCapture(e.pointerId);
      };
      canvas.onlostpointercapture = () => {
        last = null;
      };
      canvas.onpointermove = (e) => {
        if (last === null) return;
        angles[id] += (e.clientX - last) * 0.016;
        last = e.clientX;
        if (!queued) {
          queued = true;
          requestAnimationFrame(() => {
            queued = false;
            if (canvas.isConnected) draw(canvas, p);
          });
        }
      };
      canvas.ondblclick = () => {
        angles[id] = id === "profile" ? -1.57 : 3.88;
        draw(canvas, p);
      };
    }
  };
}
