# Outpost 07 · Agent guide

[Task index](README.md) · [Combat balance](BALANCE.md) · [Economy](ECONOMY.md) · [Blender](BLENDER.md) · [Project README](../README.md)

Outpost 07 is a desktop browser extraction shooter with raids, a firing range and team deathmatch. The project uses JavaScript modules, Three.js, Rapier and Vite. Support static hosting under any directory and a separate single-file offline build.

## Before editing

1. Read the user's current request, run `git status --short` and inspect the relevant diffs. Parallel work is common. Keep unrelated source, documents, models and generated artifacts intact.
2. Use the [task index](README.md) to find the relevant guide, then read the current implementation and tests. The roadmap and old measurements are historical context. Verify any assumptions against the working tree.
3. Communicate with Fabian in Polish unless requested otherwise. Use English for project documentation and follow the language of the surrounding code and game UI. Make routine implementation decisions independently within scope.
4. Keep appearance changes separate from changes to damage, hitboxes, collisions, prices and animation timings unless requested. Avoid unrelated formatting or regeneration.

## Code map

Paths below are relative to `src/`. Prefer testable modules for rules and calculations. Keep browser integration in the game layer.

| Area | Responsibilities |
|---|---|
| Integration | `game.js` initializes the scene and coordinates input, camera, simulation, bots and game states. `index.html` and `style.css` define the UI shell. `openTab` and `markTab` in `game.js` drive the tab bar of the main menu, `stepBack` and `closeWindow` lead back through the visited windows for Escape and the cross. The section "Angular interface" at the end of `style.css` shapes every panel and button through `--cut`, `--line`, `--fill` and `--mark`. |
| Combat | `rules.js` owns stats, gear, damage and compatible parts. `flight.js` handles projectiles and `frag.js` the grenade: the hand that holds it, the flight and the preview path that `throwArc.js` draws. `lob.js` holds the poses of both throws. `movement.js`, `breath.js`, `lens.js` and `suppression.js` handle stance, spread, aiming and feedback. `supplies.js` times healing and repairs, `stairs.js` the pace on stairs. `view.js` handles the camera distance, the field of view and free look. |
| Inventory and progression | `inventory.js` handles interactions, `loot.js` rolls supplies, `shop.js` handles purchases, `unlocks.js` holds the one table of what every level opens, `cards.js` holds the TDM cards and the kills per weapon, `wardrobe.js` runs the Weapons and Operator tabs, `dyes.js` holds the outfits, the colours of clothes and balaclava prints, `timeline.js` draws the level timeline, `redLines.js` holds the red details of Matte Black, `fitting.js` moves attachments between a gun and the stash, `money.js` formats credits, `profile.js` persists and migrates saves, `issue.js` holds the kit cards that lend a kit for one raid, `ready.js` what a kit lacks before a raid and how the briefing fills it, `prepView.js` the parts of that screen (`openPrep` in `game.js` opens it, in mode `bag` with `prep` set), `ranks.js` turns XP into levels, ranks and points, `missions.js` holds the story, the daily and weekly missions, `cases.js` the stash cases and everything that counts, takes or stores items of the account, `swaps.js` the swaps of the contacts and `missionView.js` their screens, `skills.js` holds the skill tree and contact perks and `skillView.js` its screen. Perks reach the rules through `perk(p, name)`. `base.js` holds rooms, base levels (`base.stash`: stash cells, needed rooms and the look of the hall), the placement of modules and the Credit rig, `production.js` the queues, recipes, crates and module levels, `generator.js` the fuel, `vault.js` the rented safe case that survives death, `drone.js` the drone, `decor.js` the decorations and their bonuses, `training.js` the set, the boost and the condition of the gym and `gymView.js` its screen, `market.js` the black market, `stats.js` the lifetime numbers, `computerView.js` the tabs of the computer, `crateView.js` the opening of a crate, `baseView.js` the screen and `baseScene.js` the rendered bunker. |
| Interface and audio | `lobby.js`, `career.js`, `hud.js`, `combatHud.js`, `matchHud.js`, `debrief.js`, `settings.js` and `sound.js`. Check both raid and TDM layouts when touching shared HUD elements. |
| Raid world | `locations.js` (plain data for locations, roads, posts and container places), `world.js`, `sector.js`, `structures.js`, `battlefield.js`, `gateways.js`, `landscape.js`, `terrain.js` (height of the ground and the steepest slope anyone can climb) and `region.js`. The bunker is `bunkerPlan.js` (plain data), `bunker.js`, `bunkerLight.js` and `doors.js`, checked by `scripts/bunker-check.mjs`. `airdrop.js` decides when and where the supply drop lands and `airdropScene.js` draws it (`debugGame.airdrop()` calls one). `signs.js` and `crates.js` merge signs and containers into few draws. Check navigation, collision, spawns and extraction after moving cover or terrain. |
| AI and modes | `ai.js`, `botAim.js`, `navigation.js` and `collision.js`. `difficulty.js` holds the difficulties of a raid (bots, loot, level), what counts as a rare item, which difficulty reaches a mission and the picker on the map (`debugGame.difficulty("normal")` fixes it for tests), `roles.js` holds the roles of raid bots, the warning of a scope and the nest of the raider who waits at the exit in a quarter of the raids, `campNest.js` draws what lies around it (`debugGame.camp(true)` sends him in the next raids). Range behavior lives in `range.js` and `targets.js`. TDM uses `tdm.js` and `arena.js`. |
| Characters | `hero.js` controls poses. `leap.js` holds the poses of a jump along the share of the flight that `vertical` in `movement.js` predicts. `grasp.js` fits the player's hands to each weapon. `assets/operator.js` loads geometry. `tailoring.js`, `waist.js`, `footwork.js`, `legIK.js` and `falls.js` control deformation, foot placement and ragdolls. |
| Rendering | `assets/` contains model loaders. `models.js` handles weapons and attachments. `art.js`, `surfaces.js` and `detail.js` handle materials, batching and LOD. `castShadows.js` holds the shadows of distant people, `glow.js` the glow of the lamps and the sun rays. Both run only in raids. `inspect.js`, `thumbnails.js` and `skins.js` provide previews and finishes. `weaponUV.js` lays each gun out on the sheet that painted skins are drawn on. Never change that layout, because drawings depend on it. `paintMaps.js` lists the drawn skins and `npm run assets:skins` makes their textures from `assets/source/progression/`. `mood.js` holds the light, haze and sky colours of a raid (`dusk`) and of the range and TDM (`day`), `daylight.js` follows its sun and `contact.js` adds the soft shading and the colour grade. The hospital is the first location with lamps: `hospitalPlan.js` lists them, `hospitalLamps.js` builds the fixtures and `hospitalLight.js` writes their light into the materials. `hangar.js` lights the menu depot once per window size and then draws it as a texture. |

