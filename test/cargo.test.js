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
  canReload,
  combineMags,
  mergeMags,
  itemInfo,
  transfer,
} from "../src/rules.js";
import {
  cargoAction,
  storageGrid,
  minCells,
  moveItem,
  arrange,
  starter,
  readProfile,
} from "../src/profile.js";

test("Military pack saves seven full rows and refuses a smaller pack until the cargo fits", () => {
  const account = starter();
  const p = account.kit;
  p.worn.pack = "pack";
  const loot = ["militaryPack", "gear"];
  assert.ok(equip(p, 0, loot));
  p.bag = Array(41).fill("gear");
  assert.ok(transfer(p, loot, 1));
  assert.equal(transfer(p, ["gear"], 0), false);
  assert.equal(arrange(p)[41], 41);
  const saved = readProfile({ getItem: () => JSON.stringify(account) }).kit;
  assert.equal(saved.bag.length, 42);
  assert.equal(equip(saved, 0, loot), false);
  assert.equal(saved.worn.pack, "militaryPack");
  assert.deepEqual(loot, ["pack"]);
  saved.bag.length = 24;
  assert.ok(equip(saved, 0, loot));
  assert.equal(arrange(saved).length, 24);
  assert.deepEqual(loot, ["militaryPack"]);
});

test("Full pack merges atomically and consumes only matching magazines", () => {
  const p = fresh();
  p.index = 0;
  p.bag = ["pulse", "energy~4", "coin", "gear", "gear", "core"];
  p.mags = ["pulse"];
  p.ammo[0] = 4;
  assert.equal(addStack(p.bag, "energy~2", 6), false);
  assert.equal(p.bag[1], "energy~4");
  assert.ok(addStack(p.bag, "energy", 6));
  assert.equal(spare(p), 5 * arms[0].capacity);
  const dropped = [];
  assert.ok(reloadMagazine(p, dropped));
  assert.equal(p.bag[1], "energy~4");
  assert.equal(p.ammo[0], arms[0].capacity);
  // No free cell: the old magazine with 4 rounds goes to the ground.
  assert.deepEqual(dropped, ["energy@4"]);
  assert.equal(reloadMagazine(p), false);
});
test("Reload keeps leftover rounds as a partial magazine", () => {
  const p = fresh();
  p.index = 0;
  p.bag = ["energy~2"];
  p.mags = ["pulse"];
  p.ammo[0] = 11;
  assert.ok(reloadMagazine(p));
  assert.deepEqual(p.bag, ["energy", "energy@11"]);
  assert.equal(p.ammo[0], 30);
  assert.equal(spare(p), 41);
  p.ammo[0] = 3;
  assert.ok(reloadMagazine(p));
  assert.deepEqual(p.bag, ["energy@11", "energy@3"]);
  // Only partials left: take the fullest one that beats the gun.
  p.ammo[0] = 5;
  assert.ok(canReload(p));
  assert.ok(reloadMagazine(p));
  assert.equal(p.ammo[0], 11);
  assert.deepEqual(p.bag, ["energy@3", "energy@5"]);
  p.ammo[0] = 20;
  assert.equal(canReload(p), false);
  assert.equal(reloadMagazine(p), false);
  assert.equal(itemInfo("energy@15").price, itemInfo("energy").price / 2);
  assert.ok(itemInfo("energy@15").mass < itemInfo("energy").mass);
});
test("Partial magazines combine into full ones", () => {
  const list = ["energy@20", "pulse@5", "energy@25", "energy@1", "pulse@4"];
  assert.ok(combineMags(list));
  assert.deepEqual(list.sort(), ["energy", "energy@16", "pulse@9"].sort());
  assert.deepEqual(mergeMags("energy@16", "energy@20"), ["energy", "energy@6"]);
  assert.deepEqual(mergeMags("pulse@9", "pulse@3"), ["pulse", null]);
  assert.deepEqual(mergeMags("pulse@2", "pulse@3"), ["pulse@5", null]);
  assert.equal(mergeMags("pulse@2", "energy@3"), null);
  assert.equal(combineMags(["energy@3", "pulse@3"]), false);
  const p = fresh();
  p.bag = ["energy@20", "gear", "energy@15"];
  arrange(p);
  const from = { act: "bagItem", item: "energy@20", i: 0 };
  assert.ok(
    moveItem(p, null, from, {
      drop: "bag",
      cell: p.cells.indexOf("energy@15"),
    }),
  );
  assert.deepEqual(p.bag.slice().sort(), ["energy", "energy@5", "gear"].sort());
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
  p.worn.pack = "scout";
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
test("Wide items slide one cell beside small loot and keep their new positions", () => {
  const p = fresh();
  p.worn.pack = "scout";
  p.bag = ["coin", "spark", "gear"];
  p.cells = ["coin", null, "spark", null, null, "gear"];
  const from = { act: "bagItem", item: "spark", i: 1 };
  // A rifle covers 3×2 cells: its row and the same columns in the next row.
  assert.deepEqual(arrange(p), [0, -1, 1, 1, 1, 2, -1, -1, 1, 1, 1, -1]);
  assert.ok(moveItem(p, null, from, { drop: "bag", cell: 1 }));
  assert.deepEqual(arrange(p), [0, 1, 1, 1, -1, 2, -1, 1, 1, 1, -1, -1]);
  assert.ok(moveItem(p, null, from, { drop: "bag", cell: 2 }));
  assert.deepEqual(arrange(p), [0, -1, 1, 1, 1, 2, -1, -1, 1, 1, 1, -1]);
  assert.equal(moveItem(p, null, from, { drop: "bag", cell: 3 }), false);
  assert.deepEqual(arrange(p), [0, -1, 1, 1, 1, 2, -1, -1, 1, 1, 1, -1]);
  const list = ["gear"];
  assert.ok(moveItem(p, list, from, { drop: "loot", cell: 1 }));
  assert.deepEqual(storageGrid(list).slice(0, 10), [0, 1, 1, 1, -1, -1, -1, 1, 1, 1]);
});

test("Armor swap preserves wear and ground transfer preserves both items", () => {
  const p = fresh();
  p.worn.pack = "scout";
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
    ["locker", 12],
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

test("Items are two-dimensional: rifles 3×2, vests 2×2, sniper 4×2", async () => {
  const { width, height, room } = await import("../src/rules.js");
  const size = (id) => width(id) + "x" + height(id);
  assert.equal(size("spark"), "3x2");
  assert.equal(size("ak"), "3x2");
  assert.equal(size("badger"), "2x2");
  assert.equal(size("summit"), "4x2");
  assert.equal(size("kite"), "2x1");
  assert.equal(size("vest"), "2x2");
  assert.equal(size("lightHelmet"), "2x2");
  assert.equal(size("scout"), "2x2");
  assert.equal(size("pack"), "2x2");
  assert.equal(size("militaryPack"), "2x2");
  assert.equal(size("med"), "2x1");
  assert.equal(size("med~3"), "2x1");
  assert.equal(size("energy"), "1x1");
  // Six cells in one row hold no rifle; a 12-cell pack holds two.
  assert.equal(room([], ["spark"], 6), false);
  assert.equal(room(["spark"], ["ak"], 12), true);
  assert.equal(room(["spark", "ak"], ["energy"], 12), false);
  // Shape matters, not only area: a 4×2 sniper and a 2×2 vest fill two rows
  // exactly, but a second vest does not fit in three rows (16 of 18 cells).
  assert.equal(room(["vest"], ["summit"], 12), true);
  assert.equal(room(["vest", "vest"], ["summit"], 18), false);
});

test("Magazine slots: one without a pouch, 2 with a mag pouch, 4 with a chest rig", async () => {
  const { magSlots, slotMags, spare, reloadMagazine, transfer, takeOff, equip } =
    await import("../src/rules.js");
  const p = fresh();
  p.worn.pack = "scout";
  assert.equal(magSlots(p), 1);
  const loot = ["energy~5", "lightPouch", "chestRig", "coin"];
  // Picking up a stack fills the free slot, the rest goes to the backpack.
  assert.ok(transfer(p, loot, 0));
  assert.deepEqual(p.mags, ["energy"]);
  assert.deepEqual(p.bag, ["energy~4"]);
  // Slots take only magazines.
  assert.equal(slotMags(p, ["coin"], 0), 0);
  assert.ok(equip(p, 0, loot));
  assert.equal(magSlots(p), 2);
  assert.equal(slotMags(p, p.bag, 0), 1);
  assert.deepEqual(p.mags, ["energy", "energy"]);
  assert.ok(equip(p, 0, loot));
  assert.equal(p.worn.pouch, "chestRig");
  assert.equal(slotMags(p, p.bag, 0), 2);
  assert.deepEqual(p.bag, ["energy"]);
  assert.equal(spare(p, 0), 5 * 30);
  // Reloads take from the slots before the backpack.
  p.index = 0;
  p.ammo[0] = 0;
  assert.ok(reloadMagazine(p));
  assert.equal(p.mags.length, 3);
  assert.deepEqual(p.bag, ["energy"]);
  // Taking the rig off moves the magazines that no longer fit to the backpack.
  assert.ok(takeOff(p, "pouch"));
  assert.equal(p.mags.length, 1);
  assert.deepEqual(p.bag.sort(), ["chestRig", "energy~3"].sort());
});

test("The stash is nine cells wide, the backpack and containers six", async () => {
  const { columnsOf } = await import("../src/rules.js");
  const { starter, readProfile } = await import("../src/profile.js");
  const account = starter();
  assert.equal(columnsOf(account.stash), 9);
  account.stash.push("summit", "summit", "coin");
  const slots = storageGrid(account.stash);
  assert.equal(slots.length % 9, 0);
  // Two 4×2 snipers sit side by side in one 9-wide band, the coin beside them.
  assert.deepEqual(slots.slice(0, 9), [0, 0, 0, 0, 1, 1, 1, 1, 2]);
  const saved = readProfile({ getItem: () => JSON.stringify(account) });
  assert.equal(columnsOf(saved.stash), 9);
  assert.equal(columnsOf(["coin"]), 6);
});

test("Weapons load and unload in the inventory, keeping their rounds", async () => {
  const { loadGun, unloadGun, equipGun } = await import("../src/rules.js");
  const p = fresh();
  equipGun(p, ["spark"], 0);
  p.worn.pack = "scout";
  p.ammo[0] = 17;
  // Unloading puts the partial magazine in the free slot.
  assert.ok(unloadGun(p, 0));
  assert.equal(p.ammo[0], 0);
  assert.deepEqual(p.mags, ["energy@17"]);
  assert.equal(unloadGun(p, 0), false);
  // Loading a chosen full magazine from the backpack.
  p.bag = ["energy~2"];
  assert.ok(loadGun(p, 0, p.bag, 0));
  assert.equal(p.ammo[0], 30);
  assert.deepEqual(p.bag, ["energy"]);
  assert.equal(loadGun(p, 0), false);
  // A full gun unloads into the backpack once the slot is taken.
  assert.ok(unloadGun(p, 0));
  assert.deepEqual(p.bag, ["energy~2"]);
  // Wrong magazine type is refused.
  assert.equal(loadGun(p, 0, ["pulse"], 0), false);
});
