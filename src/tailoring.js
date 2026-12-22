import { fabricNormals } from "./operatorBuffers.js";
import * as T from "three";
import { sweatshirtFabric } from "./art.js";
import { playerGeometry } from "./assets/operator.js";
import { shoulderPatch, patchGeometry } from "./patches.js";

// A single tube follows the bent arm. Both segments share the elbow rings,
// so no cut face is exposed as the hands move from rest to an aiming pose.
export function sleeveMesh(parent, side) {
  const steps = 32;
  const geometry = playerGeometry("sleeve");
  const position = geometry.attributes.position.setUsage(T.DynamicDrawUsage);
  const profile = geometry.userData.rings;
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
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const mesh = new T.Mesh(geometry, sweatshirtFabric);
  geometry.userData.sleeve = true;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  // Shoulder patch rides on the outer face of each sleeve.
  const patch = new T.Mesh(patchGeometry(0.105), shoulderPatch.material);
  if (patch) {
    patch.matrixAutoUpdate = false;
    patch.receiveShadow = true;
    parent.add(patch);
  }
  const patchAt = 0.17,
    patchOut = 0.105;
  const center = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    tangent = new T.Vector3(),
    xAxis = new T.Vector3(),
    zAxis = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3(),
    at = new T.Vector3();
  return (shoulder, elbow, wrist) => {
    a.subVectors(elbow, shoulder).normalize();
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
      if (patch && Math.abs(t - 0.13) < 1e-5) {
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
      for (const [u, v, h] of rings[j]) {
        position.setXYZ(
          k++,
          center.x + xAxis.x * u + zAxis.x * v + tangent.x * h,
          center.y + xAxis.y * u + zAxis.y * v + tangent.y * h,
          center.z + xAxis.z * u + zAxis.z * v + tangent.z * h,
        );
      }
    }
    position.needsUpdate = true;
    fabricNormals(geometry);
  };
}
