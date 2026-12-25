// The frag grenade: its flight, bounces and blast. No scene here. The caller
// passes `free(point, direction, length)`, the free way from a point, so tests
// can throw it in an empty room.
import { Vector3 } from "three";

// Seconds from the key to the release, and from the release to the blast.
export const windup = 0.35;
export const fuse = 2.6;
// Meters with the full blast, and the edge where nothing is left of it.
export const core = 1.5;
export const reach = 7;
export const power = 130;
// Shots carry further than this, but a blast wakes everybody around.
export const blastNoise = 45;
const speed = 15.5,
  loft = 2.6,
  gravity = 14,
  radius = 0.06;

export function throwFrag(from, direction) {
  const velocity = direction.clone().normalize().multiplyScalar(speed);
  velocity.y += loft;
  return { position: from.clone(), velocity, left: fuse, bounce: 0 };
}
const axis = new Vector3();
// Walls are boxes, so every axis bounces on its own. `bounce` is the speed of
// the hardest contact in this step, for the sound. Returns true for the blast.
export function stepFrag(frag, dt, free) {
  frag.bounce = 0;
  const time = Math.min(dt, frag.left);
  const steps = Math.ceil(time / (1 / 90)) || 1,
    h = time / steps;
  const { position, velocity } = frag;
  for (let n = 0; n < steps; n++) {
    velocity.y -= gravity * h;
    for (const k of ["x", "z", "y"]) {
      const way = velocity[k] * h;
      if (!way) continue;
      axis.set(0, 0, 0)[k] = Math.sign(way);
      const length = Math.abs(way) + radius;
      if (free(position, axis, length) >= length - 1e-6) {
        position[k] += way;
        continue;
      }
      const hit = Math.abs(velocity[k]);
      frag.bounce = Math.max(frag.bounce, hit);
      if (k === "y" && hit < 1.2) {
        // It rolls out instead of trembling on the ground.
        velocity.y = 0;
        const drag = Math.exp(-3.5 * h);
        velocity.x *= drag;
        velocity.z *= drag;
        continue;
      }
      velocity.multiplyScalar(0.72);
      velocity[k] *= -0.55;
    }
  }
  frag.left -= time;
  return frag.left <= 1e-9;
}
// The share of the blast that reaches somebody `distance` meters away.
export const blastShare = (distance) =>
  distance <= core ? 1 : Math.max(0, (reach - distance) / (reach - core));
export const blastPower = (distance) => Math.round(power * blastShare(distance));
