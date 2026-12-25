import { test } from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3, Ray } from "three";
import { footprint, localRay, pushOutside } from "../src/collision.js";
import { deck } from "../src/freight.js";
import { navigation } from "../src/navigation.js";
import { hostile, resetMind, tactics } from "../src/ai.js";
import { capacity, compatible, items, packedGun, spare, weapon } from "../src/rules.js";
import {
  freight,
  arenaStep,
  highRoute,
  arenaDepth,
  arenaWidth,
  armorChoice,
  armorChoices,
  away,
  classes,
  choicesOf,
  classKit,
  drawClasses,
  editLoadout,
  loadoutChoice,
  loadoutGuns,
  loadoutMounts,
  loadoutParts,
  newLoadout,
  createMatch,
  goals,
  home,
  layout,
  matchTime,
  navWalls,
  pickLane,
  pickSpawn,
  roster,
  roundBreak,
  roundIntro,
  roundLimit,
  roundTime,
  scoreKill,
  scoreLimit,
  spawns,
  spawnYaw,
  standings,
  teamSize,
  tickMatch,
  tickRound,
  wornArmor,
} from "../src/tdm.js";

test("Every class starts with full armor, full attachments and no backpack", () => {
  assert.deepEqual(
    classes.map((c) => c.gun),
    [0, 3, 2, 4],
  );
  for (const c of classes) {
    const p = classKit(c);
    assert.equal(p.worn.pack, undefined);
    assert.deepEqual(p.bag, []);
    assert.equal(capacity(p), 6);
    assert.equal(p.index, c.gun);
    assert.equal(items[p.worn.vest].plates, 3);
    assert.equal(p.worn.helmet, "heavyHelmet");
    assert.equal(spare(p), Infinity);
    assert.deepEqual(p.mods[c.gun], c.mods, "no attachment was dropped");
    for (const id of Object.values(c.mods)) assert.ok(compatible(c.gun, id));
    assert.ok(weapon(c.gun, p.mods).zoom > 1.25);
    // The sniper has a fixed scope; everything else uses the green dot.
    assert.equal(p.mods[c.gun].optic, c.gun === 2 ? undefined : "greenDot");
    assert.equal(p.mods[1].optic, "greenDot");
  }
  const a = classKit(classes[0]);
  a.mods[0].optic = "reflex";
  a.worn.vest = "basicVest";
  assert.equal(classKit(classes[0]).mods[0].optic, "greenDot");
  assert.equal(classKit(classes[0]).worn.vest, "vest");
});

test("A loadout takes every part that fits, but no handguard chips", () => {
  for (const gun of loadoutGuns) {
    let loadout = editLoadout(newLoadout(), { gun });
    assert.ok(!loadoutMounts(gun).includes("module"));
    for (const slot of loadoutMounts(gun))
      for (const id of loadoutParts(gun, slot)) {
        loadout = editLoadout(loadout, { slot, id });
        assert.equal(loadout.mods[slot], id);
        assert.ok(items[packedGun(gun, loadout.mods)].name);
        assert.equal(classKit(loadout).mods[gun][slot], id);
      }
  }
  let own = editLoadout(newLoadout(), { side: "1", slot: "optic", id: "" });
  assert.equal(own.side.optic, undefined);
  assert.equal(classKit(own).mods[1].optic, undefined);
  assert.equal(classKit(classes[0]).mods[1].optic, "greenDot");
  // Parts that do not fit the new gun fall off.
  own = editLoadout(own, { gun: 2 });
  assert.deepEqual(own.mods, { muzzle: "phantom" });
  assert.deepEqual(loadoutChoice(JSON.parse(JSON.stringify([null, own]))), [
    null,
    own,
    null,
  ]);
});

test("Damaged loadouts are dropped and empty slots cannot be picked", () => {
  for (const bad of [undefined, null, 7, {}, [{ gun: 9 }, { gun: 1 }, "x"]])
    assert.deepEqual(loadoutChoice(bad), [null, null, null]);
  const [saved] = loadoutChoice([
    { gun: 2, mods: { optic: "scope", bolt: "quickBolt", module: "core" } },
  ]);
  assert.deepEqual(saved, { gun: 2, mods: { bolt: "quickBolt" }, side: {} });
  const choices = choicesOf([null, saved, null]);
  assert.equal(choices.length, 7);
  assert.equal(choices[4], null);
  assert.equal(choices[5].name, "Loadout 2");
});

