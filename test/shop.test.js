import test from "node:test";
import assert from "node:assert/strict";
import { categories, offer, trade } from "../src/shop.js";
import { starter, deploy, settle, readProfile } from "../src/profile.js";
import { items, itemInfo, fresh } from "../src/rules.js";

test("Each stock item has a separate permanent unlock and purchase", () => {
  const ids = Object.values(categories).flat();
  const baseItems = Object.keys(items).filter(
    (id) =>
      !items[id].mods && !items[id].count && !/HP\d+|D\d+|^helmet\d+$/.test(id),
  );
  assert.deepEqual(ids.sort(), baseItems.sort());
  for (const id of ids) {
    const account = starter(10000);
    const { cost, price } = offer(account, id);
    assert.equal(price, itemInfo(id).price);
    assert.equal(cost, Math.max(200, 4 * price));
    assert.equal(trade(account, id, "Buy"), false);
    assert.ok(trade(account, id, "Unlock"));
    assert.equal(trade(account, id, "Unlock"), false);
    assert.deepEqual(account.stash, []);
    assert.ok(trade(account, id, "Buy"));
    assert.deepEqual(account.stash, [id]);
    assert.equal(account.credits, 10000 - cost - price);
  }
});

test("Legacy profiles keep credits and unlocks survive death and reload", () => {
  const old = starter(390);
  delete old.unlocked;
  const load = (data) => readProfile({ getItem: () => JSON.stringify(data) });
  const account = load(old);
  assert.equal(trade(account, "spark", "Unlock"), false);
  assert.equal(trade(account, "vestHP5", "Unlock"), false);
  assert.ok(trade(account, "med", "Unlock"));
  deploy(account);
  assert.equal(trade(account, "med", "Buy"), false);
  settle(account, fresh(), false);
  const saved = load(account);
  assert.ok(trade(saved, "med", "Buy"));
  assert.ok(trade(saved, "med", "Buy"));
  assert.equal(trade(saved, "med", "Buy"), false);
  assert.equal(saved.credits, 0);
  assert.deepEqual(saved.stash, ["med~2"]);
});
