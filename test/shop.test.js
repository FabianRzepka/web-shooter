import test from "node:test";
import assert from "node:assert/strict";
import {
  batches,
  categories,
  offer,
  trade,
} from "../src/shop.js";
import { levelStart } from "../src/ranks.js";
import {
  describe,
  itemLevel,
  nextUnlocks,
  openedBetween,
  unlocks,
} from "../src/unlocks.js";
import {
  starter,
  deploy,
  settle,
  readProfile,
  startingCredits,
} from "../src/profile.js";
import {
  items,
  itemInfo,
  fresh,
  sellPrice,
  extractionXP,
  killXP,
} from "../src/rules.js";
import { credits } from "../src/money.js";

const atLevel = (level, credits = 0) =>
  Object.assign(starter(credits), { xp: levelStart(level) });
const load = (data) => readProfile({ getItem: () => JSON.stringify(data) });

test("Every shop item goes on sale at one level and costs only its price", () => {
  const ids = Object.values(categories).flat();
  const baseItems = Object.keys(items).filter(
    (id) =>
      !items[id].exclusive &&
      !items[id].mods &&
      !items[id].count &&
      !items[id].magBase &&
      !/HP\d+|D\d+|^helmet\d+$/.test(id),
  );
  assert.deepEqual([...ids].sort(), baseItems.sort());
  const listed = unlocks
    .filter(({ kind }) => kind === "item")
    .flatMap(({ id, extra }) => [id, ...extra]);
  assert.deepEqual([...listed].sort(), [...ids].sort());
  const perLevel = {};
  for (const id of listed)
    (perLevel[itemLevel(id)] ??= []).push(id);
  for (const [key, list] of Object.entries(perLevel)) {
    if (Number(key) > 1) assert.ok(list.length <= 2, "Level " + key);
    for (const id of list) {
      const level = Number(key),
        { price } = itemInfo(id);
      if (level > 1) {
        const early = atLevel(level - 1, 500000);
        assert.equal(offer(early, id).open, false);
        assert.equal(trade(early, id), false);
        assert.equal(early.credits, 500000);
      }
      const account = atLevel(level, 500000);
      assert.deepEqual(offer(account, id), { price, level, open: true });
      assert.ok(trade(account, id));
      assert.deepEqual(account.stash, [id]);
      assert.equal(account.credits, 500000 - price);
    }
  }
});

test("Magazines go on sale with their first gun", () => {
  const level = (id) => offer(starter(), id).level;
  assert.equal(level("pulse"), level("kite"));
  assert.equal(level("badgerMag"), level("badger"));
  assert.equal(level("energy"), level("spark"));
  assert.equal(level("ridge"), level("summit"));
});

test("The menu and the level-up screen list what a level opens", () => {
  const ids = (list) => list.map(({ id }) => id);
  assert.deepEqual(ids(nextUnlocks(starter())), [
    "knife",
    "badger",
    "repair",
    "2",
    "Night Watch",
  ]);
  assert.deepEqual(ids(openedBetween(starter(), 2, 3)), ["badger"]);
  assert.deepEqual(ids(openedBetween(starter(), 44, 45)), ["Gold Prestige"]);
  assert.deepEqual(ids(openedBetween(starter(), 6, 9)), [
    "spark",
    "lightVest",
    "3",
    "lightStock",
  ]);
  const owner = starter();
  owner.unlocked = ["knife", "badger", "repair"];
  owner.base.rooms = 2;
  assert.equal(nextUnlocks(owner)[0].id, "Night Watch");
  assert.deepEqual(nextUnlocks(atLevel(50)), []);
  assert.deepEqual(describe(openedBetween(starter(), 7, 8)[0]), {
    name: "Light vest",
    grade: "green",
    type: "Armor",
    note: "Now in the shop",
    star: false,
  });
});

test("A golden key costs 200,000, survives storage and cannot be bought during a raid", () => {
  const account = atLevel(32, 199999);
  assert.equal(offer(account, "goldKey").price, 200000);
  assert.equal(offer(account, "bullion"), null);
  assert.ok(!trade(account, "goldKey"));
  account.credits++;
  assert.ok(trade(account, "goldKey"));
  assert.equal(account.credits, 0);
  assert.deepEqual(load(account).stash, ["goldKey"]);
  account.credits = 200000;
  deploy(account);
  assert.ok(!trade(account, "goldKey"));
});

