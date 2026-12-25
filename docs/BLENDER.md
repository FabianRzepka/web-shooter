# Blender workflow and migration status

[Task index](README.md) · [Agent guide](AGENT_GUIDE.md) · [Migration history](MIGRATION_HISTORY.md) · [Combat balance](BALANCE.md) · [Economy](ECONOMY.md)

**Stages 0–5 are complete.** The game loads weapon, equipment, scenery and operator geometry from GLBs. Preserve the player's appearance. Existing models can be maintained without new reference photos. Fabian chose to keep animation in code. The original plan skipped number 6. Only the optional work below remains.

## Edit and export

Start with `git status --short`. Use the [project setup](../README.md#development), Blender 5.3.1 and local Chrome for thumbnails and browser tests. Set `BLENDER` to the executable if needed. Run commands from the repository root. Existing GLBs and images are sufficient for normal builds and offline play.

| Change | Source | Contract | Export |
|---|---|---|---|
| Weapons | [Individual files](../assets/source/weapons/) | [Weapon manifest](../assets/manifest.json) | `npm run assets:build` |
| Equipment and scenery | [Equipment](../assets/source/equipment/) and [environment](../assets/source/environment/) | [Prop manifest](../assets/props-manifest.json) | `npm run assets:props` |
| Player and bots | [operator.blend](../assets/source/operator/operator.blend) | [Operator manifest](../assets/operator-manifest.json) | `npm run assets:operator` |
| Inventory and HUD | [Thumbnail exporter](../scripts/thumbs.mjs) and [Eevee renderer](../scripts/thumbs.py) | [Atlas](../assets/build/thumbnails/atlas.json) and [HUD layers](../assets/build/thumbnails/hud.json) | `npm run assets:thumbs` after model export |

`npm run assets:watch` watches all model families alongside Vite. Run thumbnail generation separately. The [build script](../scripts/assets.mjs) validates temporary exports before replacing the corresponding GLB. On failure inspect the source and manifest. Change expected counts only for a deliberate topology change. Keep source, manifest and [generated files](../assets/build/) together. Nothing in `assets/.cache/` is needed to resume.

## Weapons

Edit Spark AR, Kite P9, SRR-200 (`ridge.blend`, formerly Ridge S1), Ember K7 and Honey Badger in their individual files. The original `Outpost.blend` is available in Git history. Keep `src/props.json` for mesh comparisons. Recreating current weapons from them would discard redesigns.

- Preserve variant IDs, metre units, the manifest root and identity transforms on `Body` and `Magazine`. Check exported game axes (+Y up, −Z forward). Preserve local sockets for the muzzle, optic, grip, hands and magazine. Check positions against the manifest and [runtime](../src/models.js) to avoid applying offsets twice.
- Keep `Tint` and the `_paint` point attribute. Values 0–4 mean unpainted, stock or pistol grip, handguard or pistol frame, receiver or slide, and magazine respectively. Preserve custom normals and `cull_hidden` where present. The exporter writes `_normal8` for shading.
- Instances share geometry and keep independent magazines, skins and attachments. Test reloads, sights, grips, muzzle effects and custom finishes. For new weapons also check [combat](BALANCE.md), [shop and saves](ECONOMY.md) and both image sets.
- `npm run assets:compare` checks packed triangle counts for every model. Only unchanged models are compared to historical geometry, normals, colors and masks. Review those visually.

## Equipment, scenery and detail

The lids of the Field pack (`Player_Patch`) and the Military pack (`Player_Badge`) carry an empty flat field for the patch of the player. Keep it clear and update `packFields` in [patches.js](../src/patches.js) when it moves.

Show overlapping `Player` and `Bot` collections separately. Check all three helmet tiers, three vests and three packs (Scout, Field and Military). The harness is player-only. The player's vests and harness are modelled on the resting jacket and skinned to its skeleton at load: `wearOver` in [waist.js](../src/waist.js) gives every point the bones of the cloth under it. Keep them a few millimetres off the jacket, and check aiming, a sidestep with the gun up and a sprint after a change to either. Everything of a vest below 0.1 m hangs on the bone of the groin panel, so other parts must end above it. The `Bot` version of a kit is the player's model with fewer triangles and the same colors. It hangs rigidly on the chest or head of the bot. After a change to a `Player` collection reduce it again. Raise vests and packs by up to 0.037 m between 0.1 and 0.36 m because the trunk of the bots is longer, and keep a vest about 5 mm off their jacket. Preserve root identity, local origins in metres, Principled BSDF base colors and `role` (Part, Bevel or Lens), `finish`, `tint` and `order`. [Outfit code](../src/outfit.js) handles K-3 markings and visor materials.

Scenery includes `crate`, `medical`, `locker`, `armory`, `humvee`, `safe`, `woodCrate` and `shippingContainer`. Most use `Model`. Keep the safe's `Frame` and `Door` separate. JavaScript controls the hinge, lamp, gold, loot, collisions and interaction. Check [prop loading](../src/assets/props.js) and test opening and searching the safe.

The [freight kit](../assets/source/environment/freight.blend) contains seven overlapping collections. Show one at a time. Sealed and Through are 8 × 3 × 2.8 m at unit scale, Gangway has its origin on the walking surface, and Flight has 16 risers. The Sandbags module has a six-course crouch shelter and a four-course firing rest. Scale the width along local X while preserving their 2:1 split. Hall and Canopy are separate so daylight reaches the floor. Their size `W` × `D` in [freight.py](../scripts/freight.py) must match `arenaWidth` × `arenaDepth` in [tdm.js](../src/tdm.js), 52 × 64 m. Use `npm run assets:props` after edits. [freight.py](../scripts/freight.py) recreates the kit and manifest entry from scratch and overwrites manual edits.

The [assembled hall](../assets/source/environment/freight-hall.blend) is an editable overview with the ceiling hidden. Run Blender in background mode with `--factory-startup -P scripts/freight-hall.py` to refresh it from the kit, existing woodCrate and [TDM layout](../src/tdm.js). Changes to this overview do not propagate back into gameplay. Keep [collision footprints and raid placements](../src/freight.js) aligned with the modules. Run `node --test test/tdm.test.js` and `node scripts/sector-check.mjs` after changing placements.

[LOD selection](../src/detail.js) uses camera distance and zoom. At normal zoom detail drops at 25 and 39 m and returns at 34 and 21 m on approach. Static batches account for radius. [Scenery rendering](../src/art.js) changes shared draw ranges. Small details disappear first, then boxes replace larger bevelled shapes. Dynamic meshes reuse attributes with reduced indices. Preserve joint identity and, on the bodies of the bots, the separate colors of belt, boots and armbands during simplification. Keep the player and menu previews at full detail. Verify zoom restores bot bodies, gear and weapons.

## Operator

1. Show either `Player` or `Bot` at the shared origin. Bot starts hidden. Arms are neutral. `operator-reference.blend` is archival.
2. Work in Edit Mode. Keep local origins, scales, `part`, `Tint` point colors and `Print` masks. Preserve `GameNormal` for original shading. Remove it only on a reshaped segment whose normals Blender should regenerate.
3. Preserve the balaclava order (17 rings of 48 vertices). Keep arm and hip pivots intact. [Character code](../src/hero.js) owns clothing fit, collar and arm bones, waist weights, IK, action timing and falls. Keep hitboxes and gameplay independent of visual changes. The player's `chest` holds the whole jacket with both sleeves, their patch fields and the lining of the cuffs as one mesh. Its `Yoke` and `Arm` point attributes store the shares of the shoulder and the arm. They come from Blender's automatic (heat) weights, reduced on the side of the trunk so that a raised arm does not drag it along, are exported as `_YOKE` and `_ARM`, and must be painted again after new geometry around the armpit. `Raise` and `RaiseNormal` store a second shape of both shoulders in metres: how far each point of the resting jacket moves, and how its normal turns, when the arm is raised in front. They were fitted to the aiming poses with delta mush and exported as `_RAISE` and `_RAISE_NORMAL`. Fit them again after new geometry, weights or arm poses, and keep the patch fields still. [waist.js](../src/waist.js) turns them into one blend shape per side. [tailoring.js](../src/tailoring.js) splits the arm share along the sleeve at load, and the `arm` property gives it the shoulder, elbow and wrist of the modelled right arm in metres. The `patch` property describes the patch field: position, normal, up direction and curvature. `Shade` stores the baked folds and `Leg` the side of the trousers. The `hand_*` parts are gloves modelled in weapon units around the real grips and placed by [grasp.js](../src/grasp.js): `trigger` and `guard` end in the weapon index, `cup` supports the pistol, `wrap` holds a foregrip, `mag0` and `mag1` hold magazines, `open` and `fist` are free hands along the forearm. Their `wrist`, `along` and `side` properties give the point where the glove bends, the direction of the modelled forearm and the modelled hand. Update them when a hand moves. A weapon whose grip or handguard changes shape needs new hands, and a new weapon falls back to those of the Spark. The player's `pelvis` holds the plain trousers with the belt down to the boots in pelvis space, modelled on straight legs. `bindSeat` in [waist.js](../src/waist.js) derives the knee weights from position.
4. The [exporter](../scripts/export-operator.py), [packer](../scripts/pack-operator.mjs) and [loader](../src/assets/operator.js) preserve local mesh data and index order. Bots share geometry across independent skeletons. Their body is the single object `Bot.body.geometry`, a lighter copy of the player's clothes, boots, gloves and balaclava with a longer trunk. Its 13 vertex groups are named after the joints, up to four per point, and are exported as `_JOINTS` and `_WEIGHTS` with the main joint first. The `rest` property stores position, rotation and scale of every joint in the modelled pose. The twist between hips and chest must stay below 0.16 m, otherwise the jacket cuts through a rigid vest. [Character code](../src/hero.js) dyes jacket, trousers, armbands and patches per team by their base colors. Gear and weapons hide independently.
5. Compare against the [32 rig transforms](../assets/operator-rig.json). Inspect failures before updating anything. Reserve `npm run test:operator -- --snapshot --record-rig` for intentional rig changes. Inspect captures under `assets/.cache/operators/`. For appearance changes run `npm run review:operator -- before` first and `-- after` later, then inspect the matched sheets in `review/`.

## Inventory and HUD

Regenerate after model, color, item, socket, attachment or compatibility edits. The exporter gathers full-detail meshes including procedural items, renders transparent orthographic images in Eevee and encodes WebP in Chrome. Keep the complete [image set and JSON](../assets/build/thumbnails/) together.

- Inventory uses a shared atlas for base items, stacks and worn equipment. [Custom previews](../src/thumbnails.js) are cached on demand for modified weapons and skins in the inventory and shop.
- HUD uses five white base images, two empty-slot outlines and aligned cyan attachment layers. Check mounting and removing parts without switching weapons. Verify empty slots, changing weapons and offline decoding. HUD icons use images throughout.

## Verification

Run `npm run assets:validate`, `npm test` and `npm run build`. Start `npm run dev` and use a second terminal for the relevant checks below. Set `RAID_URL` if the server address changes.

```text
npm run test:operator -- --extended
node scripts/check-detail.mjs
node scripts/sector-check.mjs
npm run test:browser -- --no-previews
node scripts/raid-bench.mjs --extended
```

Check the standalone `offline/index.html` offline. Cover ADS, crouch, sprint, reload, falls and recovery, patrol and team colors, TDM, extraction, inventory and HUD. Compare identical hardware, resolution, scene and settings. For extended benchmarks run three times with 45 warm-up frames and 300 samples per view. Record median, P95, draw calls, triangles, HTML size and any unmeasured costs in [migration history](MIGRATION_HISTORY.md). Keep this page current.

## Optional work

**7. Animation clips remain deferred.** If resumed, prototype one lower-body loop on the existing rig. Layer procedural upper-body aiming and IK separately. Align foot contacts before blending by speed. Drive clip time from `advanceGait` phase and distance without advancing a second clock. Migrate each movement or action separately. Keep landing procedural. Synchronize magazine removal, insertion, `latchTime` and ammo updates to the game clock. Test interrupted actions and low frame rates.

**8. Bot animation frequency requires CPU evidence.** Profile the existing 55 × zoom limit on target hardware first. If warranted, advance phase each frame and throttle only pose calculations using projected height and current FOV. Keep scoped targets fully animated through 100 m and refresh returning targets before drawing. Compare 30, 60 and 100 m with and without optics. Check shadows and ragdoll transitions. Revert if motion stutters.