test("Bots draw mixed classes with at most one marksman a team, equal for both", () => {
  const seen = new Set();
  for (let n = 0; n < 200; n++) {
    const drawn = drawClasses();
    assert.equal(drawn.length, roster.length);
    const count = (team, gun) =>
      drawn.filter((c, i) => c.gun === gun && roster[i].team === team).length;
    assert.equal(count(home, 2), count(away, 2));
    assert.ok(count(home, 2) <= 1);
    for (const team of [home, away])
      for (const gun of [0, 3, 4]) {
        assert.ok(count(team, gun) >= 1 && count(team, gun) <= 3);
      }
    seen.add(drawn[0].gun);
  }
  assert.equal(seen.size, 4, "the same bot changes its class");
});

test("The player can pick every helmet and vest, or none, and bad saves fall back", () => {
  for (const helmet of armorChoices.helmet)
    for (const vest of armorChoices.vest) {
      const p = classKit(classes[0], armorChoice({ helmet, vest }));
      assert.equal(p.worn.helmet ?? null, helmet);
      assert.equal(p.worn.vest ?? null, vest);
      assert.deepEqual(
        wornArmor({ helmet, vest }),
        p.worn,
        "bots wear the same",
      );
    }
  for (const bad of [null, undefined, {}, { helmet: "core", vest: 7 }])
    assert.deepEqual(armorChoice(bad), { helmet: "heavyHelmet", vest: "vest" });
});

test("A full team spreads over the lanes with the fewest fighters in the middle", () => {
  const mates = [];
  for (let i = 0; i < teamSize; i++) mates.push({ lane: pickLane(mates) });
  const n = (lane) => mates.filter((b) => b.lane === lane).length;
  assert.deepEqual([n("west"), n("mid"), n("east")], [3, 2, 3]);
});

test("Teams are eight a side and friendly fire is off in both directions", () => {
  assert.equal(roster.filter((b) => b.team === home).length, teamSize - 1);
  assert.equal(roster.filter((b) => b.team === away).length, teamSize);
  const player = { player: true, team: home },
    ally = { raider: true, team: home },
    foe = { raider: true, team: away };
  assert.ok(!hostile(player, ally) && !hostile(ally, player));
  assert.ok(hostile(player, foe) && hostile(foe, ally) && !hostile(foe, foe));
});

test("The arena is symmetric and every spawn and goal is reachable", () => {
  for (const w of layout)
    assert.ok(
      layout.some(
        (v) =>
          v.x === (-w.x || 0) &&
          v.z === (-w.z || 0) &&
          v.w === w.w &&
          v.h === w.h &&
          v.y === w.y,
      ),
    );
  const nav = navigation(navWalls);
  for (const lane of ["west", "mid", "east"])
    assert.ok(goals.filter((p) => p.lane === lane).length >= 6);
  for (const p of [...spawns, ...goals]) {
    assert.ok(nav.open(p.x, p.z), p.x + "," + p.z);
    assert.ok(nav.route(spawns[0], p));
  }
  for (const p of nav.cover)
    assert.ok(Math.abs(p.x) < arenaWidth / 2 && Math.abs(p.z) < arenaDepth / 2);
  assert.ok(
    !nav.open(arenaWidth / 2 + 2, 0) && !nav.open(0, -arenaDepth / 2 - 2),
  );
});

test("Each stair has room to turn and the open doors have clear approaches", () => {
  const ground = layout.filter((w) => w.y < 1.91);
  for (const item of freight) {
    if (item.y) continue;
    if (item.model === "Flight") {
      const side = Math.sign(item.z);
      for (const w of ground)
        if (!w.stair)
          assert.ok(!footprint(w, item.x, item.z + side * 4.3, 1.35));
    }
    if (item.model !== "Through") continue;
    const a = item.angle + (item.alongZ ? Math.PI / 2 : 0);
    for (const sign of [-1, 1]) {
      for (const offset of [-0.5, 0.5]) {
        const d = sign * (item.length / 2 + 0.9);
        const x = item.x + Math.cos(a) * d + Math.sin(a) * offset;
        const z = item.z - Math.sin(a) * d + Math.cos(a) * offset;
        assert.ok(
          !ground.some((w) => footprint(w, x, z, 0.41)),
          "blocked doorway at " + x + "," + z,
        );
      }
    }
  }
});

test("Every spawn faces a clear run out of cover", () => {
  for (const p of spawns) {
    const yaw = spawnYaw(p);
    for (let d = 0; d < 9; d += 0.1) {
      const x = p.x + Math.sin(yaw) * d,
        z = p.z - Math.cos(yaw) * d;
      assert.ok(
        Math.abs(x) < arenaWidth / 2 - 0.41 &&
          !layout.some((w) => w.y < 1.91 && footprint(w, x, z, 0.41)),
        JSON.stringify(p),
      );
    }
  }
});

