import test from "node:test";
import assert from "node:assert/strict";
import {
  finishBuilding,
  buyModule,
  buyRoom,
  buyStash,
  modules,
  moduleLevel,
  moduleOffer,
  nextRoom,
  nextStash,
  placeModule,
  readBase,
  rooms,
  sizeStash,
  stashCells,
  stashFits,
  stashLevels,
} from "../src/base.js";
import {
  cargoAction,
  minCells,
  operator,
  profileKey,
  readProfile,
  rememberStorage,
  settle,
  starter,
  storageGrid,
  fitQuick,
} from "../src/profile.js";
import { addStack, cargoLimit, equip, used, STASH_COLUMNS } from "../src/rules.js";
import { levelStart } from "../src/ranks.js";
import { trade } from "../src/shop.js";
import { perksOf } from "../src/skills.js";
import { nextUnlocks, unlockKey } from "../src/unlocks.js";

const atLevel = (level, credits = 1e7) =>
  Object.assign(starter(credits), { xp: levelStart(level) });
const load = (account) => {
  rememberStorage(account);
  const saved = JSON.stringify(account);
  return readProfile({ getItem: (key) => (key === profileKey ? saved : null) });
};
const older = (stash) => {
  const saved = JSON.parse(JSON.stringify(starter()));
  delete saved.base;
  saved.stash = stash;
  return readProfile({ getItem: () => JSON.stringify(saved) });
};
const placedAll = (list) => {
  const slots = storageGrid(list, minCells({ loot: list, global: true }));
  assert.equal(new Set(slots.filter((i) => i >= 0)).size, list.length);
  return slots;
};

test("Rooms and base levels open by level and cost credits, one after another", () => {
  for (const [table, next, buy, field] of [
    [rooms, nextRoom, buyRoom, "rooms"],
    [stashLevels, nextStash, buyStash, "stash"],
  ]) {
    const account = atLevel(1);
    table.slice(1).forEach(({ level, price }, i) => {
      account.xp = levelStart(level) - 1;
      assert.equal(next(account).state, "level");
      assert.equal(buy(account), false);
      account.xp = levelStart(level);
      if (field === "stash") {
        // The base also needs its rooms, before credits matter.
        const { rooms: need } = table[i + 1];
        account.base.rooms = need - 1;
        account.credits = price;
        assert.equal(next(account).state, "rooms");
        assert.equal(next(account).rooms, need);
        assert.equal(buy(account), false);
        account.base.rooms = need;
      }
      account.credits = price - 1;
      assert.equal(next(account).state, "credits");
      assert.equal(buy(account), false);
      account.credits = price;
      assert.equal(next(account).number, i + 2);
      account.inRaid = true;
      assert.equal(buy(account), false);
      account.inRaid = false;
      assert.ok(buy(account));
      assert.equal(account.credits, 0);
      if (field === "stash") {
        // The builders need some minutes, and nothing else can be ordered meanwhile.
        assert.equal(account.base.stash, i + 1);
        assert.equal(next(account).state, "building");
        assert.equal(buy(account), false);
        assert.deepEqual(finishBuilding(account, Date.now() + 6 * 60000), ["stash"]);
      }
      assert.equal(account.base[field], i + 2);
    });
    assert.equal(next(account).state, "done");
    assert.equal(buy(account), false);
  }
});

test("Base levels ask for 1, 2, 3, 5 and 6 rooms, and an older profile keeps its level", () => {
  assert.deepEqual(stashLevels.map(({ rooms }) => rooms), [1, 2, 3, 5, 6]);
  const account = atLevel(50);
  account.base.stash = 4;
  account.base.rooms = 2;
  const saved = load(account);
  assert.equal(saved.base.stash, 4);
  assert.equal(stashCells(saved), 189 + STASH_COLUMNS);
  assert.equal(nextStash(saved).state, "rooms");
  // Work that was already paid ends all the same.
  saved.base.building.stash = 1;
  assert.deepEqual(finishBuilding(saved), ["stash"]);
  assert.equal(saved.base.stash, 5);
});

test("Every stash size is a whole number of rows and the shelf adds two", () => {
  const account = atLevel(50);
  for (const { cells } of stashLevels) {
    assert.equal(cells % STASH_COLUMNS, 0);
    assert.equal(stashCells(account), cells);
    assert.equal(cargoLimit(account.stash), cells);
    account.base.rooms = rooms.length;
    buyStash(account);
    finishBuilding(account, Date.now() + 6 * 60000);
    account.base.rooms = 1;
    sizeStash(account);
  }
  account.skills = ["Extra shelf"];
  sizeStash(account);
  assert.equal(cargoLimit(account.stash), 261);
  assert.equal(cargoLimit(load(account).stash), 243, "a skill needs its branch");
});

