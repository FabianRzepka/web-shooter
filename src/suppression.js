// Suppression ("pinned down"): enemy rounds cracking past or slapping into
// cover near the player. Purely presentational, aim is never touched.
// A single round only leaves a mark: a streak and a brief smear on the side
// it passed. Sustained fire builds `level`, which darkens the vignette, adds
// a soft blur in the corners and muffles hearing. It holds briefly after the
// last round, then drains.

export function suppressionState() {
  return { level: 0, hold: 0, side: 0, dx: 0, dy: 1 };
}

// Near-miss pressure. `distance` is the miss distance from the head (m),
// `reach` the furthest a round still counts, `weight` scales the kick.
// `dx, dy` is the screen-space side the round passed on (x right, y up).
export function pressure(s, distance, reach = 2.6, weight = 1, dx = 0, dy = 0) {
  if (!(distance < reach)) return 0;
  const k = 1 - distance / reach;
  const add = weight * (0.05 + 0.15 * k * k);
  s.level = Math.min(1, s.level + add * (1 - 0.35 * s.level));
  s.hold = Math.max(s.hold, 0.6 + 0.5 * k);
  const len = Math.hypot(dx, dy);
  if (len > 1e-4) {
    s.dx = dx / len;
    s.dy = dy / len;
    s.side = Math.min(1, Math.max(s.side, 0.45 + 0.55 * k));
  }
  return add;
}

export function settle(s, dt) {
  s.hold = Math.max(0, s.hold - dt);
  if (!s.hold) s.level = Math.max(0, s.level - dt * (0.25 + 0.3 * s.level));
  s.side = Math.max(0, s.side - dt * 2.2);
}

export function clearSuppression(s) {
  s.level = s.hold = s.side = 0;
}

// Ramp that keeps one or two rounds nearly invisible and lets a burst show.
function ramp(level, from) {
  const t = Math.min(1, Math.max(0, (level - from) / (1 - from)));
  return t * t * (3 - 2 * t);
}

// What to draw and hear: vignette, colour fringe, muffling (0..1 each),
// colour drain, plus the one-sided smear along (dx, dy).
export function look(s) {
  return {
    vignette: ramp(s.level, 0.12),
    fringe: ramp(s.level, 0.3),
    muffle: 0.7 * ramp(s.level, 0.35),
    // Washed-out colour only under heavy, direct fire, and gently.
    drain: 0.3 * ramp(s.level, 0.45),
    smear: s.side * (0.55 + 0.45 * s.level),
    dx: s.dx,
    dy: s.dy,
  };
}

// 0..1 overall strength, used by tests and the HUD.
export function intensity(s) {
  return look(s).vignette;
}
