import test from "node:test";
import assert from "node:assert/strict";
import { buyRoom, stashCells } from "../src/base.js";
import {
  buyMarket,
  lotOf,
  lots,
  marketAt,
  marketLeft,
  marketPrice,
  marketState,
  marketTime,
  rares,
  sellWanted,
  wantedPool,
  wantedPrice,
} from "../src/market.js";
import { crates, rollCrate } from "../src/production.js";
import { profileKey, readProfile, rememberStorage, starter } from "../src/profile.js";
import { itemInfo, items, sellPrice } from "../src/rules.js";
import { levelStart } from "../src/ranks.js";
import { offer } from "../src/shop.js";
import { countEvent, countMatch, countRaid, newStats, readStats } from "../src/stats.js";

const T0 = 200000 * marketTime;
function dealer(rooms = 4, level = 50) {
  const account = Object.assign(starter(1e7), { xp: levelStart(50) });
  while (account.base.rooms < rooms) buyRoom(account);
  account.xp = levelStart(level);
  return account;
}
const load = (account) => {
  rememberStorage(account);
  const saved = JSON.stringify(account);
  return readProfile({ getItem: (key) => (key === profileKey ? saved : null) });
};

test("The market opens with the third bought room and turns every three hours", () => {
  assert.equal(marketAt(dealer(3), T0), null);
  const account = dealer();
  const first = marketAt(account, T0);
  assert.equal(new Set(first.items).size, 4);
  assert.equal(marketAt(account, T0 + marketTime - 1), first);
  assert.equal(marketLeft(T0 + 1000), marketTime - 1000);
  assert.deepEqual(marketAt(load(account), T0), first);
  const next = marketAt(account, T0 + marketTime);
  assert.ok(!next.items.some((id) => first.items.includes(id)));
  assert.notEqual(next.wanted, first.wanted);
});

test("Offers respect the level, sell once and never include keys", () => {
  const account = dealer(4, 12);
  for (let i = 0; i < 400; i++)
    for (const id of marketAt(account, T0 + i * marketTime).items) {
      assert.ok(!/key/i.test(id), id);
      const deal = offer(account, id);
      if (deal) assert.ok(deal.open && marketPrice(id) <= deal.price * 0.76, id);
    }
  const i = account.market.items.findIndex((id) => lots[id]),
    id = account.market.items[i],
    now = T0 + 399 * marketTime,
    before = account.credits;
  assert.equal(buyMarket(account, i, now), id);
  assert.equal(account.stash.filter((x) => x === id).length, lotOf(id));
  assert.equal(before - account.credits, marketPrice(id));
  assert.equal(marketState(account, i, now), "sold");
  assert.equal(buyMarket(account, i, now), null);
  assert.equal(marketState(load(account), i, now), "sold");
});

test("Nothing from the market can be sold on for a profit", () => {
  for (const id of [...Object.keys(lots), ...Object.keys(rares)])
    assert.ok(marketPrice(id) >= sellPrice(id) * lotOf(id), id);
  for (const id of wantedPool) assert.ok(!lots[id] && !rares[id] && !offer(starter(), id), id);
  for (const id of Object.keys(crates)) {
    let sum = 0;
    for (let i = 0; i < 6000; i++) sum += rollCrate(id).reduce((n, x) => n + sellPrice(x), 0);
    assert.ok(sum / 6000 < rares[id] * 1.02, id + " " + sum / 6000);
  }
});

test("The dealer takes three of the wanted thing above its value", () => {
  const account = dealer(),
    { wanted } = marketAt(account, T0);
  assert.equal(sellWanted(account, T0), 0);
  account.stash.push(...Array(5).fill(wanted));
  const before = account.credits;
  assert.deepEqual([1, 2, 3, 4].map(() => sellWanted(account, T0) > 0), [true, true, true, false]);
  assert.equal(account.credits - before, 3 * wantedPrice(wanted));
  assert.ok(wantedPrice(wanted) > itemInfo(wanted).price);
  assert.equal(account.stash.length, 2);
});

test("Every bought room adds a row to the stash", () => {
  const account = dealer(1);
  assert.equal(stashCells(account), 72);
  buyRoom(account);
  assert.equal(stashCells(account), 81);
  assert.equal(stashCells(dealer(6)), 117);
});

test("Statistics count raids and matches and survive a reload", () => {
  const account = dealer();
  countEvent(account, { on: "kill", raider: true, head: true });
  countEvent(account, { on: "kill" });
  countEvent(account, { on: "search" });
  countRaid(account, true, { seconds: 100, shots: 20, hits: 5, worth: 30000 });
  countRaid(account, true, { seconds: 50, worth: 10000 });
  countRaid(account, false);
  countMatch(account, true, 12);
  const { stats } = load(account);
  assert.deepEqual(stats, {
    raids: 3, extracted: 2, kills: 2, raiders: 1, heads: 1, searched: 1,
    shots: 20, hits: 5, hauled: 40000, best: 30000, seconds: 150, streak: 0,
    longest: 2, matches: 1, matchWins: 1, matchKills: 12,
  });
  assert.deepEqual(readStats({ raids: -4, kills: "x" }), newStats());
});

test("Loose rounds of old saves become magazines", () => {
  const account = dealer();
  account.kit.reserve = [42, 0, 0, 5];
  const { kit, stash } = load(account);
  assert.deepEqual(kit.reserve, [0, 0, 0, 0]);
  assert.equal(stash.filter((id) => id === "energy").length, 1);
  assert.deepEqual(
    stash.filter((id) => items[id].magBase).map((id) => [items[id].magBase, items[id].rounds]),
    [["energy", 12], ["badgerMag", 5]],
  );
});
