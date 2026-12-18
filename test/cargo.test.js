import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  addStack,
  spare,
  reloadMagazine,
  equip,
  arms,
  packedGun,
  use,
} from "../src/rules.js";
import {
  cargoAction,
  storageGrid,
  minCells,
  moveItem,
  arrange,
} from "../src/profile.js";
test("Full pack merges atomically and consumes only matching magazines", () => {
  const p = fresh();
  p.index = 0;
  p.bag = ["pulse", "energy~4", "coin", "gear", "gear", "core"];
  p.ammo[0] = 4;
  assert.equal(addStack(p.bag, "energy~2", 6), false);
  assert.equal(p.bag[1], "energy~4");
  assert.ok(addStack(p.bag, "energy", 6));
  assert.equal(spare(p), 5 * arms[0].capacity);
  assert.ok(reloadMagazine(p));
  assert.equal(p.bag[1], "energy~4");
  assert.equal(p.ammo[0], arms[0].capacity);
  assert.equal(reloadMagazine(p), false);
});
test("Split, sort, transfer and use stacked healing supplies", () => {
  const p = fresh(),
    loot = { loot: ["med~5"] },
    from = { act: "take", item: "med~5", i: 0 };
  assert.ok(cargoAction(p, loot, "split", from));
  assert.deepEqual(loot.loot, ["med~3", "med~2"]);
  cargoAction(p, loot, "sort", "loot");
  assert.ok(cargoAction(p, loot, "fast", from));
  p.hp = 35;
  assert.ok(use(p, "med", p.bag, 0));
  assert.equal(p.hp, 85);
  assert.deepEqual(p.bag, ["med~4"]);
});
test("Stored gun receives only compatible free attachments and keeps its cell", () => {
  const p = fresh();
  p.bag = ["grip", "spark", "angle"];
  arrange(p);
  const gun = {
    act: "bagItem",
    item: "spark",
    i: 1,
    cell: p.cells.indexOf("spark"),
  };
  assert.ok(
    cargoAction(
      p,
      null,
      "install",
      { act: "bagItem", i: 0, item: "grip" },
      gun,
    ),
  );
  assert.equal(arrange(p)[gun.cell], 0);
  assert.equal(p.bag[0], packedGun(0, { grip: "grip" }));
  assert.equal(
    cargoAction(
      p,
      null,
      "install",
      { act: "bagItem", i: 1, item: "angle" },
      { ...gun, item: p.bag[0], i: 0 },
    ),
    false,
  );
});
test("Armor swap preserves wear and ground transfer preserves both items", () => {
  const p = fresh();
  p.worn.helmet = "helmetHP10";
  p.bag = ["helmet"];
  equip(p, 0);
  assert.equal(p.worn.helmet, "helmet");
  const ground = [];
  assert.ok(
    cargoAction(
      p,
      null,
      "ground",
      { act: "bagItem", item: "helmetHP10", i: 0 },
      null,
      ground,
    ),
  );
  assert.deepEqual(ground, ["helmetHP10"]);
});
test("Chest rows and drag merge", () => {
  const p = fresh(),
    list = ["energy~2"];
  p.bag = ["energy~4"];
  for (const [type, n] of [
    ["locker", 6],
    ["medical", 12],
    ["arms", 18],
  ])
    assert.equal(storageGrid(list, minCells({ type, loot: list })).length, n);
  assert.ok(
    moveItem(
      p,
      list,
      { act: "take", i: 0, item: list[0] },
      { drop: "bag", cell: 0 },
    ),
  );
  assert.deepEqual(p.bag, ["energy~5"]);
  assert.deepEqual(list, ["energy"]);
});
