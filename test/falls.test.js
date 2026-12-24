import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { createFalls } from "../src/falls.js";

// A bare skeleton with the operator's proportions, facing -z.
function fighter() {
  const root = new Group();
  const joint = (parent, x, y, z) => {
    const node = new Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  };
  const pelvis = joint(root, 0, 0.92, 0),
    chest = joint(root, 0, 0.92, 0),
    head = joint(chest, 0, 0.68, 0);
  const legs = [-1, 1].map((s) => {
    const hip = joint(pelvis, s * 0.1, 0, 0),
      knee = joint(hip, 0, -0.42, 0);
    return { hip, knee, foot: joint(knee, 0, -0.4, 0) };
  });
  const arms = [-1, 1].map((s) => {
    const upper = joint(chest, s * 0.2, 0.44, 0),
      lower = joint(chest, s * 0.2, 0.2, -0.18);
    upper.rotation.x = 0.64;
    lower.rotation.x = 1.4;
    const arm = { upper, lower };
    arm.sleeve = (...ends) => (arm.drawn = ends.map((v) => v.clone()));
    return arm;
  });
  return {
    root,
    hold: { visible: true },
    shadow: { visible: true },
    rig: { pelvis, chest, head, arms, legs },
  };
}
const at = (node, y = 0) =>
  new Vector3(0, y, 0).applyMatrix4(node.matrixWorld);
const bullet = new Vector3(0, 0, 60);

test("A headshot throws the head back first and the body lands behind its feet", async () => {
  const falls = await createFalls([]);
  const bot = fighter();
  falls.drop(bot, bullet, true, "head");
  for (let i = 0; i < 12; i++) falls.step(1 / 60);
  const { head, chest, pelvis } = bot.rig;
  assert.ok(at(head).z > at(chest, 0.3).z && at(chest, 0.3).z > at(pelvis).z);
  assert.ok(at(pelvis).y > 0.6, "the body tips over instead of crumpling");
  for (let i = 0; i < 240; i++) falls.step(1 / 60);
  assert.ok(at(head).z > 0.6 && at(head).y < 0.4);
  falls.dispose();
});
test("A shot to the legs drops the body towards the shooter", async () => {
  const falls = await createFalls([]);
  const bot = fighter();
  falls.drop(bot, bullet, true, "legs");
  for (let i = 0; i < 240; i++) falls.step(1 / 60);
  assert.ok(at(bot.rig.head).z < -0.3 && at(bot.rig.head).y < 0.4);
  falls.dispose();
});
test("A head that solves its own matrix keeps doing so after the respawn", async () => {
  const falls = await createFalls([]);
  const bot = fighter();
  const { head, chest } = bot.rig;
  head.matrixAutoUpdate = false;
  head.matrix.makeTranslation(0, 0.7, 0.03);
  const before = head.matrix.clone();
  falls.drop(bot, bullet, true, "head");
  for (let i = 0; i < 60; i++) falls.step(1 / 60);
  assert.ok(!head.matrix.equals(before));
  falls.clear();
  assert.equal(head.matrixAutoUpdate, false);
  assert.ok(head.matrix.equals(before));
  assert.equal(chest.matrixAutoUpdate, true);
  falls.dispose();
});
test("Arms, sleeves and the hidden weapon stay with the fallen body", async () => {
  for (const zone of ["head", "body", "legs", "none"]) {
    const falls = await createFalls([]);
    const bot = fighter();
    falls.drop(bot, bullet, true, zone);
    bot.hold.visible = true;
    for (let i = 0; i < 300; i++) {
      falls.step(1 / 60);
      for (const { upper, lower, drawn } of bot.rig.arms) {
        const toWorld = (v) =>
          v.clone().applyMatrix4(bot.rig.chest.matrixWorld);
        assert.ok(toWorld(drawn[0]).distanceTo(at(upper)) < 1e-4);
        assert.ok(toWorld(drawn[1]).distanceTo(at(lower)) < 1e-4);
        assert.ok(at(upper, -0.3).distanceTo(at(lower)) < 0.06, zone);
        assert.ok(at(upper).distanceTo(at(bot.rig.chest, 0.44)) < 0.3, zone);
      }
    }
    assert.equal(bot.hold.visible, false);
    falls.dispose();
  }
});
