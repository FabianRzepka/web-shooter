import { test } from "node:test";
import assert from "node:assert/strict";
import { checksOf, choices, fetch, fill, fillPlan } from "../src/ready.js";
import { choicePanel, fillLabel } from "../src/prepView.js";
import { operator, starter } from "../src/profile.js";
import { issues } from "../src/issue.js";
import { items } from "../src/rules.js";
import { offer } from "../src/shop.js";

const states = (p) => Object.fromEntries(checksOf(p).map(({ id, state }) => [id, state]));
const rich = (credits = 1e6, xp = 60000) => Object.assign(starter(credits), { xp });

test("a new player sees every gap, a kit card has none", () => {
  const account = rich();
  assert.deepEqual(states(operator(account)), {
    gun: "low", helmet: "none", vest: "none", mags: "none", med: "none", bandage: "none",
  });
  account.passes = { day: null, violet: 1, gold: 1 };
  for (const { id } of issues)
    assert.ok(Object.values(states(operator(account, id))).every((state) => state === "ok"), id);
});
test("magazines count for the main gun and only when they hold rounds", () => {
  const p = operator(rich());
  p.mags = ["pulse", "pulse"];
  assert.equal(states(p).mags, "ok");
  p.mags = ["pulse", "pulse@2"];
  assert.equal(states(p).mags, "low");
  // With a rifle the pistol magazines are no help.
  p.primary = 3;
  assert.equal(states(p).mags, "none");
});
test("filling the gaps uses the stash first and buys supplies, never armour", () => {
  const account = rich();
  account.stash.push("med~2", "helmet", "pulse", "pulse@1");
  const p = operator(account),
    price = (id) => offer(account, id).price;
  const plan = fillPlan(account, p);
  // The plan touches nothing.
  assert.deepEqual([account.credits, account.stash.length, p.med, p.worn.helmet], [1e6, 4, 0, undefined]);
  assert.deepEqual(plan, { taken: 3, bought: 2, cost: price("pulse") + price("bandage") });
  assert.match(fillLabel(plan), /cr \+ stash/);
  assert.deepEqual(fill(account, p), plan);
  assert.equal(account.credits, 1e6 - plan.cost);
  assert.deepEqual([...account.stash].sort(), ["med", "pulse@1"]);
  assert.deepEqual(states(p), { gun: "low", helmet: "ok", vest: "none", mags: "ok", med: "ok", bandage: "ok" });
  assert.equal(fillLabel(fillPlan(account, p)), "");
});
test("without credits it fills what the stash has", () => {
  const account = rich(0);
  account.stash.push("bandage");
  const p = operator(account);
  assert.deepEqual(fill(account, p), { taken: 1, bought: 0, cost: 0 });
  assert.equal(account.credits, 0);
  assert.equal(fetch(account, p, { item: "med", from: "shop" }), false);
  assert.equal(p.med, 0);
});
test("a bought vest changes places with the worn one", () => {
  const account = rich(),
    p = operator(account);
  p.worn.vest = "basicVest";
  const vest = choices(account, p, "vest").find(({ item }) => item === "vest");
  assert.equal(vest.from, "shop");
  assert.ok(fetch(account, p, vest));
  assert.equal(p.worn.vest, "vest");
  assert.deepEqual([...account.stash], ["basicVest"]);
  assert.equal(account.credits, 1e6 - vest.price);
});
test("a rifle comes with its parts and the shop shows only open items", () => {
  const account = rich(1e6, 0),
    p = operator(account);
  account.stash.push("spark+reflex");
  const list = choices(account, p, "gun");
  assert.deepEqual(list[0], { item: "spark+reflex", from: "stash", n: 1 });
  assert.ok(list.every(({ item, from }) => from === "stash" || offer(account, item).open));
  assert.ok(fetch(account, p, list[0]));
  assert.deepEqual([p.primary, p.mods[0].optic, account.stash.length], [items.spark.gun, "reflex", 0]);
  for (const { id } of checksOf(p)) assert.match(choicePanel(account, p, id), /<strong>/);
  // In a raid the stash is out of reach.
  account.inRaid = true;
  assert.equal(fetch(account, p, { item: "med", from: "shop" }), false);
});
