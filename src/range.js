import { placeProp } from "./assets/props.js";
import { updateStaticDetail } from "./detail.js";
import { finish } from "./surfaces.js";
import * as T from "three";
import { group, mesh, bake, box, flat, V } from "./art.js";

import { categories } from "./shop.js";
import { items, plateHP } from "./rules.js";
import { lanes, radius, sprayWall, testKits } from "./targets.js";

// Each armour tier stands at 10, 30 and 50 m: dummy i is tier i % 3, row i / 3.
export const dummyRanges = [10, 30, 50];
export const dummyCount = testKits.length * dummyRanges.length;
export const dummyTier = (i) => i % testKits.length;
export const dummyRange = (i) => dummyRanges[Math.floor(i / testKits.length)];
export function dummyX(i) {
  return 3.5 + 1.65 * dummyTier(i);
}
export const dummyZ = (i) => 20 - dummyRange(i);
function decal(root, x, y, z, w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = Math.round((512 * h) / w);
  paint(canvas.getContext("2d"), canvas.height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const sign = mesh(
    root,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, alphaTest: 0.45 }),
    x,
    y,
    z,
  );
  sign.castShadow = false;
}
export function createRange(scene) {
  const root = group(scene),
    solid = group(root),
    walls = [];
  root.visible = false;
  const wall = (x, z, w, h, d) => {
    box(solid, 0x344656, x, h / 2, z, w, h, d, 0.07).userData.finish =
      finish.siding;
    walls.push({
      x,
      z,
      w,
      h,
      d,
      y: 0,
      bounds: new T.Box3(
        new V(x - w / 2, 0, z - d / 2),
        new V(x + w / 2, h, z + d / 2),
      ),
    });
  };
  box(solid, 0x737e81, 0, -0.12, -4, 34, 0.24, 72).userData.finish =
    finish.concrete;
  wall(0, -35, 26, 6, 1);
  wall(0, 28, 26, 5, 1);
  for (let i = -6; i <= 6; i++) {
    box(
      solid,
      0x45535d,
      i * 1.96,
      2.95,
      -34.44,
      1.9,
      5.9,
      0.15,
      0.046,
    ).userData.finish = finish.concrete;
    box(solid, 0xf6a335, i * 1.96, 4.9, -34.34, 1.9, 0.26, 0.12);
  }
  for (const s of [-1, 1]) {
    wall(12 * s, -3.5, 1, 4, 63);
    box(solid, 0xe39c3c, 11.44 * s, 2.84, -3.5, 0.13, 0.24, 63);
    for (let z = -34; z < 28; z += 4) {
      box(solid, 0x1d303f, 11.37 * s, 2, z, 0.36, 4.3, 0.24, 0.048);
      box(solid, 0xabb5af, 11.37 * s, 4.12, z, 0.48, 0.12, 3.98);
      box(
        solid,
        0x273b4d,
        11.42 * s,
        0.52,
        z + 2,
        0.28,
        1,
        3.7,
        0.056,
      ).userData.finish = finish.concrete;
    }
    for (const x of [2.4, 8.6])
      box(solid, 0xf3da99, x * s, 0.004, -7, 0.065, 0.008, 54);
  }
  box(solid, 0x394857, 0, 0.005, 22.5, 22, 0.012, 10.8).userData.finish =
    finish.concrete;
  for (let i = -16; i <= 15; i++)
    box(solid, 0xfdb444, i * 0.66, 0.014, 17.55, 0.42, 0.009, 0.32).rotation.y =
      -0.45;
  box(solid, 0xffbb39, 0, 0.014, 20, 22, 0.01, 0.095);
  for (const [x, m] of lanes) {
    const z = 20 - m;
    for (let i = -11; i < 11; i++)
      box(solid, 0xe6e1ce, i, 0.006, z, 0.78, 0.01, 0.093);
    box(solid, 0x273443, x, 0.56, z - 0.12, 0.13, 1.1, 0.13);
    box(solid, 0x222d36, x, 0.11, z - 0.12, 1.42, 0.22, 0.71, 0.045);
    box(solid, 0xffab32, x, 0.14, z + 0.24, 0.88, 0.1, 0.036);
    decal(root, x, 1.61, z, 2 * radius, 2 * radius, (c) => {
      for (let i = 10; i >= 1; i--) {
        c.beginPath();
        c.arc(256, 256, 25.4 * i, 0, Math.PI * 2);
        c.fillStyle =
          i === 10
            ? "#172735"
            : i > 6
              ? "#f8f1d8"
              : i > 2
                ? "#1b2b39"
                : "#ff6626";
        c.fill();
        c.strokeStyle = i > 6 ? "#273541" : "#fff7dd";
        c.lineWidth = 2;
        c.stroke();
      }
      c.fillStyle = "#fff";
      c.fillRect(251, 251, 10, 10);
    });
    decal(root, x, 2.88, z, 1.54, 0.48, (c, h) => {
      c.fillStyle = "#142534";
      c.fillRect(0, 0, 512, h);
      c.fillStyle = "#ffbd37";
      c.fillRect(0, 0, 16, h);
      c.font = "900 110px Arial";
      c.textAlign = "center";
      c.fillText(m + " M", 256, h * 0.76);
    });
  }
  {
    const { x, metres, y, w, h } = sprayWall,
      z = 20 - metres;
    box(solid, 0x273443, x, (y - h / 2) / 2, z - 0.12, 0.13, y - h / 2, 0.13);
    box(solid, 0x222d36, x, 0.11, z - 0.12, 1.42, 0.22, 0.71, 0.045);
    decal(root, x, y, z, w, h, (c, px) => {
      c.fillStyle = "#e9e4d2";
      c.fillRect(0, 0, 512, px);
      c.strokeStyle = "#b9b29b";
      c.lineWidth = 2;
      for (let i = 1; i < 11; i++) {
        c.beginPath();
        c.moveTo((512 * i) / 11, 0);
        c.lineTo((512 * i) / 11, px);
        c.moveTo(0, (px * i) / 11);
        c.lineTo(512, (px * i) / 11);
        c.stroke();
      }
      c.strokeStyle = "#ff6626";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(256, px / 2 - 40);
      c.lineTo(256, px / 2 + 40);
      c.moveTo(216, px / 2);
      c.lineTo(296, px / 2);
      c.stroke();
    });
    decal(root, x, y + h / 2 + 0.3, z, 1.54, 0.48, (c, px) => {
      c.fillStyle = "#142534";
      c.fillRect(0, 0, 512, px);
      c.fillStyle = "#ffbd37";
      c.fillRect(0, 0, 16, px);
      c.font = "900 92px Arial";
      c.textAlign = "center";
      c.fillText("SPRAY " + metres + " M", 256, px * 0.74);
    });
  }
  for (let d = 0; d < dummyCount; d++) {
    const i = dummyTier(d),
      kit = testKits[i],
      x = dummyX(d),
      z = dummyZ(d);
    box(solid, 0x243546, x, 0.04, z, 1.3, 0.08, 0.9, 0.03);
    const color = [0xc39c68, 0x87a575, 0xf5a83b][i];
    box(solid, color, x, 0.076, z + 0.45, 1.26, 0.04, 0.02);
    decal(root, x, 2.25, z, 1.42, 0.36, (c, h) => {
      c.fillStyle = "#101e2c";
      c.fillRect(0, 0, 512, h);
      c.fillStyle = "#" + color.toString(16);
      c.fillRect(0, 0, 12, h);
      c.font = "bold " + (dummyRange(d) > 10 ? 47 : 61) + "px Arial";
      c.textAlign = "center";
      c.fillText(
        "K-" +
          (i + 1) +
          "   /   " +
          items[kit.vest].plates +
          " PLATE" +
          (i ? "S" : "") +
          (dummyRange(d) > 10 ? "  ·  " + dummyRange(d) + " M" : ""),
        256,
        h * 0.68,
      );
    });
  }
  const chest = {
    x: -1.55,
    z: 18.08,
    h: 0.78,
    type: "arms",
    loot: [],
    sparkles: [],
    fx: group(root),
  };
  wall(chest.x, chest.z, 1.3, chest.h, 0.76);
  placeProp(group(solid, chest.x, 0, chest.z), "armory");
  decal(root, chest.x, 0.397, chest.z + 0.407, 0.82, 0.23, (c, h) => {
    c.fillStyle = "#182435";
    c.fillRect(0, 0, 512, h);
    c.fillStyle = "#ffcc47";
    c.font = "900 79px Arial";
    c.textAlign = "center";
    c.fillText("ARMORY", 256, h * 0.69);
  });
  const levels = [];
  bake(solid, 16, levels, true);
  const holes = new T.InstancedMesh(
    new T.RingGeometry(0.012, 0.036, 10),
    flat(0xffbc2c),
    180,
  );
  const mark = new T.Matrix4();
  holes.frustumCulled = false;
  root.add(holes);
  const score = document.getElementById("score");
  let hits, bulls, shots;
  function paint() {
    score.textContent =
      hits +
      " / " +
      shots +
      " hits   ·   " +
      (shots ? Math.round((hits / shots) * 100) : 0) +
      "%   ·   " +
      bulls +
      (bulls === 1 ? " bullseye" : " bullseyes");
  }
  function reset() {
    chest.loot = Object.values(categories).flat();
    document.getElementById("dummyStats").textContent = "";
    shots = hits = bulls = 0;
    holes.count = 0;
    paint();
  }
  reset();
  return {
    root,
    walls,
    chest,
    updateDetail: (camera, zoom) => updateStaticDetail(levels, camera, zoom),
    reset,
    hitDummy(bot, clock) {
      hits++;
      paint();
      bot.firstHit ??= clock;
      bot.hitCount++;
      const vest = items[bot.worn.vest],
        hat = items[bot.worn.helmet];
      const result = bot.hp
        ? bot.hp +
          " HP · " +
          (vest?.hp ?? 0) / plateHP +
          " plates · K-" +
          (dummyTier(bot.i) + 1) +
          " " +
          (hat?.durability ?? 0) +
          "%"
        : "TTK " + Math.round((clock - bot.firstHit) * 1000) + " ms";
      document.getElementById("dummyStats").textContent =
        "Tier " +
        (dummyTier(bot.i) + 1) +
        " · " +
        dummyRange(bot.i) +
        " m · " +
        bot.hitCount +
        " hits · " +
        result;
    },
    fired() {
      shots++;
      paint();
    },
    record(board, at) {
      const cap = holes.instanceMatrix.count;
      holes.setMatrixAt(
        hits % cap,
        mark.makeTranslation(at.x, at.y, at.z + 0.009),
      );
      holes.count = Math.min(hits + 1, cap);
      holes.instanceMatrix.needsUpdate = true;
      hits++;
      if (board.bull) bulls++;
      paint();
    },
  };
}
