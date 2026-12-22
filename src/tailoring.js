import { fabricNormals } from "./operatorBuffers.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { jacketFabric } from "./art.js";
import { playerGeometry } from "./assets/operator.js";
import { shoulderPatch, patchGeometry } from "./patches.js";

// A single tube follows the bent arm. Both segments share the elbow rings,
// so no cut face is exposed as the hands move from rest to an aiming pose.
export function sleeveMesh(parent, side) {
  const steps = 32;
  const tube = playerGeometry("sleeve");
  const profile = tube.userData.rings;
  // The square patch field shares the sleeve's draw call and dye.
  const geometry = mergeGeometries([tube, playerGeometry("tab")]);
  const position = geometry.attributes.position.setUsage(T.DynamicDrawUsage);
  const uv = [],
    rings = [];
  for (const [j, t] of profile.entries()) {
    const ring = [];
    for (let i = 0; i < steps; i++) {
      const k = j * steps + i;
      ring.push([
        position.getX(k),
        position.getZ(k),
        -position.getY(k) - 0.305 * t,
      ]);
      uv.push(i / steps, t * 0.64);
    }
    rings.push(ring);
  }
  const field = [];
  for (let k = profile.length * steps; k < position.count; k++) {
    const t = -position.getY(k) / 0.305;
    field.push([position.getX(k), position.getZ(k), t]);
    uv.push(
      Math.atan2(position.getZ(k), position.getX(k)) / (2 * Math.PI),
      t * 0.64,
    );
  }
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const mesh = new T.Mesh(geometry, jacketFabric);
  geometry.userData.sleeve = true;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  // Shoulder patch rides on the outer face of each sleeve.
  const patch = new T.Mesh(patchGeometry(0.096), shoulderPatch.material);
  patch.matrixAutoUpdate = false;
  patch.receiveShadow = true;
  parent.add(patch);
  const patchAt = 0.216,
    patchOut = 0.1004;
  const center = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    tangent = new T.Vector3(),
    xAxis = new T.Vector3(),
    zAxis = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3(),
    at = new T.Vector3(),
    fieldX = new T.Vector3(),
    fieldZ = new T.Vector3();
  return (shoulder, elbow, wrist) => {
    a.subVectors(elbow, shoulder).normalize();
    // A raised arm must not lift the cloth above the shoulder line. The limit
    // fades out when the elbow itself goes above the shoulder.
    const level = 1 - T.MathUtils.smoothstep(a.y, 0.05, 0.5);
    const seam = shoulder.y + 0.036;
    b.subVectors(wrist, elbow).normalize();
    xAxis.set(side, 0, 0);
    let k = 0;
    for (const [j, t] of profile.entries()) {
      const mix = T.MathUtils.smoothstep(t, 0.72, 1.26);
      tangent.lerpVectors(a, b, mix).normalize();
      zAxis.crossVectors(tangent, xAxis).normalize();
      xAxis.crossVectors(zAxis, tangent).normalize();
      if (t <= 1) center.lerpVectors(shoulder, elbow, t);
      else center.lerpVectors(elbow, wrist, t - 1);
      if (t < 0) center.x += t * 0.175 * side;
      if (Math.abs(t - 0.13) < 1e-5) {
        fieldX.copy(xAxis);
        fieldZ.copy(zAxis);
        // Plate normal = outward sleeve axis, plate up = toward the shoulder.
        across.crossVectors(xAxis, tangent);
        up.copy(tangent).negate();
        at.lerpVectors(shoulder, elbow, patchAt).addScaledVector(
          xAxis,
          patchOut,
        );
        patch.matrix.makeBasis(across, up, xAxis);
        patch.matrix.setPosition(at);
        patch.matrixWorldNeedsUpdate = true;
      }
      const hold = level * (1 - T.MathUtils.smoothstep(t, 0.25, 0.9));
      for (const [u, v, h] of rings[j]) {
        let y = center.y + xAxis.y * u + zAxis.y * v + tangent.y * h;
        if (y > seam)
          y -= hold * (y - seam - 0.03 * (1 - Math.exp((seam - y) / 0.03)));
        position.setXYZ(
          k++,
          center.x + xAxis.x * u + zAxis.x * v + tangent.x * h,
          y,
          center.z + xAxis.z * u + zAxis.z * v + tangent.z * h,
        );
      }
    }
    // The field sits on the straight part of the upper arm, above the elbow blend.
    for (const [u, v, t] of field) {
      center
        .lerpVectors(shoulder, elbow, t)
        .addScaledVector(fieldX, u)
        .addScaledVector(fieldZ, v);
      position.setXYZ(k++, center.x, center.y, center.z);
    }
    position.needsUpdate = true;
    fabricNormals(geometry);
  };
}
