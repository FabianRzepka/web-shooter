import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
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
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack?.slice(0, 600));
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text().slice(0, 400));
      if (m.text().includes("THREE.")) errors.push(m.text().slice(0, 300));
    }
  });
  const run = (fn) => page.evaluate(fn);
  const trackDrag = () =>
    run(() => {
      const grid = () =>
        [
          ...document.querySelectorAll(
            ".lootList [data-cell],.bagGrid [data-cell]",
          ),
        ].map((el) => {
          const r = el.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        });
      let before;
      window.dragShifts = [];
      document.addEventListener("dragstart", () => (before = grid()), true);
      document.addEventListener("dragstart", () => {
        window.dragShifts.push(
          JSON.stringify(before) !== JSON.stringify(grid()),
        );
      });
    });
  const snap = async (key) => {
    await page.waitForTimeout(380);
    await page.screenshot({ path: "previews/" + key + ".jpg", quality: 91 });
  };
  const click = (sel) => page.locator(sel).evaluate((el) => el.click());
  page.setDefaultTimeout(15000);
  await page.goto("http://127.0.0.1:3000");
  await page.waitForFunction(
    () => window.debugGame && !document.querySelector("#deploy").disabled,
  );
  await snap("menu");
  await click("#debug");
  await page.selectOption("#weaponView", "4");
  for (const slot of ["helmet", "pack", "vest"])
    await click("[data-wear=" + slot + "]");
  await run(() => {
    const el = document.querySelector("#zoomView");
    el.value = 1.65;
    el.dispatchEvent(new Event("input"));
  });
  await page.mouse.move(850, 170);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(850, 470);
  await page.mouse.up({ button: "right" });
  await snap("gear");
  await page.mouse.down();
  await page.mouse.move(605, 470);
  await page.mouse.up();
  await snap("back");
  for (const slot of ["helmet", "pack", "vest"])
    await click("[data-wear=" + slot + "]");
  await snap("hood");
  await page.mouse.down();
  await page.mouse.move(850, 470);
  await page.mouse.up();
  await snap("operator");
  await click("#resetView");
  await click('[data-mode="gun"]');
  await page.selectOption("#optic", "reflex");
  await snap("model");
  await page.selectOption("#grip", "grip");
  await page.selectOption("#muzzle", "silencer");
  await snap("equipped");
  for (const [index, key] of [
    [3, "ak"],
    [2, "ridge"],
    [1, "kite"],
  ]) {
    await page.selectOption("#weaponView", String(index));
    await snap(key);
  }
  await click("#backMenu");
  assert.equal(await run(() => debugGame.state.p.index), 1);
  const before = await run(() => JSON.stringify(debugGame.state.account));
  await click("#training");
  await page.waitForFunction(
    () => debugGame.state.practice && !debugGame.state.fx.swap,
  );
  await snap("range");
  await page.keyboard.press("t");
  await run(() => {
    debugGame.look(0, 0);
    document
      .querySelector("#game")
      .dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
  });
  await page.waitForFunction(() => debugGame.state.p.ammo[0] <= 25);
  await run(() =>
    window.dispatchEvent(new MouseEvent("mouseup", { button: 0 })),
  );
  assert.ok(
    await run(() => {
      const r = document.querySelector("#reticle").getBoundingClientRect();
      const s = debugGame.state;
      return (
        s.camera.rotation.x > s.pitch + 0.004 &&
        Math.abs(r.y + r.height / 2 - innerHeight / 2) < 1 &&
        Math.abs(r.x + r.width / 2 - innerWidth / 2) < 1
      );
    }),
  );
  await page.waitForFunction(() => debugGame.state.fx.rise < 0.0001);
  assert.ok(
    await run(() => parseInt(document.querySelector("#score").textContent) > 0),
  );
  await page.keyboard.press("r");
  await page.waitForSelector("#ammoArc.loading #loadFill");
  await snap("range-reload");
  await page.waitForFunction(() => debugGame.state.p.ammo[0] === 30);
  for (const [key, n] of [
    ["3", 12],
    ["4", 1],
    ["2", 30],
    ["1", 30],
  ]) {
    await page.keyboard.press(key);
    assert.ok(
      await run(
        () => debugGame.state.actor.guns[debugGame.state.p.index]?.root.visible,
      ),
    );
    await page.waitForFunction(
      (cap) => document.querySelectorAll("#rounds i.lit").length === cap,
      n,
    );
  }
  await page.keyboard.press("x");
  await page.keyboard.press("Escape");
  await click('[data-act="leaveRange"]');
  assert.equal(
    await run(() => JSON.stringify(debugGame.state.account)),
    before,
  );
  for (const id of ["start", "outpost", "deploy"]) await click("#" + id);
  await page.waitForTimeout(500);
  assert.deepEqual(
    await run(() => {
      const { p } = debugGame.state;
      return [p.index, p.primary, p.ammo[1], p.reserve[1]];
    }),
    [1, null, 12, 0],
  );
  await run(() => {
    const s = debugGame.state;
    for (const b of s.bots) b.wait = 12;
    s.pos.set(43, 0, -12);
    debugGame.look(0.27, 0.18);
  });
  await snap("waterworks");
  await run(() => {
    debugGame.state.pos.set(-48, 0, -28);
    debugGame.look(0.05, 0.02);
  });
  await snap("clinic");
  await run(() => {
    const s = debugGame.state;
    debugGame.look(0, -0.115);
    s.pos.set(2, 0, 29);
    debugGame.step(0.016);
  });
  await page.keyboard.press("e");
  await snap("chest");
  await trackDrag();
  assert.deepEqual(await run(() => debugGame.state.near.loot.slice(0, 2)), [
    "pulse",
    "med",
  ]);
  // Exercise all attachment, body armor and reload paths with a deterministic test case.
  await page.keyboard.press("Tab");
  await run(() => {
    debugGame.state.near.loot = [
      "pack",
      "helmet",
      "vest",
      "reflex",
      "grip",
      "silencer",
      "energy",
      "gear",
      "med",
      "spark",
      "energy",
      "pulse",
    ];
  });
  await page.keyboard.press("e");
  await page
    .locator(".lootList [data-item=med]")
    .dragTo(page.locator("[data-quick=med]"));
  assert.equal(await run(() => debugGame.state.p.med), 1);
  await page
    .locator(".lootList [data-item=spark]")
    .dragTo(page.locator(".carry[data-slot=primary]"));
  await click("[data-act=all]");

  assert.equal(await run(() => debugGame.state.p.primary), 0);
  assert.equal(await run(() => debugGame.state.p.sidearm), 1);
  await page.locator(".carry[data-slot=primary]").hover();
  await page.waitForSelector("#weaponStats:not([hidden])");
  await snap("ui");
  const rifle = page.locator('.mount[data-owner="0"][data-slot=optic]');
  const pistol = page.locator('.mount[data-owner="1"][data-slot=optic]');
  await rifle.dragTo(pistol);
  assert.equal(await run(() => debugGame.state.p.mods[1].optic), "reflex");
  assert.equal(await run(() => debugGame.state.p.index), 0);
  await pistol.dragTo(rifle);
  assert.equal(await run(() => debugGame.state.p.mods[0].optic), "reflex");
  await page.keyboard.press("Tab");
  await page.keyboard.press("2");
  assert.equal(await run(() => debugGame.state.p.index), 1);
  await page.keyboard.press("1");
  await page.waitForTimeout(900);
  await snap("game");
  await run(() => {
    debugGame.step(0.1);
    debugGame.step(0.1);
    debugGame.step(0.1);
    document
      .querySelector("#game")
      .dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
    window.dispatchEvent(new MouseEvent("mouseup", { button: 0 }));
    requestAnimationFrame(() => (window.sawFlash = debugGame.state.flashing));
  });
  assert.equal(await run(() => debugGame.state.p.ammo[0]), 29);
  await page.waitForFunction(() => window.sawFlash);
  await run(() => {
    const s = debugGame.state,
      b = s.bots[0],
      q = b.root.position;
    q.set(2, 0, 25);
    s.shots.push({
      position: q.clone().add({ x: 0, y: 1, z: 0.75 }),
      velocity: q.clone().set(0, 0, -80),
      fall: 0,
      range: 5,
      power: 200,
    });
    debugGame.step(0.016);
    for (let i = 0; i < 80; i++) debugGame.step(1 / 60);
  });
  console.log(
    await run(() => {
      const b = debugGame.state.bots[0];
      return [b.cache.visible, b.rig.head.matrixWorld.elements.slice(12)];
    }),
  );
  assert.ok(
    await run(() => {
      const b = debugGame.state.bots[0];
      return (
        b.cache.visible &&
        b.rig.head.matrixWorld.elements[13] < 1 &&
        b.rig.head.matrixWorld.elements[13] > 0
      );
    }),
  );
  assert.equal(await run(() => debugGame.state.p.xp), 100);
  await snap("fall");
  const broken = await run(() => {
    const state = debugGame.state,
      b = state.bots[1],
      q = b.root.position;
    q.set(1, 0, 23);
    b.wait = 10;
    state.shots.push({
      position: q.clone().add({ x: 0, y: 1.62, z: 0.7 }),
      velocity: q.clone().set(0, 0, -120),
      power: 30,
      fall: 0,
      range: 4,
    });
    debugGame.step(0.01);
    return [
      b.hp,
      b.loose.visible,
      !!b.worn.helmet,
      document.querySelector("#cracked").textContent,
    ];
  });
  assert.deepEqual(broken, [100, true, false, "HELMET BROKEN"]);
  await snap("break");
  await run(() => {
    debugGame.state.bots[1].wait = 20;
  });
  await page.keyboard.press("v");
  await page.keyboard.press("c");
  await run(() => {
    debugGame.look(0, 0);
    document
      .querySelector("#game")
      .dispatchEvent(new MouseEvent("mousedown", { button: 2 }));
  });
  await page.waitForFunction(
    () =>
      debugGame.state.stance.shoulder < -0.95 &&
      debugGame.state.stance.crouch > 0.95,
  );
  await snap("stance");
  await run(() => {
    document
      .querySelector("#game")
      .dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
    window.dispatchEvent(new MouseEvent("mouseup", { button: 0 }));
  });
  assert.equal(await run(() => debugGame.state.p.ammo[0]), 28);
  await run(() => {
    debugGame.state.p.mods[0].optic = "scope";
  });
  await page.waitForSelector("#lens.compact:not([hidden])");
  await snap("scope");
  await run(() => {
    debugGame.state.p.mods[0].optic = "reflex";
  });
  await run(() =>
    window.dispatchEvent(new MouseEvent("mouseup", { button: 2 })),
  );
  await page.keyboard.press("r");
  await page.waitForSelector("#ammoArc.loading #arcLabel");
  await snap("reload");
  await page.waitForFunction(() => debugGame.state.p.ammo[0] === 30);
  assert.equal(await run(() => debugGame.state.p.reserve[0]), 58);
  await page.keyboard.press("c");
  await run(() => {
    const s = debugGame.state;
    s.pos.set(7, 0, -36);
    s.p.escape = 3.999;
    debugGame.step(0.02);
  });
  assert.ok(
    await run(
      () => window.dragShifts.length >= 4 && !window.dragShifts.some(Boolean),
    ),
  );
  await page.reload();
  await page.waitForFunction(() => window.debugGame);
  assert.equal(await run(() => debugGame.state.p.sidearm), 1);
  await click("#storage");
  await trackDrag();
  await page
    .locator(".carry[data-slot=primary]")
    .dragTo(page.locator('.lootList [data-cell="6"]'));
  assert.equal(await run(() => debugGame.state.p.primary), null);
  await snap("stash");
  assert.ok(
    await run(
      () => window.dragShifts.length >= 1 && !window.dragShifts.some(Boolean),
    ),
  );
  assert.equal(await page.locator(".lootList .modDots u").count(), 3);
  await page
    .locator('.lootList [data-item^="spark"]')
    .click({ button: "right" });
  await page.waitForSelector("#partsMenu");
  await snap("attachments");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#partsMenu").count(), 0);
  await page.reload();
  await page.waitForFunction(() => window.debugGame);
  await click("#storage");
  await click('.lootList [data-item^="spark"]');
  assert.deepEqual(await run(() => debugGame.state.p.mods[0]), {
    optic: "reflex",
    grip: "grip",
    muzzle: "silencer",
  });
  await page.locator(".carry[data-slot=primary]").click({ button: "right" });
  await click('[data-part="grip"]');
  assert.deepEqual(await run(() => debugGame.state.p.bag), ["grip"]);
  await page
    .locator(".carry[data-slot=primary]")
    .dragTo(page.locator('.lootList [data-cell="6"]'));
  await page
    .locator('.lootList [data-item^="spark"]')
    .click({ button: "right" });
  await click('[data-part="all"]');
  assert.ok(
    await run(() =>
      ["spark", "reflex", "silencer"].every((id) =>
        debugGame.state.account.stash.includes(id),
      ),
    ),
  );
  await page.goto(pathToFileURL(process.cwd() + "/dist/index.html").href);
  await page.waitForTimeout(800);
  await click("#storage");
  await page.waitForSelector(".carry");
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
