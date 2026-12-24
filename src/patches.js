import * as T from "three";

// Shared badges: one for both shoulders, one for the back of the helmet.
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
};
export const patchNames = Object.keys(draw);
export const shoulderPatch = badge();
export const helmetPatch = badge();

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
