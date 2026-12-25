import { test } from "node:test";
import assert from "node:assert/strict";
import {
  alertSight,
  deployment,
  hostile,
  notice,
  posts,
  resetMind,
  tactics,
  turnToward,
} from "../src/ai.js";
import { navigation } from "../src/navigation.js";
import { exits, spawnPoints } from "../src/rules.js";

function soldier(x = 0, z = 0) {
  const b = {
    root: { position: { x, y: 0, z }, rotation: { y: 0 } },
    hp: 100,
    i: 0,
    x,
    z,
    raider: false,
    duck: 0,
    carried: [],
  };
  resetMind(b);
  return b;
}
const step = (q, dx, dz) => {
  q.x += dx;
  q.z += dz;
};

test("patrol and combat turns take the short arc without snapping or overshooting", () => {
  for (const combat of [false, true])
    for (const fps of [30, 60, 144]) {
      const b = soldier();
      let yaw = Math.PI - 0.1;
      const goal = -Math.PI + 1.6;
      for (let i = 0; i < fps; i++) {
        b.root.rotation.y = yaw;
        b.heading = goal;
        const next = turnToward(b, 1 / fps, combat);
        assert.ok(next >= yaw - 1e-10 && next <= goal + 2 * Math.PI + 1e-10);
        assert.ok(next - yaw <= (combat ? 3.7 : 2.55) / fps + 1e-10);
        yaw = next;
      }
      assert.ok(Math.abs(yaw - goal - 2 * Math.PI) < 0.01);
    }
});

test("an abrupt change of target does not reverse a full speed turn in one frame", () => {
  const b = soldier();
  b.heading = 2.4;
  for (let i = 0; i < 15; i++) b.root.rotation.y = turnToward(b, 1 / 60, true);
  assert.ok(b.turnSpeed > 3);
  b.heading = -1;
  b.root.rotation.y = turnToward(b, 1 / 60, true);
  assert.ok(b.turnSpeed > 0);
  for (let i = 0; i < 15; i++) b.root.rotation.y = turnToward(b, 1 / 60, true);
  assert.ok(b.turnSpeed < 0);
});

test("sixteen mercenaries share a side, three independent rivals start away from the player", () => {
  assert.equal(posts.length, 16);
  assert.equal(spawnPoints.length, 8);
  for (const seed of [0, 0.2, 0.4, 0.6, 0.8, 0.99999]) {
    const { start, rivals: points } = deployment(() => seed);
    assert.ok(spawnPoints.includes(start));
    assert.equal(new Set(points).size, 3);
    assert.ok(
      points.every(
        (p) => p !== start && Math.hypot(p.x - start.x, p.z - start.z) > 50,
      ),
    );
  }
  const merc = soldier(),
    rival = { raider: true };
  assert.ok(!hostile(merc, soldier()));
  assert.ok(
    hostile(merc, rival) &&
      hostile(rival, { raider: true }) &&
      hostile(rival, { player: true }),
  );
  assert.ok(!hostile(rival, rival));
});

test("an interrupted line of sight preserves the last observation and does not flick between opponents", () => {
  const b = soldier(),
    a = { ...soldier(0, -10), player: true },
    c = { ...soldier(3, -9), raider: true };
  notice(b, a);
  a.root.position.x = 10;
  notice(b, c, true);
  assert.equal(b.target, a);
  assert.equal(b.lastSeen.x, 0);
  assert.equal(b.root.rotation.y, 0);
  b.lock = 0;
  notice(b, c, true);
  assert.equal(b.target, c);
  resetMind(b);
  assert.equal(b.target, null);
  assert.equal(b.lastSeen, null);
});

