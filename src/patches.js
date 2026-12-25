import * as T from "three";

// Shared badges: one for both shoulders, one for the back of the helmet and one
// for the backpack. The menu shows the operator mirrored, so no drawing holds
// text or numbers.
// Every operator model uses the same materials, so a choice only redraws
// a small canvas.
const W = 128,
  H = 96,
  // Pixels per unit of the drawings.
  fine = 2;
function badge() {
  const canvas = document.createElement("canvas");
  canvas.width = W * fine;
  canvas.height = H * fine;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new T.MeshStandardMaterial({
    map,
    roughness: 0.86,
    visible: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const ctx = canvas.getContext("2d");
  ctx.scale(fine, fine);
  return {
    material,
    set(name) {
      const known = Object.hasOwn(draw, name);
      material.visible = known;
      if (!known) return;
      ctx.clearRect(0, 0, W, H);
      draw[name](ctx);
      map.needsUpdate = true;
    },
  };
}

function cloth(g, color, border) {
  g.fillStyle = border;
  g.beginPath();
  g.roundRect(0, 0, W, H, 14);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(6, 6, W - 12, H - 12, 9);
  g.fill();
  // Stitched rim.
  g.strokeStyle = "#0006";
  g.setLineDash([5, 4]);
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(10, 10, W - 20, H - 20, 7);
  g.stroke();
  g.setLineDash([]);
}

// One shape of a drawing. `mirror` repeats it on the other side.
function shape(g, color, path, mirror) {
  g.fillStyle = color;
  g.fill(new Path2D(path));
  if (!mirror) return;
  g.save();
  g.translate(W, 0);
  g.scale(-1, 1);
  g.fill(new Path2D(path));
  g.restore();
}
function line(g, color, width, path) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  g.stroke(new Path2D(path));
  g.lineCap = "butt";
}

const draw = {
  "Dead Smile"(g) {
    cloth(g, "#1c1f23", "#e0b32a");
    g.fillStyle = "#a87c12";
    g.beginPath();
    g.arc(64, 48, 32, 0, 7);
    g.fill();
    g.fillStyle = "#e9bd33";
    g.beginPath();
    g.arc(62.5, 46.5, 29.5, 0, 7);
    g.fill();
    line(g, "#1c1f23", 4.5, "M47 33L57 43M57 33L47 43M71 33L81 43M81 33L71 43");
    line(g, "#1c1f23", 3.5, "M42 54C50 70 78 70 86 54");
    line(g, "#1c1f23", 2.6, "M48 56L45 64M56 60L54 69M64 62V71M72 60L74 69M80 56L83 64");
  },
  Hazard(g) {
    cloth(g, "#d8b326", "#26241e");
    g.fillStyle = "#1d1c19";
    const cx = W / 2,
      cy = H / 2;
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / 3;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, 34, a - 0.52, a + 0.52);
      g.closePath();
      g.fill();
    }
    g.fillStyle = "#d8b326";
    g.beginPath();
    g.arc(cx, cy, 10, 0, 7);
    g.fill();
    g.fillStyle = "#1d1c19";
    g.beginPath();
    g.arc(cx, cy, 6, 0, 7);
    g.fill();
  },
  Star(g) {
    cloth(g, "#434a30", "#1f2218");
    // Wings and a star of ten folded faces.
    shape(g, "#a9a27f", "M52 36C40 26 26 24 14 27C16 32 20 35 25 36C20 37 18 38 17 39C20 44 25 46 30 46C26 48 25 49 24 51C30 56 42 57 52 54Z", true);
    line(g, "#434a30", 1.6, "M25 36L48 41M30 46L48 47M103 36L80 41M98 46L80 47");
    for (let k = 0; k < 10; k++) {
      const at = (i) => {
        const r = i % 2 ? 13 : 32,
          a = -Math.PI / 2 + (i * Math.PI) / 5;
        return [64 + r * Math.cos(a), 49 + r * Math.sin(a)];
      };
      g.fillStyle = k % 2 ? "#efe6bd" : "#c4b57c";
      g.beginPath();
      g.moveTo(64, 49);
      g.lineTo(...at(k));
      g.lineTo(...at(k + 1));
      g.fill();
    }
  },
  Cobra(g) {
    cloth(g, "#1d2a22", "#0f1612");
    // Hood, throat and belly plates.
    shape(g, "#5f8f4e", "M64 13C54 13 47 18 43 26C27 31 22 48 36 60C45 67 50 73 50 85H78C78 73 83 67 92 60C106 48 101 31 85 26C81 18 74 13 64 13Z");
    shape(g, "#3b6136", "M43 28C32 34 30 47 40 56C46 61 51 64 53 70C53 58 47 50 45 42Z", true);
    shape(g, "#d8cf98", "M64 46C55 46 51 52 53 60C56 68 56 76 56 85H72C72 76 72 68 75 60C77 52 73 46 64 46Z");
    line(g, "#8d8a58", 2, "M53 57H75M55 65H73M56 73H72M56 80H72");
    // Head with the open mouth.
    shape(g, "#7cae63", "M64 13C54 13 47 19 45 28C45 35 50 40 54 43H74C78 40 83 35 83 28C81 19 74 13 64 13Z");
    shape(g, "#5a1720", "M53 36C57 33 71 33 75 36C76 46 71 52 64 52C57 52 52 46 53 36Z");
    shape(g, "#f4efdd", "M55 35L61 35L57.5 46Z", true);
    line(g, "#e4433f", 2, "M64 46V56M64 56L60.5 60M64 56L67.5 60");
    shape(g, "#ffc83a", "M48 25L60 30L52 33Z", true);
  },
  Skull(g) {
    cloth(g, "#1a1c20", "#0b0c0e");
    // Crossed bones behind a cracked skull.
    line(g, "#a39d8b", 6, "M28 70L100 28M28 28L100 70");
    for (const [x, y] of [[26, 25], [24, 31], [102, 25], [104, 31], [26, 73], [24, 67], [102, 73], [104, 67]]) {
      g.fillStyle = "#a39d8b";
      g.beginPath();
      g.arc(x, y, 4.6, 0, 7);
      g.fill();
    }
    shape(g, "#1a1c20", "M64 10C44 10 34 23 35 39C36 49 41 54 46 57L48 77H80L82 57C87 54 92 49 93 39C94 23 84 10 64 10Z");
    shape(g, "#e3decf", "M64 14C47 14 38 25 39 39C40 47 45 52 50 54L51 64C51 71 56 74 64 74C72 74 77 71 77 64L78 54C83 52 88 47 89 39C90 25 81 14 64 14Z");
    shape(g, "#b8b19d", "M39 39C40 47 45 52 50 54L51 64C52 60 53 55 52 52C46 49 42 45 39 39Z", true);
    shape(g, "#1a1c20", "M46 37C50 32 58 34 60 40C60 47 55 50 50 49C46 47 44 42 46 37ZM64 48L60 56L64 54.5Z", true);
    line(g, "#1a1c20", 1.8, "M52 62H76M56 58V70M60.5 59V72M64.8 59V72M69 59V72M73 58V70");
    line(g, "#1a1c20", 1.6, "M70 14L67 21L72 25L69 31");
  },
  Wolf(g) {
    cloth(g, "#26313d", "#11171d");
    shape(g, "#5c6b7a", "M28 12L52 27H76L100 12C101 28 99 38 94 47L99 57L87 62L76 78L64 86L52 78L41 62L29 57L34 47C29 38 27 28 28 12Z");
    // Ears, brow, cheeks and muzzle from dark to light.
    shape(g, "#2b3743", "M33 21L46 30L38 41C34 35 33 28 33 21Z", true);
    shape(g, "#8d9cab", "M64 25L54 29L58 48L64 74Z", true);
    shape(g, "#cfd8df", "M40 50L53 53L58 66L64 76V84L54 76L45 61L36 57Z", true);
    shape(g, "#11171d", "M41 38L58 46L55 52L45 48Z", true);
    shape(g, "#ffc83a", "M46.5 43L56 47L53.5 49.5L48 47.5Z", true);
    shape(g, "#11171d", "M57 66H71L67.5 72L64 74L60.5 72Z");
    line(g, "#11171d", 1.8, "M64 73V79M56 77L64 79L72 77");
  },
  Ace(g) {
    cloth(g, "#15171b", "#c6a045");
    shape(g, "#e6e0cf", "M64 11C69 26 97 34 97 54C97 68 79 73 69 62C69 71 73 77 80 83H48C55 77 59 71 59 62C49 73 31 68 31 54C31 34 59 26 64 11Z");
    // Skull cut into the spade.
    shape(g, "#15171b", "M46 44C52 39 60 42 60.5 49C60 56 53 59 48 56C44 53 43 48 46 44ZM64 54L60 62L64 60.5Z", true);
    line(g, "#15171b", 2, "M60 67V76M64 67V77M68 67V76");
    line(g, "#e6e0cf", 2.6, "M16 32L21 18L26 32M18 27.5H24M102 64L107 78L112 64M104 68.5H110");
  },
  Reaper(g) {
    cloth(g, "#241f2c", "#0c0a10");
    // Scythe behind the hood.
    line(g, "#7a5a3c", 4, "M103 84L93 15");
    shape(g, "#cdd3d8", "M97 13C76 5 43 7 19 29C44 19 70 19 95 24Z");
    shape(g, "#8a929a", "M95 24C70 19 44 19 19 29C44 23 70 23 94 27.5Z");
    shape(g, "#0c0a10", "M64 13C45 16 35 34 33 56C32 68 27 77 20 84H108C101 77 96 68 95 56C93 34 83 16 64 13Z");
    shape(g, "#5a5170", "M64 17C48 20 39 36 37 57C36 68 32 77 27 84H50C44 76 42 66 43 55C44 40 52 28 64 25Z", true);
    shape(g, "#3d364e", "M41 58C39 68 36 77 32 84H40C40 74 40 66 41 58Z", true);
    shape(g, "#d9d3c3", "M64 33C54 33 49 41 50 51C51 57 54 60 56 61L57 70C59 74 69 74 71 70L72 61C74 60 77 57 78 51C79 41 74 33 64 33Z");
    shape(g, "#0c0a10", "M53 48L62 52C61 58 55 59 53 55ZM64 56L61.5 61L64 60Z", true);
    shape(g, "#ff4b3a", "M55.5 51.5L60.5 53.5L57 55.5Z", true);
    line(g, "#0c0a10", 1.5, "M58 66H70M61 63V70M64 63V71M67 63V70");
  },
  "Combat Duck"(g) {
    cloth(g, "#2f6f8f", "#17303d");
    // Rubber duck in a steel helmet, on three waves.
    shape(g, "#d99a14", "M30 58C30 78 46 82 64 82C86 82 100 74 101 54C94 60 86 60 80 57H40Z");
    shape(g, "#ffd23c", "M32 56C31 72 46 77 64 77C84 77 98 70 101 54C93 58 84 57 77 52L70 42H42C40 48 33 50 32 56Z");
    shape(g, "#ffd23c", "M36 38C36 26 45 20 55 20C66 20 74 28 74 39C74 50 66 57 55 57C44 57 36 49 36 38Z");
    shape(g, "#d99a14", "M66 62C74 68 86 67 92 61C89 71 72 74 66 62Z");
    shape(g, "#ef7d22", "M40 41C31 40 24 42 20 46C26 51 35 52 42 49Z");
    line(g, "#a94d10", 1.6, "M23 46.5C29 47.5 35 47 40 45.5");
    shape(g, "#4f5a37", "M32 33C32 19 42 12 55 12C69 12 79 20 79 34C64 30 46 30 32 33Z");
    shape(g, "#38412a", "M30 32C46 28 65 28 81 33V37C65 33 46 33 30 36Z");
    line(g, "#7a8758", 2, "M42 20C46 17 52 16 57 16");
    g.fillStyle = "#15181a";
    g.beginPath();
    g.arc(49, 40, 3.6, 0, 7);
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(48, 39, 1.2, 0, 7);
    g.fill();
    line(g, "#bfe3ee", 2.6, "M16 79C22 74 28 74 34 79C40 84 46 84 52 79C58 74 64 74 70 79C76 84 82 84 88 79C94 74 100 74 108 79");
  },
  "Black Cat"(g) {
    cloth(g, "#5b2f73", "#1d1026");
    // A full moon behind the head.
    g.fillStyle = "#f0dc9a";
    g.beginPath();
    g.arc(64, 45, 35, 0, 7);
    g.fill();
    g.fillStyle = "#dcc47c";
    for (const [x, y, r] of [[37, 38, 4], [90, 55, 5], [84, 24, 3]]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    shape(g, "#121016", "M40 17L56 31H72L88 17C92 30 93 42 90 53C86 68 76 77 64 77C52 77 42 68 38 53C35 42 36 30 40 17Z");
    shape(g, "#6c3f58", "M43 25L52 33L43 39C42 34 42 29 43 25Z", true);
    shape(g, "#8be04e", "M43 47C48 41 56 43 59 51C53 55 46 54 43 47Z", true);
    shape(g, "#121016", "M51 43.5C53.5 47 53.5 51 51 54C48.8 51 48.8 47 51 43.5Z", true);
    shape(g, "#d98aa0", "M60 59H68L64 63.5Z");
    line(g, "#cfc7d6", 1.4, "M64 63.5V67M57 68C60 71 63 70 64 67C65 70 68 71 71 68M50 61L28 57M50 64.5L29 67M78 61L100 57M78 64.5L99 67");
  },
  "Gas Mask"(g) {
    cloth(g, "#4b4a2c", "#1b1b12");
    // Hood, rubber face, round glass and two filters.
    shape(g, "#2a2b22", "M64 11C43 11 31 27 31 46C31 62 37 74 46 85H82C91 74 97 62 97 46C97 27 85 11 64 11Z");
    shape(g, "#5d6152", "M64 18C48 18 39 30 39 45C39 58 47 66 53 74H75C81 66 89 58 89 45C89 30 80 18 64 18Z");
    shape(g, "#7b806c", "M64 18C54 18 47 22 43 29C50 25 57 24 64 24C71 24 78 25 85 29C81 22 74 18 64 18Z");
    for (const x of [51, 77]) {
      for (const [r, color] of [[11.5, "#1b1c17"], [8.8, "#b9e26a"], [5.4, "#e4ffa6"]]) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(x, 41, r, 0, 7);
        g.fill();
      }
      line(g, "#ffffffb0", 2, `M${x - 5} 38L${x - 1} 34`);
    }
    for (const x of [44, 84]) {
      for (const [r, color] of [[12, "#1b1c17"], [9.4, "#8a8f7c"], [6, "#3a3c31"]]) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(x, 67, r, 0, 7);
        g.fill();
      }
      line(g, "#8a8f7c", 1.6, `M${x - 3.5} 64.5H${x + 3.5}M${x - 4.5} 67H${x + 4.5}M${x - 3.5} 69.5H${x + 3.5}`);
    }
    shape(g, "#1b1c17", "M56 57H72L70 72H58Z");
    line(g, "#8a8f7c", 2, "M59.5 61H68.5M60 65H68M60.5 69H67.5");
  },
  "Night Owl"(g) {
    cloth(g, "#1b2745", "#0b101f");
    g.fillStyle = "#dfe6f5";
    for (const [x, y] of [[20, 22], [30, 40], [18, 60], [108, 24], [99, 42], [110, 62]])
      g.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
    shape(g, "#6b4c33", "M36 14C45 21 54 23 64 23C74 23 83 21 92 14C93 25 92 33 90 39C95 58 85 84 64 84C43 84 33 58 38 39C36 33 35 25 36 14Z");
    shape(g, "#4a3322", "M38 39C33 58 41 78 55 83C47 73 45 60 47 50Z", true);
    shape(g, "#caa877", "M64 56C54 56 50 62 51 69C53 78 58 82 64 82C70 82 75 78 77 69C78 62 74 56 64 56Z");
    line(g, "#6b4c33", 2, "M55 65L58 68L61 65L64 68L67 65L70 68L73 65M57 73L60.5 76L64 73L67.5 76L71 73");
    shape(g, "#e9d3a6", "M64 32C58 25 44 26 41 36C39 48 47 56 55 55C60 54 63 50 64 46Z", true);
    for (const x of [52, 76]) {
      for (const [r, color] of [[8.4, "#1a120c"], [7, "#ffb12e"], [3.6, "#120d09"]]) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(x, 41, r, 0, 7);
        g.fill();
      }
      g.fillStyle = "#fff";
      g.fillRect(x - 3, 37, 2.2, 2.2);
    }
    shape(g, "#e8871e", "M59.5 45H68.5L64 56Z");
    shape(g, "#4a3322", "M36 14C42 26 52 30 62 33C52 36 42 34 38 29Z", true);
  },
  Visitor(g) {
    cloth(g, "#10231f", "#07110f");
    g.fillStyle = "#cfeee2";
    for (const [x, y] of [[21, 20], [34, 14], [104, 18], [110, 38], [17, 44], [93, 12]])
      g.fillRect(x - 1, y - 1, 2, 2);
    // Light cone with a lost cow-sized crate in it.
    shape(g, "#9bff7a40", "M50 50H78L98 85H30Z");
    shape(g, "#c8ffae66", "M56 50H72L82 85H46Z");
    shape(g, "#9a6a35", "M56 65L70 62L74 73L60 76Z");
    line(g, "#5c3c1a", 1.8, "M56 65L74 73M70 62L60 76");
    shape(g, "#7fe6d0", "M46 34C47 21 55 15 64 15C73 15 81 21 82 34Z");
    shape(g, "#c9fff2", "M51 31C52 24 56 20 61 19C58 23 57 27 57 32Z");
    shape(g, "#2d5b2c", "M64 21C59 21 57 25 58 29C59 33 62 36 64 36C66 36 69 33 70 29C71 25 69 21 64 21Z");
    shape(g, "#e8ffd8", "M59.6 27.5C61.5 27 63 28.5 63 30.6C61 30.6 59.8 29.5 59.6 27.5Z", true);
    shape(g, "#5d6c72", "M22 43C30 34 46 31 64 31C82 31 98 34 106 43C98 52 82 55 64 55C46 55 30 52 22 43Z");
    shape(g, "#a9b8bd", "M24 42C33 35 48 33 64 33C80 33 95 35 104 42C93 45 80 46 64 46C48 46 35 45 24 42Z");
    g.fillStyle = "#ffd257";
    for (const [x, y] of [[36, 46.5], [50, 49.5], [64, 50.4], [78, 49.5], [92, 46.5]]) {
      g.beginPath();
      g.arc(x, y, 2.6, 0, 7);
      g.fill();
    }
  },
  Oni(g) {
    cloth(g, "#17181d", "#7d1518");
    // Horns, red face, brows and tusks.
    shape(g, "#e8dcc0", "M43 34C33 30 27 21 28 10C35 18 45 19 53 25Z", true);
    shape(g, "#b5a583", "M43 34C36 31 31 25 29 17C35 24 44 25 50 28Z", true);
    shape(g, "#8f1a1c", "M64 20C46 20 36 31 37 46C38 60 45 70 53 80L64 86L75 80C83 70 90 60 91 46C92 31 82 20 64 20Z");
    shape(g, "#cc2b28", "M64 23C50 23 41 32 41 45C42 56 48 64 55 72L64 77L73 72C80 64 86 56 87 45C87 32 78 23 64 23Z");
    shape(g, "#8f1a1c", "M64 25L59 33L64 41L69 33Z");
    shape(g, "#141013", "M42 38C49 34 57 38 62 45L60 48C54 43 48 42 43 44Z", true);
    shape(g, "#ffd23c", "M46 47C51 45 56 47 59 51C54 53 48 52 46 47Z", true);
    shape(g, "#141013", "M52.4 47.2L54.6 48L53.8 51.6L51.8 51Z", true);
    shape(g, "#8f1a1c", "M64 47L57 58C60 61 68 61 71 58Z");
    shape(g, "#141013", "M47 61C55 65 73 65 81 61C79 70 73 75 64 75C55 75 49 70 47 61Z");
    shape(g, "#f3ead4", "M51 73C49 67 49 62 51 57C55 61 57 66 56 71Z", true);
    shape(g, "#f3ead4", "M58 64H70V67.5H58ZM59 72.5H69V69.5H59Z");
    line(g, "#141013", 1.2, "M61 64V72.5M64 64V72.5M67 64V72.5");
  },
  Kraken(g) {
    cloth(g, "#0f3a4a", "#061a22");
    // Curled arms around a head with one angry look.
    const arms = "M50 56C38 54 25 58 21 48C19 41 26 37 30 42M52 62C42 66 34 78 23 73C17 69 21 62 27 65M57 65C54 74 50 83 41 82C36 81 37 75 42 76";
    for (const [color, width] of [["#7a2b1b", 8], ["#e0643a", 5]]) {
      line(g, color, width, arms);
      g.save();
      g.translate(W, 0);
      g.scale(-1, 1);
      line(g, color, width, arms);
      g.restore();
    }
    shape(g, "#7a2b1b", "M64 10C46 10 38 24 42 38C44 46 47 52 48 60C52 70 76 70 80 60C81 52 84 46 86 38C90 24 82 10 64 10Z");
    shape(g, "#e0643a", "M64 13C49 13 42 25 45 37C47 45 50 51 51 58C55 66 73 66 77 58C78 51 81 45 83 37C86 25 79 13 64 13Z");
    shape(g, "#f59a63", "M55 18C49 22 47 29 49 36C53 32 55 25 55 18Z");
    g.fillStyle = "#7a2b1b";
    for (const [x, y, r] of [[70, 21, 2.6], [76, 29, 2], [64, 27, 1.8]]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    shape(g, "#ffe27a", "M49 43C54 41 60 44 62 51C56 54 50 51 49 43Z", true);
    shape(g, "#120a08", "M55 45L58 47.5L56 51L54 49.5Z", true);
    shape(g, "#7a2b1b", "M47 40L63 47.5L62 51L48 44Z", true);
  },
  Phoenix(g) {
    cloth(g, "#2a1210", "#c96a18");
    // Spread wings in three layers of fire, tail and head.
    shape(g, "#a3230f", "M58 46C44 42 30 30 16 14C15 26 18 34 24 40L17 40C20 49 27 54 35 55L30 58C38 65 50 64 58 58Z", true);
    shape(g, "#e8641b", "M59 48C46 45 34 35 23 23C24 32 28 38 34 43L28 43C33 50 39 52 44 53L40 56C47 61 54 60 60 56Z", true);
    shape(g, "#ffc53a", "M60 51C51 49 43 43 36 36C38 42 42 46 47 49L43 49.5C48 54 55 55 61 54Z", true);
    shape(g, "#a3230f", "M64 52C55 60 54 72 44 84C54 82 58 78 60 74C60 79 61 83 64 87C67 83 68 79 68 74C70 78 74 82 84 84C74 72 73 60 64 52Z");
    shape(g, "#ffc53a", "M64 56C60 63 60 71 55 78C59 77 62 73 64 69C66 73 69 77 73 78C68 71 68 63 64 56Z");
    shape(g, "#e8641b", "M64 26C57 30 55 40 57 50C59 60 69 60 71 50C73 40 71 30 64 26Z");
    shape(g, "#ffc53a", "M64 36C60 40 59 47 61 53C62 57 66 57 67 53C69 47 68 40 64 36Z");
    shape(g, "#ffc53a", "M64 11C61 15 60 18 61 21C57 18 55 15 55 12C53 18 55 23 58 26C58 32 61 35 64 38C67 35 70 32 70 26C73 23 75 18 73 12C73 15 71 18 67 21C68 18 67 15 64 11Z");
    shape(g, "#fff1c4", "M61.5 30H66.5L64 38Z");
    shape(g, "#2a1210", "M59.5 26L63 28L60.5 29.6Z", true);
  },
};
export const patchNames = Object.keys(draw);
export const shoulderPatch = badge();
export const helmetPatch = badge();
export const packPatch = badge();

