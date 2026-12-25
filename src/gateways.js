import * as T from "three";
import { bake, box, cyl, flat, glow, group, pi, shadeTexture } from "./art.js";
import { setWall } from "./collision.js";
import { finish } from "./surfaces.js";
import { tunnels, limit } from "./sector.js";
import { exit, exits } from "./rules.js";

export function gateways(scene, stat, { block, label }) {
  const lamps = flat(0xffe6c6),
    green = flat(0x84ffcc),
    smokeMap = shadeTexture();
  // One light serves the open gate. It always stays
  // in the scene: a change in the number of visible lights recompiles every
  // lit material, which stalled the raid on the way to an exit.
  const pool = new T.PointLight(0x36ff99, 0, 5.8, 1.8);
  scene.add(pool);
  const metal = 0x303b3d,
    rust = 0x864939,
    plaster = 0x81847e;
  // A shutter with a red board seals the tunnel that stays closed.
  function shutter({ z, side }) {
    const root = group(scene),
      panel = group(root),
      X = side * (limit + 1.4);
    const wall = block(X, z, 0.5, 10, 5.6);
    box(panel, metal, X, 2.8, z, 0.24, 5.6, 10);
    for (let i = 0; i < 18; i++)
      box(panel, 0x6d3a31, X - side * 0.15, 0.2 + i * 0.31, z, 0.1, 0.2, 9.9);
    for (const s of [-1, 1])
      box(panel, 0x2a2f31, X - side * 0.2, 2.8, z + s * 4.8, 0.3, 5.6, 0.4);
    for (let i = -7; i <= 7; i++)
      box(panel, i % 2 ? 0xe2b23c : 0x23282a, X - side * 0.24, 0.9, z + i * 0.62, 0.1, 0.5, 0.62);
    bake(panel, 1e4);
    const board = label(
      "CLOSED",
      X - side * 0.32,
      3,
      z,
      5.4,
      1.7,
      "#7d211b",
      "#ffe9dc",
    );
    board.rotation.y = (-side * pi) / 2;
    root.add(board);
    const red = flat(0xff4a37);
    for (const s of [-1, 1]) {
      box(root, red, X - side * 0.34, 4.5, z + s * 2.4, 0.12, 0.26, 0.5);
      glow(root, X - side * 0.5, 4.5, z + s * 2.4, 1.8, 0xff3524, 0.55);
    }
    return (closed) => {
      root.visible = closed;
      setWall(wall, closed);
    };
  }
  const shutters = tunnels.map(shutter);
  let opened = null;
  const effects = tunnels.map(({ x, z, side, name }, index) => {
    const portal = side * limit,
      end = x + side * 13;
    // Each row of lights shares one mesh instead of a draw per fixture.
    const overhead = new T.InstancedMesh(
      new T.BoxGeometry(0.24, 0.08, 1.84),
      lamps,
      14,
    );
    const guides = new T.InstancedMesh(
      new T.BoxGeometry(0.36, 0.08, 0.08),
      green,
      14,
    );
    const transform = new T.Matrix4();
    let slot = 0;
    stat.add(overhead, guides);
    box(stat, plaster, x, 6.1, z, 26, 1, 11.6).userData.finish =
      finish.concrete;
    block(x, z, 26, 11.6, 6.6, 5.6, "stone");
    box(stat, 0x44484a, x - side * 3, 0.008, z, 32, 0.016, 10).userData.finish =
      finish.concrete;
    for (const s of [-1, 1]) {
      const wall = z + s * 5;
      box(stat, plaster, x, 2.8, wall + s * 0.4, 26, 5.6, 0.8).userData.finish =
        finish.concrete;
      block(x, wall + s * 0.4, 26, 0.8, 5.6, 0, "stone");
      box(stat, metal, x, 0.9, wall, 25.96, 1.8, 0.06);
      box(stat, rust, x, 1.85, wall, 25.96, 0.14, 0.08);
      box(stat, 0xa7a695, x - side * 3, 0.024, z + s * 4.2, 32, 0.012, 0.12);
      for (let i = -3; i <= 3; i++) {
        const X = x + i * 4.15;
        box(stat, metal, X, 2.8, wall - s * 0.05, 0.32, 5.6, 0.21);
        if (s > 0) box(stat, metal, X, 5.51, z, 0.32, 0.23, 10);
        overhead.setMatrixAt(
          slot,
          transform.makeTranslation(X, 5.37, z + s * 2.35),
        );
        guides.setMatrixAt(
          slot,
          transform.makeTranslation(X, 0.19, wall - s * 0.15),
        );
        slot++;
        for (let j = 0; j < 2; j++)
          box(
            stat,
            0xb7af94,
            X,
            1 + j * 0.42,
            wall - s * 0.17,
            0.33,
            0.15,
            0.04,
          );
      }
      label(
        name + "   /   EVAC",
        x,
        3.35,
        // In front of the pillars, one of which stands behind the board.
        wall - s * 0.18,
        4.7,
        1.12,
        "#214137",
        "#a1ffdc",
      ).rotation.y = s > 0 ? pi : 0;
    }
    for (const n of [6, 10, 14, 18])
      box(stat, 0xc0ba9e, x - side * n, 0.025, z, 2.35, 0.012, 0.14);
    box(stat, metal, portal, 5.52, z, 0.55, 1.86, 11.9);
    label(
      name + "   TUNNEL",
      portal - side * 0.3,
      5.51,
      z,
      6,
      1.28,
      "#233e35",
      "#95e1c0",
    ).rotation.y = (-side * pi) / 2;
    box(stat, metal, end, 2.8, z, 0.4, 5.6, 10);
    block(end, z, 0.6, 10, 5.6);
    for (let i = -9; i <= 9; i++)
      box(stat, 0x4c5754, end - side * 0.24, 2.8, z + i * 0.5, 0.14, 5.5, 0.43);
    for (const h of [0.6, 2.2, 4.9])
      box(stat, rust, end - side * 0.33, h, z, 0.12, 0.18, 10);
    label(
      "EVAC",
      end - side * 0.4,
      3.56,
      z,
      4.6,
      1.42,
      "#20322e",
      "#ccfce2",
    ).rotation.y = (-side * pi) / 2;
    const fx = group(scene, x, 0, z);
    for (let j = 0; j < 28; j++) {
      const a = (j * pi) / 14;
      box(
        stat,
        0xc1ccba,
        x + Math.sin(a) * exit.r,
        0.03,
        z + Math.cos(a) * exit.r,
        0.55,
        0.014,
        0.15,
      ).rotation.y = a;
    }
    cyl(stat, metal, x, 0.075, z, 0.22, 0.29, 0.14, 18);
    cyl(stat, rust, x, 0.25, z, 0.075, 0.075, 0.34);
    cyl(fx, green, 0, 0.51, 0, 0.04, 0.1, 0.26);
    const halo = glow(fx, 0, 0.57, 0, 3.4, 0x39ff96);
    glow(fx, 0, 0.51, 0, 1.04, 0xfaffed, 1);
    const smoke = Array.from({ length: 15 }, () => {
      const puff = new T.Sprite(
        new T.SpriteMaterial({
          map: smokeMap,
          color: 0x5ef7ae,
          depthWrite: false,
          transparent: true,
        }),
      );
      fx.add(puff);
      return puff;
    });
    const sparks = Array.from({ length: 18 }, () =>
      box(fx, green, 0, 0, 0, 0.016, 0.084, 0.016),
    );
    return (time, pos) => {
      fx.visible =
        exits[index] === opened && Math.hypot(pos.x - x, pos.z - z) < 65;
      if (!fx.visible) return;
      const f = 0.8 + 0.12 * Math.sin(time * 34) + 0.08 * Math.sin(time * 51);
      halo.material.opacity = f;
      pool.position.set(x, 0.85, z);
      pool.intensity = 10 * f;
      smoke.forEach((p, i) => {
        const t = (time * 0.39 + i / smoke.length) % 1;
        p.position.set(
          t * (0.6 * Math.sin(i + time) + side * 0.8),
          0.56 + t * 4.65,
          t * 0.61 * Math.cos(2 * i + time),
        );
        p.scale.setScalar(0.55 + t * 2.65);
        p.material.opacity = (1 - t) * 0.46;
      });
      sparks.forEach((p, i) => {
        const t = (time * (1.15 + 0.03 * i) + i / 18) % 1;
        p.position.set(
          t * Math.cos(i * 13.8) * 0.72,
          0.48 + t * (3.4 - 2.6 * t),
          t * Math.sin(i * 9.3) * 0.8,
        );
        p.scale.y = 0.09 * (1 - t);
        p.rotation.z = -Math.cos(i * 13.8) * t;
      });
    };
  });
  return {
    animate(time, pos) {
      pool.intensity = 0;
      effects.forEach((update) => update(time, pos));
    },
    open(exit) {
      opened = exit;
      shutters.forEach((close, i) => close(exits[i] !== exit));
    },
  };
}
