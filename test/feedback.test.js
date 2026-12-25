import test from "node:test";
import assert from "node:assert/strict";
import {
  newStance,
  updateStance,
  impulseState,
  impulse,
  recover,
} from "../src/movement.js";
import { readFileSync } from "node:fs";
import { confirmHit, createBotShotGain, createShotDucker, feedbackGain, mixer, readWav, synthesize } from "../src/sound.js";

test("Transitions blend across frames and standing in the air preserves the selected side", () => {
  const pose = newStance();
  pose.side = -1;
  pose.low = true;
  updateStance(pose, 1 / 60, true);
  assert.ok(
    pose.crouch > 0 &&
      pose.crouch < 1 &&
      pose.shoulder > 0 &&
      pose.shoulder < 1,
  );
  for (let i = 0; i < 30; i++) updateStance(pose, 1 / 60, true);
  assert.ok(pose.crouch > 0.99 && pose.shoulder < -0.99);
  for (let i = 0; i < 30; i++) updateStance(pose, 1 / 60, false);
  assert.ok(pose.crouch < 0.01 && pose.shoulder < -0.99);
});

test("Camera feedback is bounded and returns consistently at different frame rates", () => {
  function simulate(fps) {
    const fx = impulseState();
    for (let i = 0; i < 30; i++) impulse(fx, 0.027, 0, 0, 0.7);
    assert.ok(fx.rise <= 0.063 && fx.bloom <= 14 && fx.kick <= 0.235);
    for (let i = 0; i < fps / 2; i++) recover(fx, 1 / fps);
    assert.equal(fx.flash, 0);
    assert.equal(fx.ready, 0);
    assert.ok(fx.rise > 0 && fx.rise < 0.001);
    return fx;
  }
  const a = simulate(30),
    b = simulate(144);
  for (const key in a) assert.ok(Math.abs(a[key] - b[key]) < 1e-10);
});

