import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { fitPelvis, placeLeg, terrainDrop } from "../src/legIK.js";

test("Hip correction absorbs foot changes and settles consistently across frame rates", () => {
  const settle = (fps) => {
    let drop = 0;
    for (let i = 0; i < fps / 2; i++) drop = terrainDrop(drop, 0.12, 1 / fps);
    return drop;
  };
  assert.ok(settle(60) > 0.119);
  assert.ok(Math.abs(settle(30) - settle(120)) < 1e-8);
  assert.ok(terrainDrop(0.12, 0, 1 / 60) > 0.1);
  assert.ok(terrainDrop(0, 0.12, 1 / 60) < 0.04);
});
import { footwork } from "../src/footwork.js";
import { magazineMotion } from "../src/magazine.js";
import {
  advanceGait,
  footCycle,
  landingPose,
  newGait,
  reloadPose,
  shotPose,
  latchTime,
  stepLength,
  supportFraction,
} from "../src/movement.js";

test("A planted boot tracks the ground across paces and directions", () => {
  for (const [speed, run, low, lateral] of [
    [1, 0, 0, 0],
    [4.13, 0, 0, 0],
    [6.45, 1, 0, 0],
    [6.97, 1, 0, 0],
    [2.4, 0, 1, 0],
    [4.13, 0, 0, 1],
    [4.13, 0, 0, -Math.SQRT1_2],
  ]) {
    const length = stepLength(run, low, speed, lateral);
    const contact = supportFraction(length, run, lateral);
    const g = newGait();
    const dx = (speed * lateral) / 120;
    const dz = (-speed * Math.sqrt(1 - lateral ** 2)) / 120;
    Object.assign(g, { speed, lateral: dx * 120, forward: -dz * 120 });
    for (let frame = 1; frame < 100; frame++) {
      advanceGait(g, dx, dz, 0, 1 / 120, run, low);
      if (g.phase >= 2 * Math.PI * contact) break;
      const step = footCycle(g.phase, run, contact);
      assert.equal(step.lift, 0);
      const retreat = length * contact * (1 - step.reach);
      assert.ok(Math.abs(retreat - (frame * speed) / 120) < 1e-8);
    }
  }
});

test("Running boots match ground velocity on both sides of contact and recover heel first", () => {
  for (const [speed, run] of [
    [4.13, 0],
    [6.45, 1],
    [6.97, 1],
  ]) {
    const length = stepLength(run, 0, speed, 0);
    const contact = supportFraction(length, run, 0);
    const sample = (t) => footCycle(t * 2 * Math.PI, run, contact);
    const eps = 1e-6;
    for (const t of [0, contact]) {
      const before = sample(t - eps);
      const after = sample(t + eps);
      const velocity = ((after.reach - before.reach) * contact) / (4 * eps);
      assert.ok(Math.abs(velocity + 1) < 0.001);
      assert.ok(Math.abs(after.lift - before.lift) < 0.00001);
      assert.ok(Math.abs(after.toe - before.toe) < 0.00001);
    }
    const heel = sample(contact + 0.35 * (1 - contact));
    assert.ok(heel.reach < 0);
    assert.ok(run ? heel.lift > 0.39 : heel.lift > 0.14 && heel.lift < 0.18);
    assert.ok(run ? heel.toe > 0.95 : heel.toe > 0.55 && heel.toe < 0.7);
    const extend = sample(contact + 0.85 * (1 - contact));
    assert.ok(extend.reach > 1 && extend.toe < 0);
    for (let i = 0; i < 240; i++) {
      const { lift, toe } = sample(i / 240);
      const toeHeight =
        0.093 + lift - 0.092 * Math.cos(toe) - 0.205 * Math.sin(toe);
      assert.ok(toeHeight >= 0);
    }
  }
});

