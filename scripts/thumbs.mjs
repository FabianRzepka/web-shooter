import { chromium } from "playwright-core";
import { createServer } from "vite";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const cache = resolve("assets/.cache");
const out = resolve("assets/build/thumbnails");
mkdirSync(cache, { recursive: true });
mkdirSync(out, { recursive: true });
const server = await createServer({
  mode: "thumbs",
  server: { port: 3199, strictPort: false, watch: null, hmr: false },
  cacheDir: resolve(cache, "vite-thumbs"),
});
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  await server.listen();
  const page = await browser.newPage();
  page.on("pageerror", console.error);
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => window.debugGame);
  // Sample the actual full-detail meshes, including procedural supplies and
  // material tints. No screenshots or game lights enter the Blender render.
  const data = await page.evaluate(async () => {
    const { thumbnailModel } = await import("/thumbnails.js");
    const { items, compatible } = await import("/rules.js");
    const { actor } = debugGame.state;
    const ids = new Set(
      Object.entries(items).map(
        ([id, o]) => o.stackBase ?? o.magBase ?? o.base ?? o.twin ?? id,
      ),
    );
    const models = [];
    function collect(root, id, gun, attachment) {
      root.updateMatrixWorld(true);
      const vertices = [],
        colors = [],
        normals = [],
        faces = [];
      root.traverseVisible((o) => {
        if (!o.isMesh) return;
        const { index, attributes: a, drawRange } = o.geometry;
        const m = o.material;
        const v = o.position.clone(),
          base = vertices.length;
        const round = (n) => Math.round(n * 1e6) / 1e6;
        for (let i = 0; i < a.position.count; i++) {
          vertices.push(
            v
              .fromBufferAttribute(a.position, i)
              .applyMatrix4(o.matrixWorld)
              .toArray()
              .map(round),
          );
          // Padded vests are cloth over a coarse shell, so they stay smooth.
          if (/vest/i.test(id))
            normals.push(
              v
                .fromBufferAttribute(a.normal, i)
                .transformDirection(o.matrixWorld)
                .toArray()
                .map(round),
            );
          const color = m.color.clone();
          if (m.vertexColors && a.color)
            color.multiply(m.color.clone().fromBufferAttribute(a.color, i));
          if (m.emissive)
            color.add(m.emissive.clone().multiplyScalar(m.emissiveIntensity));
          colors.push([...color.toArray().map(round), 1]);
        }
        const end = Math.min(
          index?.count ?? a.position.count,
          drawRange.start + drawRange.count,
        );
        for (let i = drawRange.start; i < end; i += 3)
          faces.push(
            [i, i + 1, i + 2].map((j) => base + (index ? index.getX(j) : j)),
          );
      });
      if (!faces.length) throw Error("Empty model " + id);
      models.push({ id, gun, attachment, vertices, normals, colors, faces });
    }
    for (const id of ids) {
      const gun = items[id].gun;
      if (gun != null) actor.guns[gun].setSkin(null);
      const root = thumbnailModel(id, actor, actor.guns, {});
      collect(root, id, gun);
      if (gun == null) continue;
      // Preserve socket offsets and the exact camera-space pose of the gun.
      for (const [name, part] of Object.entries(actor.guns[gun].parts)) {
        if (!compatible(gun, name)) continue;
        const layer = root.clone(false);
        const mounted = part.clone();
        mounted.visible = true;
        layer.add(mounted);
        collect(layer, id, gun, name);
      }
    }
    return JSON.stringify(models);
  });
  writeFileSync(resolve(cache, "thumb-models.json"), data);
  const version = JSON.parse(readFileSync("assets/manifest.json"))
    .blender.split(".")
    .slice(0, 2)
    .join(".");
  const installed =
    "C:/Program Files/Blender Foundation/Blender " + version + "/blender.exe";
  execFileSync(
    process.env.BLENDER || (existsSync(installed) ? installed : "blender"),
    [
      "-b",
      "--factory-startup",
      "--python-exit-code",
      "1",
      "-P",
      resolve("scripts/thumbs.py"),
      "--",
      cache,
    ],
    { stdio: "inherit" },
  );
  const frames = JSON.parse(readFileSync(resolve(cache, "frames.json")));
  const png = readFileSync(resolve(cache, "thumbs.png")).toString("base64");
  const result = await page.evaluate(
    async ({ png, frames }) => {
      const image = new Image();
      image.src = "data:image/png;base64," + png;
      await image.decode();
      const canvas = (w, h) =>
        Object.assign(document.createElement("canvas"), {
          width: w,
          height: h,
        });
      const encode = (c) => c.toDataURL("image/webp", 0.92).split(",")[1];
      const atlas = canvas(frames.width, frames.height);
      atlas.getContext("2d").drawImage(image, 0, 0);
      const hud = {};
      for (const [id, [x, y, w, h]] of Object.entries(frames.frames)) {
        const ctx = atlas.getContext("2d");
        const pixels = ctx.getImageData(x, y, w, h).data;
        let count = 0;
        for (let i = 0; i < w * h; i++)
          if (pixels[4 * i + 3] > 16) {
            if (i % w < 3 || i % w >= w - 3 || i < 3 * w || i >= (h - 3) * w)
              throw Error("Clipped " + id);
            count++;
          }
        if (count < 500) throw Error("Blank " + id);
      }
      for (const [key, [x, y, w, h]] of Object.entries(frames.hud)) {
        const [gun, part] = key.split("/");
        const art = canvas(w / 2, h / 2),
          ctx = art.getContext("2d");
        ctx.drawImage(image, x, y, w, h, 0, 0, w / 2, h / 2);
        hud[gun] ??= {};
        if (part) {
          // A narrow rim keeps small parts (bolt handle, stock pad) readable.
          const mask = canvas(w/2,h/2), c = mask.getContext("2d");
          for (let i=0;i<8;i++)
            c.drawImage(art,Math.cos(i*Math.PI/4)*1.5,Math.sin(i*Math.PI/4)*1.5);
          c.globalCompositeOperation="source-in";
          c.fillStyle="#29dafa";
          c.fillRect(0,0,w,h);
          c.globalCompositeOperation="source-over";
          c.globalAlpha=.55;
          c.drawImage(art,0,0);
          hud[gun][part]=encode(mask);
          continue;
        }
        hud[gun].art = encode(art);
        if (+gun > 1) continue;
        const line = canvas(w / 2, h / 2),
          c = line.getContext("2d");
        for (let i = 0; i < 24; i++)
          c.drawImage(
            art,
            Math.cos((i * Math.PI) / 12) * 2,
            Math.sin((i * Math.PI) / 12) * 2,
          );
        c.globalCompositeOperation = "source-in";
        c.fillStyle = "white";
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = "destination-out";
        c.drawImage(art, 0, 0);
        hud[gun].outline = encode(line);
      }
      // Supersample in Blender and ship 160 px per cell for the UI.
      const scale = 160 / 256;
      const small = canvas(atlas.width * scale, atlas.height * scale);
      const context = small.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(atlas, 0, 0, small.width, small.height);
      for (const id of Object.keys(frames.frames))
        frames.frames[id] = frames.frames[id].map(n => n * scale);
      frames.width = small.width;
      frames.height = small.height;
      delete frames.hud;
      return { atlas: encode(small), hud, frames };
    },
    { png, frames },
  );
  writeFileSync(
    resolve(out, "atlas.webp"),
    Buffer.from(result.atlas, "base64"),
  );
  writeFileSync(
    resolve(out, "atlas.json"),
    JSON.stringify(result.frames, null, 2) + "\n",
  );
  for (const [gun, images] of Object.entries(result.hud))
    for (const [type, bytes] of Object.entries(images))
      writeFileSync(
        resolve(out, gun + "-" + type + ".webp"),
        Buffer.from(bytes, "base64"),
      );
  const layers = Object.fromEntries(Object.entries(result.hud).map(([gun,images]) =>
    [gun,Object.keys(images).filter(k=>k!=="art" && k!=="outline")]));
  writeFileSync(resolve(out,"hud.json"),JSON.stringify(layers,null,2)+"\n");
  console.log(
    Object.keys(frames.frames).length,
    "items,",
    Object.keys(result.hud).length,
    "HUD weapons",
  );
} finally {
  await browser.close();
  await server.close();
}