## Development

Use Node.js 22 or 24 and npm from the repository root. In PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`. Run `npm ci` for a fresh checkout or after a lockfile change. Check [package.json](../package.json) for available commands.

- Reuse an existing project server if available. Otherwise run `npm run dev` and open [local Vite](http://127.0.0.1:3000). Only development exposes `window.debugGame`.
- If the port is occupied, use `npm run dev -- --port 3218` and set `$env:RAID_URL='http://127.0.0.1:3218'` in the PowerShell terminal running browser tests.
- Edit source files and [build.mjs](../build.mjs) or [vite.config.js](../vite.config.js) as appropriate. Preserve the `/*css*/` and `/*js*/` placeholders in `src/index.html`, third-party licenses and the shared asset inputs for development and production. Run `npm run build` for static hosting and `npm run build:offline` for `offline/index.html`. Both output directories are ignored.
- Follow the [Blender workflow](BLENDER.md) for asset changes. Use the narrowest applicable exporter. Keep the corresponding source, manifest and validated output together. Keep temporary work in `assets/.cache/`.

- The Base tab lights its bunker only when a room, a module or the window changes and then draws a texture. The unlock lists and the shop use renders in `src/assets/base`. After changing how a module looks, run `npm run assets:base` with a running dev server (`RAID_URL` for another port). Outfits, prints, patches and weapon skins of those lists come from one atlas in `src/assets/looks`. After changing or adding one, run `npm run assets:looks` the same way.

## Verification

- Start with a focused test, for example `node --test test/combat.test.js`. Add regression coverage when fixing a bug. Run `npm test` and `npm run build` for game changes.
- For UI, rendering or gameplay changes, run `npm run test:browser -- --no-previews` with local Chrome, a running Vite server and a current build. It tests the static build under a subdirectory, rebuilds the offline file and checks offline play. Omitting `--no-previews` rewrites screenshots in `previews/`. Inspect the views affected by the change.
- Use the [task index](README.md) for specialized tests. For performance claims run `node scripts/raid-bench.mjs --extended` and compare matching scenes, hardware, resolution and settings. Report frame median and P95 separately from draw calls, triangle counts and HTML bytes.
- For documentation-only changes, check links, paths, commands and any affected generator. Leave the game build untouched.

## Cross-feature contracts

- Preserve `outpost.profile.v1` compatibility. Review [profile migrations](../src/profile.js) for changes to item IDs, weapon order, equipment indices or saved data. Test new and older profiles in an isolated browser context.
- When prices, resale, loot, rewards or XP change, update [Economy](ECONOMY.md). For combat changes check [Combat balance](BALANCE.md) and its generator. Keep IDs consistent across saves, shop, rules, inventory, HUD, magazines, skins and models.
- Keep procedural animation, joint axes, mask ring order, the arm weights of the player's jacket, and the [rig baseline](../assets/operator-rig.json) stable during geometry work. Investigate comparison failures before replacing baselines. Check scope detail and independent bot and player state.

## Handoff

Review the final diff and untracked files. Update the project README for workflow changes and the [Blender handoff](BLENDER.md) after migration work. Report the result, tests run, unresolved limitations and any decisions the user should verify. Separate measurements from estimates.