test("A sprint stop transfers support in two stages and settles even in mirrored previews", () => {
  for (const scale of [0.746, -0.746]) {
    const legs = [-1, 1].map((s) => ({
      target: new Vector3(0.19 * s, 0.093, 0),
      yaw: 0,
      toe: 0,
    }));
    const adjust = footwork(legs, new Vector3(scale, 1, 0.816));
    const g = newGait();
    const dt = 1 / 60;
    for (let i = 0; i < 60; i++) advanceGait(g, 0, -6.45 * dt, 0, dt, 1, 0);
    legs[1].target.y = 0.19;
    adjust(g, 1, false, dt);
    for (let i = 0; i < 90; i++) {
      advanceGait(g, 0, 0, 0, dt, 0, 0);
      legs.forEach(({ target }, index) =>
        target.set(index ? 0.16 : -0.16, 0.093, 0),
      );
      const load = adjust(g, 0, false, dt);
      if (i === 4) {
        assert.ok(load < -0.5);
        assert.ok(g.brake > 0.6 && legs[1].target.y > 0.14);
        assert.ok(Math.abs(legs[0].target.y - 0.093) < 1e-8);
      }
      if (i === 14) {
        assert.ok(load > 0.5);
        assert.ok(legs[0].target.y > 0.12);
        assert.ok(Math.abs(legs[1].target.y - 0.093) < 1e-8);
      }
    }
    assert.equal(adjust(g, 0, false, dt), 0);
    assert.equal(g.stopId, 1);
    assert.ok(g.brake < 0.005);
    assert.ok(legs.every((l) => l.target.y === 0.093));
  }
});

test("Boots pass each other in separate lanes along a sideways course", () => {
  const scale = new Vector3(0.746, 1, 0.816);
  for (const course of [Math.PI / 2, -Math.PI / 2]) {
    // Both feet are on the line of travel while one swings past the other.
    const legs = [-1, 1].map((s) => ({
      target: new Vector3(0.02 * s, s < 0 ? 0.093 : 0.19, 0),
      yaw: 0,
      toe: 0,
    }));
    footwork(legs, scale)(newGait(), 1, false, 1 / 60, 0, course);
    const dx = (legs[1].target.x - legs[0].target.x) * scale.x,
      dz = (legs[1].target.z - legs[0].target.z) * scale.z;
    assert.ok(dx * Math.cos(course) + dz * Math.sin(course) > 0.11);
  }
});

test("Diagonal braking keeps the first landing fixed as stride weight fades", () => {
  const legs = [-1, 1].map((s) => ({
    target: new Vector3(s * 0.3, s < 0 ? 0.125 : 0.18, s * 0.19),
    yaw: 0, toe: 0,
  }));
  const adjust = footwork(legs, new Vector3(1, 1, 1));
  const g = newGait();
  adjust(g, 1, false, 1 / 60);
  Object.assign(g, { stopId: 1, stopPower: 1, pathX: 0.02, pathZ: 0.02 });
  for (const [stopTime, weight] of [[0.05, 0.95], [0.067, 0.77]]) {
    g.stopTime = stopTime;
    legs[0].target.set(-0.2, 0.093, -0.08);
    adjust(g, weight, false, 1 / 60);
    assert.ok(Math.abs(legs[0].target.x + g.pathX + 0.3) < 1e-8);
    assert.ok(Math.abs(legs[0].target.z + g.pathZ + 0.19) < 1e-8);
  }
});

test("A planted boot keeps its ground position through a strafe and reversal", () => {
  const scale = new Vector3(0.746, 1, 0.816);
  const legs = [-1, 1].map((s) => ({
    target: new Vector3(s * 0.2, s < 0 ? 0.093 : 0.18, 0),
    yaw: 0, toe: 0,
  }));
  const adjust = footwork(legs, scale);
  const g = newGait();
  g.facing = 0;
  adjust(g, 1, false, 1 / 60);
  for (const [x, z, angle] of [[0.08, 0, 0.1], [0.04, 0.1, -0.2], [0, 0.05, 0]]) {
    Object.assign(g, { pathX: x, pathZ: z, facing: angle, brake: 0.6 });
    legs[0].target.set(-0.15, 0.093, 0.18);
    legs[0].yaw = 0;
    adjust(g, 1, false, 1 / 60);
    const boot = legs[0].target.clone().multiply(scale)
      .applyAxisAngle(new Vector3(0, 1, 0), angle).add(new Vector3(x, 0, z));
    assert.ok(Math.abs(boot.x + 0.2 * scale.x) < 1e-8);
    assert.ok(Math.abs(boot.z) < 1e-8);
    assert.ok(Math.abs(legs[0].yaw + angle) < 1e-8);
  }
});

test("Changing direction banks into the turn and keeps the boots apart", () => {
  for (const sign of [-1, 1]) {
    const g = newGait();
    for (let i = 0; i < 60; i++) advanceGait(g, 0, -0.1, 0, 1 / 60, 1, 0);
    advanceGait(g, sign * 0.1, 0, 0, 1 / 60, 1, 0);
    assert.ok(sign * g.cut > 0.2 && g.brake > 0.2);
    const legs = [0.093, 0.19].map((y) => ({
      target: new Vector3(0, y, 0),
      yaw: 0,
      toe: 0,
    }));
    footwork(legs, new Vector3(1, 1, 1))(g, 1, false, 1 / 60);
    assert.equal(legs[0].target.x, 0);
    assert.ok(legs[1].target.x > 0.16);
  }
});

