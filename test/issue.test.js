import { test } from "node:test";
import assert from "node:assert/strict";
import { gearOf, issueKit, issuePicker, issues, issueState, issueText } from "../src/issue.js";
import { deploy, kitOf, operator, profileKey, readProfile, saveText, settle, starter } from "../src/profile.js";
import { levelStart } from "../src/ranks.js";
import { compatible, items, magFits, magSlots } from "../src/rules.js";

const noon = new Date(2026, 11, 26, 12).getTime(),
  day = 864e5;
const at = (level) => Object.assign(starter(1000), { xp: levelStart(level) });

test("one card a day opens with the level and comes back at midnight", () => {
  const account = at(1);
  assert.deepEqual(issues.map(({ id }) => issueState(account, id, noon)), ["open", "level", "level"]);
  account.xp = levelStart(16);
  assert.ok(issues.every(({ id }) => issueState(account, id, noon) === "open"));
  deploy(account, "heavy", noon);
  assert.ok(issues.every(({ id }) => issueState(account, id, noon) === "used"));
  assert.equal(issueState(account, "light", noon + day / 2 - 1), "used");
  assert.equal(issueState(account, "light", noon + day / 2), "open");
  assert.equal(issueState(account, "nonsense", noon), null);
  assert.equal(issuePicker(account, null, noon).match(/ disabled/g).length, 3);
});
test("every card holds a kit that fits together", () => {
  for (const { id, gun, mods, mags } of issues) {
    const p = operator(at(50), id),
      index = items[gun].gun;
    assert.equal(p.index, index);
    assert.ok(p.ammo[index] > 0);
    assert.deepEqual(p.mods[index], mods);
    for (const part of Object.values(mods)) assert.ok(compatible(index, part), part);
    assert.ok(mags.length <= magSlots(p) && mags.every((mag) => magFits(mag, index)));
    for (const [slot, worn] of Object.entries(p.worn)) assert.equal(items[worn].slot, slot);
    assert.match(issueText(id), new RegExp(items[gun].name));
    // Two operators never share one kit.
    p.worn.helmet = null;
    assert.ok(issueKit(id).worn.helmet);
  }
});
test("a lost card costs nothing of the own kit", () => {
  const account = at(5);
  account.kit.med = 2;
  account.kit.vault = ["goldKey"];
  const own = kitOf(account.kit),
    stash = [...account.stash];
  const p = operator(account, "light");
  assert.deepEqual(p.vault, ["goldKey"]);
  deploy(account, "light", noon);
  // A closed tab in the middle of the raid.
  const saved = readProfile({ getItem: (key) => (key === profileKey ? saveText(account) : null) });
  assert.deepEqual([saved.kit.med, saved.kit.primary, saved.issued], [2, own.primary, account.issued]);
  p.quickSlots = ["repair", "med", "armor", "bandage"];
  p.bag.push("watch");
  settle(account, p, false);
  assert.deepEqual(kitOf(account.kit), own);
  assert.deepEqual([...account.stash], stash);
});
test("whoever gets out keeps the borrowed gear in the stash and the own kit on", () => {
  const account = at(5),
    own = kitOf(account.kit);
  const p = operator(account, "light");
  deploy(account, "light", noon);
  p.bag.push("watch");
  p.xp = 40;
  settle(account, p, true);
  assert.deepEqual(kitOf(account.kit), own);
  assert.equal(account.inRaid, false);
  const got = [...account.stash];
  for (const id of ["badger", "lightHelmet", "basicVest", "scout", "lightPouch", "watch", "med", "bandage~2"])
    assert.equal(got.filter((x) => x === id).length, 1, id + " " + got);
  assert.equal(got.filter((x) => x === "badgerMag" || x === "badgerMag~2").length > 0, true);
});
test("nothing of a card is lost to a full stash", () => {
  const account = at(5),
    p = operator(account, "light");
  while (account.stash.length < 400) account.stash.push("gear");
  const before = account.stash.length;
  deploy(account, "light", noon);
  settle(account, p, true);
  assert.ok(account.stash.includes("badger") && account.stash.length > before + 4);
});
test("the own kit still travels without a card", () => {
  const account = at(5);
  const p = operator(account);
  assert.equal(p.card, null);
  deploy(account);
  assert.equal(account.issued, null);
  settle(account, p, true);
  assert.equal(account.kit.sidearm, p.sidearm);
  assert.ok(gearOf(p).includes("kite"));
});
test("damaged saves lose only the day of the card", () => {
  const read = (issued) => readProfile({ getItem: () => saveText({ ...starter(), issued }) }).issued;
  assert.deepEqual([read("x"), read(undefined), read(20813)], [null, null, 20813]);
});
