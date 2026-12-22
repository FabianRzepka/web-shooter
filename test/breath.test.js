import test from "node:test";
import assert from "node:assert/strict";
import { breathState, breathTime, stepBreath } from "../src/breath.js";
import { arms, fresh, canReload, reloadMagazine, weapon } from "../src/rules.js";
import { readProfile, starter } from "../src/profile.js";
import { boltPose, impulse, impulseState, recover } from "../src/movement.js";
import { readFileSync } from "node:fs";
import { readWav } from "../src/sound.js";

const peak = (b, seconds, options, dt = 1 / 60) => {
  let top = 0;
  for (let t = 0; t < seconds; t += dt) {
    stepBreath(b, dt, options);
    top = Math.max(top, Math.hypot(b.x, b.y));
  }
  return top;
};

test("Scope sway is slight, gone from the hip and steadied by a held breath", () => {
  const free = peak(breathState(), 12, { ads: 1 });
  assert.ok(free > 0.0015 && free < 0.006);
  assert.equal(peak(breathState(), 3, { ads: 0 }), 0);
  const b = breathState();
  peak(b, 1, { ads: 1, hold: true });
  assert.ok(peak(b, 2, { ads: 1, hold: true }) < free * 0.2);
});

test("Breath runs out, needs a pause and then comes back", () => {
  const b = breathState();
  peak(b, breathTime + 0.1, { ads: 1, hold: true });
  assert.ok(b.spent);
  peak(b, 0.5, { ads: 1, hold: true });
  assert.ok(b.spent, "keeping Shift down does not restart it at once");
  peak(b, 4, { ads: 1 });
  assert.ok(!b.spent && b.air === 1);
});

test("Ridge holds three rounds, cycles between shots and kicks harder", () => {
  const ridge = arms[2];
  assert.equal(ridge.capacity, 3);
  assert.ok(ridge.bolt + 0.24 <= ridge.delay, "the bolt fits the fire rate");
  assert.ok(ridge.load > 3);
  const p = fresh();
  p.index = 2;
  p.ammo[2] = 1;
  p.bag = ["ridge"];
  assert.ok(canReload(p) && reloadMagazine(p));
  assert.equal(p.ammo[2], 3);
  assert.deepEqual(p.mags, ["ridge@1"]);
  const fx = impulseState();
  impulse(fx, ridge.kick, 1, 0, 0.5, ridge);
  assert.ok(fx.rise > (2.5 * Math.PI) / 180);
  recover(fx, ridge.delay);
  assert.ok(Math.abs(fx.recoil) < 0.0005, "back on target before the next shot");
});

test("The bolt starts and ends at rest with audible, finite sounds", () => {
  for (const at of [0, 1])
    for (const v of Object.values(boltPose(at))) assert.equal(v, 0);
  assert.equal(boltPose(0.45).pull, 1);
  for (const name of ["open", "close"]) {
    const file = readFileSync(new URL(`../src/assets/bolt-${name}.wav`, import.meta.url));
    const { pcm, rate } = readWav("data:audio/wav;base64," + file.toString("base64"));
    assert.equal(rate, 44100);
    assert.ok(pcm.length / rate < arms[2].bolt * 0.5);
    assert.ok(pcm.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
    const energy = (a) => a.reduce((v, s) => v + s * s, 0);
    assert.ok(energy(pcm) > 20 && energy(pcm.slice(-1000)) < energy(pcm) * 0.02);
  }
});

test("The light bolt speeds Ridge up at the price of sway, and still fits the cycle", () => {
  const p = fresh();
  const stock = weapon(2, p.mods);
  p.mods[2].bolt = "quickBolt";
  const quick = weapon(2, p.mods);
  assert.ok(quick.delay < stock.delay && quick.delay > 4 / 3);
  assert.ok(quick.bolt + 0.24 <= quick.delay);
  assert.ok(quick.load < stock.load && quick.sway > stock.sway);
  assert.equal(weapon(0, p.mods).bolt, undefined);
});

test("Saved Ridge grips and brakes return to the stash, everything else stays", () => {
  const save = starter();
  save.stash = ["summit+grip+silencer", "coin", "summit+angle+comp"];
  save.stashCells = ["summit+grip+silencer", null, null, "coin", "summit+angle+comp"];
  save.kit.bag = ["summit+comp"];
  // A 4×2 sniper needs a pack to stay in the backpack.
  save.kit.worn.pack = "pack";
  save.kit.mods[2] = { grip: "grip", muzzle: "silencer" };
  const text = JSON.stringify(save);
  const read = readProfile({ getItem: (key) => (key.includes("credits") ? null : text) });
  assert.deepEqual(read.kit.mods[2], { muzzle: "silencer" });
  assert.deepEqual(read.kit.bag, ["summit"]);
  assert.deepEqual(read.stash.slice(0, 3), ["summit+silencer", "coin", "summit"]);
  assert.deepEqual(read.stash.slice(3).sort(), ["angle", "comp", "comp", "grip", "grip"]);
  const again = JSON.stringify(read);
  assert.deepEqual(readProfile({ getItem: () => again }).stash, read.stash);
});
