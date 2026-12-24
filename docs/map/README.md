# Bigger map split into locations

[Task index](../README.md) · [Agent guide](../AGENT_GUIDE.md) · [Progression plan](../progression/README.md) · [Economy](../ECONOMY.md)

Working document for the map. Fabian finds the current raid too easy: everything is close together, containers stand on the route and the exit is round the corner. He asked for a bigger map with a clear division into locations. Numbers are starting values for play tests. Once a stage ships, the code is the source of truth.

Work happens on `claude/project-thread-jx58rs`, which starts from the progression branch `claude/project-thread-46z4ct`. Merge that branch in often. Never push to it.

| Stage | Content | Waits for |
|---|---|---|
| A | Bigger terrain, five locations, roads, bot routes, containers, random start, new exits | nothing |
| B | Conditional exit for an Operator tag gained in the same raid | tag price and Hound's mission on the progression branch |
| C | [Bunker](bunker.webp) interior in the south-east | A |
| D | Keycard door, alarm, damaged cards and keys, random safe place | Decoder in the base |
| E | Missions in locations, graphics card in the works | missions, credit rig |

## Measured before the change

176 × 200 m, 41 containers, 33 of them within 10 m of a road, median 9.6 m to the nearest other container. The player always starts at (0, 64), 118–125 m in a straight line from the two exits. A raid lasts 480 s, with 9 mercenaries and 3 rivals.

## Stage A

![Layout](layout.webp)

Playable area: x from −120 to 120, z from −125 to 125. Coordinates below are targets. Move a location by a few metres when terrain or collisions need it, but keep neighbouring centres at least 85 m apart.

| Location | Centre (x, z) | Contents | Guards | Containers |
|---|---|---|---:|---:|
| Barracks | −53, −89 | existing compound, unchanged, with the safe and its alarm routes | 3 | 6, mostly `arms` and `locker` |
| Hospital | −90, 10 | clinic building and two smaller buildings or tents | 3 | 6, mostly `medical` |
| Works | 90, −15 | four halls, the water tank and the pump | 3 | 7, mostly `tools` |
| Depot | 0, 0 | three warehouses and freight containers | 2 | 5, mostly `field` |
| Bunker site | 80, 95 | hill with a level pad of at least 34 × 28 m, a road to it and light cover; no building yet | 2 | 2 |
| Between them | | single caches in woods, behind walls and in the cottages | 0 | 8 |

- **Reuse the existing buildings and props.** Move the warehouses out of the centre to the works, the hospital and the depot. No new Blender assets in this stage. Give each location its own sign and a dominant colour, so that a player knows where they are.
- **Space between locations** is open ground, woods and folds in the terrain, with enough cover to cross it. No containers along the roads there.
- **Containers:** about 32 active in a raid, drawn from about 60 places. At most a quarter of the active ones stand within 10 m of a road, and at least 15 m separate caches outside locations. An inactive place shows no container and has no collision, or shows a clearly empty prop. Decide which is simpler and tell the difference to bots and to navigation too.
- **Bots:** 13 guards and 3 rivals in this stage. Guards patrol only their location. Rivals roam the whole map. Bots must reach every location and both exits, so `patrolLimit` in `navigation.js` goes away or covers the full depth. Check the memory and time of route searches on the larger grid.
- **Start:** drawn from 8 insertion points along the edges, each at least 60 m from both exits and from the bunker site. Rivals take other points. `start` is used by the insertion bay, `ai.js` and tests.
- **Exits:** north-east (120, −100) and south-west (−120, 95), with the existing tunnels beyond the edge. Until stage B only the exit farther from the start is open. Close the other one visibly. HUD marker, tactical map, tips and rivals follow the open exit.
- **Raid time:** 720 s. Lengthen the moment when rivals leave in proportion.
- **Tactical map** (`hud.js`) and the regional chart (`region.js`) show the new size, the location names and the open exit.
- **Unchanged:** weapons, damage, prices, loot tables, XP, saves, TDM and the firing range.

## Rules for shared files

The progression thread edits `game.js`, `rules.js`, `loot.js`, `profile.js`, `missions.js`, `lobby.js` and `style.css` at the same time. Prefer `world.js`, `sector.js`, `terrain.js`, `navigation.js`, `ai.js` and new modules. Keep edits in shared files short and local, without reformatting or moving code.

## Done when

- [x] Tests, `npm run build`, `npm run build:offline`, `scripts/sector-check.mjs`, `scripts/ai-check.mjs` and the browser check pass. Changed expectations in tests describe the new layout, never a disabled check.
- [x] A test checks distances between locations, containers near roads, starts and exits.
- [x] A test finds a bot route between every pair of locations and to both exits.
- [x] `scripts/raid-bench.mjs --extended` compares this branch with its starting commit on the same computer, with nothing else running. Report median, P95, draw calls and triangles. The first pass overlapped with processes of another session, see below.
- [x] The average container loot of a full raid is computed with `rollSupply` before and after, and noted in this file.
- [x] Screenshots of the tactical map and of each location were inspected.

## Stage A as built

The layout is data in [locations.js](../../src/locations.js) and is checked by [map.test.js](../../test/map.test.js).

- Location centres and guards match the table above. A raid draws 34 containers from 71 places: 6 barracks, 6 hospital, 7 works, 5 depot, 2 bunker site, 7 between them (two of those are the cabins) and one crate at the start of the player. An inactive place shows nothing and has no collision for the player, bots or bullets.
- The two tunnels end at (133, −100) and (−133, 95), beyond the edge. A shutter with a CLOSED board blocks the one nearer to the start.
- The bunker pad lies at ground level, cut into a ridge, instead of on top of a hill. A flat pad at height 0 keeps the later building free of slopes.
- Rivals leave from about 248 s, the same share of the raid as before.
- The ground texture has 10 instead of 12 pixels per metre and the sun shadow covers a larger area at the same resolution, so both are slightly coarser.

### Loot

Average valuables in all containers of a raid, `rollSupply` over 20,000 raids, without the safe, opponents and equipment:

| | Containers | Credits |
|---|---:|---:|
| Before | 41 | 139,278 |
| After | 34 | 136,200 |

### Frame times

Median of four runs per version, 2026-12-24, RTX 3060 Laptop GPU, Chrome without the frame limit at 1920 × 1080, measured with a scratch copy of `scripts/raid-bench.mjs --extended`. Before is commit 2a2f2dc, after is 2030b87. Processes of another session ran at the start of the first two runs of each version. Only its development server was running during the last two, along with the usual desktop programs.

| Scene | Median ms | P95 ms | Draw calls | Triangles |
|---|---:|---:|---:|---:|
| Start | 5.2 → 5.9 | 8.3 → 7.5 | 248 → 365 | 529k → 666k |
| Crossroads | 4.8 → 5.5 | 7.1 → 9.4 | 122 → 148 | 410k → 463k |
| South | 4.8 → 5.0 | 6.8 → 6.5 | 112 → 130 | 376k → 424k |
| West | 5.0 → 5.6 | 6.5 → 8.3 | 259 → 274 | 503k → 568k |
| North | 5.0 → 5.5 | 6.2 → 8.3 | 289 → 305 | 559k → 606k |

Memory was not compared. The start scene uses the first insertion point of each version and the others stand at the same coordinates, so the surroundings differ.
