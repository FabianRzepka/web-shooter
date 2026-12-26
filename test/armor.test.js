import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  protection,
  use,
  equip,
  takeOff,
  hurt,
  weight,
  items,
} from "../src/rules.js";
import {
  starter,
  deploy,
  settle,
  operator,
  readProfile,
} from "../src/profile.js";
import { beginSupply, tickSupply } from "../src/supplies.js";
import { rollSupply } from "../src/loot.js";

for (const [id, n] of [
  ["basicVest", 1],
  ["lightVest", 2],
  ["vest", 3],
]) {
  test(
    id +
      " starts full, stops two hits per plate and can be replated after storage",
    () => {
      const p = fresh();
      p.armor = 4;
      equip(p, 0, [id]);
      assert.equal(protection(p), n * 26);
      assert.equal(use(p, "armor"), false);
      let hp = 100;
      for (let hit = 1; hit <= 2 * n; hit++) {
        const power = [8, 23, 28][hit % 3];
        const event = hurt(p, power);
        hp -= Math.round(power * 0.3);
        assert.equal(event.broken, hit === 2 * n);
        assert.equal(event.armorDamage, 13);
        assert.equal(protection(p), (2 * n - hit) * 13);
        assert.equal(p.hp, hp);
        assert.equal(p.bleeding, false);
      }
      assert.equal(p.worn.vest, id + "HP0D" + (100 - n * 6));
      assert.equal(hurt(p, 7).broken, false);
      assert.equal(p.hp, hp - 7);
      // A 2×2 vest needs a pack: the six pocket cells are a single row.
      assert.equal(takeOff(p, "vest"), false);
      p.worn.pack = "scout";
      assert.ok(takeOff(p, "vest"));
      assert.equal(use(p, "armor"), false);
      assert.equal(p.armor, 4);
      const profile = starter();
      deploy(profile);
      settle(profile, p, true);
      const saved = readProfile({ getItem: () => JSON.stringify(profile) });
      const next = operator(saved);
      assert.ok(equip(next, next.bag.findIndex((x) => items[x].slot === "vest")));
      assert.equal(protection(next), 0);
      const mass = weight(next);
      for (let i = 1; i <= n; i++) {
        const action = beginSupply(next, "armor");
        assert.equal(tickSupply(next, action, 1.99), "active");
        assert.equal(protection(next), (i - 1) * 26);
        assert.equal(tickSupply(next, action, 0.01), "complete");
        assert.equal(tickSupply(next, action, 3), "cancelled");
        assert.equal(protection(next), i * 26);
        assert.equal(next.armor, 4 - i);
        assert.ok(Math.abs(weight(next) - mass) < 0.00001);
      }
      assert.equal(items[next.worn.vest].durability, 100 - n * 6);
      hurt(next, 8);
      assert.ok(use(next, "armor"));
      assert.equal(protection(next), 26 * n);
      assert.equal(use(next, "armor"), false);
    },
  );
}
test("A cancelled use never takes an item from a distant container", () => {
  const p = fresh(),
    chest = { loot: ["med~3"] };
  p.hp = 44;
  const a = beginSupply(p, "med", chest.loot, 0, chest);
  assert.equal(tickSupply(p, a, 2.95, chest), "active");
  assert.equal(tickSupply(p, a, 0.1, null), "cancelled");
  assert.equal(tickSupply(p, a, 2, chest), "cancelled");
  assert.equal(p.hp, 44);
  assert.deepEqual(chest.loot, ["med~3"]);
  const b = beginSupply(p, "med", chest.loot, 0, chest);
  assert.equal(tickSupply(p, b, 3, chest), "complete");
  assert.equal(p.hp, 94);
  assert.deepEqual(chest.loot, ["med~2"]);
});
test("A missing plate, death or a full carrier blocks completion", () => {
  const p = fresh();
  p.bag = ["armor"];
  p.worn.vest = "vestHP26";
  for (const changes of [{ bag: [] }, { worn: { vest: "vest" } }, { hp: 0 }]) {
    const next = { ...p, worn: { ...p.worn }, bag: [...p.bag] };
    const a = beginSupply(next, "armor", next.bag, 0);
    Object.assign(next, changes);
    const snapshot = structuredClone(next);
    assert.equal(tickSupply(next, a, 2), "cancelled");
    assert.deepEqual(next, snapshot);
  }
});
test("Newly looted vests have all plates installed", () => {
  const found = new Set();
  for (let i = 0; i < 100; i++) {
    for (const id of rollSupply("locker", () => i / 100)) {
      if (!items[id].plates) continue;
      assert.equal(items[id].hp, items[id].plates * 26);
      found.add(id);
    }
  }
  assert.deepEqual(found, new Set(["basicVest", "lightVest", "vest"]));
});

