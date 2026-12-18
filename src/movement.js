// Store a press across the landing frame and briefly allow jumping off ledges.
export function jumpState() {
  return {
    grounded: true,
    grace: 0.12,
    pending: 0,
    landing: 0,
    impact: 0,
    sinceImpact: 1,
    liftTime: 0,
    boost: 0,
    runningJump: false,
    takeoffSpeed: 0,
    cameraLag: 0,
  };
}
export function queueJump(j) {
  j.pending = 0.19;
}
export function vertical(
  j,
  y,
  v,
  dt,
  floor,
  sprint = false,
  moving = false,
  held = false,
) {
  if (j.pending > 0 && (j.grounded || j.grace > 0)) {
    v = sprint ? 7.32 : 6.92;
    // A tap launches immediately. Holding adds enough impulse over the
    // next 120 ms after a short tap window to reach full jump height.
    j.runningJump = moving;
    j.liftTime = moving ? 0.19 : 0;
    j.boost = sprint ? 31.7 : 35.6;
    if (moving) v = sprint ? 4.65 : 3.95;
    j.grace = j.pending = 0;
    j.grounded = false;
  }
  j.grace = Math.max(0, j.grace - dt);
  j.pending = Math.max(0, j.pending - dt);
  j.landing = Math.max(0, j.landing - dt * 5);
  j.sinceImpact += dt;
  if (!held) j.liftTime = 0;
  const remaining = Math.max(0, j.liftTime - dt);
  const lifting = Math.min(0.12, j.liftTime) - Math.min(0.12, remaining);
  v += j.boost * lifting;
  j.liftTime = remaining;
  v -= 18 * dt;
  const previousY = y;
  y += v * dt;
  if (v <= 0 && y <= floor) {
    if (!j.grounded) {
      j.impact = j.landing = Math.min(1, -v / 6);
      j.sinceImpact = 0;
    }
    y = floor;
    v = 0;
    j.grace = 0.12;
    j.grounded = true;
    j.runningJump = false;
  } else j.grounded = false;
  // Let the operator rise in the frame before the camera catches up.
  j.cameraLag = Math.max(
    -0.09,
    Math.min(0.21, (j.cameraLag + y - previousY) * Math.exp(-14 * dt)),
  );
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

export function newGait(phase = 0) {
  return {
    phase,
    speed: 0,
    forward: 0,
    lateral: 0,
    drive: 0,
    bank: 0,
    airborne: false,
    facing: null,
    turn: 0,
    pivot: 0,
    first: 0,
    brake: 0,
    cut: 0,
    stopTime: 1,
    stopPower: 0,
    stopId: 0,
    pathX: 0,
    pathZ: 0,
    carry: 0,
    brace: 0,
  };
}

export const raiseTime = 0.155;

// Keep weapon travel independent of the stride. A quick trigger tap during a
// sprint commits to finishing the raise, even if released before the shot.
export function updateCarry(g, dt, sprint, engaging) {
  const target = sprint && !engaging ? 1 : 0;
  g.carry = target
    ? Math.min(1, g.carry + dt / 0.24)
    : Math.max(0, g.carry - dt / (engaging ? raiseTime : 0.22));
  const response = 1 - Math.exp(-(engaging ? 16 : 8) * dt);
  g.brace += ((engaging ? 1 : 0) - g.brace) * response;
}

export function carryWeight(g) {
  return g.carry * g.carry * (3 - 2 * g.carry);
}

// While standing, let the shoulders lead a turn. Step through it one boot
// at a time, keeping the other planted until the first has taken the weight.
function pivotStep(g, rotation, dt, grounded) {
  const delta = (g.facing ?? rotation) - rotation;
  g.facing = rotation;
  if (!grounded || g.speed > 0.96) {
    g.turn = g.pivot = 0;
    return;
  }
  g.turn = Math.max(
    -0.86,
    Math.min(0.86, g.turn + Math.atan2(Math.sin(delta), Math.cos(delta))),
  );
  if (!g.pivot && Math.abs(g.turn) < 0.4) return;
  if (!g.pivot) g.first = g.turn > 0 ? 1 : 0;
  g.pivot += dt * (5 + 3 * Math.abs(g.turn));
  if (g.pivot >= 2) g.turn = g.pivot = 0;
}

// Step length in metres. Shorten the stride for a careful walk or a shuffle.
export function stepLength(run, low, speed, lateral, brace = 0) {
  return (
    (0.53 + 0.154 * speed + 0.13 * run - 0.17 * low) *
    (1 - 0.17 * Math.abs(lateral)) *
    (1 - 0.17 * brace)
  );
}
export function gaitAdvance(
  distance,
  run,
  low,
  speed = 4.13,
  lateral = 0,
  brace = 0,
) {
  return (distance * Math.PI) / stepLength(run, low, speed, lateral, brace);
}

// Measure displacement after collisions, projected onto the character's axes.
// The slower velocity envelope supplies a brief lean into starts and stops.
export function advanceGait(
  g,
  dx,
  dz,
  rotation,
  dt,
  run,
  low,
  grounded = true,
) {
  if (dt <= 0) return false;
  const distance = Math.hypot(dx, dz);
  const speed = distance / dt;
  const c = Math.cos(rotation),
    s = Math.sin(rotation);
  const forward = -(dx * s + dz * c) / dt;
  const lateral = (dx * c - dz * s) / dt;
  const follow = 1 - Math.exp(-19 * dt);
  const settle = 1 - Math.exp(-6 * dt);
  const previousSpeed = g.speed;
  // The old direction persists briefly in the hips. Its dot and cross
  // products with the new velocity separate braking from banking.
  const momentum = Math.hypot(g.drive, g.bank);
  const along =
    (forward * g.drive + lateral * g.bank) / Math.max(0.1, momentum);
  const across = (lateral * g.drive - forward * g.bank) / Math.max(1, momentum);
  const braking = grounded
    ? Math.min(1, Math.max(0, momentum - along) / 4.8)
    : 0;
  g.brake +=
    (braking - g.brake) * (1 - Math.exp(-(braking > g.brake ? 24 : 10) * dt));
  g.cut += ((grounded ? Math.tanh(across / 3.5) : 0) - g.cut) * follow;
  g.pathX += dx;
  g.pathZ += dz;
  g.speed += (speed - g.speed) * follow;
  g.forward += (forward - g.forward) * follow;
  g.lateral += (lateral - g.lateral) * follow;
  g.drive += (g.forward - g.drive) * settle;
  g.bank += (g.lateral - g.bank) * settle;
  g.stopTime += dt;
  if (!grounded || speed > 1.2) {
    g.stopPower *= Math.exp(-23 * dt);
  } else if (
    previousSpeed >= 1.2 &&
    speed < 0.55 * previousSpeed &&
    g.stopTime >= 0.36 &&
    !g.airborne
  ) {
    g.stopId++;
    g.stopPower = Math.min(1, Math.max(previousSpeed, momentum) / 4.2);
    g.stopTime = 0;
  }
  pivotStep(g, rotation, dt, grounded);
  if (!grounded) {
    g.airborne = true;
    return false;
  }
  if (g.airborne) {
    g.airborne = false;
    g.phase = Math.round(g.phase / Math.PI) * Math.PI;
  }
  const previous = Math.floor(g.phase / Math.PI);
  g.phase += gaitAdvance(
    distance,
    run,
    low,
    g.speed,
    g.lateral / Math.max(0.1, g.speed),
    g.brace,
  );
  return Math.floor(g.phase / Math.PI) !== previous;
}

// A support interval of 0.5 spans one step. Limit it to leg reach, then
// match the sole's backwards speed to the ground over that entire interval.
export function supportFraction(length, run, lateral) {
  const reach = (0.29 + 0.038 * run) * (1 - 0.57 * lateral * lateral);
  return Math.min(0.54, reach / length);
}
export function footCycle(phase, run, contact = 0.3, low = 0, pace = 1) {
  const cycle = phase / (2 * Math.PI);
  const t = cycle - Math.floor(cycle);
  const swing = Math.max(0, (t - contact) / (1 - contact));
  const reach =
    t < contact
      ? 1 - (2 * t) / contact
      : -Math.cos(swing * Math.PI) - 0.14 * Math.sin(swing * 2 * Math.PI);
  // Recover the heel early, then swing the knee through and extend for
  // contact. Keep the stance interval linear so it matches displacement.
  const arc = Math.sin(Math.PI * swing);
  const recovery = arc * (1 + (0.25 + 0.29 * run) * Math.cos(Math.PI * swing));
  const lift = (0.083 + 0.097 * pace + 0.136 * run) * (1 - 0.52 * low);
  return {
    reach,
    lift: lift * recovery,
    toe:
      (0.32 + 0.26 * pace + 0.39 * run) *
      (1 - 0.32 * low) *
      arc *
      Math.cos(2.5 * swing),
  };
}

export function landingPose(seconds, strength = 1) {
  const x = Math.min(1, Math.max(0, seconds / 0.3));
  return strength * Math.sin(x * Math.PI) * (1 - x) ** 2 * 2.52;
}

// A fast impulse at the hands, a slower response at the shoulder and
// a small settling motion. Sample by age so bursts overlap at any frame rate.
export function shotPose(shots, dt) {
  let recoil = 0,
    shoulder = 0,
    yaw = 0,
    settle = 0;
  for (const shot of shots) {
    const t = shot.age;
    const kick = shot.power * Math.exp(-23 * t) * (1 + 1.55 * Math.sin(41 * t));
    recoil += kick;
    yaw += kick * shot.bias;
    shoulder += shot.power * 36 * t * Math.exp(-14 * t);
    settle += shot.power * Math.exp(-11 * t) * Math.sin(28 * t);
    shot.age += dt;
  }
  while (shots.length && shots[0].age > 0.55) shots.shift();
  return { recoil, shoulder, yaw, settle };
}

export const latchTime = 0.68;
export function reloadPose(progress) {
  function ease(start, end) {
    const x = Math.max(0, Math.min(1, (progress - start) / (end - start)));
    return x * x * (3 - 2 * x);
  }
  // The spare clears the pouch before the wrist turns to line up the well.
  return {
    roll: ease(0, 0.25) - ease(0.73, 1),
    grip: ease(0.025, 0.28) - ease(0.75, 0.96),
    lift: ease(0.32, 0.58),
    insert: ease(0.575, latchTime),
    seat: ease(0.63, latchTime) - ease(latchTime, 0.775),
    release: ease(0.73, 0.825) - ease(0.825, 0.96),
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
