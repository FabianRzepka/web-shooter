// Render the loading screen picture from the menu depot and the current
// operator. Run it with the Vite server up after changing either of them.
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const url = process.env.RAID_URL || "http://127.0.0.1:3000";
const executablePath = process.env.CHROME;
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : { channel: "chrome" }),
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
page.on("pageerror", (error) => console.error(error));
// An empty document on the same origin, so the modules load without the game.
await page.route("**/loading-art", (route) =>
  route.fulfill({
    contentType: "text/html",
    // The HUD module keeps its icon sheet in this element's parent.
    body: "<!doctype html><body><canvas id=game></canvas></body>",
  }),
);
await page.goto(url + "/loading-art");
const picture = await page.evaluate(
  async ([path]) => (await import(path)).render(1920, 1080, 0.74),
  ["/@fs/" + resolve("scripts/loading-scene.js").replaceAll("\\", "/").replace(/^\//, "")],
);
const bytes = Buffer.from(picture.split(",")[1], "base64");
writeFileSync("src/assets/loading.webp", bytes);
console.log("src/assets/loading.webp", bytes.length, "bytes");
await browser.close();
