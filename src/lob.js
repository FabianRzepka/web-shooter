// Poses of the arms and the torso around a grenade. No scene here. Every row is
// one moment of the throw, and a curve runs through all of them, so the hands
// never stop or snap between two phases.
import { MathUtils } from "three";

// Metres before the player: the throwing hand and the other one, each to its own
// side (x), up from the hips and forwards (-z). Then the turn of the chest with
// the throwing shoulder forwards, its lean backwards, the hips backwards, down
// and turned, the roll and bend of the wrist, and the way out of the elbow.
const names = [
  "x", "y", "z", "ox", "oy", "oz",
  "turn", "lean", "shift", "drop", "hips",
  "roll", "bend", "swing", "flare",
];
const belt = [0.27, 0.02, -0.02, 0.14, 0.24, -0.32, -0.06, 0, 0, 0, 0, 1, 0, 0, 0.1],
  idle = [0.31, 0.39, -0.27, 0.15, 0.22, -0.31, -0.1, 0, 0, 0, 0, 1.6, -0.2, 0.15, 0.2],
  pin = [0.12, 0.35, -0.34, -0.06, 0.39, -0.37, 0, 0, 0, 0, 0, 1.6, -0.1, 0.2, 0.4],
  home = [0.14, 0.16, -0.28, 0.02, 0.2, -0.36, 0, 0, 0, 0, 0, 1, 0, 0, 0.1];
const far = [
  belt,
  idle,
  pin,
  // The ring is out and both hands part.
  [0.22, 0.42, -0.22, 0.2, 0.33, -0.33, -0.2, 0.02, 0.015, 0, -0.05, 1.6, -0.2, 0.3, 0.5],
  // Drawn back behind the head, the other arm points at the target.
  [0.34, 0.6, 0.08, 0.1, 0.5, -0.45, -0.5, 0.07, 0.05, 0.01, -0.16, 1.6, -0.4, 0.9, 0.5],
  // The release. The hand itself goes to the start of the flight.
  [0.2, 0.66, -0.44, 0.22, 0.26, -0.2, 0.36, -0.07, -0.04, 0.01, 0.12, 1.1, 0.3, 0.4, 0.3],
  [0, 0.22, -0.4, 0.26, 0.1, -0.08, 0.46, -0.1, -0.03, 0.02, 0.1, 1, 0.3, 0, 0.3],
  home,
];
const near = [
  belt,
  idle,
  pin,
  [0.3, 0.2, -0.16, 0.2, 0.32, -0.33, -0.16, 0, 0.02, 0.01, -0.05, 1, -0.1, 0.1, 0.3],
  // Behind the hip, for a swing from below.
  [0.29, -0.03, 0.16, 0.16, 0.3, -0.35, -0.34, -0.05, 0.05, 0.03, -0.14, 0.5, 0, 0, 0.1],
  [0.2, 0.1, -0.42, 0.24, 0.2, -0.2, 0.22, -0.03, -0.03, 0.035, 0.1, 0.5, 0.2, 0, 0.1],
  [0.17, 0.46, -0.45, 0.25, 0.14, -0.12, 0.26, 0.02, -0.02, 0.01, 0.06, 0.8, 0.1, 0, 0.2],
  home,
];
export const releaseStage = 5;
const ease = (t, a, b) => MathUtils.smoothstep(t, a, b);
// Where a phase stands on the curve.
export function lobStage(phase, share) {
  if (phase === "draw") return ease(share, 0.4, 1);
  if (phase === "hold") return 1;
  if (phase === "pull")
    return share < 0.34 ? 1 + ease(share, 0, 0.34) : 2 + 2 * ease(share, 0.2, 1) ** 1.3;
  if (phase === "swing") return 4 + share ** 1.6;
  if (phase === "follow") return 5 + 2 * (1 - (1 - share) ** 1.8);
  return 0;
}
function curve(rows, column, stage) {
  const i = Math.min(rows.length - 2, Math.floor(stage)),
    t = stage - i;
  const b = rows[i][column],
    c = rows[i + 1][column],
    a = rows[i - 1]?.[column] ?? b,
    d = rows[i + 2]?.[column] ?? c;
  // The hand rests while it holds the grenade, so no curve swings past idle.
  const into = i === 1 ? 0 : (c - a) / 2,
    out = i === 0 ? 0 : (d - b) / 2;
  return (
    b +
    t * (into + t * (3 * (c - b) - 2 * into - out + t * (2 * (b - c) + into + out)))
  );
}
export const newLob = () => ({ stage: 0, held: 0, ...Object.fromEntries(names.map((k) => [k, 0])) });
// `low` runs from the overhand throw (0) to the one from below (1).
export function lobPose(phase, share, low, out = newLob()) {
  const stage = (out.stage = lobStage(phase, share));
  names.forEach((name, k) => {
    out[name] = curve(far, k, stage) * (1 - low) + curve(near, k, stage) * low;
  });
  // How far the hand follows the start of the flight.
  out.held = stage > 4 && stage < 6 ? 1 - ease(Math.abs(stage - releaseStage), 0, 1) : 0;
  return out;
}
