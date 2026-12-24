// Flat maps for painted weapon skins. The guns have no UVs of their own: every
// triangle goes to the view it faces, and the views are packed on one square
// sheet. Artists paint on templates made from this layout, so the order, the
// scale and the positions must never change. Reference tool:
// docs/progression/weapon-uv.js.
import { BufferAttribute, BufferGeometry } from "three";

const size = 4096,
  pad = 14,
  drawn = 3090;
// Axes of a sheet: right and up, as [axis, sign] of the model.
const views = {
  right: [[2, -1], [1, 1]],
  left: [[2, 1], [1, 1]],
  top: [[2, -1], [0, -1]],
  bottom: [[2, -1], [0, 1]],
  front: [[1, -1], [0, -1]],
  back: [[1, -1], [0, 1]],
};
const rows = ["right", "top", "left", "bottom"];

// `parts` lists { geometry, magazine } in model space, the body first. Mounted
// attachments are not a part of the map.
export function paintIslands(parts) {
  const islands = {};
  parts.forEach(({ geometry, magazine }, part) => {
    const { index } = geometry,
      { array } = geometry.attributes.position;
    for (let i = 0; i < index.count; i += 3) {
      const ids = [0, 1, 2].map((d) => index.getX(i + d));
      const [a, b, c] = ids.map((id) => array.subarray(3 * id, 3 * id + 3));
      const [ux, uy, uz, vx, vy, vz] = [b, c].flatMap((q) =>
        [0, 1, 2].map((d) => q[d] - a[d]),
      );
      const nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      const facing = [Math.abs(nx) * 1.15, Math.abs(ny), Math.abs(nz)];
      const axis = facing.indexOf(Math.max(...facing));
      const view = [
        nx > 0 ? "right" : "left",
        ny > 0 ? "top" : "bottom",
        nz > 0 ? "back" : "front",
      ][axis];
      let key = view;
      if (axis === 2) {
        const y = (a[1] + b[1] + c[1]) / 3,
          z = (a[2] + b[2] + c[2]) / 3;
        key += magazine
          ? "mag"
          : z > 0.13 && z < 0.31
            ? "stock"
            : y < -0.1 && z > -0.05
              ? "grip"
              : "body";
      }
      const island = (islands[key] ??= {
        view,
        min: [Infinity, Infinity],
        max: [-Infinity, -Infinity],
        corners: [],
      });
      island.corners.push([part, ids]);
      for (const q of [a, b, c])
        views[view].forEach(([from, sign], d) => {
          const value = q[from] * sign;
          island.min[d] = Math.min(island.min[d], value);
          island.max[d] = Math.max(island.max[d], value);
        });
    }
  });
  // The largest scale, in pixels per metre, at which every island fits.
  for (let scale = drawn * 4; ; scale *= 0.99) {
    if (Math.abs(scale / drawn - 1) < 0.005) scale = drawn;
    if (
      (islands.right.max[0] - islands.right.min[0]) * scale <= size - 124 &&
      pack(islands, scale) <= size - 60
    )
      return { scale, islands };
  }
}
function pack(islands, scale) {
  for (const island of Object.values(islands)) {
    island.w = Math.ceil((island.max[0] - island.min[0]) * scale);
    island.h = Math.ceil((island.max[1] - island.min[1]) * scale);
  }
  let y = pad;
  for (const key of rows) {
    const island = islands[key];
    island.x = Math.round((size - island.w) / 2);
    island.y = y + 30;
    y = island.y + island.h + pad;
  }
  let x = pad,
    tall = 0;
  y += 30;
  for (const island of Object.keys(islands)
    .filter((key) => !rows.includes(key))
    .map((key) => islands[key])
    .sort((a, b) => b.h - a.h)) {
    if (x + island.w + pad > size) {
      x = pad;
      y += tall + 44;
      tall = 0;
    }
    island.x = x;
    island.y = y;
    x += island.w + 40;
    tall = Math.max(tall, island.h);
  }
  return y + tall;
}

// Copies of the geometries with a `paintUV` attribute. A vertex shared by two
// islands is split, everything else and the triangle order stay as they are.
export function unwrap(parts) {
  const { scale, islands } = paintIslands(parts);
  const made = parts.map(({ geometry }) => ({
    from: [],
    uv: [],
    seen: new Map(),
    index: new Map(),
    geometry,
  }));
  for (const [key, { view, min, x, y, h, corners }] of Object.entries(islands))
    for (const [part, ids] of corners) {
      const { from, uv, seen, index, geometry } = made[part];
      const { array } = geometry.attributes.position;
      const triangle = ids.map((id) => {
        const name = key + id;
        if (!seen.has(name)) {
          const [u, v] = views[view].map(
            ([axis, sign], d) => (array[3 * id + axis] * sign - min[d]) * scale,
          );
          seen.set(name, from.length);
          from.push(id);
          uv.push((x + u) / size, 1 - (y + h - v) / size);
        }
        return seen.get(name);
      });
      const same = ids.join();
      if (!index.has(same)) index.set(same, []);
      index.get(same).push(triangle);
    }
  return made.map(({ from, uv, index, geometry }) => {
    const copy = new BufferGeometry();
    for (const [name, { array, itemSize, normalized }] of Object.entries(
      geometry.attributes,
    )) {
      const next = new array.constructor(from.length * itemSize);
      from.forEach((id, i) => {
        for (let d = 0; d < itemSize; d++)
          next[i * itemSize + d] = array[id * itemSize + d];
      });
      copy.setAttribute(name, new BufferAttribute(next, itemSize, normalized));
    }
    copy.setAttribute("paintUV", new BufferAttribute(new Float32Array(uv), 2));
    const order = [];
    for (let i = 0; i < geometry.index.count; i += 3)
      order.push(
        ...index
          .get([0, 1, 2].map((d) => geometry.index.getX(i + d)).join())
          .shift(),
      );
    copy.setIndex(order);
    copy.boundingBox = geometry.boundingBox?.clone() ?? null;
    copy.boundingSphere = geometry.boundingSphere?.clone() ?? null;
    return copy;
  });
}
