// The crate of the supply drop with its parachute and the smoke that marks it.
import * as T from "three";
import { bake, box, cyl, glow, group } from "./art.js";
import { dropAltitude } from "./airdrop.js";
import { elevation } from "./terrain.js";

export const crateSize = { w: 1.7, h: 1.05, d: 1.2 };
export function airdropScene(scene) {
  const root = group(scene),
    crate = group(root),
    chute = group(root);
  const { w, h, d } = crateSize;
  box(crate, 0x5d4a86, 0, h / 2, 0, w, h - 0.12, d, 0.03);
  for (const y of [0.05, h - 0.05]) box(crate, 0x2a2d33, 0, y, 0, w + 0.06, 0.1, d + 0.06, 0.02);
  for (const x of [-0.55, 0.55]) box(crate, 0xe8b33a, x, h / 2, 0, 0.12, h + 0.02, d + 0.03, 0.01);
  for (const x of [-w / 2, w / 2])
    for (const z of [-d / 2, d / 2]) box(crate, 0x2a2d33, x, h / 2, z, 0.1, h, 0.1, 0.02);
  bake(crate);
  // Ten gores in two colours, open at the bottom.
  const panels = 10;
  for (let i = 0; i < panels; i++) {
    const gore = new T.Mesh(
      new T.SphereGeometry(3.4, 4, 8, (i / panels) * Math.PI * 2, (Math.PI * 2) / panels, 0, Math.PI * 0.42),
      new T.MeshStandardMaterial({
        color: i % 2 ? 0xe7e2d2 : 0xc8542c,
        side: T.DoubleSide,
        roughness: 0.9,
      }),
    );
    gore.position.y = 3.6;
    chute.add(gore);
    const a = (i / panels) * Math.PI * 2,
      rim = new T.Vector3(3.29 * Math.cos(a), 4.45, 3.29 * Math.sin(a)),
      knot = new T.Vector3(0, h + 0.1, 0),
      line = cyl(chute, 0xd8d3c4, 0, 0, 0, 0.012, 0.012, rim.distanceTo(knot), 5);
    line.position.copy(rim).add(knot).multiplyScalar(0.5);
    line.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), rim.clone().sub(knot).normalize());
  }
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const puff = glow(root, 0, 0, 0, 1, 0xb060e8, 0);
    puff.material.blending = T.NormalBlending;
    return { puff, at: i / 9 };
  });
  root.visible = false;
  return {
    root,
    hide() {
      root.visible = false;
    },
    // `smoking` ends when somebody has emptied the crate.
    show(drop, time, smoking) {
      root.visible = true;
      const falling = drop.phase === "falling";
      chute.visible = falling;
      crate.position.y = chute.position.y = falling ? dropAltitude(drop) : 0;
      root.position.set(drop.x, elevation(drop.x, drop.z), drop.z);
      const sway = falling ? 0.05 * Math.sin(time * 1.3) : 0;
      chute.rotation.z = crate.rotation.z = sway;
      for (const { puff, at } of puffs) {
        const t = (time * 0.11 + at) % 1;
        puff.visible = smoking;
        puff.position.set(1.6 * t * t + 0.25 * Math.sin(9 * at + time * 0.6), crate.position.y + h + 11 * t, 0.8 * t);
        puff.scale.setScalar(1 + 3.4 * t);
        puff.material.opacity = 0.55 * Math.min(1, t * 9) * (1 - t);
      }
    },
  };
}
