// Allow a late press off a ledge, but never buffer a second jump in flight.
export const jumpRecovery = 0.45;
export function jumpState() {
  return {
    grounded: true,
    grace: 0.12,
    pending: 0,
    landing: 0,
    impact: 0,
    sinceImpact: 1,
    liftTime: 0,
    takeoffY: null,
    recovery: 0,
    takeoffSpeed: 0,
    cameraLag: 0,
    airTime: 0,
    flight: 0,
  };
}
export function queueJump(j) {
  if (j.recovery > 0 || (!j.grounded && j.grace <= 0)) return false;
  j.pending = 0.19;
  return true;
}
export function vertical(
  j,
  y,
  v,
  dt,
  floor,
  _sprint = false,
  moving = false,
  held = false,
) {
  if (j.pending > 0 && (j.grounded || j.grace > 0)) {
    // One impulse at takeoff. Releasing early can shorten the arc, never
    // add speed during the ascent.
    v = 6.92;
    j.takeoffY = y;
    j.liftTime = moving ? 0.19 : 0;
    j.grace = j.pending = 0;
    j.grounded = false;
  }
  j.grace = Math.max(0, j.grace - dt);
  j.pending = Math.max(0, j.pending - dt);
  j.landing = Math.max(0, j.landing - dt * 5);
  j.sinceImpact += dt;
  j.recovery = Math.max(0, j.recovery - dt);
  if (!held && j.liftTime > 0) {
    const hold = 1 - Math.min(1, j.liftTime / 0.12);
    const rise = 0.43 + 0.9 * hold;
    v = Math.min(v, Math.sqrt(2 * 18 * Math.max(0, j.takeoffY + rise - y)));
    j.liftTime = 0;
  }
  j.liftTime = Math.max(0, j.liftTime - dt);
  v -= 18 * dt;
  const previousY = y;
  y += v * dt;
  if (v <= 0 && y <= floor) {
    if (!j.grounded) {
      j.impact = j.landing = Math.min(1, -v / 6);
      j.sinceImpact = 0;
      if (j.takeoffY !== null) j.recovery = jumpRecovery;
      j.takeoffY = null;
      j.pending = 0;
    }
    y = floor;
    v = 0;
    j.grace = 0.12;
    j.grounded = true;
    j.airTime = j.flight = 0;
  } else {
    // Share of the flight behind the operator, from the time left until the
    // boots touch the floor below. A crate or a ledge underneath shifts it.
    const first = j.grounded || !j.airTime;
    j.grounded = false;
    j.airTime = (first ? 0 : j.airTime) + dt;
    const left = (v + Math.sqrt(v * v + 36 * Math.max(0, y - floor))) / 18;
    const share = j.airTime / (j.airTime + left);
    j.flight = first
      ? share
      : j.flight + (share - j.flight) * (1 - Math.exp(-22 * dt));
  }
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
    side: 0,
    step: 0,
    // Seconds since the last shot, and whether that one stood alone.
    since: Infinity,
    single: false,
    // Speed at which that spread settles, set by every shot.
    settle: 0,
    // Seconds after that shot before it does.
    calm: 0,
  };
}
// A shot this many cycles after the last one counts as a single shot. Its
// spread starts to settle at once, while a burst waits for the reset pause.
export const singleGap = 1.5;
export const singleCalm = 0.16;
// Never before the next round of full fire, with a frame to spare. The slow
// pistol needs longer than the others.
const singleRest = 1.15;
// Random share added to each round of a recoil pattern.
export const patternJitter = 0.6;
// A brief impulse with a smooth, frame-independent return.
export function impulse(
  fx,
  power,
  ads,
  crouch,
  random = Math.random(),
  gun = { spread: 0.00873, bloom: 0.00262, max: 0.04363 },
  random2 = random,
) {
  const impact = power * (1 - 0.38 * ads) * (1 - 0.19 * crouch);
  // Keep the climb between consecutive rounds, including a simulation tick of grace.
  fx.hold = gun.auto ? gun.delay + 1 / 60 : 0;
  fx.returnSpeed = gun.returnSpeed ?? 13;
  const cap =
    (gun.riseCap ?? 0.063) *
    (gun.lift ?? 1) *
    (1 - 0.24 * ads) *
    (1 - 0.16 * crouch);
  // Follow the weapon pattern with a small random wobble on top.
  const pattern = gun.pattern;
  const [h, v] = pattern
    ? pattern[Math.min(fx.step, pattern.length - 1)]
    : [0, 1];
  const wobble = pattern ? (random - 0.5) * 2 * patternJitter : 0,
    sway = pattern
      ? (random2 - 0.5) * 2 * (patternJitter + (gun.shake ?? 0))
      : 0;
  const climb = impact * v * (1 + wobble) * (gun.lift ?? 1);
  fx.rise = Math.min(cap, fx.rise + climb);
  if (pattern) {
    const sideCap = gun.sideCap * (1 - 0.24 * ads) * (1 - 0.16 * crouch);
    fx.side = Math.max(
      -sideCap,
      Math.min(sideCap, fx.side + impact * (h + sway) * (gun.drift ?? 1)),
    );
  }
  fx.step++;
  fx.single = fx.since > singleGap * (gun.delay ?? 0);
  fx.settle = gun.settle ?? 0;
  fx.calm = Math.max(singleCalm, singleRest * (gun.delay ?? 0));
  fx.since = 0;
  // Ease the camera into each new angle without displacing the HUD.
  fx.lag = fx.rise - fx.recoil;
  // Let part of each kick relax immediately, even at the sustained climb limit.
  fx.tap = gun.auto ? Math.min(fx.rise, climb * 0.32) : 0;
  fx.yaw = Math.max(
    -0.018,
    Math.min(0.018, fx.yaw + impact * (random - 0.5) * 0.23),
  );
  fx.kick = Math.min(0.235, fx.kick + power * 7.5);
  fx.series++;
  // Recoil control parts also tighten the random spread of a long series.
  const control = ((gun.lift ?? 1) + (gun.drift ?? 1)) / 2;
  fx.bloom = Math.min(gun.max - gun.spread, fx.bloom + gun.bloom * control);
  // Bloom holds and the pattern keeps going until the weapon's reset pause.
  fx.wait = gun.reset ?? 0.25;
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
  fx.side *= Math.exp(-fx.returnSpeed * returning);
  fx.lag *= Math.exp(-50 * dt);
  fx.recoil = fx.rise - fx.lag;
  const settle = Math.max(0, dt - fx.wait);
  // Only the part of this step past the calm, and before the full reset.
  const calm = fx.single
    ? Math.max(0, Math.min(dt, fx.wait) - Math.max(0, fx.calm - fx.since))
    : 0;
  fx.since += dt;
  fx.wait = Math.max(0, fx.wait - dt);
  // A pause in fire starts the pattern again from the first round.
  if (!fx.wait) fx.step = 0;
  if (!fx.bloom) fx.series = 0;
  fx.bloom = Math.max(0, fx.bloom - (settle * Math.PI) / 30 - calm * fx.settle);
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
    hipLag: 0,
    stairs: 0,
    elevation: 0,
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
    ads: 0,
    releaseFrom: 0,
    releaseBrace: 0,
    releaseTime: 0,
  };
}

