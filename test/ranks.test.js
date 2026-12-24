import test from "node:test";
import assert from "node:assert/strict";
import {
  credit,
  levelStart,
  levelStep,
  maxLevel,
  progress,
  rankIcon,
  rankLevel,
  ranks,
} from "../src/ranks.js";
import { profileKey, readProfile, settle, starter } from "../src/profile.js";

test("Level thresholds add up from the step costs", () => {
  let total = 0;
  for (let level = 1; level <= maxLevel; level++) {
    assert.equal(levelStart(level), total);
    assert.equal(progress(total).level, level);
    if (level > 1) assert.equal(progress(total - 1).level, level - 1);
    total += levelStep(level);
  }
  assert.equal(levelStart(10), 2340);
  assert.equal(levelStart(50), 27440);
});

test("The last level keeps counting experience and stays full", () => {
  const p = progress(1e6);
  assert.equal(p.level, 50);
  assert.equal(p.points, 5);
  assert.equal(p.share, 1);
  assert.equal(p.total, 1e6);
  assert.equal(ranks[p.rank], "Commander");
});

test("Ranks change every five levels and points come every ten", () => {
  const at = (level) => progress(levelStart(level));
  assert.equal(ranks[at(4).rank], "Recruit");
  assert.equal(ranks[at(5).rank], "Private");
  assert.equal(at(9).points, 0);
  assert.equal(at(10).points, 1);
  assert.equal(at(49).points, 4);
  ranks.forEach((_, i) => assert.equal(at(rankLevel(i)).rank, i));
});

test("Missing or broken experience counts as level one", () => {
  for (const xp of [undefined, null, NaN, -50, "x"])
    assert.equal(progress(xp).level, 1);
});

test("An older profile gets its level from the experience it already has", () => {
  const saved = starter(500);
  saved.xp = 2400;
  const read = readProfile({
    getItem: (key) => (key === profileKey ? JSON.stringify(saved) : null),
  });
  assert.equal(progress(read.xp).level, 10);
  delete saved.xp;
  const bare = readProfile({
    getItem: (key) => (key === profileKey ? JSON.stringify(saved) : null),
  });
  assert.equal(progress(bare.xp).level, 1);
  bare.inRaid = true;
  settle(bare, { ...bare.kit, xp: 200 }, false);
  assert.equal(progress(bare.xp).level, 2);
});

test("Experience is grouped by source", () => {
  const earned = {};
  credit(earned, "kills", 15);
  credit(earned, "kills", 40);
  credit(earned, "loot", 0);
  assert.deepEqual(earned, { kills: { count: 2, xp: 55 } });
});

test("Each rank has its own icon with its own gradient", () => {
  const icons = ranks.map((_, i) => rankIcon(i));
  const ids = icons.map((svg) => /id="(\w+)"/.exec(svg)[1]);
  assert.equal(new Set(ids).size, ranks.length);
  const shapes = icons.map((svg, i) => svg.replaceAll(ids[i], ""));
  assert.equal(new Set(shapes).size, ranks.length);
});