test("A full stash takes nothing more and a purchase costs nothing", () => {
  const account = atLevel(50);
  while (addStack(account.stash, "coin"));
  assert.equal(used(account.stash), 72);
  const before = account.credits;
  assert.equal(trade(account, "med"), false);
  assert.equal(account.credits, before);
  account.stash.splice(0, 1);
  // One free cell holds one stack, not two.
  assert.equal(stashFits(account, "bandage~5"), true);
  assert.equal(stashFits(account, "bandage~5", "bandage~5"), false);
  assert.equal(trade(account, "bandage", 10), false);
  assert.ok(trade(account, "bandage", 5));
  assert.equal(placedAll(account.stash).length, 72);
});

test("Older profiles get a stash that holds everything they own", () => {
  assert.deepEqual(
    [0, 72, 73, 145, 243].map((n) => older(Array(n).fill("coin")).base.stash),
    [1, 1, 2, 4, 5],
  );
  const rich = older([...Array(300).fill("coin"), ...Array(12).fill("ak")]);
  assert.equal(rich.base.stash, 5);
  assert.ok(stashCells(rich) >= used(rich.stash));
  assert.equal(rich.stash.length, 312);
  placedAll(rich.stash);
  // The granted space stays after things are sold.
  const { kept } = rich.base;
  rich.stash.splice(0, 200);
  assert.equal(stashCells(load(rich)), kept);
});

test("Raid loot stays with the operator, also with room in the stash", () => {
  const account = starter();
  account.stash.push("coin");
  const p = operator(account);
  p.bag = ["core", "gear", "med~3"];
  p.pockets = ["watch"];
  account.inRaid = true;
  settle(account, p, true);
  assert.deepEqual([...account.stash], ["coin"]);
  assert.deepEqual([...account.kit.bag].sort(), ["core", "gear", "med~3"]);
  assert.deepEqual([...account.kit.pockets], ["watch"]);
  assert.deepEqual([...load(account).kit.bag].sort(), [...account.kit.bag].sort());
});

test("A stash over its limit keeps and shows everything and only hands out", () => {
  const account = atLevel(20);
  while (addStack(account.stash, "coin"));
  // A reset skill can leave more than fits, and supplies are never lost.
  const p = operator(account);
  p.med = 5;
  fitQuick(p, account.stash, {});
  account.stash.push("helmet");
  assert.ok(used(account.stash) > 72);
  assert.ok(placedAll(account.stash).length > 72);
  const loot = { loot: account.stash, global: true };
  p.bag = ["gear"];
  const store = { act: "bagItem", i: 0, item: "gear" };
  assert.equal(cargoAction(p, loot, "fast", store), false);
  const i = account.stash.indexOf("helmet");
  assert.ok(equip(p, i, account.stash));
  assert.equal(p.worn.helmet, "helmet");
});

test("A module comes from the shop before it can stand in a room", () => {
  const account = atLevel(50);
  assert.equal(moduleOffer(account, "crate").state, "room");
  assert.equal(buyModule(account, "crate"), false);
  buyRoom(account);
  assert.equal(placeModule(account, 2, "crate"), false);
  account.credits = modules.crate.price - 1;
  assert.equal(moduleOffer(account, "crate").state, "credits");
  assert.equal(buyModule(account, "crate"), false);
  account.credits++;
  assert.equal(buyModule(account, "toString"), false);
  account.inRaid = true;
  assert.equal(buyModule(account, "crate"), false);
  account.inRaid = false;
  assert.ok(buyModule(account, "crate"));
  assert.equal(account.credits, 0);
  assert.equal(moduleOffer(account, "crate").state, "owned");
  assert.equal(buyModule(account, "crate"), false);
  assert.ok(placeModule(account, 2, "crate"));
  assert.equal(moduleOffer(account, "crate").state, "placed");
  // A module that leaves the base still belongs to the player.
  assert.ok(placeModule(account, 2, null));
  assert.deepEqual(load(account).base.owned, ["crate"]);
});

