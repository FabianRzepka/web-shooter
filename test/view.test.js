import test from "node:test";
import assert from "node:assert/strict";
import {
  boom,
  hipFov,
  lookState,
  stepLook,
  turnLook,
  viewFov,
} from "../src/view.js";
import { preferences } from "../src/settings.js";

const near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} ${b}`);
const picture = (fov) => Math.tan((fov * Math.PI) / 360);

test("The field of view setting is horizontal on a 16:9 screen", () => {
  near(hipFov(80), 50.53, 0.01);
  near(2 * Math.atan((picture(hipFov(95)) * 16) / 9), (95 * Math.PI) / 180);
  assert.equal(preferences().fov, 80);
  assert.equal(preferences({ fov: 90 }).fov, 90);
  assert.equal(preferences({ fov: 140 }).fov, 80);
});
test("Settings saved before the picture options existed keep their values", () => {
  const old = { fov: 90, shadows: "Low", effects: "Off" };
  const now = preferences(old);
  for (const [id, value] of Object.entries(old)) assert.equal(now[id], value);
  assert.deepEqual([now.farShadows, now.film, now.glow, now.rays, now.brightness], ["Far", true, true, "Soft", 100]);
  assert.equal(preferences({ brightness: 300 }).brightness, 100);
  assert.equal(preferences({ farShadows: "Off" }).farShadows, "Far");
});
test("A sight shows the same picture for every setting", () => {
  for (const [zoom, lens] of [
    [1.25, false],
    [1.4, false],
    [2, true],
    [3.5, true],
  ]) {
    const views = [75, 80, 95].map((setting) =>
      viewFov({ setting, running: 0, ads: 1, zoom, lens }),
    );
    near(views[0], views[1]);
    near(views[1], views[2]);
  }
  // Scopes keep the magnification they had before the setting existed.
  near(viewFov({ setting: 80, running: 0, ads: 1, zoom: 2, lens: true }), 28);
});
test("Aiming narrows the view steadily and shows the turned player from the side", () => {
  let last = Infinity;
  for (let ads = 0; ads <= 1; ads += 0.05) {
    const fov = viewFov({ setting: 80, running: 0, ads, zoom: 1.25 });
    assert.ok(fov < last);
    last = fov;
  }
  const share = (ads) =>
    1.8 /
    (2 *
      boom(ads, 0, 16 / 9).back *
      picture(viewFov({ setting: 80, running: 0, ads, zoom: 1.25 })));
  assert.ok(share(0) > 0.6 && share(0) < 0.7, `standing ${share(0)}`);
  assert.ok(share(1) > 1.4 && share(1) < 1.6, `aiming ${share(1)}`);
  const angle = (ads) => {
    const { back, side } = boom(ads, 0, 16 / 9);
    return (Math.atan2(side, back) * 180) / Math.PI;
  };
  assert.ok(angle(0) < 11 && angle(1) > 18, `${angle(0)} ${angle(1)}`);
});
test("Free look works in every stance and leaves the heading alone", () => {
  const look = lookState();
  const step = (o) =>
    stepLook(look, 1 / 60, {
      held: true,
      engaging: false,
      ...o,
    });
  assert.equal(step({ held: false }), 0);
  assert.equal(look.active, false);
  assert.equal(step({}), 0);
  assert.equal(look.active, true);
  turnLook(look, 9);
  near(look.yaw, (100 * Math.PI) / 180);
  for (let i = 0; i < 40; i++) assert.equal(step({ held: false }), 0);
  assert.ok(Math.abs(look.yaw) < 0.01, "the camera is behind the back again");
});
test("Aiming in free look turns the player to the camera", () => {
  const look = lookState();
  let heading = 0.4;
  const step = (engaging) => {
    heading += stepLook(look, 1 / 60, { held: true, engaging });
  };
  step(false);
  turnLook(look, -1.2);
  const view = heading + look.yaw,
    body = heading + look.turn;
  step(true);
  near(heading + look.yaw, view);
  near(heading + look.turn, body);
  for (let i = 0; i < 20; i++) step(true);
  near(heading, view);
  near(heading + look.turn, view, 0.01);
});
