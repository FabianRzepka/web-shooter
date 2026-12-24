// Textures of the painted skins, one drawing per gun. Guns without a drawing
// keep the seamless tile of the skin. Made by scripts/skin-maps.mjs.
import { SRGBColorSpace, TextureLoader } from "three";
import sparkGold from "./assets/skins/spark-ar-gold-prestige.webp";
import sparkGoldMask from "./assets/skins/spark-ar-gold-prestige-mask.webp";
import ridgeGold from "./assets/skins/srr-200-gold-prestige.webp";
import ridgeGoldMask from "./assets/skins/srr-200-gold-prestige-mask.webp";
import emberGold from "./assets/skins/ember-k7-gold-prestige.webp";
import emberGoldMask from "./assets/skins/ember-k7-gold-prestige-mask.webp";

const files = {
  "Gold Prestige": {
    0: [sparkGold, sparkGoldMask],
    2: [ridgeGold, ridgeGoldMask],
    3: [emberGold, emberGoldMask],
  },
};
const maps = new Map();
export const paintMap = (name, variant) => maps.get(name + variant) ?? null;

// Load them before the first picture of a gun, because pictures are kept.
export async function loadPaint() {
  const loader = new TextureLoader();
  await Promise.all(
    Object.entries(files).flatMap(([name, guns]) =>
      Object.entries(guns).map(async ([variant, urls]) => {
        try {
          const [color, mask] = await Promise.all(
            urls.map((url) => loader.loadAsync(url)),
          );
          color.colorSpace = SRGBColorSpace;
          color.anisotropy = 8;
          maps.set(name + variant, { color, mask });
        } catch (error) {
          console.warn("Painted skin unavailable, using the tile", name, error);
        }
      }),
    ),
  );
}
