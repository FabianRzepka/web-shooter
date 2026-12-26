import { test } from "node:test";
import assert from "node:assert/strict";
import {
  botCount, difficulties, difficultyChoice, difficultyPicker, drawGuards, easyUntil, isOpen, normal, thin,
} from "../src/difficulty.js";
import { drawPlaces, locationAt, locations } from "../src/locations.js";
import { rollSupply, stockPlace } from "../src/loot.js";
import { items } from "../src/rules.js";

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
  assert.ok(botCount(easy).all < botCount(normal).all / 2);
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
test("a normal raid keeps the loot as it was, and keys and entry supplies always stay", () => {
  const list = ["goldKey", "keycard", "bullion", "watch"];
  assert.deepEqual(thin([...list], normal, () => 0), list);
  assert.deepEqual(thin([...list], easy, () => 0), ["goldKey", "keycard"]);
  assert.deepEqual(stockPlace({ type: "starter" }, null, () => 0, easy), rollSupply("starter", () => 0));
});
