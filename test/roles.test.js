import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { notice, resetMind, tactics } from "../src/ai.js";
import { aimError, burstSize } from "../src/botAim.js";
import { botFuse, lobFrag, planLob, stepFrag } from "../src/frag.js";
import { dropPrize, prizeChance, prizes } from "../src/loot.js";
import {
  camperChance, drawCamp, drawRole, easeAt, easyError, easyLevels, focused, hearing, leadOf, nests, roles,
} from "../src/roles.js";
import { arms, exits, items, spawnPoints } from "../src/rules.js";

function soldier(x, z, more = {}) {
  const b = {
    root: { position: { x, y: 0, z }, rotation: { y: 0 } },
    hp: 100, i: 0, x, z, raider: false, duck: 0, carried: [], weaponIndex: 0,
    role: "assault", frags: 0, wait: 0, ...more,
  };
  resetMind(b);
  return b;
}
const step = (q, dx, dz) => {
  q.x += dx;
  q.z += dz;
};
const player = (x, z) => ({ ...soldier(x, z), player: true, role: undefined });
const run = (ai, bots, seconds, each) => {
  for (let i = 0; i < seconds * 60; i++) {
    ai.tick(1 / 60);
    for (const b of bots) ai.update(b, 1 / 60);
    each?.(i / 60);
  }
};
const mind = (bots, foe, { clear = () => true, rng = () => 0.5, lob } = {}) =>
  tactics([], bots, [], foe, clear, step, rng, [], () => exits[0], null, lob);

