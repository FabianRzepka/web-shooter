# Outpost 07 • Playtest 0.12

Open `dist/index.html` in a desktop browser with WebGL 2. The bundled game works offline and needs no server. Choose **Start mission → Outpost → Deploy**. Open **Global inventory** to prepare a kit or **Debug** to inspect the models first.

## Firing range

Choose **Firing range** in the main menu. Use **1** for Spark AR, **2** for Ember K7, **3** for Kite P9 and **4** for Ridge S1. Press **T** to toggle the reflex sight on compatible weapons, **R** to reload, **X** to return to the firing line and clear hits, or **Esc** to leave. Press **E** at the armory crate to take any item and **Tab** to change your kit. Three passive targets carry matching tiers of helmets and vests. The timer measures the first hit through the lethal hit, including pauses between shots during play. Targets respawn after 2.5 seconds. **X** also restores all targets and crate stock. Paper targets are marked at 10, 25 and 50 metres from the line. The range uses separate magazines, unlimited reserves and no raid timer. Your saved kit and stash stay unchanged.

## Your first raid

Follow the green marker and stay on the landing pad for four seconds before the eight-minute timer expires. The gold chest on the right near spawn contains pistol ammo, a medkit, a bandage and one extra supply. Open it with **E**, select **Take all**, then press **Tab** to continue. You can extract without loot.

**Shop** unlocks each item permanently for four times its unit price (minimum 200 cr). The fee does not include a copy. Buy unlocked items individually for Global inventory. Sell valuables there to earn credits.

**Extraction** keeps magazines and medical supplies in the kit and stores other pocket items in the stash. Reloading consumes one matching magazine and discards any rounds left in the old one. Sell valuables manually in Global inventory. Equipped gear, reserve ammunition and consumables carry over. Long weapons fill three cells. Drag one to slot 1 or click it to exchange it for your primary. Four roaming opponents collect loot and all twelve leave searchable field packs.

**Failure, leaving or reloading a live raid** forfeits your carried loadout and loot. Stored items and credits stay safe. New and replacement operators start with only a Kite P9 in slot 2, one full magazine and no reserve. Look for red medical boxes at the clinic, equipment at the waterworks and green armory crates for weapons with matching ammunition. Patrols drop the weapon and attachments they used, scavenged items and surviving gear.

Your profile is local to this browser and origin. Credits from earlier builds are imported on first use. Offline files and hosted versions may use different browser storage. If storage is unavailable, the profile lasts only for this session. Use one game tab at a time.

| Input | Action |
| --- | --- |
| WASD, Shift | Move, sprint |
| Space, Q or middle mouse | Jump, including during a sprint. While moving, tap for a low hop or hold for a full jump. |
| C, V | Toggle crouch, switch camera shoulder |
| Mouse or arrows | Look around |
| Left and right mouse buttons | Fire, aim |
| 1 | Select the equipped rifle or sniper |
| 2 | Select the pistol or fists |
| 3, 4, 5 | Use medkit, plate or bandage. Drag supplies to rearrange these slots. Press X to cancel. |
| R | Reload |
| E, Tab | Search a container, open or close inventory |
| Esc | Pause or leave the model viewer |

Mouse lock allows continuous rotation. If the browser blocks it, move the cursor to the edge of the window, use the arrows or open the game in its own tab. Settings include sensitivity, sound level, render scale and an FPS counter.

## Current balance

