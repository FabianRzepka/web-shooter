// The bunker in the running game: the locked door, the camera, the roof, both
// entrances and its guards. Set RAID_URL for a dev server on another port.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
  await page.waitForFunction(
    () => window.debugGame && !document.querySelector("#deploy").disabled,
  );
  await page.evaluate(() => {
    // The raider at the exit has tests of his own.
    debugGame.camp(false);
    debugGame.difficulty("normal");
    let seed = 1782;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  });
  for (const id of ["start", "outpost", "deploy"])
    await page.locator("#" + id).evaluate((el) => el.click());
  await page.waitForFunction(() => debugGame.state.mode === "play");

  // Guards first, while all of them live.
  const guards = await page.evaluate(async () => {
    const { indoors, rooms } = await import("/bunkerPlan.js");
    const s = debugGame.state;
    s.pos.set(-100, 0, 100);
    const sealed = rooms.find((r) => r.id === s.world.bunker.sealed);
    const own = s.bots.filter(
      (b) => b.hp > 0 && !b.raider && Math.hypot(b.x - 80, b.z - 93) < 24,
    );
    const tracks = own.map((b) => ({
      inside: indoors(b.x, b.z),
      crossed: 0,
      walked: 0,
      at: [b.x, b.z],
      rest: 0,
      stuck: 0,
    }));
    let locked = 0;
    for (let i = 0; i < 60 * 180; i++) {
      // A rival may find the player, and a lost raid stops everybody.
      s.p.hp = 100;
      debugGame.step(1 / 60);
      own.forEach((b, k) => {
        if (b.hp <= 0) return;
        const t = tracks[k],
          { x, z } = b.root.position;
        if (indoors(x, z) !== t.inside) {
          t.inside = !t.inside;
          t.crossed++;
        }
        const d = Math.hypot(x - t.at[0], z - t.at[1]);
        if (d > 0.1) {
          t.walked += d;
          t.at = [x, z];
          t.rest = 0;
        } else if (b.path.length) t.stuck = Math.max(t.stuck, ++t.rest);
        if (x > sealed.x0 && x < sealed.x1 && z > sealed.z0 + 0.2) locked++;
      });
    }
    return { mode: debugGame.state.mode, count: own.length, locked, tracks: tracks.map(({ crossed, walked, stuck }) => ({ crossed, walked: Math.round(walked), stuck })) };
  });
  console.log("Guards", JSON.stringify(guards));
  assert.equal(guards.mode, "play");
  assert.equal(guards.count, 5);
  assert.equal(guards.locked, 0);
  assert.ok(guards.tracks.every((t) => t.stuck < 90));
  assert.ok(guards.tracks.some((t) => t.crossed > 0));

  const place = (x, z, yaw, y = 0) =>
    page.evaluate(
      ([x, z, yaw, y]) => {
        const s = debugGame.state;
        for (const b of s.bots) b.root.position.y = b.hp = 0;
        // What the fallen dropped comes before the card reader.
        for (const c of s.world.containers) if (c.ground) c.loot = [];
        s.p.hp = 100;
        s.pos.set(x, y, z);
        s.velocity.set(0, 0, 0);
        debugGame.look(yaw, 0);
      },
      [x, z, yaw, y],
    );
  // Hold W for some seconds of the simulation.
  async function walk(seconds) {
    await page.keyboard.down("KeyW");
    const out = await page.evaluate((n) => {
      const s = debugGame.state;
      let low = 99, high = -99;
      for (let i = 0; i < n; i++) {
        debugGame.step(1 / 60);
        low = Math.min(low, s.pos.y);
        high = Math.max(high, s.pos.y);
      }
      return { x: s.pos.x, z: s.pos.z, low, high };
    }, Math.round(seconds * 60));
    await page.keyboard.up("KeyW");
    return out;
  }
  const doors = { A: 90, B: 80, C: 70 };
  for (const [sealed, at] of Object.entries(doors)) {
    await page.evaluate((id) => {
      const { bunker } = debugGame.state.world;
      bunker.sealed = id;
      bunker.reader = bunker.readerAt(id);
      bunker.doors.seal(id);
    }, sealed);
    for (const [id, x] of Object.entries(doors)) {
      await place(x, 99.3, Math.PI);
      const end = await walk(1.6);
      assert.equal(end.z > 102, id !== sealed, sealed + id + JSON.stringify(end));
    }
    await place(at, 100.2, Math.PI);
    await page.evaluate(() => debugGame.step(1 / 60));
    await page.waitForFunction(() =>
      document.querySelector("#action").textContent.includes("Keycard"),
    );
    await page.keyboard.press("KeyE");
    assert.deepEqual(
      await page.evaluate(() => {
        const s = debugGame.state;
        return [s.mode, s.world.bunker.doors.isShut(s.world.bunker.sealed)];
      }),
      ["play", true],
    );
    // The camera stays out of every wall, and with it out of the locked room.
    const views = await page.evaluate(async () => {
      const { navigation } = await import("/navigation.js");
      const { rooms } = await import("/bunkerPlan.js");
      const s = debugGame.state,
        nav = navigation(s.world.walls),
        room = rooms.find((r) => r.id === s.world.bunker.sealed),
        near = s.camera.near,
        solid = s.world.walls.filter((w) => Math.hypot(w.x - 80, w.z - 97) < 40);
      const bad = [];
      let count = 0;
      const corner = s.camera.position.clone();
      for (const shoulder of [1, -1]) {
        s.stance.shoulder = shoulder;
        for (let x = 66.7; x < 94; x += 0.5)
          for (let z = 85; z < 108; z += 0.5) {
            if (!nav.open(x, z)) continue;
            if (x > room.x0 && x < room.x1 && z > room.z0 - 0.3) continue;
            s.pos.set(x, 0, z);
            for (let k = 0; k < 12; k++)
              for (const pitch of [-0.7, 0, 0.6]) {
                debugGame.look((k * Math.PI) / 6, pitch);
                count++;
                const h = near * Math.tan((s.camera.fov * Math.PI) / 360);
                for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
                  corner.set(u * h * s.camera.aspect, v * h, -near).applyMatrix4(s.camera.matrixWorld);
                  if (
                    corner.y < 0.05 ||
                    (corner.z > room.z0 && corner.x > room.x0 && corner.x < room.x1) ||
                    solid.some(
                      (w) =>
                        corner.y > w.y && corner.y < w.h &&
                        !w.angle &&
                        Math.abs(corner.x - w.x) < w.w / 2 &&
                        Math.abs(corner.z - w.z) < w.d / 2,
                    )
                  ) {
                    bad.push([x, z, k, pitch, shoulder, ...corner.toArray().map((n) => +n.toFixed(2))]);
                    break;
                  }
                }
              }
          }
      }
      s.stance.shoulder = 1;
      return { count, bad: bad.length, first: bad.slice(0, 6) };
    });
    console.log("Camera", sealed, JSON.stringify(views));
    assert.equal(views.bad, 0);
  }
  // A card opens the locked room after the alarm, and the backup runs in.
  for (const [k, sealed] of Object.keys(doors).entries()) {
    await page.evaluate((id) => {
      const s = debugGame.state;
      do s.world.arrange(s.insertion, s.way);
      while (s.world.bunker.sealed !== id);
      s.cardLock.phase = "locked";
      for (const b of s.bots) if (b.start) b.root.position.set(b.start[0], 0, b.start[1]);
      s.p.bag.splice(0, 99, ...(id === "C" ? [] : ["keycard"]));
      s.p.pockets.splice(0, 99, ...(id === "C" ? ["keycard"] : []));
    }, sealed);
    await place(doors[sealed], 100.2, Math.PI);
    await page.evaluate(() => debugGame.step(1 / 60));
    await page.waitForFunction(() =>
      document.querySelector("#action").textContent.includes("Use keycard"),
    );
    await page.keyboard.press("KeyE");
    const run = await page.evaluate(() => {
      const s = debugGame.state,
        team = s.bots.filter((b) => b.start),
        { bunker, containers } = s.world;
      const before = [s.cardLock.phase, s.p.bag.length + s.p.pockets.length, team.filter((b) => b.hp > 0).length, containers.length];
      const far = team.map((b) => Math.hypot(b.root.position.x - s.pos.x, b.root.position.z - s.pos.z));
      const arrive = team.map(() => 0);
      let opened = 0;
      for (let i = 1; i <= 60 * 40; i++) {
        s.p.hp = 100;
        for (const b of s.bots) b.wait = 999;
        debugGame.step(1 / 60);
        team.forEach((b, j) => {
          if (!arrive[j] && b.hp > 0 && !b.route) arrive[j] = i / 60;
        });
        if (!opened && !bunker.doors.isShut(bunker.sealed)) opened = i / 60;
      }
      const vault = containers.filter((c) => c.type === "vault");
      return { before, far, arrive, opened, phase: debugGame.state.cardLock.phase, joined: containers.length - before[3], vault: vault.map((c) => c.loot), mode: debugGame.state.mode };
    });
    console.log("Alarm", sealed, JSON.stringify(run));
    assert.deepEqual(run.before.slice(0, 3), ["opening", 0, 5]);
    assert.ok(run.far.every((d) => d > 25));
    assert.ok(run.arrive.every((t) => t > 5 && t < 25));
    assert.ok(Math.abs(run.opened - 20) < 1);
    assert.equal(run.joined, 2);
    assert.ok(run.vault[0].includes("militaryCrate"));
    await page.evaluate(() => {
      for (const b of debugGame.state.bots) if (b.start) b.route = null;
    });
    await place(doors[sealed], 99.3, Math.PI);
    const end = await walk(1);
    assert.ok(end.z > 102, JSON.stringify(end));
    await page.evaluate(() => debugGame.step(1 / 60));
    assert.equal(await page.evaluate(() => debugGame.state.near?.type), "vault");
    if (!k && process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  }
  // Up the bank, over the grass roof and down the other side.
  await place(62.6, 93, Math.PI / 2, 4.6);
  const roof = await walk(7);
  console.log("Roof", JSON.stringify(roof));
  assert.ok(roof.x > 90 && roof.low > 4.55);
  // In through the front, and in through the service exit.
  await place(80, 80, Math.PI);
  const front = await walk(2.6);
  assert.ok(front.z > 88 && front.high < 0.1, JSON.stringify(front));
  await place(106, 99, -Math.PI / 2);
  const service = await walk(6);
  assert.ok(service.x < 90 && service.high < 0.1, JSON.stringify(service));
  assert.deepEqual(errors, []);
  console.log("Bunker check passed");
} finally {
  await browser.close();
}
