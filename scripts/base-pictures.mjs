// Render the modules, decorations and base levels of the unlock lists and the shop into src/assets/base.
// Needs a running dev server. Run it after src/baseScene.js changed how a room
// looks: npm run assets:base
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { modules, stashLevels } from "../src/base.js";
import { decor } from "../src/decor.js";

const out = "src/assets/base/";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: "chrome" }), args: ["--ignore-gpu-blocklist"] });
const page = await browser.newPage();
page.on("pageerror", (error) => console.error(error));
await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
await page.waitForFunction(() => window.debugGame && !document.querySelector("#boot").open);
const list = [
  ...Object.keys(modules).map((id) => ["module", id]),
  ...Object.keys(decor).map((id) => ["decor", id]),
  ...stashLevels.slice(1).map((_, i) => ["stash", i + 2]),
];
// Written at the end, because a new file reloads the page.
const done = [];
for (const [kind, id] of list) {
  const data = await page.evaluate(
    async ([kind, id]) => {
      const image = new Image();
      image.src = debugGame.basePicture(kind, id, 960, 608);
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 480;
      canvas.height = 304;
      const c = canvas.getContext("2d");
      c.imageSmoothingQuality = "high";
      c.drawImage(image, 0, 0, 480, 304);
      return canvas.toDataURL("image/webp", 0.8).split(",")[1];
    },
    [kind, id],
  );
  const bytes = Buffer.from(data, "base64");
  done.push([out + kind + "-" + id + ".webp", bytes]);
  console.log(kind, id, Math.round(bytes.length / 1024) + " kB");
}
await browser.close();
for (const [file, bytes] of done) writeFileSync(file, bytes);
