// Sway of a magnified rifle and the breath that steadies it. The offsets are
// added to the camera, so the shot always goes where the reticle points.
export const breathTime = 4;
export function breathState() {
  return { air: 1, spent: false, calm: 0, t: 0, x: 0, y: 0 };
}
const drift = 0.0026,
  tremor = 0.0005;

export function stepBreath(b, dt, { ads, hold, pace = 0, crouch = 0, pull = 0, sway = 1 }) {
  const holding = hold && ads > 0.69 && !b.spent;
  if (holding) {
    b.air = Math.max(0, b.air - dt / breathTime);
    // Holding to the last second leaves you gasping for a moment.
    if (!b.air) b.spent = true;
  } else {
    b.air = Math.min(1, b.air + dt / 3.2);
    if (b.air >= 0.5) b.spent = false;
  }
  b.calm += ((holding ? 1 : 0) - b.calm) * (1 - Math.exp(-9 * dt));
  // Slow down while calm too, so releasing never jumps to another spot.
  b.t += dt * (b.spent ? 1.7 : 1 - 0.75 * b.calm);
  const size =
    sway *
    ads ** 3 *
    (1 - 0.9 * b.calm) *
    (b.spent ? 1 + 1.2 * (1 - b.air) : 1) *
    (1 + 0.9 * Math.min(1, pace / 3)) *
    (1 - 0.4 * crouch);
  const { t } = b;
  b.x =
    size *
    (drift * (0.8 * Math.sin(0.83 * t) + 0.3 * Math.sin(1.9 * t + 1)) +
      tremor * (Math.sin(7.1 * t) + 0.6 * Math.sin(11.3 * t + 2)));
  b.y =
    size *
      (drift * (0.75 * Math.sin(1.66 * t + 0.6) + 0.2 * Math.sin(2.7 * t)) +
        tremor * (Math.sin(8.3 * t + 1) + 0.6 * Math.sin(12.7 * t))) -
    // Working the bolt tugs the sight down and lets it back.
    0.0045 * pull * ads;
  return b;
}
