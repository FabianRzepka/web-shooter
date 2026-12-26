// What the raider at the exit leaves around his nest: a mat, casings and a can.
// Whoever looks before running for the tunnel can find him by it.
import { bake, box, cyl, group } from "./art.js";

const half = Math.PI / 2;
export function campNest(scene) {
  const root = group(scene);
  // The mat lies flat behind him, and his front points towards -z.
  box(root, 0x4a4f38, 0, 0.025, 0.55, 0.75, 0.03, 1.5, 0.01);
  cyl(root, 0x5d6346, 0, 0.09, 1.36, 0.08, 0.08, 0.72, 14).rotation.z = half;
  // Casings to the right of the gun, where the bolt throws them.
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.12 + 0.05 * i,
      shell = cyl(root, 0xd9a441, 0.75 + r * Math.cos(a), 0.022, -0.1 + r * Math.sin(a), 0.016, 0.018, 0.1, 8);
    shell.rotation.set(half, 0, a);
  }
  cyl(root, 0x1b2f8f, -0.62, 0.075, 0.1, 0.04, 0.04, 0.15, 14);
  cyl(root, 0xb9c3c8, -0.74, 0.04, 0.42, 0.04, 0.04, 0.15, 14).rotation.set(half, 0, 0.6);
  bake(root);
  root.visible = false;
  return root;
}
