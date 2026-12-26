import * as T from "three";

// Leaves people out of the picture who stand completely behind a solid wall.
// The test runs for every frame with its own camera, so nobody appears late.
// Shadows are not affected: everybody is back before their maps are drawn.
// Hiding scenery the same way through occlusion queries saved a quarter of the
// triangles but no frame time, so scenery only has the frustum and its LOD.

// Does a wall cover the whole box from this eye? What a convex solid hides is
// convex too, so the eight corners decide for everything between them.
export function covers(wall, eye, lo, hi) {
  const { min, max } = wall;
  for (let i = 0; i < 8; i++) {
    let near = 0,
      far = 1;
    for (const axis of ["x", "y", "z"]) {
      const from = eye[axis],
        way = (i & { x: 1, y: 2, z: 4 }[axis] ? hi : lo)[axis] - from,
        // The ground closes the gap below a wall.
        a = axis === "y" ? -20 : min[axis],
        b = max[axis];
      if (Math.abs(way) < 1e-9) {
        if (from < a || from > b) return false;
        continue;
      }
      const s = (a - from) / way,
        t = (b - from) / way;
      near = Math.max(near, Math.min(s, t));
      far = Math.min(far, Math.max(s, t));
      if (near > far) return false;
    }
    // An eye inside the wall would find everything covered.
    if (!near) return false;
  }
  return true;
}

// Walls that are as solid to the eye as they are to a bullet.
export const solidWalls = (walls) =>
  walls.filter(
    (w) => !w.angle && w.y === 0 && w.h >= 2 && Math.max(w.w, w.d) >= 3 && Math.min(w.w, w.d) > 0.15,
  );

// A standing or crouching person with a gun, in metres around the root.
const reach = 1.15,
  top = 2.15;
const lo = new T.Vector3(),
  hi = new T.Vector3();
export function hiddenPerson(at, eye, walls, last) {
  lo.set(at.x - reach, at.y - 0.1, at.z - reach);
  hi.set(at.x + reach, at.y + top, at.z + reach);
  // The wall of the last frame nearly always still covers.
  if (last && covers(last.bounds, eye, lo, hi)) return last;
  for (const w of walls) if (covers(w.bounds, eye, lo, hi)) return w;
  return null;
}

export function occlusion(scene, camera) {
  let walls = [],
    people = [];
  const away = [],
    eye = new T.Vector3();
  // Three updates an LOD while it collects what to draw. As the last child it
  // brings everybody back before the shadows are drawn.
  const curtain = new T.LOD();
  curtain.update = () => {
    for (const root of away) root.visible = true;
    away.length = 0;
  };
  scene.add(curtain);
  scene.onBeforeRender = (_, __, view) => {
    if (!people.length || view !== camera) return;
    if (scene.children.at(-1) !== curtain) scene.add(curtain);
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (const b of people) {
      b.behind = b.hp > 0 && b.root.visible ? hiddenPerson(b.root.position, eye, walls, b.behind) : null;
      if (!b.behind || api.dry) continue;
      b.root.visible = false;
      away.push(b.root);
    }
  };
  const api = {
    // Decide without hiding, for tests.
    dry: false,
    // The walls and the people of a raid that begins.
    watch(all, bots) {
      walls = solidWalls(all);
      people = bots;
    },
    stop() {
      for (const b of people) b.behind = null;
      people = [];
    },
    get hidden() {
      return people.filter((b) => b.behind);
    },
  };
  return api;
}
