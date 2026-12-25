# Bigger map split into locations

[Task index](../README.md) · [Agent guide](../AGENT_GUIDE.md) · [Progression plan](../progression/README.md) · [Economy](../ECONOMY.md)

Design notes and measurements of the bigger map. All of it is on `main`. The code is the source of truth, and the [current state](#current-state) below sums it up. The other sections describe the map at the time of their stage.

Fabian found the old raid too easy: everything is close together, containers stand on the route and the exit is round the corner. He asked for a bigger map with a clear division into locations.

| Stage | Content | Status |
|---|---|---|
| A | Bigger terrain, five locations, roads, bot routes, containers, random start, new exits | done, Fabian played it and accepted it on 2026-12-24 |
| B | Conditional exit for an Operator tag gained in the same raid | off for now, decided on 2026-12-25 |
| C | [Bunker](bunker.webp) interior in the south-east | built on 2026-12-24 |
| D | Keycard door, alarm, gold zone | built on 2026-12-25. The Decoder and damaged keys were dropped, and the safe stays in the barracks |
| E | Missions in locations, graphics card in the works | built on 2026-12-25. The card lies in maintenance crates, and most of those stand in the Works |

## Current state

| Location | Guards | Active containers |
|---|---:|---:|
| Barracks | 3 | 6 |
| Hospital | 3 | 6 |
| Works | 3 | 6 |
| Depot | 2 | 5 |
| Bunker | 5 | 5 |
| Between them | 0 | 6, two of them in the cabins |
| Start of the player | 0 | 1 |

- A raid draws 35 containers from 74 places and lasts 720 seconds. The sealed room adds a crate and its case when the door opens.
- There are 16 guards and three rivals. Rivals head for the exit after about 248 seconds.
- The player enters at one of eight points. One of the two tunnels is open, drawn at random and independent of the start.
- One of the three back rooms of the bunker is sealed and opens with a keycard. In 35% of the raids one location is the gold zone.
- Nobody can climb ground steeper than 45 degrees (`steepest` in [terrain.js](../../src/terrain.js)).

Loot values are in the [economy](../ECONOMY.md).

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

The layout is data in [locations.js](../../src/locations.js) and is checked by [map.test.js](../../test/map.test.js). Stages C and D changed the number of containers, the guards and the choice of the open tunnel.

- Location centres and guards match the table above. A raid draws 34 containers from 71 places: 6 barracks, 6 hospital, 7 works, 5 depot, 2 bunker site, 7 between them (two of those are the cabins) and one crate at the start of the player. An inactive place shows nothing and has no collision for the player, bots or bullets.
- The two tunnels end at (133, −100) and (−133, 95), beyond the edge. A shutter with a CLOSED board blocks the one nearer to the start.
- `steepest` in `src/terrain.js` is the steepest climbable ground, one metre per metre or 45 degrees. Players and bots walk along the foot of anything steeper, and bots plan around it.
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

## Optimization before stage C

Fabian asked to optimize what stands out. Measure first, then change, and keep a step only when the numbers show a gain.

- Profile the five benchmark scenes of stage A plus one view inside each location. List draw calls and triangles by source (shadow passes, static batches, props, trees and grass, bots, labels, roller shutters).
- The start scene grew the most, from 248 to 365 draw calls. Target at most 280 there, no more than the old counts plus 5% elsewhere, and P95 no worse than before stage A. These are targets, not promises: report what was reached.
- Likely candidates: batch size of static geometry on the larger map, small props and grass drawn too far away, signs as separate meshes, bots far from the player (rendering, animation and decisions), shadow casters outside the view.
- Appearance at normal play distance stays the same, zoomed scopes included. Distant bots keep fighting and moving correctly. The count of visible lights never changes during a raid, because that recompiles every lit material.

### Results

Median of three runs per version, old and new map in turns, 500 frames per scene, 1920 × 1080, headless Chrome without a frame limit, the same random seed. Each cell shows before → after.

| Scene | Draw calls | Triangles (k) | Frame median (ms) | Frame P95 (ms) | CPU per frame (ms) |
|---|---|---|---|---|---|
| Start | 357 → 227 | 666 → 661 | 5.9 → 4.9 | 9.0 → 7.2 | 4.9 → 3.7 |
| Crossroads | 143 → 97 | 465 → 415 | 5.1 → 4.3 | 8.6 → 6.3 | 3.9 → 3.1 |
| South | 137 → 112 | 434 → 370 | 4.9 → 4.5 | 6.6 → 6.9 | 3.6 → 3.3 |
| West | 267 → 182 | 569 → 531 | 5.2 → 4.5 | 8.0 → 6.2 | 4.5 → 3.2 |
| North | 292 → 181 | 602 → 600 | 5.1 → 4.6 | 7.2 → 6.6 | 3.9 → 3.3 |
| Barracks | 79 → 65 | 361 → 254 | 4.5 → 4.4 | 5.7 → 6.2 | 3.3 → 3.2 |
| Hospital | 100 → 76 | 387 → 287 | 4.7 → 4.7 | 6.0 → 6.7 | 3.3 → 3.3 |
| Works | 162 → 118 | 503 → 452 | 4.9 → 4.4 | 6.1 → 9.0 | 3.6 → 3.6 |
| Depot | 191 → 139 | 521 → 485 | 5.0 → 4.4 | 6.7 → 6.3 | 3.9 → 3.1 |
| Bunker site | 54 → 49 | 330 → 190 | 4.6 → 4.0 | 6.3 → 6.0 | 3.3 → 2.8 |

- The draw call targets are met in all scenes. P95 beats the values from before stage A at the start, the crossroads and in the west (8.3, 7.1 and 6.5 ms). South (6.8) and north (6.2) miss them by 0.1 and 0.4 ms. P95 of a single scene moved by up to 3 ms between runs, so differences of that size say little.
- Signs share one mesh and one texture ([signs.js](../../src/signs.js)). The crates of a raid are merged per location when it starts ([crates.js](../../src/crates.js)). Static buildings and terrain props share one set of batches with 34 m cells. Pine batches grew to 44 m and grass to 28 m. The ground is drawn in 16 parts, so the parts outside the view and the shadow map are skipped.
- Hidden objects no longer update their matrices (`restHidden` in [detail.js](../../src/detail.js)). More than half of the 3,300 scene nodes are hidden at any time, and the update took a sixth of the CPU time.
- About 4 ms of a frame remain in every scene, also with 50 draw calls. That part does not depend on the map.

## Stage C, the bunker

![Floor plan](bunker.webp)

A building that the player can enter without a card, on the level pad of the bunker site. Turn the plan so that the main entrance faces the road. One storey, 28 × 22 m outside, 3.2–3.6 m clear height. Earth and grass cover the roof and three sides, so it reads as a bunker in the hillside from every direction. New geometry follows the way the other buildings are made.

| Room | Size in the plan | Contents |
|---|---|---|
| Entrance hall | 12 × 11 m | blast door frame that stands open, 1 container, 2 pieces of cover |
| Machine room | 8 × 11 m | generator, pipes, 1 container |
| Crew quarters | 8 × 11 m | bunks, 2 lockers |
| Corridor | 28 × 4 m | 2 pieces of low cover, the service exit at one end |
| Rooms A, B, C | 9–10 × 7 m | two are open with 1 container each, one is sealed |

- **Sealed room:** drawn anew for every raid out of the three. Its steel door is shut and carries a card reader with a red lamp. The prompt says that a keycard is needed. Nothing opens it in this stage. The other two doors stand open. Nobody, no bullet, no bot and no supply roll reaches the sealed room, and the camera does not show its inside.
- **Door as a switchable wall:** movement, bullets, bot sight, bot routes, ragdolls and the camera must agree on whether it is shut. Build it as a testable module, so that stage D only adds the card, the alarm and the opening.
- **Two ways in:** the main entrance at least 3 m wide and the service exit at least 2 m wide. Bots use both.
- **Guards:** 5 posts for the location, 3 of them inside, 16 guards on the map in total. They patrol inside and out and do not get stuck in doorways.
- **Containers:** 6 as in the table. The two on the empty pad go away. 38 in a raid with the crate at the start. Compute the average loot again.
- **Light and sound:** dark, with emergency lamps, in the style of the menu depot. Emissive strips and baked or constant light, no lights that switch on and off. The player must be able to see an unlit guard at 10 m without a torch. Steps sound like concrete.
- **Camera:** the third person camera never shows the outside of a wall or the sealed room, also with the back to a wall and in doorways.
- **Maps:** the tactical map shows the building and its entrances. The location is now called BUNKER.
- **Not in this stage:** keycards, keys, the vault loot, alarm and reinforcements, the graphics card, new items, prices or loot tables.

Done when a test finds bot routes through both entrances into every open room and none into the sealed one, for each of the three choices; another test covers the switchable wall; the checks of stage A pass; the benchmark includes the hall and the corridor with guards; and screenshots of every room, both entrances and the roof were inspected.

## Stage C as built

The floor plan is data in [bunkerPlan.js](../../src/bunkerPlan.js). Walls, light, terrain, the tactical map and the tests all read it. [bunker.test.js](../../test/bunker.test.js) covers the plan, the routes and the doors, and `scripts/bunker-check.mjs` covers the running game.

- The building spans x 66 to 94 and z 86 to 108, with 3.4 m clear height and grass at 4.6 m. The main entrance is 3.6 m wide and faces the road in the north. The service exit is 2.4 m wide and opens to a sunken lane in the east. The roof can be walked on.
- **Doors:** [doors.js](../../src/doors.js) switches a wall on or off and tells routes and ragdolls about it. `seal(id)` prepares a raid and `set(id, shut)` is ready for stage D. Three steel leaves slide on rails in the corridor. The reader shows a red lamp on the sealed door and a green one on the open doors. In this stage E on it only said that a keycard is needed.
- **Light:** [bunkerLight.js](../../src/bunkerLight.js) fades out the sun and the sky behind the entrances and adds 14 lamps as constants in the shader. No light joins the scene.
- **Guards:** five posts, three of them inside, 16 guards on the map. About half of their patrols lead to one of five points beside the entrances and in the corridor (`rounds` in [locations.js](../../src/locations.js)). In three simulated minutes three or four of the five walk through an entrance.
- **Containers:** 38 of 74 places were active, 35 since stage D. Average valuables of a raid without the safe, opponents and equipment, `rollSupply` over 20,000 raids with the same current loot tables: 154,000 cr with 34 containers, 169,000 cr with 38. The 136,200 cr of stage A came from older loot tables.
- **Camera:** about 269,000 views inside the bunker from both shoulders, at three pitches and with each of the three rooms sealed. None put a corner of the picture into a wall or the sealed room.
- The plan had the lockers at the north wall of the crew quarters. They stand against a short wall in the room instead, because the north wall is within 10 m of the road.

**Sandbags at the exits.** Fabian asked for cover there. Each tunnel has 3 stacks on the approach within 13 m, listed in [sector.js](../../src/sector.js). Model and collision come from `sandbagStack` in [freight.js](../../src/freight.js), which the TDM arena shares. The first version also had 4 stacks inside each tunnel. He found that too many, so the tunnels are empty again. A way at least 1.6 m wide leads past every stack. `scripts/ai-check.mjs` walks three rivals out through the open tunnel.

## Stage D as built, and the gold zone

Decisions of Fabian on 2026-12-25: a random tunnel is open instead of the one farther from the start, the exit for an Operator tag (stage B) is off for now, and the keycard is meant for a later raid, so it drops away from the bunker and from the safe.

- **Card:** `keycard`, single use, from guards of the Hospital, Works and Depot (`dropsCard` in [loot.js](../../src/loot.js)). It opens whichever room is sealed. No damaged card so far.
- **Alarm:** 20 seconds (`swipeCard` in [sector.js](../../src/sector.js)). Three more operators wait hidden at `backupPosts`, find their own route and arrive after about 13 seconds. They guard the corridor afterwards.
- **Sealed room:** its crate and a case of the type `vault` stand there from the start but join the containers of the raid when the door opens (`openRoom` in [world.js](../../src/world.js)).
- **Gold zone:** one of the five locations in 35% of the raids (`goldChance` in [locations.js](../../src/locations.js)), `golden` of the world, which is null in the others. `stockPlace` in [loot.js](../../src/loot.js) fills its containers, `goldZone` holds the numbers, and the [economy](../ECONOMY.md) the result. Rivals weigh the distance to its containers at 45%.
- **Exits:** from the starts at (61, −118) and (−50, 118) the open tunnel can be only 74 and 86 m away. All other pairs are at least 109 m apart.

### Frame times with the bunker and the sandbags

Median of three runs per version in turns, 300 frames per scene, otherwise as in the optimization above. Nothing else was testing on the computer, so all numbers are lower than in the earlier table. Before is the optimized map without the bunker.

| Scene | Draw calls | Triangles (k) | Frame median (ms) | Frame P95 (ms) |
|---|---|---|---|---|
| Start | 227 → 224 | 661 → 685 | 4.4 → 4.5 | 5.7 → 5.7 |
| Crossroads | 97 → 103 | 417 → 437 | 4.0 → 4.2 | 4.8 → 5.2 |
| South | 117 → 120 | 373 → 377 | 4.2 → 4.3 | 5.1 → 5.5 |
| West | 182 → 177 | 531 → 548 | 4.3 → 4.5 | 5.3 → 5.4 |
| North | 187 → 181 | 603 → 625 | 4.1 → 4.2 | 5.0 → 5.2 |
| Bunker yard | 54 → 96 | 196 → 229 | 3.7 → 4.2 | 4.6 → 5.1 |
| Entrance hall | new, 69 | 190 | 4.0 | 4.7 |
| Corridor | new, 192 | 541 | 4.6 | 5.6 |
| North-east exit | 67 → 67 | 125 → 148 | 3.7 → 3.8 | 4.8 → 4.6 |
| South-west exit | 37 → 37 | 120 → 142 | 3.5 → 3.7 | 4.5 → 4.8 |

South has 120 draw calls, 2 above the target of 118 set for the optimization.
