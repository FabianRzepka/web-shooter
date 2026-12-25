// The preview of a grenade throw: a dotted arc and a ring where the grenade
// ends. Both are made once and only move, without a light of their own.
import * as T from "three";

const flat = (color, opacity) =>
  new T.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false });
export function throwArc(scene, path) {
  const dots = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), flat(0xffe6b0, 0.9), path.size);
  // A tube, because a flat ring vanishes from far away.
  const ring = new T.Mesh(new T.TorusGeometry(0.28, 0.035, 6, 40).rotateX(Math.PI / 2), flat(0xffb347, 0.95));
  const parts = [dots, ring];
  for (const part of parts) {
    // The arc is wherever its dots are, not at the origin of the mesh.
    part.frustumCulled = part.visible = part.castShadow = false;
    scene.add(part);
  }
  const matrix = new T.Matrix4(),
    at = new T.Vector3(),
    size = new T.Vector3(),
    turn = new T.Quaternion();
  return {
    parts,
    // The dots grow with the distance, so that the far end stays readable.
    show(eye) {
      const { points, count, end } = path;
      for (let i = 0; i < count; i++) {
        at.fromArray(points, 3 * i);
        size.setScalar(Math.min(0.075, 0.009 + 0.003 * at.distanceTo(eye)));
        dots.setMatrixAt(i, matrix.compose(at, turn, size));
      }
      dots.count = count;
      dots.instanceMatrix.needsUpdate = true;
      ring.position.copy(end);
      ring.position.y -= 0.03;
      ring.scale.setScalar(Math.min(2.4, 0.7 + 0.07 * end.distanceTo(eye)));
      dots.visible = ring.visible = true;
    },
    hide() {
      dots.visible = ring.visible = false;
    },
  };
}
