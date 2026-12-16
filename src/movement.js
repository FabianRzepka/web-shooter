// Store a press across the landing frame and briefly allow jumping off ledges.
export function jumpState() {
  return { grounded: true, grace: 0.105, pending: 0, landing: 0 };
}
export function queueJump(j) {
  j.pending = 0.155;
}
export function vertical(j, y, v, dt, floor) {
  if (j.pending > 0 && (j.grounded || j.grace > 0)) {
    v = 7.13;
    j.grace = j.pending = 0;
    j.grounded = false;
  }
  j.grace = Math.max(0, j.grace - dt);
  j.pending = Math.max(0, j.pending - dt);
  j.landing = Math.max(0, j.landing - dt * 5);
  v -= 18 * dt;
  y += v * dt;
  if (v <= 0 && y <= floor) {
    if (!j.grounded) j.landing = Math.min(1, -v / 6);
    y = floor;
    v = 0;
    j.grace = 0.105;
    j.grounded = true;
  } else j.grounded = false;
  return { y, v };
}
export function edgeTurn(pixel, extent) {
  const width = Math.min(34, extent * 0.045);
  const distance = Math.min(pixel, extent - 1 - pixel);
  const amount = Math.max(0, Math.min(1, 1 - distance / width));
  return Math.sign(pixel - extent * 0.5) * amount * amount;
}

export function newStance() {
  return { low: false, crouch: 0, side: 1, shoulder: 1 };
}
export function updateStance(pose, dt, onGround) {
  const blend = (v, target, k) => target + (v - target) * Math.exp(-k * dt);
  pose.crouch = blend(pose.crouch, pose.low && onGround ? 1 : 0, 15);
  pose.shoulder = blend(pose.shoulder, pose.side, 12);
}
export function impulseState() {
  return { rise: 0, yaw: 0, kick: 0, flash: 0, ready: 0, swap: 0, bloom: 0 };
}
// A brief impulse with a smooth, frame-independent return.
export function impulse(fx, power, ads, crouch, random = Math.random()) {
  const impact = power * (1 - 0.38 * ads) * (1 - 0.19 * crouch);
  fx.rise = Math.min(0.063, fx.rise + impact * 0.61);
  fx.yaw = Math.max(
    -0.018,
    Math.min(0.018, fx.yaw + impact * (random - 0.48) * 0.35),
  );
  fx.kick = Math.min(0.235, fx.kick + power * 4.25);
  fx.bloom = Math.min(14, fx.bloom + 4.3 + power * 80);
  fx.flash = 0.055;
  fx.ready = 0.32;
}
export function recover(fx, dt) {
  fx.kick *= Math.exp(-17 * dt);
  fx.yaw *= Math.exp(-16 * dt);
  fx.rise *= Math.exp(-13 * dt);
  fx.bloom *= Math.exp(-10 * dt);
  for (const k of ["ready", "flash", "swap"]) fx[k] = Math.max(0, fx[k] - dt);
}
