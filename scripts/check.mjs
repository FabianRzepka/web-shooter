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
    if (m.type() === "error") console.log(m.text().slice(0, 400));
  });
  const run = (fn) => page.evaluate(fn);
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
  await click('[data-mode="gun"]');
  await page.selectOption("#optic","reflex");
  await snap("model");
  await click("#backMenu");
  assert.equal(await run(() => debugGame.state.p.index), 3);
  for (const id of ["start", "outpost", "deploy"]) await click("#" + id);
  await page.waitForTimeout(500);
  await run(() => {
    const s = debugGame.state;
    s.pos.set(2, 0, 29);
    debugGame.step(0.016);
  });
  await page.keyboard.press("e");
  await snap("chest");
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
  await page.locator('.carry[data-slot=primary]').hover();
  await page.waitForSelector("#weaponStats:not([hidden])");
  await snap("ui");
  const rifle=page.locator('.mount[data-owner="0"][data-slot=optic]');
  const pistol=page.locator('.mount[data-owner="1"][data-slot=optic]');
  await rifle.dragTo(pistol);
  assert.equal(await run(()=>debugGame.state.p.mods[1].optic),"reflex");
  assert.equal(await run(()=>debugGame.state.p.index),0);
  await pistol.dragTo(rifle);
  assert.equal(await run(()=>debugGame.state.p.mods[0].optic),"reflex");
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
  await snap("fall");
  await page.keyboard.press("v");
  await page.keyboard.press("c");
  await run(()=>{debugGame.look(0,0);document.querySelector("#game").dispatchEvent(new MouseEvent("mousedown",{button:2}));});
  await page.waitForFunction(()=>debugGame.state.stance.shoulder<-.95 && debugGame.state.stance.crouch>.95);
  await snap("stance");
  await run(()=>{
    document.querySelector("#game").dispatchEvent(new MouseEvent("mousedown",{button:0}));
    window.dispatchEvent(new MouseEvent("mouseup",{button:0}));
  });
  assert.equal(await run(()=>debugGame.state.p.ammo[0]),28);
  await run(()=>{debugGame.state.p.mods[0].optic="scope";});
  await page.waitForSelector("#lens.compact:not([hidden])");
  await snap("scope");
  await run(()=>{debugGame.state.p.mods[0].optic="reflex";});
  await run(()=>window.dispatchEvent(new MouseEvent("mouseup",{button:2})));
  await page.keyboard.press("c");
  await run(() => {
    const s = debugGame.state;
    s.pos.set(7, 0, -36);
    s.p.escape = 3.999;
    debugGame.step(0.02);
  });
  await page.reload();
  await page.waitForFunction(() => window.debugGame);
  assert.equal(await run(() => debugGame.state.p.sidearm), 1);
  await click("#storage");
  await page
    .locator(".carry[data-slot=primary]")
    .dragTo(page.locator('.lootList [data-cell="6"]'));
  assert.equal(await run(() => debugGame.state.p.primary), null);
  await snap("stash");
  await page.reload();await page.waitForFunction(()=>window.debugGame);await click("#storage");
  await click('.lootList [data-item^="spark"]');
  assert.deepEqual(await run(()=>debugGame.state.p.mods[0]),{optic:"reflex",grip:"grip",muzzle:"silencer"});
  await page.goto(pathToFileURL(process.cwd() + "/dist/index.html").href);
  await page.waitForTimeout(800);
  await click("#storage");
  await page.waitForSelector(".carry");
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
