import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { Color } from "three";
import { paintChannel } from "../src/skins.js";
const { colors, streams } = JSON.parse(readFileSync("src/props.json"));
const id = process.argv[2];
const { variant } = JSON.parse(readFileSync("assets/manifest.json")).models[id];
const lookup = {};
for (const [part, [count, encoded]] of streams[variant].entries()) {
  const bytes = Buffer.from(encoded, "base64");
  for (let i = 0; i < count * 10; i += 10) {
    const forward = -bytes.readInt16LE(i + 4),
      height = bytes.readInt16LE(i + 2),
      color = bytes[i + 9];
    const key = [
      part ? "Magazine" : "Body",
      colors[color],
      forward,
      height,
    ].join(",");
    lookup[key] = [
      paintChannel(variant, part, color, forward / 20000, height / 20000) + 1,
      new Color("#" + colors[color]).toArray(),
    ];
  }
}
mkdirSync("assets/.cache", { recursive: true });
writeFileSync("assets/.cache/" + id + ".json", JSON.stringify(lookup));
