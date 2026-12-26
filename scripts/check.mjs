import { killXP, xpRewards, plateHP, vestId } from "../src/rules.js";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const onePlateVest = vestId("lightVest", plateHP);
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
      // The inventory drags by pointer. Compare the tiles before and right after the start.
      document.addEventListener("pointerdown", () => (before = grid()), true);
      window.addEventListener("pointermove", () => {
        if (!before || !document.querySelector("#modal.dragging")) return;
        window.dragShifts.push(
          JSON.stringify(before) !== JSON.stringify(grid()),
        );
        before = null;
      });
    });
  const snap = async (key) => {
    await page.waitForTimeout(380);
    if (!process.argv.includes("--no-previews")) await page.screenshot({ path: "previews/" + key + ".jpg", quality: 91 });
  };
  const click = (sel) => page.locator(sel).evaluate((el) => el.click());
  page.setDefaultTimeout(15000);
  await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
  await page.waitForFunction(
    () => window.debugGame && !document.querySelector("#deploy").disabled,
    null,
    // A new browser compiles every shader first.
    { timeout: 60000 },
  );
  await snap("menu");
  const tab = () =>
    run(() => document.querySelector("[aria-current=page]").dataset.tab);
  assert.equal(await tab(), "play");
  for (const name of ["stash", "weapons", "shop", "operator", "stash", "shop"]) {
    await page.click("[data-tab=" + name + "]");
    assert.equal(await tab(), name);
    // Panels replace the mode buttons, dialogs open on top of them.
    const panel = ["weapons", "operator"].includes(name);
    assert.equal(await page.isVisible("#uniform"), panel);
    assert.equal(await page.isVisible("#start"), !panel);
    assert.equal(await page.isVisible("#modal"), !panel);
  }
  assert.equal(
    await page.textContent("[data-product=spark] button"),
    "Unlocks at level 7",
  );
  // A locked skin can be tried on, but not equipped, and leaves with the tab.
  await page.click("[data-tab=weapons]");
  await page.click("#lookList [data-gun='1']");
  await page.click('#lookTiles [value="Gold Prestige"]');
  assert.ok(await page.isDisabled("#lookEquip"));
  assert.match(await page.textContent("#lookState"), /Level 45 · 0 \/ 300 kills · 0 \/ 75 headshot kills/);
  await page.dblclick('#lookTiles [value="Gold Prestige"]');
  await run(() => (debugGame.state.account.kills.kite = 125));
  await page.click('#lookTiles [value="Matte Black"]');
  await page.click("#lookEquip");
  // Any attachment can be tried on. Buying it fits it at once.
  await page.click("#lookTabs [value=parts]");
  await page.click("#lookTiles [value=reflex]");
  assert.ok(await page.isVisible("#lookStats .gain"));
  // Every slot lists only its own parts.
  await page.click("#lookSlots [value=muzzle]");
  assert.equal(await page.locator("#lookTiles [value=reflex]").count(), 0);
  await page.click("#lookTiles [value=phantom]");
  assert.ok(await page.isDisabled("#lookEquip"));
  assert.match(await page.textContent("#lookState"), /Phantom suppressor at level 41/);
  await page.click("#lookTiles [value=phantom]");
  const funds = () => run(() => debugGame.state.account.credits);
  const rich = await funds();
  await page.click("#lookEquip");
  assert.ok((await funds()) < rich);
  assert.ok(await page.isHidden("#lookEquip"));
  assert.match(await page.textContent("#lookSlots [value=optic]"), /Red dot/);
  await page.click("#lookSlots [value=optic]");
  assert.match(await page.textContent("#lookTiles [value=reflex]"), /Fitted/);
  // The shop keeps its place and size in every category.
  await page.click("[data-tab=shop]");
  const shopBox = () => page.locator("#modal").boundingBox();
  const wide = await shopBox();
  await page.click("[data-category=Valuables]");
  assert.deepEqual(await shopBox(), wide);
  await page.click("[data-category=Weapons]");
  await page.click("[data-tab=operator]");
  await page.click("#lookList [data-part='Balaclava print']");
  await page.click("#lookTiles [value=Skull]");
  assert.ok(await page.isDisabled("#lookEquip"));
  // A black drawing on the dark mask gets a note but can be tried on.
  await page.click("#lookMore [data-ink=Black]");
  assert.match(await page.textContent("#lookMore"), /Hard to see on this mask/);
  await page.click("#lookMore [data-ink=Auto]");
  assert.doesNotMatch(await page.textContent("#lookMore"), /Hard to see/);
  // An outfit above the level can be copied, but its colors stay locked.
  await page.click("#lookList [data-part=Outfit]");
  await page.click("#lookTiles [value=Crimson]");
  assert.ok(await page.isDisabled("#lookEquip"));
  await page.click("#lookExtras [data-edit]");
  await page.click("#lookTiles [value=Olive]");
  assert.match(await page.textContent("#lookState"), /Slate, Wine, Smoke unlock at level 40/);
  assert.ok(await page.isDisabled("#lookEquip"));
  assert.ok(await page.isDisabled("#lookMore [data-slot='0']"));
  // Leaving the tab drops it. Open colors can be worn and kept as an outfit.
  await page.click("[data-tab=weapons]");
  await page.click("[data-tab=operator]");
  await page.click("#lookTabs [value=custom]");
  await page.click("#lookList [data-part=Shirt]");
  await page.click("#lookTiles [value=Olive]");
  await page.click("#lookMore [data-slot='0']");
  await page.click("#lookEquip");
  assert.deepEqual(
    await run(() => {
      const { account } = debugGame.state;
      const saved = JSON.parse(localStorage["outpost.profile.v1"]);
      account.kills = {};
      return [
        saved.skins[1].name,
        saved.uniform.Shirt,
        saved.uniform["Balaclava print"],
        saved.outfits[0].Shirt,
      ];
    }),
    ["Matte Black", "Olive", "Default", "Olive"],
  );
  // The level opens a timeline. It starts on the next unlock and links to it.
  await page.click("#career");
  assert.equal(await page.textContent(".tlPick h2"), "Combat knife");
  assert.match(await page.textContent(".tlState"), /Opens at level 2300 XP to go/);
  await page.keyboard.press("End");
  assert.equal(await page.textContent(".tlPick h2"), "Golden operator");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  assert.equal(await page.textContent(".tlPick h2"), "Gold Prestige");
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowRight");
  assert.equal(await page.textContent(".tlPick h2"), "Ace patch");
  await page.click(".tlPick button");
  assert.equal(await tab(), "operator");
  assert.equal(await page.textContent("#lookName"), "Ace");
  await page.click("#career");
  await page.click(".tlPick button");
  assert.equal(await tab(), "shop");
  await page.click("[data-tab=play]");
  await page.click("#career");
  await page.keyboard.press("Escape");
  assert.equal(await tab(), "play");
  await page.click("[data-tab=shop]");
  await page.keyboard.press("Escape");
  assert.equal(await tab(), "play");
  assert.ok(await page.isVisible("#start"));
  // Escape and the cross lead back through the windows, one at a time.
  for (const id of ["base", "shop", "stash"]) await page.click("[data-tab=" + id + "]");
  await click("#options");
  await page.keyboard.press("Escape");
  assert.equal(await tab(), "stash");
  await page.click("#closeWindow");
  assert.equal(await tab(), "shop");
  await page.keyboard.press("Escape");
  assert.equal(await tab(), "base");
  await page.click("#closeWindow");
  assert.equal(await tab(), "play");
  assert.ok(await page.isHidden("#closeWindow"));
  // Missions: hand in from the stash, take the reward and see it in the profile.
  assert.equal(await page.locator("#daily button").count(), 3);
  const kept = await run(() => {
    const { account } = debugGame.state;
    const { xp, credits, missions, skills, stash } = account;
    const copy = structuredClone({ xp, credits, missions, skills });
    account.missions.done = ["radioCheck", "clearSignal", "wayOut"];
    account.missions.taken = [];
    stash.push("coin", "coin", "coin");
    return copy;
  });
  await page.click("[data-tab=missions]");
  assert.equal(await tab(), "missions");
  assert.equal(await page.locator(".msNode").count(), 36);
  await page.click(".msFace[data-open=broker]");
  assert.equal(await page.textContent(".msDetail h2"), "Opening offer");
  // Items wait until the mission is taken.
  assert.equal(await page.locator(".msDetail [data-hand]").count(), 0);
  await page.click("[data-take]");
  await page.click("[data-hand]");
  await page.click("[data-collect]");
  await page.click("#levelUp").catch(() => {});
  await page.waitForFunction(
    () => !document.querySelector("#levelUp") || document.querySelector("#levelUp").click(),
  );
  assert.ok(
    await run(() => {
      const saved = JSON.parse(localStorage["outpost.profile.v1"]);
      return (
        saved.missions.done.includes("openingOffer") &&
        !saved.stash.includes("coin") &&
        saved.xp > 0
      );
    }),
  );
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".msNode").count(), 36);
  // Two places for story missions: take one and see it in the strip.
  assert.equal(await page.locator(".msNow .empty").count(), 2);
  await page.click(".msNode[data-mission=firstAid]");
  await page.click("[data-take]");
  await page.click(".msBack");
  assert.equal(await page.locator(".msNow .empty").count(), 1);
  assert.equal(await page.textContent(".msNow li b"), "First aid");
  // A swap takes spare parts and gives something rarer, once.
  await run(() => {
    const { account } = debugGame.state;
    account.swaps.offers = ["spareParts", "silver", "surgery"];
    account.stash.push("gear", "gear", "gear");
  });
  await page.click("[data-page=swaps]");
  assert.equal(await page.locator(".msSwaps article").count(), 3);
  await page.click("[data-swap=spareParts]");
  assert.equal(await page.locator(".msSwaps article.done").count(), 1);
  assert.ok(
    await run(() => {
      const { stash, swaps } = JSON.parse(localStorage["outpost.profile.v1"]);
      debugGame.state.account.stash.splice(0, Infinity, ...debugGame.state.account.stash.filter((id) => id !== "weaponParts"));
      return !stash.includes("gear") && stash.filter((id) => id === "weaponParts").length === 5 && swaps.done.length === 1;
    }),
  );
  await run(() => {
    window.caseBefore = JSON.stringify([debugGame.state.account.xp, debugGame.state.account.credits, debugGame.state.account.stash]);
    Object.assign(debugGame.state.account, { xp: 70000, credits: 3e6 });
    debugGame.state.account.stash.push("gear", "gear", "gear", "gear", "gear", "coin");
  });
  // A case from the shop lies in the stash. An item dropped on it goes in, and a
  // click opens its window.
  await page.click("[data-tab=stash]");
  await page.click("[data-act=toShelves]");
  await page.click("[data-case=parts]");
  await page.click("[data-tab=stash]");
  const stashed = (id) => page.locator(`.lootList [data-item="${id}"]`);
  await stashed("coin").first().dragTo(stashed("partsCase"));
  assert.deepEqual(await run(() => [...debugGame.state.account.cases.partsCase]), ["coin"]);
  await stashed("partsCase").click();
  await page.locator('.caseGrid [data-item="coin"]').dragTo(page.locator(".caseGrid .empty").nth(8));
  await page.locator('.caseGrid [data-item="coin"]').dragTo(page.locator(".lootList .empty").first());
  assert.equal(await page.locator(".caseGrid [data-item]").count(), 0);
  await stashed("coin").first().click({ modifiers: ["Control"] });
  assert.ok(await run(() => JSON.parse(localStorage["outpost.profile.v1"]).cases.partsCase.includes("coin")));
  // Neither the case itself nor a wrong item moves where it should not be.
  await stashed("partsCase").dragTo(page.locator('[data-drop="bag"] .empty').first());
  assert.ok(await run(() => !debugGame.state.p.bag.includes("partsCase") && debugGame.state.account.stash.includes("partsCase")));
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".caseWindow").count(), 0);
  assert.equal(await tab(), "stash");
  await run(() => {
    const { account } = debugGame.state,
      [xp, credits, stash] = JSON.parse(caseBefore);
    Object.assign(account, { xp, credits });
    account.stash.splice(0, Infinity, ...stash);
    account.cases = {};
  });
  await page.click("[data-tab=missions]");
  await page.click("[data-page=weekly]");
  assert.equal(await page.locator(".msWeekly article").count(), 3);
  await page.keyboard.press("Escape");
  assert.equal(await tab(), "play");
  // The region map lists the open missions.
  await click("#start");
  assert.ok((await page.locator("#mapMissions article").count()) >= 7);
  await click("#leaveMap");
  // The base: buy a room and the next base level, get modules from the shop, place one
  // and swap it.
  await run(() => {
    const { account } = debugGame.state;
    account.xp = 5000;
    account.credits = 200000;
    window.stashBefore = [...account.stash];
  });
  await page.click("[data-tab=base]");
  assert.equal(await tab(), "base");
  assert.ok(await page.isHidden("#start"));
  // Every room lies on its floor inside the window, clear of the panel.
  const panelLeft = (await page.locator(".bsPanel").boundingBox()).x;
  for (const floor of await page.locator(".bsFloor").all()) {
    const { x, width, y, height } = await floor.boundingBox();
    assert.ok(x > 0 && x + width <= panelLeft && y > 0 && y + height < 900);
  }
  // The next base level waits for a second room.
  assert.match(await page.textContent(".bsPanel"), /Base level 1of 5[^]*Base level 2[^]*Needs 2 rooms/);
  assert.equal(await page.locator("[data-buy=stash]").count(), 0);
  await page.click(".bsLabel[data-pick='2']");
  await page.click("[data-buy=room]");
  const getModule = async (id) => {
    await page.click("[data-shop=" + id + "]");
    assert.equal(await tab(), "shop");
    await page.click("[data-build=" + id + "]");
    await page.click("[data-site=" + id + "]");
    assert.equal(await tab(), "base");
    await page.click("[data-module=" + id + "]");
  };
  await getModule("crate");
  await page.click("[data-choose]");
  await getModule("armor");
  assert.equal(await page.textContent(".bsPanel h3"), "Armor bench");
  // The next level stands beside the list, whole and without scrolling.
  const nextLevel = await page.locator(".bsNext").boundingBox();
  assert.ok(nextLevel.x + nextLevel.width <= panelLeft && nextLevel.y + nextLevel.height <= 900);
  await snap("base");
  await page.click(".bsLabel[data-pick=stash]");
  await page.click("[data-buy=stash]");
  // The builders need five minutes. The panel notices on its own when they are done.
  assert.match(await page.textContent("[data-build=text]"), /^(5:00|4:5\d)$/);
  await run(() => (debugGame.state.account.base.building.stash = 1));
  await page.waitForFunction(() => JSON.parse(localStorage["outpost.profile.v1"]).base.stash === 2);
  assert.deepEqual(
    await run(() => {
      const { base, credits } = JSON.parse(localStorage["outpost.profile.v1"]);
      return [base.rooms, base.modules[0], base.stash, credits];
    }),
    [2, "armor", 2, 45000],
  );
  // Work in real time: a job, a crate that opens and the Credit rig.
  await run(() => {
    const { account } = debugGame.state;
    account.base.rooms = 4;
    account.base.owned.push("rig", "workshop");
    account.base.modules = ["crate", "workshop", "rig", null, null];
    account.stash.push("sealedCrate", "lens", "gpu", "fuel");
  });
  await page.click("[data-tab=play]");
  await page.click("[data-tab=base]");
  await page.click(".bsLabel[data-pick='3']");
  await page.click("[data-start=reflex]");
  assert.match(await page.textContent(".bsQueue small"), /^(12:00|11:5\d) left$/);
  assert.equal(await page.locator("[data-choose]").count(), 0);
  // A canister in the generator makes that work faster.
  await page.click(".bsLabel[data-pick=generator]");
  await page.click("[data-refuel]");
  await page.click(".bsLabel[data-pick='3']");
  assert.match(await page.textContent(".bsQueue small"), /^(10:00|9:[45]\d) left$/);
  await page.click(".bsLabel[data-pick='2']");
  await page.click("[data-start=sealedCrate]");
  await run(() => {
    const { base } = debugGame.state.account;
    base.jobs.crate[0].ends -= 6e5;
    base.jobs.workshop[0].ends -= 72e4;
  });
  // The panel notices on its own that the work is done.
  await page.click("[data-take='0']");
  assert.equal(await page.locator("#crateOpen .find").count(), 3);
  await page.click("#crateOpen");
  await page.click("#crateOpen");
  assert.equal(await page.locator("#crateOpen").count(), 0);
  await page.click(".bsLabel[data-pick='3']");
  await page.click("[data-take='0']");
  await page.click(".bsLabel[data-pick='4']");
  await page.click("[data-card]");
  const purse = await funds();
  await run(() => (debugGame.state.account.base.rigSince -= 9 * 36e5));
  await page.click("[data-cash]");
  assert.equal((await funds()) - purse, 12000);
  assert.ok(
    await run(() => {
      const { stash, base } = JSON.parse(localStorage["outpost.profile.v1"]);
      return stash.includes("reflex") && !stash.includes("gpu") && base.cards === 1;
    }),
  );
  // The drone flies, brings its load into the stash and takes an upgrade.
  await run(() => {
    const { account } = debugGame.state;
    account.base.stash = 3;
    account.credits += 40000;
    account.stash.push("wire", "wire", "wire", "cpu", "cpu", "gear", "gear");
  });
  await page.click("[data-tab=play]");
  await page.click("[data-tab=base]");
  await page.click(".bsLabel[data-pick=drone]");
  await page.click("[data-fly]");
  assert.equal(await page.locator(".base.flying").count(), 1);
  assert.match(await page.textContent("[data-drone=text]"), /^(1 h|59:5\d)$/);
  // The panel works on while the drone leaves the picture.
  await page.click("[data-upgrade=drone]");
  await page.waitForFunction(() => !document.querySelector(".base.flying"));
  await run(() => {
    const { base } = debugGame.state.account;
    base.drone.back = 1;
    base.building.drone = 1;
  });
  await page.click("[data-load]");
  assert.equal(await page.locator("#crateOpen .find").count(), 3);
  await page.click("#crateOpen");
  await page.click("#crateOpen");
  await page.waitForFunction(() => JSON.parse(localStorage["outpost.profile.v1"]).base.levels.drone === 2);
  assert.ok(await page.isVisible("[data-fly]"));
  await run(() => (debugGame.state.account.base.stash = 2));
  // The computer: statistics, the black market of room 4 and back with Escape.
  await page.click(".bsLabel[data-pick=computer]");
  assert.equal(await page.locator(".dkRooms .mine").count(), 4);
  await page.click(".dkTabs [data-app=stats]");
  assert.equal(await page.locator(".dkGuns > div").count(), 5);
  // The gym is for sale from level 20 and helps the operator at once.
  const plain = await run(() => {
    const { account } = debugGame.state,
      kept = { xp: account.xp, credits: account.credits };
    account.xp = 79380;
    account.credits = 300000;
    account.stash.push(...Array(7).fill("weaponParts"));
    return kept;
  });
  await page.click(".dkTabs [data-app=decor]");
  assert.equal(await page.locator(".dkDecor article").count(), 4);
  await page.click("[data-decor=gym]");
  assert.deepEqual(await run(() => {
    const { account, p } = debugGame.state;
    return [account.base.decor, account.credits, p.perks.kg, p.stamina];
  }), [["gym"], 150000, 19, 103]);
  // One set at the bar: the camera goes to the bench, pushes lift it, and the
  // finished set boosts the next two raids.
  await page.keyboard.press("Escape");
  await page.click(".bsLabel[data-pick=gym]");
  await page.click("[data-gymup]");
  assert.deepEqual(await run(() => [debugGame.state.account.base.gym.level, debugGame.state.account.credits]), [2, 0]);
  await page.click("[data-train]");
  await page.waitForFunction(() => document.querySelector(".gymHud")?.style.opacity === "1");
  for (let i = 0; i < 300 && !(await page.locator(".gymSet.won").count()); i++) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(85);
  }
  await page.waitForFunction(() => !document.querySelector(".training"));
  assert.deepEqual(await run(() => {
    const { base } = JSON.parse(localStorage["outpost.profile.v1"]),
      { p } = debugGame.state;
    return [base.gym.sets, base.gym.raids, p.perks.kg, p.stamina];
  }), [1, 2, 20, 106]);
  await page.click(".bsLabel[data-pick=computer]");
  await page.evaluate(({ xp, credits }) => {
    const { account } = debugGame.state;
    account.base.decor = [];
    Object.assign(account, { xp, credits });
  }, plain);
  await run(() => (debugGame.state.account.credits += 1e5));
  await page.click(".dkTabs [data-app=market]");
  assert.equal(await page.locator(".dkOffers article").count(), 4);
  await page.locator("[data-offer]").first().click();
  assert.equal(await page.locator(".dkOffers .sold").count(), 1);
  assert.ok(await run(() => JSON.parse(localStorage["outpost.profile.v1"]).market.sold.length === 1));
  // The neon sign bought now adds a fifth offer in the same row, the rest stays.
  await run(() => {
    const { account } = debugGame.state;
    window.kept = { xp: account.xp, credits: account.credits, items: [...account.market.items] };
    account.xp = 79380;
    account.credits = 3e5;
    account.stash.push("powerCell", "powerCell", "powerCell", "wire", "wire", "wire", "wire", ...Array(5).fill("gear"));
  });
  await page.click(".dkTabs [data-app=decor]");
  await page.click("[data-decor=neon]");
  assert.ok(await run(() => JSON.parse(localStorage["outpost.profile.v1"]).market.items.length === 5));
  await page.click(".dkTabs [data-app=market]");
  assert.equal(await page.locator(".dkOffers .sold").count(), 1);
  assert.deepEqual(await run(() => {
    const cards = [...document.querySelectorAll(".dkOffers article")],
      { items } = debugGame.state.account.market;
    return [
      cards.length,
      new Set(cards.map((card) => card.getBoundingClientRect().top)).size,
      cards.filter((card) => card.scrollWidth > card.clientWidth).length,
      window.kept.items.every((id, i) => id === items[i]),
    ];
  }), [5, 1, 0, true]);
  await run(() => {
    const { account } = debugGame.state,
      { xp, credits } = window.kept;
    Object.assign(account, { xp, credits });
    account.base.decor = [];
  });
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".desk").count(), 0);
  assert.equal(await tab(), "base");
  // Handguard modules wait for the last mission of Barrel.
  await run(() => {
    const { account } = debugGame.state;
    account.base.rooms = 5;
    account.base.modules[1] = null;
    account.base.modules[3] = "workshop";
    account.stash.push(...Array(4).fill("weaponParts"), "gear", "lens", "lens");
  });
  await page.click("[data-tab=play]");
  await page.click("[data-tab=base]");
  await page.click(".bsLabel[data-pick='5']");
  assert.equal(await page.locator("[data-start=rangeChip]").count(), 0);
  assert.match(await page.textContent(".bsPanel"), /Barrel: Masterpiece/);
  await run(() => {
    const { account } = debugGame.state;
    account.missions.done.push("masterpiece");
    account.credits += 20000;
  });
  await page.click(".bsLabel[data-pick='4']");
  await page.click(".bsLabel[data-pick='5']");
  const saved = await funds();
  await page.click("[data-start=rangeChip]");
  assert.equal(saved - (await funds()), 20000);
  await run(() => {
    const { account } = debugGame.state;
    account.base.jobs.workshop[0].ends -= 12 * 6e4;
  });
  await page.click("[data-take='0']");
  assert.ok(await run(() => {
    const { account } = debugGame.state;
    account.missions.done.splice(account.missions.done.indexOf("masterpiece"), 1);
    return account.stash.includes("rangeChip");
  }));
  await page.click(".bsLabel[data-pick=stash]");
  // The stash shows its whole size, and a full one takes no purchase.
  await page.click("[data-stash]");
  assert.equal(await tab(), "stash");
  assert.equal(await page.locator(".cargo [data-cell]").evaluateAll(
    (cells) => cells.some((cell) => +cell.dataset.cell === 107),
  ), true);
  // The safe case is rented at the computer. The inventory leads there.
  await page.click("[data-act=toCase]");
  await page.click("[data-rent]");
  assert.ok(await run(() => debugGame.state.account.base.rent > Date.now()));
  await page.click("[data-power]");
  await page.click("#topbar [data-tab=stash]");
  // Something small goes into it, and the profile keeps it there.
  await page.click(".cargo [data-item=rangeChip]", { button: "right" });
  assert.equal(await page.locator("[data-cmd=vaultIn]").count(), 1);
  await run(() => debugGame.state.account.stash.unshift("coin"));
  await page.click("[data-tab=play]");
  await page.click("[data-tab=stash]");
  await page.click(".cargo [data-item=coin]", { button: "right" });
  await page.click("[data-cmd=vaultIn]");
  assert.deepEqual(await run(() => JSON.parse(localStorage["outpost.profile.v1"]).kit.vault), ["coin"]);
  await page.click(".vault [data-item=coin]");
  assert.equal(await page.locator(".vault [data-item]").count(), 0);
  // The case is drawn in two columns. Every size opens the cells in reading order.
  const small = ["coin", "watch", "keycard", "cpu"];
  for (const level of [1, 2, 3]) {
    await page.evaluate((level) => (debugGame.state.account.base.vault = level), level);
    await page.click("[data-tab=play]");
    await page.click("[data-tab=stash]");
    const tiles = await page.locator(".vault > *").evaluateAll((list) => {
      const [first] = list.map((el) => el.getBoundingClientRect());
      return list.map((el) => {
        const r = el.getBoundingClientRect();
        return [Math.round((r.x - first.x) / r.width), Math.round((r.y - first.y) / r.height), el.classList.contains("locked")];
      });
    });
    const open = [1, 2, 4][level - 1];
    assert.deepEqual(tiles, [[0, 0], [1, 0], [0, 1], [1, 1]].map((at, k) => [...at, k >= open]));
  }
  // The biggest one takes four different things, by the menu and by dragging, and gives them back.
  await page.evaluate((ids) => debugGame.state.account.stash.unshift(...ids), small);
  await page.click("[data-tab=play]");
  await page.click("[data-tab=stash]");
  for (const [k, id] of small.entries()) {
    const from = page.locator(".cargo [data-item=" + id + "]").first();
    if (k % 2) await from.dragTo(page.locator(".vault > *").nth(k));
    else {
      await from.click({ button: "right" });
      await page.click("[data-cmd=vaultIn]");
    }
  }
  assert.deepEqual(await run(() => JSON.parse(localStorage["outpost.profile.v1"]).kit.vault), small);
  for (const id of small) await page.click(".vault [data-item=" + id + "]");
  assert.equal(await page.locator(".vault [data-item]").count(), 0);
  await run(() => (debugGame.state.account.base.vault = 1));
  await run(() => {
    const { stash } = debugGame.state.account;
    // A crate may have left a bandage, and its stack would take another one.
    for (let i = stash.length; i--; )
      if (stash[i].startsWith("bandage")) stash.splice(i, 1);
    for (let i = 0; i < 144; i++) stash.push("coin");
  });
  await page.click("[data-tab=shop]");
  await page.click("[data-category=Supplies]");
  assert.equal(await page.textContent("[data-product=bandage] button"), "Stash full");
  await page.click("[data-category=Weapons]");
  await run(() => {
    const { account } = debugGame.state;
    // The crate gave random items. Later steps need the stash as it was.
    account.stash.splice(0, Infinity, ...window.stashBefore);
  });
  await page.keyboard.press("Escape");
  // Skills: learn one and take every point back.
  await run(() => {
    const { account } = debugGame.state;
    account.xp = 5000;
    account.credits = 60000;
  });
  await page.click("[data-tab=operator]");
  await page.click("#lookTabs [value=skills]");
  assert.equal(await tab(), "operator");
  await page.click("[data-skill='Deep breath']");
  await page.click("[data-learn]");
  assert.equal(await run(() => debugGame.state.p.perks.recovery), 0.75);
  assert.equal(await page.textContent("#points"), "1");
  await page.click("[data-reset]");
  await page.click("[data-reset]");
  assert.deepEqual(
    await run(() => [
      debugGame.state.account.skills.length,
      debugGame.state.account.credits,
    ]),
    [0, 10000],
  );
  await page.click(".skills [value=custom]");
  assert.ok(await page.isVisible("#uniform"));
  await page.keyboard.press("Escape");
  await run((copy) => {
    Object.assign(debugGame.state.account, copy);
  }, kept);
  await page.click("[data-tab=shop]");
  await page.keyboard.press("Escape");
  await click("#options");
  await page.selectOption("#cross", "Mint");
  await click("#invert");
  await click('[data-act="back"]');
  await click("#options");
  assert.equal(await page.inputValue("#cross"), "Mint");
  assert.ok(await page.isChecked("#invert"));
  await click('[data-act="defaults"]');
  assert.equal(await page.inputValue("#cross"), "White");
  assert.ok(!(await page.isChecked("#invert")));
  await click('[data-act="back"]');
  await run(async () => {
    // Reuse the module initialized by game.js, including Vite's reload stamp.
    const hud = performance.getEntriesByType("resource").find(
      entry => new URL(entry.name).pathname === "/hud.js",
    );
    const { gear } = await import(hud?.name ?? "/hud.js");
    const { arms, items, mounts, compatible } = await import("/rules.js");
    const { thumbnails } = await import("/thumbnails.js");
    const { p } = debugGame.state;
    const ids = new Set(Object.entries(items).map(
      ([id, o]) => o.stackBase ?? o.magBase ?? o.base ?? id,
    ));
    const grid = document.createElement("section");
    for (const id of ids) {
      const card = document.createElement("div");
      card.dataset.product = id;
      card.append(document.createElement("i"));
      grid.append(card);
    }
    // A base preview must work without a WebGL renderer or a gun factory.
    thumbnails(null, null, null)(p, {}, grid);
    if (grid.querySelectorAll(".thumbFrame").length !== ids.size)
      throw Error("Incomplete thumbnail atlas");
    const sources = new Set();
    for (const gun of [null, ...arms.keys()]) {
      const side = gun === 1;
      gear({ ...p, primary: side ? null : gun, sidearm: side ? 1 : null, mods: [] });
      for (const img of document.querySelectorAll("#slots .weapon img")) {
        await img.decode();
        if (!img.src.startsWith("data:image/webp;")) throw Error("HUD artwork");
        sources.add(img.src);
      }
    }
    if (sources.size !== arms.length + 2) throw Error("Missing HUD variants");
    // Swapping just an attachment must invalidate the slot, even without
    // changing weapon, skin, ammo count or active slot.
    for (const gun of arms.keys()) {
      const state = {...p, primary:gun===1?null:gun, sidearm:gun===1?1:null, mods:{[gun]:{}}};
      const slot = gun===1?".side":".main";
      const selector = "#slots .weapon"+slot+" img.mounted";
      for (const [id,item] of Object.entries(items)) {
        if (!mounts.includes(item.slot) || !compatible(gun,id)) continue;
        state.mods[gun][item.slot]=id;
        gear(state);
        const layers = document.querySelectorAll(selector);
        if (layers.length !== Object.keys(state.mods[gun]).length) throw Error("HUD mount "+gun+" "+id);
        for (const img of layers) {
          await img.decode();
          const base = img.parentElement.firstElementChild.nextElementSibling;
          if (img.naturalWidth !== base.naturalWidth || img.naturalHeight !== base.naturalHeight)
            throw Error("Misaligned HUD layer "+id);
        }
      }
      state.mods[gun]={};
      gear(state);
      if (document.querySelector(selector)) throw Error("Stale attachment");
    }
    gear(p);
  });
  await click("#options");
  await click('[data-act="debug"]');
  await page.selectOption("#weaponView", "5");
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
  await snap("jacket");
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
    [4, "badger"],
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
  assert.ok(await run(() => {
    const { p, actor } = debugGame.state;
    return p.mods.length === 5 && p.mods.every((mods, i) =>
      mods.muzzle === "phantom" && actor.guns[i].parts.phantom.visible);
  }));
  await snap("range");
  await page.keyboard.press("Escape");
  await click('[data-act="options"]');
  await page.selectOption("#shadows", "Low");
  await page.selectOption("#effects", "Off");
  await click('[data-act="defaults"]');
  await click('[data-act="back"]');
  await click('[data-act="play"]');
  // Player and patrols share immutable Spark geometry, never live state.
  assert.ok(await run(() => {
    const { actor, bots } = debugGame.state;
    const gun = actor.guns[0], other = bots.find(b => b.guns[0]).guns[0];
    const body = gun.root.getObjectByName("Body");
    const old = other.magazine.material;
    const visible = other.parts.angle.visible;
    gun.setSkin({ name: "Forest Grid", mask: 15 });
    gun.update({ grip: "angle", optic: "scope", muzzle: "silencer" });
    const independent = body.geometry === other.root.getObjectByName("Body").geometry &&
      gun.magazine.geometry === other.magazine.geometry &&
      gun.magazine !== other.magazine && body.material === gun.magazine.material &&
      body.material !== old && other.magazine.material === old &&
      gun.parts.angle.visible && gun.parts.scope.visible && gun.parts.silencer.visible &&
      other.parts.angle.visible === visible;
    // A drawn skin has its own coordinates. Other guns keep the shared meshes.
    const plain = body.geometry, kite = actor.guns[1].root.getObjectByName("Body");
    gun.setSkin("Gold Prestige");
    actor.guns[1].setSkin("Gold Prestige");
    const drawn = !!body.geometry.attributes.paintUV && !!gun.magazine.geometry.attributes.paintUV &&
      !kite.geometry.attributes.paintUV && kite.material !== body.material &&
      other.root.getObjectByName("Body").geometry === plain;
    actor.guns[1].setSkin("Default");
    gun.setSkin("Default");
    gun.update(debugGame.state.p.mods[0]);
    return independent && drawn && body.geometry === plain;
  }));
  const lift = await run(() => {
    const { actor, gait, pos } = debugGame.state;
    const aimPoint = pos.clone().add(pos.clone().set(0, 1.61, -20));
    const heights = [];
    for (const ads of [0, 0.65, 1]) {
      gait.brace = ads;
      actor.animate(0, gait, { ads, aimPoint, dt: 0 });
      heights.push(actor.hold.getWorldPosition(pos.clone()).y);
    }
    gait.brace = 0;
    return heights;
  });
  assert.ok(lift[0] < lift[1] && lift[1] < lift[2] && lift[2] - lift[0] > 0.1);
  // Use the same input handlers and simulation ticks as play, moving along
  // the firing line so the forward range boundary cannot stop the jump.
  const movement = await run(() => {
    const key = (code, down) =>
      window.dispatchEvent(
        new KeyboardEvent(down ? "keydown" : "keyup", { code }),
      );
    function advance(frames) {
      for (let i = 0; i < frames; i++) debugGame.step(1 / 60);
      const { pos, velocity, p, running, gait } = debugGame.state;
      return {
        x: pos.x,
        y: pos.y,
        speed: velocity.length(),
        running,
        carry: gait.carry,
        ammo: p.ammo[p.index],
      };
    }
    function start(sprint) {
      key("KeyX", true);
      key("KeyX", false);
      // Sprinting needs forward input, so face along the line.
      debugGame.look(-Math.PI / 2, 0);
      key("ShiftLeft", sprint);
      key("KeyW", true);
      advance(23);
    }
    function flight(sprint, shiftInAir) {
      start(sprint);
      key("Space", true);
      advance(3);
      key("Space", false);
      key("ShiftLeft", shiftInAir);
      return advance(11);
    }
    const walk = flight(false, false),
      shifted = flight(false, true),
      jump = flight(true, true);
    start(true);
    // At full stride, camera convergence must no longer steer the barrel.
    const { actor, gait, pos, running } = debugGame.state;
    function barrel(x, y) {
      const aimPoint = pos.clone().set(pos.x + x, pos.y + y, pos.z - 10);
      actor.animate(1, gait, { run: running, dt: 0, aimPoint });
      return pos.clone().set(0, 0, -1).applyQuaternion(actor.hold.quaternion);
    }
    const low = barrel(-3, 0), high = barrel(3, 6);
    const tucked = low.distanceTo(high) < 1e-6 && low.y < -0.3 && Math.abs(low.x) > 0.5;
    document
      .querySelector("#game")
      .dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
    window.dispatchEvent(new MouseEvent("mouseup", { button: 0 }));
    const raising = advance(3),
      fired = advance(14);
    key("KeyW", false);
    key("ShiftLeft", false);
    key("KeyX", true);
    key("KeyX", false);
    debugGame.look(0, 0);
    return { walk, shifted, jump, tucked, raising, fired };
  });
  assert.deepEqual(movement.shifted, movement.walk);
  assert.equal(movement.jump.y, movement.walk.y);
  assert.ok(movement.jump.y > 0.34 && movement.jump.speed > 6);
  assert.ok(movement.tucked);
  assert.ok(movement.raising.carry > 0 && movement.raising.ammo === 30);
  assert.ok(movement.fired.carry === 0 && movement.fired.ammo === 29);
  await page.waitForFunction(() => !debugGame.state.fx.swap);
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
  // Record every frame: on a slow software renderer the magazine's short
  // hidden phase can pass between two polls of waitForFunction.
  await run(() => {
    const seen = (window.magazineSeen = { hidden: false, inserting: false });
    const watch = () => {
      const mag = debugGame.state.actor.guns[0].magazine;
      if (!mag.visible) seen.hidden = true;
      else if (seen.hidden && mag.position.length() > 0.01) seen.inserting = true;
      if (!seen.inserting) requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await page.keyboard.press("r");
  await page.waitForSelector("#ammoArc.loading #loadFill");
  await page.waitForFunction(() => window.magazineSeen.inserting);
  assert.ok(
    await run(
      () =>
        document.querySelector("#arcLabel").hidden &&
        getComputedStyle(document.querySelector("#loadFill")).stroke ===
          "rgb(255, 255, 255)",
    ),
  );
  await snap("range-reload");
  await page.waitForFunction(() => debugGame.state.p.ammo[0] === 30);
  await page.waitForFunction(() => {
    const mag = debugGame.state.actor.guns[0].magazine;
    return mag.visible && mag.position.length() < 1e-6;
  });
  for (const [key, n] of [
    ["5", 35],
    ["3", 12],
    ["4", 3],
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
    assert.equal(
      await run(() =>
        getComputedStyle(document.querySelector("#rounds i"))
          .getPropertyValue("--round-size")
          .trim(),
      ),
      n === 3 ? "5px" : n === 12 ? "2px" : "3px",
    );
    if (key === "1") continue; // Spark was exercised above.
    await page.waitForFunction(() => !debugGame.state.fx.swap);
    assert.ok(await run(() => {
      const { actor, p } = debugGame.state;
      const gun = actor.guns[p.index];
      const body = gun.root.getObjectByName("Body");
      const original = body.material;
      gun.setSkin({ name: "Forest Grid", mask: 15 });
      return body.material !== original && gun.magazine.material === body.material;
    }));
    await run(() => {
      document.querySelector("#game").dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
      window.dispatchEvent(new MouseEvent("mouseup", { button: 0 }));
    });
    await page.waitForFunction((cap) => {
      const { p } = debugGame.state;
      return p.ammo[p.index] === cap - 1;
    }, n);
    await page.keyboard.press("r");
    await page.waitForFunction(() => {
      const { actor, p } = debugGame.state;
      return !actor.guns[p.index].magazine.visible;
    });
    await page.waitForFunction(() => {
      const { actor, p } = debugGame.state;
      const mag = actor.guns[p.index].magazine;
      return mag.visible && mag.position.length() > 0.01;
    });
    await page.waitForFunction((cap) => {
      const { actor, p } = debugGame.state;
      const mag = actor.guns[p.index].magazine;
      return p.ammo[p.index] === cap && mag.visible && mag.position.length() < 1e-6;
    }, n);
    await run(() => {
      const { actor, p } = debugGame.state;
      actor.guns[p.index].setSkin("Default");
    });
    if (n !== 3) continue;
    // The zoom optic goes onto the scope of the SRR-200 and the wheel switches it.
    const aimWith = (type) => page.evaluate((type) =>
      (type === "mousedown" ? document.querySelector("#game") : window)
        .dispatchEvent(new MouseEvent(type, { button: 2 })), type);
    const fovNear = (fov) => page.waitForFunction((fov) =>
      debugGame.state.ads > 0.99 && Math.abs(debugGame.state.camera.fov - fov) < 0.1, fov);
    const powerShown = (text) => page.waitForFunction((text) =>
      document.querySelector(".lensPower .on")?.textContent === text, text);
    const ring = () => run(() => getComputedStyle(document.querySelector(".fixedMark")).display);
    await aimWith("mousedown");
    await fovNear(16);
    assert.notEqual(await ring(), "none");
    assert.ok(await page.isHidden(".steppedMark"));
    assert.ok(await page.isHidden(".lensPower"));
    await page.keyboard.press("t");
    await fovNear(16);
    assert.ok(await run(() => debugGame.state.actor.guns[2].parts.zoomScope.visible));
    // The HUD follows with the next frame.
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".fixedMark")).display === "none");
    assert.equal(await page.locator(".steppedMark > g").count(), 4);
    assert.ok(await page.locator(".steppedMark .crossing").isVisible());
    assert.equal(await page.locator(".steppedMark circle").count(), 0);
    await page.mouse.wheel(0, -100);
    await fovNear(56 / 6);
    await powerShown("6×");
    await page.mouse.wheel(0, 100);
    await fovNear(16);
    await powerShown("3.5×");
    await page.keyboard.press("t");
    await aimWith("mouseup");
    await page.waitForFunction(() => debugGame.state.ads < 0.01);
  }
  // The grenade is drawn, shows its way, goes back unused or flies along it.
  const hand = () => run(() => {
    const { grip, arc, frags, actor, p } = debugGame.state;
    return [grip.phase, arc.parts.some((x) => x.visible), frags.length, !!actor.guns[p.index].root.visible];
  });
  const mouse = (button) => page.evaluate((button) => {
    document.querySelector("#game").dispatchEvent(new MouseEvent("mousedown", { button }));
    window.dispatchEvent(new MouseEvent("mouseup", { button }));
  }, button);
  const drawFrag = async () => {
    await page.keyboard.press("g");
    await page.waitForFunction(() => debugGame.state.grip.phase === "hold" && debugGame.state.arc.parts[0].visible);
    assert.deepEqual(await hand(), ["hold", true, 0, false]);
  };
  const press = (type) => page.evaluate((type) =>
    (type === "mousedown" ? document.querySelector("#game") : window).dispatchEvent(new MouseEvent(type, { button: 0 })), type);
  for (const away of ["g", "1"])
    for (const held of [false, true]) {
      await drawFrag();
      // Also with the arm drawn back.
      if (held) await press("mousedown");
      await page.keyboard.press(away);
      await page.waitForFunction(() => !debugGame.state.grip.phase);
      await press("mouseup");
      assert.deepEqual(await hand(), ["", false, 0, true]);
    }
  await drawFrag();
  await snap("grenade");
  // The right button makes it a near throw and back, and the arc follows.
  const reachOf = () => run(() => {
    const { throwPath, pos } = debugGame.state;
    return Math.hypot(throwPath.end.x - pos.x, throwPath.end.z - pos.z);
  });
  const farther = await reachOf();
  await mouse(2);
  await page.waitForTimeout(300);
  assert.ok((await reachOf()) < farther);
  assert.match(await page.textContent("#action"), /NEAR/);
  await mouse(2);
  await page.waitForTimeout(300);
  const target = await run(() => debugGame.state.throwPath.end.toArray());
  await mouse(0);
  await page.waitForFunction(() => debugGame.state.frags.length === 1);
  await run(() => (window.thrown = debugGame.state.frags[0]));
  await page.waitForFunction(() => !debugGame.state.grip.phase && !debugGame.state.frags.length);
  assert.deepEqual(await hand(), ["", false, 0, true]);
  assert.ok(await page.evaluate((end) => window.thrown.position.distanceTo({ x: end[0], y: end[1], z: end[2] }) < 0.1, target));
  await page.keyboard.press("x");
  await page.keyboard.press("Escape");
  await click('[data-act="leaveRange"]');
  assert.equal(
    await run(() => JSON.stringify(debugGame.state.account)),
    before,
  );
  await run(() => {
    debugGame.enter(0);
    debugGame.camp(false);
    debugGame.difficulty("normal");
  });
  for (const id of ["start", "outpost"]) await click("#" + id);
  // The map offers the difficulties that the level has opened.
  const offer = () => run(() => {
    const own = debugGame.state.account.xp;
    const seen = [0, 700, 60000].map((xp) => {
      debugGame.state.account.xp = xp;
      document.querySelector("#outpost").click();
      return document.querySelectorAll("#difficulty button:not(:disabled)").length;
    });
    document.querySelector('[data-difficulty="easy"]').click();
    const easy = document.querySelector("#raidBots").textContent;
    document.querySelector('[data-difficulty="hard"]').click();
    const picked = document.querySelector('#difficulty [aria-pressed="true"]').dataset.difficulty;
    debugGame.state.account.xp = own;
    localStorage.removeItem("outpost-raid-difficulty");
    debugGame.difficulty("normal");
    document.querySelector("#outpost").click();
    return [...seen, easy, picked, document.querySelector("#raidBots").textContent];
  });
  assert.deepEqual(await offer(), [1, 2, 3, "12 bots", "hard", "19 bots"]);
  // The briefing opens with the own kit and tells what it lacks.
  await click("#toPrep");
  const bar = () => run(() => [...document.querySelectorAll("#prepChecks button")].map((b) => b.className).join());
  assert.equal(await page.textContent("#deployNote"), "My gear");
  assert.ok(await page.isVisible(".lootList"));
  assert.match(await bar(), /none|low/);
  await click('[data-check="med"]');
  assert.ok((await page.locator("#prepPick .choice").count()) >= 1);
  assert.equal(await page.locator("#prepPick .choice i > *").count(), await page.locator("#prepPick .choice").count());
  // Escape closes the panel first and then leads back to the map.
  await page.keyboard.press("Escape");
  assert.ok(await page.isHidden("#prepPick"));
  await page.keyboard.press("Escape");
  assert.equal(await run(() => debugGame.state.mode), "map");
  // A card is lent for the raid, one that is missing tells where it comes from.
  await click("#leaveMap");
  await click('[data-lend="blue"]');
  assert.match(await page.textContent("#toPrepNote"), /Blue/);
  await click("#toPrep");
  assert.equal(await page.textContent("#deployNote"), "Blue kit card");
  assert.equal(await page.locator('#kits [data-issue="blue"][aria-pressed="true"] [data-product] i > *').count(), 9);
  assert.equal(await bar(), Array(6).fill("ok").join());
  await click('[data-issue="gold"]');
  assert.match(await page.textContent("#risk"), /weekly missions/);
  assert.equal(await page.textContent("#deployNote"), "Blue kit card");
  await click('[data-kit="own"]');
  assert.equal(await run(() => {
    const deploy = document.querySelector("#deploy");
    deploy.click();
    deploy.click();
    return document.querySelector("#boot").open &&
      debugGame.state.mode === "map" && !debugGame.state.account.inRaid;
  }), true);
  await page.waitForFunction(() =>
    debugGame.state.mode === "play" && !document.querySelector("#boot").open,
  );
  assert.ok(await run(() => debugGame.state.account.inRaid));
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
    s.pos.set(62, 0, -21);
    debugGame.look(0.56, 0.18);
  });
  await snap("waterworks");
  await run(() => {
    debugGame.state.pos.set(-97, 0, 14);
    debugGame.look(0.05, 0.02);
  });
  await snap("clinic");
  await page.evaluate((vest) => {
    const { p, actor, bots } = debugGame.state;
    for (const b of bots) b.wait = 30;
    p.hp = 42;
    p.armor = 2;
    p.worn.vest = vest;
    p.bag = ["med"];
    actor.dress(p);
  }, onePlateVest);
  await page.keyboard.press("5");
  await page.waitForSelector("#supply:not([hidden])");
  await run(() => debugGame.step(0.32));
  await snap("plating");
  assert.equal(await page.locator("#armor .plateMeter>span").count(), 2);
  await page.keyboard.press("x");
  assert.deepEqual(
    await run(() => {
      const { p, supply } = debugGame.state;
      return [p.worn.vest, p.armor, supply];
    }),
    [onePlateVest, 2, null],
  );
  await page.keyboard.press("5");
  await page.waitForFunction(() => debugGame.state.p.armor === 1);
  assert.equal(await run(() => debugGame.state.p.worn.vest), "lightVest");
  await page.keyboard.press("Tab");
  await page.locator(".bagGrid [data-item=med]").click({ button: "right" });
  await click("[data-cmd=useOne]");
  await page.waitForSelector("#supply.healing:not([hidden])");
  await run(() => debugGame.step(0.7));
  assert.equal(await page.locator("#lifePreview").evaluate(el => el.style.width), "50%");
  await snap("healing");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator("#lifePreview").evaluate(el => el.style.width), "0%");
  assert.deepEqual(
    await run(() => [debugGame.state.p.hp, debugGame.state.p.bag]),
    [42, ["med"]],
  );
  await click(".bagGrid [data-item=med]");
  await page.keyboard.press("4");
  await page.waitForFunction(() => debugGame.state.p.hp === 92);
  assert.equal(await run(() => debugGame.state.p.med), 0);
  // The player chooses what the quick slots hold: by dragging or from the menu.
  await run(() => {
    const { p } = debugGame.state;
    Object.assign(p, { bag: ["energyDrink", "energyDrink", "antibiotics"], frag: 1 });
  });
  await page.keyboard.press("Tab");
  await page.locator(".bagGrid [data-item=energyDrink]").first().dragTo(page.locator("[data-quick=armor]"));
  await page.locator("[data-quick=med]").click({ button: "right" });
  await page.waitForSelector("#partsMenu [data-put=armor] i :is(img, .thumbFrame)");
  await snap("quickSlots");
  await click("#partsMenu [data-put=armor]");
  await page.locator("[data-quick=frag]").click({ button: "right" });
  await click("#partsMenu [data-put=antibiotics]");
  assert.deepEqual(
    await run(() => {
      const { p } = debugGame.state;
      return [p.quickSlots, p.armor, p.energyDrink, p.antibiotics, p.frag, [...p.bag].sort()];
    }),
    [["armor", "energyDrink", "bandage", "antibiotics"], 1, 1, 1, 0, ["energyDrink", "frag"]],
  );
  await page.keyboard.press("Tab");
  assert.deepEqual(await page.locator("#slots .slot:nth-child(n + 4) span").allTextContents(), ["4", "5", "6", "7", "G"]);
  await snap("quickSlotsHud");
  await page.keyboard.press("5");
  await page.waitForFunction(() => debugGame.state.p.boost > 0);
  assert.equal(await run(() => debugGame.state.p.energyDrink), 0);
  // Without a slot the grenade still comes out of the backpack with G.
  await page.keyboard.press("g");
  await page.waitForFunction(() => document.querySelector("#slots .slot.active span")?.textContent === "G");
  await page.keyboard.press("g");
  await page.waitForFunction(() => document.querySelector("#slots .slot.active span")?.textContent !== "G");
  await run(() => {
    Object.assign(debugGame.state.p, {
      quickSlots: ["med", "armor", "bandage", "frag"], bag: [], armor: 1, antibiotics: 0, frag: 0, boost: 0,
    });
  });
  await run(() => {
    const { p, actor } = debugGame.state;
    delete p.worn.vest;
    p.hp = 100;
    actor.dress(p);
  });
  await run(() => {
    const s = debugGame.state;
    debugGame.look(0, -0.115);
    s.pos.set(13.8, 0, 118);
    debugGame.step(0.016);
  });
  await page.keyboard.press("e");
  // First look inside: contents are hidden and uncovered one by one.
  assert.equal(await page.locator(".lootList .searching").count(), 1);
  assert.equal(await page.locator(".lootList [data-item]").count(), 0);
  await snap("search");
  await page.waitForFunction(
    () => debugGame.state.near.loot.length && !debugGame.state.near.hidden?.length,
  );
  assert.equal(await page.locator(".lootList .searching").count(), 0);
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
  const stats = page.locator("#weaponStats");
  assert.match(await stats.innerText(), /Aimed spread\s+28\.8 cm/);
  assert.match(await stats.innerText(), /Zoom\s+1\.35×/);
  assert.deepEqual(await stats.locator(".damageProfile b").allTextContents(), ["18", "15", "12"]);
  await snap("ui");
  // The first loose magazine fills the free magazine slot; the rest stack in the bag.
  assert.deepEqual(await run(() => debugGame.state.p.mags), ["energy"]);
  await page
    .locator('.bagGrid [data-item="energy~2"]')
    .click({ button: "right" });
  await click('[data-cmd="split"]');
  assert.equal(await page.locator(".bagGrid [data-item=energy]").count(), 2);
  await click('[data-dest="bag"]');
  assert.equal(
    await page.locator('.bagGrid [data-item="energy~2"]').count(),
    1,
  );
  await page.mouse.move(15, 15);
  await snap("inventory");
  assert.equal(await page.locator(".gearSlot .plateMeter>span").count(), 3);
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
  assert.equal(await run(() => debugGame.state.p.xp), xpRewards.search+killXP(false,false));
  await snap("fall");
  const broken = await run(() => {
    const state = debugGame.state,
      b = state.bots[1],
      q = b.root.position;
    b.worn.helmet = "helmetHP15";
    q.set(1, 0, 23);
    // A crouched guard would duck under the bullet.
    b.duck = b.duckTime = 0;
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
      document.querySelector("#cracked svg")?.parentElement.parentElement
        .dataset.slot,
    ];
  });
  assert.deepEqual(broken, [55, true, false, "helmet"]);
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
  await page.waitForSelector("#ammoArc.loading #loadFill");
  await snap("reload");
  await page.waitForFunction(() => debugGame.state.p.ammo[0] === 30);
  // Reload takes the slotted magazine first and returns the spent one to the slot.
  assert.deepEqual(
    await run(() => [debugGame.state.p.mags, debugGame.state.p.bag.includes("energy~2")]),
    [["energy@28"], true],
  );
  await page.keyboard.press("Tab");
  await page
    .locator(".bagGrid [data-item=gear]")
    .dragTo(page.locator("#veil"), { targetPosition: { x: 12, y: 12 } });
  assert.equal(await run(() => debugGame.state.p.bag.includes("gear")), false);
  await page.keyboard.press("Tab");
  await page.waitForFunction(() => debugGame.state.near?.ground);
  await page.keyboard.press("e");
  await page
    .locator(".lootList [data-item=gear]")
    .click({ modifiers: ["Control"] });
  assert.ok(await run(() => debugGame.state.p.bag.includes("gear")));
  await page.keyboard.press("Tab");
  await page.keyboard.press("c");
  await run(() => {
    const s = debugGame.state;
    s.pos.set(s.way.x, 0, s.way.z);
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
  assert.equal(await page.locator("#partsMenu .partRow .thumbFrame").count(), 3);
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
  assert.deepEqual(
    await run(() => debugGame.state.p.bag.includes("grip")),
    true,
  );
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
  await page
    .locator(".bagGrid [data-item=grip]")
    .dragTo(page.locator(".lootList [data-item=spark]"));
  assert.equal(
    await page.locator('.lootList [data-item="spark+grip"]').count(),
    1,
  );
  await page.keyboard.press("Escape");
  await page.evaluate((vest) =>
    debugGame.state.account.stash.push(
      "scout",
      "militaryPack",
      "pulse~3",
      "energy~4",
      "ridge~2",
      "lightVest",
      vest,
      "vestHP0",
      "armor~3",
    ),
    onePlateVest,
  );
  await click("#storage");
  await click(".lootList [data-item=scout]");
  await page.mouse.move(10, 10);
  const bagRows = () => page.locator(".bagGrid[data-drop=bag]").evaluate(
    (grid) => getComputedStyle(grid).gridTemplateRows.split(" ").length,
  );
  assert.equal(await bagRows(), 2);
  await snap("scout");
  await click(".lootList .violet[data-item=pack]");
  assert.equal(await bagRows(), 4);
  await page.mouse.move(10, 10);
  await snap("loadout");
  await click(".lootList .gold[data-item=militaryPack]");
  assert.equal(await bagRows(), 7);
  await page.waitForSelector(".bagGrid [data-cell='41']");
  // A finished match spends one card and pays experience for at most 20 kills.
  // Every kill counts for the skins, also without a card.
  const settled = await run(() => {
    const { account } = debugGame.state;
    account.cards = { count: 1, since: Date.now() };
    const before = { xp: account.xp, spark: account.kills.spark ?? 0 };
    const end = () => {
      debugGame.startMatch(0, "respawn");
      const { match } = debugGame.state;
      match.guns.push(...Array(25).fill(0));
      match.winner = "blue";
      debugGame.step(1 / 60);
      return document.querySelector("#modal").innerText;
    };
    const paid = end(),
      xp = account.xp - before.xp;
    const free = end();
    return {
      paid,
      free,
      xp,
      later: account.xp - before.xp,
      spark: account.kills.spark - before.spark,
      count: account.cards.count,
    };
  });
  assert.equal(settled.xp, 20 * 5 + 50);
  assert.equal(settled.later, settled.xp);
  assert.equal(settled.spark, 50);
  assert.equal(settled.count, 0);
  assert.match(settled.paid, /\+150 XP/);
  assert.match(settled.free, /No card, no XP/);
  await click('[data-act="leaveMatch"]');
  // An own loadout: build it, change a part, go back with Escape and play it.
  await click("#tdm");
  await click('[data-act="editLoadout"][data-i="0"]');
  await click('[data-act="setLoadout"][data-gun="2"]');
  await click('[data-act="setLoadout"][data-id="quickBolt"]');
  await snap("loadout-editor");
  await page.keyboard.press("Escape");
  await snap("classes");
  await click('[data-act="pickClass"][data-i="4"]');
  // The first visit goes through the loading screen.
  assert.ok(await page.isVisible("#boot"));
  await page.waitForFunction(() =>
    debugGame.state.mode === "play" && !document.querySelector("#boot").open,
  );
  const own = await run(() => {
    const { p, bots } = debugGame.state;
    return { gun: p.index, bolt: p.mods[2].bolt, bots: bots.map((b) => b.weaponIndex) };
  });
  assert.deepEqual([own.gun, own.bolt], [2, "quickBolt"]);
  assert.equal(own.bots.length, 15);
  assert.ok(new Set(own.bots).size >= 3);
  // Sprint beside the freight stairs and alternate jump bindings on descent.
  const hop = await run(() => {
    debugGame.startMatch(0, "respawn");
    const { pos, jump, velocity, bots } = debugGame.state;
    for (const bot of bots) bot.wait = 999;
    pos.set(-11, 0, 21);
    debugGame.look(0, 0);
    const key = (code, down) => window.dispatchEvent(
      new KeyboardEvent(down ? "keydown" : "keyup", { code, shiftKey: true }),
    );
    const step = () => debugGame.step(1 / 60);
    key("ShiftLeft", true);
    key("KeyW", true);
    for (let i = 0; i < 30; i++) step();
    key("Space", true);
    step();
    const start = pos.z, speed = velocity.length();
    let peak = 0;
    for (let i = 1; !jump.grounded && i <= 80; i++) {
      peak = Math.max(peak, pos.y);
      if (i === 13) key("Space", false);
      if (i > 18) key("KeyQ", i % 2 === 1);
      const before = velocity.length();
      step();
      if (velocity.length() > before + 1e-8) throw Error("Air acceleration");
    }
    key("KeyQ", false);
    const distance = start - pos.z;
    for (let i = 0; i < 24; i++) {
      key("Space", true);
      step();
      key("Space", false);
      if (!jump.grounded) throw Error("Chained jump");
    }
    for (let i = 0; i < 6; i++) step();
    if (!jump.grounded) throw Error("Buffered jump after recovery");
    key("Space", true);
    step();
    for (const code of ["Space", "KeyW", "ShiftLeft"]) key(code, false);
    return { speed, peak, distance, again: !jump.grounded };
  });
  assert.ok(hop.speed > 6 && hop.peak > 1.2 && hop.distance > 4 && hop.again);
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(process.cwd() + "/offline/index.html").href);
  await page.locator("#boot").waitFor({ state: "hidden" });
  await click("#storage");
  await page.waitForSelector(".carry");
  await page.waitForSelector(".carry .thumbFrame > div");
  await run(async () => {
    const img = new Image();
    const bg = getComputedStyle(document.querySelector(".thumbFrame > div")).backgroundImage;
    img.src = bg.slice(5, -2);
    await img.decode();
    if (!img.naturalWidth) throw Error("Offline atlas unavailable");
  });
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
