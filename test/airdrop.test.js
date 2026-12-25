import test from "node:test";
import assert from "node:assert/strict";
import { dropAltitude, dropChance, dropSpots, fallTime, pickSpot, planDrop, tickDrop } from "../src/airdrop.js";
import { rollSupply } from "../src/loot.js";
import { items, raidTime, saleValue, spawnPoints } from "../src/rules.js";
import { onRoof } from "../src/bunkerPlan.js";
import { limit } from "../src/sector.js";

test("The supply drop is rare and comes about halfway through a raid", () => {
  let drops = 0;
  for (let i = 0; i < 20000; i++) {
    const drop = planDrop();
    if (!drop) continue;
    drops++;
    assert.ok(drop.at > raidTime * 0.43 && drop.at < raidTime * 0.57);
  }
  assert.ok(Math.abs(drops / 20000 - dropChance) < 0.02);
});
test("It is called once, falls and lands once", () => {
  const drop = { phase: "waiting", at: 300, spot: null, fall: 0 },
    news = [];
  for (let time = 310; time > 250; time -= 0.1) {
    const event = tickDrop(drop, time, 0.1, { x: 0, z: 0 });
    if (event) news.push([event, Math.round(time)]);
  }
  assert.deepEqual(news.map(([event]) => event), ["called", "landed"]);
  assert.ok(Math.abs(news[0][1] - news[1][1] - fallTime) <= 1);
  assert.equal(dropAltitude(drop), 0);
  assert.equal(tickDrop(null, 100, 0.1, { x: 0, z: 0 }), null);
});
test("There is a fair spot for every place on the map", () => {
  for (let x = -110; x <= 110; x += 10)
    for (let z = -115; z <= 115; z += 10) {
      const spot = pickSpot({ x, z }, () => 0.99);
      assert.ok(dropSpots[spot], [x, z].join());
      const gap = Math.hypot(dropSpots[spot][0] - x, dropSpots[spot][1] - z);
      assert.ok(gap > 35 && gap < 150);
    }
  for (const [x, z] of dropSpots) {
    assert.ok(Math.abs(x) < limit - 5 && !onRoof(x, z));
    assert.ok(spawnPoints.every((p) => Math.hypot(p.x - x, p.z - z) > 15));
  }
});
test("The crate is worth about a quarter of the safe", () => {
  const sum = (type) => {
    let total = 0;
    for (let i = 0; i < 4000; i++) total += saleValue(rollSupply(type));
    return total / 4000;
  };
  const drop = sum("airdrop");
  assert.ok(drop > 30000 && drop < 50000, String(drop));
  assert.ok(rollSupply("airdrop").every((id) => items[id]));
});