test("Only K-3 above half condition stops a Ridge headshot", () => {
  for (const id of [
    null,
    "lightHelmet",
    "helmet",
    "heavyHelmetHP50",
    "heavyHelmetHP51",
    "heavyHelmet",
  ]) {
    const p = fresh();
    if (id) p.worn.helmet = id;
    const event = hurt(p, 90, "head", 2);
    const survives = id === "heavyHelmetHP51" || id === "heavyHelmet";
    assert.equal(event.damage, survives ? 63 : 180);
    assert.equal(event.broken, !!id);
    assert.equal(p.hp, survives ? 37 : 0);
    assert.ok(!p.worn.helmet);
    if (survives) {
      assert.equal(hurt(p, 23, "head").broken, false);
      assert.equal(p.hp, 0);
    }
  }
});
test("Headshots reduce the bonus only and show actual wear until break", () => {
  for (const [id, max, damage, shots] of [
    ["lightHelmet", 50, 39, 2],
    ["helmet", 75, 31, 3],
    ["heavyHelmet", 100, 24, 4],
  ]) {
    const p = fresh();
    p.worn.helmet = id;
    for (let i = 1; i <= shots; i++) {
      const before = protection(p, "head");
      const hit = hurt(p, 23, "head");
      if (i === 1) assert.equal(hit.damage, damage);
      assert.ok(hit.damage > 23);
      assert.equal(hit.armorDamage, Math.min(before, 25));
      assert.equal(protection(p, "head"), Math.max(0, max - 25 * i));
      assert.equal(hit.broken, i === shots);
    }
    assert.equal(hurt(p, 23, "head").damage, 46);
  }
});
test("Plate-only hits report remaining plate points, Ridge reports both numbers", () => {
  const p = fresh();
  p.worn.vest = "vestHP13";
  assert.deepEqual(hurt(p, 23), {
    slot: "vest",
    broken: true,
    damage: 7,
    armorDamage: 13,
  });
  p.worn.vest = "vest";
  assert.deepEqual(hurt(p, 90, "body", 2), {
    slot: "vest",
    broken: true,
    damage: 63,
    armorDamage: 78,
  });
});
test("Ridge penetrates plates and repeated replating cannot repair a carrier", () => {
  const p = fresh();
  p.worn.vest = "vest";
  p.armor = 30;
  assert.equal(hurt(p, 90, "body", 2).damage, 63);
  assert.equal(protection(p), 0);
  assert.equal(p.hp, 37);
  for (let i = 0; i < 5; i++) {
    for (let n = 0; n < 3; n++) assert.ok(use(p, "armor"));
    for (let n = 0; n < 6 && p.worn.vest; n++) hurt(p, 23);
  }
  assert.ok(!p.worn.vest);
  assert.equal(use(p, "armor"), false);
});

test("Legacy helmet condition migrates once in storage and on the operator", () => {
  const save = starter();
  delete save.armorVersion;
  save.stash = ["helmetHP20"];
  save.kit.worn.helmet = "helmetHP10";
  const load = (data) => readProfile({ getItem: () => JSON.stringify(data) });
  const restored = load(load(save));
  assert.equal(restored.stash[0], "helmetHP30");
  assert.equal(restored.kit.worn.helmet, "helmetHP15");
});

test("Old 25-point plate saves keep their plate count without repairing the vest", () => {
  const profile = starter();
  profile.stash = ["lightVestHP25", "vestHP50D70"];
  profile.kit.worn.vest = "vestHP75D85";
  const restored = readProfile({ getItem: () => JSON.stringify(profile) });
  assert.deepEqual(restored.stash, ["lightVestHP26", "vestHP52D70"]);
  assert.equal(restored.kit.worn.vest, "vestD85");
  assert.equal(items[restored.kit.worn.vest].durability, 85);
});