// A small swatch image for the picker.
export function patchSwatch(name) {
  const c = document.createElement("canvas");
  c.width = W * fine;
  c.height = H * fine;
  const ctx = c.getContext("2d");
  ctx.scale(fine, fine);
  draw[name](ctx);
  return c.toDataURL();
}

// Glue a badge to the back of a helmet: cast inward from behind and sit
// the plate on the first surface hit, facing along that surface normal.
const ray = new T.Raycaster();
export function helmetBadge(helmet) {
  helmet.updateWorldMatrix(true, true);
  const box = new T.Box3().setFromObject(helmet);
  if (box.isEmpty()) return;
  const size = box.getSize(new T.Vector3());
  const back = new T.Vector3(0, 0, 1).transformDirection(helmet.matrixWorld);
  // Aim at the shell dome above the rails and the strap counterweight.
  const origin = box
    .getCenter(new T.Vector3())
    .setY(box.min.y + size.y * 0.81)
    .addScaledVector(back, 1);
  ray.set(origin, back.clone().negate());
  const hit = ray.intersectObject(helmet, true)[0];
  if (!hit?.face) return;
  const toLocal = new T.Matrix4().copy(helmet.matrixWorld).invert();
  const point = hit.point.applyMatrix4(toLocal);
  const normal = hit.face.normal
    .clone()
    .transformDirection(hit.object.matrixWorld)
    .transformDirection(toLocal);
  const up = new T.Vector3(0, 1, 0).projectOnPlane(normal).normalize();
  const across = new T.Vector3().crossVectors(up, normal);
  const plate = new T.Mesh(
    patchGeometry(Math.max(0.09, size.x * 0.5), 0.088, 0.064),
    helmetPatch.material,
  );
  plate.matrixAutoUpdate = false;
  plate.matrix.makeBasis(across, up, normal);
  plate.matrix.setPosition(point.addScaledVector(normal, 0.003));
  helmet.add(plate);
}

