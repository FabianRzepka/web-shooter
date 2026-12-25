import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export const patterns = {
  "Desert Dune": ["#806347", "#ae8c62", "#c5a77b", "#ddc59c"],
  "Forest Grid": ["#222a21", "#444c36", "#6a704b", "#938666"],
  "Jungle Tiger": ["#20271f", "#414430", "#70724b", "#af9e74"],
  "Urban Shard": ["#252b2e", "#434b50", "#687070", "#92958c"],
  // Muted orange, its shade, its light, worn black.
  "Sunset Tiger": ["#8e4c28", "#733b1f", "#a1623c", "#141517"],
  "Matte Black": ["#101113", "#131416", "#16171a", "#1a1b1e"],
  // Snow, drifts, thin ice, deep shade.
  "Arctic White": ["#e8ebec", "#b7bdc1", "#d2d7d9", "#9aa1a6"],
  // Body, then the handguard fade from deep to light amber.
  "Amber Fade": ["#383a42", "#7a3309", "#b45a12", "#d48a26"],
  // Smoked shell, fine lines, warm grey, ice blue.
  "Frost Circuit": ["#33363b", "#b4babb", "#7d746c", "#72b2c9"],
  // Black body, engraving, polished gold, its highlight.
  "Gold Prestige": ["#0f1011", "#a5761f", "#d99a1c", "#ffd36a"],
};
// Finishes that hide the camouflage webbing.
export const plainSkins = [
  "Sunset Tiger",
  "Matte Black",
  "Arctic White",
  "Amber Fade",
  "Frost Circuit",
  "Gold Prestige",
];

// Bits correspond to the four paint channels in the imported weapon geometry.
export const rifleZones = ["Stock", "Handguard", "Receiver", "Magazine"];
export const pistolZones = ["Grip", "Frame", "Slide", "Mag base"];
const presets = {
  "Desert Dune": 3,
  "Forest Grid": 11,
  "Jungle Tiger": 7,
  "Urban Shard": 12,
  // The magazine stays dark on these two.
  "Sunset Tiger": 7,
  "Matte Black": 15,
  "Arctic White": 7,
  "Amber Fade": 15,
  "Frost Circuit": 15,
  "Gold Prestige": 15,
};
const legacy = new Map([
  ["Ember Tiger", "Jungle Tiger"],
  ["Ice Shard", "Urban Shard"],
  ["Gold Contour", "Sunset Tiger"],
  ["Night Topo", "Sunset Tiger"],
  ["Amber Truss", "Amber Fade"],
]);
// What a skin was called before, because saves may still hold those keys.
export const formerNames = (name) =>
  [...legacy].filter(([, next]) => next === name).map(([old]) => old);
export function skinChoice(saved) {
  const raw = typeof saved === "string" ? saved : saved?.name;
  const name = legacy.get(raw) ?? raw;
  if (typeof name !== "string" || !Object.hasOwn(patterns, name))
    return { name: "Default", mask: 0 };
  const mask = saved?.mask;
  return {
    name,
    mask:
      Number.isInteger(mask) && mask > 0 && mask <= 15 ? mask : presets[name],
  };
}

