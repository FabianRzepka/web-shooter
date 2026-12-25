import { Quaternion, Vector3 } from "three";

// Grip points in the four imported weapon meshes, in weapon coordinates.
const centers = [
  new Vector3(0, -0.193, -0.187), // Fallback for rigs without sockets.
  new Vector3(0, -0.199, 0.045),
  new Vector3(0, -0.119, -0.18),
  new Vector3(0, -0.207, -0.208),
];

export function magazineMotion(chest, hold) {
  const body = chest.parent ?? chest;
  const palm = new Vector3(),
    belt = new Vector3(),
    offset = new Vector3();
  const inverse = new Quaternion(),
    start = new Vector3(),
    rotation = new Quaternion();
  let spent,
    falling = false;
  return function update(gun, index, progress, pose, side, duration) {
    if (spent) spent.visible = false;
    if (!gun || !progress) falling = false;
    if (!gun) return;
    const mag = gun.magazine,
      center = gun.sockets?.Magazine ?? centers[index];
    mag.visible = true;
    mag.rotation.set(0, 0, 0);
    mag.position.set(0, 0, 0);
    if (!progress) return;

    // Let the old magazine leave the well before it starts tumbling.
    const age = (progress - 0.11) * duration;
    if (age > 0 && age < 0.44) {
      if (!spent) {
        spent = mag.clone();
        body.add(spent);
      }
      if (!falling) {
        rotation.copy(hold.quaternion);
        start
          .copy(center)
          .multiplyScalar(hold.scale.x)
          .applyQuaternion(rotation)
          .add(hold.position);
        if (body !== chest) {
          start.applyQuaternion(chest.quaternion).add(chest.position);
          rotation.premultiply(chest.quaternion);
        }
      }
      falling = true;
      spent.geometry = mag.geometry;
      spent.material = mag.material;
      spent.visible = true;
      spent.children.forEach((part, i) => {
        part.visible = !!mag.children[i]?.visible;
      });
      spent.scale.copy(hold.scale);
      const tumble = Math.max(0, age - 0.07);
      spent.quaternion.copy(rotation);
      spent.rotateX(-5 * tumble);
      spent.rotateZ(side * 3 * tumble);
      spent.position.copy(start);
      spent.position.add(
        offset.set(0, -1.05 * age, 0).applyQuaternion(rotation),
      );
      spent.position.y -= 4.9 * age * age;
      spent.position.z -= 0.28 * tumble;
      if (body !== chest && spent.position.y < 0.045) spent.visible = false;
      spent.position.sub(
        offset
          .copy(center)
          .multiplyScalar(hold.scale.x)
          .applyQuaternion(spent.quaternion),
      );
    } else falling = false;

    // Bring a fresh magazine from the support-side pouch to the well.
    // The wrist and magazine share a pivot, including the curved K7 magazine.
    const { lift, insert, release } = pose;
    mag.visible = progress <= 0.11 || progress >= 0.285;
    inverse.copy(hold.quaternion).invert();
    belt
      .set(-side * 0.19, 0.078, -0.225)
      .sub(hold.position)
      .applyQuaternion(inverse)
      .divideScalar(hold.scale.x);
    const arc = Math.sin(Math.PI * lift);
    palm.copy(center);
    palm.y -= (index === 1 ? 0.134 : 0.196) * (1 - insert);
    palm.lerp(belt, 1 - lift);
    palm.x -= side * 0.103 * arc;
    palm.z -= 0.12 * arc;
    if (progress >= 0.285 && insert < 1) {
      mag.rotation.set(
        0.35 * (1 - lift),
        -side * 0.33 * arc,
        -side * 0.43 * (1 - lift),
      );
      mag.position
        .copy(palm)
        .sub(offset.copy(center).applyQuaternion(mag.quaternion));
    }
    palm.x -= side * (0.034 + 0.075 * release);
    palm.y -= 0.083 * release;
    return palm;
  };
}
