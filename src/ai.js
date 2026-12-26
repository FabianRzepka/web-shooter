import { navigation } from "./navigation.js";
import { locations } from "./locations.js";
import { scavenge, stocked } from "./loot.js";
import { roles } from "./roles.js";
import { exits, raidTime, spawnPoints } from "./rules.js";

// Guards stay around their post, so they never leave their location.
export const posts = locations.flatMap((l) => l.posts);
// Places on both sides of a doorway, so that guards walk through it.
const rounds = locations.flatMap((l) => l.rounds ?? []);
export const rivals = 3;
// Rivals head for the exit after about a third of the raid.
const leaving = Math.round(raidTime * 0.344);
// One of the eight insertions for the player. Rivals enter well away from it.
export function deployment(rng = Math.random) {
  const start = spawnPoints[Math.floor(rng() * spawnPoints.length)];
  const available = spawnPoints.filter((p) => distance(p, start) > 50);
  return {
    start,
    rivals: Array.from(
      { length: rivals },
      () => available.splice(Math.floor(rng() * available.length), 1)[0],
    ),
  };
}
// How far a fighter on alert looks for the opponent. The rifle with a scope
// reaches across the open ground. Team matches keep their own distance.
export const alertSight = (b) => (b.team ? 33 : b.weaponIndex === 2 ? 90 : 50);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const location = (b) => b.root.position;
export function hostile(a, b) {
  if (a.team || b.team) return a !== b && a.team !== b.team;
  return a !== b && !!(a.raider || b.raider || a.player || b.player);
}
export function turnToward(b, dt, combat) {
  const yaw = b.root.rotation.y,
    goal = b.heading;
  const delta = Math.atan2(Math.sin(goal - yaw), Math.cos(goal - yaw));
  const limit = combat ? 3.7 : 2.55;
  // Ease into a turn, including reversals as a target crosses behind the bot.
  const desired = Math.max(-limit, Math.min(limit, delta * 7));
  b.turnSpeed += (desired - b.turnSpeed) * (1 - Math.exp(-22 * dt));
  const rotation = b.turnSpeed * dt;
  if (rotation * delta >= 0 && Math.abs(rotation) >= Math.abs(delta)) {
    b.turnSpeed = 0;
    return yaw + delta;
  }
  return yaw + rotation;
}
export function resetMind(b) {
  Object.assign(b, {
    target: null,
    visible: false,
    heading: b.root.rotation.y,
    turnSpeed: 0,
    lock: 0,
    focusTime: 0,
    alert: false,
    memory: 0,
    lastSeen: null,
    aim: 0,
    pace: 0,
    retry: false,
    scan: b.i * 0.017,
    decision: b.i * 0.037,
    order: "idle",
    path: [],
    crossing: null,
    stuck: 0,
    pauseTime: 0,
    cover: null,
    peek: null,
    pressure: false,
    side: b.i % 2 ? 1 : -1,
    flankDelay: 0,
    coverDelay: 0,
    // Side steps, suppressing for a flanking ally, and a player who sits still.
    strafeDelay: 0,
    holding: 0,
    still: 0,
    anchor: null,
    // A noise worth a look, and the time until this bot reacts to it.
    noise: null,
    hearDelay: 0,
    goal: null,
    visited: [],
    elapsed: 0,
    escaped: false,
  });
}
export function notice(b, source, hit = false) {
  if (!hostile(b, source) || b.hp <= 0) return;
  if (b.target !== source && b.target && (b.lock > 0 || (!hit && b.visible)))
    return;
  const q = location(source);
  if (b.target !== source) {
    b.visible = false;
    b.decision = b.pauseTime = 0;
    b.lock = 1.7;
    b.order = "idle";
    b.path = [];
  }
  b.target = source;
  b.lastSeen = { x: q.x, y: q.y, z: q.z, duck: source.duck };
  b.memory = Math.max(b.memory, hit ? 7 : 4);
  b.alert = true;
  if (hit) {
    b.pressure = true;
    b.scan = b.decision = 0;
  }
}