// Fine drafting lines on smoked plastic, seamless in both directions.
function circuit(ctx, size, colors, random) {
  const cell = 16;
  const at = (n) => Math.floor(random() * n) * cell;
  const wrapped = (draw) => {
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        ctx.save();
        ctx.translate(dx, dy);
        draw();
        ctx.restore();
      }
  };
  for (let i = 0; i < 16; i++) {
    const [x, y, w, h] = [at(32), at(32), 48 + at(9), 32 + at(5)];
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = i % 2 ? colors[2] : "#000";
    wrapped(() => ctx.fillRect(x, y, w, h));
  }
  ctx.strokeStyle = ctx.fillStyle = colors[1];
  // Long traces with one 45 degree step.
  for (let i = 0; i < 17; i++) {
    const [x, y, a, b] = [at(32), at(32), 48 + at(7), 48 + at(8)];
    const step = (random() < 0.5 ? -1 : 1) * cell * (1 + Math.floor(random() * 2));
    ctx.globalAlpha = 0.6 + 0.4 * random();
    ctx.lineWidth = i % 4 ? 2 : 3.5;
    wrapped(() => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + a, y);
      ctx.lineTo(x + a + Math.abs(step), y + step);
      ctx.lineTo(x + a + b, y + step);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, 7);
      ctx.fill();
    });
  }
  // Frames, tick rows and dot fields.
  for (let i = 0; i < 12; i++) {
    const [x, y] = [at(32), at(32)];
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    wrapped(() => {
      if (i % 3 === 0) ctx.strokeRect(x, y, 80, 32);
      else if (i % 3 === 1) for (let j = 0; j < 12; j++) ctx.fillRect(x + j * 7, y, 2.5, 18);
      else for (let j = 0; j < 28; j++) ctx.fillRect(x + (j % 7) * 8, y + Math.floor(j / 7) * 8, 4, 4);
    });
  }
  ctx.globalAlpha = 1;
}
// Large snow camouflage with crisp edges, seamless in both directions.
function drifts(ctx, size, colors, random) {
  const cells = 10,
    layers = [0, 1, 2, 3].map(() =>
      Array.from({ length: cells * cells }, () => random()),
    );
  const smooth = (t) => t * t * (3 - 2 * t);
  // Value noise that repeats after the tile.
  const noise = (layer, u, v) => {
    const x = Math.floor(u),
      y = Math.floor(v),
      s = smooth(u - x),
      t = smooth(v - y);
    const at = (i, j) =>
      layers[layer][
        ((((y + j) % cells) + cells) % cells) * cells +
          ((((x + i) % cells) + cells) % cells)
      ];
    return (
      (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) +
      (at(0, 1) * (1 - s) + at(1, 1) * s) * t
    );
  };
  const rgb = colors.map((hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  );
  const pixels = ctx.createImageData(size, size),
    edge = (value, at) => Math.min(1, Math.max(0, (value - at) / 0.012 + 0.5));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x * cells) / size,
        v = (y * cells) / size;
      const du = 1.5 * (noise(1, u, v) - 0.5),
        dv = 1.5 * (noise(2, u, v) - 0.5);
      const drift = edge(noise(0, u + du, v + dv), 0.53),
        ice = edge(noise(3, u + dv, v - du), 0.66);
      for (let c = 0; c < 3; c++) {
        const snow = rgb[0][c] + (rgb[2][c] - rgb[0][c]) * ice;
        pixels.data[(y * size + x) * 4 + c] = snow + (rgb[1][c] - snow) * drift;
      }
      pixels.data[(y * size + x) * 4 + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
}
// Orange tongues on worn black: they fork, lean both ways and run out into
// points. Seamless in both directions.
function stripes(ctx, size, colors, random) {
  const rgb = colors.map((hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  );
  const { sin, cos, PI } = Math;
  // Waves of nearly one length whose sum breaks the stripes into forks. Whole
  // numbers keep the tile seamless.
  const waves = [
    [9, 3, 1, 0.4],
    [9, -4, 0.9, 2.1],
    [8, 6, 0.55, 4.4],
    [10, 0, 0.5, 5.3],
    [7, -6, 0.45, 1.2],
  ];
  const pixels = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x * 2 * PI) / size,
        v = (y * 2 * PI) / size;
      const bent = u + 0.09 * sin(3 * v + sin(u)) + 0.025 * sin(11 * v + 2 * u),
        risen = v + 0.07 * sin(4 * u + cos(2 * v));
      let sum = 0;
      for (const [across, up, weight, start] of waves)
        sum += weight * cos(across * bent + up * risen + start);
      const orange = Math.min(1, Math.max(0, (sum - 0.12) / 0.16 + 0.5)),
        tint = sin(2 * u + 3 * v + 1.5 * sin(3 * u - v));
      const other = tint < 0 ? rgb[1] : rgb[2],
        i = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) {
        const coat = rgb[0][c] + (other[c] - rgb[0][c]) * 0.5 * Math.abs(tint);
        pixels.data[i + c] = rgb[3][c] + (coat - rgb[3][c]) * orange;
      }
      pixels.data[i + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  // Dust and short scratches.
  for (let i = 0; i < 2600; i++) {
    ctx.globalAlpha = 0.08 + 0.16 * random();
    ctx.fillStyle = colors[i % 3 ? 3 : 1];
    const grain = 1 + 2 * random();
    ctx.fillRect(random() * (size - 3), random() * (size - 3), grain, grain);
  }
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = 16 + random() * (size - 32),
      y = 16 + random() * (size - 32),
      turn = random() * PI,
      long = 4 + 10 * random();
    ctx.globalAlpha = 0.2 + 0.25 * random();
    ctx.strokeStyle = colors[i % 2 ? 3 : 1];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + long * cos(turn), y + long * sin(turn));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// Scrollwork for Gold Prestige: vines that curl into spirals and carry small
// leaves, seamless in both directions.
function engraving(ctx, size, colors, random) {
  ctx.strokeStyle = ctx.fillStyle = colors[1];
  ctx.lineCap = "round";
  const wrapped = (draw) => {
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        ctx.save();
        ctx.translate(dx, dy);
        draw();
        ctx.restore();
      }
  };
  const leaf = (x, y, angle, length) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.45, -length * 0.38, length, 0);
    ctx.quadraticCurveTo(length * 0.45, length * 0.16, 0, 0);
    ctx.fill();
    ctx.restore();
  };
  const curl = (x, y, radius, start, side) => {
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        r = radius * (1 - t) ** 0.8 + 2,
        a = start + side * t * 9.4;
      ctx[i ? "lineTo" : "moveTo"](x + r * Math.cos(a), y + r * Math.sin(a));
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, 7);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = start + side * i * 0.74,
        r = radius * (1 - (i * 0.74) / 9.4) ** 0.8;
      leaf(
        x + r * Math.cos(a),
        y + r * Math.sin(a),
        a + side * 0.75,
        radius * 0.34,
      );
    }
  };
  // Long vines that swing up and down, with a scroll of its own size in most
  // of the bends.
  const rows = 5,
    bends = 6,
    step = size / bends,
    tall = size / rows;
  for (let row = 0; row < rows; row++)
    for (let k = 0; k < bends; k++) {
      const x = (k + ((row * 2) % 3) / 3) * step,
        y = (row + 0.5) * tall,
        side = k % 2 ? -1 : 1,
        radius = tall * (0.16 + 0.24 * random()),
        bare = random() < 0.22;
      wrapped(() => {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - step / 2, y);
        ctx.quadraticCurveTo(x, y - side * tall * 0.9, x + step / 2, y);
        ctx.stroke();
        leaf(x + step / 2, y, side * 0.7, tall * 0.24);
        leaf(x + step / 2, y, Math.PI + side * 0.9, tall * 0.18);
        ctx.lineWidth = 2.4;
        if (!bare) curl(x, y + side * tall * 0.08, radius, -side * 1.6, side);
      });
    }
}
function engravingSwatch(lines, colors) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(lines, 0, 0, 512, 512, 0, 0, 512, 512);
  const shine = ctx.createLinearGradient(230, 0, 330, 512);
  [colors[1], colors[3], colors[2], "#8a5a10"].forEach((color, i) =>
    shine.addColorStop(i / 3, color),
  );
  ctx.fillStyle = shine;
  ctx.fillRect(230, 0, 282, 512);
  ctx.fillStyle = colors[0];
  for (const y of [60, 231, 402])
    for (const x of [262, 392]) ctx.fillRect(x, y, 92, 34);
  return canvas;
}
function redSwatch(cloth) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = cloth.width;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(cloth, 0, 0);
  ctx.strokeStyle = "#e0262c";
  ctx.lineWidth = 7;
  for (const y of [60, 231, 402]) {
    ctx.beginPath();
    ctx.moveTo(0, y + 80);
    ctx.lineTo(150, y + 80);
    ctx.lineTo(220, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  return canvas;
}
// The menu shows all parts of this finish, the weapon samples only the lines.
function circuitSwatch(lines, colors) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = lines.width;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(lines, 0, 0);
  ctx.fillStyle = colors[3];
  ctx.fillRect(0, 0, 120, 512);
  ctx.fillStyle = colors[2];
  for (const y of [0, 171, 342]) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(68, y);
    ctx.lineTo(108, y + 171);
    ctx.lineTo(68, y + 171);
    ctx.fill();
  }
  ctx.fillStyle = "#e3e8e8";
  for (let i = 0; i < 4; i++) ctx.fillRect(130 + i * 36, 0, 28, 512);
  return canvas;
}