- Sprint starts on the ground and uses 16 stamina per second. Jumping preserves momentum. Pressing Shift in the air cannot increase speed. Recovery starts after 0.95 seconds at 22 points per second. After exhaustion you need 30 points to sprint again. Jumping and starting a sprint end crouch.
- Aiming or firing ends sprint. A quick trigger tap during a sprint fires once the weapon comes up, after at most 155 ms of animation.
- The rifle fires continuously while held. The pistol fires once per click. The single-shot sniper has a built-in 3.5× sight. It automatically reloads after each shot if reserve ammo is available. Click again to fire. Loot weapons in a raid or equip them from storage. Each weapon type grants a magazine on first equip per operator.
- K-1, K-2 and K-3 helmets have 50, 75 and 100 HP and block 30%, 65% and 95% of the headshot bonus, capped by remaining helmet HP. Regular hits wear down the helmet by 1.1 times base damage, rounded to the nearest point. Exposed heads take double damage. A Ridge headshot destroys the helmet and deals 180 damage unless a K-3 has more than 50% remaining, in which case it deals 63. Click a looted helmet to swap.
- Basic, light and heavy vests hold one, two and three plates. Each normal torso hit removes one whole plate and costs the vest 5% durability. Ridge strips all remaining plates and deals 65 damage through one plate or 63 through two or three. Replating preserves wear. At 0% the carrier breaks. Leg hits bypass armor and deal 50% for rifles, 60% for Kite and 80% for Ridge.
- Spark AR and Ember K7 share reserve ammunition and have independent magazines. Spark deals 23 damage with 0.5° initial spread and a 2.5° cap. Ember deals 30 with 0.72° initial spread and a 3.8° cap. Against 100 HP with no armor, they need 5 and 4 torso hits respectively at short range. Damage falls to 70% at 60 m and 50% at 100 m except for Ridge.
- Three or more hits costing at least 20 HP within four seconds cause bleeding. A Ridge hit to the torso or legs also triggers it. You lose 1 HP per second until you apply a bandage (2 seconds). Medkits only restore health. Look for bandages in the landing chest and medical crates.
- Repair kits take two cells. Find one in a maintenance crate or buy one in the shop. During a raid, right-click it and select **Use** to fully restore a damaged equipped helmet in 4 seconds. Destroyed helmets are lost.
- A medkit restores up to 50 health in 3 seconds. One plate fills one slot in 1.6 seconds. Movement slows to 25% while using supplies. Items are consumed only on completion. Cancel with X, the same shortcut, sprint, jump, aim, fire, reload, switching weapons or opening the inventory. Using an item directly from a chest requires staying near it.

## Combat feedback

The game sweeps each player and bot projectile along its path. Four short lines show the spread of hip fire. A red prohibition mark indicates blocked aim. One tick per round shows the current magazine. During reload a continuous white arc fills over a grey track. Automatic fire raises the camera while the reticle stays centred. Spark AR settles faster than Ember K7. The reflex sight keeps the iron sight reticle and increases zoom to 1.8×. A white hit marker confirms a hit, gold indicates a headshot, and red signals a kill. White numbers show body damage, gold shows headshots and red marks lethal hits. Blue numbers show helmet HP lost or the number of plates removed. A cracked icon marks an armor break. Each raid elimination grants 100 XP, saved at the end of the raid.

## Inventory

In **Global inventory**, the right panel holds stored items. Drag items to an equipment slot or a free pocket, or drag an equipped item back to storage. A drop onto an occupied pocket swaps the two items. **Store pockets** empties the pockets. Click a quick slot in the lobby to store one consumable. Click a stored consumable to return it to its quick slot. Loadout changes save automatically.

The in-raid inventory pauses the simulation. Click an item or drag it to its slot. Click worn gear to remove it. Each colored dot represents an installed attachment. Right-click a modified weapon to detach one attachment or all of them, or to transfer the weapon. Ctrl-click to transfer between containers. Right-click for actions including use, split and drop. Drag outside the panels during a raid to drop a pack at your feet, then use E to recover it. Drag a part onto a compatible weapon with a free socket. You have six pockets. Scout pack raises capacity to 12 cells and Field pack to 24. Sort merges supplies into stacks of up to five. Weight over 35 kg is highlighted.

Weight includes ammunition and attachments. Hover over a weapon to see its stats. Drop attachments directly onto the weapon card. Moving the weapon to a backpack or container keeps the mounted items with it.

## Debug viewer

Select **Debug** from the main menu. Preview changes are isolated from raid state.

- **Character** lets you toggle a helmet, vest and backpack, switch weapons and freeze any of 16 animations. Try **Sprint & stop**, **Change direction**, **Running hop** and **Sprint to aim & fire**.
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
3. **Map and AI.** Improve navigation, vary the loot and add another extraction route. The current map has a 116 × 116 m playable area, eight buildings, 28 chests, 12 lockers and one landing pad.