test("Older profiles keep what they unlocked and the golden key", () => {
  const old = starter(500000);
  old.economyVersion = 2;
  old.unlocked = ["ak", "vest"];
  const account = load(old);
  for (const id of ["ak", "vest", "goldKey"]) assert.ok(offer(account, id).open);
  assert.equal(offer(account, "spark").open, false);
  assert.ok(trade(account, "ak"));
  // Loading again must not add the key twice.
  assert.deepEqual(load(account).unlocked, ["ak", "vest", "goldKey"]);
  // Profiles created after the change start without it.
  assert.equal(offer(load(starter()), "goldKey").open, false);
  assert.equal(
    offer(readProfile({ getItem: () => null }), "goldKey").open,
    false,
  );
  // The oldest saves held only a credit balance.
  const oldest = readProfile({
    getItem: (key) => (key === "outpost.credits" ? "100" : null),
  });
  assert.equal(oldest.credits, 6000);
  assert.ok(offer(oldest, "goldKey").open);
});

test("Legacy profiles keep credits, and purchases survive death and reload", () => {
  // 390 credits before the economy rescale become 23,400.
  const old = starter(390);
  delete old.unlocked;
  delete old.economyVersion;
  const account = load(old);
  assert.equal(account.credits, 23400);
  assert.equal(trade(account, "spark"), false);
  assert.equal(trade(account, "vestHP5"), false);
  deploy(account);
  assert.equal(trade(account, "med"), false);
  settle(account, fresh(), false);
  const saved = load(account);
  assert.ok(trade(saved, "med"));
  assert.ok(trade(saved, "med"));
  assert.ok(trade(saved, "med"));
  assert.equal(trade(saved, "med"), false);
  assert.equal(saved.credits, 3900);
  assert.equal(load(saved).credits, 3900);
  assert.deepEqual(saved.stash, ["med~3"]);
});

test("Supplies can be bought in batches that stack in the stash", () => {
  const account = atLevel(7, 100000);
  assert.deepEqual(batches("energy"), [1, 5, 10]);
  assert.deepEqual(batches("spark"), [1]);
  assert.ok(trade(account, "energy", 10));
  assert.equal(account.credits, 100000 - 10 * 4500);
  assert.deepEqual(account.stash, ["energy~5", "energy~5"]);
  assert.equal(trade(account, "energy", 3), false);
  assert.equal(trade(account, "spark", 5), false);
  account.credits = 4500 * 5 - 1;
  assert.equal(trade(account, "energy", 5), false);
});

test("New profiles start funded, gear sells at the buyback rate and valuables at full value", () => {
  assert.equal(readProfile({ getItem: () => null }).credits, startingCredits);
  assert.equal(sellPrice("gear"), 9000);
  assert.equal(sellPrice("spark"), 5200);
  assert.equal(sellPrice("energy~5"), 2250);
  assert.ok(sellPrice("helmetHP30") < sellPrice("helmet"));
});

test("Kills give little experience compared with an extraction", () => {
  assert.equal(killXP(false, false), 15);
  assert.equal(killXP(true, true), 50);
  const p = fresh();
  p.bag = ["gear", "coin", "spark"];
  // 9,000 + 5,000 + 5,200 credits of sale value.
  assert.equal(extractionXP(p), 250 + 19);
});

test("Large balances stay readable", () => {
  assert.equal(credits(52000), "52,000 cr");
  assert.equal(credits(1234567), "1,234,567 cr");
  assert.equal(credits(1234567, true), "1.23M cr");
  assert.equal(credits(999999, true), "999,999 cr");
});

test("Profiles from the first test build keep what their level had opened", () => {
  const early = atLevel(16);
  early.economyVersion = 3;
  const account = readProfile({
    getItem: (key) =>
      key === "outpost.profile.v1" ? JSON.stringify(early) : null,
  });
  assert.equal(account.economyVersion, 7);
  for (const id of ["vest", "grip", "silencer"])
    assert.ok(offer(account, id).open, id);
  assert.equal(offer(account, "summit").open, false);
  assert.equal(offer(account, "greenDot").open, false);
  assert.equal(offer(atLevel(16), "vest").open, false);
});
