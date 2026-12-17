// Original, synthesized game effects. Cache the transients and tails once per session.
export function synthesize(kind, rate = 44100, random = Math.random) {
  const heavy = kind === "pulse",
    soft = kind === "quiet",
    shot =
      heavy || kind === "pistol" || soft || kind === "spark" || kind === "bot";
  const duration = shot
    ? heavy
      ? 0.76
      : soft
        ? 0.28
        : 0.49
    : kind === "clear"
      ? 0.33
      : 0.17;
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
    } else if (kind === "hit" || kind === "clear") {
      const bright = kind === "clear";
      sample =
        (mid - low) * tick(0, 78) +
        0.26 * Math.sin(t * tau * (bright ? 1230 : 985)) * tick(0.006, 71);
      if (bright)
        sample +=
          0.16 * Math.sin(t * tau * 1760) * tick(0.049, 26) +
          0.08 * Math.sin(t * tau * 2350) * tick(0.057, 29);
    } else if (kind === "whiz") {
      sample =
        ((mid - low) * 0.44 +
          Math.sin(tau * (1660 * t - 2730 * t * t)) * 0.15) *
        Math.exp(-((t - 0.05) ** 2) / 0.0012);
    } else if (kind === "empty") {
      sample =
        (n - mid) * tick(0, 250) * 0.76 +
        0.25 * Math.sin(tau * 1640 * t) * tick(0.004, 116);
    } else if (kind === "ping") {
      sample =
        0.31 * Math.sin(tau * 2580 * t) * tick(0, 36) +
        0.18 * Math.sin(tau * 1718 * t) * tick(0.01, 24);
    } else if (kind === "hurt") {
      sample =
        (low + body * 0.5) * tick(0, 39) +
        0.32 * Math.sin(tau * (121 * t - 198 * t * t)) * tick(0.002, 25) +
        0.36 * (mid - body) * tick(0.011, 76);
    } else if (kind === "break") {
      sample =
        (n - low) *
          (0.53 * tick(0, 96) +
            0.25 * tick(0.032, 103) +
            0.21 * tick(0.076, 72)) +
        0.19 * Math.sin(tau * 1358 * t) * tick(0.004, 39) +
        0.14 * Math.sin(tau * 2417 * t) * tick(0.044, 31) +
        0.46 * body * tick(0, 21);
    } else if (kind === "step") {
      sample =
        (low + body * 0.28) * tick(0, 44) +
        0.12 * (mid - body) * tick(0.018, 30);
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
export function mixer(ctx) {
  const master = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.knee.value = 6;
  limiter.ratio.value = 5;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.105;
  master.connect(limiter).connect(ctx.destination);
  const clips = new Map();
  for (const name of [
    "spark",
    "pulse",
    "pistol",
    "hurt",
    "break",
    "quiet",
    "bot",
    "step",
    "latch",
    "hit",
    "clear",
    "empty",
    "ping",
    "whiz",
  ]) {
    const data = synthesize(name, ctx.sampleRate);
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    clips.set(name, buffer);
  }
  return {
    master,
    play(name, volume = 1, pan = 0, rate = 1) {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = clips.get(name);
      source.playbackRate.value = rate * (0.963 + 0.075 * Math.random());
      gain.gain.value = volume;
      source.connect(gain);
      if (pan && ctx.createStereoPanner) {
        const spatial = ctx.createStereoPanner();
        spatial.pan.value = Math.min(1, Math.max(-1, pan));
        gain.connect(spatial).connect(master);
      } else gain.connect(master);
      source.start();
    },
  };
}
