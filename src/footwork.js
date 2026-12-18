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

  return function adjust(gait, travelling, air, dt) {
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
      const planted = !air && travelling > 0.9 && target.y < 0.094;
      if (!f.initialized || (planted && !f.planted)) {
        remember(f, target, gait, c, s);
        f.offsetX = f.offsetZ = 0;
      }
      if (planted) {
        const dx = f.x - gait.pathX,
          dz = f.z - gait.pathZ;
        // Release extreme offsets on abrupt camera flicks before the knees cross.
        f.offsetX = MathUtils.clamp(
          (dx * c - dz * s) / scale.x - target.x,
          -0.085,
          0.085,
        );
        f.offsetZ = MathUtils.clamp(
          (dx * s + dz * c) / scale.z - target.z,
          -0.12,
          0.12,
        );
      } else {
        f.offsetX *= Math.exp(-25 * dt);
        f.offsetZ *= Math.exp(-25 * dt);
      }
      f.planted = planted;
      target.x += f.offsetX;
      target.z += f.offsetZ;

      // Finish the free foot's step first. Only move the supporting foot
      // after weight has transferred, with a shorter recovery step.
      if (f.stop && gait.stopTime < 0.34) {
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
      if (f.initialized && dt > 0 && gait.brake > 0.2) {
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
    // Keep an inside lane for the swinging boot on diagonal cuts.
    const left = legs[0].target,
      right = legs[1].target;
    const width = Math.abs(scale.x);
    const clearance = 0.162 - (right.x - left.x) * width;
    if (clearance > 0) {
      const transfer = MathUtils.smoothstep(right.y - left.y, -0.05, 0.05);
      left.x -= (clearance * (1 - transfer)) / width;
      right.x += (clearance * transfer) / width;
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
  };
}