export const raiseTime = 0.155;

// Keep weapon travel independent of the stride. A quick trigger tap during a
// sprint commits to finishing the raise, even if released before the shot.
export function updateCarry(g, dt, sprint, engaging, raise = 1) {
  const target = sprint && !engaging ? 1 : 0;
  g.carry = target
    ? Math.min(1, g.carry + dt / 0.24)
    : Math.max(0, g.carry - dt / (engaging ? raiseTime / raise : 0.22));
  const response = 1 - Math.exp(-(engaging ? 16 : 8) * dt);
  g.brace += ((engaging ? 1 : 0) - g.brace) * response;
}

export function carryWeight(g) {
  return g.carry * g.carry * (3 - 2 * g.carry);
}

// Keep the fast raise, but start the return at rest. The camera and the
// hands share the same progress, including on an interrupted aim.
export function updateAim(g, dt, held, speed = 1) {
  if (held) {
    g.ads += (1 - carryWeight(g) - g.ads) * (1 - Math.exp(-18 * speed * dt));
    g.releaseFrom = g.ads;
    g.releaseBrace = Math.min(g.ads, g.brace);
    g.releaseTime = 0;
  } else if (g.ads > 0) {
    g.releaseTime += dt;
    const t = Math.min(1, g.releaseTime / 0.26);
    const remaining = (1 - t) ** 2 * (1 + 2 * t);
    g.ads = g.releaseFrom * remaining;
    // Let the knees straighten with the stock. Releasing the brace first
    // lifts the whole weapon for a few frames before it begins to lower.
    g.brace = Math.max(g.brace, g.releaseBrace * remaining);
  }
  return g.ads;
}

