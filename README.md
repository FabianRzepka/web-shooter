# Outpost 07 • Playtest 0.11

Open `dist/index.html` in a desktop browser with WebGL 2. The bundled game works offline and needs no server. Choose **Start mission → Outpost → Deploy**. Open **Global inventory** to prepare a kit or **Debug** to inspect the models first.

## Firing range

Choose **Firing range** in the main menu. Use **1** for Spark AR, **2** for Ember K7, **3** for Kite P9 and **4** for Ridge S1. Press **T** to toggle the reflex sight on compatible weapons, **R** to reload, **X** to return to the firing line and clear hits, or **Esc** to leave. Targets are marked at 10, 25 and 50 metres from the line. The range uses separate magazines, unlimited reserves and no raid timer. Your saved kit and stash stay unchanged.

## Your first raid

Follow the green marker and stay on the landing pad for four seconds before the eight-minute timer expires. The gold chest on the right near spawn contains a full outfit and several attachments. Open it with **E**, select **Take all**, then press **Tab** to continue. You can extract without loot.

**Extraction** stores every pocket item, including valuables. Sell valuables manually in Global inventory. Equipped gear, reserve ammunition and consumables carry over. Long weapons fill three cells. Drag one to slot 1 or click it to exchange it for your primary. Four roaming opponents collect loot and all twelve leave searchable field packs.

**Failure, leaving or reloading a live raid** forfeits your carried loadout and loot. Stored items and credits stay safe. New profiles and replacement operators start empty, with fists in slot 2. The first chest contains a medkit and gear even after a failed raid.

Your profile is local to this browser and origin. Credits from earlier builds are imported on first use. Offline files and hosted versions may use different browser storage. If storage is unavailable, the profile lasts only for this session. Use one game tab at a time.

| Input | Action |
| --- | --- |
| WASD, Shift | Move, sprint |
| Space or Q | Jump |
| C, V | Toggle crouch, switch camera shoulder |
| Mouse or arrows | Look around |
| Left and right mouse buttons | Fire, aim |
| 1 | Select the equipped rifle or sniper |
| 2 | Select the pistol or fists |
| 3, 4 | Use medkit, use shield cell |
| R | Reload |
| E, Tab | Search a container, open or close inventory |
| Esc | Pause or leave the model viewer |

Mouse lock allows continuous rotation. If the browser blocks it, move the cursor to the edge of the window, use the arrows or open the game in its own tab. Settings include sensitivity, sound level, render scale and an FPS counter.

## Current balance

- Sprint uses 16 stamina per second while moving. Recovery starts after 0.95 seconds at 22 points per second. After exhaustion you need 30 points to sprint again. Jumping and starting a sprint end crouch.
- The rifle fires continuously while held. The pistol fires once per click. The single-shot sniper has a built-in 3.5× sight. It automatically reloads after each shot if reserve ammo is available. Click again to fire. Loot weapons in a raid or equip them from storage. Each weapon type grants a magazine on first equip per operator.
- The helmet has 50 HP and the vest has 75 HP. Each absorbs the whole hit that breaks it. Further hits affect the shield and health. Head hits deal double damage, leg hits deal 80% and bypass the vest. Wear follows the item through storage. Some bots have no armor, others have one or both pieces.
- Spark AR and Ember K7 share reserve ammunition and have independent magazines. Against 100 HP with no armor, they need 5 and 4 torso hits respectively at short range. Damage falls to 70% at 60 m and 50% at 100 m except for Ridge.
- A medkit restores up to 50 health. A cell restores up to 50 shield. Items are never consumed at full health or shield.

## Combat feedback

The game sweeps each player and bot projectile along its path. Four short lines show the spread of hip fire. A red prohibition mark indicates blocked aim. One tick per round shows the current magazine. During reload a continuous yellow arc fills in its place. Automatic fire lifts the reticle and the aim point. Spark AR settles faster than Ember K7. The reflex sight keeps the iron sight reticle and increases zoom to 1.8×. A white hit marker confirms a hit, gold indicates a headshot, and red signals a kill. A cracked icon marks an armor break. Each elimination grants 100 XP, saved at the end of the raid.

## Inventory

In **Global inventory**, the right panel holds stored items. Drag items to an equipment slot or a free pocket, or drag an equipped item back to storage. A drop onto an occupied pocket swaps the two items. **Store pockets** empties the pockets. Click a quick slot in the lobby to store one consumable. Click a stored consumable to return it to its quick slot. Loadout changes save automatically.

The in-raid inventory pauses the simulation. Click an item or drag it to its slot. Click worn gear to remove it. Right-click items to move them between pockets and the current container. Take all fills compatible empty equipment slots first. A backpack unlocks the last two rows of three slots without moving the panels. Empty the extra slots before removing the pack.

Weight includes ammunition and attachments. Hover over a weapon to see its stats. Drop attachments directly onto the weapon card. Moving the weapon to a backpack or container keeps the mounted items with it.

## Debug viewer

Select **Debug** from the main menu. Preview changes are isolated from raid state.

- **Character** lets you toggle a helmet, vest and backpack, switch weapons and freeze any of nine animations.
- **Weapons** lets you inspect each model and its compatible attachments. Use **Preview sound** to compare variants. **Damage**, **Helmet break** and **Elimination** audition the other effects.
- Drag to rotate, scroll to zoom, right-drag to move vertically. **Reset view** restores the camera. The counters cover the whole preview scene, including the display platform.

## Physics

Rapier simulates eleven linked bodies per defeated bot against the ground and wall colliders. Each ragdoll is released after six seconds. Field packs persist until the raid ends.

## Model assets

The Blender 5.3 scene in `Outpost.blend` contains four editable model collections. The game loads their baked geometry from `src/props.json`. The magazine has a separate mesh for animation. Three.js adds modular sights and other attachments. Running `blender --background --factory-startup --python scripts/props.py` regenerates both files from the script and overwrites manual edits. Keep a separate copy of a manually edited scene. Blender is only needed to regenerate the assets.

## Development

Use Node.js 22 or 24 and npm. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. Vite reloads edits automatically. Only the development server exposes `window.debugGame` for testing. Run `npm test` for the rules, motion and synthesized audio tests.

With Chrome installed and Vite running, use `npm run build` and `npm run test:browser` to check the raid loop and refresh screenshots under `previews/`. The browser test uses a disposable profile.

Run `npm run build` and deploy `dist/` to any static host. The generated HTML embeds Rapier3D, Three.js, Barlow fonts, licenses, styles and game code. Edit `src/index.html` instead of the generated file.

- `src/game.js` handles simulation, input, camera, bots and game states.
- `src/rules.js` contains equipment, loot, stamina, damage and extraction rules.
- `src/hero.js`, `src/models.js`, `src/art.js` and `src/world.js` generate and animate the 3D scene.
- `src/movement.js` handles jumps, gait, stance, spread and camera impulses.
- `src/flight.js` simulates player projectiles. `src/profile.js` handles persistent gear and credits.
- `src/region.js` draws the mission chart. `src/landscape.js` generates clouds, ridges and foliage.
- `src/sound.js` generates audio clips and mixes them with Web Audio.
- `src/lobby.js`, `src/inspect.js`, `src/inventory.js`, `src/hud.js`, `src/index.html` and `src/style.css` provide the interface.

## Proposed roadmap

1. **Controls and performance.** Save key bindings and settings. Compare frame times on a fixed route with twelve bots at different render scales.
2. **Progression.** Add loadout presets and a way to spend extracted credits.
3. **Map and AI.** Improve navigation, vary the loot and add another extraction route. The current map has six buildings, 20 chests, 10 lockers and one landing pad.
