import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  spawnPoints,
  exits,
  nearestExit,
  tick,
  fresh,
  value,
  used,
  addStack,
  stowGun,
  equipGun,
  takeOff,
} from "../src/rules.js";
import {
  alarmRoutes,
  withinSector,
  newSafe,
  turnKey,
  tickSafe,
  lockPuzzle,
  tunnels,
  limit,
} from "../src/sector.js";
import { rollSupply } from "../src/loot.js";
import {
  storageGrid,
  moveItem,
  detachMods,
  cargoAction,
} from "../src/profile.js";

test("Each cottage guarantees a primary with matching magazines", () => {
  for (const r of [0, 0.99]) {
    const [gun, ammo] = rollSupply("cabin", () => r);
    assert.ok(["spark", "ak", "badger"].includes(gun));
    assert.equal(ammo, gun === "badger" ? "badgerMag" : "energy");
  }
});
test("A vehicle trunk is 6×2 cells and takes one rifle", () => {
  const list = rollSupply("trunk", () => 0),
    p = fresh();
  assert.equal(used(list), 3);
  assert.equal(storageGrid(list).length, 12);
  equipGun(p, ["spark"], 0);
  assert.ok(stowGun(p, "primary", list));
  equipGun(p, ["ak"], 0);
  assert.ok(!stowGun(p, "primary", list));
  p.worn.helmet = "helmet";
  assert.ok(!takeOff(p, "helmet", list));
  assert.ok(addStack(list, "coin"));
  assert.equal(storageGrid(list).length, 12);
});

test("Only a matching golden key starts the single 30 second alarm", () => {
  const safe = newSafe(),
    bag = ["gear", "goldKey", "goldKey"];
  const puzzle = lockPuzzle(() => 0.31);
  assert.ok(!turnKey(safe, puzzle, bag));
  assert.equal(bag.length, 3);
  assert.equal(safe.phase, "locked");
  puzzle.teeth = [...puzzle.target];
  assert.ok(!turnKey(safe, puzzle, ["coin"]));
  assert.ok(turnKey(safe, puzzle, bag));
  assert.ok(!turnKey(safe, puzzle, bag));
  assert.deepEqual(bag, ["gear", "goldKey"]);
  for (let i = 0; i < 1799; i++) assert.ok(!tickSafe(safe, 1 / 60));
  assert.equal(safe.phase, "opening");
  assert.ok(tickSafe(safe, 1 / 60));
  assert.equal(safe.phase, "open");
  assert.ok(!tickSafe(safe, 30));
  assert.ok(!turnKey(safe, puzzle, bag));
  assert.ok(value({ bag: rollSupply("safe") }) > 10000);
  assert.equal(newSafe().phase, "locked");
});
test("Both tunnels extract, have sealed ends and lead back to the main area", () => {
  for (const t of tunnels) {
    const v = { x: t.side * limit, z: t.z + 10 };
    withinSector(v, t.side * 0.1, 0, 0.33);
    assert.equal(v.x, t.side * limit);
    v.z = t.z;
    for (let i = 0; i < 130; i++) withinSector(v, t.side * 0.1, 0, 0.33);
    const exit = nearestExit(v);
    assert.ok(exits.includes(exit));
    assert.ok(Math.abs(v.x - exit.x) < 1e-6);
    assert.equal(
      tick(fresh(), 4, Math.hypot(v.x - exit.x, v.z - exit.z)),
      "won",
    );
    for (let i = 0; i < 200; i++) withinSector(v, t.side * 0.1, 0.1, 0.33);
    assert.ok(Math.abs(v.z - exit.z) < 5);
    assert.ok(Math.abs(v.x) < limit + 26 && Math.abs(v.x) > limit + 25);
    for (let i = 0; i < 300; i++) withinSector(v, -t.side * 0.1, 0, 0.33);
    assert.ok(Math.abs(v.x) < limit);
  }
});
test("Spawn slots are spaced apart and alarm teams start outside the barracks", () => {
  assert.equal(start, spawnPoints[0]);
  for (const a of spawnPoints)
    for (const b of spawnPoints)
      if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1);
  const safe = newSafe();
  assert.equal(alarmRoutes.length, 3);
  for (const [[x, z]] of alarmRoutes)
    assert.ok(Math.hypot(x - safe.x, z - safe.z) > 25);
});