// A plate bent around an upright cylinder.
function patchGeometry(radius, w, h) {
  return bentPlate(w, h, 1, (x) => Math.sqrt(radius * radius - x * x) - radius);
}
function bentPlate(w, h, rows, height) {
  const g = new T.PlaneGeometry(w, h, 8, rows);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, height(p.getX(i), p.getY(i)));
  g.computeVertexNormals();
  return g;
}

// Middle of the empty field on the lid of the larger packs, in their own space.
// The Scout pack has no room for a patch.
const packFields = { pack: [0.4555, 0.4078], militaryPack: [0.484, 0.3976] };
export function packBadge(pack, id) {
  const [y, z] = packFields[id];
  const plate = new T.Mesh(new T.PlaneGeometry(0.088, 0.066), packPatch.material);
  plate.position.set(0, y, z + 0.0012);
  plate.receiveShadow = true;
  plate.userData.badge = true;
  pack.add(plate);
}

// The badge of one shoulder lies on the patch field of the jacket. "field" holds
// the middle of the right one, the way it faces and its upper edge in metres,
// then how far it curves, so that no corner sinks into the cloth.
export function shoulderBadge(bone, side, field) {
  const [at, normal, up] = [0, 3, 6].map(
    (i) => new T.Vector3(side * field[i], field[i + 1], field[i + 2]),
  );
  const [across, along, twist] = field.slice(9);
  const patch = new T.Mesh(
    bentPlate(
      0.06,
      0.045,
      4,
      (x, y) => across * x * x + along * y * y + side * twist * x * y,
    ),
    shoulderPatch.material,
  );
  patch.matrixAutoUpdate = false;
  patch.receiveShadow = true;
  patch.matrix
    .makeBasis(new T.Vector3().crossVectors(up, normal), up, normal)
    .setPosition(at.addScaledVector(normal, 0.0016));
  bone.add(patch);
}
