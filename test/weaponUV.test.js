import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { packWeapons } from "../scripts/pack-weapons.mjs";
import { loadWeapons, weaponAsset } from "../src/assets/weapons.js";
import { paintIslands, unwrap } from "../src/weaponUV.js";

await loadWeapons(packWeapons(readFileSync));
const partsOf = (variant) => {
  const { Body, Magazine } = weaponAsset(variant).geometry;
  return [{ geometry: Body }, { geometry: Magazine, magazine: true }];
};
// Island positions of the templates: x, y, width, height on a 4096 px sheet.
// Skins are painted on them. If this fails, fix the code, not the numbers.
const templates = [
  { scale: 3090, islands: {frontbody: [14, 3450, 981, 373], left: [63, 1747, 3971, 1242], backbody: [1035, 3450, 956, 373], top: [63, 1330, 3971, 373], right: [63, 44, 3971, 1242], bottom: [63, 3033, 3971, 373], backstock: [560, 3867, 136, 136], frontstock: [736, 3867, 526, 75], backgrip: [3422, 3450, 501, 161], frontgrip: [14, 3867, 506, 161], backmag: [2031, 3450, 692, 242], frontmag: [2763, 3450, 619, 242]} },
  { scale: 4709.742379772233, islands: {backbody: [14, 3490, 1208, 293], frontbody: [1262, 3490, 1236, 293], left: [1155, 1767, 1787, 1342], top: [1169, 1430, 1759, 293], right: [1155, 44, 1787, 1342], bottom: [1159, 3153, 1778, 293], backgrip: [14, 3827, 730, 175], frontgrip: [784, 3827, 729, 175], backmag: [2538, 3490, 713, 231], frontmag: [3291, 3490, 689, 231]} },
  { scale: 2766.5952056594338, islands: {left: [71, 1572, 3954, 1172], right: [71, 44, 3954, 1172], bottom: [80, 2788, 3937, 268], frontbody: [14, 3100, 1160, 327], top: [71, 1260, 3954, 268], backbody: [1214, 3100, 1138, 327], backgrip: [3103, 3100, 435, 117], frontgrip: [508, 3471, 439, 100], backstock: [3578, 3100, 465, 111], frontstock: [14, 3471, 454, 111], backmag: [2392, 3100, 299, 131], frontmag: [2731, 3100, 332, 131]} },
  { scale: 3150.6846422063823, islands: {bottom: [202, 3145, 3692, 337], right: [205, 44, 3686, 1316], left: [205, 1785, 3686, 1316], frontbody: [14, 3526, 988, 340], top: [228, 1404, 3640, 337], backbody: [1042, 3526, 963, 340], backgrip: [14, 3910, 495, 114], frontgrip: [549, 3910, 500, 114], frontmag: [2045, 3526, 769, 225], backmag: [2854, 3526, 885, 225]} },
  { scale: 2938.559254191, islands: {bottom: [635, 3083, 2827, 355], left: [599, 1763, 2899, 1276], backstock: [1051, 3881, 129, 129], top: [598, 1364, 2900, 355], right: [599, 44, 2899, 1276], frontbody: [14, 3482, 933, 355], backbody: [987, 3482, 909, 355], frontstock: [3441, 3482, 547, 171], backgrip: [14, 3881, 476, 153], frontgrip: [530, 3881, 481, 153], backmag: [1936, 3482, 753, 211], frontmag: [2729, 3482, 672, 211]} },
];
const axes = {
  right: [[2, -1], [1, 1]],
  left: [[2, 1], [1, 1]],
  top: [[2, -1], [0, -1]],
  bottom: [[2, -1], [0, 1]],
  front: [[1, -1], [0, -1]],
  back: [[1, -1], [0, 1]],
};

test("The painted sheets keep their layout on all five guns", () => {
  templates.forEach((wanted, variant) => {
    const { scale, islands } = paintIslands(partsOf(variant));
    assert.ok(Math.abs(scale - wanted.scale) < 1e-6, "scale " + variant);
    assert.deepEqual(
      Object.fromEntries(
        Object.entries(islands).map(([key, { x, y, w, h }]) => [key, [x, y, w, h]]),
      ),
      wanted.islands,
    );
    const boxes = Object.values(wanted.islands);
    boxes.forEach(([x, y, w, h], i) => {
      assert.ok(x >= 0 && y >= 0 && x + w <= 4096 && y + h <= 4096);
      for (const [a, b, c, d] of boxes.slice(i + 1))
        assert.ok(x + w <= a || a + c <= x || y + h <= b || b + d <= y);
    });
  });
});

test("Unwrapping only splits vertices and puts every corner on its island", () => {
  for (const variant of templates.keys()) {
    const parts = partsOf(variant),
      { scale, islands } = paintIslands(parts);
    const homes = parts.map(() => new Map());
    for (const [key, { corners }] of Object.entries(islands))
      for (const [part, ids] of corners) {
        const name = ids.join();
        if (!homes[part].has(name)) homes[part].set(name, []);
        homes[part].get(name).push(key);
      }
    unwrap(parts).forEach((copy, part) => {
      const { geometry } = parts[part];
      assert.equal(copy.index.count, geometry.index.count);
      const uv = copy.attributes.paintUV;
      let off = 0;
      for (let i = 0; i < copy.index.count; i += 3) {
        const old = [0, 1, 2].map((d) => geometry.index.getX(i + d));
        const island = islands[homes[part].get(old.join()).shift()];
        for (let d = 0; d < 3; d++) {
          const j = copy.index.getX(i + d);
          for (const [name, { itemSize, array }] of Object.entries(geometry.attributes))
            for (let k = 0; k < itemSize; k++)
              if (copy.attributes[name].array[j * itemSize + k] !== array[old[d] * itemSize + k])
                off++;
          const at = geometry.attributes.position.array.subarray(3 * old[d]);
          const [u, v] = axes[island.view].map(([axis, sign], k) => at[axis] * sign - island.min[k]);
          const x = island.x + u * scale,
            y = island.y + island.h - v * scale;
          if (Math.abs(uv.getX(j) * 4096 - x) > 0.01 || Math.abs((1 - uv.getY(j)) * 4096 - y) > 0.01)
            off++;
        }
      }
      assert.equal(off, 0);
    });
  }
});