test("Every base position is screened from opposing spawns", () => {
  const cover = layout.filter((w) => w.y < 1.6 && w.h > 1.6);
  for (const a of spawns.filter((p) => p.team === home))
    for (const b of spawns.filter((p) => p.team === away)) {
      let screened = false;
      for (let i = 1; i < 200 && !screened; i++) {
        const t = i / 200;
        screened = cover.some((w) =>
          footprint(w, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t),
        );
      }
      assert.ok(screened);
    }
});

test("Rotated tunnel admits a shot down its axis and blocks a shot across it", () => {
  const walls = layout.filter((w) => w.kind === "side" && w.y === deck);
  const a = (-20 * Math.PI) / 180;
  const centre = new Vector3(0, deck + 1.4, 0);
  function hit(w, dir) {
    const bounds = new Box3(
      new Vector3(w.x - w.w / 2, w.y, w.z - w.d / 2),
      new Vector3(w.x + w.w / 2, w.h, w.z + w.d / 2),
    );
    return localRay(w, centre, dir, new Ray()).intersectsBox(bounds);
  }
  assert.equal(walls.length, 2);
  assert.ok(
    !walls.some((w) => hit(w, new Vector3(Math.cos(a), 0, -Math.sin(a)))),
  );
  assert.ok(
    walls.some((w) => hit(w, new Vector3(Math.sin(a), 0, Math.cos(a)))),
  );
  assert.ok(layout.some((w) => w.kind === "deck" && footprint(w, 0, 0)));
  assert.ok(navigation(navWalls).open(0, 0));
});

test("Both teams have crouch cover and a clear rifle shot along each roof lane", () => {
  const bags = layout.filter((w) => w.kind === "sandbag");
  assert.equal(bags.filter((w) => w.h >= deck + 1.41).length, 6);
  for (const s of [-1, 1]) {
    for (const [cover, rest, opposite] of [
      [14.6, 15.38, 14],
      [-13.1, -13.88, -16],
    ]) {
      const blocks = (x, z, h) =>
        bags.some((w) => w.h >= deck + h && footprint(w, s * x, s * z));
      const z = cover > 0 ? 10.78 : 11.25;
      assert.ok(blocks(cover, z, 1.41));
      assert.ok(blocks(rest, z, 0.95) && !blocks(rest, z, 1.27));
      const from = new Vector3(s * rest, deck + 1.27, s * 12);
      const to = new Vector3(s * opposite, deck + 1.27, -s * 12);
      const dir = to.clone().sub(from).normalize();
      for (const w of layout) {
        if (w.h < from.y || w.y > from.y) continue;
        const ray = w.angle
          ? localRay(w, from, dir, new Ray())
          : new Ray(from, dir);
        const box = new Box3(
          new Vector3(w.x - w.w / 2, w.y, w.z - w.d / 2),
          new Vector3(w.x + w.w / 2, w.h, w.z + w.d / 2),
        );
        const hit = ray.intersectBox(box, new Vector3());
        assert.ok(
          !hit || hit.distanceTo(ray.origin) > from.distanceTo(to),
          "blocked by " + w.kind,
        );
      }
    }
  }
});

test("Both teams can walk the straight and crossing roof routes without jumping", () => {
  const nav = navigation(navWalls);
  for (const spawn of spawns.slice(0, 2))
    for (const lane of ["east", "west"])
      for (const cross of [false, true]) {
        const path = highRoute(nav, spawn, lane, cross);
        const p = { ...spawn, y: 0 };
        let climbed = false;
        for (const goal of path) {
          for (let i = 0; ; i++) {
            const dx = goal.x - p.x,
              dz = goal.z - p.z,
              d = Math.hypot(dx, dz);
            if (d < 0.05) break;
            assert.ok(i < 1200, "route jammed at " + JSON.stringify(p));
            p.x += (dx / d) * 0.06;
            p.z += (dz / d) * 0.06;
            p.y = arenaStep(p, 0.328, layout);
            for (const w of layout)
              if (w.h > p.y && w.y <= p.y + 1.91) pushOutside(w, p, 0.328);
            if (p.y === deck) climbed = true;
            if (p.y > 0)
              assert.ok(
                layout.some(
                  (w) =>
                    w.h === p.y &&
                    footprint(w, p.x, p.z, 0.24, w.stair ? 0.328 : 0.24),
                ),
                "unsupported at " + JSON.stringify(p),
              );
          }
        }
        assert.ok(climbed);
        assert.ok(spawn.z * p.z < 0);
        assert.equal(p.y, 0);
      }
});

