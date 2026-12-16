import { build } from "esbuild";
import { readFileSync as read, writeFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
const dev = process.argv.includes("--serve");
function font(name, weight, style = "normal") {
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
    entryPoints: ["src/game.js"],
    write: false,
    bundle: true,
    minify: true,
    define: { __DEV__: String(dev) },
    legalComments: "inline",
    target: "es2020",
  });
  const licenses = [
    "three",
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
        out.outputFiles[0].text.replaceAll("</script", "<\\/script"),
      ) +
    "\n<!--\n" +
    licenses +
    "\n-->"
  );
}
if (dev)
  createServer(async (req, res) => {
    try {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(await compile());
    } catch (e) {
      res.statusCode = 500;
      res.end(String(e));
    }
  }).listen(3000, "0.0.0.0", () => console.log("http://localhost:3000"));
else {
  mkdirSync("dist", { recursive: true });
  writeFileSync("dist/index.html", await compile());
}
