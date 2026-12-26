import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 350));
  });
  page.on("pageerror", (e) => console.error(e));
  await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
  await page.waitForFunction(
    () => window.debugGame && !document.querySelector("#deploy").disabled,
  );
  // Older versions always enter at the same point.
  await page.evaluate(() => {
    debugGame.enter?.(0);
    debugGame.camp?.(false);
    debugGame.difficulty?.("normal");
  });
  for (const id of ["start", "outpost", "deploy"])
    await page.locator("#" + id).evaluate((el) => el.click());
  await page.waitForFunction(() => debugGame.state.mode === "play");
  console.log(
    await page.evaluate(async (extended) => {
      const results = [];
      const frame = () => new Promise(requestAnimationFrame);
      const s = debugGame.state;
      const spawn = s.pos.clone();
      // Keep patrols active but do not let an attack end the sample early.
      for (const b of s.bots)
        Object.defineProperty(b, "wait", {
          get: () => 9999,
          set: () => {},
        });
      for (const [name, x, z, yaw] of [
        ["spawn", spawn.x, spawn.z, 0],
        ["crossroads", 0, 0, 0.65],
        ["south", 0, 0, Math.PI],
        // Long views over the widest parts of the map.
        ["west", 60, 40, -1.1],
        ["north", 10, 90, 0],
      ]) {
        s.pos.set(x, 0, z);
        debugGame.look(yaw, -0.05);
        for (let i = 0; i < (extended ? 45 : 5); i++) await frame();
        const times = [],
          draws = [],
          tris = [];
        let last = await frame();
        for (let i = 0; i < (extended ? 300 : 14); i++) {
          const now = await frame();
          times.push(now - last);
          last = now;
          const state = debugGame.state;
          draws.push(state.draws);
          tris.push(state.triangles);
        }
        const median = (a) =>
          Math.round(a.sort((a, b) => a - b)[Math.floor(a.length / 2)]);
        const ticks = [];
        for (let j = 0; j < 5; j++) {
          const t = performance.now();
          for (let i = 0; i < 240; i++) debugGame.step(1 / 60);
          ticks.push(performance.now() - t);
        }
        if (debugGame.state.mode !== "play")
          throw Error("Raid ended during benchmark");
        results.push({
          name,
          draws: median(draws),
          triangles: median(tris),
          frameMs: median(times),
          p95Ms: Math.round(times[Math.ceil(times.length * 0.95) - 1]),
          sim240Ms: median(ticks),
        });
      }
      return results;
    }, process.argv.includes("--extended")),
  );
} finally {
  await browser.close();
}
