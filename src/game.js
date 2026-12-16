import * as T from "three";
import { V, flat, ball, glow, pi } from "./art.js";
import { hero, enemy } from "./hero.js";
import { createWorld, limit } from "./world.js";
import {
  start,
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
} from "./rules.js";
import { $, gear, resizeHud, mapDraw, tile, icon } from "./hud.js";

const canvas = $("game");
const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
if (!gl) {
  $("notice").textContent =
    "Gra wymaga WebGL 2. Włącz akcelerację sprzętową w przeglądarce.";
  throw Error("WebGL 2 unavailable");
}
const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.045, 300);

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
  kick = 0,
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
let audio;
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
  gain.connect(audio.destination);
  o.start();
  o.stop(t + duration);
}
function resize() {
  resizeHud();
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
  pos.set(start.x, 0, start.z);
  velocity.set(0, 0, 0);
  yaw = vy = walk = reload = cool = kick = ads = hit = red = feedback = 0;
  pitch = -0.115;
  for (const b of bots) {
    b.root.visible = b.shadow.visible = true;
    b.root.position.set(b.x, 0, b.z);
    b.root.rotation.y = pi + 0.12;
    b.hp = 100;
    b.wait = 1.65 + b.i * 0.16;
    b.phase = b.i;
    b.alert = false;
  }
  for (const [i, c] of world.containers.entries()) {
    c.fx.visible = true;
    const roll = (a) => a[Math.floor(Math.random() * a.length)];
    c.loot =
      i === 0
        ? ["prism", "energy", "med", "gear"]
        : [
            roll(
              c.locker
                ? ["armor", "med", "pulse"]
                : ["energy", "flux", "prism", "armor"],
            ),
            roll(["gear", "coin", "core"]),
            roll(["coin", "energy", "pulse", "med"]),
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
  actor.guns.forEach((g, i) => (g.visible = !i));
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
  actor.root.rotation.y = -yaw - 0.295 * (1 - ads);
  const focus = pos.clone();
  focus.y += 1.54;
  camera.rotation.set(pitch + kick * 0.35, -yaw, 0, "YXZ");
  const dir = camera.getWorldDirection(new V());
  const back = dir
    .multiplyScalar(-3.89 + ads * 2.13)
    .addScaledVector(
      right,
      Math.min(1.28, camera.aspect * 0.72) * (1 - 0.48 * ads),
    );
  const len = back.length();
  back.normalize();
  const distance = wallDistance(focus, back, len, 0.18);
  camera.position
    .copy(focus)
    .addScaledVector(back, Math.max(0.09, distance - 0.04));
  camera.position.y = Math.max(0.24, camera.position.y);
  actor.body.visible = distance > 0.98;
  camera.fov = 56 - ads * 17;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  world.sky.position.copy(camera.position);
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
  $("reticle").style.setProperty("--gap", 9 + kick * 59 - ads * 5 + "px");
  $("hit").style.opacity = hit > 0 ? 1 : 0;
  $("red").style.opacity = red;
  if (frame % 3 === 0 || (mode !== "play" && frame === 1))
    drawMap(pos.x, pos.z, yaw);
  if (mode !== "play") return;
  let prompt = "";
  if (p.escape > 0)
    prompt =
      "EWAKUACJA • " +
      Math.max(0, 4 - p.escape).toFixed(1) +
      " s<br>Zostań na lądowisku";
  else if (reload > 0) prompt = "Ładowanie • " + reload.toFixed(1) + " s";
  else if (near)
    prompt =
      "<kbd>E</kbd> " +
      (near.loot.length
        ? "Przeszukaj " + (near.locker ? "szafkę" : "skrzynię")
        : "Pusta " + (near.locker ? "szafka" : "skrzynia"));
  else if (!p.ammo[p.index])
    prompt = p.reserve[p.index]
      ? "<kbd>R</kbd> Przeładuj"
      : "Brak ładunków • zmień broń";
  if ($("action").innerHTML !== prompt) $("action").innerHTML = prompt;
  if (frame % 4 === 0) gear(p);
}
function animate(ms) {
  if (mode === "menu" && frame > 0 && ms - last < 40) {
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
  if (mode === "play" || mode === "menu" || frame === 1) {
    time += dt;
    const speed = Math.min(1, velocity.length() / 6);
    actor.animate(
      time,
      walk,
      speed,
      vy !== 0,
      kick,
      Math.sin((pi * reload) / weapon(p.index, p.mods).load),
      pitch,
    );
    for (const b of bots) {
      const v = b.root.position;
      b.shadow.position.set(v.x, 0.017, v.z);
      b.body.position.y = 0.019 * Math.sin(time * 3 + b.i);
      b.legs.forEach(
        (leg, i) => (leg.rotation.x = (i ? 1 : -1) * 0.49 * Math.sin(b.phase)),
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
    flash.visible = kick > 0.043;
    cameraStep();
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
  p.index = i;
  reload = 0;
  cool = 0.21;
  trigger = false;
  actor.guns.forEach((g, j) => (g.visible = i === j));
  beep(377);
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
  beep(223, 0.16, 0.042, "triangle");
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
  kick = Math.min(0.24, kick + gun.kick * 4);
  beep(p.index ? 169 : 285, 0.152, 0.108, "sawtooth", 44);
  beep(109, 0.207, 0.19, "triangle", 29);
  let total = 0,
    kill = false;
  const origin = actor.tip.getWorldPosition(new V());
  const shoulder = pos.clone().add(new V(0, 1.32, 0));
  const barrel = origin.clone().sub(shoulder);
  const length = barrel.length();
  const obstruction = wallDistance(shoulder, barrel.normalize(), length);
  if (obstruction < length - 0.02) {
    burst(shoulder.addScaledVector(barrel, obstruction), 0xffcf68);
    return;
  }
  for (let n = 0; n < gun.bursts; n++) {
    const d =
      gun.spread * (1 - 0.56 * ads) * (1 + (0.38 * velocity.length()) / 7);
    const vec = new V((Math.random() - 0.5) * d, (Math.random() - 0.5) * d, -1)
      .normalize()
      .applyQuaternion(camera.quaternion);
    const a = camera.position;
    let dist = wallDistance(a, vec, 110),
      bot = null;
    for (const b of bots) {
      if (b.hp <= 0) continue;
      const q = b.root.position;
      const box = new T.Box3(
        new V(q.x - 0.475, q.y, q.z - 0.398),
        new V(q.x + 0.475, q.y + 1.91, q.z + 0.398),
      );
      if (ray.intersectBox(box, point) && a.distanceTo(point) < dist) {
        dist = a.distanceTo(point);
        bot = b;
      }
    }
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
      burst(at, 0xff6132, 4);
      if (bot.hp <= 0) {
        bot.root.visible = bot.shadow.visible = false;
        kill = true;
        p.kills++;
        burst(at, 0xffcd46, 15);
      }
    } else if (dist < 99 && n < 3) burst(at, 0xffe899, 3);
  }
  if (total) {
    hit = 0.142;
    message(kill ? "BOT WYELIMINOWANY" : "−" + total, kill ? 1.17 : 0.39);
    beep(kill ? 1220 : 810, 0.109, 0.039, "sine", kill ? 1690 : 1010);
  }
  gear(p);
}
function botStep(b, dt) {
  if (b.hp <= 0) return;
  const q = b.root.position;
  const dir = pos.clone().sub(q),
    dist = dir.length();
  const visible =
    dist < (b.alert ? 33 : 22) &&
    wallDistance(
      q.clone().add(new V(0, 1.35, 0)),
      dir.clone().normalize(),
      dist,
    ) >=
      dist - 0.02;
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
      beep(143, 0.13, 0.017, "square", 54);
      const hitPlayer = Math.random() < (dist < 7 ? 0.72 : 0.49);
      const endpoint = pos
        .clone()
        .add(new V(hitPlayer ? 0 : 1.04, hitPlayer ? 1.12 : 0.45, 0));
      trail(q.clone().add(new V(0, 1.26, 0)), endpoint, 0xff7148);
      if (hitPlayer) {
        hurt(p, 7 + Math.floor(Math.random() * 4));
        red = 0.75;
        beep(94, 0.15, 0.082);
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
  if (keys.has("ArrowLeft")) yaw -= dt * 1.8;
  if (keys.has("ArrowRight")) yaw += dt * 1.8;
  if (keys.has("ArrowUp")) pitch = clamp(pitch + dt, -1.05, 0.894);
  if (keys.has("ArrowDown")) pitch = clamp(pitch - dt, -1.05, 0.894);
  ads = T.MathUtils.damp(ads, aim ? 1 : 0, 16, dt);
  const sprint =
    (keys.has("ShiftLeft") || keys.has("ShiftRight")) && !aim && !trigger;
  const dx = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
    dz = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
  const speed = aim ? 2.77 : sprint ? 8.23 : 5.19;
  const target = new V(
    Math.cos(yaw) * dx + Math.sin(yaw) * dz,
    0,
    Math.sin(yaw) * dx - Math.cos(yaw) * dz,
  )
    .normalize()
    .multiplyScalar(speed);
  velocity.lerp(target, 1 - Math.exp(-16 * dt));
  const oldY = pos.y;
  vy -= dt * 18;
  pos.y += vy * dt;
  let floor = 0;
  for (const w of world.walls)
    if (
      oldY >= w.h - 0.001 &&
      Math.abs(pos.x - w.x) < w.w / 2 + 0.24 &&
      Math.abs(pos.z - w.z) < w.d / 2 + 0.24
    )
      floor = Math.max(floor, w.h);
  if (pos.y <= floor) {
    pos.y = floor;
    vy = 0;
  }
  move(pos, velocity.x * dt, velocity.z * dt, 0.328);
  const oldWalk = walk;
  walk += dt * velocity.length() * 1.97;
  if (!vy && Math.floor(walk / pi) !== Math.floor(oldWalk / pi))
    beep(90, 0.059, 0.028, "triangle");
  cool = Math.max(0, cool - dt);
  kick *= Math.exp(-14 * dt);
  hit -= dt;
  red = Math.max(0, red - dt * 2.7);
  feedback -= dt;
  if (feedback <= 0 && $("feedback").textContent)
    $("feedback").textContent = "";
  if (reload > 0) {
    reload = Math.max(0, reload - dt);
    if (!reload) {
      const i = p.index,
        n = Math.min(p.reserve[i], arms[i].capacity - p.ammo[i]);
      p.reserve[i] -= n;
      p.ammo[i] += n;
      beep(455, 0.086);
    }
  }
  if (trigger) attack();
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
  mode = next;
  keys.clear();
  trigger = aim = false;
  $("startbar").hidden = next !== "menu";
  $("tools").hidden = next !== "menu";
  $("hints").hidden = next !== "play";
  $("veil").hidden = ["play", "menu"].includes(next);
  $("action").textContent = "";
  modal.classList.toggle("wide", next === "bag");
  if (next !== "play" && document.pointerLockElement)
    document.exitPointerLock();
  if (next !== "play") document.body.style.cursor = "";
}
async function play() {
  if (!audio && window.AudioContext) audio = new AudioContext();
  audio?.resume();
  state("play");
  beep(540, 0.075);
  if (document.pointerLockElement === canvas) return;
  try {
    if (!canvas.requestPointerLock) throw Error();
    await canvas.requestPointerLock();
  } catch {
    freeMouse();
  }
}
function freeMouse() {
  if (mode !== "play" || fallback) return;
  fallback = true;
  notify(
    "Kursor wolny. Obracaj kamerę myszą lub strzałkami. Kliknij, aby ponowić blokadę.",
  );
}
document.onpointerlockerror = freeMouse;
document.onpointerlockchange = () => {
  if (document.pointerLockElement === canvas) {
    fallback = false;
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
    "Pauza",
    "<p>Przeszukuj pojemniki i dotrzyj do zielonego znacznika. Pozostań na lądowisku przez 4 sekundy przed upływem czasu.</p>" +
      row("Wartość łupu", value(p) + " kr") +
      row("Pozostały czas", $("timer").textContent),
    btn("play", "Wznów", true) +
      btn("guide", "Sterowanie") +
      btn("options", "Ustawienia") +
      btn("quit", "Opuść rajd"),
  );
}
function settings() {
  state("options");
  ui(
    "Ustawienia",
    '<label class="row">Czułość myszy<input id="sensitivity" type="range" min="0.2" max="2" step="0.1" value="' +
      sensitivity +
      '"></label><label class="row">Rozdzielczość obrazu<select id="quality">' +
      [
        [0.65, "Niska • 65%"],
        [0.82, "Średnia • 82%"],
        [1, "Wysoka • 100%"],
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
      '</select></label><label class="row">Dźwięk<input type="checkbox" id="soundCheck" ' +
      (sound ? "checked" : "") +
      '></label><label class="row">Licznik FPS<input type="checkbox" id="fpsCheck" ' +
      (showFps ? "checked" : "") +
      "></label>",
    btn("back", "Gotowe", true),
  );
  $("sensitivity").oninput = (e) => (sensitivity = +e.target.value);
  $("quality").onchange = (e) => {
    quality = +e.target.value;
    resize();
    renderer.render(scene, camera);
  };
  $("soundCheck").onchange = toggleSound;
  $("fpsCheck").onchange = (e) => {
    showFps = e.target.checked;
    if (!showFps) $("fps").textContent = "";
  };
}
function toggleSound() {
  sound = !sound;
  $("sound").innerHTML = icon(sound ? "volume" : "mute");
  $("sound").title = sound ? "Wycisz" : "Włącz dźwięk";
}
function guide() {
  state("guide");
  ui(
    "Sterowanie",
    "<p>Zbierz łup i dotrzyj do zielonego punktu. Utrzymaj pozycję przez 4 sekundy, aby zakończyć rajd.</p>" +
      [
        ["Ruch · sprint · skok", "WASD · Shift · Spacja"],
        ["Kamera", "Mysz lub strzałki"],
        ["Strzał · celowanie", "LPM · PPM"],
        ["Zmiana broni · przeładowanie", "1 / 2 · R"],
        ["Przeszukaj · plecak", "E · Tab"],
        ["Apteczka · tarcza", "3 · 4"],
        ["Pauza · powrót", "Esc"],
      ]
        .map(([a, b]) => row(a, "<kbd>" + b + "</kbd>"))
        .join("") +
      '<p class="note">W plecaku kliknij moduł, aby przypisać go do wybranej broni. Gra zatrzymuje się na czas przeszukiwania.</p>',
    btn("back", "Wróć", true),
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
  const bagGrid = Array.from({ length: capacity }, (_, i) =>
    tile(
      p.bag[i],
      "bagItem",
      i,
      items[p.bag[i]]?.slot ? "Zainstaluj" : undefined,
    ),
  ).join("");
  const mods = Object.values(p.mods[p.index]);
  const summary =
    row("Apteczki × " + p.med, btn("med", "Użyj [3]")) +
    row("Ogniwa × " + p.armor, btn("armor", "Użyj [4]")) +
    row("Rezerwa • Iskra / Puls", p.reserve.join(" / "));
  const left =
    "<section><h3>Plecak • " +
    p.bag.length +
    " / " +
    capacity +
    "  ·  " +
    value(p) +
    ' kr</h3><div class="grid">' +
    bagGrid +
    "</div>" +
    summary +
    "</section>";
  const right =
    "<section>" +
    (loot
      ? "<h3>" +
        (loot.locker ? "Szafka" : "Skrzynia zaopatrzenia") +
        "</h3>" +
        (loot.loot.length
          ? '<div class="grid">' +
            loot.loot.map((id, i) => tile(id, "take", i)).join("") +
            "</div>"
          : "<p>Pojemnik jest pusty.</p>")
      : "") +
    '<h3>Moduły</h3><div class="tabs">' +
    arms
      .map(
        (a, i) =>
          '<button class="' +
          (i === p.index ? "selected" : "") +
          '" data-act="gun" data-i="' +
          i +
          '">' +
          (i + 1) +
          " • " +
          a.name +
          "</button>",
      )
      .join("") +
    "</div>" +
    (mods.length
      ? '<div class="grid">' +
        mods.map((id, i) => tile(id, "remove", i)).join("") +
        "</div>"
      : '<p class="note">Brak zainstalowanych modułów.</p>') +
    '<p class="note">Kliknij łup, aby go zabrać. Kliknij moduł w plecaku, aby go zainstalować. Kliknij zainstalowany moduł, aby go zdjąć. Kosztowności możesz odłożyć do otwartego pojemnika.</p></section>';
  ui(
    "Ekwipunek",
    '<div class="cols">' + left + right + "</div>",
    btn("play", "Wróć do gry", true) +
      (loot && loot.loot.length ? btn("all", "Zabierz wszystko") : ""),
  );
  gear(p);
}
function consume(id) {
  if (use(p, id)) {
    beep(542, 0.16, 0.069, "sine", 900);
    gear(p);
  } else
    notify(
      !p[id]
        ? "Brak przedmiotu"
        : id === "med"
          ? "Pełne zdrowie"
          : "Tarcza naładowana",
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
      ? "Ewakuacja udana"
      : result === "timeout"
        ? "Czas minął"
        : "Rajd nieudany",
    "<p>" +
      (win
        ? "Transport dotarł do bazy. Łup wymieniono na kredyty."
        : "Utracono przedmioty z tego rajdu.") +
      "</p>" +
      row("Wyeliminowane boty", p.kills) +
      row("Zdobyte kredyty", win ? value(p) : 0) +
      row("Saldo w przeglądarce", saved ? bank + " kr" : "Zapis niedostępny"),
    btn("retry", "Kolejny rajd", true) + btn("home", "Menu"),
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
      "Opuścić rajd?",
      "<p>Stracisz zebrany łup.</p>",
      btn("cancel", "Wróć", true) + btn("home", "Opuść rajd"),
    );
  }
  if (a === "guide" || a === "options") {
    menuOrigin = "pause";
    return a === "guide" ? guide() : settings();
  }
  if (a === "take" || a === "all") {
    if (a === "take") {
      if (!transfer(p, loot.loot, i)) notify("Plecak pełny");
    } else
      for (let j = 0; j < loot.loot.length;)
        if (!transfer(p, loot.loot, j)) {
          j++;
          notify("Plecak pełny");
        }
    beep(731);
  } else if (a === "gun") changeGun(i);
  else if (a === "med" || a === "armor") consume(a);
  else if (a === "bagItem") {
    if (!equip(p, i)) {
      if (loot) loot.loot.push(...p.bag.splice(i, 1));
      else notify("Otwórz pojemnik, aby odłożyć przedmiot.");
    }
  } else if (a === "remove") {
    const m = p.mods[p.index],
      slot = Object.keys(m)[i];
    if (p.bag.length < capacity) {
      p.bag.push(m[slot]);
      delete m[slot];
    } else notify("Plecak pełny");
  }
  if (loot) loot.fx.visible = !!loot.loot.length;
  renderBag();
};
window.onkeydown = (e) => {
  const k = e.code;
  if (
    mode === "menu" &&
    k === "Enter" &&
    document.activeElement === document.body
  )
    return play();
  if (mode === "play" || mode === "bag") e.preventDefault();
  if (e.repeat) return;
  if (k === "Escape") {
    if (mode === "play") pause();
    else if (mode === "bag") pause();
    else if (mode === "options" || mode === "guide") back();
    else if (mode === "quit") pause();
    return;
  }
  if (mode === "bag") {
    if (k === "Tab" || k === "KeyE") play();
    if (k === "Digit1" || k === "Digit2") {
      changeGun(+k.at(-1) - 1);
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
  if (k === "Space" && vy === 0) vy = 7.13;
  if (k === "Tab") bag(null);
  if (k === "KeyE" && near) bag(near);
  if (k === "KeyR") recharge();
  if (k === "Digit1" || k === "Digit2") changeGun(+k.at(-1) - 1);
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
  const factor = 0.00235 * sensitivity * (1 - ads * 0.42);
  yaw += clamp(e.movementX, -260, 260) * factor;
  pitch = clamp(pitch - clamp(e.movementY, -220, 220) * factor, -1.05, 0.894);
};
canvas.onmousedown = (e) => {
  if (mode !== "play") return;
  if (fallback) canvas.requestPointerLock?.()?.catch(freeMouse);
  if (e.button === 0) {
    trigger = true;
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