// While standing, let the shoulders lead a turn. Step through it one boot
// at a time, keeping the other planted until the first has taken the weight.
function pivotStep(g, rotation, dt, grounded) {
  const change = (g.facing ?? rotation) - rotation;
  const delta = Math.atan2(Math.sin(change), Math.cos(change));
  g.facing = rotation;
  // When running, the pelvis catches up to the gaze over the next step.
  // Decay in local space and wrap yaw across the +/- pi boundary.
  g.hipLag = Math.max(
    -0.31,
    Math.min(0.31, (g.hipLag + (grounded ? delta : 0)) * Math.exp(-10 * dt)),
  );
  if (!grounded || g.speed > 0.96) {
    g.turn = g.pivot = 0;
    return;
  }
  g.turn = Math.max(-0.86, Math.min(0.86, g.turn + delta));
  if (!g.pivot && Math.abs(g.turn) < 0.4) return;
  if (!g.pivot) g.first = g.turn > 0 ? 1 : 0;
  g.pivot += dt * (5 + 3 * Math.abs(g.turn));
  if (g.pivot >= 2) g.turn = g.pivot = 0;
}

// Step length in metres. Shorten the stride for a careful walk or a shuffle.
export function stepLength(run, low, speed, lateral, brace = 0, stairs = 0) {
  const extension =
    0.12 * Math.min(1, Math.max(0, speed - 3)) * (1 - low) * (1 - lateral ** 2);
  const length =
    (0.53 + 0.154 * speed + 0.13 * run + extension - 0.17 * low) *
    (1 - 0.17 * Math.abs(lateral)) *
    (1 - 0.17 * brace);
  // Stretch the step at arena speeds instead of speeding up the footfalls.
  const climbing = Math.max(0.65 + 0.21 * run, speed / (3.65 + 0.55 * run));
  return length + (Math.min(length, climbing) - length) * stairs;
}
export function gaitAdvance(
  distance,
  run,
  low,
  speed = 4.13,
  lateral = 0,
  brace = 0,
  stairs = 0,
) {
  return (
    (distance * Math.PI) / stepLength(run, low, speed, lateral, brace, stairs)
  );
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
    g.stairs,
  );
  return Math.floor(g.phase / Math.PI) !== previous;
}

// A support interval of 0.5 spans one step. Limit it to leg reach, then
// match the sole's backwards speed to the ground over that entire interval.
export function supportFraction(length, run, lateral, pace = 1) {
  const reach =
    (0.29 - 0.072 * pace + 0.016 * run) * (1 - 0.44 * lateral * lateral);
  return Math.min(0.54, reach / length);
}
// Cubic Hermite segment. Slopes are derivatives with respect to the
// airborne portion of the stride, including at the contact boundary.
function swingArc(t, start, end, a, b, va, vb) {
  const u = (t - start) / (end - start);
  return (
    a +
    (b - a) * u * u * (3 - 2 * u) +
    (end - start) * u * (1 - u) * ((1 - u) * va - u * vb)
  );
}

