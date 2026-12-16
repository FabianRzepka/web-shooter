# Outpost 07 • Playtest 0.8

Open `dist/index.html` in a desktop browser with WebGL 2. The bundled game works offline and needs no server. Choose **Start mission → Outpost → Deploy**. Open **Global inventory** to prepare a kit or **Debug** to inspect the models first.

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
- Bots roll a head hit on 22% of successful hits. A head hit has double base damage. The K-2 helmet reduces that damage by 60% before shields and loses 25 durability per head hit. Its last protected hit triggers an audible break and removes it. Moving a helmet between inventory and containers preserves its condition. A vest reduces body damage by 20%.
- A medkit restores up to 50 health. A cell restores up to 50 shield. Items are never consumed at full health or shield.

## Combat feedback

Player shots have flight time and drop. The game checks every segment of the path for contact. A red prohibition mark means cover blocks the shot and no ammo will be used. The four short lines move with spread. The thin circular meter shows reload progress. Gold and blue hit markers distinguish helmet and vest hits. A directional arc shows incoming damage. Enemy attacks still use the bot hit rolls described above.

## Inventory

In **Global inventory**, the right panel holds stored items. Drag items to an equipment slot or a free pocket, or drag an equipped item back to storage. A drop onto an occupied pocket swaps the two items. **Store pockets** empties the pockets. Click a quick slot in the lobby to store one consumable. Click a stored consumable to return it to its quick slot. Loadout changes save automatically.

The in-raid inventory pauses the simulation. Click an item or drag it to its slot. Click worn gear to remove it. Right-click items to move them between pockets and the current container. Take all fills compatible empty equipment slots first. A backpack unlocks the last two rows of three slots without moving the panels. Empty the extra slots before removing the pack.

The header shows carried mass in kilograms, including ammunition. Weight is informational. Click an equipped weapon to inspect it on the right. Show loot returns to the container. Green values show improvements. Hover over a compatible attachment to see its relative change from the current configuration. Orange means the hovered item would reduce the benefit. Drag the 3D preview to rotate it. Double-click to reset the angle.

## Debug viewer

Select **Debug** from the main menu. Preview changes are isolated from raid state.

- **Character** lets you toggle a helmet, vest and backpack, switch weapons and freeze any of nine animations.
- **Weapons** lets you inspect each model and its compatible attachments. Use **Preview sound** to compare variants. **Damage**, **Helmet break** and **Elimination** audition the other effects.
- Drag to rotate, scroll to zoom, right-drag to move vertically. **Reset view** restores the camera. The counters cover the whole preview scene, including the display platform.

## Physics

Rapier simulates eleven linked bodies per defeated bot against the ground and wall colliders. Each ragdoll is released after six seconds. Field packs persist until the raid ends.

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
3. **Map and AI.** Improve navigation, vary the loot and add another extraction route. The current map has five buildings, 16 chests, 10 lockers and one landing pad.
