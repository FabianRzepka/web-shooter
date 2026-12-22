// Browser half of loading-art.mjs. Vite serves this file during the export.
import * as T from "three";
import { loadProps } from "../src/assets/props.js";
import { loadWeapons } from "../src/assets/weapons.js";
import { loadOperator } from "../src/assets/operator.js";
import weapons, { propAssets, operatorAsset } from "virtual:weapon-assets";
import { hangar } from "../src/hangar.js";
import { hero } from "../src/hero.js";
import { fresh } from "../src/rules.js";
import { newGait } from "../src/movement.js";

export async function render(width, height, quality) {
  await Promise.all([loadProps(propAssets), loadWeapons(weapons), loadOperator(operatorAsset)]);
  const canvas = document.createElement("canvas");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  // Low, close and off-centre: the operator looks down the lane with the
  // lamps behind, and the lower left stays empty for the title.
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33, width / height, 0.1, 40);
  camera.position.set(-0.6, 1.0, 2.75);
  camera.lookAt(-0.68, 1.22, -4);
  camera.updateMatrixWorld(true);
  const rig = new T.Group();
  scene.add(rig);
  const operator = hero(rig);
  const kit = fresh();
  kit.index = 0;
  Object.assign(kit.worn, { helmet: "heavyHelmet", vest: "vest", pack: "pack" });
  kit.mods[0] = { optic: "greenDot", grip: "grip", muzzle: "phantom" };
  operator.dress(kit);
  operator.animate(0.6, newGait(), { rest: 1, dt: 0.016 });
  operator.root.position.set(0.2, 0, 0);
  operator.body.scale.x = -Math.abs(operator.body.scale.x);
  operator.shadow.visible = false;
  rig.rotation.y = Math.PI - 0.62;

  // Almost a silhouette. Only the edges catch the lamps and the alarm.
  const back = new T.DirectionalLight(0x9df5dc, 6.5);
  back.position.set(-1.1, 3.4, -2.2);
  const side = new T.DirectionalLight(0xff5a38, 2.6);
  side.position.set(3, 1.1, -1.7);
  const front = new T.DirectionalLight(0xd8fff2, 0.6);
  front.position.set(-3, 3, 2);
  scene.add(back, side, front, new T.HemisphereLight(0x9fc3da, 0x14191c, 0.13));

  const depot = hangar(renderer);
  depot.expose(camera, 0);
  renderer.autoClear = false;
  renderer.clear();
  depot.draw(4, { x: 0.69, still: true, dim: 0.95 });
  renderer.render(scene, camera);
  return canvas.toDataURL("image/webp", quality);
}
