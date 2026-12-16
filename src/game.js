import { moveItem } from "./profile.js";
import { mixer } from "./sound.js";
import {
  newStance,
  gaitAdvance,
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
  fresh,
  transfer,
  tick,
  equip,
  weapon,
  hurt,
  use,
  value,
  capacity,
  takeOff,
  loadout,
} from "./rules.js";
import { $, gear, resizeHud, mapDraw, icon } from "./hud.js";

import { inventory, bindInventory } from "./inventory.js";
import { studio } from "./inspect.js";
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
const world = createWorld(scene),
  actor = hero(scene),
  drawMap = mapDraw(world.trees);

const spawnBots = [
  [2.4, 11],
  [9, 4],
  [-14, 1],
  [-1, -13],
  [19, -13],
  [-22, -24],
  [4, -30],
  [23, 31],
];
const bots = spawnBots.map(([x, z], i) => ({ ...enemy(scene), x, z, i }));
for (const m of [actor, ...bots])
  m.root.traverse((o) => (o.castShadow = false));
const keys = new Set(),
  clamp = T.MathUtils.clamp;
let stance = newStance(),
  fx = impulseState(),
  shotQueued = 0;
let jump = jumpState(),
  turnX = 0,
  turnY = 0,
  travelSpeed = 0,
  strafe = 0,
  running = 0;
