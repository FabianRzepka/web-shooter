import { test } from "node:test";
import assert from "node:assert/strict";
import {
  askText, botCount, difficulties, difficultyChoice, difficultyPerks, difficultyPicker, drawGuards, easyUntil, isOpen, isRare,
  normal, plain, reaches, thin,
} from "../src/difficulty.js";
import { drawPlaces, locationAt, locations } from "../src/locations.js";
import { beginSearch, rollSupply, stockPlace } from "../src/loot.js";
import { items, packedGun } from "../src/rules.js";

const [easy, , hard] = difficulties;
const posts = locations.flatMap((l) => l.posts);
function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

test("difficulties open with the level and a closed one is never used", () => {
  assert.deepEqual(difficulties.map((d) => isOpen(d, 1)), [true, false, false]);
  assert.equal(difficultyChoice("hard", hard.level - 1), normal);
  assert.equal(difficultyChoice("hard", hard.level), hard);
  assert.equal(difficultyChoice("normal", 1), easy);
  assert.equal(difficultyChoice("easy", 50), easy);
  for (const saved of [null, "nonsense"]) {
    assert.equal(difficultyChoice(saved, easyUntil), easy);
    assert.equal(difficultyChoice(saved, easyUntil + 1), normal);
  }
});
test("the map locks what the level has not opened", () => {
  const html = difficultyPicker(easy, 1);
  assert.equal(html.match(/ disabled/g).length, 2);
  assert.match(html, /data-difficulty="easy" aria-pressed="true">/);
  assert.match(html, new RegExp("Level " + hard.level));
  assert.doesNotMatch(difficultyPicker(hard, 50), /disabled|Level/);
});
test("an easy raid has fewer guards, but some at every location", () => {
  assert.equal(drawGuards(normal, posts).size, posts.length);
  for (let seed = 1; seed < 30; seed++) {
    const on = drawGuards(easy, posts, seeded(seed));
    assert.equal(on.size, botCount(easy).patrol);
    for (const l of locations)
      assert.ok([...on].some((i) => locationAt(...posts[i]) === l), l.id);
  }
  assert.deepEqual([botCount(easy).all, botCount(normal).all], [12, 19]);
});
test("harder raids hold more valuables and no container is ever empty", () => {
  const value = (tier) => {
    const rng = seeded(7);
    let sum = 0;
    for (let i = 0; i < 1500; i++)
      for (const place of drawPlaces(rng)) {
        const list = stockPlace(place, null, rng, tier);
        assert.ok(list.length);
        for (const id of list) sum += items[id].value ?? 0;
      }
    return sum;
  };
  const base = value(normal);
  assert.ok(value(easy) < base * 0.65 && value(easy) > base * 0.35);
  assert.ok(value(hard) > base * 1.2 && value(hard) < base * 1.5);
});
test("an easy raid has no violet or gold finds except tokens", () => {
  const rng = seeded(11);
  for (let i = 0; i < 400; i++)
    for (const place of drawPlaces(rng))
      for (const id of stockPlace(place, "works", rng, easy)) {
        assert.ok(!isRare(id), id);
        for (const part of Object.values(items[id].mods ?? {})) assert.ok(!isRare(part), id);
      }
  assert.ok(isRare("goldKey") && isRare("keycard") && isRare("bullion") && !isRare("coin"));
  // A rare part comes off the gun, the rest stays on it.
  const gun = packedGun(0, { optic: "reflex", muzzle: "silencer" });
  assert.deepEqual(plain([gun, "summit"], easy), [packedGun(0, { optic: "reflex" })]);
  assert.deepEqual(plain([gun], normal), [gun]);
  // The perk for one more find adds none either.
  const box = { type: "arms", loot: [] };
  beginSearch(box, { perks: { extra: 1 } }, () => 0.9999, easy);
  assert.deepEqual(box.hidden, []);
});
test("a difficulty reaches what asks for it or less", () => {
  assert.deepEqual(difficulties.map(({ id }) => reaches(id, "normal")), [false, true, true]);
  assert.deepEqual(difficulties.map(({ id }) => reaches(id, "hard")), [false, false, true]);
  assert.ok(reaches("easy", null));
  assert.deepEqual([askText("normal"), askText("hard")], ["Normal or Hard", "Hard only"]);
  const list = (tier) => difficultyPerks(tier, (name) => name);
  assert.equal(list(easy).match(/class="off"/g).length, 4);
  assert.doesNotMatch(list(normal) + list(hard), /off/);
});
test("a normal raid keeps the loot as it was, and entry supplies always stay", () => {
  const list = ["goldKey", "keycard", "bullion", "watch"];
  assert.deepEqual(thin([...list], normal, () => 0), list);
  assert.deepEqual(thin([...list], easy, () => 0), ["wire"]);
  assert.deepEqual(stockPlace({ type: "starter" }, null, () => 0, easy), rollSupply("starter", () => 0));
});