export function tactics(
  walls,
  bots,
  caches,
  player,
  clear,
  move,
  rng = Math.random,
  goals = [],
  gate = () => exits[0],
  steep = null,
  // Throws a grenade from a bot at a point. False when no throw gets there.
  lob = () => false,
) {
  const nav = navigation(walls, steep);
  const candidates = [player, ...bots];
  // Nobody throws right after somebody else did.
  let lobDelay = 0;
  const free = (b, at) =>
    !bots.some(
      (other) =>
        other !== b &&
        other.hp > 0 &&
        (distance(location(other), at) < 1.15 ||
          (other.path.length && distance(other.path.at(-1), at) < 1.45)),
    );

  function sees(b, target) {
    return clear(
      location(b),
      1.35 - 0.36 * b.duck,
      location(target),
      1.35 - 0.36 * target.duck,
    );
  }
  function observe(b) {
    const q = location(b);
    let best = Infinity,
      seen = null;
    for (const t of candidates) {
      if (t.hp <= 0 || !hostile(b, t)) continue;
      if (b.target && b.lock > 0 && b.target !== t) continue;
      const at = location(t);
      const range = b.alert ? alertSight(b) : b.camp ? 62 : b.raider ? 26 : 22;
      const d = (at.x - q.x) ** 2 + (at.z - q.z) ** 2 + (at.y - q.y) ** 2;
      // A distant, silent opponent behind a patrol is not instantly spotted.
      if (!b.alert && d > 8 * 8) {
        const yaw = b.root.rotation.y;
        const ahead =
          (q.x - at.x) * Math.sin(yaw) + (q.z - at.z) * Math.cos(yaw);
        if (ahead < 0.24 * Math.sqrt(d)) continue;
      }
      const score = d * (b.target === t ? 0.48 : 1);
      if (d > range * range || score >= best || !sees(b, t)) continue;
      seen = t;
      best = score;
    }
    b.visible = false;
    if (!seen) return;
    const contact = seen !== b.target;
    notice(b, seen);
    b.visible = true;
    b.focusTime = 1.1;
    b.memory = b.raider ? 8 : 6;
    if (contact && (b.team || (!b.raider && !b.route))) {
      for (const ally of bots) {
        if (
          ally !== b &&
          (b.team ? ally.team === b.team : !ally.raider && !ally.route) &&
          ally.hp > 0 &&
          !ally.visible &&
          distance(location(ally), q) < 16
        )
          notice(ally, seen);
      }
    }
  }
  function travel(b, order, dest, maxLength = Infinity) {
    const path = nav.route(location(b), dest, maxLength);
    if (!path) return false;
    let last = location(b),
      length = 0;
    for (const p of path) {
      length += distance(last, p);
      last = p;
    }
    if (length > maxLength) return false;
    b.order = order;
    b.path = path;
    b.pauseTime = b.stuck = 0;
    return true;
  }

  // A defensible position must block a low shot and have a nearby firing angle.
  function takeCover(b) {
    const from = location(b),
      enemy = b.lastSeen;
    const spots = [];
    for (const p of nav.cover) {
      const x = p.x - from.x,
        z = p.z - from.z;
      if (x * x + z * z > 121 || distance(enemy, p) < 4) continue;
      const score = x * x + z * z + Math.abs(distance(enemy, p) - 14) * 2;
      spots.push({ p, score });
    }
    spots.sort((a, b) => a.score - b.score);
    for (const { p } of spots.slice(0, 20)) {
      if (!free(b, p) || clear(p, 1, enemy, 1.35)) continue;
      const d = distance(enemy, p),
        ux = (enemy.z - p.z) / d,
        uz = (p.x - enemy.x) / d;
      for (const offset of [0, 1.5, -1.5, 2.7, -2.7, 4, -4]) {
        const peek = {
          x: Math.round((p.x + ux * offset) * 2) / 2,
          z: Math.round((p.z + uz * offset) * 2) / 2,
        };
        if (
          !nav.open(peek.x, peek.z) ||
          !clear(peek, 1.35, enemy, 1.35 - 0.36 * enemy.duck)
        )
          continue;
        if (!travel(b, "cover", p, 15)) break;
        b.cover = p;
        b.peek = peek;
        b.coverDelay = b.role ? 3.5 + 1.5 * roles[b.role].hide : 5;
        return true;
      }
    }
    return false;
  }
  // Guards who fight the same opponent nearby. Raiders are on their own.
  const mates = (b) =>
    b.raider || b.team
      ? []
      : bots.filter(
          (m) =>
            m !== b &&
            m.hp > 0 &&
            !m.raider &&
            !m.route &&
            m.target === b.target &&
            distance(location(m), location(b)) < 28,
        );
  // A short step to the side that keeps the opponent in sight.
  function strafe(b) {
    b.strafeDelay = 1.2 + rng() * 1.6;
    if (rng() >= roles[b.role].strafe * (1 - (b.ease ?? 0))) return false;
    const q = location(b),
      enemy = b.lastSeen,
      d = distance(enemy, q);
    if (d < 3) return false;
    const ux = (enemy.z - q.z) / d,
      uz = (q.x - enemy.x) / d,
      first = rng() < 0.5 ? 1 : -1;
    for (const side of [first, -first])
      for (const length of [2.8, 1.6]) {
        const spot = {
          x: Math.round((q.x + ux * side * length) * 2) / 2,
          z: Math.round((q.z + uz * side * length) * 2) / 2,
        };
        if (
          nav.open(spot.x, spot.z) &&
          free(b, spot) &&
          clear(spot, 1.35, enemy, 1.35 - 0.36 * enemy.duck) &&
          travel(b, "strafe", spot, 4)
        )
          return true;
      }
    return false;
  }
  // Somebody who stays in one place for long gets a grenade.
  function flush(b) {
    if (!(b.frags > 0) || b.still < 7 || lobDelay > 0 || b.wait > 5) return false;
    const at = b.lastSeen,
      d = distance(location(b), at);
    if (d < 9 || d > 21) return false;
    if (bots.some((m) => m.hp > 0 && !hostile(b, m) && distance(location(m), at) < 8))
      return false;
    if (!lob(b, at)) {
      b.still = 4;
      return false;
    }
    b.frags--;
    b.still = 0;
    lobDelay = 25;
    b.order = "aim";
    b.path = [];
    b.pauseTime = 1.2;
    return true;
  }
  function flank(b, wide = false) {
    const q = location(b),
      enemy = b.lastSeen,
      ring = roles[b.role]?.ring;
    const angle = Math.atan2(q.z - enemy.z, q.x - enemy.x);
    const radius = Math.min(
      ring?.[1] ?? (b.weaponIndex === 2 ? 21 : 15),
      Math.max(ring?.[0] ?? 7, distance(enemy, q) * 0.82),
    );
    for (const side of [b.side, -b.side])
      for (const turn of wide ? [1.45, 1.85, 1.1, 0.8] : [0.98, 0.68, 1.32, 1.7]) {
        const a = angle + side * turn;
        const spot = {
          x: Math.round(enemy.x + Math.cos(a) * radius),
          z: Math.round(enemy.z + Math.sin(a) * radius),
        };
        if (
          !nav.open(spot.x, spot.z) ||
          !free(b, spot) ||
          !clear(spot, 1.35, enemy, 1.35 - 0.36 * enemy.duck)
        )
          continue;
        if (travel(b, "flank", spot, wide ? 42 : 30)) {
          b.side = -side;
          b.flankDelay = 5 + rng() * 2;
          return true;
        }
      }
    return false;
  }
  function combat(b) {
    const role = roles[b.role];
    if (role && flush(b)) return;
    if (b.pressure) {
      b.pressure = false;
      if (
        b.order !== "cover" &&
        b.order !== "hide" &&
        b.coverDelay < 2 &&
        takeCover(b)
      )
        return;
    }
    if (["flank", "cover", "peek", "strafe"].includes(b.order) && b.path.length) return;
    if (b.order === "cover") {
      b.order = "hide";
      b.pauseTime = (0.75 + rng() * 0.8) * (role?.hide ?? 1);
      return;
    }
    // Keep the opponent busy while an ally goes around.
    if (b.holding > 0 && b.order !== "hide") {
      b.order = "aim";
      b.path = [];
      b.pauseTime = 0.3;
      return;
    }
    if (role && b.visible && b.order === "aim" && b.strafeDelay <= 0 && !b.camp && strafe(b))
      return;
    if (b.pauseTime > 0) return;
    if (b.order === "hide") {
      const heal = b.carried.findIndex(
        (id) => id === "med" || id === "bandage",
      );
      if (b.raider && b.hp < 65 && heal >= 0) {
        b.hp = Math.min(
          100,
          b.hp + (b.carried.splice(heal, 1)[0] === "med" ? 50 : 20),
        );
      }
      if (travel(b, "peek", b.peek, 6)) return;
    }
    if (b.order === "peek" || b.order === "flank") {
      b.order = "aim";
      b.pauseTime = 1.1;
      return;
    }
    if (b.order === "strafe") {
      b.order = "aim";
      b.pauseTime = 0.4 + rng() * 0.5;
      return;
    }
    if (b.order === "search" && b.path.length && !b.visible) return;
    // The camper keeps his nest unless somebody gets close.
    if (b.camp && distance(location(b), b.lastSeen) > 14) {
      b.order = "aim";
      b.pauseTime = 0.6;
      b.path = [];
      return;
    }
    // Whoever is patient waits for the opponent to show up again.
    if (role && !b.visible && b.memory > (b.raider ? 8 : 6) - role.patient && b.order === "aim") {
      b.pauseTime = 0.4;
      return;
    }
    const allies = role ? mates(b) : [];
    // One guard at a time goes around while the others fire.
    const busy = allies.some((m) => m.order === "flank" && m.path.length);
    const around = () => {
      if (busy || b.flankDelay > 0) return false;
      const helper = allies
        .filter((m) => m.order !== "flank" && sees(m, b.target))
        .sort((m, n) => distance(location(m), b.lastSeen) - distance(location(n), b.lastSeen))[0];
      if (!flank(b, !!helper)) return false;
      if (helper && !b.ease) helper.holding = 4.5;
      return true;
    };
    const flankFirst = role
      ? !role.coverFirst || !b.visible
      : b.raider || b.i % 2 === 1 || !b.visible;
    if (flankFirst && around()) return;
    if (b.coverDelay <= 0 && takeCover(b)) return;
    if (around()) return;
    if (!b.visible && distance(location(b), b.lastSeen) > 2) {
      const at = { x: b.lastSeen.x, z: b.lastSeen.z };
      if (travel(b, "search", at)) return;
    }
    b.order = "aim";
    b.pauseTime = 0.6;
    b.path = [];
  }
  // A look at a noise. Guards do not go far from their post for it.
  function hear(b, at) {
    if (!b.role || b.hp <= 0 || b.target || b.route || b.crossing?.length || b.camp) return;
    if (b.noise || b.hearDelay > 0 || b.order === "exit" || b.order === "extract") return;
    if (!b.raider && distance(b, at) > 45) return;
    if (b.role === "careful" && rng() < 0.5) return;
    const blur = Math.min(9, 2 + 0.12 * distance(location(b), at)),
      a = rng() * Math.PI * 2;
    b.noise = { x: at.x + blur * Math.cos(a), z: at.z + blur * Math.sin(a) };
    // Not everybody at once.
    b.hearDelay = 0.4 + rng() * 1.6;
  }
  function investigate(b) {
    if (b.noise && b.hearDelay <= 0) {
      const at = b.noise;
      b.noise = null;
      b.hearDelay = 8 + rng() * 6;
      if (distance(location(b), at) > 4 && travel(b, "investigate", at, 80)) return true;
    }
    if (b.order !== "investigate" || b.path.length) return false;
    b.order = "watch";
    b.pauseTime = 2 + rng() * 2;
    return true;
  }
  // Low beside a wall, with the eyes on the way to the exit.
  function camp(b) {
    if (b.path.length || b.pauseTime > 0) return;
    const q = location(b);
    if (distance(q, b.camp) > 0.7 && travel(b, "camp", b.camp)) return;
    b.order = "camp";
    const { view } = b.camp;
    b.heading =
      Math.atan2(q.x - view.x, q.z - view.z) + 0.3 * Math.sin(b.elapsed * 0.45);
  }
  function patrol(b) {
    if (investigate(b) || b.path.length || b.pauseTime > 0) return;
    // A fight or a noise led this guard away.
    if (distance(b, location(b)) > 14 && travel(b, "patrol", { x: b.x, z: b.z })) return;
    if (b.order === "patrol") {
      b.order = "watch";
      b.pauseTime = 0.7 + rng() * 1.7;
      return;
    }
    const own = rounds.filter(([x, z]) => distance(b, { x, z }) < 11.5);
    if (own.length && rng() < 0.5) {
      const [x, z] = own[Math.floor(rng() * own.length)];
      if (
        distance({ x, z }, location(b)) > 3 &&
        free(b, { x, z }) &&
        travel(b, "patrol", { x, z }, 26)
      )
        return;
    }
    for (let j = 0; j < 6; j++) {
      const a = rng() * Math.PI * 2,
        d = 4 + rng() * 7;
      const p = { x: b.x + d * Math.cos(a), z: b.z + d * Math.sin(a) };
      if (
        distance(p, location(b)) > 3 &&
        nav.open(p.x, p.z) &&
        free(b, p) &&
        travel(b, "patrol", p, 26)
      )
        return;
    }
    b.pauseTime = 0.8;
  }
  function roam(b) {
    if (b.camp) return camp(b);
    if (investigate(b) || b.path.length || b.pauseTime > 0) return;
    const q = location(b);
    if (b.order === "exit" && distance(q, b.goal) < b.goal.r) {
      b.order = "extract";
      b.pauseTime = 4;
      return;
    }
    if (b.order === "extract") {
      b.escaped = true;
      b.hp = 0;
      b.root.visible = b.shadow.visible = false;
      return;
    }
    if (b.order === "loot") {
      const c = b.goal;
      if (distance(q, c) < 2.1 && clear(q, 1.2, c, 1.15, 0.98))
        scavenge(b.carried, c.loot) ||
          (c.hidden && scavenge(b.carried, c.hidden));
      b.visited.push(c);
      b.order = "watch";
      b.pauseTime = 0.7 + rng() * 1.4;
      return;
    }
    if (b.elapsed > leaving + b.i * 3 && b.visited.length >= 3) {
      const exit = gate();
      if (travel(b, "exit", exit)) {
        b.goal = exit;
        return;
      }
    }
    const choices = caches.filter(
      (c) =>
        c.type !== "trunk" &&
        !c.ground &&
        !c.drop &&
        stocked(c) &&
        !b.visited.includes(c) &&
        !bots.some(
          (other) =>
            other !== b &&
            other.hp > 0 &&
            other.order === "loot" &&
            other.goal === c,
        ),
    );
    if (!choices.length) b.visited = [];
    const ranked = choices.map((c) => ({
      c,
      // The gold zone draws rivals from farther away.
      score: distance(q, c) * (0.65 + rng()) * (c.golden ? 0.45 : 1),
    }));
    ranked.sort((a, b) => a.score - b.score);
    for (const { c } of ranked.slice(0, 5)) {
      for (const [dx, dz] of [
        [0, 1.5],
        [1.5, 0],
        [-1.5, 0],
        [0, -1.5],
      ]) {
        const at = { x: c.x + dx, z: c.z + dz };
        if (
          nav.open(at.x, at.z) &&
          clear(at, 1.2, c, 1.15, 0.98) &&
          travel(b, "loot", at)
        ) {
          b.goal = c;
          return;
        }
      }
    }
    b.pauseTime = 1;
  }
  // Team fighters keep pushing between lanes, usually toward an opponent.
  function hunt(b) {
    if (b.path.length || b.pauseTime > 0) return;
    if (b.order === "hunt") {
      b.order = "watch";
      b.pauseTime = 0.2 + rng() * 0.6;
      return;
    }
    const q = location(b);
    const foes = candidates.filter((t) => t.hp > 0 && hostile(b, t));
    // The last few opponents get hunted down, so a round does not stall.
    const few = foes.length > 0 && foes.length <= 3;
    const prey =
      few || rng() < 0.35 ? foes[Math.floor(rng() * foes.length)] : null;
    // Holding a lane keeps the fight spread over the whole map.
    const lane = goals.filter((p) => p.lane === b.lane);
    const pool = lane.length && !few && rng() < 0.85 ? lane : goals;
    const ranked = pool.map((p) => ({
      p,
      score:
        rng() * 12 +
        (prey ? distance(location(prey), p) : rng() * 20) +
        (distance(q, p) < 7 ? 50 : 0),
    }));
    ranked.sort((a, b) => a.score - b.score);
    for (const { p } of ranked.slice(0, 4))
      if (free(b, p) && travel(b, "hunt", p)) return;
    b.pauseTime = 0.4;
  }
  function follow(b, dt) {
    const q = location(b),
      next = b.path[0];
    if (!next) {
      b.pace = 0;
      return;
    }
    const dx = next.x - q.x,
      dz = next.z - q.z,
      d = Math.hypot(dx, dz);
    if (d < 0.065) {
      b.path.shift();
      return;
    }
    const speed =
      (roles[b.role]?.pace ?? 1) *
      (b.order === "patrol"
        ? 1.65
        : b.order === "peek" || b.order === "strafe"
          ? 2.45
          : b.order === "investigate"
            ? 2.9
            : b.raider
              ? 4.6
              : 3.85);
    if (!b.visible && b.focusTime <= 0) {
      // Look beyond a nearby corner rather than oscillating between adjacent grid nodes.
      const look = d < 1.25 && b.path[1] ? b.path[1] : next;
      b.heading = Math.atan2(q.x - look.x, q.z - look.z);
    }
    const facing =
      -(dx * Math.sin(b.root.rotation.y) + dz * Math.cos(b.root.rotation.y)) /
      d;
    const stride = b.target ? 1 : Math.max(0.25, Math.min(1, facing + 0.4));
    b.pace += (speed * stride - b.pace) * (1 - Math.exp(-11 * dt));
    const step = Math.min((b.pace * dt) / d, 1);
    move(q, dx * step, dz * step, 0.41);
    b.stuck = distance(q, next) > d - dt * 0.25 ? b.stuck + dt : 0;
    if (b.stuck > 0.42) {
      const dest = b.path.at(-1);
      b.stuck = 0;
      if (b.retry || !travel(b, b.order, dest)) {
        b.order = "idle";
        b.path = [];
        b.decision = 0;
        b.side *= -1;
        b.retry = false;
      } else b.retry = true;
    } else if (d < 0.12) b.retry = false;
  }
  function update(b, dt) {
    b.elapsed += dt;
    for (const key of [
      "lock",
      "focusTime",
      "scan",
      "decision",
      "memory",
      "flankDelay",
      "coverDelay",
      "pauseTime",
      "strafeDelay",
      "holding",
      "hearDelay",
    ])
      b[key] -= dt;
    // How long the opponent has not left the same few metres, as far as this
    // bot knows.
    if (b.target && b.lastSeen) {
      if (!b.anchor || distance(b.anchor, b.lastSeen) > 2.5) {
        b.anchor = { x: b.lastSeen.x, z: b.lastSeen.z };
        b.still = 0;
      } else b.still += dt;
    } else b.anchor = null;
    if (b.target && (b.target.hp <= 0 || b.memory <= 0)) {
      b.target = null;
      b.visible = b.alert = b.pressure = false;
      b.focusTime = 0;
      b.order = "idle";
      b.path = [];
      b.pauseTime = 0;
    }
    if (b.scan <= 0) {
      observe(b);
      b.scan = b.alert ? 0.12 : 0.21;
    }
    // Continue to observe and fire on the upper route. Ground cover
    // decisions can resume as soon as the fighter clears the last stair.
    if (b.crossing?.length) {
      b.path = b.crossing;
      follow(b, dt);
      if (b.path !== b.crossing) b.crossing = null;
    } else if (!b.route) {
      if (b.decision <= 0) {
        if (b.target) combat(b);
        else if (b.team) hunt(b);
        else if (b.raider) roam(b);
        else patrol(b);
        b.decision = 0.15;
      }
      b.duckTime =
        b.order === "hide" || (b.camp && !b.path.length && ["camp", "aim"].includes(b.order))
          ? 0.2
          : 0;
      follow(b, dt);
    }
    b.aim += ((b.alert ? 0.6 : 0) - b.aim) * (1 - Math.exp(-7 * dt));
    return b.visible && b.order !== "hide" ? b.target : null;
  }
  // A live grenade: run for the first open spot that puts ground in between.
  function flee(b, from) {
    if (b.hp <= 0 || b.route || b.crossing?.length) return false;
    const q = location(b),
      away = Math.atan2(q.z - from.z, q.x - from.x);
    for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
      const spot = {
        x: Math.round((q.x + Math.cos(away + turn) * 7) * 2) / 2,
        z: Math.round((q.z + Math.sin(away + turn) * 7) * 2) / 2,
      };
      if (nav.open(spot.x, spot.z) && travel(b, "flank", spot, 14)) return true;
    }
    return false;
  }
  return {
    update,
    sees,
    nav,
    flee,
    hear,
    // Once per step, not per bot.
    tick(dt) {
      lobDelay = Math.max(0, lobDelay - dt);
    },
    calm() {
      lobDelay = 0;
    },
  };
}
