// Compare the runtime meshes to the historical export before intentional art changes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { packWeapons } from "./pack-weapons.mjs";
import { Color } from "three";
import { loadWeapons, weaponAsset } from "../src/assets/weapons.js";
import { paintChannel } from "../src/skins.js";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const { colors, streams } = read("src/props.json");
const palette = colors.map((hex) => new Color("#" + hex).toArray());
const models = Object.values(read("assets/manifest.json").models);
const weapons = packWeapons(readFileSync);
const pending = loadWeapons(weapons);
assert.equal(loadWeapons(weapons), pending);
await pending;
for (const { variant, root } of weapons) {
  const asset = weaponAsset(variant);
  const spec = models.find(model => model.variant === variant);
  for (const [part, count] of Object.entries(spec.parts)) {
    assert.equal(asset.geometry[part].index.count, count * 3, root + " " + part);
  }
  if (spec.redesigned) {
    console.log(root, "matched manifest, legacy comparison skipped for redesign");
    continue;
  }
  assert.ok(streams[variant], root + " missing legacy reference");

  for (const [part, name] of ["Body", "Magazine"].entries()) {
    const [count, base64] = streams[variant][part];
    const legacy = Buffer.from(base64, "base64");
    const { attributes, index } = asset.geometry[name];
    const { position, normal, color, paintZone } = attributes;
    assert.equal(index.count * 2, legacy.length - 10 * count);
    // Meshopt keeps the triangle order but may start a triangle at another corner.
    let turn = 0;
    for (let i = 0; i < index.count; i++) {
      const first = i - (i % 3);
      if (i === first) {
        const matches = (shift) =>
          [0, 1, 2].every((k) => {
            const at = count * 10 + 2 * (first + 2 - k);
            const old = legacy.readUInt16LE(at) * 10;
            const j = 3 * index.getX(first + ((k + shift) % 3));
            return [0, 1, 2].every(
              (d) =>
                position.array[j + d] === Math.fround(legacy.readInt16LE(old + 2 * d) / 20000) &&
                normal.array[j + d] === Math.fround(legacy.readInt8(old + 6 + d) / 127),
            );
          });
        turn = [0, 1, 2].find(matches) ?? 0;
      }
      // The old reader reversed each triangle after reflecting its coordinates.
      const corner = i + 2 - 2 * (i % 3);
      const offset = legacy.readUInt16LE(count * 10 + 2 * corner) * 10;
      const v = index.getX(first + (((i % 3) + turn) % 3));
      const tint = legacy[offset + 9];
      const y = legacy.readInt16LE(offset + 2) / 20000;
      const z = legacy.readInt16LE(offset + 4) / 20000;
      const k =
        0.96 +
        (0.16 * legacy.readInt8(offset + 7)) / 127 +
        0.09 * Math.sin(z * 23 + y * 12);
      const channel = paintChannel(variant, part, tint, -z, y);
      for (let d = 0; d < 3; d++) {
        const j = 3 * v + d;
        assert.ok(
          position.array[j] ===
            Math.fround(legacy.readInt16LE(offset + 2 * d) / 20000),
        );
        assert.ok(
          normal.array[j] ===
            Math.fround(legacy.readInt8(offset + 6 + d) / 127),
        );
        // Blender stores linear RGB in normalized unsigned 16-bit components.
        assert.ok(Math.abs(color.array[j] - palette[tint][d] * k) < 0.00002);
      }
      for (let d = 0; d < 4; d++) {
        assert.equal(paintZone.array[4 * v + d], Number(d === channel));
      }
    }
    console.log(root, name, index.count / 3, "triangles matched");
  }
}
