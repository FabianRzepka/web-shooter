import { footprint } from "./collision.js";
import { limit, north, south, tunnels } from "./sector.js";

// The grid covers the whole raid map. Only the alarm team uses the staircase,
// following its own three-dimensional route.
const scale = 2,
  margin = 0.53;
const west = -limit - 27,
  top = north - 1;
const width = -2 * west * scale + 1,
  height = (south + 1 - top) * scale + 1;
const count = width * height;
const cell = (x, z) =>
  Math.round((z - top) * scale) * width + Math.round((x - west) * scale);
const point = (i) => ({
  x: (i % width) / scale + west,
  z: Math.floor(i / width) / scale + top,
});
const slopeSamples = [
  [0, 0],
  [0.3, 0],
  [-0.3, 0],
  [0, 0.3],
  [0, -0.3],
];
const directions = [
  1,
  -1,
  width,
  -width,
  width + 1,
  width - 1,
  1 - width,
  -1 - width,
];

// `steep` tells whether the ground at a point is too steep to climb.
export function navigation(walls, steep = null) {
  const blocked = new Uint8Array(count),
    area = new Uint16Array(count),
    queue = new Int32Array(count + 1),
    cover = [];
  // Read the walls again after some of them were moved, see setWall().
  // The ground never changes, so its steep cells are looked up once.
  const slopes = [];
  if (steep)
    for (let i = 0; i < count; i++) {
      const { x, z } = point(i);
      for (const [u, v] of slopeSamples)
        if (steep(x + u, z + v)) {
          slopes.push(i);
          break;
        }
    }
  function refresh() {
    blocked.fill(1);
    for (let z = north + 0.5; z < south; z += 0.5) {
      const lane = tunnels.find(
        (t) => z > t.north + margin && z < t.south - margin,
      );
      const left = lane?.side < 0 ? lane.west + 1 : -limit + 0.5;
      const right = lane?.side > 0 ? lane.east - 1 : limit - 0.5;
      blocked.fill(0, cell(left, z), cell(right, z) + 1);
    }
    for (const w of walls) {
      if (w.y > 1.91 || w.h <= 0) continue;
      const dx = (w.rx ?? w.w / 2) + margin,
        dz = (w.rz ?? w.d / 2) + margin;
      const left = Math.max(west, Math.ceil((w.x - dx) * scale) / scale);
      const right = Math.min(-west, Math.floor((w.x + dx) * scale) / scale);
      if (right < left) continue;
      for (
        let z = Math.max(top, Math.ceil((w.z - dz) * scale) / scale);
        z <= Math.min(w.z + dz, south);
        z += 0.5
      )
        if (w.angle) {
          for (let x = left; x <= right; x += 0.5)
            if (footprint(w, x, z, margin)) blocked[cell(x, z)] = 1;
        } else blocked.fill(1, cell(left, z), cell(right, z) + 1);
    }
    for (const i of slopes) blocked[i] = 1;
    // Sample usable sides, including the ends of long walls. Visibility is
    // checked separately against the current threat when a position is selected.
    const sites = new Set();
    for (const w of walls) {
      if (w.y > 0 || w.h < 1.04 || w.stair || Math.max(w.w, w.d) < 0.48) continue;
      for (const axis of [0, 1]) {
        const length = axis ? w.d : w.w,
          offset = (axis ? w.w : w.d) / 2 + 0.93;
        const steps = Math.ceil(length / 2.5);
        for (const side of [-1, 1])
          for (let j = 0; j <= steps; j++) {
            const along = (length - 0.4) * (j / steps - 0.5);
            const u = axis ? side * offset : along, v = axis ? along : side * offset;
            const x = w.x + (w.angle ? w.c * u + w.s * v : u),
              z = w.z + (w.angle ? w.c * v - w.s * u : v);
            if (open(x, z)) sites.add(cell(x, z));
          }
      }
    }
    cover.length = 0;
    for (const i of sites) cover.push(point(i));
    connect();
  }
  // Number the connected areas, so an unreachable goal costs no search. A
  // diagonal step needs both neighbours free, so four directions are enough.
  function connect() {
    area.fill(0);
    let id = 0;
    for (let first = 0; first < count; first++) {
      if (blocked[first] || area[first]) continue;
      area[first] = ++id;
      let last = 0;
      queue[last++] = first;
      while (last) {
        const i = queue[--last];
        for (const n of [i + 1, i - 1, i + width, i - width])
          if (!blocked[n] && !area[n]) {
            area[n] = id;
            queue[last++] = n;
          }
      }
    }
  }
  function open(x, z) {
    return (
      x > west &&
      x < -west &&
      z > top &&
      z < south &&
      !blocked[cell(x, z)]
    );
  }

  function nearest(p, r) {
    const x = Math.round(p.x * scale) / scale,
      z = Math.round(p.z * scale) / scale;
    let best = r * r,
      found = -1;
    if (open(x, z)) return cell(x, z);
    for (let a = x - r; a <= x + r; a += 0.5)
      for (let b = z - r; b <= z + r; b += 0.5) {
        const d = (a - p.x) ** 2 + (b - p.z) ** 2;
        if (d <= best && open(a, b)) {
          best = d;
          found = cell(a, b);
        }
      }
    return found;
  }
  // Traverse every crossed cell, including both neighbors at a diagonal corner.
  function clear(a, b) {
    let i = a;
    const x = (b % width) - (a % width),
      z = Math.floor(b / width) - Math.floor(a / width);
    const sx = Math.sign(x),
      sz = Math.sign(z) * width,
      nx = Math.abs(x),
      nz = Math.abs(z);
    let ix = 0,
      iz = 0;
    while (i !== b) {
      const cmp = (1 + 2 * ix) * nz - (1 + 2 * iz) * nx;
      if (cmp === 0 && (blocked[i + sx] || blocked[i + sz])) return false;
      if (cmp <= 0) {
        i += sx;
        ix++;
      }
      if (cmp >= 0) {
        i += sz;
        iz++;
      }
      if (blocked[i]) return false;
    }
    return true;
  }

  // Reuse the search buffers. A generation stamp avoids clearing the entire
  // grid on every decision. The heap holds at most one entry per cell.
  const distance = new Float64Array(count),
    priority = new Float64Array(count);
  const stamp = new Int32Array(count),
    parent = new Int32Array(count);
  const heap = queue,
    slot = new Int32Array(count);
  let generation = 0,
    size = 0;
  function put(i, k) {
    while (k > 1 && priority[i] < priority[heap[k >> 1]]) {
      heap[k] = heap[k >> 1];
      slot[heap[k]] = k;
      k >>= 1;
    }
    heap[k] = i;
    slot[i] = k;
  }
  function take() {
    const i = heap[1],
      last = heap[size--];
    if (size) {
      let k = 1;
      while (k * 2 <= size) {
        let j = k * 2;
        if (j < size && priority[heap[j + 1]] < priority[heap[j]]) j++;
        if (priority[last] <= priority[heap[j]]) break;
        heap[k] = heap[j];
        slot[heap[k]] = k;
        k = j;
      }
      heap[k] = last;
      slot[last] = k;
    }
    return i;
  }
  // Searches stop early once every way is longer than `max` metres.
  function route(from, to, max = Infinity) {
    const start = nearest(from, 1.5),
      end = nearest(to, 2);
    if (start < 0 || end < 0 || area[start] !== area[end]) return null;
    if (clear(start, end)) return [point(end)];
    generation++;
    size = 0;
    distance[start] = priority[start] = 0;
    stamp[start] = generation;
    put(start, ++size);
    const ex = end % width,
      ez = Math.floor(end / width);
    // Grid paths are up to 8% longer than the straightened result.
    const furthest = (max * 1.09 + 3) * scale;
    while (size) {
      const i = take();
      if (i === end) {
        const path = [];
        let next = end;
        while (next !== start) {
          path.push(point(next));
          let prev = parent[next];
          while (prev !== start && clear(next, parent[prev]))
            prev = parent[prev];
          next = prev;
        }
        return path.reverse();
      }
      stamp[i] = -generation;
      for (const delta of directions) {
        const n = i + delta;
        if (blocked[n] || stamp[n] === -generation) continue;
        const diagonal =
          delta !== 1 && delta !== -1 && delta !== width && delta !== -width;
        if (diagonal) {
          const row = delta > 0 ? width : -width;
          if (blocked[i + row] || blocked[n - row]) continue;
        }
        const cost = distance[i] + (diagonal ? Math.SQRT2 : 1);
        const known = stamp[n] === generation;
        if (known && cost >= distance[n]) continue;
        const dx = Math.abs(ex - (n % width)),
          dz = Math.abs(ez - Math.floor(n / width));
        const total =
          cost + Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
        if (total > furthest) continue;
        distance[n] = cost;
        parent[n] = i;
        stamp[n] = generation;
        priority[n] = total;
        put(n, known ? slot[n] : ++size);
      }
    }
    return null;
  }
  refresh();
  return { open, route, cover, refresh };
}
