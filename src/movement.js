// Store a press across the landing frame and briefly allow jumping off ledges.
export function jumpState() {
  return { grounded: true, grace: 0.12, pending: 0, landing: 0 };
}
export function queueJump(j) {
  j.pending = 0.19;
}
export function vertical(j, y, v, dt, floor, sprint = false) {
  if (j.pending > 0 && (j.grounded || j.grace > 0)) {
    v = sprint ? 7.32 : 6.92;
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
    j.grace = 0.12;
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
  fx.bloom = Math.min(14, fx.bloom + 3.9 + power * 73);
  fx.flash = 0.055;
  fx.ready = 0.32;
}
export function recover(fx, dt) {
  fx.kick *= Math.exp(-17 * dt);
  fx.yaw *= Math.exp(-16 * dt);
  fx.rise *= Math.exp(-13 * dt);
  fx.bloom *= Math.exp(-4.3 * dt);
  for (const k of ["ready", "flash", "swap"]) fx[k] = Math.max(0, fx[k] - dt);
}

// Advance the cycle by distance travelled. The planted foot stays still at a wall.
export function gaitAdvance(distance, run, low) {
  return (distance * Math.PI) / (1.28 + 0.58 * run - 0.38 * low);
}
export function footCycle(phase, run) {
  const cycle = phase / (2 * Math.PI);
  const t = cycle - Math.floor(cycle),
    contact = 0.46 - 0.145 * run;
  const swing = Math.max(0, (t - contact) / (1 - contact));
  const reach =
    t < contact ? 1 - (2 * t) / contact : -Math.cos(swing * Math.PI);
  const arc = Math.sin(Math.PI * swing);
  return {
    reach,
    lift: arc * (0.145 + 0.149 * run) * (1 + 0.29 * Math.cos(Math.PI * swing)),
    toe: arc * (0.37 + 0.4 * run) * Math.cos(2.2 * swing),
  };
}
// The reticle and the sampling disk share one angular radius.
export function spreadRadius(gun, fx, speed, ads, crouch, air) {
  return (
    gun.spread *
    (0.71 + 0.115 * Math.min(speed, 8) + fx.bloom * 0.135 + (air ? 1.18 : 0)) *
    (1 - 0.66 * ads) *
    (1 - 0.19 * crouch)
  );
}
export function sampleDisk(radius, random = Math.random) {
  const r = radius * Math.sqrt(random()),
    a = 2 * Math.PI * random();
  return [r * Math.cos(a), r * Math.sin(a)];
}
