// Small picture of the two-tone camouflage for the picker of own outfits. It
// follows the look of the print on the clothes, not its exact blotches.
const size = 96,
  pictures = new Map();
const noise = (seed) => {
  // Smooth value noise on a grid that repeats, so that the tile has no seam.
  const cells = 6,
    at = (x, y) => {
      const n = Math.sin((x % cells) * 127.1 + (y % cells) * 311.7 + seed) * 43758.5453;
      return n - Math.floor(n);
    };
  const ease = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * cells,
      y = v * cells,
      i = Math.floor(x),
      j = Math.floor(y),
      a = ease(x - i),
      b = ease(y - j);
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    );
  };
};
export function camoPicture(cloth, tone) {
  const key = cloth + tone;
  if (!pictures.has(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const g = canvas.getContext("2d"),
      wide = noise(3);
    g.fillStyle = cloth;
    g.fillRect(0, 0, size, size);
    g.fillStyle = tone;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (wide(x / size, y / size) > 0.56) g.fillRect(x, y, 1, 1);
    pictures.set(key, "url(" + canvas.toDataURL() + ")");
  }
  return pictures.get(key);
}
