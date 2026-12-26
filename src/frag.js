// The frag grenade: the hand that throws it, its flight, bounces and blast. No
// scene here. The caller passes `free(point, direction, length)`, the free way
// from a point, so tests can throw it in an empty room.
import { Vector3 } from "three";

// Seconds from the release to the blast.
export const fuse = 2.6;
// Meters with the full blast, and the edge where nothing is left of it.
export const core = 1.5;
export const reach = 7;
export const power = 130;
// Shots carry further than this, but a blast wakes everybody around.
export const blastNoise = 45;
// Metres per second along the view and upwards: overhand, and a lob from below
// for corners and doorways, which gets about two fifths as far.
const throws = [
  { speed: 15.5, loft: 2.6 },
  { speed: 7.6, loft: 2.9 },
];
const gravity = 14,
  radius = 0.06;

// One step of the flight. The same throw always takes the same path, at every
// frame rate, so the preview shows where the grenade will really go.
const beat = 1 / 90;
const beats = Math.round(fuse / beat);

export const newFrag = () => ({
  position: new Vector3(),
  // The place one step earlier, for a smooth picture between two steps.
  before: new Vector3(),
  velocity: new Vector3(),
  beats,
  spare: 0,
  bounce: 0,
});
// `push` is what the thrower's own movement adds.
export function throwFrag(from, direction, push = null, frag = newFrag(), near = false) {
  const { speed, loft } = throws[near ? 1 : 0];
  frag.position.copy(from);
  frag.before.copy(from);
  frag.velocity.copy(direction).normalize().multiplyScalar(speed);
  frag.velocity.y += loft;
  if (push) frag.velocity.add(push);
  frag.beats = beats;
  frag.spare = frag.bounce = 0;
  return frag;
}
// A bot aims at a place instead of along a view, high enough to pass over low
// cover. `short` is the share of the way left for bounces. Its fuse is longer,
// so that the player can run.
export const botFuse = 3.1;
export function lobFrag(from, to, short = 0, frag = newFrag()) {
  const dx = to.x - from.x,
    dz = to.z - from.z,
    time = 1.15 + 0.03 * Math.hypot(dx, dz),
    pace = (1 - short) / time;
  frag.position.copy(from);
  frag.before.copy(from);
  frag.velocity.set(dx * pace, (to.y - from.y) / time + (gravity * time) / 2, dz * pace);
  frag.beats = Math.round(botFuse / beat);
  frag.spare = frag.bounce = 0;
  return frag;
}
// The best of a few throws, by the place where it goes off. Null when none ends
// within `miss` metres and `hits(end)`. `path` and `sketch` are only scratch.
export function planLob(from, to, free, hits = () => true, miss = 3, path = newPath(), sketch = newFrag()) {
  let best = miss,
    found = null;
  for (const short of [0, 0.12, 0.24, 0.36, 0.48]) {
    const { end } = tracePath(path, lobFrag(from, to, short, sketch), free);
    const gap = Math.hypot(end.x - to.x, end.z - to.z);
    if (gap < best && hits(end)) {
      best = gap;
      found = short;
    }
  }
  return found;
}
export const fragLeft = (frag) => frag.beats * beat - frag.spare;
const axes = ["x", "z", "y"];
const axis = new Vector3();
// Walls are boxes, so every axis bounces on its own.
function fly(frag, free) {
  const { position, velocity } = frag;
  frag.before.copy(position);
  velocity.y -= gravity * beat;
  for (const k of axes) {
    const way = velocity[k] * beat;
    if (!way) continue;
    axis.set(0, 0, 0)[k] = Math.sign(way);
    const length = Math.abs(way) + radius;
    if (free(position, axis, length) >= length - 1e-6) {
      position[k] += way;
      continue;
    }
    const hit = Math.abs(velocity[k]);
    frag.bounce = Math.max(frag.bounce, hit);
    if (k === "y" && hit < 1.2) {
      // It rolls out instead of trembling on the ground.
      velocity.y = 0;
      const drag = Math.exp(-3.5 * beat);
      velocity.x *= drag;
      velocity.z *= drag;
      continue;
    }
    velocity.multiplyScalar(0.72);
    velocity[k] *= -0.55;
  }
  frag.beats--;
}
// `bounce` is the speed of the hardest contact in this step, for the sound.
// Returns true for the blast.
export function stepFrag(frag, dt, free) {
  frag.bounce = 0;
  frag.spare += dt;
  while (frag.beats > 0 && frag.spare >= beat - 1e-9) {
    fly(frag, free);
    frag.spare -= beat;
  }
  return frag.beats <= 0;
}
export const fragPlace = (frag, out) =>
  out.lerpVectors(frag.before, frag.position, Math.min(1, Math.max(0, frag.spare / beat)));