export function footCycle(
  phase,
  run,
  contact = 0.3,
  low = 0,
  pace = 1,
  forward = 1,
) {
  const cycle = phase / (2 * Math.PI);
  const t = cycle - Math.floor(cycle);
  if (t <= contact) return { reach: 1 - (2 * t) / contact, lift: 0, toe: 0 };
  const swing = (t - contact) / (1 - contact);
  const arc = Math.sin(Math.PI * swing);
  // Keep the low walk and lateral shuffle compact. Blend into a running
  // stride when there is time for both feet to leave the ground.
  const blend = pace * (1 - low) * Math.max(0, forward) ** 2;
  const velocity = (-2 * (1 - contact)) / contact;
  // Roll off the trailing toe, then brake the heel before contact.
  const roll = Math.min(0.13, 0.75 / -velocity);
  const extent = 1 - velocity * roll * 0.36;
  const walkReach =
    swing < roll
      ? swingArc(swing, 0, roll, -1, -extent, velocity, 0)
      : swing > 1 - roll
        ? swingArc(swing, 1 - roll, 1, extent, 1, 0, velocity)
        : swingArc(swing, roll, 1 - roll, -extent, extent, 0, 0);
  const walkLift =
    (0.083 + 0.097 * pace + 0.055 * run) *
    (1 - 0.52 * low) *
    arc *
    (1 + 0.25 * Math.cos(Math.PI * swing));
  const walkToe =
    (0.32 + 0.26 * pace) * (1 - 0.32 * low) * arc * Math.cos(2.5 * swing);

  // The heel trails the hip, folds up behind the knee, then the shin
  // unfolds and the foot sweeps back at ground speed before touchdown.
  const trail = -1.32 - 0.42 * run;
  const reach =
    swing < 0.15
      ? swingArc(swing, 0, 0.15, -1, trail, velocity, 0)
      : swing < 0.89
        ? swingArc(swing, 0.15, 0.89, trail, 1.18 + 0.16 * run, 0, 0)
        : swingArc(swing, 0.89, 1, 1.18 + 0.16 * run, 1, 0, velocity);
  const peak = 0.158 + 0.258 * run;
  const lift =
    swing < 0.35
      ? swingArc(swing, 0, 0.35, 0, peak, 0.88 + run * 0.48, 0)
      : swingArc(swing, 0.35, 1, peak, 0, 0, -0.46);
  const pitch = 0.62 + 0.73 * run;
  const toe =
    swing < 0.32
      ? swingArc(swing, 0, 0.32, 0, pitch, 4.1 + 2.2 * run, 0)
      : swing < 0.85
        ? swingArc(swing, 0.32, 0.85, pitch, -0.16, 0, 0)
        : swingArc(swing, 0.85, 1, -0.16, 0, 0, 1.9);
  return {
    reach: walkReach + (reach - walkReach) * blend,
    lift: walkLift + (lift - walkLift) * blend,
    toe: walkToe + (toe - walkToe) * blend,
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
// Trigger hand on the bolt: reach, lift, pull back, push home, let go.
export const boltSounds = { boltOpen: 0.17, boltClose: 0.66 };
export function boltPose(progress) {
  const ease = (a, b) => {
    const x = Math.max(0, Math.min(1, (progress - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  return {
    reach: ease(0, 0.14) - ease(0.88, 1),
    lift: ease(0.08, 0.2) - ease(0.76, 0.86),
    pull: ease(0.2, 0.41) - ease(0.5, 0.74),
  };
}
// The reticle and the sampling disk share one angular radius.
// Hip fire suffers far more from running, jumping and fast turns than aimed
// fire. turn is the view rotation speed in rad/s.
export function spreadRadius(gun, fx, speed, ads, crouch, air, turn = 0) {
  const hip = 1 - ads;
  const base = gun.adsSpread
    ? gun.spread * (1 - ads) + ads * gun.adsSpread
    : Math.min(
        gun.max ?? 0,
        gun.spread + fx.bloom * (fx.series < 3 ? 0.45 : 1),
      ) *
      (1 - 0.45 * ads);
  return (
    base *
    (1 + (0.8 * (gun.steady ?? 1) + 1.4 * hip * (gun.hipMove ?? 1)) * Math.min(speed / 7, 1)) *
    (1 + 0.9 * hip * Math.min(turn / 6, 1)) *
    (1 - 0.3 * crouch) *
    (air ? 2.5 + 1.5 * hip : 1)
  );
}
export function sampleDisk(radius, random = Math.random) {
  const r = radius * Math.sqrt(random()),
    a = 2 * Math.PI * random();
  return [r * Math.cos(a), r * Math.sin(a)];
}
