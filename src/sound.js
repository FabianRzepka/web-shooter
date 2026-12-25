// Short, inharmonic resonances of a struck plate.
function plate(t) {
  if (t < 0) return 0;
  const phase = 2 * Math.PI * t;
  return (
    (0.32 * Math.sin(phase * 318) + 0.21 * Math.sin(phase * 539)) *
      Math.exp(-t * 74) +
    (0.17 * Math.sin(phase * 1187) +
      0.13 * Math.sin(phase * 1263) +
      0.09 * Math.sin(phase * 2931)) *
      Math.exp(-t * 49)
  );
}

const footsteps = ["step", "stepGrass", "stepConcrete", "stepMetal"];
const lengths = { break: 0.14, ownBreak: 0.32, blast: 1.7, plane: 9 };
const loudShots = new Set([
  "akShot", "sparkShot", "badgerShot", "pulse", "pistol", "ridgeShot", "blast",
]);
const quietShots = new Set([
  "akQuiet", "sparkQuiet", "badgerQuiet", "quiet", "ridgeQuiet",
]);
const db = (value) => 10 ** (value / 20);

// Count distinct shooters, so one automatic rifle cannot crowd out distant cues.
export function createBotShotGain() {
  const recent = new Map();
  return (distance, now, line, player) => {
    const base = 0.38 / (1 + distance * 0.083);
    if (!player || !line) return base;
    for (const [shooter, time] of recent)
      if (now - time > 0.25) recent.delete(shooter);
    recent.set(line, now);
    const far = Math.min(1, Math.max(0, (distance - 10) / 25));
    const crowd = Math.min(1, Math.max(0, (recent.size - 2) / 4));
    return base * db((line.team === player.team ? -5 : -2) - 6 * far * crowd);
  };
}

// How far the player's own shot steps back under a hit, a broken plate or a kill.
// The recorded rifles carry more body than the generated ones did, so breaks
// and kills, which live lower than plain hits, need the most room.
const duckHit = -7, duckMajor = -11;

// Overlapping cues use the strongest active reduction, never their sum.
export function createShotDucker(loud, bots, quiet) {
  const active = new Map();
  return (name, now, delay) => {
    const kind = name === "clear" || name === "break" ? name : "hit";
    const duration = kind === "clear" ? 0.13 : kind === "break" ? 0.1 : 0.04;
    active.set(kind, now + delay + duration);
    const fracture = active.get("break") ?? 0;
    const kill = active.get("clear") ?? 0;
    const major = Math.max(fracture, kill);
    const end = Math.max(major, active.get("hit") ?? 0);
    for (const level of [loud, bots, quiet]) level.cancelScheduledValues(now);
    loud.setTargetAtTime(db(major > now ? duckMajor : duckHit), now, 0.001);
    bots.setTargetAtTime(db(major > now ? -4 : -2), now, 0.001);
    if (major > now && end > major) {
      loud.setTargetAtTime(db(duckHit), major, 0.01);
      bots.setTargetAtTime(db(-2), major, 0.01);
    }
    loud.setTargetAtTime(1, end, 0.015);
    bots.setTargetAtTime(1, end, 0.015);
    // Keep the original suppressed shot envelope.
    quiet.setTargetAtTime(0.63, now, 0.001);
    quiet.setTargetAtTime(1, now + 0.022, 0.01);
  };
}
const markers = new Set(["vest", "helmet", "head", "flesh", "break", "clear"]);

// The recorded markers were scaled down to fit 16-bit PCM.
const markerGain = 1.25;
export const feedbackGain = { break: 0.48, breakOnKill: 0.38, clear: markerGain };

export function confirmHit(play, { slot, broken }, head, kill) {
  if (broken) {
    const volume = kill ? feedbackGain.breakOnKill : feedbackGain.break;
    play("break", volume, 0, slot === "helmet" ? 1 : 0.8);
  } else if (!kill) {
    play(slot ?? (head ? "head" : "flesh"), markerGain);
  }
  // Let the fracture at 38 ms (48 ms for a vest) cut through before the bass.
  if (kill) play("clear", feedbackGain.clear, 0, 1, broken ? 0.058 : 0);
}

