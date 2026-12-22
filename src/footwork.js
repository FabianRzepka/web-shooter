import { MathUtils } from "three";

// Store contacts in the plane of travel. Both the in-place preview and
// the moving character use the same accumulated displacement.
export function footwork(legs, scale) {
  const feet = legs.map(() => ({ planted: false, initialized: false }));
  let current, stopId, support;

  function remember(f, target, gait, c, s) {
    const x = target.x * scale.x,
      z = target.z * scale.z;
    f.x = gait.pathX + c * x + s * z;
    f.z = gait.pathZ - s * x + c * z;
  }

  return function adjust(gait, travelling, air, dt, stride = 0, course = 0) {
    const c = Math.cos(gait.facing),
      s = Math.sin(gait.facing);
    if (current !== gait) {
      current = gait;
      stopId = gait.stopId;
      for (const f of feet) f.initialized = f.planted = false;
    }
    if (stopId !== gait.stopId) {
      stopId = gait.stopId;
      support = feet[0].lastY <= feet[1].lastY ? 0 : 1;
      for (const f of feet) {
        f.stop = f.initialized
          ? { x: f.lastX, y: f.lastY, z: f.lastZ, toe: f.toe, yaw: f.yaw }
          : null;
      }
    }
    for (let i = 0; i < 2; i++) {
      const limb = legs[i],
        f = feet[i],
        target = limb.target;
      const planted = !air && travelling > 0.12 && target.y < 0.097;
      if (!f.initialized || (planted && !f.planted)) {
        // On a reversal, catch the descending foot where it already is
        // instead of snapping it to the opposite end of the new stride.
        if (f.initialized && f.lastY < (gait.brake > 0.2 ? 0.115 : 0.097)) {
          f.x = f.lastX;
          f.z = f.lastZ;
        } else {
          remember(f, target, gait, c, s);
        }
        f.heading = limb.yaw + gait.facing;
        f.offsetX = f.offsetZ = f.offsetYaw = 0;
      }
      if (planted) {
        const dx = f.x - gait.pathX,
          dz = f.z - gait.pathZ;
        // The support foot stays in world space even when the new stride
        // points the other way. Lift it for a corrective step at full reach.
        const x = (dx * c - dz * s) / scale.x;
        const z = (dx * s + dz * c) / scale.z;
        const reach = Math.hypot(x - (i ? 0.11 : -0.11), z);
        const release = MathUtils.smoothstep(reach, 0.4, 0.56);
        f.offsetX = (x - target.x) * (1 - release);
        f.offsetZ = (z - target.z) * (1 - release);
        target.y += 0.065 * release;
        const turn = f.heading - gait.facing - limb.yaw;
        f.offsetYaw = MathUtils.clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -0.4, 0.4);
      } else {
        const relax = Math.exp(-25 * dt);
        f.offsetX *= relax;
        f.offsetZ *= relax;
        f.offsetYaw *= relax;
      }
      f.planted = planted;
      target.x += f.offsetX;
      target.z += f.offsetZ;
      limb.yaw += f.offsetYaw;

      // Finish the free foot's step first. Only move the supporting foot
      // after weight has transferred, with a shorter recovery step.
      // A landing during braking belongs to the stop, even if the previous
      // stride still has full weight. Release it when accelerating away.
      const resumed = planted && travelling > 0.9 && gait.stopPower < 0.38;
      if (f.stop && gait.stopTime < 0.34 && !resumed) {
        const fixed = i === support;
        const t = MathUtils.smoothstep(
          gait.stopTime,
          fixed ? 0.14 : 0,
          fixed ? 0.33 : 0.16,
        );
        const dx = f.stop.x - gait.pathX,
          dz = f.stop.z - gait.pathZ;
        const mix = (1 - t) * Math.min(1, gait.stopPower * 2.6);
        target.x +=
          MathUtils.clamp((dx * c - dz * s) / scale.x - target.x, -0.35, 0.35) *
          mix;
        target.z +=
          MathUtils.clamp((dx * s + dz * c) / scale.z - target.z, -0.45, 0.45) *
          mix;
        const height = fixed
          ? MathUtils.lerp(
              f.stop.y,
              0.093,
              MathUtils.smoothstep(gait.stopTime, 0, 0.07),
            )
          : f.stop.y;
        target.y +=
          (height - target.y) * mix +
          (fixed ? 0.052 : 0.075) * Math.sin(Math.PI * t) * gait.stopPower;
        const flatten = fixed
          ? MathUtils.smoothstep(gait.stopTime, 0, 0.07)
          : t;
        limb.toe = MathUtils.lerp(limb.toe, f.stop.toe * (1 - flatten), mix);
        limb.yaw = MathUtils.lerp(limb.yaw, f.stop.yaw, mix);
      }
      if (f.initialized && !planted && dt > 0 && gait.brake > 0.2) {
        // A reversal can flip the desired stride before the free leg has
        // passed the knee. Limit the return speed without delaying steering.
        const x = f.lastX - gait.pathX,
          z = f.lastZ - gait.pathZ;
        const dx = target.x * scale.x - (x * c - z * s);
        const dz = target.z * scale.z - (x * s + z * c);
        const distance = Math.hypot(dx, dz);
        if (distance > dt * 8.4) {
          target.x -= (dx * (1 - (dt * 8.4) / distance)) / scale.x;
          target.z -= (dz * (1 - (dt * 8.4) / distance)) / scale.z;
        }
      }
    }
    // Keep an inside lane for the swinging boot on diagonal cuts. The lanes
    // run along the course when the hips turn towards it.
    const left = legs[0].target,
      right = legs[1].target;
    const width = Math.abs(scale.x),
      depth = Math.abs(scale.z);
    const across = Math.cos(course),
      along = Math.sin(course);
    const dx = (right.x - left.x) * width,
      dz = (right.z - left.z) * depth;
    // Staggered boots can pass closer on a diagonal than side by side.
    const stagger = MathUtils.smoothstep(Math.abs(dz * across - dx * along), 0.08, 0.29);
    const clearance = 0.162 - 0.033 * stride - 0.045 * stagger - (dx * across + dz * along);
    if (clearance > 0) {
      const transfer = feet[0].planted !== feet[1].planted
        ? Number(feet[0].planted)
        : MathUtils.smoothstep(right.y - left.y, -0.05, 0.05);
      left.x -= (clearance * (1 - transfer) * across) / width;
      left.z -= (clearance * (1 - transfer) * along) / depth;
      right.x += (clearance * transfer * across) / width;
      right.z += (clearance * transfer * along) / depth;
    }
    for (let i = 0; i < 2; i++) {
      const limb = legs[i],
        f = feet[i],
        target = limb.target;
      const x = target.x * scale.x,
        z = target.z * scale.z;
      f.lastX = gait.pathX + c * x + s * z;
      f.lastZ = gait.pathZ - s * x + c * z;
      f.lastY = target.y;
      f.toe = limb.toe;
      f.yaw = limb.yaw;
      f.initialized = true;
    }
    // Shift onto the planted foot, then onto the recovering foot as it lands.
    if (air || support == null || gait.stopTime >= 0.34) return 0;
    const t = gait.stopTime;
    const load = MathUtils.smoothstep(t, 0, 0.075) -
      2 * MathUtils.smoothstep(t, 0.09, 0.22) +
      MathUtils.smoothstep(t, 0.23, 0.34);
    return (support ? 1 : -1) * load * gait.stopPower;
  };
}
