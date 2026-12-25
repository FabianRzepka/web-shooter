// Pictures of outfits, prints, patches, goggles and weapon skins for the unlock lists,
// made by scripts/look-pictures.mjs. Clothes that the player put together are
// not in here and are drawn live.
import atlasUrl from "./assets/looks/looks.webp";
import frames from "./assets/looks/looks.json";

let sheet;
const cut = new Map();
// Url of the picture for "kind:name", or null.
export async function lookPicture(key) {
  const frame = frames[key];
  if (!frame) return null;
  if (!cut.has(key)) {
    sheet ??= (async () => {
      const image = new Image();
      image.src = atlasUrl;
      await image.decode();
      return image;
    })();
    const [x, y, w, h] = frame,
      canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(await sheet, x, y, w, h, 0, 0, w, h);
    cut.set(key, canvas.toDataURL());
  }
  return cut.get(key);
}
