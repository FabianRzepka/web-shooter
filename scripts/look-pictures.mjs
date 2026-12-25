// Render outfits, prints, patches, goggles and weapon skins of the unlock lists into one
// atlas, src/assets/looks. Needs a running dev server. Run it after a look or
// the operator changed: npm run assets:looks
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";

const out = "src/assets/looks/";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROMIUM ? undefined : "chrome",
  executablePath: process.env.CHROMIUM,
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage();
page.on("pageerror", (error) => console.error(error));
await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
await page.waitForFunction(
  () => window.debugGame && !document.querySelector("#boot").open,
  null,
  { timeout: 90000 },
);
const { data, frames } = await page.evaluate(async () => {
  const { unlocks } = await import("/unlocks.js");
  const { patterns } = await import("/skins.js");
  const { outfits } = await import("/dyes.js");
  const list = [
    ...Object.keys(outfits).map((id) => ["outfit", id]),
    ...unlocks
      .filter(({ kind }) => ["print", "patch", "goggles"].includes(kind))
      .map(({ kind, id }) => [kind, id]),
    ...Object.keys(patterns).map((id) => ["skin", id]),
  ];
  const columns = 6,
    [w, h] = [300, 190],
    sheet = document.createElement("canvas"),
    c = sheet.getContext("2d"),
    frames = {};
  sheet.width = columns * w;
  sheet.height = Math.ceil(list.length / columns) * h;
  for (const [i, [kind, id]] of list.entries()) {
    const image = new Image();
    image.src = await debugGame.lookPicture(kind, id);
    await image.decode();
    const x = (i % columns) * w,
      y = Math.floor(i / columns) * h,
      scale = Math.min(w / image.width, h / image.height),
      [iw, ih] = [image.width * scale, image.height * scale].map(Math.round);
    c.save();
    c.imageSmoothingQuality = "high";
    c.translate(x, y);
    // Pictures of weapons are stored upside down.
    if (kind === "skin") {
      c.translate(0, ih);
      c.scale(1, -1);
    }
    c.drawImage(image, 0, 0, iw, ih);
    c.restore();
    const { data } = c.getImageData(x, y, iw, ih);
    if (!data.some((n, k) => k % 4 === 3 && n > 200))
      throw new Error("Empty picture: " + kind + " " + id);
    frames[kind + ":" + id] = [x, y, iw, ih];
  }
  return {
    data: sheet.toDataURL("image/webp", 0.86).split(",")[1],
    frames,
  };
});
await browser.close();
// Written at the end, because a new file reloads the page.
const bytes = Buffer.from(data, "base64");
writeFileSync(out + "looks.webp", bytes);
writeFileSync(
  out + "looks.json",
  "{\n" +
    Object.entries(frames)
      .map(([key, frame]) => `  ${JSON.stringify(key)}: ${JSON.stringify(frame)}`)
      .join(",\n") +
    "\n}\n",
);
console.log(Object.keys(frames).length + " pictures, " + Math.round(bytes.length / 1024) + " kB");
