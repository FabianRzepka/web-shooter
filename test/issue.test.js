import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cardsLeft, earnCard, gearOf, issueKit, issuePicker, issues, issueText, menuCards, keptOf, newPasses, readPasses, useCard,
} from "../src/issue.js";
import { collect, renew, tasksOf } from "../src/missions.js";
import { cargoAction, deploy, detachMods, kitOf, operator, profileKey, readProfile, saveText, settle, starter } from "../src/profile.js";
import { compatible, equip, equipGun, items, magFits, magSlots, packedGun, takeOff } from "../src/rules.js";

const noon = new Date(2026, 11, 26, 12).getTime(),
  half = 432e5;
const withCards = () => {
  const account = starter(1000);
  account.passes = { day: null, violet: 1, gold: 1 };
  return account;
};

test("a blue card comes back every midnight and the others are counted", () => {
  const account = starter(1000);
  const left = (now) => issues.map(({ id }) => cardsLeft(account, id, now));
  assert.deepEqual(left(noon), [1, 0, 0]);
  assert.ok(useCard(account, "blue", noon));
  assert.equal(useCard(account, "blue", noon), false);
  assert.deepEqual([left(noon + half - 1)[0], left(noon + half)[0]], [0, 1]);
  assert.equal(useCard(account, "gold", noon), false);
  for (let i = 0; i < 9; i++) earnCard(account, "daily");
  assert.equal(earnCard(account, "daily"), null);
  assert.deepEqual(left(noon), [0, 3, 0]);
  assert.ok(useCard(account, "violet", noon));
  assert.equal(account.passes.violet, 2);
  assert.equal(issuePicker(account, null, noon).match(/data-none/g).length, 2);
  assert.equal(menuCards(account, noon).match(/data-none/g).length, 2);
});
test("all missions of a day earn a violet card and all of a week a gold one", () => {
  const account = starter(1000);
  renew(account, noon);
  for (const [kind, id] of [["daily", "violet"], ["weekly", "gold"]]) {
    const paid = tasksOf(account, kind).map(({ key, goals }, i) => {
      account.missions[kind].n[i] = goals.map(({ n }) => n);
      return collect(account, key).card?.id ?? null;
    });
    assert.deepEqual(paid, [null, null, id]);
    assert.equal(account.passes[id], 1);
  }
  // Rewards that nobody collected count as well when the day changes.
  account.missions.daily.done = [];
  renew(account, noon + 2 * half);
  assert.equal(account.passes.violet, 2);
});
test("every card holds a kit that fits together", () => {
  for (const { id, gun, mods, mags } of issues) {
    const p = operator(withCards(), id),
      index = items[gun].gun;
    assert.equal(p.index, index);
    assert.ok(p.ammo[index] > 0);
    assert.deepEqual(p.mods[index], mods);
    for (const [slot, part] of Object.entries(mods)) {
      assert.ok(compatible(index, part), part);
      assert.equal(items[part].slot, slot);
    }
    assert.ok(mags.length <= magSlots(p) && mags.every((mag) => magFits(mag, index)));
    for (const [slot, worn] of Object.entries(p.worn)) assert.equal(items[worn].slot, slot);
    assert.match(issueText(id), new RegExp(items[gun].name));
    // Two operators never share one kit.
    p.worn.helmet = null;
    assert.ok(issueKit(id).worn.helmet);
  }
});
test("a card shows the gun with its parts, the gear and the ammunition", () => {
  const html = issuePicker(withCards(), "gold", noon);
  for (const { id, gun, mods, worn, mags } of issues) {
    const card = html.split("<button").find((part) => part.includes(`data-issue="${id}"`));
    for (const item of [packedGun(items[gun].gun, mods), ...Object.values(worn), mags[0], "med", "bandage", "armor"])
      assert.ok(card.includes(`data-product="${item}"`), id + " " + item);
    assert.ok(card.includes(`<em>×${mags.length}</em>`));
  }
  assert.match(html, /data-issue="gold" aria-pressed="true"/);
});
test("a lost card costs nothing of the own kit", () => {
  const account = withCards();
  account.kit.med = 2;
  account.kit.vault = ["goldKey"];
  const own = kitOf(account.kit),
    stash = [...account.stash];
  const p = operator(account, "gold");
  assert.deepEqual(p.vault, ["goldKey"]);
  deploy(account, "gold", noon);
  // A closed tab in the middle of the raid.
  const saved = readProfile({ getItem: (key) => (key === profileKey ? saveText(account) : null) });
  assert.deepEqual([saved.kit.med, saved.kit.sidearm, saved.passes.gold], [2, own.sidearm, 0]);
  p.quickSlots = ["repair", "med", "armor", "bandage"];
  p.bag.push("watch");
  settle(account, p, false);
  assert.deepEqual(kitOf(account.kit), own);
  assert.deepEqual([...account.stash], stash);
});
test("the borrowed gear goes back, supplies and loot stay", () => {
  const account = withCards(),
    own = kitOf(account.kit);
  const p = operator(account, "violet");
  deploy(account, "violet", noon);
  p.bag.push("watch", "helmet", "reflex");
  settle(account, p, true);
  assert.deepEqual(kitOf(account.kit), own);
  // One helmet and one sight of the two each were found.
  const got = [...account.stash];
  for (const id of ["watch", "helmet", "reflex", "med~2", "bandage~2"])
    assert.equal(got.filter((x) => x === id).length, 1, id + " " + got);
  for (const id of got) assert.ok(items[id].gun == null && !["vest", "pack", "lightPouch", "grip"].includes(id), id);
});
test("borrowed pieces are found wherever they went", () => {
  const p = operator(withCards(), "violet"),
    own = p.lent;
  assert.equal(own, packedGun(0, { optic: "reflex", grip: "grip" }));
  // A found gun in the hands, the borrowed one in the backpack, and armour that
  // took hits. Another gun of the same kind stays, and so do its parts.
  p.primary = 3;
  p.mods[3] = { optic: "reflex", stock: "heavyStock" };
  p.mods[0] = {};
  p.bag = [packedGun(0, { muzzle: "comp" }), own];
  p.worn.helmet = "helmetHP5";
  p.worn.pack = "militaryPack";
  const kept = keptOf(p);
  assert.ok(kept.includes(packedGun(3, { optic: "reflex", stock: "heavyStock" })));
  assert.ok(kept.includes(packedGun(0, { muzzle: "comp" })) && kept.includes("militaryPack"));
  for (const id of kept) assert.ok(id !== own && !/helmet/.test(id), id);
  // A gun left behind takes nothing else with it.
  const q = operator(withCards(), "blue");
  q.primary = null;
  q.bag = ["ak", "badger"];
  assert.ok(keptOf(q).includes("ak") && keptOf(q).includes("badger"));
});
test("the attachments of a borrowed gun are locked", () => {
  const p = operator(withCards(), "violet"),
    parts = () => structuredClone(p.mods[0]),
    before = parts();
  p.bag = ["silencer", "greenDot", packedGun(3, { muzzle: "comp" })];
  const gun = { act: "gun", item: "spark", slot: "primary" };
  // Neither on, nor off, nor over to another gun, from any place.
  assert.equal(equip(p, 0), false);
  assert.equal(takeOff(p, "optic"), false);
  assert.equal(detachMods(p, null, gun, "all"), false);
  assert.equal(cargoAction(p, null, "install", { act: "bagItem", i: 0, item: "silencer" }, gun), false);
  assert.equal(cargoAction(p, null, "fast", { act: "remove", slot: "optic", owner: "0", item: "reflex" }), false);
  const other = { act: "bagItem", i: 2, item: p.bag[2] };
  assert.equal(cargoAction(p, null, "install", { act: "remove", owner: "0", item: "reflex" }, other), false);
  assert.deepEqual(parts(), before);
  // In the backpack it stays locked, the found gun does not.
  assert.ok(equipGun(p, p.bag, 2));
  const at = p.bag.indexOf(p.lent);
  assert.ok(at >= 0);
  assert.equal(detachMods(p, null, { act: "bagItem", i: at, item: p.lent }, "all"), false);
  assert.ok(equip(p, p.bag.indexOf("greenDot")));
  assert.equal(p.mods[3].optic, "greenDot");
  assert.ok(detachMods(p, null, { act: "gun", item: "ak", slot: "primary" }, "muzzle"));
  // The own kit has no locks.
  assert.equal(operator(withCards()).lent, null);
});
test("nothing of the loot is lost to a full stash", () => {
  const account = withCards(),
    p = operator(account, "blue");
  while (account.stash.length < 400) account.stash.push("gear");
  deploy(account, "blue", noon);
  p.bag.push("bullion");
  settle(account, p, true);
  assert.ok(account.stash.includes("bullion"));
});
test("the own kit still travels without a card", () => {
  const account = withCards();
  const p = operator(account);
  assert.equal(p.card, null);
  deploy(account);
  assert.deepEqual(account.passes, withCards().passes);
  settle(account, p, true);
  assert.equal(account.kit.sidearm, p.sidearm);
  assert.ok(gearOf(p).includes("kite"));
});
test("older and damaged saves start with a blue card", () => {
  for (const passes of [undefined, null, "x", { day: "x", violet: -2, gold: 1.5 }])
    assert.deepEqual(readPasses(passes), newPasses());
  assert.deepEqual(readPasses({ day: 20813, violet: 99, gold: 1 }), { day: 20813, violet: 3, gold: 1 });
});