test("Pelvis rotation and extension limits preserve the ankle target and level sole", () => {
  const pelvis = new Group(),
    hip = new Group(),
    knee = new Group(),
    foot = new Group();
  pelvis.add(hip);
  hip.add(knee);
  knee.add(foot);
  hip.position.x = -0.11;
  knee.position.y = -0.428;
  foot.position.y = -0.4;
  for (const yaw of [-0.62, 0, 0.62]) {
    pelvis.rotation.set(0, yaw, 0.05);
    pelvis.position.set(0.03, 0.91, 0.04);
    const target = new Vector3(-0.2, 0.093, -0.32);
    const leg = { hip, knee, foot, target, yaw, toe: 0 };
    fitPelvis(leg, pelvis);
    placeLeg(leg, pelvis);
    assert.ok(foot.getWorldPosition(new Vector3()).distanceTo(target) < 1e-8);
    assert.ok(foot.localToWorld(new Vector3(0, 1, 0)).sub(target).y > 0.99999);
    assert.ok(knee.rotation.x < 0);
  }
});

test("Stopping at a wall, turning across pi and jumping do not generate footsteps", () => {
  const g = newGait(2.4);
  const tick = (angle, grounded = true) =>
    advanceGait(g, 0, 0, angle, 1 / 60, 0, 0, grounded);
  tick(3.13);
  assert.equal(tick(-3.13), false);
  assert.ok(Math.abs(g.turn) < 0.03);
  tick(-2.6);
  assert.ok(g.pivot > 0);
  for (let i = 0; i < 30; i++) tick(-2.6);
  assert.equal(g.turn, 0);
  assert.equal(g.phase, 2.4);
  assert.equal(advanceGait(g, 0, -0.1, 0, 1 / 60, 0, 0, false), false);
  assert.equal(g.phase, 2.4);
  assert.equal(tick(0), false);
  assert.equal(g.phase, Math.PI);
  assert.equal(landingPose(0), 0);
  assert.ok(landingPose(0.08) > 0.9);
  assert.equal(landingPose(0.3), 0);
});

test("A fresh magazine rises from the belt and seats on the latch on either shoulder", () => {
  for (const side of [-1, 1])
    for (let index = 0; index < 4; index++) {
      const chest = new Group(),
        hold = new Group();
      hold.position.set(side * 0.1, 0.42, -0.37);
      hold.rotation.z = -side * 0.7;
      hold.scale.setScalar(0.81);
      const update = magazineMotion(chest, hold);
      const gun = { magazine: new Group() };
      const step = (p) => update(gun, index, p, reloadPose(p), side, 1.55);
      step(0.19);
      assert.ok(!gun.magazine.visible && chest.children[0].visible);
      const hand = step(0.32);
      assert.ok(gun.magazine.visible);
      assert.ok(hold.localToWorld(hand).y < 0.12);
      step(0.59);
      assert.ok(gun.magazine.position.y < -0.1);
      step(latchTime);
      assert.equal(gun.magazine.position.length(), 0);
      assert.equal(reloadPose(latchTime).seat, 1);
      step(0.4);
      step(0);
      assert.ok(!chest.children[0].visible && gun.magazine.visible);
      assert.equal(gun.magazine.position.length(), 0);
    }
  assert.equal(reloadPose(1).grip, 0);
  assert.equal(reloadPose(1).roll, 0);
  assert.equal(reloadPose(1).insert, 1);
});

test("The shoulder follows the initial kick and successive rounds overlap", () => {
  for (const fps of [30, 60, 120]) {
    const round = () => ({ age: 0, power: 0.1, bias: -0.2 });
    const shots = [round()];
    const first = shotPose(shots, 0);
    assert.equal(first.shoulder, 0);
    assert.ok(first.yaw < 0);
    for (let i = 0; i < fps / 10; i++) shotPose(shots, 1 / fps);
    const delayed = shotPose(shots, 0);
    assert.ok(delayed.shoulder > 0.08 && delayed.recoil < 0.01);
    shots.push(round());
    assert.ok(shotPose(shots, 0).recoil > 0.09);
    for (let i = 0; i < fps; i++) shotPose(shots, 1 / fps);
    assert.equal(shots.length, 0);
  }
});
