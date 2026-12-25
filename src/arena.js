// The imported props and static arena share spatial batches.
import { updateStaticDetail } from "./detail.js";
import * as T from "three";
import { V, bake, group } from "./art.js";
import { placeProp } from "./assets/props.js";
import { placeFreight } from "./placeFreight.js";
import {
  arenaDepth,
  arenaWidth,
  home,
  layout,
  perimeter,
  freight,
} from "./tdm.js";

function marker() {
  const can = document.createElement("canvas");
  can.width = can.height = 64;
  const c = can.getContext("2d");
  c.beginPath();
  c.moveTo(8, 16);
  c.lineTo(32, 48);
  c.lineTo(56, 16);
  c.lineTo(32, 28);
  c.closePath();
  c.lineWidth = 5;
  c.strokeStyle = "#0d2238";
  c.stroke();
  c.fillStyle = "#63b7ff";
  c.fill();
  const map = new T.CanvasTexture(can);
  map.colorSpace = T.SRGBColorSpace;
  return new T.SpriteMaterial({
    map,
    depthTest: false,
    depthWrite: false,
    sizeAttenuation: false,
    fog: false,
  });
}
let chevron;
// Teammates stay readable through cover, as in other team shooters.
export function teammateMark(root) {
  const sprite = new T.Sprite((chevron ??= marker()));
  sprite.position.y = 2.2;
  sprite.scale.setScalar(0.024);
  sprite.renderOrder = 20;
  root.add(sprite);
  return sprite;
}

export function createArena(scene) {
  const root = group(scene),
    solid = group(root);
  solid.userData.simple = true;
  root.visible = false;
  placeProp(solid, "freight", "Hall");
  // Diffuse daylight from the roof lights. Keep the opaque ceiling out
  // of the directional shadow pass, while cargo and walls cast shadows.
  const ceiling = placeProp(group(root), "freight", "Canopy");
  bake(ceiling, 200);
  ceiling.traverse((o) => {
    o.castShadow = false;
  });
  for (const item of freight) placeFreight(solid, item);
  const walls = [...layout, ...perimeter].map((w) => ({
    ...w,
    bounds: new T.Box3(
      new V(w.x - w.w / 2, w.y, w.z - w.d / 2),
      new V(w.x + w.w / 2, w.h, w.z + w.d / 2),
    ),
  }));
  const levels = [];
  bake(solid, 200, levels, true);

  // The background is drawn once. The minimap shows a moving part of it.
  const size = 380,
    scale = 7.6,
    reach = size / scale / 2;
  const planWidth = arenaWidth + 8,
    planDepth = arenaDepth + 8;
  const plan = document.createElement("canvas");
  plan.width = planWidth * scale;
  plan.height = planDepth * scale;
  const c = plan.getContext("2d");
  c.scale(scale, scale);
  c.fillStyle = "#1a2c38";
  c.fillRect(0, 0, planWidth, planDepth);
  c.translate(planWidth / 2, planDepth / 2);
  c.fillStyle = "#566570";
  c.fillRect(-arenaWidth / 2, -arenaDepth / 2, arenaWidth, arenaDepth);
  for (const [s, color] of [
    [1, "#3f8fe04d"],
    [-1, "#dd4a364d"],
  ]) {
    c.fillStyle = color;
    c.fillRect(-arenaWidth / 2, s > 0 ? arenaDepth / 2 - 5 : -arenaDepth / 2, arenaWidth, 5);
  }
  for (const { x, z, w, d, h, y, kind, angle } of layout) {
    if (y && kind !== "plank") continue;
    c.fillStyle =
      kind === "plank"
        ? "#d39b55"
        : kind === "stair"
          ? "#ffcd68"
          : h > 2
            ? "#e3e6e1"
            : "#a3adb0";
    c.save();
    c.translate(x, z);
    c.rotate(-(angle ?? 0));
    c.fillRect(-w / 2, -d / 2, w, d);
    c.restore();
  }
  function drawMap(canvas, me, yaw, dots) {
    const g = canvas.getContext("2d");
    g.save();
    g.fillStyle = "#1a2c38";
    g.fillRect(0, 0, size, size);
    const hold = (v, half) =>
      half > 0 ? Math.max(-half, Math.min(half, v)) : 0;
    g.translate(size / 2, size / 2);
    g.scale(scale, scale);
    g.translate(
      -hold(me.x, planWidth / 2 - reach),
      -hold(me.z, planDepth / 2 - reach),
    );
    g.drawImage(plan, -planWidth / 2, -planDepth / 2, planWidth, planDepth);
    g.lineWidth = 0.35;
    g.strokeStyle = "#0d1c28";
    for (const { x, z, team } of dots) {
      g.fillStyle = team === home ? "#63b7ff" : "#ff5a44";
      g.beginPath();
      g.arc(x, z, 1.25, 0, 7);
      g.fill();
      g.stroke();
    }
    g.translate(me.x, me.z);
    g.rotate(yaw);
    g.fillStyle = "#fff";
    g.beginPath();
    g.moveTo(0, -2.6);
    g.lineTo(1.9, 2);
    g.lineTo(0, 1.1);
    g.lineTo(-1.9, 2);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
  return {
    root,
    walls,
    drawMap,
    updateDetail: (camera, zoom) => updateStaticDetail(levels, camera, zoom),
  };
}