// The whole way of a throw as evenly spaced points, up to `size` of them, and
// the place where it goes off. Nothing here allocates after newPath().
export const newPath = (size = 72, gap = 0.42) => ({
  points: new Float32Array(size * 3),
  count: 0,
  size,
  gap,
  end: new Vector3(),
});
export function tracePath(path, frag, free) {
  const { points, size, gap } = path,
    { before, position, velocity } = frag;
  let next = gap;
  path.count = 0;
  while (frag.beats > 0) {
    fly(frag, free);
    const length = before.distanceTo(position);
    for (; next <= length && path.count < size; next += gap) {
      const t = next / length,
        i = 3 * path.count++;
      points[i] = before.x + (position.x - before.x) * t;
      points[i + 1] = before.y + (position.y - before.y) * t;
      points[i + 2] = before.z + (position.z - before.z) * t;
    }
    next -= length;
    // What is left of the roll is less than two centimetres.
    if (!velocity.y && Math.hypot(velocity.x, velocity.z) < 0.06) break;
  }
  path.end.copy(position);
  return path;
}

// The hand with the grenade: "away" (the gun goes down), "draw", "hold", "pull"
// (the pin and the arm drawn back, for as long as the button is held), "swing",
// "follow", "stow", or "" while a gun is out. Nothing goes off before the
// release at the end of the swing.
export const spans = { away: 0.12, draw: 0.36, pull: 0.42, swing: 0.14, follow: 0.38, stow: 0.17 };
export const newHand = () => ({
  phase: "",
  clock: 0,
  span: 1,
  pace: 1,
  // The button is down, and a click that came before the grenade was up.
  pressed: false,
  wanted: false,
  // The throw from below, and how far the arm has changed to it.
  near: false,
  low: 0,
  // Where the grenade leaves the hand.
  point: new Vector3(),
});
function enter(hand, phase) {
  hand.phase = phase;
  hand.clock = 0;
  hand.span = (spans[phase] ?? 1) * (["away", "draw", "stow"].includes(phase) ? hand.pace : 1);
}
export function drawHand(hand, pace = 1, bare = false) {
  hand.pace = pace;
  hand.pressed = hand.wanted = hand.near = false;
  hand.low = 0;
  enter(hand, bare ? "draw" : "away");
}
export function emptyHand(hand) {
  enter(hand, "");
  hand.pressed = hand.wanted = false;
}
export const handShare = ({ clock, span }) => Math.min(1, clock / span);
// Once the arm swings, the grenade cannot go back.
export const committed = ({ phase }) => phase === "swing" || phase === "follow";
export const aiming = ({ phase }) => ["away", "draw", "hold", "pull"].includes(phase);
export function pressHand(hand) {
  if (!aiming(hand)) return;
  hand.pressed = true;
  if (hand.phase === "hold") enter(hand, "pull");
  // A click during the draw counts as soon as the grenade is up.
  else if (hand.phase !== "pull") hand.wanted = true;
}
export const releaseHand = (hand) => void (hand.pressed = false);
export function switchHand(hand) {
  if (!aiming(hand)) return false;
  hand.near = !hand.near;
  return true;
}
// Back to the vest, unused.
export function stowHand(hand) {
  if (!aiming(hand)) return false;
  enter(hand, "stow");
  hand.pressed = hand.wanted = false;
  return true;
}
// Returns "drawn" when the gun is down, "pin" when the arm starts, "release"
// when the grenade leaves the hand and "empty" when the gun may come back.
export function stepHand(hand, dt) {
  if (!hand.phase) return null;
  const change = dt * 7;
  hand.low = hand.near ? Math.min(1, hand.low + change) : Math.max(0, hand.low - change);
  if (hand.phase === "hold") return null;
  const before = hand.clock;
  hand.clock += dt;
  if (hand.clock < hand.span)
    return hand.phase === "pull" && before === 0 ? "pin" : null;
  switch (hand.phase) {
    case "away":
      enter(hand, "draw");
      return "drawn";
    case "draw":
      enter(hand, hand.wanted ? "pull" : "hold");
      hand.wanted = false;
      return null;
    case "pull":
      // The arm waits behind the head until the button is let go.
      hand.clock = hand.span;
      if (!hand.pressed) enter(hand, "swing");
      return null;
    case "swing":
      enter(hand, "follow");
      return "release";
  }
  emptyHand(hand);
  return "empty";
}
// The share of the blast that reaches somebody `distance` meters away.
export const blastShare = (distance) =>
  distance <= core ? 1 : Math.max(0, (reach - distance) / (reach - core));
export const blastPower = (distance) => Math.round(power * blastShare(distance));