export function synthesize(kind, rate = 44100, random = Math.random) {
  const heavy = kind === "pulse",
    soft = kind === "quiet",
    shot = heavy || kind === "pistol" || soft || kind === "bot";
  const walking = footsteps.includes(kind);
  const duration = walking
    ? 0.24
    : shot
      ? heavy
        ? 0.76
        : soft
          ? 0.28
          : 0.49
      : (lengths[kind] ?? 0.17);
  const toeDelay = walking ? 0.052 + random() * 0.025 : 0;
  const pcm = new Float32Array(Math.ceil(duration * rate));
  let low = 0,
    body = 0,
    mid = 0,
    phase = 0;
  const tau = Math.PI * 2;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / rate,
      n = random() * 2 - 1;
    low += (n - low) * 0.041;
    body += (n - body) * 0.135;
    mid += (n - mid) * 0.46;
    const tick = (delay, speed) =>
      t < delay ? 0 : Math.exp(-(t - delay) * speed);
    let sample = 0;
    if (shot) {
      const depth = heavy ? 1.18 : soft ? 0.65 : 1;
      phase +=
        (tau *
          ((heavy ? 51 : soft ? 102 : 74) +
            (heavy ? 150 : 230) * Math.exp(-t * 54))) /
        rate;
      const snap = (n - mid) * tick(0, soft ? 192 : 112) * (soft ? 0.18 : 0.89);
      const thump =
        (0.59 * Math.sin(phase) + 1.42 * low) *
        depth *
        tick(0.002, heavy ? 21 : soft ? 44 : 32);
      const texture =
        (body - low) *
        tick(0, soft ? 58 : heavy ? 23 : 34) *
        (soft ? 1.08 : 2.84);
      const attack = (mid - body) * tick(0.001, 89) * (soft ? 0.28 : 1.04);
      const click =
        (n - mid) * (0.19 * tick(0.027, 176) + 0.133 * tick(0.07, 240));
      const decay =
        (body + low) *
        (0.24 * tick(0.054, heavy ? 8 : 13) + 0.14 * tick(0.107, 14)) *
        (soft ? 0.16 : 1);
      sample = snap + thump + texture + attack + click + decay;
      if (kind === "pistol")
        sample = (sample * 0.75 + snap * 0.21) * tick(0, 12);
      if (kind === "bot") sample = sample * 0.51 + body * tick(0, 22) * 0.46;
    } else if (kind === "hit") {
      // Paper targets only.
      sample =
        (mid - low) * tick(0, 78) +
        0.26 * Math.sin(t * tau * 985) * tick(0.006, 71);
    } else if (kind === "whiz") {
      sample =
        ((mid - low) * 0.44 +
          Math.sin(tau * (1660 * t - 2730 * t * t)) * 0.15) *
        Math.exp(-((t - 0.05) ** 2) / 0.0012);
    } else if (kind === "snap") {
      // Supersonic crack of a round passing within a metre or so.
      sample =
        (n - mid) * tick(0, 420) * 1.6 +
        (mid - low) * tick(0.001, 160) * 0.9 +
        0.18 * Math.sin(tau * 3100 * t) * tick(0, 300);
    } else if (kind === "plane") {
      // Propellers that come closer, pass over and leave with a lower pitch.
      const near = Math.exp(-(((t - 4.2) / 2) ** 2)),
        hz = 78 - 11 * Math.tanh((t - 4.2) * 0.9);
      phase += (tau * hz) / rate;
      sample =
        (0.4 * Math.sin(phase) +
          0.24 * Math.sin(2.01 * phase) +
          0.13 * Math.sin(3.03 * phase + 0.6) +
          1.3 * low +
          0.35 * (body - low)) *
        near *
        (0.85 + 0.15 * Math.sin(tau * 7.3 * t));
    } else if (kind === "blast") {
      // A grenade: a hard crack, a falling boom and rubble that rolls out.
      phase += (tau * (34 + 120 * Math.exp(-t * 26))) / rate;
      sample =
        2.2 * (n - mid) * tick(0, 95) +
        1.5 * (mid - low) * tick(0.004, 26) +
        1.5 * Math.sin(phase) * tick(0.002, 7) +
        5.5 * low * tick(0.01, 4.4) +
        1.1 * (body - low) * tick(0.05, 5) * (0.7 + 0.3 * Math.sin(t * 61));
    } else if (kind === "thud") {
      // A round slapping into dirt or cover beside the player.
      sample =
        (low + body * 0.6) * tick(0, 34) * 1.7 +
        (mid - body) * tick(0.002, 95) * 0.55 +
        (n - mid) * tick(0.004, 140) * 0.22;
    } else if (kind === "empty") {
      sample =
        (n - mid) * tick(0, 250) * 0.76 +
        0.25 * Math.sin(tau * 1640 * t) * tick(0.004, 116);
    } else if (kind === "ping") {
      sample =
        plate(t) +
        0.62 * (n - mid) * tick(0, 190) +
        1.15 * (mid - low) * tick(0, 86) +
        0.42 * plate(t - 0.013);
    } else if (kind === "hurt") {
      sample =
        (low + body * 0.5) * tick(0, 39) +
        0.32 * Math.sin(tau * (121 * t - 198 * t * t)) * tick(0.002, 25) +
        0.36 * (mid - body) * tick(0.011, 76);
    } else if (kind === "break" || kind === "ownBreak") {
      // Separate the fracture from the initial shot, then let fragments scatter.
      const split = t - 0.038;
      sample =
        plate(t) +
        (mid - low) *
          (1.55 * tick(0, 83) +
            2.45 * tick(0.038, 41) +
            1.28 * tick(0.078, 66)) +
        (n - body) *
          (0.85 * tick(0.038, 135) +
            0.72 * tick(0.053, 164) +
            0.44 * tick(0.078, 128) +
            0.32 * tick(0.091, 110) +
            0.14 * tick(0.154, 96)) +
        0.62 *
          Math.sin(tau * (188 * split - 390 * split ** 2)) *
          tick(0.038, 32) +
        0.79 * plate(split * 0.83) +
        0.64 * plate((t - 0.091) * 1.53) +
        0.23 * plate((t - 0.154) * 1.17);
      // Keep the full warning for the player's own gear. Enemy debris fades early.
      if (kind === "break") sample *= Math.exp(-Math.max(0, t - 0.052) * 48);
    } else if (walking) {
      // Heel, weight transfer to the toe, then a soft sole scuff.
      const heel = tick(0, 48) - tick(0, 470);
      const toe = tick(toeDelay, 36) - tick(toeDelay, 280);
      const scuff = tick(toeDelay, 25) - tick(toeDelay, 95);
      const weight =
        (1.65 * low + 0.52 * body) * (heel + 0.63 * toe) +
        0.22 * Math.sin(tau * (139 * t - 425 * t * t)) * heel;
      const contact = tick(0, 155) + 0.58 * tick(toeDelay, 136);
      if (kind === "stepGrass") {
        const rustle = tick(0, 19) - tick(0, 95) + 0.85 * scuff;
        sample =
          0.65 * weight +
          (0.49 * (mid - body) + 0.12 * (n - mid)) *
            rustle *
            (0.76 + 0.24 * Math.sin(t * 213) + 0.15 * Math.sin(t * 387));
      } else if (kind === "stepConcrete") {
        sample =
          weight +
          (0.92 * (mid - low) + 0.15 * (n - mid)) * contact +
          0.32 * Math.sin(tau * 236 * t) * tick(0, 78);
      } else if (kind === "stepMetal") {
        sample =
          0.76 * weight +
          0.68 * (mid - low) * contact +
          0.78 * plate(t * 0.7) +
          0.46 * plate((t - toeDelay) * 0.7) +
          (0.16 * Math.sin(tau * 192 * t) + 0.095 * Math.sin(tau * 461 * t)) *
            tick(0, 19);
      } else {
        sample =
          weight +
          (mid - body) * (0.24 * heel + 0.31 * scuff) +
          (n - mid) * 0.07 * scuff;
      }
    } else {
      sample =
        (n - low) * (0.55 * tick(0, 166) + 0.29 * tick(0.024, 101)) +
        0.69 * body * tick(0.014, 55) +
        0.09 * Math.sin(t * 4080) * tick(0.004, 78);
    }
    pcm[i] = Math.tanh(sample * 1.35) * Math.min(1, (duration - t) * 170);
  }
  return pcm;
}
// Samples of a 16-bit mono WAV from a binary file or an offline data URL.
export function readWav(url) {
  const bytes = url instanceof Uint8Array ? url : Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) =>
    c.charCodeAt(0),
  );
  const view = new DataView(bytes.buffer);
  const pcm = new Float32Array((bytes.length - 44) / 2);
  for (let i = 0; i < pcm.length; i++)
    pcm[i] = view.getInt16(44 + i * 2, true) / 32768;
  return { pcm, rate: view.getUint32(24, true) };
}
export function mixer(ctx, recordings = {}) {
  const master = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.knee.value = 6;
  limiter.ratio.value = 5;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.105;
  // Low-pass that closes while the player is pinned down (muffled hearing).
  const muffler = ctx.createBiquadFilter();
  muffler.type = "lowpass";
  muffler.frequency.value = 20000;
  muffler.Q.value = 0.5;
  master.connect(muffler).connect(limiter).connect(ctx.destination);
  const loud = ctx.createGain();
  const quiet = ctx.createGain();
  const bots = ctx.createGain();
  for (const bus of [loud, quiet, bots]) bus.connect(master);
  const duck = createShotDucker(loud.gain, bots.gain, quiet.gain);
  const voices = new Set();
  function startMarker(source, gain, now) {
    if (voices.size >= 3) {
      const oldest = voices.values().next().value;
      voices.delete(oldest);
      oldest.gain.gain.setValueAtTime(oldest.gain.gain.value, now);
      oldest.gain.gain.linearRampToValueAtTime(0, now + 0.003);
      oldest.source.stop(now + 0.003);
    }
    const voice = { source, gain };
    voices.add(voice);
    source.onended = () => voices.delete(voice);
  }
  const clips = new Map();
  const takes = new Map();
  const lastTake = new Map();
  for (const name of [
    "pulse",
    "pistol",
    "hurt",
    "break",
    "ownBreak",
    "quiet",
    "bot",
    "latch",
    "hit",
    "empty",
    "ping",
    "whiz",
    "snap",
    "thud",
    "blast",
    "plane",
  ])
    clips.set(name, makeClip(name));
  for (const [name, url] of Object.entries(recordings)) {
    const { pcm, rate } = readWav(url);
    const buffer = ctx.createBuffer(1, pcm.length, rate);
    buffer.copyToChannel(pcm, 0);
    // "akShot#2" is the second take of "akShot".
    const [shot, take] = name.split("#");
    if (take) takes.set(shot, [...(takes.get(shot) ?? []), buffer]);
    else clips.set(name, buffer);
  }
  function makeClip(name) {
    const data = synthesize(name, ctx.sampleRate);
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    return buffer;
  }
  const steps = new Map(
    footsteps.map((name) => [
      name,
      Array.from({ length: 4 }, () => makeClip(name)),
    ]),
  );
  let foot = 0;
  return {
    master,
    // 0 = clear hearing, 1 = deeply muffled.
    muffle(amount) {
      const hz = 20000 * Math.pow(0.12, Math.min(1, Math.max(0, amount)));
      muffler.frequency.setTargetAtTime(hz, ctx.currentTime, 0.06);
    },
    play(name, volume = 1, pan = 0, rate = 1, delay = 0) {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      const variants = steps.get(name);
      const shots = takes.get(name);
      if (shots) {
        const offset = 1 + Math.floor(Math.random() * (shots.length - 1));
        const take = ((lastTake.get(name) ?? 0) + offset) % shots.length;
        lastTake.set(name, take);
        source.buffer = shots[take];
      } else {
        source.buffer = variants
          ? variants[foot++ % variants.length]
          : clips.get(name);
      }
      const now = ctx.currentTime;
      let bus = master;
      if (loudShots.has(name)) {
        bus = loud;
        volume *= db(-2);
      } else if (quietShots.has(name)) bus = quiet;
      else if (name === "bot") bus = bots;
      if (markers.has(name)) {
        source.playbackRate.value = rate * (0.96 + 0.08 * Math.random());
        gain.gain.value = volume * (0.95 + 0.05 * Math.random());
        startMarker(source, gain, now);
        duck(name, now, delay);
      } else {
        source.playbackRate.value = rate * (0.963 + 0.075 * Math.random());
        gain.gain.value = volume;
      }
      source.connect(gain);
      if (pan && ctx.createStereoPanner) {
        const spatial = ctx.createStereoPanner();
        spatial.pan.value = Math.min(1, Math.max(-1, pan));
        gain.connect(spatial).connect(bus);
      } else gain.connect(bus);
      source.start(now + delay);
    },
  };
}
