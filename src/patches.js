import * as T from "three";

// Shared badges: one for both shoulders, one for the back of the helmet.
// Every operator model uses the same materials, so a choice only redraws
// a small canvas.
const W = 128,
  H = 96;
function badge() {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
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

const draw = {
  Flag(g) {
    cloth(g, "#e8e4dc", "#3a3d38");
    g.fillStyle = "#c22433";
    g.fillRect(6, H / 2, W - 12, H / 2 - 6);
    g.fillStyle = "#3a3d38";
    g.fillRect(0, H - 6, W, 6);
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
    cloth(g, "#4a5135", "#23261b");
    g.fillStyle = "#d9d2b4";
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 14 : 34,
        a = -Math.PI / 2 + (k * Math.PI) / 5;
      g.lineTo(W / 2 + r * Math.cos(a), H / 2 + 2 + r * Math.sin(a));
    }
    g.closePath();
    g.fill();
  },
  Medic(g) {
    cloth(g, "#e9e6df", "#5c5d5a");
    g.fillStyle = "#c62a30";
    g.fillRect(W / 2 - 11, 18, 22, H - 36);
    g.fillRect(W / 2 - 30, H / 2 - 11, 60, 22);
  },
  Skull(g) {
    cloth(g, "#1f2226", "#0d0e10");
    g.fillStyle = "#dcd8cc";
    g.beginPath();
    g.ellipse(W / 2, 42, 25, 23, 0, 0, 7);
    g.fill();
    g.fillRect(W / 2 - 15, 52, 30, 22);
    g.fillStyle = "#1f2226";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(W / 2 + s * 10, 44, 7, 8, 0, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.moveTo(W / 2, 52);
    g.lineTo(W / 2 - 4, 60);
    g.lineTo(W / 2 + 4, 60);
    g.fill();
    for (let k = -1; k <= 1; k++) g.fillRect(W / 2 + k * 8 - 1, 66, 2, 8);
  },
  Wolf(g) {
    cloth(g, "#3b4652", "#1b2027");
    g.fillStyle = "#c9cfd4";
    g.beginPath();
    for (const [x, y] of [
      [-30, -28],
      [-14, -12],
      [14, -12],
      [30, -28],
      [28, 2],
      [12, 24],
      [0, 32],
      [-12, 24],
      [-28, 2],
    ])
      g.lineTo(W / 2 + x, H / 2 + y - 2);
    g.closePath();
    g.fill();
    g.fillStyle = "#3b4652";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(W / 2 + s * 6, H / 2 - 4);
      g.lineTo(W / 2 + s * 18, H / 2 - 8);
      g.lineTo(W / 2 + s * 16, H / 2 - 1);
      g.fill();
    }
    g.beginPath();
    g.arc(W / 2, H / 2 + 22, 5, 0, 7);
    g.fill();
  },
};
export const patchNames = Object.keys(draw);
export const shoulderPatch = badge();
export const helmetPatch = badge();

// A small swatch image for the picker.
export function patchSwatch(name) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  draw[name](c.getContext("2d"));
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
    .setY(box.min.y + size.y * 0.74)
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
