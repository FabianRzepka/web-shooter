import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  items,
  magazines,
  quickItems,
  stowGun,
  FISTS,
} from "../src/rules.js";
import {
  arrange,
  starter,
  readProfile,
  detachMods,
  storageGrid,
  moveItem,
} from "../src/profile.js";
import { rollSupply, supplyTypes, patrolKit, scavenge } from "../src/loot.js";

test("Saving a stowed pistol cannot generate another starter weapon", () => {
  const account = starter();
  assert.ok(stowGun(account.kit, "sidearm", account.stash));
  const load = () => readProfile({ getItem: () => JSON.stringify(account) });
  assert.equal(load().kit.index, FISTS);
  assert.deepEqual(load().stash, ["kite"]);
  account.kit = fresh();
  assert.equal(load().kit.index, 1);
});
test("Starter cache has pistol supplies only, specialized crates pair every weapon with its ammo", () => {
  let seed = 298;
  const rng = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  for (let n = 0; n < 200; n++)
    for (const type of Object.keys(supplyTypes)) {
      const list = rollSupply(type, rng);
      assert.ok(list.length > 0 && list.every((id) => items[id]));
      const guns = list.filter((id) => items[id].gun != null);
      if (type === "medical") assert.ok(list.includes("med"));
      if (type === "tools") assert.ok(list.includes("gear"));
      if (type === "arms") assert.equal(guns.length, 1);
      if (type === "starter") {
        assert.equal(guns.length, 0);
        assert.ok(list.includes("pulse"));
        assert.ok(!list.includes("energy"));
      }
      for (const id of guns)
        assert.ok(
          list.includes(
            ["energy", "pulse", "ridge", "energy", "badgerMag"][items[id].gun],
          ),
        );
    }
});
test("One percent of lockers upgrade their Field pack to a Military pack", () => {
  const locker = (slot, upgrade) => {
    const rolls = [(slot + 0.5) / 12, upgrade];
    return rollSupply("locker", () => rolls.shift() ?? 0.99);
  };
  assert.deepEqual(locker(2, 0.11999), ["militaryPack"]);
  assert.deepEqual(locker(2, 0.12), ["pack"]);
  let military = 0;
  for (let slot = 0; slot < 12; slot++)
    for (let roll = 0; roll < 100; roll++)
      if (locker(slot, roll / 100).includes("militaryPack")) military++;
  assert.equal(military, 12);
});
test("Bot packs contain one magazine and at most one other supply, even after scavenging", () => {
  for (const [index, ammo] of [
    "energy",
    "pulse",
    "ridge",
    "energy",
  ].entries()) {
    for (const raider of [false, true]) {
      for (const roll of [0, 0.2, 0.45, 0.95]) {
        const { carried } = patrolKit(index, raider, () => roll);
        assert.equal(carried[0], ammo);
        const crate = [
          "med",
          "armor",
          "ak",
          "coin",
          "vest",
          "goldKey",
          "repair",
        ];
        const before = carried.length;
        assert.equal(scavenge(carried, crate), before === 1);
        assert.equal(carried.length, 2);
        assert.ok(!scavenge(carried, crate));
        assert.ok(
          carried.every((id) => [...magazines, ...quickItems].includes(id)),
        );
        assert.equal(crate.length, 7 + before - 2);
        assert.ok(crate.includes("goldKey"));
      }
    }
  }
});
test("Golden keys roll only in regular crates, with a 0.4% threshold", () => {
  for (const type of Object.keys(supplyTypes)) {
    // The case behind the locked door and the supply drop have a chance of their own.
    if (["vault", "airdrop"].includes(type)) continue;
    const eligible = ["arms", "tools", "medical", "field"].includes(type);
    assert.equal(rollSupply(type, () => 0.00399).includes("goldKey"), eligible);
    assert.ok(!rollSupply(type, () => 0.004).includes("goldKey"));
  }
});
test("Knives turn up in lockers, armory crates and supply crates", () => {
  for (const type of Object.keys(supplyTypes)) {
    const stocked = ["locker", "arms", "field"].includes(type);
    assert.equal(rollSupply(type, () => 0.079).includes("knife"), stocked);
    assert.ok(!rollSupply(type, () => 0.08).includes("knife"));
  }
});
test("A second copy can move and lose one mod without displacing the first", () => {
  const p = fresh(),
    id = "spark+reflex+grip",
    list = [id, id, "gear"];
  p.worn.pack = "scout";
  const from = { act: "take", item: id, i: 1 };
  assert.ok(moveItem(p, list, from, { drop: "loot", cell: 10 }));
  assert.equal(storageGrid(list)[9], 1);
  assert.ok(detachMods(p, list, from, "optic"));
  assert.deepEqual(list, [id, "spark+grip", "gear", "reflex"]);
  assert.equal(storageGrid(list)[9], 1);
  assert.ok(
    moveItem(
      p,
      list,
      { ...from, item: "spark+grip" },
      { drop: "bag", cell: 3 },
    ),
  );
  assert.deepEqual(p.bag, ["spark+grip"]);
  assert.equal(storageGrid(list)[0], 0);
  assert.equal(storageGrid(list)[9], -1);
  assert.ok(
    detachMods(p, null, { act: "bagItem", i: 0, item: "spark+grip" }, "all"),
  );
  assert.equal(arrange(p)[3], 0);
  assert.deepEqual(p.bag, ["spark", "grip"]);
});
test("A full pack rejects detach atomically or returns the parts to the open storage", () => {
  const p = fresh(),
    id = "ak+scope+grip";
  p.bag = [id, "coin", "gear", "pack"];
  const from = { act: "bagItem", item: id, i: 0 };
  assert.ok(!detachMods(p, null, from, "all"));
  assert.equal(p.bag[0], id);
  const stash = [];
  assert.ok(detachMods(p, stash, from, "all"));
  assert.deepEqual(stash, ["scope", "grip"]);
  assert.equal(p.bag[0], "ak");
  assert.ok(!detachMods(p, stash, from, "all"));
});
test("A gun uses an available row before relocating existing items", () => {
  const p = fresh();
  p.worn.pack = "scout";
  p.bag = ["coin"];
  arrange(p);
  p.bag.push("spark");
  assert.deepEqual(arrange(p), [0, 1, 1, 1, -1, -1, -1, 1, 1, 1, -1, -1]);
});
test("Moving identical items respects the selected source cell", () => {
  const p = fresh();
  p.bag = ["coin", "gear", "coin"];
  arrange(p);
  const list = ["core"];
  assert.ok(
    moveItem(
      p,
      list,
      { act: "bagItem", i: 2, item: "coin" },
      { drop: "loot", cell: 0 },
    ),
  );
  assert.deepEqual(p.cells.slice(0, 3), ["coin", "gear", "core"]);
});
