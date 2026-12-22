export const testKits = [
  { vest: "basicVest", helmet: "lightHelmet" },
  { vest: "lightVest", helmet: "helmet" },
  { vest: "vest", helmet: "heavyHelmet" },
];
export const lanes = [
  [-3.1, 10],
  [0.55, 25],
  [9.4, 50],
];
export const radius = 0.84;
// A plain panel at 25 m that keeps every hole, for learning recoil patterns.
export const sprayWall = { x: -2, metres: 25, y: 1.45, w: 2.2, h: 2.3 };
export function traceBoards(a, dir, dist, limit, ground) {
  let board = null;
  if (dir.z < 0)
    for (const [x, metres] of lanes) {
      const t = (20 - metres - a.z) / dir.z;
      if (t < 0 || t > dist) continue;
      const offset = Math.hypot(a.x + t * dir.x - x, a.y + t * dir.y - 1.61);
      if (offset > radius) continue;
      dist = t;
      board = { metres, bull: offset <= radius * 0.2 };
    }
  if (dir.z < 0) {
    const { x, metres, y, w, h } = sprayWall;
    const t = (20 - metres - a.z) / dir.z;
    if (
      t >= 0 &&
      t <= dist &&
      Math.abs(a.x + t * dir.x - x) <= w / 2 &&
      Math.abs(a.y + t * dir.y - y) <= h / 2
    ) {
      dist = t;
      board = { metres, bull: false, spray: true };
    }
  }
  return { dist, board, contact: !!board || dist < limit || ground <= limit };
}
