import { fabricNormals } from "./operatorBuffers.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { jacketFabric } from "./art.js";
import { playerGeometry } from "./assets/operator.js";
import { shoulderPatch, patchGeometry } from "./patches.js";

// The body is scaled in width and depth only. Without this factor an arm that
// points forwards would look taller than it is wide.
const squash = 0.78;
const turn = new T.Matrix4(),
  flat = new T.Matrix4().makeScale(1, squash, 1),
  local = new T.Matrix4(),
  roll = new T.Matrix4();

// Keep the free hands as round as the sleeve they continue. A hand that holds a
// weapon replaces both bones in grasp.js.
export function fitHand({ lower, hand }, side) {
  turn.makeRotationFromQuaternion(lower.quaternion).scale(lower.scale);
  local.copy(turn).invert().multiply(flat).multiply(turn);
  // Along the forearm nothing changes, so the glove still meets the sleeve.
  local.elements.splice(4, 3, 0, 1, 0);
  // Relaxed hands hang with the thumb forwards, fists with the palm down.
  roll.makeRotationY(hand.shape === "open" ? 0.95 : 0);
  hand.palm.matrix.copy(local).multiply(turn.makeScale(-side, 1, 1)).multiply(roll);
  hand.cuff.matrix.copy(hand.palm.matrix);
  hand.palm.matrixWorldNeedsUpdate = hand.cuff.matrixWorldNeedsUpdate = true;
}

// The jacket ends in a flat armhole. The curve holds its edge, the cloth normal
// and the direction in which the cloth runs out of the hole.
function armholeCurve(data, [nx, ny], side) {
  const count = data.length / 6;
  const edge = [],
    shade = [],
    away = [];
  for (let i = 0; i < data.length; i += 6) {
    edge.push(new T.Vector3(data[i] * side, data[i + 1], data[i + 2]));
    shade.push(new T.Vector3(data[i + 3] * side, data[i + 4], data[i + 5]));
  }
  const normal = new T.Vector3(nx * side, ny, 0),
    top = new T.Vector3(-ny * side, nx, 0);
  for (let i = 0; i < count; i++) {
    const along = new T.Vector3().subVectors(
      edge[(i + 1) % count],
      edge[(i + count - 1) % count],
    );
    along.cross(shade[i]).normalize();
    away.push(along.multiplyScalar(Math.sign(along.dot(normal))));
  }
  const from = new T.Vector3(),
    run = new T.Vector3(),
    cloth = new T.Vector3();
  return {
    normal,
    // Continue the jacket at the seam and arrive on the arm in its direction.
    blend(position, normals, k, i, s, inside, spoke, arm, x, y, z) {
      const angle = Math.atan2(-spoke.z, spoke.dot(top));
      const place = ((angle / (2 * Math.PI) + 1) % 1) * count,
        one = Math.floor(place) % count,
        two = (one + 1) % count,
        part = place - Math.floor(place);
      from.lerpVectors(edge[one], edge[two], part);
      run.lerpVectors(away[one], away[two], part);
      if (inside) {
        // Run a little way under the jacket, so no light shows through the seam.
        cloth.lerpVectors(shade[one], shade[two], part);
        from.addScaledVector(run, -0.012).addScaledVector(cloth, -0.002);
        position.setXYZ(k, from.x, from.y, from.z);
        return;
      }
      cloth.lerpVectors(shade[one], shade[two], part).normalize();
      if (s === 0) cloth.toArray(normals, i * 3);
      const over = Math.cos(angle);
      const span = Math.hypot(x - from.x, y - from.y, z - from.z);
      // Little cloth is pushed out under the arm, more over the deltoid.
      const start = span * (0.8 + 0.39 * over),
        end = span * (0.71 + 0.35 * over);
      // Fill the rear of the sleeve cap as the arm swings forward. Fade
      // smoothly at both ends to keep the seam tangent to the jacket.
      const lift = Math.max(0, -arm.z) * Math.max(0, cloth.z);
      const cap = 16 * s * s * (1 - s) * (1 - s);
      // The deltoid rounds out to the front and back of the narrower armhole.
      const round = Math.sin(angle) ** 2;
      const fullness =
        cap * (0.004 + 0.002 * over + 0.008 * lift) +
        0.122 * s * (1 - s) * (1 - s) * round;
      const s2 = s * s,
        s3 = s2 * s;
      const p = 2 * s3 - 3 * s2 + 1,
        q = 1 - p,
        g = (s3 - 2 * s2 + s) * start,
        e = (s3 - s2) * end;
      position.setXYZ(
        k,
        p * from.x + q * x + g * run.x + e * arm.x + fullness * cloth.x,
        p * from.y + q * y + g * run.y + e * arm.y + fullness * cloth.y,
        p * from.z + q * z + g * run.z + e * arm.z + fullness * cloth.z,
      );
    },
  };
}

// Cloth gathers in the crook of a bent elbow and its folds spread towards the
// outside, where they run out. `along` counts from the elbow in arm segments,
// `out` is 1 on the point of the elbow and -1 in the crook.
function elbowFold(along, out) {
  const open = (1 + out) / 2;
  const at = along / (0.07 + 0.11 * open);
  const fade = 1 - (along / 0.45) ** 2;
  // Shallow in the crook itself, where the rings already crowd.
  const pinch = 0.45 + 0.55 * Math.min(1, 2.5 * open);
  const depth = 0.38 * (1 - open ** 3) * pinch * Math.exp((-at * at) / 9) * fade;
  // Round ridges between narrow creases.
  return depth * (Math.hypot(Math.sin((Math.PI * at) / 2), 0.12) - 0.7);
}

