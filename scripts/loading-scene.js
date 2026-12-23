// Browser half of loading-art.mjs. Vite serves this file during the export.
import * as T from "three";
import { loadProps } from "../src/assets/props.js";
import { propAssets } from "virtual:weapon-assets";
import { hangar } from "../src/hangar.js";

export async function render(width, height, quality) {
  await loadProps(propAssets);
  const canvas = document.createElement("canvas");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  // Low and off-centre, looking down the lane. The depot stands empty, the
  // operator only appears in the menu.
  const camera = new T.PerspectiveCamera(33, width / height, 0.1, 40);
  camera.position.set(-0.6, 1.0, 2.75);
  camera.lookAt(-0.68, 1.22, -4);
  camera.updateMatrixWorld(true);

  const depot = hangar(renderer);
  depot.expose(camera, 0);
  renderer.autoClear = false;
  renderer.clear();
  depot.draw(4, { x: 0.69, still: true, dim: 0.95 });
  return canvas.toDataURL("image/webp", quality);
}
