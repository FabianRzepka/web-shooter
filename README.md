# Outpost 07 • Playtest 0.4

Open `dist/index.html` in a desktop browser with WebGL 2. The bundled game works offline and needs no server. Choose **Start raid** or use **Debug** to inspect the models first.

## Your first raid

Follow the green marker and stay on the landing pad for four seconds before the eight-minute timer expires. The gold chest on the right near spawn contains a full outfit and several attachments. Open it with **E**, select **Take all**, then press **Tab** to continue. You can extract without loot.

A successful extraction converts valuables into credits stored locally when browser storage is available. You lose the current raid's loot if you fail or leave. Each new raid resets your gear. There is no persistent item stash yet.

| Input | Action |
| --- | --- |
| WASD, Shift | Move, sprint |
| Space or Q | Jump |
| C, V | Toggle crouch, switch camera shoulder |
| Mouse or arrows | Look around |
| Left and right mouse buttons | Fire, aim |
| 1, X | Select primary, swap between Spark AR and Ridge S1 |
| 2 | Select Kite P9 pistol |
| 3, 4 | Use medkit, use shield cell |
| R | Reload |
| E, Tab | Search a container, open or close inventory |
| Esc | Pause or leave the model viewer |

Mouse lock allows continuous rotation. If the browser blocks it, move the cursor to the edge of the window, use the arrows or open the game in its own tab. Settings include sensitivity, sound level, render scale and an FPS counter.

## Current balance

- Sprint uses 16 stamina per second while moving. Recovery starts after 0.95 seconds at 22 points per second. After exhaustion you need 30 points to sprint again. Jumping and starting a sprint end crouch.
- The rifle fires continuously while held. The pistol fires once per click. The single-shot sniper has a built-in 3.5× sight. It automatically reloads after each shot if reserve ammo is available. Click again to fire. All three are available from the start for this playtest.
- Bots roll a head hit on 22% of successful hits. A head hit has double base damage. The K-2 helmet reduces that damage by 60% before shields and loses 25 durability per head hit. Its last protected hit triggers an audible break and removes it. Moving a helmet between inventory and containers preserves its condition. A vest reduces body damage by 20%.
- A medkit restores up to 50 health. A cell restores up to 50 shield. Items are never consumed at full health or shield.

## Inventory

The inventory pauses the simulation. Click an item or drag it to its slot. Click worn gear to remove it. Right-click items to move them between pockets and the current container. Take all fills compatible empty equipment slots first. A backpack unlocks the second row of six slots without moving the panels. Empty the extra slots before removing the pack.

Use the three weapon tabs to inspect and select a weapon. The two primary options share hotkey 1. Hover over compatible attachments to compare stats. Drag either 3D preview to rotate it. Double-click to reset the angle.

## Debug viewer

Select **Debug** from the main menu. Preview changes are isolated from raid state.

- **Character** lets you toggle a helmet, vest and backpack, switch weapons and freeze any of nine animations.
- **Weapons** lets you inspect each model and its compatible attachments. Use **Preview sound** to compare variants. **Damage**, **Helmet break** and **Elimination** audition the other effects.
- Drag to rotate, scroll to zoom, right-drag to move vertically. **Reset view** restores the camera. The counters cover the whole preview scene, including the display platform.
- The fully equipped character preview with the standard rifle measured 16,482 triangles and 27 draw calls in the test browser. These are geometry counters, not a frame-rate benchmark.

## Development

Use Node.js 22 or 24 and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. Reload after editing. Only the development server exposes `window.debugGame` for testing. Run `npm test` for the rules, motion and synthesized audio tests.

Run `npm run build` and deploy `dist/` to any static host. The generated HTML embeds Three.js, Barlow fonts, licenses, styles and game code. Edit `src/index.html` instead of the generated file.

- `src/game.js` handles simulation, input, camera, bots and game states.
- `src/rules.js` contains equipment, loot, stamina, damage and extraction rules.
- `src/hero.js`, `src/models.js`, `src/art.js` and `src/world.js` generate and animate the 3D scene.
- `src/movement.js` handles jumps, stance and camera impulses.
- `src/sound.js` generates audio clips and mixes them with Web Audio.
- `src/lobby.js`, `src/inspect.js`, `src/inventory.js`, `src/hud.js`, `src/index.html` and `src/style.css` provide the interface.

## Proposed roadmap

1. **0.5 • Controls and performance.** Tune movement, animations, audio and camera collisions based on feedback. Save key bindings and settings. Compare frame times on a fixed route with eight bots at different render scales.
2. **0.6 • Stash and loadouts.** Keep extracted gear, choose equipment before a raid and save presets. Test full inventories and interrupted saves.
3. **0.7 • Map and AI.** Improve navigation through buildings, vary loot by location and add another extraction route. The current map has five buildings, 12 chests, 10 lockers and one landing pad.
4. **Later.** Evaluate multiplayer after testing the solo loop. Shared raids would require server-side validation and a different inventory pause model.
