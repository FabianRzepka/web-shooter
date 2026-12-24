import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { start, exits, itemInfo, items, ammoPool, magazines } from "../src/rules.js";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.stack);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 200));
  });
  const snap = async (name) => {
    if (!process.argv.includes("--preview")) return;
    await page.waitForTimeout(600);
    const path = join(tmpdir(), "outpost-" + name + ".jpg");
    await page.screenshot({ path, quality: 84 });
    console.log(path);
  };
  const key = (k) => page.keyboard.press(k);
  const run = (fn) => page.evaluate(fn);
  const click = (sel) => page.locator(sel).evaluate((el) => el.click());
  await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
  await page.waitForFunction(
    () => window.debugGame && !document.querySelector("#deploy").disabled,
  );
  await page.evaluate((price) => {
    // The key goes on sale at level 32.
    debugGame.state.account.xp = 40000;
    debugGame.state.account.credits = price;
  }, itemInfo("goldKey").price);
  await click("#shop");
  await click('[data-category="Valuables"]');
  await click('[data-id="goldKey"]');
  await click("[data-tab=stash]");
  await click('.lootList [data-item="goldKey"]');
  await key("Tab");
  for (const id of ["start", "outpost", "deploy"]) await click("#" + id);
  await page.waitForFunction(() => debugGame.state.mode === "play");
  const info = await run(() => {
    const { p, account, pos, world, bots } = debugGame.state;
    for (const b of bots) b.wait = 999;
    return [
      p.bag,
      account.credits,
      pos.x,
      pos.z,
      world.containers.length,
      bots.filter((b) => b.hp > 0).length,
    ];
  });
  console.log("Deployment", info);
  assert.deepEqual(info, [["goldKey"], 0, start.x, start.z, 41, 12]);
  // Check real interaction prompts at unobstructed approaches to every cache.
  const blocked = await run(() => {
    const { pos, world, bots } = debugGame.state,
      spawn = pos.clone();
    const solid = world.walls.filter((w) => w.y < 1.91 && w.h > 0);
    const clear = (x, z, r) =>
      !solid.some(
        (w) =>
          Math.abs(x - w.x) < w.w / 2 + r && Math.abs(z - w.z) < w.d / 2 + r,
      );
    const failures = bots
      .filter((b) => !clear(b.x, b.z, 0.41))
      .map((b) => ["bot", b.x, b.z]);
    for (const c of world.containers) {
      let interact = false;
      for (let j = 0; j < 8 && !interact; j++) {
        const a = (j * Math.PI) / 4,
          x = c.x + Math.sin(a) * 1.5,
          z = c.z + Math.cos(a) * 1.5;
        if (!clear(x, z, 0.33)) continue;
        pos.set(x, 0, z);
        debugGame.step(1 / 60);
        interact = debugGame.state.near === c;
      }
      if (!interact) failures.push([c.type, c.x, c.z]);
    }
    pos.copy(spawn);
    for (const b of bots) b.wait = 999;
    debugGame.step(1 / 60);
    return failures;
  });
  assert.deepEqual(blocked, []);
  await snap("start");
  await run(() => {
    debugGame.state.pos.set(0, 0, 49);
    debugGame.look(-0.15, -0.05);
  });
  await snap("open-road");
  await run(() => {
    debugGame.state.pos.set(0, 0, 64);
    debugGame.look(0, -0.115);
    debugGame.step(1 / 60);
  });
  await key("m");
  await page.waitForSelector("#chart");
  await snap("chart");
  await key("m");
  await run(() => {
    window.walk = (code, n) => {
      const event = (type) =>
        window.dispatchEvent(new KeyboardEvent(type, { code }));
      event("keydown");
      for (let j = 0; j < n; j++) debugGame.step(1 / 60);
      event("keyup");
      debugGame.state.velocity.set(0, 0, 0);
    };
    const s = debugGame.state;
    s.pos.set(79, 0, -9);
    debugGame.look(Math.PI / 2, 0.02);
  });
  await snap("tunnel");
  const climb = await run(async () => {
    const { elevation } = await import("/terrain.js");
    const { pos, jump, velocity } = debugGame.state;
    pos.set(0, 0, 64);
    debugGame.look(Math.PI, 0);
    let high = 0;
    for (const code of ["KeyW", "KeyS"]) {
      window.dispatchEvent(new KeyboardEvent("keydown", { code }));
      for (let i = 0; i < 250; i++) {
        debugGame.step(1 / 60);
        high = Math.max(high, pos.y);
        if (!jump.grounded || Math.abs(pos.y - elevation(pos.x, pos.z)) > 0.001)
          throw new Error("Lost ground contact at " + pos.toArray());
      }
      window.dispatchEvent(new KeyboardEvent("keyup", { code }));
      velocity.set(0, 0, 0);
    }
    return [high, pos.y];
  });
  assert.ok(climb[0] > 5 && climb[1] === 0, "Walk up and down the cottage hill");
  const freight = await run(() => {
    const { pos } = debugGame.state;
    pos.set(-47, 0, -36);
    debugGame.look(Math.PI / 2, 0);
    walk("KeyW", 160);
    const west = pos.x;
    pos.set(44, 0, -24);
    debugGame.look(0, 0);
    walk("KeyW", 160);
    return [west, pos.z];
  });
  assert.ok(freight[0] > -38 && freight[1] < -33, "Walk through both freight tunnels");
  for (const { x, z } of exits) {
    const tunnel = await page.evaluate(
      ({ x, z }) => {
        const s = debugGame.state,
          side = Math.sign(x);
        s.pos.set(side * 83, 0, z);
        debugGame.look((side * Math.PI) / 2, -0.1);
        walk("KeyW", 266);
        const result = [s.pos.x, s.p.escape];
        walk("KeyS", 300);
        return [...result, s.p.escape, s.pos.x];
      },
      { x, z },
    );
    console.log("Tunnel", tunnel);
    assert.ok(
      Math.abs(tunnel[0] - x) < 1 &&
        tunnel[1] > 0 &&
        tunnel[2] === 0 &&
        Math.abs(tunnel[3]) < 88,
    );
  }
  await run(() => {
    debugGame.state.pos.set(-51.5, 0, -60.5);
    debugGame.look(-0.15, 0.08);
  });
  await snap("gate");
  const entrances = await run(() => {
    const { pos } = debugGame.state;
    const points = [];
    for (const [x, z, yaw] of [
      [-53, -63, 0],
      [-21, -80, -Math.PI / 2],
      [-85, -76, Math.PI / 2],
      [-65, -63, 0],
    ]) {
      pos.set(x, 0, z);
      debugGame.look(yaw, 0);
      walk("KeyW", 145);
      points.push(pos.toArray());
    }
    return points;
  });
  console.log("Base entrances", entrances);
  assert.ok(
    entrances[0][2] < -70 &&
      entrances[1][0] < -27 &&
      entrances[2][0] > -79 &&
      entrances[3][2] > -69,
  );
  await run(() => {
    debugGame.state.pos.set(-46, 0, -80);
    debugGame.look(-1.01, 0.09);
  });
  await snap("camp");
  await run(() => {
    debugGame.state.pos.set(-43, 0, -9);
    debugGame.look(-0.94, -0.1);
  });
  await snap("humvee");
  await run(() => {
    debugGame.state.pos.set(-57, 0, -62.2);
    debugGame.look(0, -0.12);
    debugGame.step(1 / 60);
  });
  assert.equal(await run(() => debugGame.state.near?.type), "trunk");
  await snap("vehicle");
  await key("e");
  // Multi-cell items occupy a single tile in the 6 x 2 trunk.
  assert.deepEqual(await page.locator(".lootList").evaluate((grid) => {
    const css = getComputedStyle(grid);
    return [css.gridTemplateColumns.split(" ").length, css.gridTemplateRows.split(" ").length];
  }), [6, 2]);
  await key("Tab");
  await run(() => {
    const s = debugGame.state;
    s.pos.set(-53, 0, -76);
    debugGame.look(0, 0.12);
  });
  await snap("barracks");
  const upper = await run(() => {
    walk("KeyW", 355);
    const s = debugGame.state;
    return s.pos.toArray();
  });
  console.log("Landing", upper);
  assert.equal(upper[1], 3.6);
  await run(() => {
    walk("KeyD", 54);
    debugGame.look(0, -0.3);
    debugGame.step(1 / 60);
  });
  console.log(
    await run(() => [
      debugGame.state.pos.toArray(),
      debugGame.state.near?.type,
    ]),
  );
  assert.equal(await run(() => debugGame.state.near?.type), "safe");
  await snap("safe");
  await run(() => debugGame.state.p.bag.pop());
  await key("e");
  assert.equal(await run(() => debugGame.state.mode), "play");
  await run(() => debugGame.state.p.bag.push("goldKey"));
  await key("e");
  await snap("lock");
  await key("Enter");
  assert.deepEqual(
    await run(() => [debugGame.state.mode, debugGame.state.p.bag]),
    ["lock", ["goldKey"]],
  );
  await key("Escape");
  await key("e");
  const diffs = await run(() => {
    const { teeth, target } = debugGame.state.puzzle;
    return teeth.map((n, i) => (target[i] - n + 5) % 5);
  });
  for (const diff of diffs) {
    for (let i = 0; i < diff; i++) await key("ArrowUp");
    await key("ArrowRight");
  }
  await key("Enter");
  const alarm = await run(() => {
    const s = debugGame.state;
    return [s.safe.phase, s.p.bag, s.bots.filter((b) => b.hp > 0).length];
  });
  assert.deepEqual(alarm, ["opening", [], 15]);
  await snap("alarm");
  const report = await run(() => {
    const s = debugGame.state,
      bots = s.bots.filter((b) => b.route);
    for (let j = 0; j < 1100; j++) {
      for (const b of s.bots) b.wait = 999;
      debugGame.step(1 / 60);
    }
    return [
      s.safe.phase,
      s.safe.loot.length,
      bots.map((b) => [
        b.routeIndex,
        b.route.length,
        b.root.position.toArray(),
      ]),
    ];
  });
  console.log("Reinforcements", JSON.stringify(report));
  assert.deepEqual(report.slice(0, 2), ["opening", 0]);
  assert.ok(report[2].every(([i, n, xyz]) => i === n && xyz[1] === 3.6));
  // Let one guard fire before resuming the controlled looting scenario.
  assert.ok(
    await run(() => {
      const guard = debugGame.state.bots.find((b) => b.route && b.engaged > 0);
      if (!guard) return false;
      guard.wait = 0;
      debugGame.step(1 / 60);
      return debugGame.state.shots.some((shot) => shot.enemy);
    }),
  );
  await run(() => {
    for (let j = 0; j < 800; j++) {
      for (const b of debugGame.state.bots) b.wait = 999;
      debugGame.step(1 / 60);
    }
  });
  await key("e");
  // The vault reveals its contents over time, just like supply crates.
  await page.waitForFunction(() => {
    const { mode, safe, world } = debugGame.state;
    return mode === "bag" && safe.phase === "open" && !safe.hidden?.length &&
      world.vault.door.rotation.y < -1.8;
  });
  assert.equal(
    await page.locator('.lootList [data-item="bullion"]').count(),
    2,
  );
  await click('[data-act="all"]');
  await key("Tab");
  const downstairs = await run(() => {
    walk("KeyA", 54);
    walk("KeyS", 290);
    return debugGame.state.pos.toArray();
  });
  console.log("Downstairs", downstairs);
  assert.ok(downstairs[1] === 0 && downstairs[2] > -82);
  await page.evaluate(({ x, z }) => {
    const s = debugGame.state;
    s.pos.set(x, 0, z);
    for (let j = 0; j < 242; j++) debugGame.step(1 / 60);
  }, exits[0]);
  assert.equal(
    await run(
      () =>
        debugGame.state.account.stash.filter((id) => id === "bullion").length,
    ),
    2,
  );
  await click('[data-act="home"]');
  await click("#storage");
  await click('[data-act="sell"]');
  assert.equal(
    await run(() => debugGame.state.account.credits),
    2 * items.bullion.value + items.core.value,
  );
  await key("Tab");
  for (const id of ["start", "outpost", "deploy"]) await click("#" + id);
  await page.waitForFunction(
    () =>
      debugGame.state.mode === "play" &&
      document.querySelector("#safeMarker").hidden,
  );
  assert.deepEqual(
    await run(() => {
      const { safe, bots, world, pos } = debugGame.state;
      const active = bots.filter((b) => b.hp > 0);
      return [
        safe.phase,
        safe.remaining,
        safe.loot.length,
        world.vault.door.rotation.y,
        active.length,
        active.every((b) => b.root.position.distanceTo(pos) > 22),
      ];
    }),
    ["locked", 0, 0, 0, 12, true],
  );
  await key("m");
  assert.ok(!(await page.locator(".mapLegend").innerText()).includes("safe"));
  await key("Escape");
  for (const side of [-1, 1]) {
    const result = await page.evaluate((side) => {
      const s = debugGame.state;
      s.pos.set(0, 0, 64);
      debugGame.look(0, -0.09);
      walk("KeyS", 311);
      walk(side === 1 ? "KeyD" : "KeyA", 513);
      walk("KeyW", 101);
      return [
        s.pos.toArray(),
        debugGame.state.near?.type,
        debugGame.state.near?.loot,
        s.p.hp,
      ];
    }, side);
    console.log("Cabin", result);
    assert.equal(result[1], "cabin");
    assert.equal(result[2][1], magazines[ammoPool(items[result[2][0]].gun)]);
    assert.equal(result[3], 100);
    await run(() => {
      const s = debugGame.state;
      s.pos.z = 87;
      debugGame.look(0, 0.02);
    });
    await snap("cabin");
  }
  await page.evaluate(({ x, z }) => {
    const s = debugGame.state;
    s.pos.set(x, 0, z);
    for (let i = 0; i < 242; i++) debugGame.step(1 / 60);
  }, exits[1]);
  assert.equal(await run(() => debugGame.state.mode), "end");
  assert.match(await page.locator("#modal h2").innerText(), /Extracted/i);
  assert.deepEqual(errors, []);
  console.log("Sector check passed");
} finally {
  await browser.close();
}
