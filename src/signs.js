import * as T from "three";

// Combine painted boards into one mesh with one texture, so all the signs of
// the map cost a single draw. Each board keeps its place and resolution.
export function signs(scene, boards) {
  const pad = 8,
    width = 4 * (1024 + 2 * pad);
  // Tall rows first leave no gaps: canvases come in two sizes only.
  const list = boards
    .map((mesh) => ({ mesh, can: mesh.material.map.image }))
    .sort((a, b) => b.can.height - a.can.height);
  let x = 0,
    y = 0,
    row = 0;
  for (const item of list) {
    const w = item.can.width + 2 * pad,
      h = item.can.height + 2 * pad;
    if (x + w > width) {
      x = 0;
      y += row;
      row = 0;
    }
    item.x = x + pad;
    item.y = y + pad;
    x += w;
    row = Math.max(row, h);
  }
  const height = y + row;
  const atlas = document.createElement("canvas");
  atlas.width = width;
  atlas.height = height;
  const c = atlas.getContext("2d");
  const positions = [],
    normals = [],
    uvs = [],
    index = [];
  const point = new T.Vector3();
  for (const { mesh, can, x, y } of list) {
    const { width: w, height: h } = can;
    // A stretched copy below keeps neighbours out of the small mip levels.
    c.drawImage(can, x - pad, y - pad, w + 2 * pad, h + 2 * pad);
    c.drawImage(can, x, y);
    mesh.updateMatrixWorld();
    const { position, normal, uv } = mesh.geometry.attributes;
    const first = positions.length / 3;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      positions.push(...point);
      point.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld);
      normals.push(...point);
      uvs.push(
        (x + uv.getX(i) * w) / width,
        1 - (y + (1 - uv.getY(i)) * h) / height,
      );
    }
    for (const i of mesh.geometry.index.array) index.push(first + i);
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.map.dispose();
    mesh.material.dispose();
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  const map = new T.CanvasTexture(atlas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ map }));
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  return mesh;
}
