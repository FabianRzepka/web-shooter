import { build } from "vite";
import { readFileSync as read, writeFileSync, mkdirSync } from "node:fs";
export function font(name, weight, style = "normal") {
  return ["latin", "latin-ext"]
    .map((range) => {
      const file = read(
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
          ".woff2",
      );
      return (
        "@font-face{font-family:" +
        name +
        ";font-weight:" +
        weight +
        ";font-style:" +
        style +
        ";src:url(data:font/woff2;base64," +
        file.toString("base64") +
        ') format("woff2");' +
        (range === "latin-ext" ? "unicode-range:U+0100-024F;" : "") +
        "}"
      );
    })
    .join("");
}
async function compile() {
  const out = await build({
    configFile: false,
    define: { __DEV__: "false" },
    build: {
      lib: { entry: "src/game.js", formats: ["iife"], name: "Outpost" },
      target: "es2022",
      write: false,
      minify: "esbuild",
    },
  });
  const licenses = [
    "three",
    "@dimforge/rapier3d-compat",
    "@fontsource/barlow",
    "@fontsource/barlow-condensed",
  ]
    .map((name) => read("node_modules/" + name + "/LICENSE", "utf8"))
    .join("\n");
  return (
    read("src/index.html", "utf8")
      .replace(
        "/*css*/",
        () =>
          font("barlow", 700) +
          font("barlow-condensed", 800, "italic") +
          font("barlow-condensed", 700) +
          read("src/style.css", "utf8"),
      )
      .replace("/*js*/", () =>
        out[0].output
          .find((x) => x.type === "chunk")
          .code.replaceAll("</script", "<\\/script"),
      ) +
    "\n<!--\n" +
    licenses +
    "\n-->"
  );
}
if (process.argv[1]?.endsWith("build.mjs")) {
  mkdirSync("dist", { recursive: true });
  writeFileSync("dist/index.html", await compile());
}
