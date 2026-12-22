import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && m.text().includes("THREE."))
      errors.push(m.text());
  });
  await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
  await page.waitForFunction(
    () => window.debugGame && !document.querySelector("#deploy").disabled,
  );
  const result = await page.evaluate(() => {
    const { bots, world, camera } = debugGame.state;
    const bot = bots[0];
    const gear = Object.entries(bot.gearModels).filter(([, root]) =>
      root?.children.some((n) => n.geometry?.userData.equipment),
    );
    const counts = (distance, zoom) => {
      bot.detail(distance ** 2, zoom);
      return Object.fromEntries(
        gear.map(([id, root]) => {
          let triangles = 0;
          root.traverse((n) => {
            if (n.isMesh)
              triangles +=
                (n.geometry.index?.count ??
                  n.geometry.attributes.position.count) / 3;
          });
          return [id, triangles];
        }),
      );
    };
    const near = counts(5, 1),
      mid = counts(30, 1),
      far = counts(60, 1);
    const scoped = counts(60, 3.5);
    const position = camera.position.clone();
    const cells = () => {
      const ranges = [];
      bot.root.parent.traverse((n) => {
        if (
          n.geometry?.hasAttribute("finishId") &&
          Number.isFinite(n.geometry.drawRange.count)
        )
          ranges.push([n.geometry.drawRange.start, n.geometry.drawRange.count]);
      });
      return ranges;
    };
    camera.position.set(0, 2, 0);
    world.updateDetail(camera, 20);
    const high = cells();
    world.updateDetail(camera, 1);
    const reduced = cells();
    world.updateDetail(camera, 20);
    const restored = cells();
    camera.position.copy(position);
    world.updateDetail(camera, 1);
    return { near, mid, far, scoped, high, reduced, restored };
  });
  const { near, mid, far, scoped, high, reduced, restored } = result;
  assert.equal(Object.keys(near).length, 9);
  assert.deepEqual(scoped, near);
  for (const id of Object.keys(near)) {
    console.log(id, near[id], mid[id], far[id]);
    assert.ok(near[id] >= mid[id] && mid[id] >= far[id] && far[id] > 0, id);
  }
  assert.ok(far.pack < near.pack);
  assert.ok(far.militaryPack < near.militaryPack);
  assert.ok(high.length > 0 && reduced.some(([start]) => start > 0));
  assert.deepEqual(restored, high);
  await page.evaluate(() => debugGame.startMatch(0));
  await page.waitForFunction(
    () => debugGame.state.match && debugGame.state.mode === "play",
  );
  await page.waitForTimeout(1000);
  const arena = await page.evaluate(() => {
    const { world, bots } = debugGame.state;
    return [
      bots.length,
      ...["vehicle", "crate", "container"].map(
        (kind) => world.walls.filter((w) => w.kind === kind).length,
      ),
    ];
  });
  assert.ok(arena.every((n) => n > 0));
  console.log("TDM bots, vehicles, crates, containers", arena);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
