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
  return { dist, board, contact: !!board || dist < limit || ground <= limit };
}
