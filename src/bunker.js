import * as T from "three";
import { bake, box, cyl, flat, glow, group, pi, rod } from "./art.js";
import { finish } from "./surfaces.js";
import { groundDepth, groundWidth } from "./terrain.js";
import { doorSet } from "./doors.js";
import {
  back,
  blastDoor,
  bunkerWalls,
  clear,
  corridor,
  east,
  entrance,
  front,
  furniture,
  isRed,
  lamps,
  service,
  shafts,
  top,
  vaults,
  vaultWalls,
  west,
} from "./bunkerPlan.js";

const concrete = 0x7d8584,
  inside = 0x8d9896,
  dark = 0x2b3437,
  steel = 0x4c5a5e,
  band = 0x3f5f58,
  hazard = 0xd9a92c,
  rust = 0x7c4a34,
  olive = 0x59634a;

// The building of the south-east location. Everything that never moves goes
// into the static batches of the map. The doors return as a switchable set.
export function buildBunker(scene, stat, { block, label, earth }) {
  const slab = (color, code, ...at) => {
    const m = box(stat, color, ...at);
    m.userData.finish = code;
    return m;
  };
  // A box from its lower edge upwards.
  const on = (color, code, x, y, z, w, h, d, r) =>
    slab(color, code, x, y + h / 2, z, w, h, d, r);

  for (const w of bunkerWalls) {
    block(w.x, w.z, w.w, w.d, w.h, w.y, w.surface);
    if (["furniture", "shaft", "blast"].includes(w.kind)) continue;
    // The grass sheet covers the concrete of the roof.
    const high = w.kind === "roof" ? w.h - 0.1 : w.h;
    // Lintels in the shell share their faces with the roof, so also its paint.
    const inner = Math.min(w.w, w.d) < 0.5;
    on(inner ? inside : concrete, finish.concrete, w.x, w.y, w.z, w.w, high - w.y, w.d);
    if (w.kind === "bank" || (w.kind === "wall" && w.h > top))
      on(dark, finish.concrete, w.x, w.h, w.z, w.w, 0.12, w.d + 0.16);
    if (w.kind !== "partition") continue;
    // Painted lower half with a worn line above it.
    on(band, finish.concrete, w.x, 0, w.z, w.w - 0.02, 1.15, w.d + 0.03);
    on(hazard, 0, w.x, 1.15, w.z, w.w - 0.02, 0.05, w.d + 0.04);
  }
  // The same paint on the inner faces of the outer walls.
  const lining = (x, z, w, d) => {
    on(band, finish.concrete, x, 0, z, w, 1.15, d);
    on(hazard, 0, x, 1.15, z, w + 0.01, 0.05, d + 0.01);
  };
  lining(west + 0.31, (front + back) / 2 + 0.15, 0.03, back - front - 0.9);
  for (const [z0, z1] of [
    [front + 0.6, service.z - service.w / 2],
    [service.z + service.w / 2, back - 0.3],
  ])
    lining(east - 0.31, (z0 + z1) / 2, 0.03, z1 - z0);
  lining((west + east) / 2, back - 0.31, east - west - 0.6, 0.03);
  for (const [x0, x1] of [
    [west + 0.3, entrance.x - entrance.w / 2],
    [entrance.x + entrance.w / 2, east - 0.3],
  ])
    lining((x0 + x1) / 2, front + 0.61, x1 - x0, 0.03);

  // Floor, threshold and the slab of the sunken way to the service exit.
  slab(0x5b6466, finish.concrete, 80, 0.02, 97.12, 29, 0.04, 22.96);
  slab(0x6d716c, finish.concrete, 98, 0.015, service.z, 7, 0.03, 4);
  slab(0x6d716c, finish.concrete, entrance.x, 0.015, front - 2, 7, 0.03, 4);
  for (const s of [-1, 1]) slab(hazard, 0, 80, 0.045, service.z + s * 1.62, 27, 0.012, 0.09);

  // Grass continues over the roof with the texture of the ground below it.
  const sheet = new T.PlaneGeometry(30, back + 1 - front - 0.6, 30, 22);
  sheet.rotateX(-pi / 2);
  sheet.translate(80, top, (back + 1 + front + 0.6) / 2);
  const { position, uv } = sheet.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(
      i,
      position.getX(i) / groundWidth + 0.5,
      0.5 - position.getZ(i) / groundDepth,
    );
  const roof = new T.Mesh(sheet, earth);
  roof.receiveShadow = true;
  scene.add(roof);
  for (const { x, z, w, h } of shafts) {
    on(concrete, finish.concrete, x, top, z, w, h - top - 0.25, w);
    on(dark, 0, x, h - 0.25, z, w + 0.35, 0.25, w + 0.35, 0.04);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        on(0x182023, 0, x, top + 0.28 + i * 0.18, z + s * (w / 2 + 0.01), w - 0.35, 0.08, 0.03);
  }

  // Front: a deep steel frame, its open blast door and buttresses.
  const face = front - 0.4;
  for (const s of [-1, 1]) {
    const x = entrance.x + s * (entrance.w / 2 + 0.24);
    on(steel, 0, x, 0, face - 0.12, 0.5, entrance.h + 0.4, 0.34, 0.03);
    for (let i = 0; i < 5; i++)
      on(i % 2 ? 0x23292b : hazard, 0, x, 0.3 + i * 0.32, face - 0.3, 0.42, 0.32, 0.03);
    on(steel, 0, entrance.x + s * (entrance.w / 2 - 0.03), 0, front + 0.1, 0.06, entrance.h, 1.06);
  }
  on(steel, 0, entrance.x, entrance.h - 0.02, face - 0.12, entrance.w + 1, 0.44, 0.36, 0.03);
  on(dark, finish.concrete, entrance.x, 3.36, face - 0.6, entrance.w + 2.2, 0.24, 1.3);
  for (const x of [67.2, 72.4, 85.4, 90, 93.6]) {
    on(0x6f7776, finish.concrete, x, 0, face - 0.28, 0.8, 4.4, 0.56);
    on(dark, finish.concrete, x, 4.4, face - 0.24, 0.9, 0.14, 0.62);
  }
  const { x: bx, z: bz, w: bw, d: bd, h: bh } = blastDoor;
  on(0x56635f, finish.siding, bx, 0.1, bz, bw, bh - 0.1, bd, 0.05);
  for (const y of [0.5, 1.5, 2.5]) on(dark, 0, bx, y, bz - bd / 2 - 0.05, bw - 0.2, 0.2, 0.12);
  for (const s of [-1, 1]) on(dark, 0, bx + s * 1.25, 0.2, bz - bd / 2 - 0.04, 0.18, bh - 0.4, 0.1);
  const wheel = cyl(stat, hazard, bx, 1.68, bz - bd / 2 - 0.2, 0.34, 0.34, 0.07, 20);
  wheel.rotation.x = pi / 2;
  label("BUNKER", entrance.x, 4.28, face - 0.03, 4.6, 1.1, "#b08a3c", "#fff4d8").rotation.y = pi;

  // Service exit.
  for (const s of [-1, 1])
    on(steel, 0, east + 1.05, 0, service.z + s * (service.w / 2 + 0.16), 0.34, service.h + 0.3, 0.34);
  on(steel, 0, east + 1.05, service.h - 0.02, service.z, 0.36, 0.36, service.w + 0.66);
  label("SERVICE", east + 1.04, 3.55, service.z, 2.4, 0.72, "#2b3437", "#e8d9b8").rotation.y = pi / 2;

  // Beams, pipes and cable trays under the ceiling.
  for (const z of [89.4, 92.2, 95]) on(0x59625f, finish.concrete, 80, clear - 0.17, z, 27.3, 0.17, 0.34);
  for (const x of [68, 73.5, 79, 84.5, 90]) on(0x59625f, finish.concrete, x, clear - 0.17, 99, 0.34, 0.17, 3.7);
  for (const z of [103.4, 105.8]) on(0x59625f, finish.concrete, 80, clear - 0.17, z, 27.3, 0.17, 0.3);
  for (const [y, z, r, color] of [
    [3.02, 97.4, 0.09, rust],
    [2.8, 97.32, 0.05, steel],
    [3.2, 100.6, 0.07, steel],
  ])
    rod(stat, color, [west + 0.3, y, z], [east - 0.3, y, z], r, r, 10);
  for (const [x, r] of [[86.45, 0.1], [86.7, 0.06]])
    rod(stat, x === 86.45 ? rust : steel, [x, 2.95, front + 0.6], [x, 2.95, 96.85], r, r, 10);
  label("MACHINE ROOM", 90, 2.72, corridor.north + 0.17, 2.3, 0.44, "#2b3437", "#e8d9b8");
  label("CREW", 70, 2.72, corridor.north + 0.17, 1.6, 0.44, "#2b3437", "#e8d9b8");
  label("EXIT", 80, 2.72, corridor.north + 0.17, 1.6, 0.44, "#7d211b", "#ffe9dc");

  // Lamps glow by themselves. Their light is part of the material, see
  // daylight.js, so no light ever joins or leaves the scene.
  const tubes = [false, true].map((red) => {
    const list = lamps.filter((l) => isRed(l) === red);
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(red ? 0.5 : 1.5, red ? 0.13 : 0.05, 0.14),
      flat(red ? 0xff4a30 : 0xc4fff0),
      list.length,
    );
    const at = new T.Matrix4();
    list.forEach(({ at: [x, y, z] }, i) => {
      at.identity();
      if (x > 93) at.makeRotationY(pi / 2);
      mesh.setMatrixAt(i, at.setPosition(x, red ? y : y - 0.05, z));
      if (!red) on(dark, 0, x, y - 0.03, z, 1.66, 0.12, 0.3);
    });
    scene.add(mesh);
    return mesh;
  });
  // Seen only from close by, like the porch lights of the halls.
  const halos = lamps
    .filter(isRed)
    .map(({ at: [x, y, z] }) => glow(scene, x, y, z - (x > 93 ? 0 : 0.1), 1.1, 0xff3a22, 0.3));

  for (const item of furniture) furnish[item.id](on, stat, item);

  // Sliding doors on a rail in the corridor, each with a card reader.
  const doors = doorSet(
    vaults.map(({ id, x, z, w, h }, i) => {
      const at = z - 0.25;
      on(dark, 0, x + 1.15, h + 0.1, at, 5, 0.12, 0.16);
      // The frame reaches 2 cm into the opening. Level with the wall, both
      // surfaces would flicker.
      for (const s of [-1, 1]) on(steel, 0, x + s * (w / 2 + 0.05), 0, z, 0.14, h + 0.06, 0.38);
      on(steel, 0, x, h - 0.02, z, w + 0.24, 0.12, 0.38);
      const plate = label(id, x, h + 0.49, z - 0.27, 0.8, 0.56, "#b08a3c", "#20272a");
      plate.rotation.y = pi;
      const leaf = group(scene, x, 0, at);
      // bake() splits at zero, so the parts stand far from it.
      const panel = group(leaf, -50, 0, -50);
      const part = (color, code, u, y, off, pw, ph, pd) =>
        (box(panel, color, 50 + u, y, 50 + off, pw, ph, pd).userData.finish = code);
      part(0x5c6a6c, finish.siding, 0, h / 2 + 0.04, 0, w + 0.24, h, 0.12);
      for (const y of [0.3, 1.24, 2.2]) part(dark, 0, 0, y, -0.08, w + 0.1, 0.14, 0.06);
      for (const s of [-1, 1]) part(dark, 0, s * 1.06, h / 2, -0.07, 0.12, h - 0.1, 0.06);
      for (let k = -3; k <= 3; k++) part(k % 2 ? 0x23292b : hazard, 0, k * 0.3, 0.62, -0.075, 0.3, 0.16, 0.04);
      bake(panel, 1e4);
      const lamp = flat(0xff3322);
      on(0x20282b, 0, x - 1.55, 1.12, z - 0.2, 0.26, 0.42, 0.1);
      on(0x9fb4b0, 0, x - 1.55, 1.18, z - 0.26, 0.17, 0.13, 0.02);
      const eye = box(scene, lamp, x - 1.55, 1.46, z - 0.26, 0.13, 0.06, 0.03);
      eye.castShadow = false;
      const halo = glow(scene, x - 1.55, 1.46, z - 0.32, 0.42, 0xff3322, 0.45);
      return {
        id,
        wall: block(x, z, w, vaultWalls[i].d, h, 0, "metal"),
        show(shut) {
          leaf.position.x = x + (shut ? 0 : w + 0.15);
          lamp.color.setHex(shut ? 0xff3322 : 0x4dffb0);
          halo.material.color.setHex(shut ? 0xff3322 : 0x39ff96);
        },
      };
    }),
  );
  const glows = [...tubes, ...halos];
  return {
    doors,
    // The card reader of the locked door, for the prompt.
    readerAt(sealed) {
      const { x, z } = vaults.find((v) => v.id === sealed);
      return { reader: true, x: x - 0.4, z: z - 0.35, y: 0, h: 1.8, loot: [] };
    },
    update(camera, zoom) {
      const near =
        Math.hypot(camera.position.x - 80, camera.position.z - 97) < 60 * zoom;
      for (const node of glows) node.visible = near;
    },
  };
}