test("Modules from the time when they were free stay with the player", () => {
  const saved = { rooms: 3, modules: ["workshop", null], levels: { armor: 2 }, cards: 1 };
  assert.deepEqual(readBase(saved, []).owned, ["workshop", "armor", "rig"]);
  assert.deepEqual(readBase({ ...saved, modules: null, levels: {}, cards: 0 }, []).owned, []);
  // Later saves say it themselves.
  const base = readBase({ ...saved, owned: ["crate", "nothing"], modules: ["workshop", "crate"] }, []);
  assert.deepEqual(base.owned, ["crate"]);
  assert.deepEqual(base.modules, [null, "crate", null, null, null]);
});

test("Modules need a room, stand once, trade places and keep their level", () => {
  const account = atLevel(50);
  assert.equal(placeModule(account, 1, "crate"), false);
  assert.equal(placeModule(account, 2, "crate"), false);
  buyRoom(account);
  buyRoom(account);
  for (const id of ["crate", "armor", "rig"]) assert.ok(buyModule(account, id));
  assert.equal(placeModule(account, 2, "toString"), false);
  assert.ok(placeModule(account, 2, "crate"));
  assert.equal(placeModule(account, 2, "crate"), false);
  assert.ok(placeModule(account, 3, "rig"));
  assert.ok(placeModule(account, 2, "rig"));
  assert.deepEqual(account.base.modules, ["rig", "crate", null, null, null]);
  account.base.levels.crate = 3;
  account.base.cards = 2;
  assert.ok(placeModule(account, 2, "armor"));
  assert.ok(placeModule(account, 3, null));
  assert.equal(moduleLevel(account, "crate"), 3);
  assert.equal(moduleLevel(account, "armor"), 1);
  assert.deepEqual(load(account).base, account.base);
  // Every module finds a room in the end.
  assert.equal(Object.keys(modules).length, rooms.length - 1);
});

test("A damaged save gives a valid base", () => {
  const base = readBase(
    {
      rooms: 3,
      stash: 99,
      kept: -4,
      modules: ["rig", "rig", "crate", "nothing"],
      levels: { rig: 3, armor: 2, crate: 7, other: 2 },
      fuel: 1e12,
      vault: 9,
      rent: "x",
      decor: ["sofa", 3, "bike"],
      building: { armor: 5, rig: 6, stash: "x" },
      drone: { flown: 99, back: "x", load: ["oil", "nothing", 4] },
      cards: 4,
    },
    [],
  );
  assert.deepEqual(base, {
    rooms: 3,
    stash: 1,
    owned: ["crate", "armor", "rig"],
    modules: ["rig", null, null, null, null],
    levels: { armor: 2 },
    cards: 0,
    jobs: { crate: [], workshop: [], production: [], armor: [] },
    rigSince: null,
    fuel: 0,
    vault: 1,
    rent: 0,
    decor: ["bike"],
    gym: { level: 1, sets: 0, counted: 0, last: 0, raids: 0, step: 1 },
    building: { armor: 5 },
    drone: { flown: 5, back: 0, load: ["oil"] },
    kept: 0,
  });
});

test("Next unlocks leave out what the base already has", () => {
  const account = atLevel(3);
  assert.ok(nextUnlocks(account).map(unlockKey).includes("stash:2"));
  account.base.stash = 3;
  assert.ok(!nextUnlocks(account).map(unlockKey).includes("stash:2"));
  assert.deepEqual(perksOf(Object.assign(account, { skills: ["Extra shelf"] })), {});
});

test("The Decoder and damaged keys come back as credits, once", () => {
  const saved = JSON.parse(JSON.stringify(atLevel(30, 1000)));
  Object.assign(saved.base, {
    rooms: 3,
    owned: ["decoder", "crate"],
    modules: ["decoder", "crate", null, null, null],
    levels: { decoder: 2 },
  });
  saved.base.jobs.decoder = [
    { key: "goldKey", time: 1000, ends: 5, out: ["goldKey"] },
    { key: "drive", time: 1000, ends: 5, out: [], xp: 150 },
  ];
  saved.stash = ["damagedKey", "coin"];
  saved.stashCells = ["damagedKey", "coin"];
  saved.kit.pockets = ["damagedKey"];
  const { xp } = saved;
  const account = readProfile({ getItem: () => JSON.stringify(saved) });
  assert.equal(account.credits, 1000 + 120000 + 2 * 16000);
  assert.equal(account.xp, xp + 150);
  assert.deepEqual([...account.stash].sort(), ["coin", "goldKey"]);
  assert.deepEqual(account.kit.pockets, []);
  assert.deepEqual(account.base.modules, [null, "crate", null, null, null]);
  assert.deepEqual(account.base.owned, ["crate"]);
  placedAll(account.stash);
  assert.equal(load(account).credits, account.credits);
});