test("routes keep a body radius around corners and use an open gate", () => {
  const wall = { x: 0, z: 0, w: 1, d: 10, y: 0, h: 2 };
  const nav = navigation([wall]);
  const from = { x: -4, z: 0 },
    to = { x: 4, z: 0 };
  for (const [a, b] of [
    [from, to],
    [to, from],
  ]) {
    const path = nav.route(a, b);
    assert.ok(path.length > 1);
    let p = a;
    for (const q of path) {
      for (let j = 0; j <= 100; j++) {
        const x = p.x + ((q.x - p.x) * j) / 100,
          z = p.z + ((q.z - p.z) * j) / 100;
        assert.ok(Math.abs(x) > 0.91 || Math.abs(z) > 5.41);
      }
      p = q;
    }
    assert.deepEqual(p, b);
  }
  const gate = navigation([
    { ...wall, z: -6 },
    { ...wall, z: 6 },
  ]);
  assert.deepEqual(gate.route(from, to), [to]);
});

test("a blocked patrol abandons a failed route and can move again", () => {
  const b = soldier(),
    player = { ...soldier(20, 30), player: true };
  let blocked = true;
  const ai = tactics(
    [],
    [b],
    [],
    player,
    () => false,
    (...args) => {
      if (!blocked) step(...args);
    },
    () => 0.5,
  );
  for (let i = 0; i < 60; i++) ai.update(b, 1 / 60);
  assert.equal(b.root.position.x, 0);
  assert.equal(b.side, 1);
  blocked = false;
  for (let i = 0; i < 100; i++) ai.update(b, 1 / 60);
  assert.ok(b.root.position.x < -1);
});

test("a surviving rival waits at the open exit and leaves without dying in combat", () => {
  const b = soldier(-110, 95),
    player = { ...soldier(0, 64), player: true };
  b.raider = true;
  b.i = 10;
  b.elapsed = 280;
  b.visited = [{}, {}, {}];
  b.shadow = { visible: true };
  const ai = tactics(
    [],
    [b],
    [],
    player,
    () => true,
    step,
    () => 0.5,
    [],
    () => exits[1],
  );
  for (let i = 0; i < 360; i++) {
    ai.update(b, 1 / 60);
    b.root.rotation.y = turnToward(b, 1 / 60, false);
  }
  assert.equal(b.order, "extract");
  assert.ok(!b.escaped);
  for (let i = 0; i < 240 && b.hp > 0; i++) ai.update(b, 1 / 60);
  assert.ok(b.escaped);
  assert.equal(b.shadow.visible, false);
});

test("a mercenary takes cover under pressure, waits, then peeks", () => {
  const b = soldier(),
    player = { ...soldier(0, -10), player: true };
  const wall = { x: 3, z: -2, w: 3, d: 0.5, y: 0, h: 1.2 };
  const ai = tactics(
    [wall],
    [b],
    [],
    player,
    (p, h) => h > 1 || p.x < 1.5 || p.z <= -2,
    step,
    () => 0.5,
  );
  notice(b, player, true);
  const orders = new Set();
  for (let i = 0; i < 240; i++) {
    ai.update(b, 1 / 60);
    orders.add(b.order);
  }
  for (const order of ["cover", "hide", "peek", "aim"])
    assert.ok(orders.has(order), order);
});

test("a mercenary flanks in the open and does not track a hidden player forever", () => {
  const b = soldier(),
    player = { ...soldier(0, -10), player: true };
  let visible = true;
  const ai = tactics(
    [],
    [b],
    [],
    player,
    () => visible,
    step,
    () => 0.5,
  );
  ai.update(b, 1 / 60);
  assert.equal(b.order, "flank");
  assert.ok(Math.abs(b.path.at(-1).x) > 4);
  visible = false;
  for (let i = 0; i < 420; i++) ai.update(b, 1 / 60);
  assert.equal(b.target, null);
  assert.ok(!b.alert);
});

test("alerted guards look 50 m out, the marksman 90 m, team matches keep 33 m", () => {
  assert.equal(alertSight({ weaponIndex: 0 }), 50);
  assert.equal(alertSight({ weaponIndex: 2 }), 90);
  assert.equal(alertSight({ weaponIndex: 2, team: "red" }), 33);
});