// Both the swatch and the weapon sample the same seamless tile.
const tiles = new Map();
export function skinTile(name) {
  if (!Object.hasOwn(patterns, name)) return null;
  if (tiles.has(name)) return tiles.get(name);
  const canvas = document.createElement("canvas");
  // Fine engraving needs more pixels.
  const size = (canvas.width = canvas.height =
    name === "Gold Prestige" ? 1024 : 512);
  const ctx = canvas.getContext("2d");
  const colors = patterns[name];
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, size, size);
  let seed = 53;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  if (name === "Matte Black") {
    // Carbon twill under a little dust.
    for (let y = 0; y < size; y += 4)
      for (let x = 0; x < size; x += 4) {
        ctx.fillStyle = (x + y) % 16 < 8 ? "#1d1e22" : "#0e0f11";
        ctx.fillRect(x, y, 4, 4);
      }
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = colors[1 + Math.floor(random() * 3)];
      ctx.fillRect(random() * size, random() * size, 3, 3);
    }
    ctx.globalAlpha = 1;
  } else if (name === "Amber Fade") {
    // Swatch only. The weapon shader draws the fade along the handguard.
    ctx.fillRect(0, 0, size, size);
    const fade = ctx.createLinearGradient(size * 0.2, 0, size, 0);
    colors.slice(1).forEach((color, i) => fade.addColorStop(i / 2, color));
    ctx.fillStyle = fade;
    ctx.fillRect(size * 0.2, 0, size, size);
    ctx.fillStyle = colors[2];
    for (const y of [60, 231, 402]) ctx.fillRect(22, y, 58, 14);
  } else if (name === "Arctic White") {
    drifts(ctx, size, colors, random);
  } else if (name === "Sunset Tiger") {
    stripes(ctx, size, colors, random);
  } else if (name === "Frost Circuit") {
    circuit(ctx, size, colors, random);
  } else if (name === "Gold Prestige") {
    engraving(ctx, size, colors, random);
  } else if (name === "Urban Shard" || name === "Forest Grid") {
    const grid = name === "Forest Grid";
    for (let i = 0; i < (grid ? 320 : 85); i++) {
      const x = Math.floor(random() * 32) * 16,
        y = Math.floor(random() * 32) * 16;
      const w = 16 * (1 + Math.floor(random() * (grid ? 4 : 11)));
      const h = 16 * (1 + Math.floor(random() * (grid ? 3 : 6)));
      ctx.fillStyle = colors[Math.floor(random() * 4)];
      for (const dx of [x, x - size])
        for (const dy of [y, y - size]) {
          if (grid) ctx.fillRect(dx, dy, w, h);
          else {
            ctx.beginPath();
            ctx.moveTo(dx, dy + h);
            ctx.lineTo(dx + w, dy);
            ctx.lineTo(dx + w * 0.68, dy + h * 0.81);
            ctx.fill();
          }
        }
    }
  } else {
    const tiger = name === "Jungle Tiger";
    const rgb = colors.map((hex) =>
      [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
    );
    const pixels = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x * 2 * Math.PI) / size,
          v = (y * 2 * Math.PI) / size;
        const field =
          Math.sin(2 * u + Math.cos(v)) +
          Math.cos(3 * v + Math.sin(2 * u)) +
          0.35 * Math.sin(5 * u + 4 * v);
        const phase =
          (7 * u + 3 * v + 1.6 * field + 0.27 * Math.sin(13 * v + u)) /
          (2 * Math.PI);
        const f = phase - Math.floor(phase);
        const dune =
          field +
          0.12 * Math.sin(17 * u + 13 * v) +
          0.05 * Math.sin(29 * v - 19 * u);
        const band = tiger
          ? f < 0.47
            ? 0
            : f < 0.62
              ? 1
              : f < 0.91
                ? 2
                : 3
          : dune < -1.32
            ? 0
            : dune < -0.25
              ? 1
              : dune < 1.18
                ? 2
                : 3;
        const i = (y * size + x) * 4;
        pixels.data.set(rgb[band], i);
        pixels.data[i + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
  }
  const tile = new CanvasTexture(canvas);
  if (name === "Matte Black") tile.userData.swatch = redSwatch(canvas);
  if (name === "Frost Circuit")
    tile.userData.swatch = circuitSwatch(canvas, colors);
  if (name === "Gold Prestige")
    tile.userData.swatch = engravingSwatch(canvas, colors);
  tile.colorSpace = SRGBColorSpace;
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.anisotropy = 4;
  tiles.set(name, tile);
  return tile;
}

// Palette IDs and longitudinal coordinates come from scripts/props.py.
// Leave steel hardware, sights, barrel, rubber and pins in their factory finish.
export function paintChannel(id, part, color, forward, height) {
  if (part === 1) return color === 1 ? 3 : -1;
  if (id === 1) {
    if (color === 6 && height < -0.05) return 0;
    if (color === 4) return height < -0.06 ? 0 : 1;
    return color === 1 && height > -0.04 ? 2 : -1;
  }
  if (height > 0.09 || forward > (id === 2 ? 0.68 : 0.555)) return -1;
  if ([4, 5, 6, 9, 10, 14, 15].includes(color)) {
    if (forward < -0.05) return 0;
    if (id === 2 && forward < 0.23) return 2;
    return 1;
  }
  if (color !== 1 || forward > 0.29) return -1;
  if (forward < -0.08) return 0;
  if (forward < 0.055 && height < -0.055) return -1;
  return height > -0.085 ? 2 : -1;
}
