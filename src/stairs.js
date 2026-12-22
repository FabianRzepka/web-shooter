import { MathUtils } from "three";

// Normalize flights to rise along -Z. Derive pitch and landings from
// the same solid treads used by collision detection.
export function stairFlight(walls) {
  const steps = walls.filter((w) => w.stair).sort((a, b) => a.h - b.h);
  if (!steps.length) return null;
  const first = steps[0],
    last = steps.at(-1);
  const sign = first.z > last.z ? 1 : -1;
  const start = sign * first.z + first.d / 2;
  const end = sign * last.z - last.d / 2;
  const rise = last.h / steps.length;
  return {
    sign,
    x: first.x,
    width: first.w,
    sole(z) {
      // Bridge the riser over the length of the forefoot.
      const step = (start - z) / first.d;
      const base = Math.floor(step);
      const roll = MathUtils.smoothstep(step - base, 0, 0.15 / first.d);
      return MathUtils.clamp((base + roll) * rise, 0, last.h);
    },
    start,
    end,
    ramp: (z) =>
      MathUtils.clamp(((start - z) / first.d + 0.5) * rise, 0, last.h),
    tread: (z) =>
      MathUtils.clamp(Math.ceil((start - z) / first.d) * rise, 0, last.h),
  };
}

export function stairPace(g, target, arena = false) {
  if (!g.flight || !g.stairs) return 1;
  const speed = Math.hypot(target.x, target.z);
  if (!speed) return 1;
  const uphill = target.z * g.flight.sign < 0;
  // Keep the short freight approaches fast enough to sprint onto the roof.
  const factor = arena
    ? 0.76 + 0.1 * MathUtils.smoothstep(speed, 4.13, 6.45)
    : uphill ? 0.5 : 0.535;
  return 1 - (1 - factor) * g.stairs * Math.abs(target.z) / speed;
}

export function trackStairs(g, flight, pos, grounded, dt) {
  const z = pos.z * (flight?.sign ?? 1);
  const near =
    grounded &&
    flight &&
    Math.abs(pos.x - flight.x) < flight.width / 2 &&
    z < flight.start + 0.75 &&
    z > flight.end - 0.75 &&
    Math.abs(pos.y - flight.ramp(z)) < 0.4;
  g.flight = near ? flight : null;
  g.stairZ = z;
  g.stairs = near
    ? MathUtils.smoothstep(
        Math.min(flight.start - z, z - flight.end),
        -0.75,
        0.05,
      )
    : 0;
  // The collision capsule reaches the riser before the ankles do.
  g.elevation = near
    ? flight.ramp(z) - pos.y
    : g.elevation * Math.exp(-19 * dt);
}

export function stepOnStairs(g, leg, scale) {
  const { flight, stairZ, stairs, facing } = g;
  if (!flight) return;
  const foot = leg.target;
  const c = Math.cos(facing),
    s = Math.sin(facing);
  const z =
    stairZ + flight.sign * (c * foot.z * scale.z - s * foot.x * scale.x);
  // Lift the toe over the edge, then settle the sole on the actual tread.
  const swing = MathUtils.smoothstep(foot.y - 0.093, 0, 0.045);
  const floor = flight.sole(z - 0.15);
  const height = MathUtils.lerp(floor, flight.ramp(z) + 0.065, swing);
  foot.y += (height - flight.ramp(stairZ)) * stairs;
  leg.toe *= 1 - 0.65 * stairs;
}
