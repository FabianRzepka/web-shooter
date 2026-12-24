// Turn the painted sheets of assets/source/progression into game textures.
// For every gun and skin: a color map, and a mask with the cover of the paint
// in red and the metal in green. Both are opaque, so no encoder drops the color
// of clear pixels. Colors and cover bleed past the islands for the mipmaps.
// Run it after a sheet changed: npm run assets:skins
import { chromium } from "playwright-core";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { packWeapons } from "./pack-weapons.mjs";
import { loadWeapons, weaponAsset } from "../src/assets/weapons.js";
import { unwrap } from "../src/weaponUV.js";

const source = "assets/source/progression/";
// An optional metal sheet (white is metal) replaces the mask made from colors.
// `paper` marks a sheet without transparency on a white ground: the white and
// the soft edge next to it are no paint, the colors beside them fill in.
const sheets = [
  { variant: 0, name: "spark-ar-gold-prestige", file: "gold-prestige/spark-uv.webp" },
  { variant: 3, name: "ember-k7-gold-prestige", file: "gold-prestige/ember-uv.webp", paper: true },
  { variant: 2, name: "srr-200-gold-prestige", file: "gold-prestige/ridge-uv.webp", paper: true },
];
const out = "src/assets/skins/";
mkdirSync(out, { recursive: true });
await loadWeapons(packWeapons(readFileSync));

const data = (file) =>
  "data:image/" +
  file.split(".").pop() +
  ";base64," +
  readFileSync(file).toString("base64");
