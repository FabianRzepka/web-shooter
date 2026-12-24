import * as T from "three";
import { scenery } from "./surfaces.js";

// Every crate is baked on its own because each raid shows other ones. Those
// of one location share a mesh, which is put together when a raid starts.
export function crateRows(parent) {
  const meshes = [],
    levels = [];
  // Keep the order of bake(): tiny fittings, near, shared, distant proxies.
  function join(models) {
    const sections = [0, 1, 2, 3].map((k) =>
      models.map(({ mesh, level }) => {
        const total = mesh.geometry.attributes.position.count;
        const cuts = level
          ? [0, level.tiny, level.nearOnly, level.nearCount, total]
          : [0, 0, 0, total, total];
        return { mesh, from: cuts[k], to: cuts[k + 1] };
      }),
    );
    const sizes = sections.map((list) =>
      list.reduce((n, { from, to }) => n + to - from, 0),
    );
    const size = sizes.reduce((a, b) => a + b);
    const geometry = new T.BufferGeometry();
    for (const name of ["position", "normal", "color", "finishId"]) {
      const { array, itemSize } = models[0].mesh.geometry.attributes[name];
      const out = new array.constructor(size * itemSize);
      let offset = 0;
      for (const { mesh, from, to } of sections.flat()) {
        const source = mesh.geometry.attributes[name].array;
        out.set(source.subarray(from * itemSize, to * itemSize), offset);
        offset += (to - from) * itemSize;
      }
      geometry.setAttribute(name, new T.BufferAttribute(out, itemSize));
    }
    geometry.computeBoundingSphere();
    const [tiny, near, shared] = sizes;
    const nearCount = tiny + near + shared;
    geometry.setDrawRange(0, nearCount);
    levels.push({
      geometry,
      level: 0,
      bounds: geometry.boundingSphere,
      tiny,
      nearOnly: tiny + near,
      nearCount,
      farCount: size - tiny - near,
    });
    const mesh = new T.Mesh(geometry, scenery);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    parent.add(mesh);
    meshes.push(mesh);
  }
  return {
    levels,
    // rows: lists of { mesh, level } that stand close together.
    show(rows) {
      for (const mesh of meshes) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      meshes.length = levels.length = 0;
      rows.forEach(join);
    },
  };
}
