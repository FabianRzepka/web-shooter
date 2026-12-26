# Outpost 07 • Playtest 0.12

[Documentation](docs/README.md) · [Agent guide](docs/AGENT_GUIDE.md) · [Combat balance](docs/BALANCE.md) · [Economy](docs/ECONOMY.md) · [Blender](docs/BLENDER.md)

Run `npm ci` once, then `npm run dev` and open [the local game](http://127.0.0.1:3000) in a desktop browser with WebGL 2. For offline play, run `npm run build:offline` and open `offline/index.html` directly. Choose **Play → Outpost → Deploy**. Open the **Stash** tab to prepare a kit, the **Shop** to buy gear or **Settings → Debug** to inspect the models first.

## Missions and skills

The **Missions** tab holds a story of 36 missions from six contacts, six of them side missions, and three daily and three weekly missions. Hand items in from the stash and collect rewards there. Progress counts in raids and stays after death. A small mark in the inventory shows what a mission needs. The star in the top bar opens the skill tree, with one point every five levels. Skills and contact perks never work in TDM or on the firing range. See [Economy](docs/ECONOMY.md#missions).

## Base

The **Base** tab shows a bunker with up to six rooms and five base levels. Rooms hold modules from **Shop → Base** that open crates, make attachments, ammunition and medical supplies, repair armor and earn credits, also while the game is closed. A generator speeds some of them up while the game runs. Base level 3 brings a drone. The computer rents out the safe case, whose contents survive death, and opens the black market once room 4 is bought. See [Economy](docs/ECONOMY.md#base).

## Firing range

Choose **Firing range** in the main menu. Use **1** for Spark AR, **2** for Ember K7, **3** for Kite P9, **4** for SRR-200, **5** for Honey Badger and **6** for the fists. All five guns start with Phantom mounted. Use **Tab** to remove it. Press **T** to cycle compatible sights, **R** to reload, **X** to return to the firing line and clear hits, or **Esc** to leave. Press **E** at the armory crate to take any item and **Tab** to change your kit. Three passive targets carry matching tiers of helmets and vests. The timer measures the first hit through the lethal hit, including pauses between shots during play. Targets respawn after 2.5 seconds. **X** also restores all targets and crate stock. Paper targets are marked at 10, 25 and 50 metres from the line. The range uses separate magazines, unlimited reserves and no raid timer. Your saved kit and stash stay unchanged.

## Team deathmatch

Choose **TDM 8 vs 8** in the main menu, pick a helmet and body armor, then a class with **1** to **4** or one of your own loadouts with **5** to **7**. A loadout holds a weapon with its parts and the parts of the Kite P9. Everything is free there, only handguard chips stay in raids. Every bot draws one of the four classes for each match, with at most one marksman a team. You and seven bots fight eight bots. The [freight hall](previews/freight-plan.jpg) has two screened docks and a split-level container yard. Four staircases lead to the roof routes. Cross on timber gangways, take the yellow tunnel overhead or cut underneath it on the floor. The first team to 75 eliminations wins, or the leader after ten minutes. The helmet and armor choice applies to everyone, bots included. Every class starts with a fully modified weapon. Ammunition is unlimited and backpacks are disabled. Hold **Tab** for the scoreboard. You respawn after 3.5 seconds and can switch class while waiting or from the pause menu. The **Rounds** mode in the same menu has no respawns: a round lasts up to two minutes, the last team standing (or the larger one on time) takes it, and five rounds win the match. After you are eliminated the camera follows a teammate; click to switch. The kill feed under the minimap shows the killer, the weapon, where the last bullet landed and the victim. Bots react faster and shoot more accurately than rival operators in a raid. Your saved kit and stash stay unchanged. You hold up to three TDM cards and one returns every four hours. A finished match uses a card for up to 150 XP. Every kill of a finished match counts towards weapon skins, also without a card. Rules, classes, loadouts, bot skill and the arena layout live in `src/tdm.js`, the cards in `src/cards.js`.

## Your first raid

You enter at one of eight points along the edge of the map, drawn for each raid. Press **M** for the raid map with the five locations: Barracks, Hospital, Works, Depot and Bunker. One of the two tunnels is open, the north-east or the south-west one, drawn for each raid. The HUD points to it, and a shutter closes the other. Hold the circle around the green flare for four seconds to extract before the twelve-minute timer expires. The chest near your start contains pistol ammo, a medkit, a bandage and one extra supply. Open it with **E**, select **Take all**, then press **Tab** to continue. You can extract without loot.

Each raid draws 35 containers from 74 places, so a crate you found last time may be missing. Most stand inside the locations: medical supplies in the Hospital, tools in the Works, weapons in the Barracks. The rest are caches in the woods and between the hills. About one raid in three has a gold zone, one location drawn at random. The map shows it in gold, its containers hold more, and rivals like to go there.

Every bot of a raid is careful, an assaulter or a marksman. Guards work together: one keeps you busy while another goes around. They also come to look at shots they heard from afar, and at the alarm of the safe. In one raid out of four a raider with an SRR-200 waits near the open exit. A mat and casings lie at his nest, and his scope flashes before he fires, as that of every marksman. He always carries an Operator tag and something valuable. Other bots drop something for missions now and then. The map offers three difficulties. Easy has 12 bots instead of 19 who also aim worse, no bot grenades and no raider at the exit. It also has no violet or gold items except Gold tokens, no supply drop and no gold zone, and the safe and the sealed room stay closed. Normal opens at level 3 and Hard, with better loot, at level 12. The first story missions and the daily ones count on any difficulty, the later ones and the weekly ones need Normal, and the last act needs Hard. The map and the missions show what counts. After the map comes a briefing: choose your own gear or a kit card. A bar at the bottom shows what your kit lacks and takes it from the stash or buys it. Kit cards lend a whole kit for one raid while your own stays in the base. A blue one comes every day, all daily missions earn a violet one and all weekly missions a gold one. The gear goes back afterwards, and what you find is yours. A blue arrow marks the borrowed gun, and its attachments cannot be changed.

In the Bunker one of three back rooms, a different one each raid, stays behind a sealed door. A **Bunker keycard** opens it once. Guards of the Hospital, the Works and the Depot rarely carry one (4% each, 8% in the gold zone), and a card you extract with works in any later raid. Swiping it starts a 20-second alarm: the guards who are left come to the door and five more run in from outside. The room holds a case with valuables worth about 137,000 credits on average.

Two abandoned cabins stand away from the locations, one south-west and one north-east of the Depot. Enter them from the south. Each weapon case holds a Spark AR, Ember K7 or Honey Badger with matching ammunition. Patrols do not visit the cabins. Use the concrete barriers and parked vehicles for cover when crossing the outpost. Approach the back of a Humvee and press **E** to search its trunk, a grid of 6 × 2 cells.

**Shop** puts new items on sale as your account level rises, one item at a time, up to the Golden key at level 32. There is no unlock fee and found gear works at any level. Buy items for the **Stash** and sell valuables there to earn credits. The full list is in [Economy](docs/ECONOMY.md#shop-levels).

**Extraction** keeps magazines and medical supplies in the kit and stores other pocket items in the stash. Reloading takes a full magazine first, otherwise the fullest one. The old magazine keeps its rounds and goes back to a magazine slot or the backpack. Partly used magazines can be combined in the inventory. Sell valuables manually in the Stash. Equipped gear, reserve ammunition and consumables carry over. Weapons fill 2 × 1 to 4 × 2 cells. Drag a long one to slot 1 or click it to exchange it for your primary. Defeated opponents leave searchable field packs.

**Opponents.** Sixteen mercenaries guard the five locations and share sightings with nearby allies. Three independent AI operators start at other points along the edge than you. This is a single-player raid. The operators compete with each other, the mercenaries and you. They search containers, can use medicine behind cover and may leave through the open tunnel after about four minutes. Their kills do not count towards your XP.

Both groups look for cover, peek and try to flank. They turn towards a target before firing and search its last known position when they lose sight of it.

**Failure, leaving or reloading a live raid** forfeits your carried loadout and loot, except what lies in a rented safe case. Stored items and credits stay safe. New and replacement operators start with only a Kite P9 in slot 2, one full magazine and no reserve. Look for red medical crates in the Hospital, maintenance crates in the Works and green armory crates for weapons with matching ammunition. A bot’s field pack contains a matching magazine and at most one more magazine, medkit, bandage or armor plate. A raider may also carry an Operator tag and some guards a Bunker keycard.

### Barracks safe

Buy a **Golden key** in **Shop → Valuables** for 200,000 credits from level 32. Move it from the Stash to your backpack before deployment. Medical, maintenance, armory and supply crates outside the barracks each have a 0.4% chance of containing a key. A key found in the field works immediately.

Carrying the key marks the safe on the HUD and map. Go northwest to **North Military Base**. Use the south gate beside the Humvee, the east gate by the tower or the breach in the western fence. The armory and aid tents flank the barracks. Enter **B–09** from the south and take the stairs to the upper floor. Turn right at the landing. Press **E** at the safe. Select a tooth with **← / →** and adjust its height with **↑ / ↓** to align its tip with the white line. Press **Enter** to turn the key or **Esc** to cancel. A correct fit consumes one key and triggers a 30-second alarm. Five reinforcements approach from separate directions: three climb to the safe and two hold the yard in front of the door. Return to the open safe and press **E** to collect its contents. Extract and sell the two gold bars for 150,000 credits each.

Your profile is local to this browser and origin. Credits from earlier builds are imported on first use. Offline files and hosted versions may use different browser storage. If storage is unavailable, the profile lasts only for this session. Use one game tab at a time.

| Input | Action |
| --- | --- |
| WASD, Shift | Move, sprint (hold breath in the sniper scope) |
| Space, Q or middle mouse | Jump while walking or sprinting. Tap for a low moving hop or hold for a full jump. Press again at least 0.45 seconds after landing. |
| C, V | Toggle crouch, switch camera shoulder |
| Mouse or arrows | Look around |
| Hold left Alt | Look up to 100° to either side while standing, walking or sprinting. The operator keeps the direction. Let go to bring the camera back. Aiming or firing turns the operator to the view. |
| Left and right mouse buttons | Fire, aim |
| Mouse wheel | Switch between 3.5× and 6× while aiming the SRR-200 with the zoom optic |
| 1 | Select the equipped rifle or sniper |
| 2 | Select the pistol, or fists when no pistol is equipped |
| 3 | Put the weapon away and fight with fists, or with the combat knife when one is equipped. Press again to bring the same weapon back. |
| 4, 5, 6 | Use medkit, plate or bandage. Drag supplies to rearrange these slots. Press X to cancel. |
| G, 7 | Take out a frag grenade. Hold the left mouse button to draw the arm back and let go to throw, or just click. The right one changes between a far and a near throw. G again, 1, 2 or 3 put it away unused. |
| R | Reload |
| M | Open or close the raid map. The raid pauses while the map is open. |
| E, Tab | Search a container, open or close inventory |
| Esc | Pause or leave the model viewer |

Mouse lock allows continuous rotation. If the browser blocks it, move the cursor to the edge of the window, use the arrows or open the game in its own tab. Settings include the field of view (75 to 95° horizontally at 16:9), sensitivity, sound level, render scale and an FPS counter. Sights show the same picture at every field of view.

## Current balance

- Sprint needs forward input (W, or W with A or D). Sideways and backwards the operator jogs. Sprint starts on the ground and uses 16 stamina per second. Jumping preserves momentum. Pressing Shift in the air cannot increase speed. Recovery starts after 0.95 seconds at 22 points per second. After exhaustion you need 30 points to sprint again. Jumping and starting a sprint end crouch. Stairs slow the operator equally in raids and in the freight hall, to 76% of a jog and 86% of a sprint. Ground steeper than 45 degrees, such as the cut banks beside the bunker, cannot be climbed. Boots slip down it.
- Aiming or firing ends sprint. A quick trigger tap during a sprint fires once the weapon comes up, after at most 155 ms of animation.
- The rifle fires continuously while held. The pistol fires once per click. The SRR-200 sniper has a built-in 3.5× sight and a three-round magazine. You work the bolt after every shot, and an empty magazine reloads automatically if reserve ammo is available. The scope sways slightly; hold **Shift** while aiming to hold your breath for up to four seconds. The SRR-200 takes only a suppressor, a handguard module, the **Zoom optic**, which sits on the built-in scope, switches between 3.5× and 6× and has thin lines that cross at the aiming point, without a red dot, and the **Light bolt**, which shortens the time between shots from 1.9 to 1.55 seconds but adds 25% sway. Loot weapons in a raid or equip them from storage. Each weapon type grants a magazine on first equip per operator.
- K-1, K-2 and K-3 helmets have 50, 75 and 100 HP and block 30%, 65% and 95% of the headshot bonus, capped by remaining helmet HP. Regular hits wear down the helmet by 1.1 times base damage, rounded to the nearest point. Exposed heads take double damage. An SRR-200 headshot destroys the helmet and deals 180 damage unless a K-3 has more than 50% remaining, in which case it deals 63. Click a looted helmet to swap.
- Basic, light and heavy vests hold one, two and three plates. One plate stops two normal torso hits. Each of them still deals 30% of its damage and costs the vest 3% durability. The SRR-200 strips all remaining plates and deals 64 damage through one plate or 63 through two or three. Replating preserves wear. At 0% the carrier breaks. Leg hits bypass armor and deal 40% for rifles and the Honey Badger, 50% for Kite and 80% for the SRR-200.
- Spark AR and Ember K7 share reserve ammunition and have independent magazines. Spark deals 18 damage with 0.6° initial spread and a 2.2° cap. Ember deals 23 with 0.66° initial spread and a 2.6° cap. Against 100 HP with no armor, they need 6 and 5 torso hits respectively at short range. Both keep 85% of their damage at 60 m and 65% at 100 m, Kite 70% and 50%, and the Honey Badger 50% and 35%. The SRR-200 loses none. [Combat balance](docs/BALANCE.md) has the full tables.
- Three or more hits costing at least 20 HP within four seconds cause bleeding. An SRR-200 hit to the torso or legs also triggers it. Hits that a plate stops never do. You lose 1 HP per second until you apply a bandage (2 seconds). Bandages also restore up to 20 HP, even without bleeding. Medkits only restore health. Antibiotics (35 HP, 2.5 seconds) and a Surgical kit (full health, 5 seconds) stop bleeding too, with a right-click in the inventory or from a quick slot. Look for bandages in the starter chest and medical crates.
- Repair kits take two cells. Find one in a maintenance crate or buy one in the shop. During a raid, drag it onto your equipped helmet or right-click it and select **Use** to fully restore a damaged helmet in 6 seconds. Destroyed helmets are lost.
- A combat knife goes into its own slot beside quick use and replaces the fists: 55 damage instead of 30, a reach of 1.75 m instead of 1.52 m and 0.6 seconds between attacks. Two hits to the torso stop a target without a vest. With the knife in hand you sprint 8% faster. Buy it in the shop or look in lockers, armory crates and supply crates.
- A medkit restores up to 50 health in 3 seconds. One plate fills one slot in 2 seconds. Movement slows to 25% while using supplies. Items are consumed only on completion. Cancel with X, the same shortcut, sprint, jump, aim, fire, reload, switching weapons or opening the inventory. Using an item directly from a chest requires staying near it.

- A frag grenade is drawn first and thrown when you let go of the button. The far throw goes overhand, the near one from below and less than half as far. A dotted arc shows its way and a ring the place where it ends. It explodes 2.6 seconds after it leaves the hand, kills within about 3 m and hurts up to 7 m away, the thrower too. A quick slot holds two. **G** draws one from any quick slot, or from the backpack when grenades have no slot. Bots run from it. Some throw one of their own at whoever sits in one place for long. A message and a red light warn of it, and it takes 3.1 seconds. It is a rare find in raids: in the barracks safe, the sealed room of the bunker, supply drops and, seldom, armory crates or the packs of rivals. The firing range has no limit on grenades. Team deathmatch has none.
- An energy drink takes 1.6 seconds and gives 40 more stamina with 50% faster recovery for 90 seconds. Find one in most containers or make two from Antibiotics in the base.
- The Extended mag holds 45 rounds for the Spark and the Ember, with 20% longer reloads and 10% slower aiming while it is loaded. R takes the magazine with the most rounds. Click another magazine in the inventory to choose it. **Unload** on the weapon card takes the magazine out.
- One raid in five has a supply drop about halfway through. Violet smoke and the map show where the crate lands.

## Combat feedback

The game sweeps each player and bot projectile along its path. Four short lines show the spread of hip fire. A red prohibition mark indicates blocked aim. One tick per round shows the current magazine. The large count in the corner turns amber at the last fifth of the magazine and red when it is empty. The stamina line appears only below 100, and the helmet icon turns amber at 60% durability and red at 25%. During reload a continuous white arc fills over a grey track. Automatic fire raises the camera while the reticle stays centred. Spark AR settles faster than Ember K7. The Red dot raises the zoom from 1.25× to 1.35×, the Green dot to 1.4× and the Scope ×2.0 to 2×. A white hit marker confirms a hit, blue means that armor took a part of it and red signals a kill. A headshot adds outer ticks to the marker and a skull to the damage number. Smaller numbers with an icon show helmet HP lost or plates removed. A cracked icon marks an armor break. Eliminating a mercenary grants 15 XP and a rival operator grants 40 XP. A lethal headshot adds 10 XP. The menu shows your level, rank and level points. The extraction and death screens list the XP of the raid by source and play the level up. There are 50 levels that open the shop step by step, see [Economy](docs/ECONOMY.md#levels-and-ranks).

## Inventory

In the **Stash**, the right panel holds stored items. Drag items to an equipment slot or a free pocket, or drag an equipped item back to storage. A drop onto an occupied pocket swaps the two items. **Store pockets** empties the pockets. Click a quick slot in the lobby to store one consumable. Click a stored consumable to return it to its quick slot. Loadout changes save automatically.

The quick slots on keys 4 to 7 hold what you choose: medkits, plates, bandages, grenades, antibiotics, surgical kits, energy drinks or repair kits. Drag an item onto a slot, or right-click the slot and pick a type. What was in it goes back to the backpack or the stash. The choice survives raids. The knife stays on 3.

The in-raid inventory pauses the simulation. Click an item or drag it to its slot. Click worn gear to remove it. Each colored dot represents an installed attachment. Right-click a modified weapon to detach one attachment or all of them, or to transfer the weapon. Ctrl-click to transfer between containers. Right-click for actions including use, split and drop. Drag outside the panels during a raid to drop a pack at your feet, then use E to recover it. Drag a part onto a compatible weapon with a free socket. You start with six backpack cells and three pockets for small items. The Scout, Field and Military packs increase the backpack to 12, 24 and 42 cells respectively. Sort merges supplies into stacks of up to five. In raids every kilogram above 18 kg slows you down by 1.2%, at most 20%.

Weight includes ammunition and attachments. Hover over a weapon to see its stats. Drop attachments directly onto the weapon card. Moving the weapon to a backpack or container keeps the mounted items with it.

## Debug viewer

Select **Settings → Debug** in the main menu. Preview changes are isolated from raid state.

- **Character** lets you toggle a helmet, vest and backpack, switch weapons and pause any of 17 animations. Try **Sprint & stop**, **Change direction**, **Running hop** and **Sprint to aim & fire**.
- **Weapons** lets you inspect each model and its compatible attachments. Use **Preview sound** to compare variants. **Damage**, **Helmet break** and **Elimination** audition the other effects.
- Drag to rotate, scroll to zoom, right-drag to move vertically. **Reset view** restores the camera. The counters cover the whole preview scene, including the display platform.

## Physics

Rapier simulates eleven linked bodies per defeated bot against the ground and wall colliders. Each ragdoll is released after six seconds. Field packs persist until the raid ends.

## Model assets

### Operator

Edit [operator.blend](assets/source/operator/operator.blend) in Blender 5.3.1. The Player and Bot collections overlap. Enable one at a time in the Outliner. Bot starts hidden. Arms use a neutral editing pose. The older operator-reference.blend is an archive of the original posed characters.

Use Edit Mode. Keep the local joint origins, object scales, part properties, Tint point colors and Print masks. GameNormal stores the original split shading. Remove this attribute on a resculpted piece to export Blender vertex normals. Keep the Yoke and Arm attributes and the arm and patch properties of the player's jacket, and the 48 vertices per mask ring. The game still computes arm bones, collar motion, waist weights, IK and ragdoll. The body of the bots is one object with a vertex group per joint and a `rest` property with the modelled pose. The rig in `src/hero.js` drives it as a single skinned mesh. Gear remains detachable.

Run `npm run assets:operator` after saving. For deliberate topology changes review the per-part triangle counts in `assets/operator-manifest.json`. The exporter validates a temporary file before publishing `assets/build/operator/operator.glb`. Commit source, manifest and GLB together. The standard build, validation and watcher commands also include the operator. Meshopt compression for the HTML preserves float values and index order.

With Vite running, use `npm run test:operator -- --extended` to compare local transforms against `assets/operator-rig.json`, exercise poses and falls, check zoom restoration and measure 15 bots. Set `RAID_URL` when using a custom port. Preview PNGs go to `assets/.cache/operators`. Use `--snapshot --record-rig` only for intentional changes to the rig baseline.

### Inventory art

After changing a model, its colors, or inventory items, run `npm run assets:thumbs` after the GLB export. This requires local Chrome and Blender 5.3 (or set `BLENDER` to its executable). A private Vite session gathers the visible meshes, including procedural items. Blender Eevee renders a transparent sheet. Chrome encodes the inventory atlas, five HUD weapon images, compatible attachment layers and two empty-slot outlines. Commit the generated WebP files and JSON together under `assets/build/thumbnails`. The watcher does not regenerate them.

The loading screen uses `src/assets/loading.webp`, a finished 2560×1440 picture with three operators. Replace the file to change it. Keep it a WebP of about 160 KB, because the offline build embeds it.

Run `npm run build` to embed the files for offline play. Base items share the atlas. Custom finishes and modifications use a cached 3D preview only in inventory and shop views. HUD slots overlay cyan WebP layers for compatible attachments on the white base weapon. `src/style.css` turns them grey. The layer list lives in `assets/build/thumbnails/hud.json`. Regenerate the whole set after changing sockets or compatibility. Run `npm run test:browser -- --no-previews` with Vite running to check the atlas and HUD.

### Equipment and scenery

Edit one Blender 5.3.1 file in `assets/source/equipment` or `assets/source/environment`. Run `npm run assets:props` for incremental export without touching weapon files. The matching GLBs live under `assets/build`. Both Vite and the offline build embed them. `npm run assets:watch` monitors weapons, equipment, scenery and the operator.

Keep the root transforms at identity. The equipment files use overlapping Player and Bot collections. Toggle visibility in the Outliner to edit the Bot version. The harness is player-only. Most scenery uses Model. The safe uses separate Frame and Door roots. The game positions the hinge and controls the lamp and gold bars. Keep attachment origins in metres. Edit the Principled BSDF base color and preserve object properties `role` (Part, Bevel or Lens), `tint`, `finish` and `order`. The current loader uses solid colors and the existing game shaders. Review counts in `assets/props-manifest.json` when intentionally changing topology. A failed validation leaves the previous GLB intact.

The renderer builds reduced meshes on demand, reuses vertex attributes and changes draw ranges for static scenery. Run `node scripts/check-detail.mjs` with the dev server running to check equipment, zoom recovery, scenery and team deathmatch. The wider tests are `npm run test:browser -- --no-previews` and `node scripts/sector-check.mjs`. Set RAID_URL when using a non-default server address.

### Weapons

All five weapons use individual Blender 5.3.1 files in `assets/source/weapons`. Edit the model, save it and run `npm run assets:build`. Set `BLENDER` to the executable if needed. For repeated edits run `npm run assets:watch` alongside Vite. Each changed file is exported in the background. Three.js validates a temporary GLB before replacing the corresponding file in `assets/build/weapons`. Commit both source and output.

Keep Body and Magazine at identity under the root named in `assets/manifest.json`. Preserve the Tint color layer and point attribute _paint (0 unpainted, 1 stock or pistol grip, 2 handguard or pistol frame, 3 receiver or slide, 4 magazine). The exporter creates _normal8 for precise shading. Meshes without custom normals export flat. Spark and Ember use custom normals, so they export as shaded in Blender. Their Body and Magazine also have the custom property cull_hidden, which drops faces buried inside other parts at export. Keep the variant IDs stable. Review intentional changes to triangle counts, magazine masks and socket positions in the manifest.

- `npm run assets:validate` checks the exported files without Blender.
- `npm run assets:compare` checks packed triangle counts against the manifest. Only unchanged models also use the historical geometry comparison. The previous versions are kept in `assets/archive/weapons`.
- `npm run build` writes all five weapon models to hashed binary files under `dist/assets/`. `scripts/pack-weapons.mjs` first stores them as integers with lossless Meshopt compression, then applies gzip. Vite uses the same packer. The browser needs DecompressionStream and WebGL 2. Instances share geometry and have separate magazines, skins and attachments.

The comparison script reads `src/props.json`. The original `Outpost.blend` remains in Git history. The historical generator writes to `assets/.cache/legacy`. See the [migration report](docs/BLENDER.md).

## Development

Use Node.js 22 or 24 and npm. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. Vite reloads edits automatically. Only the development server exposes `window.debugGame` for testing. Run `npm test` for the rules, motion and synthesized audio tests.

With Chrome installed and Vite running, use `npm run build` and `npm run test:browser` to check the raid loop and refresh screenshots under `previews/`. The browser test uses a disposable profile. Run `node scripts/raid-bench.mjs` to sample five raid views at 960 × 600 in Chrome. It reports the median and P95 of frame intervals, draw calls, triangles and elapsed time for 240 simulation steps. Frame intervals can be limited by display refresh. Patrols stay active with shooting disabled during the measurements.

### Static hosting

Run `npm run build` and upload the entire generated `dist/` directory. Serve it over HTTP or HTTPS at the site root or under a directory such as `/outpost/`. Run `npm run preview` to test locally and `npm run test:static` to check a subdirectory deployment in Chrome. Edit `src/index.html` and rebuild after changes.

Revalidate `index.html` on each visit. Files under `assets/` have content hashes and can be cached for a year with `immutable`. Enable Brotli or gzip for JS, CSS and HTML when available. Model files use an internal gzip stream decoded by the game. Serve them as ordinary binary files without adding a Content-Encoding header for that internal stream. Keep `licenses.txt` with the release.

Both `dist/` and the separate single-file `offline/` build are generated locally and excluded from Git.

- `src/locations.js` lists the locations, roads, guard posts and container places as plain data, and draws the containers of a raid.
- `src/sector.js` defines the tunnel boundaries, reinforcement routes and lock rules. `src/structures.js` builds the barracks, `src/battlefield.js` creates vehicles, cover, cabins and the military compound, and `src/gateways.js` creates the tunnels and flares. Run `node scripts/sector-check.mjs` with the development server running to check the raid in Chrome.
- `src/bunkerPlan.js` holds the floor plan of the bunker: walls, rooms, doors, lamps and the earth around it. `src/bunker.js` builds it, `src/bunkerLight.js` lights it inside the materials without adding a light to the scene, and `src/doors.js` switches doors between a wall and an open way. Run `node scripts/bunker-check.mjs` with the development server running to check its doors, camera, roof and guards in Chrome.
- `src/collision.js` indexes static walls for movement and short rays. `src/detail.js` shares lower-detail geometry across distant bots. Scenery batches keep close and distant variants in one buffer.
- `src/navigation.js` builds a clearance grid and finds paths around cover. `src/ai.js` handles awareness, target selection, movement and tactics. Run `node scripts/ai-check.mjs` with the development server running to simulate 90 seconds of a raid in Chrome.
- `src/game.js` handles simulation, input, camera, bots and game states.
- `src/rules.js` contains equipment, loot, stamina, damage and extraction rules.
- `src/hero.js`, `src/models.js`, `src/art.js` and `src/world.js` generate and animate the 3D scene.
- `src/leap.js` holds the leg and body poses of a jump. `src/movement.js` handles jumps, gait, stance, spread and camera impulses. `src/view.js` sets the field of view, the place of the camera behind the player and free look.
- `src/mood.js` holds the two moods of the scene: `dusk` for raids, `day` for the range and TDM. `src/hospitalPlan.js` lists the lamps of the hospital. They light the materials without adding a light to the scene, like those of the bunker.
- `src/castShadows.js` draws the people of a raid into a shadow map of their own, so their shadows reach 40 m. `src/glow.js` makes the glow of the lamps and the sun rays and `src/contact.js` the film look. All three can be switched off in the settings and never run on the range or in TDM.
- `src/flight.js` simulates player projectiles. `src/profile.js` handles persistent gear and credits.
- `src/region.js` draws the mission chart. `src/landscape.js` generates clouds, ridges and foliage.
- `src/sound.js` generates audio clips and mixes them with Web Audio. `src/shotRecordings.js` lists the recorded rifle shots. They are mixed from [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) (CC0): takes C_28P and C_31P for the K7, D_32P and D_24P for the Spark, T_27P and T_17P for the Honey Badger. Their suppressed shots are the same takes, muffled and shortened.
- `src/lobby.js`, `src/inspect.js`, `src/inventory.js`, `src/hud.js`, `src/index.html` and `src/style.css` provide the interface.

## Proposed roadmap

1. **Controls and performance.** Let players change key bindings. Compare frame times on a fixed route at different render scales.
2. **Progression.** Add loadout presets for raids. TDM has them. Play-test the prices and times of the [base](docs/ECONOMY.md#base).
3. **Map and AI.** Playtest the walk between locations and sight lines at the eight spawn positions. The main area covers 240 × 250 m with two extraction tunnels. The next stages are in the [map plan](docs/map/README.md).
