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
  return {
    rise: 0,
    recoil: 0,
    lag: 0,
    tap: 0,
    hold: 0,
    returnSpeed: 13,
    yaw: 0,
    kick: 0,
    flash: 0,
    ready: 0,
    swap: 0,
    bloom: 0,
    wait: 0,
    series: 0,
  };
}
// A brief impulse with a smooth, frame-independent return.
export function impulse(
  fx,
  power,
  ads,
  crouch,
  random = Math.random(),
  gun = { spread: 0.00873, bloom: 0.00262, max: 0.04363 },
) {
  const impact = power * (1 - 0.38 * ads) * (1 - 0.19 * crouch);
  // Keep the climb between consecutive rounds, including a simulation tick of grace.
  fx.hold = gun.auto ? gun.delay + 1 / 60 : 0;
  fx.returnSpeed = gun.returnSpeed ?? 13;
  const cap = (gun.riseCap ?? 0.063) * (1 - 0.24 * ads) * (1 - 0.16 * crouch);
  fx.rise = Math.min(cap, fx.rise + impact);
  // Ease the camera into each new angle without displacing the HUD.
  fx.lag = fx.rise - fx.recoil;
  // Let part of each kick relax immediately, even at the sustained climb limit.
  fx.tap = gun.auto ? Math.min(fx.rise, impact * 0.32) : 0;
  fx.yaw = Math.max(
    -0.018,
    Math.min(0.018, fx.yaw + impact * (random - 0.5) * 0.23),
  );
  fx.kick = Math.min(0.235, fx.kick + power * 7.5);
  fx.series++;
  fx.bloom = Math.min(gun.max - gun.spread, fx.bloom + gun.bloom);
  fx.wait = 0.25;
  fx.flash = 0.055;
  fx.ready = 0.32;
}
export function recover(fx, dt) {
  fx.kick *= Math.exp(-17 * dt);
  fx.yaw *= Math.exp(-16 * dt);
  const returning = Math.max(0, dt - fx.hold);
  fx.hold = Math.max(0, fx.hold - dt);
  const sustained = (fx.rise - fx.tap) * Math.exp(-fx.returnSpeed * returning);
  fx.tap *= Math.exp(-24 * dt);
  fx.rise = sustained + fx.tap;
  fx.lag *= Math.exp(-50 * dt);
  fx.recoil = fx.rise - fx.lag;
  const settle = Math.max(0, dt - fx.wait);
  fx.wait = Math.max(0, fx.wait - dt);
  if (!fx.bloom) fx.series = 0;
  fx.bloom = Math.max(0, fx.bloom - (settle * Math.PI) / 30);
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
  const base = gun.adsSpread
    ? gun.spread * (1 - ads) + ads * gun.adsSpread
    : Math.min(
        gun.max ?? 0,
        gun.spread + fx.bloom * (fx.series < 3 ? 0.32 : 1),
      ) *
      (1 - 0.65 * ads);
  return (
    base *
    (1 + 0.8 * Math.min(speed / 7, 1)) *
    (1 - 0.3 * crouch) *
    (air ? 2.5 : 1)
  );
}
export function sampleDisk(radius, random = Math.random) {
  const r = radius * Math.sqrt(random()),
    a = 2 * Math.PI * random();
  return [r * Math.cos(a), r * Math.sin(a)];
}
