import { chromium } from "playwright-core";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

// Matched captures of the player for before and after comparisons.
//   node scripts/operator-review.mjs before
//   node scripts/operator-review.mjs after
// The second run also writes compare-*.png with both rows. RAID_URL selects
// another dev server, CHROME_PATH another browser.
const tag = process.argv[2] ?? "after";
if (!["before", "after"].includes(tag)) throw new Error("Use before or after");
const dir = "assets/.cache/operators/review";
mkdirSync(dir, { recursive: true });

const path = process.env.CHROME_PATH;
const browser = await chromium.launch({
  ...(path ? { executablePath: path } : { channel: "chrome" }),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
  await page.waitForFunction(() => window.debugGame, null, { timeout: 120000 });
  const sheets = await page.evaluate(async () => {
    const loaded = performance.getEntriesByType("resource").map((r) => r.name);
    const T = await import(loaded.find((n) => n.includes("/deps/three.js")));
    const { hero } = await import("/hero.js");
    const { newGait } = await import("/movement.js");

    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const scene = new T.Scene();
    const key = new T.DirectionalLight(0xffeddb, 3);
    key.position.set(-1.5, 3.2, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.normalBias = 0.006;
    const box = { left: -1.5, right: 1.5, bottom: -1.5, top: 2.2, far: 12 };
    Object.assign(key.shadow.camera, box);
    const rim = new T.DirectionalLight(0x86d8ff, 2);
    rim.position.set(1, 2, -2);
    scene.add(key, rim, new T.HemisphereLight(0xf1f7ff, 0xa7abcc, 1.6));

    const actor = hero(scene);
    actor.dye({ Shirt: "Forest", Pants: "Forest", Balaclava: "Black" });
    const clay = new T.MeshStandardMaterial({ color: 0xb9b2a8, roughness: 0.85 });
    const camera = new T.PerspectiveCamera(20, 1, 0.05, 30);

    const run = { phase: 1.1, speed: 6, forward: 6, drive: 6, carry: 1 };
    const poses = {
      idle: { p: { rest: 1 } },
      aim: { p: { ads: 1 } },
      pistol: { index: 1, p: { ads: 1 } },
      run: { gait: run, p: { run: 1 } },
      vest: { worn: { vest: "vest" }, p: { rest: 1 } },
      "vest-aim": { worn: { vest: "vest" }, p: { ads: 1 } },
    };
    const front = [0, -0.78, Math.PI / 2, Math.PI - 0.7, Math.PI, -Math.PI / 2];
    const sheets = {};
    for (const [name, { p, gait = {}, worn = {}, index = 0 }] of Object.entries(
      poses,
    )) {
      const step = Object.assign(newGait(), gait);
      const mods = Array.from({ length: 5 }, () => ({}));
      actor.dress({ worn, index, sidearm: 1, mods });
      for (let i = 0; i < 20; i++)
        actor.animate(0.5 + i * 0.016, step, { rest: 0, dt: 0.016, ...p });
      // Shape first, then color. Whole body first, then the arms.
      for (const [view, height, distance, material] of [
        ["body", 0.93, 5.4, clay],
        ["arms", 1.3, 2.9, clay],
        ["color", 1.3, 2.9, null],
      ]) {
        const canvas = document.createElement("canvas");
        const w = view === "body" ? 300 : 400,
          h = view === "body" ? 560 : 400;
        canvas.width = w * front.length;
        canvas.height = h;
        const context = canvas.getContext("2d");
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        scene.overrideMaterial = material;
        scene.background = new T.Color(material ? 0x59616a : 0x3a444c);
        for (const [i, angle] of front.entries()) {
          actor.root.rotation.y = Math.PI + angle;
          camera.position.set(0, height, distance);
          camera.lookAt(0, height, 0);
          renderer.render(scene, camera);
          context.drawImage(renderer.domElement, i * w, 0);
        }
        sheets[`${name}-${view}`] = canvas.toDataURL("image/png");
      }
    }
    return sheets;
  });
  for (const [name, url] of Object.entries(sheets)) {
    const data = url.split(",")[1];
    writeFileSync(`${dir}/${tag}-${name}.png`, Buffer.from(data, "base64"));
    const earlier = `${dir}/before-${name}.png`;
    if (tag === "before" || !existsSync(earlier)) continue;
    const pair = await page.evaluate(async (urls) => {
      const images = await Promise.all(
        urls.map(async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return image;
        }),
      );
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      canvas.width = Math.max(...images.map((i) => i.width));
      canvas.height = images.reduce((sum, i) => sum + i.height, 0);
      context.font = "bold 20px sans-serif";
      context.fillStyle = "#ffd98a";
      let y = 0;
      for (const [i, image] of images.entries()) {
        context.drawImage(image, 0, y);
        context.fillText(["BEFORE", "AFTER"][i], 12, y + 28);
        y += image.height;
      }
      return canvas.toDataURL("image/png");
    }, [`data:image/png;base64,${readFileSync(earlier, "base64")}`, url]);
    const joined = Buffer.from(pair.split(",")[1], "base64");
    writeFileSync(`${dir}/compare-${name}.png`, joined);
  }
  console.log(`${Object.keys(sheets).length} sheets in ${dir}/${tag}-*.png`);
} finally {
  await browser.close();
}
