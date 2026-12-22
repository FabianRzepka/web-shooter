import test from "node:test";
import assert from "node:assert/strict";
import { categories, offer, trade, unlockFee, batches } from "../src/shop.js";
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

test("Standard stock has a separate permanent unlock and purchase", () => {
  const ids = Object.values(categories).flat();
  const baseItems = Object.keys(items).filter(
    (id) =>
      !items[id].exclusive &&
      !items[id].mods &&
      !items[id].count &&
      !items[id].magBase &&
      !/HP\d+|D\d+|^helmet\d+$/.test(id),
  );
  assert.deepEqual(ids.sort(), baseItems.sort());
  for (const id of ids.filter((id) => id !== "goldKey")) {
    const account = starter(500000);
    const { cost, price } = offer(account, id);
    assert.equal(price, itemInfo(id).price);
    assert.equal(cost, Math.max(5000, Math.round(1.5 * price)));
    assert.equal(trade(account, id, "Buy"), false);
    assert.ok(trade(account, id, "Unlock"));
    assert.equal(trade(account, id, "Unlock"), false);
    assert.deepEqual(account.stash, []);
    assert.ok(trade(account, id, "Buy"));
    assert.deepEqual(account.stash, [id]);
    assert.equal(account.credits, 500000 - cost - price);
  }
});

test("A golden key costs 200,000 immediately, survives storage and cannot be bought during a raid", () => {
  const account = starter(199999);
  assert.deepEqual(offer(account, "goldKey"), {
    action: "Buy",
    cost: 200000,
    price: 200000,
  });
  assert.equal(offer(account, "bullion"), null);
  assert.ok(!trade(account, "goldKey", "Buy"));
  account.credits++;
  assert.ok(!trade(account, "goldKey", "Unlock"));
  assert.ok(trade(account, "goldKey", "Buy"));
  assert.equal(account.credits, 0);
  assert.deepEqual(
    readProfile({ getItem: () => JSON.stringify(account) }).stash,
    ["goldKey"],
  );
  account.credits = 200000;
  deploy(account);
  assert.ok(!trade(account, "goldKey", "Buy"));
});

test("Legacy profiles keep credits and unlocks survive death and reload", () => {
  // 390 credits before the economy rescale become 23,400.
  const old = starter(390);
  delete old.unlocked;
  delete old.economyVersion;
  const load = (data) => readProfile({ getItem: () => JSON.stringify(data) });
  const account = load(old);
  assert.equal(trade(account, "spark", "Unlock"), false);
  assert.equal(trade(account, "vestHP5", "Unlock"), false);
  assert.ok(trade(account, "med", "Unlock"));
  assert.equal(account.credits, 23400 - 9750);
  deploy(account);
  assert.equal(trade(account, "med", "Buy"), false);
  settle(account, fresh(), false);
  const saved = load(account);
  assert.ok(trade(saved, "med", "Buy"));
  assert.ok(trade(saved, "med", "Buy"));
  assert.equal(trade(saved, "med", "Buy"), false);
  assert.equal(saved.credits, 650);
  assert.equal(load(saved).credits, 650);
  assert.deepEqual(saved.stash, ["med~2"]);
});

test("Supplies can be bought in batches that stack in the stash", () => {
  const account = starter(100000);
  assert.ok(trade(account, "energy", "Unlock"));
  assert.deepEqual(batches("energy"), [1, 5, 10]);
  assert.deepEqual(batches("spark"), [1]);
  const before = account.credits;
  assert.ok(trade(account, "energy", "Buy", 10));
  assert.equal(account.credits, before - 10 * 4500);
  assert.deepEqual(account.stash, ["energy~5", "energy~5"]);
  assert.equal(trade(account, "energy", "Buy", 3), false);
  account.unlocked.push("spark");
  assert.equal(trade(account, "spark", "Buy", 5), false);
  account.credits = 4500 * 5 - 1;
  assert.equal(trade(account, "energy", "Buy", 5), false);
  assert.equal(unlockFee(1800), 5000);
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