test("Generated clips contain finite audio, decay and have distinct energy", () => {
  function energy(kind) {
    let seed = 5;
    const pcm = synthesize(
      kind,
      48000,
      () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    );
    assert.ok(pcm.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
    const sum = (arr) => arr.reduce((v, s) => v + s * s, 0);
    const attack = sum(pcm.slice(0, 2000));
    assert.ok(attack > 0 && sum(pcm.slice(-2000)) < attack * 0.05);
    return sum(pcm);
  }
  const normal = energy("pistol");
  assert.ok(energy("pulse") > normal);
  assert.ok(energy("quiet") < normal);
  for (const kind of [
    "break",
    "ownBreak",
    "ping",
    "hurt",
    "bot",
    "hit",
    "step",
    "stepGrass",
    "stepConcrete",
    "stepMetal",
    "latch",
  ])
    energy(kind);
});

test("every bullet gets one cue, including unprotected heads and legs", () => {
  const calls = [];
  const play = (name) => calls.push(name);
  for (let i = 0; i < 10; i++) confirmHit(play, {}, false, false);
  confirmHit(play, {}, true, false);
  confirmHit(play, { slot: "vest" }, false, false);
  confirmHit(play, { slot: "helmet" }, true, false);
  assert.deepEqual(calls, [...Array(10).fill("flesh"), "head", "vest", "helmet"]);
});

test("kills replace hits and only layer with the original fracture", () => {
  for (const slot of ["helmet", "vest"]) {
    const calls = [];
    const play = (...args) => calls.push(args);
    const head = slot === "helmet";
    confirmHit(play, { slot, broken: true }, head, false);
    confirmHit(play, { slot, broken: true }, head, true);
    confirmHit(play, { slot }, head, true);
    confirmHit(play, {}, head, true);
    assert.deepEqual(calls.map(([name]) => name), [
      "break", "break", "clear", "clear", "clear",
    ]);
    assert.deepEqual(calls[0], ["break", feedbackGain.break, 0, head ? 1 : 0.8]);
    assert.equal(calls[1][1], feedbackGain.breakOnKill);
    assert.ok(calls[1][1] >= 0.75 * calls[0][1] && calls[1][1] < calls[0][1]);
    assert.equal(calls[2][1], feedbackGain.clear);
    assert.ok(calls[2][4] > 0.038 / (calls[1][3] * 0.96));
    assert.equal(calls[3][4], 0);
  }
});

test("TDM prioritizes nearby enemies over allies and distant crossfire", () => {
  const gain = createBotShotGain();
  const player = { team: 0 }, enemy = { team: 1 };
  const raid = gain(35, 0);
  const distant = gain(35, 0, enemy, player);
  const near = gain(8, 0, enemy, player);
  assert.ok(distant < raid);
  for (let i = 0; i < 6; i++)
    assert.equal(gain(35, 0.01, enemy, player), distant);
  assert.ok(gain(35, 0.02, player, player) < distant);
  for (let i = 0; i < 4; i++) gain(35, 0.03, { team: 1 }, player);
  assert.ok(gain(35, 0.04, enemy, player) < distant * 0.51);
  assert.equal(gain(8, 0.04, enemy, player), near);
  assert.equal(gain(35, 0.04), raid);
  assert.equal(gain(35, 0.31, enemy, player), distant);
});

test("shot ducking keeps the strongest cue and preserves the suppressor envelope", () => {
  const param = () => ({
    events: [],
    cancelScheduledValues() { this.events = []; },
    setTargetAtTime(...args) { this.events.push(args); },
  });
  const loud = param(), bots = param(), quiet = param();
  const duck = createShotDucker(loud, bots, quiet);
  duck("vest", 0, 0);
  assert.equal(loud.events[0][0], 10 ** (-7 / 20));
  assert.equal(bots.events[0][0], 10 ** (-2 / 20));
  assert.equal(loud.events[1][1], 0.04);
  duck("break", 1, 0);
  duck("clear", 1, 0.058);
  duck("head", 1.08, 0);
  assert.equal(loud.events[0][0], 10 ** (-11 / 20));
  assert.equal(bots.events[0][0], 10 ** (-4 / 20));
  assert.equal(loud.events.at(-1)[1], 1 + 0.058 + 0.13);
  assert.deepEqual(quiet.events, [[0.63, 1.08, 0.001], [1, 1.08 + 0.022, 0.01]]);
});

const takes = (gun, kind = "shot") => [1, 2, 3, 4].map((n) =>
  new Uint8Array(readFileSync(new URL(`../src/assets/${gun}-${kind}-${n}.wav`, import.meta.url))));

test("recorded rifle shots start at once, fade out and match in level", () => {
  for (const kind of ["shot", "quiet"]) for (const gun of ["ak", "spark", "badger"]) {
    const levels = takes(gun, kind).map((file) => {
      const { pcm, rate } = readWav(file);
      assert.equal(rate, 44100);
      const energy = (a) => a.reduce((v, s) => v + s * s, 0);
      const peak = pcm.reduce((v, s) => Math.max(v, Math.abs(s)), 0);
      assert.ok(peak > 0.85 && peak < 1);
      assert.ok(pcm.findIndex((s) => Math.abs(s) > 0.25) < rate * 0.006);
      assert.ok(energy(pcm.slice(-2000)) < energy(pcm) * 0.001);
      return 10 * Math.log10(energy(pcm));
    });
    assert.ok(Math.max(...levels) - Math.min(...levels) < 3, gun);
  }
});

test("a burst never repeats the same take and plays on the ducked bus", () => {
  const node = () => ({
    gain: { value: 1, setTargetAtTime() {}, cancelScheduledValues() {} },
    threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, frequency: {}, Q: {},
    playbackRate: {}, connect(to) { this.to = to; return to; }, start() {},
  });
  const played = [];
  const ctx = {
    currentTime: 0, sampleRate: 8000, destination: {},
    createGain: node, createDynamicsCompressor: node, createBiquadFilter: node,
    createBufferSource() { const s = node(); played.push(s); return s; },
    createBuffer: () => ({ copyToChannel() {} }),
  };
  const files = Object.fromEntries(takes("ak").map((f, i) => [`akShot#${i + 1}`, f]));
  const sfx = mixer(ctx, files);
  for (let i = 0; i < 40; i++) sfx.play("akShot");
  assert.equal(new Set(played.map((s) => s.buffer)).size, 4);
  for (let i = 1; i < played.length; i++) assert.notEqual(played[i].buffer, played[i - 1].buffer);
  assert.notEqual(played[0].to.to, sfx.master);
});
