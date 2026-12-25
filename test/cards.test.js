import test from "node:test";
import assert from "node:assert/strict";
import {
  cardTime,
  countKill,
  newCards,
  nextCard,
  readCards,
  refill,
  settleMatch,
  waitText,
} from "../src/cards.js";
import { profileKey, readProfile, settle, starter } from "../src/profile.js";

const t0 = Date.UTC(2026, 11, 24, 12);
const guns = (n, gun = 0) => Array(n).fill(gun);
const load = (saved) =>
  readProfile({
    getItem: (key) => (key === profileKey ? JSON.stringify(saved) : null),
  });

test("A new profile holds three cards and no timer runs", () => {
  const { cards, kills } = starter();
  assert.deepEqual(cards, { count: 3, since: null });
  assert.deepEqual(kills, {});
  assert.equal(nextCard(cards, t0), 0);
  assert.equal(refill(cards, t0 + 50 * cardTime).count, 3);
});

test("Cards return every four hours, also while the game is closed", () => {
  const account = starter();
  settleMatch(account, [], false, t0);
  settleMatch(account, [], false, t0 + 1000);
  assert.deepEqual(account.cards, { count: 1, since: t0 });
  const { cards } = load(account);
  assert.equal(refill(cards, t0 + cardTime - 1).count, 1);
  assert.equal(nextCard(cards, t0 + cardTime - 1), 1);
  assert.equal(refill(cards, t0 + 1.5 * cardTime).count, 2);
  assert.equal(nextCard(cards, t0 + 1.5 * cardTime), cardTime / 2);
  assert.deepEqual(refill(cards, t0 + 9 * cardTime), newCards());
});

test("A full stack starts its timer when a card is spent", () => {
  const account = starter();
  account.cards.since = t0 - 9 * cardTime;
  settleMatch(account, [], false, t0);
  assert.deepEqual(account.cards, { count: 2, since: t0 });
});

test("A clock moved back never makes the wait longer than four hours", () => {
  const cards = { count: 1, since: t0 };
  assert.equal(nextCard(cards, t0 - 5 * cardTime), cardTime);
  assert.equal(cards.count, 1);
  assert.equal(refill(cards, t0 - 4 * cardTime).count, 2);
});

test("A match with a card gives capped experience and every weapon kill", () => {
  const account = starter();
  const win = settleMatch(account, guns(35), true, t0);
  assert.equal(win.gained, 150);
  assert.deepEqual(win.earned, {
    kills: { count: 20, xp: 100 },
    win: { count: 1, xp: 50 },
  });
  assert.deepEqual(account.kills, { spark: 35 });
  // Each kill counts for its own gun. Fists have none.
  const loss = settleMatch(account, [1, 5, ...guns(17, 4), 1, 1, 1], false, t0);
  assert.equal(loss.gained, 20 * 5 + 25);
  assert.deepEqual(account.kills, { spark: 35, kite: 4, badger: 17 });
  assert.equal(account.xp, 150 + 125);
  assert.equal(account.credits, 0);
});

test("A match without a card still counts kills and opens skins", () => {
  const account = starter();
  account.cards = { count: 0, since: t0 };
  const before = structuredClone(account);
  account.kills = { spark: 95 };
  assert.deepEqual(settleMatch(account, guns(12), true, t0 + 1), {
    earned: null,
    gained: 0,
    skins: [{ name: "Desert Dune", gun: 0 }],
  });
  assert.deepEqual(account, { ...before, kills: { spark: 107 } });
});

test("Raid kills count without a limit, also in a lost raid", () => {
  const account = starter();
  for (let i = 0; i < 25; i++) countKill(account, 2);
  account.inRaid = true;
  settle(account, { ...account.kit, xp: 10 }, false);
  assert.deepEqual(account.kills, { summit: 25 });
});

test("Older and damaged profiles get full cards and clean counters", () => {
  const old = starter(500);
  delete old.cards;
  delete old.kills;
  assert.deepEqual(load(old).cards, newCards());
  assert.deepEqual(load(old).kills, {});
  assert.deepEqual(readCards({ count: -2, since: 5 }), newCards());
  assert.equal(readCards({ count: 99 }).count, 3);
  assert.deepEqual(load({ ...old, kills: { ak: 7, kite: "x", foo: 3 } }).kills, {
    ak: 7,
  });
});

test("The wait reads in hours and minutes", () => {
  assert.equal(waitText(cardTime), "4 h");
  assert.equal(waitText(160 * 60000), "2 h 40 min");
  assert.equal(waitText(10), "1 min");
});