const furnish = {
  barrier(on, stat, { x, z, w, d, h }) {
    on(0x84827a, finish.concrete, x, 0, z, w, h, d, 0.04);
    on(0x5c5b55, finish.concrete, x, 0, z, w + 0.1, 0.36, d + 0.16, 0.04);
    for (const s of [-1, 1])
      on(hazard, 0, x + (w > d ? s * (w / 2 - 0.2) : 0), h - 0.22, z + (w > d ? 0 : s * (d / 2 - 0.2)), w > d ? 0.2 : w + 0.02, 0.24, w > d ? d + 0.02 : 0.2);
  },
  generator(on, stat, { x, z, w, d, h }) {
    on(dark, 0, x, 0, z, w, 0.24, d);
    on(0x5f7a52, finish.siding, x, 0.24, z, w - 0.12, h - 0.5, d - 0.3, 0.05);
    on(0x48603f, 0, x, h - 0.26, z, w, 0.12, d - 0.1, 0.03);
    for (let i = 0; i < 6; i++)
      on(0x1c2523, 0, x - w / 2 + 0.04, 0.62 + i * 0.13, z - 0.7, 0.06, 0.06, 1.1);
    on(0x222b2d, 0, x - w / 2 + 0.03, 0.8, z + 0.85, 0.08, 0.7, 0.8);
    for (let i = 0; i < 4; i++)
      on(i % 2 ? 0xd0b060 : 0x9cc4b4, 0, x - w / 2 - 0.02, 1.2, z + 0.58 + i * 0.18, 0.02, 0.1, 0.1);
    rod(stat, rust, [x + 0.4, h - 0.2, z - 1], [x + 0.4, clear, z - 1], 0.13, 0.13, 12);
    rod(stat, steel, [x - 0.3, h - 0.2, z + 1], [x - 0.3, clear, z + 1], 0.07, 0.07, 10);
  },
  tank(on, stat, { x, z, w, d, h }) {
    const shell = cyl(stat, 0x6f5a3c, x, 1, z, 0.62, 0.62, d - 0.2, 20);
    shell.rotation.x = pi / 2;
    for (const s of [-1, 0, 1]) {
      const ring = cyl(stat, dark, x, 1, z + s * 0.9, 0.65, 0.65, 0.09, 20);
      ring.rotation.x = pi / 2;
    }
    for (const s of [-1, 1]) on(dark, 0, x, 0, z + s * 0.9, w - 0.2, 0.55, 0.16);
    rod(stat, rust, [x, h - 0.2, z], [x, clear, z], 0.06, 0.06, 10);
  },
  bunk(on, stat, { x, z, w, d, h }) {
    for (const s of [-1, 1])
      for (const k of [-1, 1]) on(steel, 0, x + s * (w / 2 - 0.04), 0, z + k * (d / 2 - 0.04), 0.07, h, 0.07);
    for (const y of [0.38, 1.34]) {
      on(steel, 0, x, y, z, w - 0.04, 0.08, d - 0.04);
      on(olive, finish.canvas, x, y + 0.08, z, w - 0.12, 0.15, d - 0.14, 0.04);
      on(0xb9b59d, finish.canvas, x, y + 0.22, z - d / 2 + 0.32, w - 0.36, 0.11, 0.4, 0.04);
    }
  },
  cover(on, stat, { x, z, w, d, h }) {
    for (const s of [-1, 1]) {
      const u = x + (s * w) / 4;
      on(0x77603f, finish.wood, u, 0, z, w / 2 - 0.04, h - 0.03, d - 0.04, 0.02);
      for (const y of [0.05, h - 0.16]) on(0x8f7752, finish.boards, u, y, z, w / 2, 0.12, d);
      on(dark, 0, u, 0, z, 0.07, h, d + 0.02);
    }
  },
  shelf(on, stat, { x, z, w, d, h }) {
    for (const s of [-1, 1])
      for (const k of [-1, 1]) on(steel, 0, x + s * (w / 2 - 0.03), 0, z + k * (d / 2 - 0.03), 0.06, h, 0.06);
    const colors = [0x8a5a35, 0x55707a, olive, 0x9a8a60];
    for (const [i, y] of [0.14, 0.76, 1.38].entries()) {
      on(0x3b474a, 0, x, y, z, w - 0.02, 0.05, d - 0.02);
      for (let k = 0; k < 4; k++) {
        const n = (k * 7 + i * 5 + Math.round(x)) % 4;
        if (n === 3 && i) continue;
        on(colors[n], n % 2 ? 0 : finish.boards, x - w / 2 + 0.42 + k * 0.72, y + 0.05, z, 0.5 + 0.03 * n, 0.24 + 0.07 * n, d - 0.16);
      }
    }
  },
  table(on, stat, { x, z, w, d, h }) {
    for (const s of [-1, 1])
      for (const k of [-1, 1]) on(steel, 0, x + s * (w / 2 - 0.08), 0, z + k * (d / 2 - 0.08), 0.07, h - 0.06, 0.07);
    on(0x6d573c, finish.wood, x, h - 0.06, z, w, 0.06, d);
    on(0x2f3a38, 0, x - 0.6, h, z + 0.12, 0.7, 0.42, 0.42, 0.03);
    on(0x9cc4b4, 0, x - 0.7, h + 0.16, z - 0.1, 0.3, 0.16, 0.02);
    on(0xa9a68f, 0, x + 0.5, h, z - 0.08, 0.6, 0.015, 0.42);
  },
  barrels(on, stat, { x, z, w, h }) {
    for (const [u, v, color] of [
      [-0.42, 0.36, 0x7c4a34],
      [0.42, 0.4, 0x4d6570],
      [-0.1, -0.4, 0x59634a],
    ]) {
      cyl(stat, color, x + u, h / 2 - 0.05, z + v, 0.38, 0.38, h - 0.1, 18);
      for (const y of [0.3, 0.66, h - 0.08]) cyl(stat, dark, x + u, y, z + v, 0.395, 0.395, 0.04, 18);
    }
  },
};
