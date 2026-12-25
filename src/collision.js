// Rotate around a piece's centre, keeping its local dimensions for the
// narrow phase. Only the spatial index uses the projected half extents.
export function orient(w, angle) {
  if (!angle) return w;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return {
    ...w,
    angle,
    c,
    s,
    rx: (Math.abs(c) * w.w + Math.abs(s) * w.d) / 2,
    rz: (Math.abs(s) * w.w + Math.abs(c) * w.d) / 2,
  };
}
export function footprint(w, x, z, pad = 0, padZ = pad) {
  const dx = x - w.x,
    dz = z - w.z;
  return (
    Math.abs(w.angle ? w.c * dx - w.s * dz : dx) < w.w / 2 + pad &&
    Math.abs(w.angle ? w.s * dx + w.c * dz : dz) < w.d / 2 + padZ
  );
}

// Work in the unrotated bounds around the same centre as the world box.
export function localPoint(w, p, out) {
  const x = p.x - w.x,
    z = p.z - w.z;
  return out.set(w.x + w.c * x - w.s * z, p.y, w.z + w.s * x + w.c * z);
}
export function localRay(w, origin, dir, out) {
  localPoint(w, origin, out.origin);
  out.direction.set(
    w.c * dir.x - w.s * dir.z,
    dir.y,
    w.s * dir.x + w.c * dir.z,
  );
  return out;
}

export function pushOutside(w, v, r) {
  const dx = v.x - w.x,
    dz = v.z - w.z;
  const x = w.angle ? w.c * dx - w.s * dz : dx,
    z = w.angle ? w.s * dx + w.c * dz : dz;
  if (Math.abs(x) > w.w / 2 + r || Math.abs(z) > w.d / 2 + r) return;
  const u = x - Math.max(-w.w / 2, Math.min(w.w / 2, x));
  const t = z - Math.max(-w.d / 2, Math.min(w.d / 2, z));
  const d = Math.hypot(u, t);
  if (d >= r || !d) return;
  const k = (r - d) / d;
  v.x += k * (w.angle ? w.c * u + w.s * t : u);
  v.z += k * (w.angle ? w.c * t - w.s * u : t);
}

// Take a piece out of a raid, or put it back. It sinks far below the ground,
// so bullets, bots, navigation and ragdolls all ignore it.
export function setWall(w, on) {
  const { y, h } = (w.home ??= { y: w.y, h: w.h });
  w.y = on ? y : -100;
  w.h = on ? h : -99;
  w.bounds.min.y = w.y;
  w.bounds.max.y = w.h;
}

// Include a margin in each bucket so movement and short rays only need
// one lookup, including on seams. Preserve wall order for corner resolution.
const cellSize = 8,
  margin = 4;
const cell = (n) => Math.floor(n / cellSize);
const empty = [];
export function wallIndex(walls) {
  const columns = new Map();
  for (const w of walls) {
    const dx = (w.rx ?? w.w / 2) + margin,
      dz = (w.rz ?? w.d / 2) + margin;
    for (let x = cell(w.x - dx); x <= cell(w.x + dx); x++) {
      if (!columns.has(x)) columns.set(x, new Map());
      const column = columns.get(x);
      for (let z = cell(w.z - dz); z <= cell(w.z + dz); z++) {
        if (!column.has(z)) column.set(z, []);
        column.get(z).push(w);
      }
    }
  }
  return (point, reach = 1) =>
    reach > margin
      ? walls
      : (columns.get(cell(point.x))?.get(cell(point.z)) ?? empty);
}
