# Player model references

> **Temporary folder.** Fabian keeps it while the player is being refined, so another agent can take over. After Fabian accepts the player and before the branch is merged, delete `docs/operator/` and its link in the [task index](../README.md). [Migration history](../MIGRATION_HISTORY.md) keeps the lasting record.

## Start here: verify before and after

Every new agent checks the player with its own renders first. Do not rely on this file, on an earlier report or on another agent's pictures.

1. Run `git log --oneline -8` and `git status --short`. Read the newest commits that touch the player. Someone may have continued since this file was written.
2. Start `npm run dev`. **Before editing**, run `npm run review:operator -- before`. It captures idle, rifle aim, pistol aim, sprint and vest poses from six sides, in clay and in color, under `assets/.cache/operators/review/`.
3. Compare the captures with the [reference](referencja-modelu-v2.png) and write down what you see yourself. Confirm that a reported problem still exists before fixing it.
4. Make one change at a time. Then run `npm run review:operator -- after` and inspect every `compare-*.png`. The camera, light and poses match, so any difference comes from the edit.
5. Look at what the sheets do not cover: hand close-ups from both sides and below, reloads, crouching, healing, all vests and packs, and the real third-person camera.
6. Run the checks under [Handoff checks](#handoff-checks). Report remaining defects and show Fabian the before and after sheets next to the reference.

Set `CHROME_PATH` if Chrome is not installed and `RAID_URL` if the server uses another port. To compare with an older commit, check it out with `git worktree add`, serve it on another port and take the `before` captures from there.

## Current state (2026-12-23)

Work happens on `claude/project-thread-4aznun`. Fabian has not accepted the player yet.

| Step | Commit | Result |
|---|---|---|
| Silhouette and grips | `0cf7a4c`, `fc1eab6` | Wider shoulders, one skinned trouser mesh, one fitted glove per weapon and grip |
| Second agent | `46fdb07` | Rifle elbow opened while aiming, fuller sleeve cap and hands, back folds, slimmer lower upper arm |
| Upper arm | `098f084` | Deltoid wider than the elbow in profile, creases fanning out of the bent elbow, trigger elbow clear of the ribs at rest |
| Pose, head and vests | The commit that adds this row | Rifle across the chest at rest, head ahead of the neck, straighter back while aiming, shorter empty hands, vests and pack straps fitted to the jacket |

Open points:

- Fabian's review of the pose at rest, the aim, the head and the vests.
- The armhole seam follows the reference, although Fabian once asked for fewer lines on the jacket. Ask before removing it.
- Wrist bends with the Spark: support 44 and trigger 19 degrees at rest, 21 and 51 while aiming. A vertical foregrip bends the support wrist about 61 degrees at rest. The highest bends remain with the pistol at a sprint, about 70 degrees.
- `body`, `head`, `hold` and the forearms carry fixed non-uniform scales that define the proportions. Setting them to 1 would widen the player by a third. Remove them only by rebuilding the meshes at final size.
- The loading picture still shows the previous player. Inventory thumbnails still show the thicker vests. Run `npm run assets:loading` and regenerate the thumbnails once the look is accepted.
- GPU frame time was never measured on real hardware. The player has 53,852 triangles in 16 draws bare and 89,934 in 20 with kit. Do not exceed that.

## Where to change what

| Part | Place |
|---|---|
| Sleeve thickness, cuff, authored creases | `sleeve` in [operator.blend](../../assets/source/operator/operator.blend), 32 vertices per ring |
| Shoulder cap between jacket and sleeve | `armholeCurve` in [tailoring.js](../../src/tailoring.js) |
| Creases and point of the bent elbow | `elbowFold` and `sleeveMesh` in [tailoring.js](../../src/tailoring.js) |
| Elbow direction, gun position, torso turn, head | `animate` in [hero.js](../../src/hero.js). Guard player changes with `isBot`. |
| Rifle pose at rest | `slung` in `animate`: `carryPosition`, `carryAngles` and the elbow terms that use `slung` |
| Straight back while aiming | `open` in `animate`, before the bladed turn |
| Arm length | `armReach` with a weapon, `freeReach` for empty hands. `reach` never stretches the player's bones. |
| Vests and pack straps | `Player` collections in [equipment](../../assets/source/equipment). The shoulder bands follow the jacket. After a change to the jacket, fit them again. |
| Hand shape and choice of grip | `hand_*` parts in the blend file and [grasp.js](../../src/grasp.js) |
| Trousers, kneecap bones, jacket under a vest | [waist.js](../../src/waist.js) |

After editing the blend file run `npm run assets:operator`. Keep the source, manifest and GLB in one commit. A reshaped weapon needs new hands.

## Decisions by Fabian

- Balaclava only. The cap with a scarf was rejected. No hood, wrist watch, decorative jacket lines or strap between holster and belt.
- Stylized realism, about 70/30. No higher texture resolution or polygon count.
- Tall black laced boots, thin belt, one plain cargo pocket and a thigh holster close to the leg.
- At rest the rifle hangs diagonally across the chest with the muzzle down, the trigger elbow wide and the support elbow back. The feet stand apart with the toes out.
- Vests sit close to the body.
- While aiming: support elbow wide, rifle away from the body, torso turned about 35 degrees and the head lowered to the gun.
- The arm must read as part of the body: full at the shoulder, slimmer at the elbow, apart from the ribs.
- Bots, hitboxes, damage and animation timing stay unchanged.

## Handoff checks

```
npm test
npm run assets:validate
npm run test:operator
npm run build
npm run build:offline
```

Update the state above and [Migration history](../MIGRATION_HISTORY.md) with each finished round.

## Reference targets

Use these targets from “Doprecyzuj poprawki postaci” when reviewing the player. The [branch history](../MIGRATION_HISTORY.md) already records changes to the shoulders, trousers and weapon grips through fc1eab6. Compare the current model first. The original estimates of 4–6% wider shoulders and 10–15% less calf fabric applied to the [earlier comparison](comparison.png). Do not apply those percentages again by default.

## Visual targets

- [Full body, version 2](referencja-modelu-v2.png) supersedes the first, more realistic concept. Keep the game's soft shading, simplified anatomy, texture quality and materials. Look for an athletic silhouette, a readable skull and jaw under the balaclava, distinct elbows and tapered forearms. Keep equipment, patches, colors and customization independent of the base body.
- [Shoulders and back](barki.png) take precedence for the upper body. Aim for a gentle shoulder slope, set-in sleeves and a continuous neck, shoulder blade and armpit contour. Avoid spherical shoulders, hollow armpits and abrupt sleeve seams. Taper the chest subtly toward the waist.
- [Trousers](spodnie.png) supersede earlier advice to narrow the thighs. Keep upper thigh volume and regular-fit ease, taper toward the knee and use a few folds behind the knee and above the boot. Avoid inflated calves and repeated rings.
- [Third-person aim](celowanie-tpp.png) guides the pose. Lean slightly forward, relax the shoulders and keep the head close to the stock with minimal sideways tilt. Check the neck and collar from the gameplay camera. Preserve camera settings, HUD, aiming behavior, hitboxes and animation timing.

## Weapon grip review

[Close-up 1](grip-before-1.png) and [close-up 2](grip-before-2.png) show the reported problems. Check each weapon and foregrip with [the current grip code](../../src/grasp.js) and the [Blender workflow](../BLENDER.md). Fit the palm and opposing thumb to the grip. Bend each finger at its joints with varied lengths, thicknesses and curvature. Check spacing, contact, clipping and the transition from forearm through wrist to glove. Moving the whole hand alone cannot correct finger contact.

## Visual acceptance

Match character height, perspective, lighting and camera between captures. Inspect the silhouette without gear or textures first, then restore the loadout. Compare front, side, rear and three-quarter views in A-pose, idle and aim. Check aiming from the actual third-person camera and inspect both hands from either side and below during idle and aim. Check movement and reload transitions for clipping. Share matched before/after views and list remaining defects. Keep the existing texture and geometry budgets unless measurements justify a change.
