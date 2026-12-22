import { createHash } from "node:crypto";
import { build } from "vite";
import { readFileSync as read, writeFileSync, mkdirSync } from "node:fs";
import { packWeapons } from "./scripts/pack-weapons.mjs";
import { packOperator } from "./scripts/pack-operator.mjs";
import { gzipSync } from "node:zlib";
import { resolve } from "node:path";

// Keep the development and file:// builds on exactly the same asset bytes.
export function weaponAssets(baking = false, hosted = false) {
  const id = "virtual:weapon-assets";
  return {
    name: "weapon-assets",
    resolveId(source) {
      if (source === id) return "\0" + id;
    },
    load(source) {
      if (source !== "\0" + id) return;
      const input = (path) => {
        this.addWatchFile(resolve(path));
        return read(path);
      };
      // URLs are resolved against the document, including on subdirectory hosts.
      const emit = (name, bytes, ext) => {
        const hash = createHash("sha256")
          .update(bytes)
          .digest("hex")
          .slice(0, 16);
        const fileName = "assets/" + name + "-" + hash + "." + ext;
        this.emitFile({ type: "asset", fileName, source: bytes });
        return "./" + fileName;
      };
      // The gzip stream is decoded by the game. Avoid host-specific .gz handling.
      const model = (name, bytes) =>
        hosted ? { url: emit(name, bytes, "bin") } : bytes.toString("base64");
      const props = {};
      for (const [key, spec] of Object.entries(
        JSON.parse(input("assets/props-manifest.json")),
      )) {
        props[key] = model(key, gzipSync(input(spec.output)));
      }
      const art = {};
      if (!baking) {
        const dir = "assets/build/thumbnails/";
        const image = (name) =>
          hosted
            ? emit(name, input(dir + name + ".webp"), "webp")
            : "data:image/webp;base64," +
              input(dir + name + ".webp").toString("base64");
        art.atlas = {
          ...JSON.parse(input(dir + "atlas.json")),
          url: image("atlas"),
        };
        art.hud = {};
        const layers = JSON.parse(input(dir + "hud.json"));
        for (const { variant } of Object.values(
          JSON.parse(input("assets/manifest.json")).models,
        )) {
          art.hud[variant] = { art: image(variant + "-art") };
          art.hud[variant].parts = Object.fromEntries(
            layers[variant].map((id) => [id, image(variant + "-" + id)]),
          );
          if (variant < 2)
            art.hud[variant].outline = image(variant + "-outline");
        }
      }
      return `export default ${JSON.stringify(packWeapons(input, model))};
              export const operatorAsset = ${JSON.stringify(model("operator", gzipSync(packOperator(input("assets/build/operator/operator.glb")), { level: 9 })))};
              export const thumbnailArt = ${JSON.stringify(art)};
              export const propAssets = ${JSON.stringify(props)};`;
    },
  };
}
export function theme(hosted = false) {
  function url(path, mime) {
    return hosted
      ? "../" + path
      : "data:" + mime + ";base64," + read(path).toString("base64");
  }
  function font(name, weight, style = "normal") {
    return ["latin", "latin-ext"]
      .map((range) => {
        const file =
          "node_modules/@fontsource/" +
          name +
          "/files/" +
          name +
          "-" +
          range +
          "-" +
          weight +
          "-" +
          style +
          ".woff2";
        return (
          "@font-face{font-family:" +
          name +
          ";font-weight:" +
          weight +
          ";font-style:" +
          style +
          ";src:url(" +
          url(file, "font/woff2") +
          ') format("woff2");' +
          (range === "latin-ext" ? "unicode-range:U+0100-024F;" : "") +
          "}"
        );
      })
      .join("");
  }
  return (
    font("barlow", 700) +
    font("barlow-condensed", 800, "italic") +
    font("barlow-condensed", 700) +
    ":root{--loading-art:url(" +
    url("src/assets/loading.webp", "image/webp") +
    ")}"
  );
}
async function compile() {
  const out = await build({
    configFile: false,
    plugins: [weaponAssets()],
    define: { __DEV__: "false" },
    build: {
      rollupOptions: {
        input: "src/game.js",
        output: { inlineDynamicImports: true },
      },
      target: "es2022",
      write: false,
      assetsInlineLimit: Infinity,
      minify: "esbuild",
    },
  });
  return offlineHtml(out);
}
export function licenses() {
  return [
    "three",
    "@dimforge/rapier3d-compat",
    "@fontsource/barlow",
    "@fontsource/barlow-condensed",
  ]
    .map((name) => read("node_modules/" + name + "/LICENSE", "utf8"))
    .concat(read("node_modules/meshoptimizer/LICENSE.md", "utf8"))
    .join("\n");
}
function offlineHtml(out) {
  return (
    read("src/index.html", "utf8")
      .replace("/*css*/", () => theme() + read("src/style.css", "utf8"))
      .replace("/*js*/", () =>
        out.output
          .find((x) => x.type === "chunk")
          .code.replaceAll("</script", "<\\/script"),
      ) +
    "\n<!--\n" +
    licenses() +
    "\n-->"
  );
}
if (process.argv[1]?.endsWith("build.mjs")) {
  mkdirSync("offline", { recursive: true });
  writeFileSync("offline/index.html", await compile());
}
