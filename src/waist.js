import {
  MathUtils,
  Matrix4,
  Skeleton,
  SkinnedMesh,
  Uint8BufferAttribute,
} from "three";

// The two joints share a bind origin in body space. Blend the baked jacket,
// zipper and webbing together so the hem stays tucked into the moving belt.
export function jointWeights(geometry, joint) {
  const positions = geometry.getAttribute("position");
  const joints = new Uint8BufferAttribute(
    new Uint8Array(4 * positions.count),
    4,
  );
  const weights = new Uint8BufferAttribute(
    new Uint8Array(4 * positions.count),
    4,
  );
  for (let i = 0; i < positions.count; i++) {
    if (joint !== 1) {
      joints.setX(i, joint);
      weights.setX(i, 255);
      continue;
    }
    const upper = Math.round(
      255 * MathUtils.smoothstep(positions.getY(i), 0.091, 0.321),
    );
    joints.setY(i, 1);
    weights.setXY(i, 255 - upper, upper);
  }
  weights.normalized = true;
  geometry.setAttribute("skinIndex", joints);
  geometry.setAttribute("skinWeight", weights);
}
export function bindWaist(mesh, pelvis, chest) {
  const { geometry, material } = mesh;
  jointWeights(geometry, 1);
  const torso = new SkinnedMesh(geometry, material);
  torso.bind(
    new Skeleton([pelvis, chest], [new Matrix4(), new Matrix4()]),
    new Matrix4(),
  );
  torso.castShadow = mesh.castShadow;
  torso.receiveShadow = mesh.receiveShadow;
  mesh.removeFromParent();
  chest.add(torso);
  return torso;
}
