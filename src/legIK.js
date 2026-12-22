import { MathUtils, Quaternion, Vector3 } from "three";

const delta = new Vector3();
const inverse = new Quaternion();

// Lower the hips a little before either knee would lock at full extension.
export function fitPelvis({ hip, knee, foot, target }, pelvis, reserve = 0) {
  delta
    .copy(hip.position)
    .applyQuaternion(pelvis.quaternion)
    .add(pelvis.position);
  const reach = -knee.position.y - foot.position.y - 0.003 - reserve;
  const vertical = Math.sqrt(
    Math.max(
      0,
      reach ** 2 - (target.x - delta.x) ** 2 - (target.z - delta.z) ** 2,
    ),
  );
  const spare = vertical + target.y - delta.y;
  const blend = Math.max(0, 0.026 - Math.abs(spare));
  pelvis.position.y += Math.min(0, spare) - blend ** 2 / (4 * 0.026);
}

// Absorb alternating leg extensions without passing every footfall to the torso.
// Follow the supporting foot faster than we straighten the knees again.
export function terrainDrop(previous, required, dt) {
  const rate = required > previous ? 22 : 6;
  return MathUtils.damp(previous, required, rate, dt);
}

// Work in body space so pelvic sway and counter-rotation cannot drag a
// planted boot. The knee bends in a plane steered by the toe direction.
export function placeLeg(
  { hip, knee, foot, target: { x, y, z }, yaw, toe },
  pelvis,
) {
  delta
    .copy(hip.position)
    .applyQuaternion(pelvis.quaternion)
    .add(pelvis.position);
  const dx = x - delta.x,
    drop = delta.y - y,
    dz = z - delta.z;
  const lateral = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const forward = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
  const height = Math.hypot(drop, lateral);
  const thigh = -knee.position.y,
    shin = -foot.position.y;
  const distance = Math.min(thigh + shin - 0.002, Math.hypot(height, forward));
  const flex = Math.acos(
    Math.max(-1, (distance ** 2 - thigh ** 2 - shin ** 2) / (2 * thigh * shin)),
  );
  const pitch =
    Math.atan2(forward, height) +
    Math.atan2(shin * Math.sin(flex), thigh + shin * Math.cos(flex));
  hip.rotation.set(pitch, yaw, Math.atan2(lateral, drop), "YZX");
  knee.rotation.x = -flex;
  inverse.multiplyQuaternions(hip.quaternion, knee.quaternion).invert();
  foot.rotation.set(toe, yaw, 0, "YXZ");
  foot.quaternion.premultiply(inverse);
  hip.quaternion.premultiply(inverse.copy(pelvis.quaternion).invert());
}