const browser = await chromium.launch(
  process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: "chrome" },
);
const page = await browser.newPage();
page.on("pageerror", (error) => console.error(error));
for (const { variant, name, file, metal, paper } of sheets) {
  const { Body, Magazine } = weaponAsset(variant).geometry;
  const triangles = unwrap([
    { geometry: Body },
    { geometry: Magazine, magazine: true },
  ]).flatMap(({ index, attributes: { paintUV } }) =>
    Array.from(index.array, (i) => [paintUV.getX(i), 1 - paintUV.getY(i)]).flat(),
  );
  if (metal && !existsSync(source + metal)) throw new Error("Missing " + metal);
  const maps = await page.evaluate(
    async ({ sheet, metalSheet, triangles, paper }) => {
      const full = 4096,
        size = 2048;
      const pixels = async (url) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        if (image.width !== image.height) throw new Error("The sheet is not square");
        const ctx = new OffscreenCanvas(full, full).getContext("2d");
        ctx.drawImage(image, 0, 0, full, full);
        return ctx.getImageData(0, 0, full, full).data;
      };
      const paint = await pixels(sheet),
        shine = metalSheet && (await pixels(metalSheet));
      const shape = new OffscreenCanvas(full, full).getContext("2d");
      shape.beginPath();
      for (let i = 0; i < triangles.length; i += 6) {
        const at = (k) => triangles[i + k] * full;
        // The same winding for all, so that overlaps never cancel out.
        const turned =
          (at(2) - at(0)) * (at(5) - at(1)) < (at(4) - at(0)) * (at(3) - at(1));
        shape.moveTo(at(0), at(1));
        for (const k of turned ? [4, 2] : [2, 4]) shape.lineTo(at(k), at(k + 1));
        shape.closePath();
      }
      shape.fill();
      const inside = shape.getImageData(0, 0, full, full).data;
      let islands = 0,
        blank = 0;
      if (paper) {
        const reach = 6,
          white = new Uint8Array(full * full);
        for (let i = 0; i < white.length; i++)
          white[i] = Math.min(paint[4 * i], paint[4 * i + 1], paint[4 * i + 2]) > 200;
        // Widen the white along the rows, then along the columns.
        const widen = (from, along, across) => {
          const to = new Uint8Array(from.length);
          for (let a = 0; a < full; a++)
            for (let b = 0, last = -Infinity, next = -1; b < full; b++) {
              const at = a * across + b * along;
              if (from[at]) last = b;
              if (next < b) {
                next = b;
                while (next < full && next - b <= reach && !from[a * across + next * along]) next++;
              }
              to[at] = b - last <= reach || (next < full && next - b <= reach) ? 1 : 0;
              if (next - b > reach) next = b;
            }
          return to;
        };
        const edge = widen(widen(white, 1, full), full, 1);
        for (let i = 0; i < white.length; i++) {
          if (inside[4 * i + 3] < 128) continue;
          islands++;
          blank += white[i];
          if (edge[i]) inside[4 * i + 3] = 0;
        }
      }
      // Average the painted pixels of every 2x2 block that lie on an island.
      const n = size * size,
        color = new Float32Array(n * 3),
        mask = new Float32Array(n * 2),
        hasColor = new Uint8Array(n),
        hasMask = new Uint8Array(n);
      const step = (a, b, x) => {
        const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
      for (let i = 0; i < n; i++) {
        const x = (i % size) * 2,
          y = Math.floor(i / size) * 2;
        let on = 0,
          cover = 0,
          shiny = 0;
        for (const j of [0, 1, full, full + 1].map((d) => 4 * (y * full + x + d))) {
          if (inside[j + 3] < 128) continue;
          const a = paint[j + 3] / 255,
            [r, g, b] = paint.subarray(j, j + 3);
          on++;
          cover += a;
          color[3 * i] += r * a;
          color[3 * i + 1] += g * a;
          color[3 * i + 2] += b * a;
          shiny += shine
            ? a * (shine[j] / 255)
            : a * step(0.35, 0.6, (r - b) / Math.max(r, 1)) * step(40, 100, r);
        }
        if (cover) {
          for (let d = 0; d < 3; d++) color[3 * i + d] /= cover;
          hasColor[i] = 1;
        }
        if (on) {
          mask[2 * i] = cover / on;
          mask[2 * i + 1] = cover ? shiny / cover : 0;
          hasMask[i] = 1;
        }
      }
      const bleed = (values, width, has, reach) => {
        let edge = [];
        for (let i = 0; i < n; i++) if (has[i]) edge.push(i);
        for (let round = 0; round < reach && edge.length; round++) {
          const next = new Map();
          for (const i of edge) {
            const x = i % size;
            for (const j of [x && i - 1, x < size - 1 && i + 1, i - size, i + size]) {
              if (j === 0 || j === false || j < 0 || j >= n || has[j]) continue;
              if (!next.has(j)) next.set(j, []);
              next.get(j).push(i);
            }
          }
          for (const [j, from] of next)
            for (let d = 0; d < width; d++)
              values[width * j + d] =
                from.reduce((sum, i) => sum + values[width * i + d], 0) / from.length;
          edge = [...next.keys()];
          for (const j of edge) has[j] = 1;
        }
      };
      bleed(color, 3, hasColor, 24);
      bleed(mask, 2, hasMask, 24);
      const save = async (draw, quality) => {
        const canvas = new OffscreenCanvas(size, size),
          ctx = canvas.getContext("2d"),
          image = ctx.createImageData(size, size);
        for (let i = 0; i < n; i++) {
          draw(image.data, i);
          image.data[4 * i + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
        const blob = await canvas.convertToBlob({ type: "image/webp", quality });
        let text = "";
        for (const byte of new Uint8Array(await blob.arrayBuffer()))
          text += String.fromCharCode(byte);
        return btoa(text);
      };
      return [
        await save((d, i) => d.set(color.subarray(3 * i, 3 * i + 3), 4 * i), 0.9),
        await save((d, i) => {
          d[4 * i] = 255 * mask[2 * i];
          d[4 * i + 1] = 255 * mask[2 * i + 1];
        }, 0.8),
        islands && blank / islands,
      ];
    },
    {
      sheet: data(source + file),
      metalSheet: metal && data(source + metal),
      triangles,
      paper,
    },
  );
  if (maps[2] > 0.03)
    throw new Error(name + ": " + Math.round(100 * maps[2]) + "% of the gun is blank, check the layout");
  if (paper) console.log("Unpainted edge of the gun:", (100 * maps[2]).toFixed(2) + "%");
  ["", "-mask"].forEach((end, i) => {
    const bytes = Buffer.from(maps[i], "base64");
    writeFileSync(out + name + end + ".webp", bytes);
    console.log(out + name + end + ".webp", bytes.length, "bytes");
  });
}
await browser.close();
