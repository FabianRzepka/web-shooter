import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright-core";

const server = await preview({
  configFile: false,
  base: "/outpost/",
  appType: "mpa",
  preview: { host: "127.0.0.1", port: 0 },
});
try {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => {
      if (!response.ok() && response.status() !== 304)
        errors.push(response.url());
    });
    const base =
      "http://127.0.0.1:" + server.httpServer.address().port + "/outpost/";
    await page.goto(base);
    await page.locator("#boot").waitFor({ state: "hidden" });
    assert.equal(
      await page.evaluate(() => typeof window.debugGame),
      "undefined",
    );
    await page.click("#storage");
    await page.waitForSelector(".carry .thumbFrame > div");
    const urls = await page.evaluate(() =>
      performance.getEntriesByType("resource").map((r) => r.name),
    );
    for (const ext of [".bin", ".webp", ".woff2", ".wav", ".css", ".js"]) {
      assert.ok(
        urls.some(
          (url) => url.startsWith(base + "assets/") && url.endsWith(ext),
        ),
        ext,
      );
    }
    assert.deepEqual(errors, []);
    console.log("Static build passed under /outpost/");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
