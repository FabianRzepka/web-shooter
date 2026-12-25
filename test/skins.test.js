import test from "node:test";
import assert from "node:assert/strict";
import { patterns, skinChoice, paintChannel } from "../src/skins.js";
import {
  starter,
  readProfile,
  deploy,
  settle,
  operator,
} from "../src/profile.js";

test("Paint selections survive a lost raid and a profile reload", () => {
  const profile = starter();
  profile.skins = [
    { name: "Desert Dune", mask: 11 },
    { name: "Sunset Tiger", mask: 4 },
  ];
  const player = operator(profile);
  deploy(profile);
  settle(profile, player, false);
  const loaded = readProfile({ getItem: () => JSON.stringify(profile) });
  assert.deepEqual(loaded.skins.map(skinChoice), profile.skins);
  for (const name in patterns)
    for (let mask = 1; mask <= 15; mask++)
      assert.deepEqual(skinChoice({ name, mask }), { name, mask });
});

test("Older finishes migrate and invalid selections fall back safely", () => {
  assert.equal(skinChoice("Ember Tiger").name, "Jungle Tiger");
  assert.equal(skinChoice("Ice Shard").name, "Urban Shard");
  assert.equal(skinChoice("Gold Contour").name, "Sunset Tiger");
  // The painted zones of a saved gun stay as they were.
  assert.deepEqual(skinChoice({ name: "Night Topo", mask: 6 }), { name: "Sunset Tiger", mask: 6 });
  assert.deepEqual(skinChoice("unknown"), { name: "Default", mask: 0 });
  assert.equal(skinChoice({ name: "Desert Dune", mask: 64 }).mask, 3);
});

test("AR body panels have distinct channels and the barrel and sights stay bare", () => {
  assert.equal(paintChannel(0, 0, 1, -0.2, 0.04), 0);
  assert.equal(paintChannel(0, 0, 4, 0.4, 0.03), 1);
  assert.equal(paintChannel(0, 0, 1, 0.15, 0.03), 2);
  assert.equal(paintChannel(0, 1, 1, 0.19, -0.18), 3);
  assert.equal(paintChannel(0, 0, 1, 0.7, 0.02), -1);
  assert.equal(paintChannel(2, 0, 1, 0.25, 0.17), -1);
});
