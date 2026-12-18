import { beginSupply, tickSupply } from "./supplies.js";
import { cargoAction, minCells } from "./profile.js";
import { rollSupply, patrolKit, scavenge, supplyTypes } from "./loot.js";
import {
  showMagazine,
  crack,
  reportHit,
  clearCombat,
  countXP,
} from "./combatHud.js";
import { traceBoards, testKits } from "./targets.js";
import { createRange, dummyX } from "./range.js";
import {
  fresh,
  spare,
  reloadMagazine,
  addStack,
  baseId,
  quickItems,
  assignQuick,
} from "./rules.js";
import { contactPass } from "./contact.js";
import { daylight } from "./daylight.js";
import { createFalls } from "./falls.js";
import { swapMod, equipGun, stowGun, gunSlot, FISTS } from "./rules.js";
import { aimedShot, advance, zoneDamage } from "./flight.js";
import { drawRegion } from "./region.js";
import {
  detachMods,
  rememberStorage,
  moveItem,
  starter,
  kitOf,
  operator,
  readProfile,
  deploy,
  settle,
  profileKey,
} from "./profile.js";
import { mixer } from "./sound.js";
import {
  newStance,
  newGait,
  advanceGait,
  updateCarry,
  carryWeight,
  raiseTime,
  latchTime,
  landingPose,
  spreadRadius,
  sampleDisk,
  updateStance,
  impulseState,
  impulse,
  recover,
  jumpState,
  vertical,
  edgeTurn,
  queueJump,
} from "./movement.js";
import { lobby } from "./lobby.js";
import { uniformPicker } from "./uniform.js";
import * as T from "three";
import { V, flat, ball, glow, pi } from "./art.js";
import { hero, enemy } from "./hero.js";
import { createWorld, limit } from "./world.js";
import {
  start,
  staminaStep,
  compatible,
  exit,
  arms,
  items,
  transfer,
  tick,
  equip,
  weapon,
  hurt,
  value,
  takeOff,
  loadout,
} from "./rules.js";
import { $, gear, resizeHud, mapDraw, icon } from "./hud.js";

