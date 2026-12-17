import test from "node:test";
import assert from "node:assert/strict";
import { fresh, items, gunIds, stowGun, FISTS } from "../src/rules.js";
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
          list.includes(["energy", "pulse", "ridge", "energy"][items[id].gun]),
        );
    }
});
test("Raiders carry their real rifle and cannot duplicate loot by collecting it", () => {
  for (const index of [0, 3]) {
    const { carried, mods } = patrolKit(index, true, () => 0.14);
    assert.equal(items[carried[0]].base, gunIds[index]);
    assert.deepEqual(items[carried[0]].mods, mods);
    const crate = ["ak", "coin"];
    assert.ok(scavenge(carried, crate));
    assert.deepEqual(crate, ["ak"]);
    assert.ok(!scavenge(carried, crate));
    assert.equal(carried.filter((id) => id === "coin").length, 1);
  }
});
test("A second copy can move and lose one mod without displacing the first", () => {
  const p = fresh(),
    id = "spark+reflex+grip",
    list = [id, id, "gear"];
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
  p.bag = ["coin"];
  arrange(p);
  p.bag.push("spark");
  assert.deepEqual(arrange(p), [0, -1, -1, 1, 1, 1]);
});
test("Moving identical items respects the selected source cell", () => {
  const p = fresh();
  p.bag = ["coin", "gear", "coin"];
  arrange(p);
  const list = ["pack"];
  assert.ok(
    moveItem(
      p,
      list,
      { act: "bagItem", i: 2, item: "coin" },
      { drop: "loot", cell: 0 },
    ),
  );
  assert.deepEqual(p.cells.slice(0, 3), ["coin", "gear", "pack"]);
});
