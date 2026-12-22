import test from "node:test";
import assert from "node:assert/strict";
import { nextMarker } from "../src/hitMarker.js";

test("marker keeps Warzone colours and flags every headshot", () => {
  const bot = {};
  const helmet = nextMarker(null, bot, true, false, 25);
  assert.equal(helmet.kind, "armor");
  assert.equal(helmet.head, true);
  const bare = nextMarker(helmet, bot, true, false, 0);
  assert.deepEqual([bare.kind, bare.head], ["body", true]);
  const kill = nextMarker(helmet, bot, true, true, 10);
  assert.deepEqual([kill.kind, kill.head], ["kill", true]);
  assert.equal(nextMarker(kill, bot, false, false).head, false);
  assert.equal(nextMarker(kill, bot).level, 0);
});

test("burst emphasis caps and resets on target change or range board", () => {
  const bot = {};
  let marker = nextMarker(null, bot);
  assert.equal(marker.kind, "body");
  for (const level of [1, 2, 3, 3]) {
    marker = nextMarker(marker, bot);
    assert.equal(marker.level, level);
  }
  assert.equal(nextMarker(marker, {}).level, 0);
  assert.equal(nextMarker(marker, null).level, 0);
});

test("one burst keeps health, helmet and plate damage separate", () => {
  const bot = {};
  const first = nextMarker(null, bot, false, false, 13, 4);
  const second = nextMarker(first, bot, true, false, 22, 18);
  const last = nextMarker(second, bot, false, true, 13, 5);
  assert.deepEqual([last.damage, last.helmet, last.vest], [27, 22, 26]);
  for (const [previous, target] of [[last, bot], [second, {}], [null, bot]]) {
    const fresh = nextMarker(previous, target, false, false, undefined, 7);
    assert.deepEqual([fresh.damage, fresh.helmet, fresh.vest], [7, 0, 0]);
  }
});
