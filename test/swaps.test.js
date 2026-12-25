import test from "node:test";
import assert from "node:assert/strict";
import { affordable, readSwaps, swapCount, swapItems, swaps, swapsAt, swapState, swapsLeft, swapTime, takeSwap } from "../src/swaps.js";
import { crates, rollCrate } from "../src/production.js";
import { contacts } from "../src/missions.js";
import { wantedPool, wantedRate } from "../src/market.js";
import { items, limitedCargo, sellPrice } from "../src/rules.js";
import { profileKey, readProfile, starter } from "../src/profile.js";

const T0 = 1000 * swapTime;

test("No swap gives more than it takes, even with the dealer and opened crates", () => {
  const best = (id) => {
    if (crates[id]) {
      let sum = 0;
      for (let i = 0; i < 6000; i++) sum += rollCrate(id).reduce((n, x) => n + sellPrice(x), 0);
      return Math.max(sum / 6000, sellPrice(id));
    }
    return sellPrice(id) * (wantedPool.includes(id) ? wantedRate : 1);
  };
  for (const [name, { contact, from, to }] of Object.entries(swaps)) {
    assert.ok(contacts[contact], name);
    const cost = swapItems(from).reduce((n, id) => n + sellPrice(id), 0),
      worth = swapItems(to).reduce((n, id) => n + best(id), 0);
    assert.ok(worth < cost, name + " " + Math.round(worth) + " / " + cost);
    assert.ok(worth > cost * 0.4, name + " " + Math.round(worth) + " / " + cost);
  }
});

test("Three contacts offer a swap each and change after six hours", () => {
  const account = starter();
  let last = [];
  for (let i = 0; i < 300; i++) {
    const { offers } = swapsAt(account, T0 + i * swapTime);
    assert.equal(new Set(offers.map((id) => swaps[id].contact)).size, swapCount);
    assert.ok(!offers.some((id) => last.includes(id)));
    last = offers;
  }
  const now = T0 + 299 * swapTime;
  assert.equal(swapsAt(account, now + swapTime - 1).offers, last);
  assert.equal(swapsLeft(now), swapTime);
});

test("The first offer fits the stash", () => {
  for (let i = 0; i < 50; i++) {
    const account = starter();
    account.stash.push(...Array(6).fill("gear"), "cpu");
    assert.ok(affordable(account, swapsAt(account, T0).offers[0]));
  }
});

test("A swap moves the items once and only while it is on offer", () => {
  const account = starter();
  account.swaps = { slot: 1000, offers: ["spareParts", "silver", "surgery"], done: [] };
  account.stash.push("gear", "gear", "gear", "gear", "coin");
  assert.equal(takeSwap(account, "cables", T0), null);
  assert.equal(takeSwap(account, "silver", T0), null);
  account.inRaid = true;
  assert.equal(takeSwap(account, "spareParts", T0), null);
  account.inRaid = false;
  assert.deepEqual(takeSwap(account, "spareParts", T0), Array(5).fill("weaponParts"));
  assert.equal(account.stash.filter((id) => id === "gear").length, 1);
  assert.equal(account.stash.filter((id) => id === "weaponParts").length, 5);
  assert.equal(swapState(account, "spareParts"), "done");
  assert.equal(takeSwap(account, "spareParts", T0), null);
  // The choice and what was used come back from the save.
  const back = readProfile({ getItem: (k) => (k === profileKey ? JSON.stringify(account) : null) });
  assert.deepEqual(back.swaps, account.swaps);
  assert.equal(takeSwap(account, "spareParts", T0 + swapTime), null);
});

test("A swap needs a place in the stash", () => {
  const account = starter();
  account.stash = limitedCargo(Array(9).fill("gear"), 9);
  account.swaps = { slot: 1000, offers: ["spareParts", "silver", "surgery"], done: [] };
  assert.equal(swapState(account, "spareParts"), "full");
  account.stash.length = 7;
  assert.equal(swapState(account, "spareParts"), "open");
  assert.equal(account.stash.length, 7);
});

test("A broken save rolls new offers", () => {
  for (const bad of [null, 5, {}, { slot: 1, offers: ["cables"] }, { slot: 1, offers: ["cables", "nope", "silver"] }, { slot: 1, offers: ["cables", "toString", "silver"] }])
    assert.equal(readSwaps(bad), null);
  for (const { from, to } of Object.values(swaps)) for (const id of [...swapItems(from), ...swapItems(to)]) assert.ok(items[id], id);
});