test("Spawns stay in the own base until opponents take it", () => {
  const still = () => 0.5;
  assert.equal(pickSpawn(home, [], null, still).team, home);
  assert.equal(pickSpawn(away, [], null, still).team, away);
  const raiders = spawns
    .filter((s) => s.team === home)
    .map(({ x, z }) => ({ x, z: z - 2, team: away }));
  assert.equal(pickSpawn(home, raiders, null, still).team, away);
  const crowd = [];
  for (let i = 0; i < teamSize; i++)
    crowd.push({ ...pickSpawn(home, crowd), team: home });
  assert.equal(new Set(crowd.map((p) => p.x + "," + p.z)).size, teamSize);
});

test("Kills, score limit and the clock decide the match once", () => {
  const m = createMatch();
  const foe = m.lines.find((x) => x.team === away);
  scoreKill(m, m.player, foe);
  scoreKill(m, null, m.player);
  assert.deepEqual(m.score, { blue: 1, red: 1 });
  assert.deepEqual([m.player.kills, m.player.deaths, foe.deaths], [1, 1, 1]);
  tickMatch(m, matchTime + 1);
  assert.equal(m.winner, "draw");
  const n = createMatch();
  for (let i = 0; i < scoreLimit + 3; i++)
    scoreKill(n, n.player, n.lines.at(-1));
  assert.equal(n.winner, home);
  assert.equal(n.score.blue, scoreLimit);
  assert.equal(standings(n, home)[0], n.player);
  assert.equal(standings(n, home).length, teamSize);
});

test("Rounds end on elimination or time and the first team to the limit wins", () => {
  const m = createMatch(0, "rounds");
  const all = { blue: 8, red: 8 };
  const foe = m.lines.find((x) => x.team === away);
  tickRound(m, roundIntro - 0.1, all);
  assert.equal(m.phase, "intro");
  tickRound(m, 0.2, all);
  assert.equal(m.phase, "live");
  scoreKill(m, m.player, foe);
  assert.deepEqual(m.score, { blue: 0, red: 0 }, "kills do not score");
  assert.equal(m.player.kills, 1);
  tickRound(m, 1, { blue: 2, red: 0 });
  assert.deepEqual([m.phase, m.roundWinner, m.score.blue], ["over", home, 1]);
  assert.equal(tickRound(m, 1, { blue: 2, red: 0 }), false);
  assert.equal(m.score.blue, 1, "a round scores once");
  assert.equal(tickRound(m, roundBreak, { blue: 2, red: 0 }), true);
  assert.deepEqual([m.round, m.phase, m.time], [2, "intro", roundTime]);
  // Time: more fighters alive wins, equal numbers draw.
  tickRound(m, roundIntro, all);
  tickRound(m, roundTime, { blue: 3, red: 4 });
  assert.deepEqual([m.roundWinner, m.score.red], [away, 1]);
  tickRound(m, roundBreak, all);
  tickRound(m, roundIntro, all);
  tickRound(m, roundTime, all);
  assert.deepEqual([m.roundWinner, m.score], ["draw", { blue: 1, red: 1 }]);
  while (!m.winner) {
    tickRound(m, roundBreak, all);
    if (m.winner) break;
    tickRound(m, roundIntro, all);
    tickRound(m, 1, { blue: 1, red: 0 });
  }
  assert.deepEqual([m.winner, m.score.blue], [home, roundLimit]);
});

test("Idle fighters leave their base and push into the arena", () => {
  const bots = roster.map(({ team }, i) => {
    const s = spawns.filter((p) => p.team === team)[i % teamSize];
    const b = {
      root: { position: { x: s.x, y: 0, z: s.z }, rotation: { y: 0 } },
      hp: 100,
      i,
      team,
      raider: true,
      duck: 0,
      carried: [],
      x: s.x,
      z: s.z,
    };
    resetMind(b);
    return b;
  });
  const player = {
    player: true,
    team: home,
    hp: 0,
    duck: 0,
    root: { position: { x: 0, y: 0, z: 38 } },
  };
  const ai = tactics(
    navWalls,
    bots,
    [],
    player,
    () => false,
    (q, x, z) => {
      q.x += x;
      q.z += z;
    },
    Math.random,
    goals,
  );
  const reached = new Set();
  for (let i = 0; i < 60 * 12; i++)
    for (const b of bots) {
      ai.update(b, 1 / 60);
      // The game turns the body; fighters facing away only shuffle.
      b.root.rotation.y = b.heading;
      if (Math.abs(b.root.position.z) < 19) reached.add(b.i);
    }
  assert.ok(reached.size >= 2 * teamSize - 3, "only " + reached.size);
});