let p,
  mode = "menu",
  yaw = 0,
  pitch = -0.115,
  vy = 0,
  time = 0,
  walk = 0,
  frame = 0,
  last = 0,
  near = null,
  loot = null;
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
  renderer.setPixelRatio(
    Math.min(quality, (1800 / innerWidth) * quality, devicePixelRatio),
  );
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
window.onresize = resize;
resize();
function reset() {
  p = fresh();
  jump = jumpState();
  stance = newStance();
  fx = impulseState();
  shotQueued = 0;
  travelSpeed = strafe = running = 0;
  pos.set(start.x, 0, start.z);
  velocity.set(0, 0, 0);
  yaw = vy = walk = reload = cool = ads = hit = red = feedback = 0;
  pitch = -0.115;
  for (const b of bots) {
    b.root.visible = b.shadow.visible = true;
    b.root.position.set(b.x, 0, b.z);
    b.root.rotation.y = pi + 0.12;
    b.hp = 100;
    b.wait = 1.65 + b.i * 0.16;
    b.phase = b.i;
    b.alert = false;
    b.stagger = 0;
    b.fire = 0;
    b.fall = 0;
    b.root.rotation.x = 0;
  }
  for (const [i, c] of world.containers.entries()) {
    c.fx.visible = true;
    const roll = (a) => a[Math.floor(Math.random() * a.length)];
    c.loot =
      i === 0
        ? [
            "pack",
            "helmet",
            "vest",
            "reflex",
            "grip",
            "silencer",
            "energy",
            "gear",
          ]
        : [
            roll(
              c.locker
                ? ["armor", "helmet", "vest", "pack", "med", "pulse"]
                : [
                    "energy",
                    "scope",
                    "silencer",
                    "reflex",
                    "grip",
                    "angle",
                    "armor",
                  ],
            ),
            roll(["gear", "coin", "core"]),
            roll(["coin", "energy", "pulse", "ridge", "med"]),
            i === 1
              ? "scope"
              : roll(["helmet", "pack", "vest", "angle", "grip", "scope"]),
          ];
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
  v.x = clamp(v.x + dx, -limit, limit);
  v.z = clamp(v.z + dz, -limit, limit);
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
function cameraStep() {
  front.set(Math.sin(yaw), 0, -Math.cos(yaw));
  right.set(-front.z, 0, front.x);
  actor.root.rotation.y = -yaw;
  const focus = pos.clone();
  focus.y += 1.54 - 0.4 * stance.crouch - 0.045 * jump.landing;
  camera.rotation.set(pitch + fx.rise, -yaw + fx.yaw, fx.yaw * 0.21, "YXZ");
  const dir = camera.getWorldDirection(new V());
  const back = dir
    .multiplyScalar(-3.89 + ads * 2.13)
    .addScaledVector(
      right,
      Math.min(1.28, camera.aspect * 0.72) * (1 - 0.48 * ads) * stance.shoulder,
    );
  const len = back.length();
  back.normalize();
  const distance = wallDistance(focus, back, len, 0.18);
  camera.position
    .copy(focus)
    .addScaledVector(back, Math.max(0.09, distance - 0.04));
  camera.position.y = Math.max(0.24, camera.position.y);
  actor.body.visible = distance > 0.98 && !(p.index === 2 && ads > 0.69);
  const zoom = weapon(p.index, p.mods).zoom;
  camera.fov = (56 + running * 3.1 + fx.kick * 3.2) / (1 + ads * (zoom - 1));
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  world.sky.position.copy(camera.position);
}
const focusPoint = new V(),
  aimDirection = new V(),
  targetBox = new T.Box3();
function traceView(vec) {
  const a = camera.position;
  let dist = wallDistance(
      a,
      vec,
      vec.y < -0.001 ? Math.min(110, (a.y - 0.015) / -vec.y) : 110,
    ),
    bot = null;
  for (const b of bots) {
    if (b.hp <= 0) continue;
    const q = b.root.position;
    targetBox.min.set(q.x - 0.42, q.y, q.z - 0.36);
    targetBox.max.set(q.x + 0.42, q.y + 1.86, q.z + 0.36);
    if (ray.intersectBox(targetBox, point) && a.distanceTo(point) < dist) {
      dist = a.distanceTo(point);
      bot = b;
    }
  }
  return { dist, bot };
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
  const scoped = p.index === 2 && ads > 0.69;
  $("lens").hidden = !scoped;
  $("reticle").hidden = scoped;
  $("waypoint").hidden ||= scoped;
  $("hud").classList.toggle("scoped", scoped);
  $("reticle").className =
    ads > 0.7 ? (p.index === 2 ? "scope" : p.mods[p.index].optic) || "" : "";
  $("reticle").style.setProperty(
    "--gap",
    Math.max(
      3,
      (radius(weapon(p.index, p.mods)) * innerHeight) /
        (2 *
          Math.tan((camera.fov * pi) / 360) *
          parseFloat(document.documentElement.style.getPropertyValue("--s"))),
    ) + "px",
  );
  $("stance").hidden = !stance.low;
  $("stance").textContent = stance.low ? "CROUCHED" : "";
  $("hit").style.transform =
    "translate(-50%,-50%) scale(" + (1 + Math.max(0, hit) * 2.1) + ")";

  $("hit").style.opacity = hit > 0 ? 1 : 0;
  $("red").style.opacity = red;
  if (frame % 3 === 0 || frame === 1) drawMap(pos.x, pos.z, yaw);
  if (mode !== "play") return;
  let prompt = "";
  if (p.escape > 0)
    prompt =
      "EXTRACTING • " +
      Math.max(0, 4 - p.escape).toFixed(1) +
      " s<br>Stay on the landing pad";
  else if (reload > 0) prompt = "Reloading • " + reload.toFixed(1) + " s";
  else if (near)
    prompt =
      "<kbd>E</kbd> " +
      (near.loot.length
        ? "Search " + (near.locker ? "locker" : "chest")
        : "Empty " + (near.locker ? "locker" : "chest"));
  else if (!p.ammo[p.index])
    prompt = p.reserve[p.index]
      ? "<kbd>R</kbd> Reload"
      : "Out of ammo • Switch weapon";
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
  frame++;
  if (mode === "play") {
    const steps = Math.ceil(dt * 60);
    for (let i = 0; i < steps; i++) step(dt / steps);
  }
  if (mode === "play") {
    time += dt;
    cameraStep();
    const speed = Math.min(1, travelSpeed / 4.15);
    camera.getWorldDirection(aimDirection);
    focusPoint
      .copy(camera.position)
      .addScaledVector(
        aimDirection,
        Math.max(4.5 - ads * 1.6, traceView(aimDirection).dist),
      );
    actor.animate(
      time,
      walk,
      speed,
      !jump.grounded,
      fx.kick,
      Math.sin((pi * reload) / weapon(p.index, p.mods).load),
      pitch,
      ads,
      running,
      strafe,
      jump.landing,
      vy,
      dt,
      keys.has("KeyS"),
      stance.crouch,
      stance.shoulder,
      0,
      Math.sin((Math.PI * fx.swap) / 0.29),
      0,
      focusPoint,
    );
    for (const b of bots) {
      const v = b.root.position;
      b.shadow.position.set(v.x, 0.017, v.z);
      if (b.hp > 0 && v.distanceToSquared(pos) < 55 * 55)
        b.animate(
          time + b.i,
          b.phase,
          b.alert ? 0.49 : 0.28,
          false,
          b.fire,
          0,
          0,
          b.alert ? 0.6 : 0,
          0,
          0,
          0,
          0,
          dt,
          false,
          0,
          1,
          0,
          0,
          b.stagger,
        );
    }
    actor.shadow.position.set(pos.x, 0.016, pos.z);
    for (const c of world.containers) {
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
    flash.visible = fx.flash > 0;
    flash.scale.setScalar(
      (p.mods[p.index].muzzle ? 0.28 : [0.83, 0.56, 1.24][p.index]) *
        (0.52 + fx.flash * 9),
    );
    flash.material.opacity = Math.min(1, fx.flash * 30);
    hud();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}

const sparks = Array.from({ length: 42 }, () => {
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
function burst(at, color, n = 6) {
  for (let i = 0; i < n; i++) {
    const s = sparks[sparkIndex++ % sparks.length];
    s.life = 0.19 + Math.random() * 0.17;
    s.m.visible = true;
    s.m.material.color.set(color);
    s.m.position.copy(at);
    s.v.set(
      (Math.random() - 0.5) * 4,
      Math.random() * 3,
      (Math.random() - 0.5) * 4,
    );
  }
}
function message(text, duration = 1.5) {
  $("feedback").textContent = text;
  feedback = duration;
}
function changeGun(i) {
  if (p.index === i) return;
  if (i !== 1) p.primary = i;
  p.index = i;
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
  if (
    reload > 0 ||
    p.ammo[p.index] === arms[p.index].capacity ||
    !p.reserve[p.index]
  )
    return;
  reload = weapon(p.index, p.mods).load;
  soundEffect("latch", 0.49, 0, 0.79);
}
function attack() {
  const gun = weapon(p.index, p.mods);
  if (cool > 0 || reload > 0) return;
  if (p.ammo[p.index] === 0) {
    recharge();
    return;
  }
  p.ammo[p.index]--;
  cool = gun.delay;
  if (p.index === 2) recharge();
  shotQueued = 0;
  cameraStep();
  const cone = radius(gun);
  impulse(fx, gun.kick, ads, stance.crouch);
  playShot(p.index, gun.noise, stance.side * 0.065);
  for (const b of bots)
    if (
      b.hp > 0 &&
      b.root.position.distanceToSquared(pos) < (32 * gun.noise) ** 2
    )
      b.alert = true;

  let total = 0,
    kill = false;
  const origin = actor.tip.getWorldPosition(new V());
  const shoulder = pos.clone().add(new V(0, 1.32 - 0.38 * stance.crouch, 0));
  const barrel = origin.clone().sub(shoulder);
  const length = barrel.length();
  const obstruction = wallDistance(shoulder, barrel.normalize(), length);
  if (obstruction < length - 0.02) {
    burst(shoulder.addScaledVector(barrel, obstruction), 0xffcf68);
    return;
  }
  for (let n = 0; n < gun.bursts; n++) {
    const [sx, sy] = sampleDisk(cone);
    const vec = new V(sx, sy, -1)
      .normalize()
      .applyQuaternion(camera.quaternion);
    const a = camera.position;
    let { dist, bot } = traceView(vec);
    const at = vec.multiplyScalar(dist).add(a);
    const path = at.clone().sub(origin),
      len = path.length();
    path.normalize();
    const blocked = wallDistance(origin, path, len);
    if (blocked < len - 0.04) {
      bot = null;
      at.copy(origin).addScaledVector(path, blocked);
    }
    if (n < 3) trail(origin, at, 0xffe6a3);
    if (bot) {
      total += Math.min(bot.hp, gun.power);
      bot.hp -= gun.power;
      bot.alert = true;
      bot.stagger = 1;
      burst(at, 0xff6132, 4);
      if (bot.hp <= 0) {
        bot.fall = 0.31;
        kill = true;
        p.kills++;
        burst(at, 0xffcd46, 15);
        const mark = $("elimination");
        mark.getAnimations().forEach((a) => a.cancel());
        mark.animate(
          [
            { opacity: 0, transform: "translate(-50%,10px) scale(.5)" },
            {
              opacity: 1,
              transform: "translate(-50%,0) scale(1.13)",
              offset: 0.15,
            },
            {
              opacity: 1,
              transform: "translate(-50%,0) scale(1)",
              offset: 0.65,
            },
            { opacity: 0, transform: "translate(-50%,-12px) scale(.96)" },
          ],
          { duration: 1060 },
        );
      }
    } else if (dist < 99 && n < 3) burst(at, 0xffe899, 3);
  }
  if (total) {
    hit = 0.142;
    message(kill ? "ELIMINATED" : "−" + total, kill ? 1.17 : 0.39);
    $("hit").classList.toggle("confirmed", kill);
    soundEffect(kill ? "clear" : "hit", kill ? 0.44 : 0.37);
    $("feedback").animate(
      [
        { opacity: 1, translate: "0 5px" },
        { opacity: 1, offset: 0.71 },
        { opacity: 0, translate: "0 -11px" },
      ],
      { duration: kill ? 1150 : 380 },
    );
  }
  gear(p);
}
function botStep(b, dt) {
  if (b.hp <= 0) {
    if (b.fall > 0) {
      b.fall = Math.max(0, b.fall - dt);
      const progress = 1 - b.fall / 0.31;
      b.root.rotation.x = progress * progress * 1.17;
      b.root.position.y = -0.3 * progress;
      b.root.visible = b.shadow.visible = b.fall > 0;
    }
    return;
  }
  b.stagger *= Math.exp(-14 * dt);
  b.fire *= Math.exp(-18 * dt);
  const q = b.root.position;
  const dir = pos.clone().sub(q),
    dist = dir.length();
  const sight = dir.clone();
  sight.y -= stance.crouch * 0.48;
  const visible =
    dist < (b.alert ? 33 : 22) &&
    wallDistance(
      q.clone().add(new V(0, 1.35, 0)),
      sight.clone().normalize(),
      sight.length(),
    ) >=
      sight.length() - 0.02;
  if (visible) {
    b.alert = true;
    b.root.rotation.y = Math.atan2(-dir.x, -dir.z);
    b.wait -= dt;
    if (b.wait <= 0) {
      b.wait = 1.17 + Math.random() * 0.68;
      burst(
        q
          .clone()
          .add(new V(0, 1.26, 0))
          .addScaledVector(dir.clone().normalize(), 0.92),
        0xffcf35,
      );
      b.fire = 0.11;
      soundEffect(
        "bot",
        0.38 / (1 + dist * 0.083),
        -right.dot(dir) / Math.max(1, dist),
        0.77,
      );
      const hitPlayer = Math.random() < (dist < 7 ? 0.72 : 0.49);
      const head = hitPlayer && Math.random() < 0.22;
      const endpoint = pos
        .clone()
        .add(
          new V(
            hitPlayer ? 0 : 1.04,
            hitPlayer ? (head ? 1.64 : 1.12) - 0.41 * stance.crouch : 0.45,
            0,
          ),
        );
      trail(q.clone().add(new V(0, 1.26, 0)), endpoint, 0xff7148);
      if (hitPlayer) {
        const result = hurt(
          p,
          (head ? 2 : 1) * (7 + Math.floor(Math.random() * 4)),
          head ? "head" : "body",
        );
        if (result.broken) {
          actor.dress(p);
          soundEffect("break", 0.58);
          notify("HELMET BROKEN");
        }
        gear(p);
        red = 0.75;
        soundEffect("hurt", 0.29);
      }
    }
    dir.y = 0;
    dir.normalize();
    const offset = Math.sin(time * 1.59 + b.i) * 1.62;
    const advance = dist > 12 ? 1.52 : dist < 4 ? -1 : 0;
    move(
      q,
      (dir.x * advance + dir.z * offset) * dt,
      (dir.z * advance - dir.x * offset) * dt,
      0.41,
    );
    b.phase += dt * 6;
  } else {
    b.wait = Math.max(0.78, b.wait);
    const destX = b.x + Math.sin(time * 0.49 + b.i) * 3.1,
      destZ = b.z + Math.cos(time * 0.4 + b.i) * 1.7;
    const dx = destX - q.x,
      dz = destZ - q.z;
    b.root.rotation.y = Math.atan2(-dx, -dz);
    move(q, dx * dt * 0.59, dz * dt * 0.59, 0.41);
    b.phase += dt * 4;
  }
}
function step(dt) {
  if (mode !== "play") return;
  if (fallback) {
    const rate = dt * sensitivity * (1 - ads * 0.47);
    yaw += turnX * rate * 2.85;
    pitch = clamp(pitch - turnY * rate * 1.95, -1.05, 0.894);
  }
  if (keys.has("ArrowLeft")) yaw -= dt * 1.8;
  if (keys.has("ArrowRight")) yaw += dt * 1.8;
  if (keys.has("ArrowUp")) pitch = clamp(pitch + dt, -1.05, 0.894);
  if (keys.has("ArrowDown")) pitch = clamp(pitch - dt, -1.05, 0.894);
  ads = T.MathUtils.damp(ads, aim ? 1 : 0, 16, dt);
  updateStance(stance, dt, jump.grounded);
  const wantsSprint =
    !stance.low &&
    (keys.has("ShiftLeft") || keys.has("ShiftRight")) &&
    !aim &&
    !trigger;
  const dx = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
    dz = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
  const sprint = staminaStep(p, dt, wantsSprint && !!(dx || dz));
  const speed = stance.low
    ? aim
      ? 1.65
      : 2.4
    : aim
      ? 2.77
      : sprint
        ? 7.72
        : 4.82;
  const target = new V(
    Math.cos(yaw) * dx + Math.sin(yaw) * dz,
    0,
    Math.sin(yaw) * dx - Math.cos(yaw) * dz,
  )
    .normalize()
    .multiplyScalar(speed);
  velocity.lerp(target, 1 - Math.exp(-(jump.grounded ? 15 : 3.8) * dt));
  running = T.MathUtils.damp(running, sprint && (dz || dx) ? 1 : 0, 11, dt);
  strafe = T.MathUtils.damp(
    strafe,
    dx / Math.max(1, Math.hypot(dx, dz)),
    10,
    dt,
  );
  const oldY = pos.y;
  let floor = 0;
  for (const w of world.walls)
    if (
      oldY >= w.h - 0.001 &&
      Math.abs(pos.x - w.x) < w.w / 2 + 0.24 &&
      Math.abs(pos.z - w.z) < w.d / 2 + 0.24
    )
      floor = Math.max(floor, w.h);
  const nextHeight = vertical(jump, pos.y, vy, dt, floor, sprint);
  pos.y = nextHeight.y;
  vy = nextHeight.v;
  const oldX = pos.x,
    oldZ = pos.z;
  move(pos, velocity.x * dt, velocity.z * dt, 0.328);
  const oldWalk = walk;
  const travel = Math.hypot(pos.x - oldX, pos.z - oldZ);
  travelSpeed = travel / dt;
  if (jump.grounded) walk += gaitAdvance(travel, running, stance.crouch);
  if (!vy && Math.floor(walk / pi) !== Math.floor(oldWalk / pi))
    soundEffect("step", stance.low ? 0.051 : 0.134, Math.cos(walk) * 0.16);
  cool = Math.max(0, cool - dt);
  recover(fx, dt);
  hit -= dt;
  red = Math.max(0, red - dt * 2.7);
  feedback -= dt;
  if (feedback <= 0 && $("feedback").textContent)
    $("feedback").textContent = "";
  if (reload > 0) {
    const notch = arms[p.index].load * 0.47;
    if (reload > notch && reload - dt <= notch)
      soundEffect("latch", 0.36, 0, 0.95);
    reload = Math.max(0, reload - dt);
    if (!reload) {
      const i = p.index,
        n = Math.min(p.reserve[i], arms[i].capacity - p.ammo[i]);
      p.reserve[i] -= n;
      p.ammo[i] += n;
      soundEffect("latch", 0.48, 0, 1.31);
    }
  }
  if ((trigger && p.index === 0) || shotQueued > 0) attack();
  shotQueued = Math.max(0, shotQueued - dt);
  for (const b of bots) botStep(b, dt);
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
      s.m.scale.setScalar(0.038 * (s.life * 3 + 0.4));
    }
  near = null;
  let closest = 2.67;
  for (const c of world.containers) {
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
  if (mode === "bag" && next !== "bag") modal.replaceChildren();
  mode = next;
  turnX = turnY = jump.pending = 0;
  fallback = false;
  keys.clear();
  trigger = aim = false;
  shotQueued = 0;
  const inLobby =
    next === "menu" ||
    (["guide", "options"].includes(next) && menuOrigin === "menu");
  document.body.classList.toggle("lobby", inLobby);
  $("hud").hidden = inLobby;
  if (inLobby) menu.invalidate();
  $("hints").hidden = next !== "play";
  $("veil").hidden = ["play", "menu"].includes(next);
  $("action").textContent = "";
  modal.classList.toggle("wide", next === "bag");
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
    quiet ? "quiet" : ["spark", "pistol", "pulse"][index],
    quiet ? 0.55 : 0.87,
    pan,
    [1, 1.22, quiet ? 0.79 : 0.94][index],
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
    else renderer.render(scene, camera);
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
        ["Camera", "Mouse or arrow keys"],
        ["Crouch · switch shoulder", "C · V"],
        ["Fire · aim", "LMB · RMB"],
        ["Rifle ↔ single-shot sniper", "X"],
        ["Primary · pistol · reload", "1 · 2 · R"],
        ["Search · inventory", "E · Tab"],
        ["Medkit · shield cell", "3 · 4"],
        ["Pause · back", "Esc"],
      ]
        .map(([a, b]) => row(a, "<kbd>" + b + "</kbd>"))
        .join("") +
      '<p class="note">Click or drag gear to equip it. Click again to remove it. Opening your inventory pauses the raid.</p>',
    btn("back", "Back", true),
  );
}
function back() {
  if (menuOrigin === "pause") pause();
  else state("menu");
}
function bag(c) {
  loot = c;
  state("bag");
  renderBag();
}
function renderBag() {
  const scroll = modal.scrollTop;
  const offset = modal.querySelector(".lootList")?.scrollTop || 0;
  modal.innerHTML = inventory(p, loot);
  modal.scrollTop = scroll;
  if (modal.querySelector(".lootList"))
    modal.querySelector(".lootList").scrollTop = offset;
  actor.dress(p);
  gear(p);
  preview ??= studio(renderer);
  preview(p);
}
function inventoryAction(a, i, slot) {
  if (mode !== "bag") return;
  if (
    (a === "take" || a === "bagItem") &&
    !compatible(p.index, (a === "take" ? loot.loot : p.bag)[i])
  )
    return notify(
      "Incompatible with " +
        arms[p.index].name +
        " • Switch weapon or right-click to move",
    );
  if (a === "drag") {
    if (!moveItem(p, loot?.loot, i, slot))
      return notify("Choose a free slot or open a container");
  } else if (a === "gun") changeGun(i);
  else if (a === "med" || a === "armor") consume(a);
  else if (a === "remove") {
    if (!loadout(p, slot)[slot]) return notify("Drag an item here");
    if (!takeOff(p, slot) && !(loot && takeOff(p, slot, loot.loot)))
      return notify(
        slot === "pack" ? "Free up pocket space first" : "Inventory full",
      );
  } else if (a === "bagItem" && items[p.bag[i]]?.slot) equip(p, i);
  else if (a === "deposit" || a === "bagItem") {
    if (!loot) return notify("Open a container to store items");
    loot.loot.push(...p.bag.splice(i, 1));
  } else if (loot) {
    const list = loot.loot;
    if (a === "all") {
      for (let j = 0; j < list.length;) {
        const slot = items[list[j]].slot;
        if (slot && compatible(p.index, list[j]) && !loadout(p, slot)[slot])
          equip(p, j, list);
        else j++;
      }
      for (let j = 0; j < list.length;) if (!transfer(p, list, j)) j++;
      if (list.length) notify("No room for remaining items");
    } else if (a === "take" && items[list[i]].slot) equip(p, i, list);
    else if (!transfer(p, list, i)) return notify("Inventory full");
  }
  if (loot) loot.fx.visible = !!loot.loot.length;
  beep(724, 0.061, 0.04, "triangle", 355);
  renderBag();
}
bindInventory(modal, () => ({ p }), inventoryAction, notify);
function consume(id) {
  if (use(p, id)) {
    beep(542, 0.16, 0.069, "sine", 900);
    gear(p);
  } else
    notify(
      !p[id] ? "No items left" : id === "med" ? "Health full" : "Shield full",
    );
}
function finish(result) {
  const win = result === "won";
  state("end");
  gear(p);
  let bank = 0,
    saved = false;
  try {
    bank = Number(localStorage.getItem("outpost.credits")) || 0;
    if (win) {
      bank += value(p);
      localStorage.setItem("outpost.credits", String(bank));
    }
    saved = true;
  } catch {}
  beep(win ? 487 : 180, 0.73, 0.079, "triangle", win ? 960 : 54);
  ui(
    win
      ? "Extraction complete"
      : result === "timeout"
        ? "Time expired"
        : "Raid failed",
    "<p>" +
      (win
        ? "You made it back to base. Valuables converted to credits."
        : "You lost your loot from this raid.") +
      "</p>" +
      row("Eliminations", p.kills) +
      row("Credits earned", win ? value(p) : 0) +
      row("Local balance", saved ? bank + " cr" : "Storage unavailable"),
    btn("retry", "New raid", true) + btn("home", "Menu"),
  );
}
$("start").onclick = play;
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
  if (a === "play") return play();
  if (a === "home" || a === "retry") {
    reset();
    if (a === "retry") play();
    else state("menu");
    return;
  }
  if (a === "back") return back();
  if (a === "cancel") return pause();
  if (a === "quit") {
    state("quit");
    return ui(
      "Leave raid?",
      "<p>All loot from this raid will be lost.</p>",
      btn("cancel", "Back", true) + btn("home", "Leave raid"),
    );
  }
  if (a === "guide" || a === "options") {
    menuOrigin = "pause";
    return a === "guide" ? guide() : settings();
  }
  inventoryAction(a, i, b.dataset.slot);
};
window.onkeydown = (e) => {
  const k = e.code;
  if (
    mode === "menu" &&
    !menu.debug &&
    k === "Enter" &&
    document.activeElement === document.body
  )
    return play();
  if (mode === "play" || mode === "bag") e.preventDefault();
  if (e.repeat) return;
  if (k === "Escape") {
    if (mode === "menu" && menu.debug) {
      menu.close();
      return;
    }
    if (mode === "play") pause();
    else if (mode === "bag") pause();
    else if (mode === "options" || mode === "guide") back();
    else if (mode === "quit") pause();
    return;
  }
  if (mode === "bag") {
    if (k === "KeyX") {
      changeGun(2 - p.primary);
      renderBag();
    }
    if (k === "Tab" || k === "KeyE") play();
    if (k === "Digit1" || k === "Digit2") {
      changeGun(k === "Digit1" ? p.primary : 1);
      renderBag();
    }
    if (k === "Digit3" || k === "Digit4") {
      consume(k === "Digit3" ? "med" : "armor");
      renderBag();
    }
    return;
  }
  if (mode !== "play") return;
  keys.add(k);
  if (k === "Space" || k === "KeyQ") {
    queueJump(jump);
    stance.low = false;
  }
  if (k === "KeyC") stance.low = !stance.low;
  if (k === "ShiftLeft" || k === "ShiftRight") stance.low = false;
  if (k === "KeyV") {
    stance.side *= -1;
    message(stance.side < 0 ? "Left shoulder" : "Right shoulder", 0.54);
  }
  if (k === "Tab") bag(null);
  if (k === "KeyE" && near) bag(near);
  if (k === "KeyX") {
    changeGun(2 - p.primary);
    message(arms[p.index].kind, 0.75);
  }
  if (k === "KeyR") recharge();
  if (k === "Digit1" || k === "Digit2")
    changeGun(k === "Digit1" ? p.primary : 1);
  if (k === "Digit3" || k === "Digit4")
    consume(k === "Digit3" ? "med" : "armor");
};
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
  if (fallback) lockCursor();
  if (e.button === 0) {
    trigger = true;
    shotQueued = 0.092;
    attack();
  }
  if (e.button === 2) aim = true;
};
window.onmouseup = (e) => {
  if (e.button === 0) trigger = false;
  if (e.button === 2) aim = false;
};
window.oncontextmenu = (e) => e.preventDefault();
let prevFrame = 0;
setInterval(() => {
  if (showFps) $("fps").textContent = frame - prevFrame + " FPS";
  prevFrame = frame;
}, 1000);
reset();
requestAnimationFrame(animate);
if (__DEV__)
  window.debugGame = {
    get state() {
      return {
        p,
        mode,
        pos,
        near,
        yaw,
        pitch,
        frame,
        bots,
        actor,
        jump,
        stance,
        fx,
        camera,
        audio,
        fallback,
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
