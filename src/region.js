import { buildings, roads } from "./world.js";
import { locations } from "./locations.js";
import { limit, north, south, tunnels } from "./sector.js";

// Metres of the raid map in canvas pixels, and its centre on the chart.
const scale = 2.9,
  centerX = 600,
  centerY = 485;

// Render the regional chart once. The roads and buildings in the central area
// use the same coordinates as the playable location.
export function drawRegion(canvas, trees) {
  if (canvas.dataset.ready) return;
  const c = canvas.getContext("2d");
  const w = 1200,
    h = 940;
  canvas.width = w;
  canvas.height = h;
  let seed = 547;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const field = (x, y) =>
    Math.sin(x * 0.021 + Math.sin(y * 0.013) * 1.6) +
    Math.cos(y * 0.024 + Math.cos(x * 0.008) * 2) +
    0.55 * Math.cos((x - y) * 0.036) +
    0.19 * Math.sin(y * 0.11 + x * 0.033);
  const colors = [
    [24, 53, 70],
    [31, 71, 86],
    [39, 89, 101],
    [62, 102, 106],
    [58, 91, 84],
    [63, 104, 89],
    [74, 115, 91],
    [94, 127, 99],
    [101, 133, 109],
    [118, 146, 122],
    [140, 157, 133],
    [165, 180, 158],
    [189, 198, 181],
  ];
  const data = c.createImageData(w, h);
  const elevation = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = x + y * w;
      const dx = (x - 569) / 571,
        dy = (y - 471) / 527;
      const z =
        8.4 -
        6.3 * (dx * dx + dy * dy) +
        0.75 * field(x, y) +
        1.4 * Math.sin(x * 0.006 + y * 0.008) +
        0.6 * Math.sin(x * 0.007 - y * 0.017);
      elevation[i] = z;
      const band = Math.max(0, Math.min(colors.length - 1, Math.floor(z)));
      const col = colors[band];
      const light =
        (random() - 0.5) * 8 +
        (z > 4 ? ((elevation[i - w - 1] ?? z) - z) * 95 : 0) +
        (z % 1 < 0.052 ? 11 : 0);
      for (let k = 0; k < 3; k++) data.data[4 * i + k] = col[k] + light;
      data.data[4 * i + 3] = 255;
    }
  c.putImageData(data, 0, 0);
  c.lineJoin = c.lineCap = "round";
  for (let j = 0; j < 8000; j++) {
    const x = (random() * w) | 0,
      y = (random() * h) | 0;
    if (
      elevation[y * w + x] < 4 ||
      elevation[y * w + x] > 9 ||
      field(x * 0.65, y * 0.7) < 0
    )
      continue;
    c.fillStyle = "#123e3861";
    c.beginPath();
    c.arc(x, y, random() * 7 + 1, 0, Math.PI * 2);
    c.fill();
  }
  const river = new Path2D(
    "M275 -10 C151 85 115 148 242 234 S264 371 198 477 Q106 606 257 686 T391 956",
  );
  for (const [color, size] of [
    ["#99b3a5", 34],
    ["#2a606d", 31],
    ["#275267", 24],
  ]) {
    c.strokeStyle = color;
    c.lineWidth = size;
    c.stroke(river);
  }
  c.save();
  c.translate(centerX, centerY);
  c.scale(scale, scale);
  for (const [x, z] of trees) {
    c.fillStyle = "#193c37a8";
    c.beginPath();
    c.arc(x, z, 1.3, 0, 7);
    c.fill();
  }
  const paths = roads;
  for (const [color, size] of [
    ["#304440", 1.24],
    ["#d2c49c", 0.74],
  ]) {
    for (const path of paths) {
      c.beginPath();
      for (const [x, y] of path) c.lineTo(x, y);
      c.strokeStyle = color;
      c.lineWidth = size;
      c.stroke();
    }
  }
  for (const [x, y, a, b] of buildings) {
    c.fillStyle = "#26393b";
    c.fillRect(x - a * 0.33, y - b * 0.33, a * 0.73, b * 0.76);
    c.fillStyle = "#d3ccb1";
    c.fillRect(x - a * 0.35, y - b * 0.39, a * 0.68, b * 0.69);
    c.fillStyle = "#8e998a";
    c.fillRect(x, y - b * 0.39, a * 0.33, b * 0.69);
  }
  c.restore();
  const shade = c.createRadialGradient(600, 470, 140, 600, 470, 710);
  shade.addColorStop(0, "#08233324");
  shade.addColorStop(1, "#041b2ca0");
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#d9fff736";
  c.lineWidth = 1;
  c.fillStyle = "#e1fffdae";
  c.font = "bold 17px monospace";
  for (let n = 0; n < 10; n++) {
    c.beginPath();
    c.moveTo(n * 120, 0);
    c.lineTo(n * 120, h);
    c.moveTo(0, n * 120);
    c.lineTo(w, n * 120);
    c.stroke();
    c.fillText(String.fromCharCode(65 + n), n * 120 + 51, 27);
    if (n < 8) c.fillText(n + 1, 15, n * 120 + 61);
  }
  c.setLineDash([12, 10]);
  c.lineWidth = 3;
  c.strokeStyle = "#ffde7da6";
  c.strokeRect(
    centerX - limit * scale,
    centerY + north * scale,
    2 * limit * scale,
    (south - north) * scale,
  );
  c.font = "bold 18px monospace";
  c.fillStyle = "#ffedac";
  c.fillText("07", centerX - limit * scale + 10, centerY + north * scale + 25);
  c.fillStyle = "#e1fffa99";
  c.font = "bold 19px monospace";
  c.fillText("N O R T H   R I D G E", 460, 104);
  c.fillText("S O U T H   B A S I N", 510, 878);
  c.textAlign = "center";
  for (const { name, x, z, d } of locations)
    c.fillText(name, centerX + x * scale, centerY + (z - d / 2) * scale - 7);
  c.fillStyle = "#8fffd0";
  for (const { name, x, z } of tunnels)
    c.fillText(name, centerX + x * scale, centerY + z * scale - 24);
  canvas.dataset.ready = "1";
}
