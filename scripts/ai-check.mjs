import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { spawnPoints } from "../src/rules.js";
import { locations } from "../src/locations.js";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
  await page.waitForFunction(
    () => window.debugGame && !document.querySelector("#deploy").disabled,
  );
  await page.evaluate(() => {
    // The raider at the exit has tests of his own.
    debugGame.camp(false);
    debugGame.difficulty("normal");
    // One insertion and one seed for every run. The menu draws from the same
    // numbers, so the seed starts again before the raid and before the fight.
    // Otherwise a raider now and then finds the player, who only stands there.
    debugGame.enter(0, 0, null);
    window.reseed = () => {
      let seed = 1782;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    };
    reseed();
  });
  for (const id of ["start", "outpost", "deploy"])
    await page.locator("#" + id).evaluate((el) => {
      reseed();
      el.click();
    });
  await page.waitForFunction(() => debugGame.state.mode === "play");
  const summary = await page.evaluate(
    async ({ spawns, posts }) => {
      reseed();
      const s = debugGame.state,
        active = s.bots.filter((b) => b.hp > 0);
      const view = [s.yaw, s.pitch];
      window.dispatchEvent(
        new MouseEvent("mousemove", {
          movementX: innerWidth,
          movementY: -innerHeight,
          clientX: innerWidth / 2,
          clientY: innerHeight / 2,
        }),
      );
      const steady =
        debugGame.state.yaw === view[0] && debugGame.state.pitch === view[1];
      const { navigation } = await import("/navigation.js");
      const { exits } = await import("/rules.js");
      // Search with every wall and tree, once with each tunnel open.
      const badRoutes = [],
        times = [],
        builds = [];
      for (const way of exits) {
        s.world.arrange(spawns[0], way);
        const built = performance.now();
        const nav = navigation(s.world.walls);
        builds.push(performance.now() - built);
        const goals = [...posts, way];
        for (const from of [...goals, ...spawns])
          for (const to of goals) {
            if (from === to) continue;
            const started = performance.now();
            const path = nav.route(from, to);
            times.push(performance.now() - started);
            if (!path) badRoutes.push([from, to]);
          }
        const closed = exits.find((e) => e !== way);
        if (nav.route(posts[0], closed)) badRoutes.push(["closed", closed]);
      }
      s.world.arrange(s.insertion, s.way);
      times.sort((a, b) => a - b);
      const routes = {
        count: times.length,
        medianMs: times[times.length >> 1],
        maxMs: times.at(-1),
        buildMs: Math.max(...builds),
      };
      const collisions = [
        ...active,
        ...spawns.map((p, i) => ({ ...p, i: "spawn-" + i })),
      ]
        .filter((b) =>
          s.world.walls.some(
            (w) =>
              w.y < 1.91 &&
              w.h > 0 &&
              Math.abs(w.x - b.x) < w.w / 2 + 0.41 &&
              Math.abs(w.z - b.z) < w.d / 2 + 0.41,
          ),
        )
        .map((b) => b.i);
      let maxTurn = 0,
        stuck = 0,
        shots = 0,
        visited = 0,
        strayed = 0;
      const states = [new Set(), new Set()];
      const tracks = active.map((b) => ({
        yaw: b.root.rotation.y,
        feet: b.root.position.clone(),
        stopped: 0,
      }));
      for (let i = 0; i < 60 * 90; i++) {
        debugGame.step(1 / 60);
        if (s.shots.some((shot) => shot.by)) shots++;
        for (const b of active) {
          if (b.hp <= 0) continue;
          const t = tracks[b.i];
          const delta = b.root.rotation.y - t.yaw;
          maxTurn = Math.max(maxTurn, Math.abs(delta));
          t.yaw = b.root.rotation.y;
          if (b.path.length && t.feet.distanceTo(b.root.position) < 0.1)
            t.stopped++;
          else {
            t.stopped = 0;
            t.feet.copy(b.root.position);
          }
          stuck = Math.max(stuck, t.stopped);
          visited = Math.max(visited, b.visited.length);
          states[+b.raider].add(b.order);
          // Only a fight may pull a guard away from its post.
          if (!b.raider && b.order === "patrol" && b.path.length)
            strayed = Math.max(
              strayed,
              Math.hypot(b.path.at(-1).x - b.x, b.path.at(-1).z - b.z),
            );
        }
      }
      const remaining = active.filter((b) => b.hp > 0).length;
      // Rivals who want to leave find their way past the sandbags.
      // One at a time, because they fight each other.
      const rivals = active.filter((b) => b.raider);
      for (const b of active) b.hp = 0;
      rivals.forEach((b, k) => {
        const x = s.way.x - Math.sign(s.way.x) * 34;
        Object.assign(b, { hp: 100, x, z: s.way.z + 2 * k - 2, elapsed: 1e4 });
        Object.assign(b, { order: "idle", path: [], target: null, alert: false });
        Object.assign(b, { pauseTime: 0, visited: [{}, {}, {}], escaped: false });
        b.root.visible = true;
        b.root.position.set(b.x, 0, b.z);
        for (let i = 0; i < 60 * 40 && !b.escaped; i++) debugGame.step(1 / 60);
        b.hp = 0;
      });
      const escaped = rivals.filter((b) => b.escaped).length;
      return {
        escaped,
        steady,
        badRoutes,
        routes,
        strayed,
        collisions,
        maxTurn,
        stuck,
        visited,
        shots,
        orders: states.map((set) => [...set]),
        hp: s.p.hp,
        credit: [s.stats.hits, s.p.kills, s.p.xp],
        rivals: active.filter((b) => b.raider).length,
        active: active.length,
        remaining,
      };
    },
    {
      spawns: spawnPoints,
      posts: locations.map((l) => ({ x: l.posts[0][0], z: l.posts[0][1] })),
    },
  );
  console.log(summary);
  assert.ok(summary.steady);
  assert.equal(summary.escaped, 3);
  assert.equal(summary.active, 19);
  assert.equal(summary.rivals, 3);
  assert.deepEqual(summary.badRoutes, []);
  assert.ok(summary.strayed < 12);
  assert.deepEqual(summary.collisions, []);
  assert.ok(summary.maxTurn <= 3.71 / 60);
  assert.ok(summary.stuck < 90);
  assert.ok(summary.visited > 0);
  assert.equal(summary.hp, 100);
  assert.deepEqual(summary.credit, [0, 0, 0]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