// A single tube follows the bent arm. Both segments share the elbow rings,
// so no cut face is exposed as the hands move from rest to an aiming pose.
export function sleeveMesh(parent, side) {
  const steps = 32;
  const tube = playerGeometry("sleeve");
  const { rings: profile, armhole, plane } = tube.userData;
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
        position.getZ(k) * side,
        -position.getY(k) - 0.305 * t,
      ]);
      uv.push(i / steps, t * 0.64);
    }
    rings.push(ring);
  }
  const field = [];
  for (let k = profile.length * steps; k < position.count; k++) {
    const t = -position.getY(k) / 0.305;
    field.push([position.getX(k), position.getZ(k) * side, t]);
    uv.push(
      Math.atan2(position.getZ(k), position.getX(k)) / (2 * Math.PI),
      t * 0.64,
    );
  }
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  // The sleeve is modelled for the right arm. Biceps and triceps swap sides on
  // the left one, so its faces turn around.
  if (side < 0) geometry.index.array.reverse();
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
  const patchAt = 0.367,
    patchOut = 0.0955;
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
  const seat = armholeCurve(armhole, plane, side);
  const facing = new T.Quaternion(),
    spoke = new T.Vector3(),
    bulge = new T.Vector3(),
    corner = new T.Vector3();
  const normal = geometry.attributes.normal,
    normals = new Float32Array(steps * 3);
  // The first ring is tucked inside the jacket and the second one lies on the
  // armhole. Blend the cap into the biceps just above the patch centre.
  const seamAt = profile[1],
    free = 0.36;
  return (shoulder, elbow, wrist) => {
    a.subVectors(elbow, shoulder).normalize();
    b.subVectors(wrist, elbow).normalize();
    // Outside of the bent elbow, and how far the arm is bent.
    bulge.subVectors(a, b);
    const bend = Math.min(1, bulge.length() / 1.41);
    bulge.normalize();
    facing.setFromUnitVectors(a, seat.normal);
    xAxis.set(side, 0, 0);
    let k = 0;
    for (const [j, t] of profile.entries()) {
      const mix = T.MathUtils.smoothstep(t, 0.72, 1.26);
      tangent.lerpVectors(a, b, mix).normalize();
      zAxis.crossVectors(tangent, xAxis).normalize();
      xAxis.crossVectors(zAxis, tangent).normalize();
      const loose = Math.max(t, free);
      if (t <= 1) center.lerpVectors(shoulder, elbow, loose);
      else center.lerpVectors(elbow, wrist, t - 1);
      // Round the corner of the bent arm instead of folding the cloth on it.
      const turned = Math.max(0, 1 - Math.abs(t - 1) / 0.24);
      if (turned)
        center.addScaledVector(
          corner.subVectors(shoulder, elbow).add(wrist).sub(elbow),
          0.06 * turned * turned,
        );
      if (Math.abs(t - 0.13) < 1e-5) {
        fieldX.copy(xAxis);
        fieldZ.copy(zAxis);
        fieldX.y *= squash;
        fieldZ.y *= squash;
        // Plate normal = outward sleeve axis, plate up = toward the shoulder.
        across.crossVectors(xAxis, tangent);
        up.copy(tangent).negate();
        at.lerpVectors(shoulder, elbow, patchAt).addScaledVector(
          fieldX,
          patchOut,
        );
        patch.matrix.makeBasis(across, up, xAxis);
        patch.matrix.setPosition(at);
        patch.matrixWorldNeedsUpdate = true;
      }
      const s = (t - seamAt) / (free - seamAt);
      for (const [i, [u, v, h]] of rings[j].entries()) {
        let x = xAxis.x * u + zAxis.x * v,
          y = squash * (xAxis.y * u + zAxis.y * v),
          z = xAxis.z * u + zAxis.z * v;
        if (bend > 0.05 && Math.abs(t - 1) < 0.45) {
          // The point of the elbow outside, folds fanning out of the crook.
          const out =
            (x * bulge.x + y * bulge.y + z * bulge.z) / Math.hypot(x, y, z);
          const point = out > 0 ? 0.2 * out * out * turned * turned : 0;
          const push =
            1 + bend * point + Math.min(1, 1.4 * bend) * elbowFold(t - 1, out);
          x *= push;
          y *= push;
          z *= push;
        }
        x += center.x + tangent.x * h;
        y += center.y + tangent.y * h;
        z += center.z + tangent.z * h;
        if (s < 1) {
          spoke
            .copy(xAxis)
            .multiplyScalar(u)
            .addScaledVector(zAxis, v)
            .applyQuaternion(facing);
          seat.blend(position, normals, k, i, Math.max(s, 0), s < 0, spoke, a, x, y, z);
        } else position.setXYZ(k, x, y, z);
        k++;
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
    // Shade across the armhole seam as one surface.
    const shade = normal.array;
    for (let i = 0; i < 3 * steps; i++) {
      const own = i < 2 * steps ? 0 : 0.3,
        at = i * 3,
        from = (i % steps) * 3;
      for (let n = 0; n < 3; n++)
        shade[at + n] = normals[from + n] + (shade[at + n] - normals[from + n]) * own;
    }
  };
}
