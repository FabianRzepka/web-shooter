import test from "node:test";
import assert from "node:assert/strict";
import { caseBox } from "../src/cases.js";
import { detachMods, kitOf, layout, moveItem, operator, profileKey, readProfile, rememberStorage, shiftItem, starter, storageGrid, turnItem } from "../src/profile.js";
import { bare, canTurn, capacity, fresh, height, items, limitedCargo, markLike, room, setColumns, STASH_COLUMNS, used, width } from "../src/rules.js";

const stashOf = (list, cells = 90) => limitedCargo(setColumns([...list], STASH_COLUMNS), cells);
// Every item as [cell, width, height], in the order of the list.
const boxes = (list) => {
  const slots = storageGrid(list);
  return list.map((id, i) => {
    const own = slots.flatMap((x, k) => (x === i ? [k] : [])),
      cols = new Set(own.map((k) => k % slots.cols)).size;
    return [own[0], cols, own.length / cols];
  });
};
const take = (i, item, turned) => ({ act: "take", i, item, turned });
const loot = (cell) => ({ drop: "loot", cell });

test("A turned item swaps its width and height, and square ones do not turn", () => {
  assert.deepEqual([width("spark"), height("spark"), width("^spark"), height("^spark")], [3, 2, 2, 3]);
  assert.ok(canTurn("gpu") && !canTurn("coin") && !canTurn("partsCase"));
  assert.equal(bare("^spark"), "spark");
  assert.equal(markLike("spark+reflex", "^spark"), "^spark+reflex");
});

test("An item can be dropped turned, turned in place and keeps it after a reload", () => {
  const account = starter();
  account.stash.push("spark", "gpu");
  limitedCargo(account.stash, 45);
  const p = operator(account);
  assert.ok(moveItem(p, account.stash, take(0, "spark", true), loot(7)));
  assert.deepEqual(boxes(account.stash)[0], [7, 2, 3]);
  assert.ok(turnItem(p, account.stash, take(1, "gpu")));
  assert.deepEqual(boxes(account.stash)[1].slice(1), [1, 2]);
  const before = boxes(account.stash);
  rememberStorage(account);
  const back = readProfile({ getItem: (key) => (key === profileKey ? JSON.stringify(account) : null) });
  assert.deepEqual(boxes(back.stash), before);
  assert.ok(back.stash.every((id) => items[id]));
  // It stays turned in the backpack too, and when a part comes off.
  p.worn.pack = "militaryPack";
  p.bag = ["spark+reflex"];
  p.cells = ["^spark+reflex"];
  assert.ok(detachMods(p, null, { act: "bagItem", i: 0, item: "spark+reflex" }, "optic"));
  assert.equal(kitOf(p).cells[0], "^spark");
});

test("Without room around it an item does not turn", () => {
  const box = caseBox(["gpu", ...Array(28).fill("gear")], "parts");
  assert.equal(turnItem(fresh(), box, take(0, "gpu")), false);
  assert.equal(turnItem(fresh(), box, take(1, "gear")), false);
});

test("An item that fits only on its side is packed that way", () => {
  const list = setColumns(["gpu"], 1);
  assert.ok(room(list, [], 2));
  assert.deepEqual([...layout(list, 2, [], null, 1)], [0, 0]);
});

test("Dragging a case or a gun over another one in the stash moves neither", () => {
  const p = fresh();
  for (const [a, b] of [["partsCase", "partsCase2"], ["spark", "ak"]]) {
    const stash = stashOf([a, b, "coin"]);
    const before = boxes(stash);
    assert.equal(moveItem(p, stash, take(0, a), loot(before[1][0])), false);
    assert.deepEqual(boxes(stash), before);
  }
  // Between two lists, guns of one shape still change places.
  const stash = stashOf(["spark"]);
  p.worn.pack = "militaryPack";
  p.bag = ["ak"];
  assert.ok(moveItem(p, stash, { act: "bagItem", i: 0, item: "ak" }, loot(0)));
  assert.deepEqual([[...stash], p.bag], [["ak"], ["spark"]]);
});

test("No move makes another item jump, and nothing is lost", () => {
  let seed = 7;
  const random = (n) => ((seed = (seed * 48271) % 2147483647) % n);
  const kinds = ["partsCase", "partsCase2", "spark", "ak", "gpu", "helmet", "coin", "gear", "surgicalKit", "scope", "kite"];
  let moved = 0;
  for (let round = 0; round < 60; round++) {
    const p = Object.assign(fresh(), { worn: { pack: "militaryPack" } }),
      stash = stashOf(kinds.filter(() => random(4))),
      box = stashOf(["gear", "gpu"], 30);
    setColumns(box, 6);
    for (let step = 0; step < 40; step++) {
      const lists = [stash, box, p.bag],
        all = lists.flat().sort().join();
      const before = boxes(stash),
        i = random(stash.length),
        id = stash[i],
        cell = random(90);
      const act = random(6);
      const name = (list) => list.map((x, k) => [x, ...boxes(list)[k]].join()).sort();
      const others = before.map((x, k) => [stash[k], ...x].join()).filter((_, k) => k !== i).sort();
      let kept = true;
      if (act < 3) kept = moveItem(p, stash, take(i, id, !!random(2)), loot(cell));
      else if (act === 3) kept = turnItem(p, stash, take(i, id));
      else if (act === 4 && !id.startsWith("parts") && shiftItem(stash, i, box, random(30), !!random(2))) {
        assert.deepEqual(name(stash), others);
      } else if (act === 5 && box.length) shiftItem(box, random(box.length), stash, cell, !!random(2));
      if (act < 5) {
        moved += kept;
        const now = name(stash);
        // Single cells may change places. Everything else stays where it was.
        for (const x of others) if (!x.endsWith(",1,1")) assert.ok(now.includes(x), x + " jumped");
      }
      assert.equal(lists.flat().sort().join(), all);
      assert.ok(used(p.bag) <= capacity(p));
    }
  }
  assert.ok(moved > 300, String(moved));
});