import { inventory, bindInventory } from "./inventory.js";
import { studio } from "./inspect.js";
import { shopView, trade } from "./shop.js";
let preview;
$("download").hidden = !location.hostname.endsWith(".chatgpt.site");
const canvas = $("game");
const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
if (!gl) {
  $("notice").textContent =
    "WebGL 2 required. Enable hardware acceleration in your browser.";
  throw Error("WebGL 2 unavailable");
}
const renderer = new T.WebGLRenderer({
  canvas,
  context: gl,
  alpha: true,
  antialias: true,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.045, 300);

const menu = lobby(
  renderer,
  (kit) => {
    if (!sound) {
      notify("Turn on sound in the top right corner.");
      return;
    }
    enableAudio();
    playShot(kit.index, weapon(kit.index, kit.mods).noise);
  },
  (name) => {
    if (!sound) {
      notify("Turn on sound in the top right corner.");
      return;
    }
    enableAudio();
    soundEffect(name, { hurt: 0.29, break: 0.58, clear: 0.44 }[name]);
  },
);
const raid = createWorld(scene);
const scenery = scene.children.filter(
  (n) => !n.isLight && n !== raid.sky && n.visible,
);
const rangeRoom = createRange(scene);
let world = raid,
  practice = false;
const actor = hero(scene),
  drawMap = mapDraw(world.trees);

let falls;
const physics = createFalls(world.walls).then((system) => {
  falls = system;
});
const spawnBots = [
  [2.4, 11],
  [9, 4],
  [-14, 1],
  [-1, -13],
  [19, -13],
  [-22, -24],
  [4, -30],
  [23, 31],
  [-38, 19],
  [49, -37],
  [-50, -30],
  [31, 34],
];
const guards = spawnBots.map(([x, z], i) => ({ ...enemy(scene, i), x, z, i }));
let bots = guards;
const staticCount = world.containers.length;
for (const b of bots) {
  b.raider = b.i >= 8;
  b.loose = new T.Group();
  b.loose.visible = false;
  scene.add(b.loose);
  b.toss = new V();
  b.cache = b.pack.clone();
  b.cache.visible = false;
  b.cache.scale.setScalar(1.25);
  scene.add(b.cache);
}
const sunlight = daylight(scene, world.sun);
const renderWorld = contactPass(renderer, scene, camera);
let lastShadow = -Infinity;
const keys = new Set(),
  clamp = T.MathUtils.clamp;
let stance = newStance(),
  fx = impulseState(),
  shotQueued = 0;
let jump = jumpState(),
  turnX = 0,
  turnY = 0,
  gait = newGait(),
  running = 0;
let p,
  mode = "menu",
  yaw = 0,
  pitch = -0.115,
  vy = 0,
  time = 0,
  frame = 0,
  last = 0,
  near = null,
  loot = null;
let supply = null;
let reload = 0,
  cool = 0,
  ads = 0,
  trigger = false,
  aim = false,
  hit = 0,
  red = 0,
  feedback = 0;
let sound = true,
  quality = 1,
  sensitivity = 1,
  showFps = false;
const velocity = new V(),
  front = new V(),
  right = new V(),
  ray = new T.Ray(),
  point = new V(),
  pos = actor.root.position;
const flashLight = new T.PointLight(0xffa646, 0, 3.8, 1.7);
scene.add(flashLight);
let flashPending = false;
const smoke = Array.from({ length: 6 }, () => {
  const puff = glow(scene, 0, 0, 0, 0.1, 0xccc6ba, 0);
  puff.visible = false;
  return { puff, age: 1 };
});
let nextPuff = 0;
const star = new T.Group();
actor.tip.add(star);
const hot = new T.MeshBasicMaterial({
  color: 0xfff9c5,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
const flame = new T.OctahedronGeometry(1);
for (let j = 0; j < 7; j++) {
  const shard = new T.Mesh(flame, hot);
  const a = j * 2.399;
  shard.position.set(0.055 * Math.sin(a), 0.055 * Math.cos(a), -0.13);
  shard.scale.set(0.031, 0.035, 0.13 + 0.06 * (j % 3));
  shard.rotation.set(0.58 * Math.cos(a), -0.58 * Math.sin(a), a);
  star.add(shard);
}
const flash = glow(actor.tip, 0, 0, 0, 0.72, 0xffcb50, 1);
let audio,
  sfx,
  volume = 0.72;
function soundEffect(name, gain = 1, pan = 0, rate = 1) {
  if (sound) sfx?.play(name, gain, pan, rate);
}
function updateVolume() {
  if (sfx)
    sfx.master.gain.setTargetAtTime(
      sound ? volume : 0,
      audio.currentTime,
      0.015,
    );
}

function beep(
  hz,
  duration = 0.08,
  volume = 0.05,
  type = "sine",
  end = hz * 0.63,
) {
  if (!audio || !sound) return;
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  o.type = type;
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(end, t + duration);
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(gain);
  gain.connect(sfx.master);
  o.start();
  o.stop(t + duration);
}
function resize() {
  resizeHud();
  menu.invalidate();
  const scale =
    quality >= 1 ? Math.max(quality, Math.min(devicePixelRatio, 1.5)) : quality;
  renderer.setPixelRatio(Math.min(scale, (2240 / innerWidth) * quality));
  renderer.setSize(innerWidth, innerHeight, false);
  sunlight.quality(quality);
  renderer.shadowMap.needsUpdate = true;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
window.onresize = resize;
resize();
let account = starter(),
  saveEnabled = true;
function save() {
  if (!saveEnabled) return false;
  try {
    rememberStorage(account);
    localStorage.setItem(profileKey, JSON.stringify(account));
    return true;
  } catch {
    saveEnabled = false;
    notify("Local storage unavailable • Session only");
    return false;
  }
}
function displayKit() {
  $("balance").textContent = account.credits.toLocaleString("en-US") + " cr";
  menu.equip(p);
}
function reset() {
  cancelSupply();
  falls?.clear();
  clearCombat();
  hitstop = streak = comboWait = 0;
  flashPending = false;
  for (const wisp of smoke) wisp.age = 1;
  shots.length = 0;
  for (const c of world.containers) if (c.ground) scene.remove(c.fx);
  world.containers.length = staticCount;
  p = operator(account);
  displayKit();
  jump = jumpState();
  stance = newStance();
  fx = impulseState();
  shotQueued = 0;
  gait = newGait();
  running = 0;
  pos.set(start.x, 0, start.z);
  velocity.set(0, 0, 0);
  yaw = vy = reload = cool = ads = hit = red = feedback = 0;
  pitch = -0.115;
  for (const b of bots) {
    b.root.visible = b.shadow.visible = true;
    b.root.position.set(b.x, 0, b.z);
    b.root.rotation.y = pi + 0.12;
    Object.assign(b, {
      hp: 100,
      flinch: 0,
      sideKick: 0,
      duckTime: 0,
      duck: 0,
      duckAt: 2 + (b.i % 2),
      strikes: 0,
      engaged: 0,
      cover: null,
    });
    b.loose.visible = false;
    b.worn = {};
    if (b.raider || b.i % 2)
      b.worn.helmet = b.raider
        ? "heavyHelmet"
        : b.i % 4 === 1
          ? "helmet"
          : "lightHelmet";
    if (b.raider || b.i % 4 >= 2)
      b.worn.vest = b.raider
        ? "vest"
        : b.i % 4 === 2
          ? "basicVest"
          : "lightVest";
    if (b.raider) b.worn.pack = "pack";
    const kit = patrolKit(b.weaponIndex, b.raider);
    b.kit = {
      worn: b.worn,
      mods: { [b.weaponIndex]: kit.mods },
      index: b.weaponIndex,
    };
    b.carried = kit.carried;
    b.dress(b.kit);
    b.cache.visible = false;
    b.pack.visible = b.raider;
    b.goal = null;
    b.turn = b.detour = 0;
    b.root.rotation.order = "YXZ";
    b.wait = 0.4 + Math.random() * 0.4;
    b.gait = newGait(b.i);
    b.alert = false;
    b.stagger = 0;
    b.resetShot();

    b.root.rotation.x = 0;
  }
  for (const c of world.containers) {
    c.fx.visible = true;
    c.loot = rollSupply(c.type);
  }
  near = loot = null;
  for (const s of sparks) {
    s.life = 0;
    s.m.visible = false;
  }
  for (const s of streaks) {
    s.life = 0;
    s.mesh.visible = false;
  }
  actor.dress(p);
  actor.resetShot();
  actor.animate(0, gait, { pitch });
  $("feedback").textContent = $("action").textContent = "";
  gear(p);
}
function angle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
function wallDistance(a, d, max, pad = 0) {
  ray.set(a, d);
  for (const w of world.walls) {
    if (
      Math.abs(w.x - a.x) > max + w.w / 2 + pad ||
      Math.abs(w.z - a.z) > max + w.d / 2 + pad
    )
      continue;
    if (pad) w.bounds.expandByScalar(pad);
    if (w.bounds.containsPoint(a)) max = 0;
    else if (ray.intersectBox(w.bounds, point))
      max = Math.min(max, point.distanceTo(a));
    if (pad) w.bounds.expandByScalar(-pad);
  }
  return max;
}
function move(v, dx, dz, r) {
  if (practice) {
    v.x = clamp(v.x + dx, -8, 8);
    v.z = clamp(v.z + dz, 17.8, 24);
  } else {
    v.x = clamp(v.x + dx, -limit, limit);
    v.z = clamp(v.z + dz, -limit, limit);
  }
  for (const w of world.walls) {
    if (
      v.y >= w.h ||
      v.y + 1.91 < w.y ||
      Math.abs(w.x - v.x) > r + w.w / 2 ||
      Math.abs(w.z - v.z) > r + w.d / 2
    )
      continue;
    const x = v.x - clamp(v.x, w.bounds.min.x, w.bounds.max.x),
      z = v.z - clamp(v.z, w.bounds.min.z, w.bounds.max.z);
    const d = Math.hypot(x, z);
    if (d < r && d > 0) {
      v.x += (x * (r - d)) / d;
      v.z += (z * (r - d)) / d;
    }
  }
}
function usingLens() {
  return ads > 0.69 && (p.index === 2 || p.mods[p.index]?.optic === "scope");
}
// Camera, muzzle convergence and obstruction checks use one centred sight line.
function sightRay(v, x = 0, y = 0) {
  return v.set(x, y, -1).normalize().applyQuaternion(camera.quaternion);
}
function cameraStep() {
  front.set(Math.sin(yaw), 0, -Math.cos(yaw));
  right.set(-front.z, 0, front.x);
  actor.root.rotation.y = -yaw;
  const focus = pos.clone();
  focus.y += 1.61 - 0.36 * stance.crouch - 0.045 * jump.landing;
  focus.y -= jump.cameraLag * (1 - ads);
  camera.rotation.set(
    pitch + fx.recoil + red * 0.009,
    -yaw + fx.yaw,
    fx.yaw * 0.21 + red * 0.012 * Math.sin(time * 34),
    "YXZ",
  );
  const dir = camera.getWorldDirection(new V());
  const steep = T.MathUtils.smoothstep(-pitch, 0.19, 1.04);
  const back = dir
    .multiplyScalar(-3.63 + ads * 1.65)
    .addScaledVector(
      right,
      Math.min(0.69, camera.aspect * 0.47) *
        (1 - 0.43 * ads) *
        (1 - 0.29 * steep) *
        stance.shoulder,
    );
  const len = back.length();
  back.normalize();
  const distance = wallDistance(focus, back, len, 0.18);
  camera.position
    .copy(focus)
    .addScaledVector(back, Math.max(0.09, distance - 0.04));
  camera.position.y = Math.max(0.24, camera.position.y);
  actor.body.visible = distance > 0.98 && !usingLens();
  const zoom = weapon(p.index, p.mods).zoom;
  camera.fov = (56 + running * 3.1) / (1 + ads * (zoom - 1));
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  world.sky.position.copy(camera.position);
}
const focusPoint = new V(),
  aimDirection = new V(),
  targetBox = new T.Box3();
const shots = [],
  obstructionPath = new V(),
  origin = new V(),
  shoulderPoint = new V();
const zones = [
  ["head", 1.477, 1.81, 0.15],
  ["body", 0.84, 1.477, 0.28],
  ["legs", 0.02, 0.84, 0.195],
];
function zoneHeight(y, duck) {
  return y - duck * Math.min(y * 0.36, 0.36);
}
function playerTrace(a, dir, length) {
  let dist = wallDistance(a, dir, length),
    zone;
  for (const [name, y0, y1, r] of zones) {
    targetBox.min.set(
      pos.x - r,
      pos.y + zoneHeight(y0, stance.crouch),
      pos.z - r,
    );
    targetBox.max.set(
      pos.x + r,
      pos.y + zoneHeight(y1, stance.crouch),
      pos.z + r,
    );
    if (ray.intersectBox(targetBox, point) && a.distanceTo(point) < dist) {
      dist = a.distanceTo(point);
      zone = name;
    }
  }
  return { dist, zone, contact: dist < length };
}
function trace(a, vec, limit = 150) {
  const ground =
    vec.y < -0.001 ? Math.max(0, (a.y - 0.015) / -vec.y) : Infinity;
  let dist = wallDistance(a, vec, Math.min(limit, ground)),
    bot = null,
    zone = null;

  for (const b of bots) {
    if (b.hp <= 0) continue;
    const q = b.root.position;
    if (Math.abs(q.x - a.x) > dist + 0.45 || Math.abs(q.z - a.z) > dist + 0.45)
      continue;
    for (const [name, y0, y1, r] of zones) {
      const duck = b.duck;
      const low = zoneHeight(y0, duck);
      const high = zoneHeight(y1, duck);
      const lead =
        name === "head" ? 0.19 * duck : name === "body" ? 0.06 * duck : 0;
      const x = q.x - Math.sin(b.root.rotation.y) * lead,
        z = q.z - Math.cos(b.root.rotation.y) * lead;
      targetBox.min.set(x - r, q.y + low, z - r);
      targetBox.max.set(x + r, q.y + high, z + r);
      if (ray.intersectBox(targetBox, point) && a.distanceTo(point) < dist) {
        dist = a.distanceTo(point);
        bot = b;
        zone = name;
      }
    }
  }
  if (practice) {
    const board = traceBoards(a, vec, dist, limit, ground);
    if (board.board || !bot) return board;
  }
  return { dist, bot, zone, contact: dist < limit || ground <= limit };
}
function obstructed() {
  if (p.index === FISTS) return false;
  actor.tip.getWorldPosition(origin);
  shoulderPoint.copy(pos);
  shoulderPoint.y += 1.325 - 0.38 * stance.crouch;
  obstructionPath.subVectors(origin, shoulderPoint);
  const length = obstructionPath.length();
  if (
    origin.y < 0.03 ||
    wallDistance(shoulderPoint, obstructionPath.normalize(), length + 0.045) <
      length + 0.04
  )
    return true;
  // Projectile collision handles distant cover independently of the reticle.
  sightRay(aimDirection);
  return wallDistance(origin, aimDirection, 0.22) < 0.22;
}
function radius(gun) {
  return spreadRadius(
    gun,
    fx,
    velocity.length(),
    ads,
    stance.crouch,
    !jump.grounded,
  );
}
function hud() {
  const dist = Math.hypot(exit.x - pos.x, exit.z - pos.z);
  $("ruler").style.transform =
    "translateX(" + (-54 * 30 - 15 - ((angle(yaw) * 180) / pi) * 6) + "px)";
  const az = angle(Math.atan2(exit.x - pos.x, pos.z - exit.z) - yaw);
  const waypoint = $("waypoint");
  waypoint.hidden = dist <= exit.r || mode === "bag";
  waypoint.style.left =
    50 +
    clamp(
      (Math.tan(clamp(az, -1.49, 1.49)) /
        (Math.tan((camera.fov * pi) / 360) * camera.aspect)) *
        50,
      -44,
      44,
    ) +
    "%";
  waypoint.style.top = (Math.abs(az) > 0.75 ? 38 : 27) + "%";
  $("distance").textContent =
    (az < -0.8 ? "‹ " : "") + Math.ceil(dist) + " m" + (az > 0.8 ? " ›" : "");
  const scoped = usingLens();
  if (scoped) {
    $("lens").classList.toggle("compact", p.index !== 2);
    $("lensPower").textContent = p.index === 2 ? "3.5×" : "2.0×";
  }
  const blocked = !supply && reload <= 0 && fx.swap <= 0 && obstructed();
  $("blocked").hidden = !blocked;
  showMagazine(p, reload);
  $("lens").hidden = !scoped;
  $("reticle").hidden = scoped || blocked || !!supply;
  if (supply) {
    $("supplyFill").style.transform =
      "scaleX(" + supply.elapsed / supply.duration + ")";
    $("supplyTime").textContent =
      (supply.duration - supply.elapsed).toFixed(1) + " s";
  }
  $("waypoint").hidden ||= scoped;
  $("hud").classList.toggle("scoped", scoped);
  $("reticle").className =
    p.index === FISTS ? "hands" : ads > 0.7 ? "aimed" : "";
  const projection =
    innerHeight /
    (2 *
      Math.tan((camera.fov * pi) / 360) *
      parseFloat(document.documentElement.style.getPropertyValue("--s")));
  $("reticle").style.setProperty(
    "--gap",
    Math.max(3, radius(weapon(p.index, p.mods)) * projection) + "px",
  );
  $("stance").hidden = !stance.low;
  $("stance").textContent = stance.low ? "CROUCHED" : "";
  $("hit").style.transform =
    "translate(-50%,-50%) scale(" + (1 + Math.max(0, hit) * 2.1) + ")";

  $("hit").style.opacity = hit > 0 ? 1 : 0;
  $("red").style.opacity = red;
  if (!practice && (frame % 3 === 0 || frame === 1)) drawMap(pos.x, pos.z, yaw);
  if (mode !== "play") return;
  let prompt = "";
  if (p.escape > 0)
    prompt =
      "EXTRACTING • " +
      Math.max(0, 4 - p.escape).toFixed(1) +
      " s<br>Stay on the landing pad";
  else if (supply || reload > 0 || scoped) prompt = "";
  else if (near)
    prompt =
      "<kbd>E</kbd> " +
      (near.loot.length
        ? "Search " +
          (near.drop ? "field pack" : supplyTypes[near.type][0].toLowerCase())
        : "Empty " +
          (near.drop ? "field pack" : near.locker ? "locker" : "chest"));
  else if (p.index === FISTS)
    prompt = "Unarmed · Search a chest with <kbd>E</kbd>";
  else if (!p.ammo[p.index])
    prompt = spare(p) ? "<kbd>R</kbd>" : "Out of ammo • Switch weapon";
  if ($("action").innerHTML !== prompt) $("action").innerHTML = prompt;
  if (frame % 4 === 0) gear(p);
}
function animate(ms) {
  if (mode === "menu") {
    menu.draw(ms);
    last = ms;
    requestAnimationFrame(animate);
    return;
  }
  const dt = Math.min(0.1, (ms - last) / 1000 || 0.016);
  last = ms;
  if (mode === "play" && hitstop > 0) {
    hitstop = Math.max(0, hitstop - dt);
    requestAnimationFrame(animate);
    return;
  }
  frame++;
  if (mode === "play") {
    const steps = Math.ceil(dt * 60);
    for (let i = 0; i < steps && hitstop <= 0; i++) step(dt / steps);
  }
  if (mode === "play") {
    time += dt;
    countXP(p, dt);
    cameraStep();
    sightRay(aimDirection);
    focusPoint
      .copy(camera.position)
      .addScaledVector(
        aimDirection,
        Math.max(3.85 - ads * 1.63, trace(camera.position, aimDirection).dist),
      );
    actor.animate(time, gait, {
      air: !jump.grounded,
      runningJump: jump.runningJump,
      reload: reload > 0 ? 1 - reload / weapon(p.index, p.mods).load : 0,
      pitch: pitch + fx.recoil,
      ads,
      run: running,
      landing: jump.grounded ? landingPose(jump.sinceImpact, jump.impact) : 0,
      vy,
      dt,
      crouch: stance.crouch,
      side: stance.shoulder,
      swap: Math.sin((pi * fx.swap) / 0.29),
      aimPoint: focusPoint,
      supply,
    });
    for (const b of bots) {
      const v = b.root.position;
      b.shadow.position.set(v.x, 0.017, v.z);
      if (b.hp > 0 && v.distanceToSquared(pos) < 55 * 55) {
        b.animate(time + b.i, b.gait, {
          ads: b.alert ? 0.6 : 0,
          dt,
          crouch: b.duck,
          stagger: b.stagger,
        });
        b.rig.head.rotation.x += b.flinch * 0.35;
        b.rig.chest.rotation.z += b.stagger * b.sideKick * 0.21;
      }
    }
    actor.shadow.position.set(pos.x, 0.016, pos.z);
    for (const c of world.containers) {
      if (c.drop) continue;
      c.fx.visible =
        c.loot.length > 0 && Math.hypot(pos.x - c.x, pos.z - c.z) < 24;
      if (!c.fx.visible) continue;
      if (Math.hypot(pos.x - c.x, pos.z - c.z) > 10) {
        for (const s of c.sparkles) s.visible = false;
        continue;
      }
      c.sparkles.forEach((s, i) => {
        const a = (time * 0.69 + i * 0.16) % 1;
        s.visible = true;
        s.position.y = c.h + a * 0.86;
        s.scale.setScalar(0.039 * Math.sin(a * pi));
        s.rotation.z = 0.785;
      });
    }
    for (const wisp of smoke) {
      if (!wisp.puff.visible && wisp.age >= 0.38) continue;
      wisp.age += dt;
      const t = wisp.age / 0.38;
      wisp.puff.visible = t < 1;
      wisp.puff.position.y += dt * 0.68;
      wisp.puff.position.x += dt * 0.17;
      wisp.puff.scale.setScalar(0.14 + 0.53 * t);
      wisp.puff.material.opacity = 0.19 * (1 - t);
    }
    if (flashPending) {
      fx.flash = Math.max(0.052, fx.flash);
      flashPending = false;
    }
    const light =
      Math.min(1, fx.flash * 23) * (p.mods[p.index]?.muzzle ? 0.24 : 1);
    star.visible = flash.visible = light > 0;
    star.scale.setScalar(light * (p.index === 1 ? 0.7 : 1.04));
    hot.opacity = light;
    actor.tip.getWorldPosition(flashLight.position);
    flashLight.intensity = light * 4.8;
    flash.scale.setScalar(
      (p.mods[p.index]?.muzzle
        ? 0.28
        : ([0.83, 0.56, 1.24, 0.92][p.index] ?? 0)) *
        (0.52 + fx.flash * 9),
    );
    flash.material.opacity = Math.min(1, fx.flash * 30);
    hud();
    if (ms - lastShadow >= (quality < 0.9 ? 60 : 0)) {
      renderer.shadowMap.needsUpdate = true;
      sunlight.update(pos, ms);
      lastShadow = ms;
    }
    renderWorld(quality);
  }
  requestAnimationFrame(animate);
}

const sparks = Array.from({ length: 86 }, () => {
  const m = ball(scene, flat(0xffde6a), 0, 0, 0, 0.033);
  m.castShadow = m.visible = false;
  return { m, v: new V(), life: 0 };
});
// Short-lived arcade trails are recycled even during continuous fire.
const streaks = Array.from({ length: 16 }, () => {
  const mesh = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  scene.add(mesh);
  mesh.visible = false;
  return { mesh, life: 0 };
});
let streakIndex = 0;
function trail(from, to, color) {
  const s = streaks[streakIndex++ % streaks.length];
  s.mesh.position.lerpVectors(from, to, 0.5);
  s.mesh.lookAt(to);
  s.mesh.scale.set(0.014, 0.014, from.distanceTo(to));
  s.mesh.material.color.set(color);
  s.mesh.visible = true;
  s.mesh.material.opacity = 0.8;
  s.life = 0.074;
}
let sparkIndex = 0;
function burst(at, color, n = 6, dir = null, kind = "spark") {
  for (let i = 0; i < n; i++) {
    const s = sparks[sparkIndex++ % sparks.length];
    s.kind = kind;
    s.life =
      kind === "critical" || kind === "paint"
        ? 0.4
        : 0.19 + Math.random() * 0.17;
    s.m.visible = true;
    s.m.material.color.set(color);
    s.m.position.copy(at);
    s.v.set(
      (Math.random() - 0.5) * 4,
      Math.random() * 3,
      (Math.random() - 0.5) * 4,
    );
    if (dir)
      s.v.addScaledVector(
        dir,
        kind === "critical" ? 4 : kind === "paint" ? 2.5 : 0.6,
      );
  }
}
function message(text, duration = 1.5) {
  $("feedback").style.color = "";
  $("feedback").textContent = text;
  feedback = duration;
}
function changeGun(i) {
  if (i == null) return notify("Primary slot empty");
  if (p.index === i) return;
  p.index = i;
  weaponChanged();
}
function weaponChanged() {
  if (practice) showRangeGun(p.index);
  aim = false;
  fx.lag = fx.recoil = fx.rise = fx.tap = fx.yaw = fx.hold = 0;
  fx.bloom = fx.series = fx.wait = 0;
  fx.flash = 0;
  flashPending = false;
  reload = 0;
  cool = 0.21;
  fx.swap = 0.29;
  shotQueued = 0;
  trigger = false;
  actor.dress(p);
  soundEffect("latch", 0.32, 0, 0.84);
  gear(p);
}
function recharge() {
  if (p.index === FISTS) return;
  if (reload > 0 || p.ammo[p.index] === arms[p.index].capacity || !spare(p))
    return;
  reload = weapon(p.index, p.mods).load;
  for (const b of bots)
    if (b.hp > 0 && b.root.position.distanceToSquared(pos) <= 225)
      b.alert = true;
  soundEffect("latch", 0.49, 0, 0.79);
}
function attack() {
  const gun = weapon(p.index, p.mods);
  if (supply || cool > 0 || reload > 0) return;
  if (p.index !== FISTS && gait.carry > 0) return;
  if (p.index === FISTS) {
    shotQueued = 0;
    cool = gun.delay;
    actor.punch();
    beep(125, 0.09, 0.04, "triangle", 46);
    const start = pos.clone().add(new V(0, 1.22 - 0.38 * stance.crouch, 0));
    const direction = new V(Math.sin(yaw), 0, -Math.cos(yaw));
    const event = trace(start, direction, 1.52);
    if (event.bot)
      damageBot(
        event.bot,
        event.zone,
        start.addScaledVector(direction, event.dist),
        30,
        direction,
      );
    return;
  }
  if (p.ammo[p.index] === 0) {
    soundEffect("empty", 0.4);
    cool = 0.26;
    shotQueued = 0;
    recharge();
    return;
  }
  cameraStep();
  if (obstructed()) {
    shotQueued = 0;
    return;
  }
  p.ammo[p.index]--;
  if (practice) rangeRoom.fired();
  cool = gun.delay + Math.min(0, cool);
  if (p.index === 2) recharge();
  shotQueued = 0;
  const cone = radius(gun);
  flashPending = true;
  const wisp = smoke[nextPuff++ % smoke.length];
  wisp.age = 0;
  wisp.puff.position.copy(origin);
  star.rotation.z = Math.random() * pi;
  const [sx, sy] = sampleDisk(cone);
  const direction = sightRay(new V(), sx, sy);
  impulse(fx, gun.kick, ads, stance.crouch, Math.random(), gun);
  actor.fireShot(gun.kick);
  fx.flash = 0.082;
  playShot(p.index, gun.noise, stance.side * 0.065);
  for (const b of bots)
    if (
      b.hp > 0 &&
      b.root.position.distanceToSquared(pos) < (32 * gun.noise) ** 2
    )
      b.alert = true;

  // Converge on the reticle plane. Close cover still intercepts the real projectile.
  const range = trace(camera.position, direction).dist;
  const destination = direction
    .multiplyScalar(
      Math.max(
        range,
        origin.clone().sub(camera.position).dot(direction) + 0.05,
      ),
    )
    .add(camera.position);
  shots.push(aimedShot(p.index, origin, destination, gun.power));
  gear(p);
}
function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const shot = shots[i],
      prev = shot.position.clone();
    const { done, contact, bot, zone, board } = advance(
      shot,
      dt,
      shot.enemy ? playerTrace : trace,
    );
    const at = shot.position;
    // Only the luminous tail is drawn. The sweep still covers every segment.
    const length = prev.distanceTo(at);
    if (shot.travelled >= 1.6 && length > 0.01)
      trail(
        prev.clone().lerp(at, Math.max(0.45, 1 - 1.4 / length)),
        at,
        shot.enemy ? 0xff9465 : 0xffe8b5,
      );
    if (shot.enemy && !shot.heard && !zone) {
      const near = new T.Line3(prev, at).closestPointToPoint(
        pos.clone().add(new V(0, 1.6 - 0.36 * stance.crouch, 0)),
        true,
        new V(),
      );
      near.sub(pos);
      near.y -= 1.6 - 0.36 * stance.crouch;
      if (near.length() < 1.25) {
        shot.heard = true;
        soundEffect("whiz", 0.39, near.dot(right));
      }
    }
    if (!shot.enemy) {
      const path = new T.Line3(prev, at);
      for (const b of bots)
        if (b.hp > 0 && !b.alert) {
          const center = b.root.position.clone();
          center.y += 1.2;
          if (
            path
              .closestPointToPoint(center, true, new V())
              .distanceToSquared(center) < 6.25
          )
            b.alert = true;
        }
    }
    if (!done) continue;
    shots.splice(i, 1);
    if (board) {
      rangeRoom.record(board, at);
      $("hit").style.setProperty("--impact", board.bull ? "#ffc139" : "#fff");
      hit = 0.15;
      soundEffect("hit", 0.3, 0, board.bull ? 1.26 : 1);
      burst(at, 0xffbb4a, 4);
      continue;
    }
    if (!bot) {
      if (shot.enemy && zone) hurtPlayer(zone, shot.velocity, shot.type);
      else if (contact) {
        const surface =
          at.y < 0.04
            ? "soil"
            : world.walls.find((w) => w.bounds.distanceToPoint(at) < 0.015)
                ?.surface;
        burst(
          at,
          surface === "soil"
            ? 0xbe9565
            : surface === "wood"
              ? 0xdfa76a
              : 0xffbb4a,
          8,
          null,
          surface ?? "spark",
        );
      }
      continue;
    }
    damageBot(
      bot,
      zone,
      at,
      shot.power,
      shot.velocity,
      shot.travelled,
      shot.type,
    );
  }
  gear(p);
}
let hitstop = 0,
  streak = 0,
  comboWait = 0;
function breakPlate(slot, own = false) {
  crack(slot, own);
  soundEffect("break", 0.69, 0, slot === "helmet" ? 1.24 : 0.67);
  soundEffect("ping", 0.34, 0, slot === "helmet" ? 1.2 : 0.69);
}
function hurtPlayer(zone, dir, type) {
  const head = zone === "head";
  const result = hurt(
    p,
    zoneDamage(
      arms[type]?.penetration
        ? arms[type].power
        : 7 + Math.floor(Math.random() * 4),
      zone,
      0,
      type,
    ),
    zone,
    type,
  );
  const guarded = result.slot;
  const hue = guarded ? (head ? "#ffd14a" : "#89e3ff") : "#ff6046";
  $("damageArc").style.setProperty("--danger", hue);
  $("damageArc").style.transform =
    "translate(-50%,-50%) rotate(" + (Math.atan2(-dir.x, dir.z) - yaw) + "rad)";
  $("damageArc").animate(
    [{ opacity: 1 }, { opacity: 0.9, offset: 0.36 }, { opacity: 0 }],
    { duration: 790 },
  );
  $("red").style.setProperty(
    "--wound",
    guarded ? (head ? "#ffbe3f8f" : "#55bde489") : "#d82412b0",
  );
  if (result.broken) {
    actor.dress(p);
    breakPlate(result.slot, true);
  }
  red = guarded ? 0.63 : 0.9;
  soundEffect(guarded ? "ping" : "hurt", 0.29);
  gear(p);
}
function damageBot(bot, zone, at, power, velocity, distance = 0, type = 0) {
  const head = zone === "head";
  const amount = zoneDamage(power, zone, distance, type);
  const helmetId = items[bot.worn.helmet]?.base;
  const event = hurt(bot, amount, zone, type);
  const dir = velocity.clone().normalize();
  bot.alert = true;
  bot.stagger = 1;
  bot.flinch = head ? 1 : 0;
  bot.sideKick =
    Math.sin(bot.root.rotation.y) * dir.z -
    Math.cos(bot.root.rotation.y) * dir.x;
  if (!practice && ++bot.strikes >= bot.duckAt) {
    bot.strikes = 0;
    bot.duckTime = 1.65;
    bot.cover = seekCover(bot);
  }
  const kill = bot.hp <= 0;
  if (event.slot) {
    burst(at, 0xffac39, 6 + Math.floor(Math.random() * 5), dir, "spark");
    soundEffect("ping", 0.43);
    if (event.broken) {
      if (head) {
        const hat = bot.gearModels[helmetId];
        bot.loose.clear().add(hat.clone());
        hat.getWorldPosition(bot.loose.position);
        hat.getWorldQuaternion(bot.loose.quaternion);
        hat.getWorldScale(bot.loose.scale);
        bot.loose.visible = true;
        bot.toss.copy(dir).multiplyScalar(2.3);
        bot.toss.y = 2.4;
      }
      bot.dress(bot.kit);
      burst(at, head ? 0x747a51 : 0x416275, 10, dir, "shard");
      breakPlate(event.slot);
    }
  } else {
    burst(
      at,
      0xcd3432,
      (head ? 16 : 8) + Math.floor(Math.random() * (head ? 9 : 7)),
      dir,
      head ? "critical" : "paint",
    );
    soundEffect("hurt", 0.24, 0, 0.81);
  }
  hit = 0.17;
  streak = comboWait > 0 ? Math.min(streak + 1, 7) : 0;
  comboWait = 0.45;
  soundEffect("hit", 0.31, 0, 1 + 0.07 * streak);
  reportHit(head, kill, event, at, camera, practice ? null : p);
  if (practice) {
    rangeRoom.hitDummy(bot, rangeClock);
    if (kill) {
      bot.root.visible = bot.shadow.visible = false;
      bot.respawn = 2.5;
      soundEffect("clear", 0.52);
    }
    return;
  }
  if (kill) {
    hitstop = 0.04;
    soundEffect("clear", 0.52);
    falls.drop(bot, velocity);
    bot.pack.visible = false;
    const { x, z } = bot.root.position;
    bot.cache.position.set(x, 0, z);
    bot.cache.rotation.y = bot.root.rotation.y;
    bot.cache.visible = true;
    world.containers.push({
      x,
      z,
      h: 0.6,
      drop: true,
      loot: [...bot.carried, ...Object.values(bot.worn)],
    });
    p.kills++;
  }
  gear(p);
}
function seekCover(b) {
  const from = b.root.position;
  let best = 8,
    target = null;
  for (const w of world.walls) {
    if (w.y > 0 || w.h < 1 || Math.hypot(w.x - from.x, w.z - from.z) > 7)
      continue;
    const away = new V(w.x - pos.x, 0, w.z - pos.z).normalize();
    const gap =
      Math.min(
        w.w / Math.max(0.001, Math.abs(away.x)),
        w.d / Math.max(0.001, Math.abs(away.z)),
      ) * 0.5;
    const end = new V(w.x, 0, w.z).addScaledVector(away, gap + 0.75);
    const length = end.distanceTo(from);
    if (length >= best) continue;
    const eye = pos.clone().add(new V(0, 1.4, 0));
    const delta = end
      .clone()
      .add(new V(0, 0.91, 0))
      .sub(eye);
    const distance = delta.length();
    if (wallDistance(eye, delta.normalize(), distance) < distance - 0.1) {
      best = length;
      target = end;
    }
  }
  return target;
}
function botEffects(b, dt) {
  if (b.loose.visible && b.loose.position.y > 0.085) {
    b.toss.y -= 12 * dt;
    b.loose.position.addScaledVector(b.toss, dt);
    b.loose.position.y = Math.max(0.085, b.loose.position.y);
    b.loose.rotateX(dt * 7);
    b.loose.rotateZ(dt * 3);
  }
}
function botStep(b, dt) {
  botEffects(b, dt);
  if (practice) {
    b.stagger *= Math.exp(-14 * dt);
    b.flinch *= Math.exp(-14 * dt);
    if (b.hp <= 0 && (b.respawn -= dt) <= 0) resetDummy(b);
    return;
  }
  if (b.hp <= 0) return;
  b.duckTime = Math.max(0, b.duckTime - dt);
  b.duck = T.MathUtils.damp(b.duck, b.duckTime > 0 ? 1 : 0, 11, dt);
  b.flinch *= Math.exp(-14 * dt);
  if (b.cover && b.duckTime > 0) {
    const delta = b.cover.clone().sub(b.root.position);
    if (delta.length() > 0.19) {
      delta.normalize();
      move(b.root.position, delta.x * dt * 3.1, delta.z * dt * 3.1, 0.41);
    }
  }
  b.stagger *= Math.exp(-14 * dt);
  const q = b.root.position;
  const dir = pos.clone().sub(q),
    dist = dir.length();
  const sight = dir.clone();
  sight.y += b.duck * 0.36 - stance.crouch * 0.36;
  const visible =
    dist < (b.alert ? 33 : 22) &&
    wallDistance(
      q.clone().add(new V(0, 1.35 - 0.36 * b.duck, 0)),
      sight.clone().normalize(),
      sight.length(),
    ) >=
      sight.length() - 0.02;
  if (visible) {
    b.alert = true;
    b.root.rotation.y = Math.atan2(-dir.x, -dir.z);
    b.engaged += dt;
    b.wait -= dt;
    if (b.wait <= 0) {
      const sniper = b.weaponIndex === 2;
      b.wait = sniper ? 3.5 : 1.17 + Math.random() * 0.68;
      burst(
        q
          .clone()
          .add(new V(0, 1.26, 0))
          .addScaledVector(dir.clone().normalize(), 0.92),
        0xffcf35,
      );
      b.fireShot(arms[b.weaponIndex].kick);
      soundEffect(
        "bot",
        0.38 / (1 + dist * 0.083),
        -right.dot(dir) / Math.max(1, dist),
        0.77,
      );
      const accurate =
        Math.random() <
        Math.min(0.8, (dist < 7 ? 0.48 : 0.24) + 0.055 * b.engaged);
      const y = sniper
        ? Math.random() < 0.35
          ? 0.56
          : 1.12
        : accurate
          ? Math.random() < 0.22
            ? 1.64
            : 1.12
          : 1.57;
      const from = q.clone().add(new V(0, 1.35 - 0.36 * b.duck, 0));
      const endpoint = pos.clone().add(new V(0, y - 0.36 * stance.crouch, 0));
      if (!accurate)
        endpoint.addScaledVector(
          new V(-dir.z, 0, dir.x).normalize(),
          Math.random() < 0.5 ? -0.82 : 0.82,
        );
      shots.push({
        ...aimedShot(b.weaponIndex, from, endpoint, 8),
        enemy: true,
      });
    }
    if (b.cover && b.duckTime > 0) return;
    dir.y = 0;
    dir.normalize();
    const offset = b.raider
      ? Math.sign(Math.sin(time * 2.35 + b.i)) * 3.1
      : Math.sin(time * 1.59 + b.i) * 1.62;
    const advance = dist > 12 ? (b.raider ? 3.5 : 1.52) : dist < 4 ? -1 : 0;
    move(
      q,
      (dir.x * advance + dir.z * offset) * dt,
      (dir.z * advance - dir.x * offset) * dt,
      0.41,
    );
  } else {
    if (b.engaged > 0) b.wait = 0.4 + Math.random() * 0.4;
    b.engaged = 0;
    if (b.cover && b.duckTime > 0) return;
    if (b.raider) {
      if (!b.goal || time > b.turn) {
        b.goal =
          world.containers[1 + Math.floor(Math.random() * (staticCount - 1))];
        b.turn = time + 5 + Math.random() * 6;
      }
      const x = b.goal.x - q.x,
        z = b.goal.z - q.z,
        d = Math.hypot(x, z);
      if (
        d < 1.9 &&
        (d < 0.01 ||
          wallDistance(
            q.clone().add(new V(0, 1.1, 0)),
            new V(x / d, 0, z / d),
            d,
          ) >=
            d - 0.95)
      ) {
        scavenge(b.carried, b.goal.loot);
        b.goal = null;
        return;
      }
      const pace = 3.7 + Math.sin(time * 2 + b.i);
      const angle = Math.atan2(x, z);
      const test = new V();
      const start = q.clone().add(new V(0, 0.52, 0));
      const clear = (a) =>
        wallDistance(
          start,
          test.set(Math.sin(a), 0, Math.cos(a)),
          1.28,
          0.32,
        ) >= 1.27;
      let heading = angle;
      if (time < b.detour) heading = b.heading;
      else if (!clear(angle) && d > 1.9) {
        const sign = b.i % 2 ? 1 : -1;
        const delta = [0.8, -0.8, 1.55, -1.55, 2.25, -2.25].find((a) =>
          clear(angle + a * sign),
        );
        heading = b.heading = angle + (delta ?? Math.PI) * sign;
        b.detour = time + 0.47;
      }
      b.root.rotation.y = heading + Math.PI;
      move(
        q,
        Math.sin(heading) * dt * pace,
        Math.cos(heading) * dt * pace,
        0.41,
      );
      return;
    }
    const destX = b.x + Math.sin(time * 0.49 + b.i) * 3.1,
      destZ = b.z + Math.cos(time * 0.4 + b.i) * 1.7;
    const dx = destX - q.x,
      dz = destZ - q.z;
    b.root.rotation.y = Math.atan2(-dx, -dz);
    move(q, dx * dt * 0.59, dz * dt * 0.59, 0.41);
  }
}
function step(dt) {
  if (mode !== "play") return;
  if (practice) rangeClock += dt;
  if (fallback) {
    const rate = dt * sensitivity * (1 - ads * 0.47);
    yaw += turnX * rate * 2.85;
    pitch = clamp(pitch - turnY * rate * 1.95, -1.05, 0.894);
  }
  if (keys.has("ArrowLeft")) yaw -= dt * 1.8;
  if (keys.has("ArrowRight")) yaw += dt * 1.8;
  if (keys.has("ArrowUp")) pitch = clamp(pitch + dt, -1.05, 0.894);
  if (keys.has("ArrowDown")) pitch = clamp(pitch - dt, -1.05, 0.894);
  updateStance(stance, dt, jump.grounded);
  const engaging = aim || trigger || shotQueued > 0 || fx.ready > 0;
  const wantsSprint =
    jump.grounded &&
    !stance.low &&
    (keys.has("ShiftLeft") || keys.has("ShiftRight")) &&
    !engaging;
  const dx = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
    dz = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
  const sprint = staminaStep(p, dt, wantsSprint && !!(dx || dz));
  updateCarry(
    gait,
    dt,
    sprint && gait.speed > 2.8,
    engaging && p.index !== FISTS,
  );
  ads = T.MathUtils.damp(ads, aim ? 1 - carryWeight(gait) : 0, 18, dt);
  if (sprint && supply) cancelSupply();
  // Only horizontal momentum earned on the ground can exceed walking
  // speed in the air. Direction changes cannot rebuild lost sprint speed.
  const speed = !jump.grounded
    ? Math.max(4.13, Math.min(jump.takeoffSpeed, velocity.length()))
    : stance.low
      ? aim
        ? 1.65
        : 2.4
      : aim
        ? 2.77
        : sprint
          ? 6.45
          : engaging && p.index !== FISTS
            ? 3.25
            : 4.13;
  const target = new V(
    Math.cos(yaw) * dx + Math.sin(yaw) * dz,
    0,
    Math.sin(yaw) * dx - Math.cos(yaw) * dz,
  )
    .normalize()
    .multiplyScalar(supply ? speed * 0.25 : speed);
  velocity.lerp(
    target,
    1 -
      Math.exp(
        -(jump.grounded
          ? !dx && !dz
            ? 18
            : velocity.dot(target) < 0
              ? 14
              : sprint
                ? 10
                : 16
          : dx || dz
            ? 3.5
            : 0.65) * dt,
      ),
  );
  running = T.MathUtils.damp(running, sprint && (dz || dx) ? 1 : 0, 11, dt);
  const oldY = pos.y;
  if (jump.grounded) jump.takeoffSpeed = velocity.length();
  let floor = 0;
  for (const w of world.walls)
    if (
      oldY >= w.h - 0.001 &&
      Math.abs(pos.x - w.x) < w.w / 2 + 0.24 &&
      Math.abs(pos.z - w.z) < w.d / 2 + 0.24
    )
      floor = Math.max(floor, w.h);
  const nextHeight = vertical(
    jump,
    pos.y,
    vy,
    dt,
    floor,
    sprint,
    gait.speed > 1.2 || !!(dx || dz),
    keys.has("Space") || keys.has("KeyQ") || keys.has("MouseMiddle"),
  );
  pos.y = nextHeight.y;
  vy = nextHeight.v;
  const oldX = pos.x,
    oldZ = pos.z;
  move(pos, velocity.x * dt, velocity.z * dt, 0.328);
  const stepped = advanceGait(
    gait,
    pos.x - oldX,
    pos.z - oldZ,
    -yaw,
    dt,
    running,
    stance.crouch,
    jump.grounded,
  );
  if (stepped)
    soundEffect(
      "step",
      stance.low ? 0.051 : 0.134,
      Math.cos(gait.phase) * 0.16,
    );
  cool = cool > 0 ? cool - dt : 0;
  recover(fx, dt);
  comboWait -= dt;
  hit -= dt;
  red = Math.max(0, red - dt * 1.94);
  feedback -= dt;
  if (feedback <= 0 && $("feedback").textContent)
    $("feedback").textContent = "";
  if (reload > 0) {
    const notch = weapon(p.index, p.mods).load * (1 - latchTime);
    if (reload > notch && reload - dt <= notch)
      soundEffect("latch", 0.36, 0, 0.95);
    reload = Math.max(0, reload - dt);
    if (!reload) {
      reloadMagazine(p);
      soundEffect("latch", 0.48, 0, 1.31);
    }
  }
  if ((trigger && arms[p.index]?.auto) || shotQueued > 0) attack();
  shotQueued = Math.max(0, shotQueued - dt);
  updateShots(dt);
  falls.step(dt);
  for (const b of bots) {
    const { x, z } = b.root.position;
    botStep(b, dt);
    if (b.hp > 0)
      advanceGait(
        b.gait,
        b.root.position.x - x,
        b.root.position.z - z,
        b.root.rotation.y,
        dt,
        0,
        b.duck,
      );
  }
  for (const s of streaks)
    if (s.life > 0) {
      s.life -= dt;
      s.mesh.visible = s.life > 0;
      s.mesh.material.opacity = Math.max(0, s.life * 11);
    }
  for (const s of sparks)
    if (s.life > 0) {
      s.life -= dt;
      s.v.y -= dt * 8;
      s.m.position.addScaledVector(s.v, dt);
      s.m.visible = s.life > 0;
      const size = (s.kind === "shard" ? 0.061 : 0.027) * (s.life * 3 + 0.19);
      s.m.scale.set(
        size,
        s.kind === "wood" || s.kind === "spark" ? size * 2.7 : size,
        size,
      );
      s.m.rotation.z += dt * 8;
    }
  near = null;
  let closest = 2.67;
  for (const c of world.containers) {
    if (c.ground && !c.loot.length) continue;
    const d = Math.hypot(pos.x - c.x, pos.z - c.z);
    if (d >= closest) continue;
    const a = pos.clone().add(new V(0, 1.1, 0)),
      dir = new V(c.x, c.h * 0.7, c.z).sub(a);
    const len = dir.length();
    if (wallDistance(a, dir.normalize(), len) < len - (c.locker ? 0.64 : 1.04))
      continue;
    near = c;
    closest = d;
  }
  if (supply) {
    const result = tickSupply(p, supply, dt, near);
    if (result !== "active") {
      const c = supply.container;
      if (c?.fx) c.fx.visible = !!c.loot.length;
      cancelSupply();
      if (result === "complete") {
        actor.dress(p);
        beep(542, 0.16, 0.069, "sine", 900);
        gear(p);
      }
    }
  }
  if (practice) return;
  const next = tick(p, dt, Math.hypot(pos.x - exit.x, pos.z - exit.z));
  if (next !== "play") finish(next);
}
let menuOrigin = "menu",
  fallback = false,
  noticeTimer;
const modal = $("modal");
function notify(text) {
  clearTimeout(noticeTimer);
  $("notice").textContent = text;
  noticeTimer = setTimeout(() => ($("notice").textContent = ""), 2400);
}
function state(next) {
  if (next !== "play") cancelSupply();
  if (mode === "bag" && next !== "bag") {
    modal.ondragend?.();
    modal.replaceChildren();
  }
  mode = next;
  turnX = turnY = jump.pending = 0;
  fallback = false;
  keys.clear();
  trigger = aim = false;
  shotQueued = 0;
  $("deployment").hidden = next !== "map";
  const inLobby =
    next === "map" ||
    next === "shop" ||
    (next === "bag" && loot?.global) ||
    next === "menu" ||
    (["guide", "options"].includes(next) && menuOrigin === "menu");
  document.body.classList.toggle("lobby", inLobby);
  $("hud").hidden = inLobby;
  if (inLobby) menu.invalidate();
  $("hints").hidden = next !== "play";
  $("veil").hidden = ["play", "menu", "map"].includes(next);
  $("action").textContent = "";
  modal.classList.toggle("wide", next === "bag");
  modal.classList.toggle("store", next === "shop");
  if (next !== "play" && document.pointerLockElement)
    document.exitPointerLock();
  if (next !== "play") document.body.style.cursor = "";
}
function enableAudio() {
  if (!audio && window.AudioContext) {
    audio = new AudioContext({ latencyHint: "interactive" });
    sfx = mixer(audio);
    updateVolume();
  }
  audio?.resume();
}
function playShot(index, noise, pan = 0) {
  const quiet = noise < 1;
  soundEffect(
    quiet ? "quiet" : ["spark", "pistol", "pulse", "spark"][index],
    quiet ? 0.55 : 0.87,
    pan,
    [1, 1.22, quiet ? 0.79 : 0.94, 0.83][index],
  );
}
async function play() {
  enableAudio();
  state("play");
  beep(540, 0.075);
  document.activeElement?.blur();
  lockCursor();
}
let lockTimer;
function lockCursor() {
  clearTimeout(lockTimer);
  if (document.pointerLockElement === canvas) return;
  try {
    if (!canvas.requestPointerLock) return freeMouse();
    lockTimer = setTimeout(() => {
      if (!document.pointerLockElement) freeMouse();
    }, 420);
    canvas.requestPointerLock()?.catch(freeMouse);
  } catch {
    freeMouse();
  }
}
function freeMouse() {
  if (mode !== "play" || fallback || document.pointerLockElement === canvas)
    return;
  fallback = true;
  notify("Free cursor • Move to an edge to rotate. Click to lock the cursor.");
}
document.onpointerlockerror = freeMouse;
document.onpointerlockchange = () => {
  if (document.pointerLockElement === canvas) {
    clearTimeout(lockTimer);
    fallback = false;
    turnX = turnY = 0;
    if (mode !== "play") document.exitPointerLock();
  } else if (mode === "play" && !fallback) pause();
};
function ui(title, content, foot) {
  modal.innerHTML =
    "<h2>" + title + "</h2>" + content + "<footer>" + foot + "</footer>";
}
const btn = (a, t, primary = false) =>
  '<button data-act="' +
  a +
  '" class="' +
  (primary ? "primary" : "") +
  '">' +
  t +
  "</button>";
const row = (a, b) =>
  '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>";
function pause() {
  state("pause");
  if (practice)
    return ui(
      "Firing range",
      "<p>" + $("score").textContent + "</p>",
      btn("play", "Resume", true) + btn("leaveRange", "Main menu"),
    );
  ui(
    "Pause",
    "<p>Search containers and reach the green marker. Stay on the landing pad for 4 seconds before time runs out.</p>" +
      row("Loot value", value(p) + " cr") +
      row("Time remaining", $("timer").textContent),
    btn("play", "Resume", true) +
      btn("guide", "Controls") +
      btn("options", "Settings") +
      btn("quit", "Leave raid"),
  );
}
function settings() {
  state("options");
  ui(
    "Settings",
    '<label class="row">Mouse sensitivity<input id="sensitivity" type="range" min="0.2" max="2" step="0.1" value="' +
      sensitivity +
      '"></label><label class="row">Render scale<select id="quality">' +
      [
        [0.65, "Low • 65%"],
        [0.82, "Medium • 82%"],
        [1, "High • 100%"],
        [1.25, "Ultra • 125%"],
      ]
        .map(
          ([q, t]) =>
            '<option value="' +
            q +
            '" ' +
            (q === quality ? "selected" : "") +
            ">" +
            t +
            "</option>",
        )
        .join("") +
      '</select></label><label class="row">Sound<input type="checkbox" id="soundCheck" ' +
      (sound ? "checked" : "") +
      '></label><label class="row">Volume<input id="loudness" type="range" min="0" max="100" value="' +
      Math.round(volume * 100) +
      '"></label><label class="row">FPS counter<input type="checkbox" id="fpsCheck" ' +
      (showFps ? "checked" : "") +
      "></label>",
    btn("back", "Done", true),
  );
  $("sensitivity").oninput = (e) => (sensitivity = +e.target.value);
  $("quality").onchange = (e) => {
    quality = +e.target.value;
    resize();
    if (menuOrigin === "menu") menu.draw(performance.now());
    else renderWorld(quality);
  };
  $("loudness").oninput = (e) => {
    volume = e.target.value / 100;
    updateVolume();
  };
  $("soundCheck").onchange = toggleSound;
  $("fpsCheck").onchange = (e) => {
    showFps = e.target.checked;
    if (!showFps) $("fps").textContent = "";
  };
}
function toggleSound() {
  sound = !sound;
  updateVolume();
  $("sound").innerHTML = icon(sound ? "volume" : "mute");
  $("sound").title = sound ? "Mute" : "Unmute";
}
function guide() {
  state("guide");
  ui(
    "Controls",
    "<p>Collect loot and follow the green marker. Stay in the extraction zone for 4 seconds to escape.</p>" +
      [
        ["Move · sprint · jump", "WASD · Shift · Space / Q"],
        ["Running hop / full jump", "Tap / hold Space, Q or middle mouse"],
        ["Camera", "Mouse or arrow keys"],
        ["Crouch · switch shoulder", "C · V"],
        ["Fire · aim", "LMB · RMB"],

        ["Primary · pistol / fists · reload", "1 · 2 · R"],
        ["Search · inventory", "E · Tab"],
        ["Quick use · drag to rearrange", "3 · 4 · 5"],
        ["Cancel treatment", "X"],
        ["Pause · back", "Esc"],
      ]
        .map(([a, b]) => row(a, "<kbd>" + b + "</kbd>"))
        .join("") +
      '<p class="note">Click or drag gear to equip it. Drag medkits, plates or bandages onto any quick slot. Right-click a repair kit to repair your helmet. Opening your inventory pauses the raid.</p>',
    btn("back", "Back", true),
  );
}
function back() {
  if (menuOrigin === "pause") pause();
  else state("menu");
}

let shopCategory = "Weapons";
function renderShop(message = "") {
  const scroll = modal.querySelector(".stockGrid")?.scrollTop ?? 0;
  const tabs = modal.querySelector("nav")?.scrollLeft ?? 0;
  modal.innerHTML = shopView(account, shopCategory, icon, message);
  modal.querySelector("nav").scrollLeft = tabs;
  preview ??= studio(renderer, actor);
  preview(p, account.skins);
  if (message) modal.querySelector(".stockGrid").scrollTop = scroll;
}
function bag(c) {
  loot = c;
  state("bag");
  renderBag();
}
function renderBag() {
  const scroll = modal.scrollTop;
  const offset = modal.querySelector(".lootList")?.scrollTop || 0;
  modal.innerHTML = inventory(p, loot, account.credits);
  if (loot?.global) {
    account.kit = kitOf(p);
    save();
  }
  modal.scrollTop = scroll;
  if (modal.querySelector(".lootList"))
    modal.querySelector(".lootList").scrollTop = offset;
  actor.dress(p);
  gear(p);
  preview ??= studio(renderer, actor);
  preview(p, account.skins);
}
function inventoryAction(a, i, slot, owner) {
  if (mode !== "bag") return;
  const previous = p.index;
  const target = owner ?? (a === "drag" ? i.owner : undefined);
  const view = target == null ? p : { ...p, index: Number(target) };
  if (
    (a === "take" || a === "bagItem") &&
    !compatible(view.index, (a === "take" ? loot.loot : p.bag)[i])
  )
    return notify(
      "Incompatible with " +
        (arms[view.index]?.name ?? "fists") +
        " • Switch weapon or right-click to move",
    );
  const source = a === "take" ? loot?.loot : a === "bagItem" ? p.bag : null;
  const gun = items[source?.[i]]?.gun;
  if (a === "assignQuick") {
    const list = i.act === "take" ? loot?.loot : p.bag;
    if (!i.quick && list?.[+i.i] !== i.item) return;
    if (!assignQuick(p, i.item, slot)) return;
    if (!i.quick) transfer(p, list, +i.i);
    if (loot?.fx) loot.fx.visible = !!loot.loot.length;
    return renderBag();
  }
  if (a === "useOne") {
    if (loot?.global) return;
    const container = i.act === "take" ? loot : null;
    return consume(
      baseId(i.item),
      i.quick ? null : (container?.loot ?? p.bag),
      +i.i,
      container,
    );
  }
  if (["fast", "sort", "install", "split", "ground"].includes(a)) {
    if (a === "ground" && (loot?.global || practice)) return;
    const dropped = [];
    if (!cargoAction(p, loot, a, i, slot, dropped))
      return notify("Check free space and compatible slots");
    if (dropped.length) {
      let pile = world.containers.find(
        (c) => c.ground && Math.hypot(c.x - pos.x, c.z - pos.z) < 0.85,
      );
      if (!pile) {
        const fx = guards[0].cache.clone();
        fx.position.set(pos.x, 0.02, pos.z);
        scene.add(fx);
        pile = {
          ground: true,
          drop: true,
          h: 0.6,
          x: pos.x,
          z: pos.z,
          loot: [],
          fx,
        };
        world.containers.push(pile);
      }
      pile.fx.visible = true;
      for (const id of dropped) addStack(pile.loot, id);
    }
  } else if (a === "detach") {
    if (!detachMods(p, loot?.loot, i, slot))
      return notify("No room for attachments");
  } else if (a === "swapMod") {
    if (!swapMod(p, i, owner, slot)) return notify("Incompatible attachment");
  } else if (a === "unstrap") {
    const name = slot;
    const dest = p.bag;
    if (!stowGun(p, name, dest)) return notify("Make room for the weapon");
  } else if (gun != null) {
    if (!equipGun(p, source, i)) return notify("Make room for the weapon");
  } else if (a === "sell" && loot?.global) {
    account.credits += value({ bag: account.stash });
    for (let j = account.stash.length - 1; j >= 0; j--)
      if (items[account.stash[j]].value) account.stash.splice(j, 1);
  } else if (a === "unload" && loot?.global) {
    account.stash.push(...p.bag.splice(0));
  } else if (a === "drag") {
    if (
      !moveItem(view, loot?.loot, i, {
        ...slot,
        minimum: loot && minCells(loot),
      })
    )
      return notify("Choose a free slot or open a container");
    if (view !== p) p.cells = view.cells;
  } else if (a === "gun") {
    if (i < 0) return notify("Drag a rifle or sniper here");
    p.index = i;
  } else if (quickItems.includes(a)) {
    if (loot?.global) {
      if (!p[a]) return notify("No supplies in this slot");
      addStack(account.stash, a);
      p[a]--;
    } else return consume(a);
  } else if (a === "remove") {
    if (!loadout(view, slot)?.[slot]) return notify("Drag an item here");
    if (!takeOff(view, slot) && !(loot && takeOff(view, slot, loot.loot)))
      return notify(
        slot === "pack" ? "Free up pocket space first" : "Inventory full",
      );
  } else if (a === "bagItem" && quickItems.includes(baseId(p.bag[i])))
    transfer(p, p.bag, i);
  else if (a === "bagItem" && items[p.bag[i]]?.slot) {
    if (!equip(view, i)) return notify("Free space before switching packs");
  } else if (a === "deposit" || a === "bagItem") {
    if (!loot) return notify("Open a container to store items");
    addStack(loot.loot, p.bag.splice(i, 1)[0]);
  } else if (loot) {
    const list = loot.loot;
    if (a === "all") {
      for (let j = 0; j < list.length;) {
        const g = items[list[j]].gun;
        if (g == null || p[gunSlot(g)] != null) j++;
        else equipGun(p, list, j);
      }
      p.index =
        previous !== FISTS ? previous : (p.primary ?? p.sidearm ?? FISTS);
      for (let j = 0; j < list.length;) {
        const slot = items[list[j]].slot;
        if (
          slot &&
          compatible(p.index, list[j]) &&
          (!loadout(p, slot)[slot] ||
            items[list[j]].cells > items[loadout(p, slot)[slot]].cells ||
            (slot === "vest"
              ? items[list[j]].hp > items[p.worn.vest].hp
              : items[list[j]].durability >
                items[loadout(p, slot)[slot]].durability))
        )
          equip(p, j, list);
        else j++;
      }
      for (let j = 0; j < list.length;) if (!transfer(p, list, j)) j++;
      if (list.length) notify("No room for remaining items");
    } else if (a === "take" && items[list[i]].slot) {
      if (!equip(view, i, list))
        return notify("Free space before switching packs");
    } else if (!transfer(p, list, i)) return notify("Inventory full");
  }
  if (previous !== p.index) weaponChanged();
  if (loot?.fx) loot.fx.visible = !!loot.loot.length;
  beep(724, 0.061, 0.04, "triangle", 355);
  renderBag();
}
bindInventory(modal, () => ({ p, loot }), inventoryAction, notify);
function cancelSupply() {
  supply = null;
  $("supply").hidden = true;
  $("hud").classList.remove("treating");
}
function consume(id, list = null, index = -1, container = null) {
  const next = beginSupply(p, id, list, index, container);
  if (next.error) return notify(next.error);
  if (reload > 0) return notify("Finish reloading first");
  if (mode === "bag") play();
  supply = next;
  shotQueued = 0;
  trigger = aim = false;
  const med = id === "med" || id === "bandage";
  $("supply").hidden = false;
  $("hud").classList.add("treating");
  $("supplyName").textContent = {
    med: "Using medkit",
    armor: "Inserting plate",
    bandage: "Bandaging wound",
    repair: "Repairing helmet",
  }[id];
  $("supplyIcon").innerHTML = icon(items[id].icon);
  $("supplyFill").style.transform = "scaleX(0)";
  $("supplyTime").textContent = next.duration.toFixed(1) + " s";
  $("supply").classList.toggle("healing", med);
  soundEffect("latch", 0.23, 0, med ? 1.4 : 0.75);
}
function finish(result) {
  const win = result === "won";
  state("end");
  gear(p);
  settle(account, p, win);
  const bank = account.credits,
    saved = save();
  beep(win ? 487 : 180, 0.73, 0.079, "triangle", win ? 960 : 54);
  ui(
    win
      ? "Extraction complete"
      : result === "timeout"
        ? "Time expired"
        : "Raid failed",
    "<p>" +
      (win
        ? "Supplies retained. Other loot stored. Sell valuables in Global Inventory."
        : "Carried gear lost. Stored items are safe.") +
      "</p>" +
      row("Eliminations", p.kills) +
      row("Experience", "+" + p.xp + " XP • " + account.xp + " total") +
      row("Loot value", win ? value(p) : 0) +
      row("Local balance", saved ? bank + " cr" : "Storage unavailable"),
    btn("retry", "New raid", true) + btn("home", "Menu"),
  );
}
function missionMap() {
  state("map");
  $("outpost").setAttribute("aria-pressed", "false");
  $("missionInfo").hidden = true;
  $("pickLocation").hidden = false;
  drawRegion($("region"), world.trees);
}
function leaveBag() {
  if (!loot?.global) return play();
  loot = null;
  displayKit();
  state("menu");
}
const rangeGuns = [0, 3, 1, 2];
function practiceGun(i) {
  p.index = i;
  p[gunSlot(i)] = i;
  weaponChanged();
}
function showRangeGun(i) {
  $("weaponKeys").innerHTML = rangeGuns
    .map(
      (g, n) =>
        '<span class="' +
        (g === i ? "current" : "") +
        '"><kbd>' +
        (n + 1) +
        "</kbd> " +
        arms[g].name +
        "</span>",
    )
    .join("");
}
let rangeClock = 0;
function resetDummy(b) {
  b.resetShot();
  b.worn = { ...testKits[b.i] };
  b.kit.worn = b.worn;
  b.dress(b.kit);
  b.root.position.set(dummyX(b.i), 0, 10);
  b.root.rotation.set(0, pi, 0);
  b.root.visible = b.shadow.visible = true;
  b.loose.visible = false;
  Object.assign(b, {
    hp: 100,
    firstHit: null,
    hitCount: 0,
    stagger: 0,
    flinch: 0,
    duck: 0,
    alert: false,
  });
}
function resetPractice() {
  clearCombat();
  rangeClock = 0;
  bots.forEach(resetDummy);
  if (p.index === FISTS) p.index = 0;
  rangeRoom.reset();
  actor.resetShot();
  gait = newGait();
  running = 0;
  p.ammo = arms.map((g) => g.capacity);
  shots.length = 0;
  jump = jumpState();
  stance = newStance();
  fx = impulseState();
  velocity.set(0, 0, 0);
  yaw = pitch = vy = turnX = turnY = ads = hit = 0;
  pos.set(0, 0, 20);
  practiceGun(p.index);
  cameraStep();
}
function setPractice(on) {
  practice = rangeRoom.root.visible = on;
  document.body.classList.toggle("practice", on);
  for (const n of scenery) n.visible = !on;
  for (const b of guards) b.root.visible = b.shadow.visible = !on;
  bots = on ? guards.slice(0, testKits.length) : guards;
  world = on
    ? { ...raid, walls: rangeRoom.walls, containers: [rangeRoom.chest] }
    : raid;
  raid.sun.shadow.needsUpdate = true;
}
$("training").onclick = () => {
  if (mode !== "menu") return;
  reset();
  setPractice(true);
  p = fresh();
  p.reserve.fill(Infinity);
  p.index = 0;
  resetPractice();
  play();
};
$("start").onclick = missionMap;
$("shop").onclick = () => {
  state("shop");
  renderShop();
};
$("storage").onclick = () => bag({ global: true, loot: account.stash });
$("leaveMap").onclick = () => state("menu");
$("outpost").onclick = () => {
  $("outpost").setAttribute("aria-pressed", "true");
  $("missionInfo").hidden = false;
  $("pickLocation").hidden = true;
};
$("deploy").onclick = () => {
  if (mode !== "map" || $("missionInfo").hidden) return;
  reset();
  deploy(account);
  save();
  play();
};
$("options").onclick = () => {
  menuOrigin = "menu";
  settings();
};
$("guide").onclick = () => {
  menuOrigin = "menu";
  guide();
};
$("sound").onclick = toggleSound;
modal.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const a = b.dataset.act,
    i = +b.dataset.i;
  if (mode === "shop") {
    if (a === "closeShop") return state("menu");
    if (a === "openStorage") return bag({ global: true, loot: account.stash });
    const { category, id, trade: action } = b.dataset;
    if (category) {
      shopCategory = category;
      return renderShop();
    }
    if (e.detail > 1 && action === "Buy") return;
    if (trade(account, id, action)) {
      const saved = save();
      displayKit();
      const result =
        action === "Unlock" ? " unlocked." : " added to global inventory.";
      renderShop(
        items[id].name +
          result +
          (saved ? "" : " Session only — storage unavailable."),
      );
    }
    return;
  }
  if (mode === "bag" && a === "sort") return inventoryAction(a, b.dataset.dest);
  if (mode === "bag" && e.ctrlKey && b.dataset.item)
    return inventoryAction("fast", { ...b.dataset });
  if (a === "play") return mode === "bag" ? leaveBag() : play();
  if (a === "leaveRange" && practice) {
    setPractice(false);
    reset();
    return state("menu");
  }
  if (a === "home" || a === "retry") {
    if (mode === "quit") {
      settle(account, p, false);
      save();
    }
    reset();
    if (a === "retry") missionMap();
    else state("menu");
    return;
  }
  if (a === "back") return back();
  if (a === "cancel") return pause();
  if (a === "quit") {
    state("quit");
    return ui(
      "Leave raid?",
      "<p>All carried gear and loot will be lost. Stored gear is safe.</p>",
      btn("cancel", "Back", true) + btn("home", "Leave raid"),
    );
  }
  if (a === "guide" || a === "options") {
    menuOrigin = "pause";
    return a === "guide" ? guide() : settings();
  }
  inventoryAction(a, i, b.dataset.slot, b.dataset.owner);
};
window.onkeydown = (e) => {
  const k = e.code;
  const quick = /^Digit[3-5]$/.test(k) && p?.quickSlots[+k.at(-1) - 3];
  if (
    mode === "menu" &&
    !menu.debug &&
    $("uniform").hidden &&
    k === "Enter" &&
    document.activeElement === document.body
  )
    return missionMap();
  if (mode === "play" || mode === "bag") e.preventDefault();
  if (e.repeat) return;
  if (k === "Escape") {
    if ($("partsMenu")) return $("partsMenu").remove();
    if (mode === "menu" && menu.debug) {
      menu.close();
      return;
    }
    if (mode === "map" || mode === "shop") state("menu");
    else if (mode === "play") pause();
    else if (mode === "bag") leaveBag();
    else if (mode === "options" || mode === "guide") back();
    else if (mode === "quit") pause();
    return;
  }
  if (mode === "bag") {
    if (k === "Tab" || k === "KeyE") return leaveBag();
    if (practice) return;
    if (k === "Digit1" || k === "Digit2") {
      changeGun(k === "Digit1" ? p.primary : (p.sidearm ?? FISTS));
      renderBag();
    }
    if (quick) {
      inventoryAction(quick);
    }
    return;
  }
  if (mode !== "play") return;
  keys.add(k);
  if (supply) {
    if (k === "KeyX" || quick === supply.id) return cancelSupply();
    if (
      [
        "Digit1",
        "Digit2",
        "Digit3",
        "Digit4",
        "Digit5",
        "KeyR",
        "Space",
        "KeyQ",
      ].includes(k)
    )
      cancelSupply();
  }
  if (practice) {
    if (k === "Tab") return bag(null);
    if (k === "KeyE" && near) return bag(near);
    if (/^Digit[1-4]$/.test(k)) return practiceGun(rangeGuns[+k.at(-1) - 1]);
    if (k === "KeyX") return resetPractice();
    if (k === "KeyT" && p.index !== FISTS) {
      if (!compatible(p.index, "reflex")) return message("Fixed scope", 0.8);
      const mod = p.mods[p.index];
      if (mod.optic) delete mod.optic;
      else mod.optic = "reflex";
      actor.dress(p);
      return message(mod.optic ? "Reflex · 1.8×" : "Iron sights · 1.44×", 0.8);
    }
  }
  if (k === "Space" || k === "KeyQ") requestJump();
  if (k === "KeyC") stance.low = !stance.low;
  if (jump.grounded && (k === "ShiftLeft" || k === "ShiftRight"))
    stance.low = false;
  if (k === "KeyV") {
    stance.side *= -1;
    message(stance.side < 0 ? "Left shoulder" : "Right shoulder", 0.54);
  }
  if (k === "Tab") bag(null);
  if (k === "KeyE" && near) bag(near);
  if (k === "KeyR") recharge();
  if (k === "Digit1" || k === "Digit2")
    changeGun(k === "Digit1" ? p.primary : (p.sidearm ?? FISTS));
  if (quick) consume(quick);
};
function requestJump() {
  if (supply) cancelSupply();
  queueJump(jump);
  stance.low = false;
}
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
  if (mode === "play") pause();
};
window.onmousemove = (e) => {
  if (mode !== "play" || (!fallback && document.pointerLockElement !== canvas))
    return;
  if (fallback) {
    turnX = edgeTurn(e.clientX, innerWidth);
    turnY = edgeTurn(e.clientY, innerHeight);
  }
  const factor =
    (0.00235 * sensitivity) / (1 + ads * (weapon(p.index, p.mods).zoom - 1));
  yaw += clamp(e.movementX, -260, 260) * factor;
  pitch = clamp(pitch - clamp(e.movementY, -220, 220) * factor, -1.05, 0.894);
};
canvas.onmousedown = (e) => {
  if (mode !== "play") return;
  if (e.button === 1) {
    e.preventDefault();
    keys.add("MouseMiddle");
    requestJump();
    return;
  }
  if (fallback) lockCursor();
  if (supply && (e.button === 0 || e.button === 2)) cancelSupply();
  if (e.button === 0) {
    trigger = true;
    shotQueued = 0.092 + (p.index === FISTS ? 0 : gait.carry * raiseTime);
    attack();
  }
  if (e.button === 2 && p.index !== FISTS) aim = true;
};
window.onmouseup = (e) => {
  if (e.button === 1) keys.delete("MouseMiddle");
  if (e.button === 0) trigger = false;
  if (e.button === 2) aim = false;
};
window.oncontextmenu = (e) => e.preventDefault();
let prevFrame = 0;
setInterval(() => {
  if (showFps) $("fps").textContent = frame - prevFrame + " FPS";
  prevFrame = frame;
}, 1000);
try {
  account = readProfile(localStorage);
  if (account.inRaid) {
    account.inRaid = false;
    save();
    notify("Previous raid interrupted • Stored items are safe");
  }
} catch {
  saveEnabled = false;
  notify("Local storage unavailable • Session only");
}
uniformPicker(
  account.uniform,
  (colors, changed) => {
    actor.dye(colors);
    menu.dye(colors);
    if (changed) {
      account.uniform = colors;
      save();
    }
  },
  account.skins,
  (skins, changed) => {
    skins.forEach((name, i) => {
      actor.guns[i].setSkin(name);
      menu.setSkin(i, name);
    });
    if (changed) {
      account.skins = skins;
      save();
    }
  },
  menu.inspectGun,
  () => p.index,
);
reset();
$("deploy").disabled = true;
physics
  .then(() => {
    $("deploy").disabled = false;
    requestAnimationFrame(animate);
  })
  .catch((e) => {
    console.error(e);
    notify("Physics failed to load");
  });
if (__DEV__)
  window.debugGame = {
    get state() {
      return {
        p,
        account,
        practice,
        mode,
        pos,
        near,
        yaw,
        pitch,
        frame,
        bots,
        world,
        actor,
        jump,
        running,
        ads,
        gait,
        velocity,
        stance,
        fx,
        camera,
        audio,
        fallback,
        shots,
        flashing: star.visible,
        reload,
        supply,
        blocked: obstructed(),
        draws: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      };
    },
    step,
    look(a, b) {
      yaw = a;
      pitch = b;
      cameraStep();
    },
  };