test("the gun decides who can be a marksman", () => {
  for (const roll of [0, 0.3, 0.65, 0.99]) {
    assert.equal(drawRole({ weaponIndex: 2 }, () => roll), "marksman");
    assert.equal(drawRole({ weaponIndex: 0, camper: true }, () => roll), "marksman");
    assert.notEqual(drawRole({ weaponIndex: 4 }, () => roll), "marksman");
    assert.ok(roles[drawRole({ weaponIndex: 0 }, () => roll)]);
  }
});
test("only the scope of a marksman warns, and the camper warns the longest", () => {
  assert.equal(leadOf({ role: "assault" }), 0);
  assert.ok(leadOf({ role: "marksman" }) >= 0.8);
  assert.ok(leadOf({ role: "marksman", camper: true }) > leadOf({ role: "marksman" }));
});
test("good bursts are the exception, and team fighters have none", () => {
  for (const role of Object.keys(roles)) {
    const chance = [false, true].map((raider) => {
      let n = 0;
      for (let i = 0; i < 1000; i++) n += focused({ role, raider }, () => (i + 0.5) / 1000);
      return n / 1000;
    });
    assert.ok(chance[0] < chance[1] && chance[1] < 0.35, role);
  }
  assert.ok(!focused({ raider: true }, () => 0));
  // Without a role nothing about the aim has changed.
  assert.equal(aimError(true, 1, 0, arms[0]), aimError(true, 1, 0, arms[0], "assault"));
  assert.ok(aimError(true, 3, 0, arms[2], "marksman") < aimError(true, 3, 0, arms[2]) / 2);
  assert.ok(burstSize(false, arms[0], () => 0.1, "marksman") <= 2);
});
test("one guard goes around while another one holds the opponent", () => {
  const foe = player(0, -16),
    bots = [soldier(-3, 0), soldier(3, 0, { i: 1 })];
  const ai = mind(bots, foe);
  for (const b of bots) notice(b, foe);
  let most = 0, held = 0;
  run(ai, bots, 4, () => {
    most = Math.max(most, bots.filter((b) => b.order === "flank" && b.path.length).length);
    held += bots.some((b, i) => b.holding > 0 && b.order === "aim" && bots[1 - i].order === "flank");
  });
  assert.equal(most, 1, bots.map((b) => b.order + b.side).join());
  assert.ok(held > 30);
});
test("a player who sits still gets one grenade, a moving one does not", () => {
  for (const moving of [false, true]) {
    const foe = player(0, -14),
      thrown = [],
      b = soldier(0, 0, { role: "marksman", frags: 2 });
    const ai = mind([b], foe, { lob: (who, at) => thrown.push([who, at.x, at.z]) });
    notice(b, foe);
    run(ai, [b], 16, (t) => {
      // Nobody walks here, so the distance stays right for a throw.
      b.root.position.x = b.root.position.z = 0;
      if (moving) foe.root.position.x = 6 * Math.sin(t);
    });
    assert.equal(thrown.length, moving ? 0 : 1);
  }
});
test("no grenade lands beside an ally or comes from a bot that holds its fire", () => {
  for (const change of ["ally", "wait"]) {
    const foe = player(0, -14),
      b = soldier(0, 0, { role: "marksman", frags: 1, wait: change === "wait" ? 999 : 0 }),
      ally = soldier(3, -14, { i: 1, route: [[0, 0]] });
    let n = 0;
    const bots = change === "ally" ? [b, ally] : [b];
    const ai = mind(bots, foe, { lob: () => ++n });
    notice(b, foe);
    run(ai, [b], 12, () => (b.root.position.x = b.root.position.z = 0));
    assert.equal(n, 0, change);
  }
});
test("a guard looks at a noise, never far from the post, and walks back", () => {
  const foe = player(90, 90),
    b = soldier(0, 0),
    far = soldier(-60, 0, { i: 1 });
  const ai = mind([b, far], foe, { clear: () => false });
  ai.hear(b, { x: 30, z: 0 });
  ai.hear(far, { x: 30, z: 0 });
  assert.equal(far.noise, null);
  let reached = 0;
  run(ai, [b], 45, () => (reached = Math.max(reached, b.root.position.x)));
  assert.ok(reached > 18, String(reached));
  assert.equal(b.target, null);
  assert.ok(Math.hypot(b.root.position.x, b.root.position.z) < 14);
});
test("the camper stays low in his nest, looks at the exit and keeps his place in a fight", () => {
  const camp = { x: 80, z: -90, view: { x: 113, z: -100 } },
    foe = player(0, 0),
    b = soldier(80, -90, { role: "marksman", raider: true, camper: true, camp, weaponIndex: 2 });
  let seen = false;
  const ai = mind([b], foe, { clear: () => seen });
  run(ai, [b], 5);
  assert.equal(b.order, "camp");
  assert.ok(b.duckTime > 0);
  const way = Math.atan2(80 - 113, -90 + 100);
  assert.ok(Math.abs(Math.atan2(Math.sin(b.heading - way), Math.cos(b.heading - way))) < 0.31);
  // Somebody walks to the tunnel, further than an ordinary raider would look.
  seen = true;
  b.root.rotation.y = way;
  Object.assign(foe.root.position, { x: 118, z: -100 });
  run(ai, [b], 4);
  assert.equal(b.target, foe);
  assert.deepEqual([b.root.position.x, b.root.position.z], [80, -90]);
});
test("nests overlook the way out, stay out of the tunnel and away from the insertion", () => {
  const cover = [];
  for (let x = -119; x < 145; x += 6) for (let z = -120; z < 121; z += 6) cover.push({ x, z });
  const nav = { cover, route: () => [{}] };
  for (const exit of exits)
    for (const start of spawnPoints) {
      const free = nests(nav, () => true, exit, start);
      assert.ok(free.length > 5);
      for (const p of free) {
        assert.ok(Math.abs(p.x) < 116 && Math.hypot(p.x - start.x, p.z - start.z) > 50);
        assert.ok(Math.hypot(p.x - exit.x, p.z - exit.z) < 72);
      }
    }
  const camp = (first) => {
    let n = 0;
    return drawCamp(nav, () => true, exits[0], spawnPoints[0], () => (n++ ? 0.5 : first));
  };
  assert.ok(camp(camperChance - 0.01).view);
  assert.equal(camp(camperChance), null);
  assert.equal(drawCamp({ cover, route: () => null }, () => true, exits[0], spawnPoints[0], () => 0), null);
});
test("a bot's grenade lands at the place it aims at and leaves time to run", () => {
  const floor = (at, way, length) => Math.min(length, way.y < 0 ? at.y : Infinity);
  for (const d of [9, 14, 21]) {
    const from = new Vector3(0, 1.6, 0),
      to = new Vector3(d, 0, 0),
      short = planLob(from, to, floor);
    assert.notEqual(short, null);
    const f = lobFrag(from, to, short);
    let t = 0;
    while (!stepFrag(f, 1 / 60, floor)) t += 1 / 60;
    assert.ok(Math.abs(f.position.x - d) < 2, d + " " + f.position.x);
    assert.ok(Math.abs(t - botFuse) < 0.05);
  }
  // No throw goes through a high wall.
  const wall = (at, way, length) => Math.min(floor(at, way, length), way.x > 0 && at.x < 6 ? 6 - at.x : Infinity);
  assert.equal(planLob(new Vector3(0, 1.6, 0), new Vector3(14, 0, 0), wall), null);
});
test("new players meet weaker bots, and the help fades away with the levels", () => {
  assert.equal(easeAt(1), 1);
  for (let level = 1; level <= easyLevels; level++) assert.ok(easeAt(level) > easeAt(level + 1));
  for (const level of [easyLevels + 1, 20, 50]) assert.equal(easeAt(level), 0);
  assert.equal(easyError(0), 1);
  assert.ok(easyError(1) > 1.5 && hearing(1) < 1.01 && hearing(0) > 2);
  assert.notEqual(drawRole({ weaponIndex: 0 }, () => 0, 0.2), "marksman");
  const nav = { cover: [{ x: 85, z: -90 }], route: () => [{}] };
  const camp = (ease) => drawCamp(nav, () => true, exits[0], spawnPoints[0], () => 0, ease);
  assert.ok(camp(0));
  assert.equal(camp(0.2), null);
});
test("nobody suppresses for an ally against a new player", () => {
  const foe = player(0, -16),
    bots = [soldier(-3, 0, { ease: 0.2 }), soldier(3, 0, { i: 1, ease: 0.2 })];
  const ai = mind(bots, foe);
  for (const b of bots) notice(b, foe);
  run(ai, bots, 4, () => assert.ok(bots.every((b) => b.holding <= 0)));
});
test("prizes are rare, existing items and prefer what a mission needs", () => {
  const rolls = (...list) => () => list.shift() ?? 0;
  assert.ok(prizeChance.guard < prizeChance.raider && prizeChance.raider < 0.25);
  for (const [kind, pool] of Object.entries(prizes)) {
    for (const id of Object.keys(pool)) assert.ok(items[id], id);
    assert.equal(dropPrize(kind, {}, () => 0.9999) !== null, kind === "camper");
    for (let i = 0; i < 50; i++)
      assert.ok(pool[dropPrize(kind, {}, rolls(0, i / 50))]);
  }
  assert.equal(dropPrize("raider", { drive: 1 }, rolls(0, 0.1, 0.5)), "drive");
  assert.equal(dropPrize("raider", { drive: 0 }, rolls(0, 0.1)), "lens");
  // Things that raiders never carry stay where they are.
  assert.ok(prizes.raider[dropPrize("raider", { gpu: 1 }, rolls(0, 0.1))]);
});
