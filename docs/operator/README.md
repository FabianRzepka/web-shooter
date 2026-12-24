# Player model references

> **Temporary folder.** Fabian keeps it while the player is being refined, so another agent can take over. After Fabian accepts the player and before the branch is merged, delete `docs/operator/` and its link in the [task index](../README.md). [Migration history](../MIGRATION_HISTORY.md) keeps the lasting record.

## Start here: verify before and after

Every new agent checks the player with its own renders first. Do not rely on this file, on an earlier report or on another agent's pictures.

1. Run `git log --oneline -8` and `git status --short`. Read the newest commits that touch the player. Someone may have continued since this file was written.
2. Start `npm run dev`. **Before editing**, run `npm run review:operator -- before`. It captures idle, rifle aim, pistol aim, sprint and vest poses from six sides, in clay and in color, under `assets/.cache/operators/review/`.
3. Compare the captures with the [reference](referencja-modelu-v2.png) and write down what you see yourself. Confirm that a reported problem still exists before fixing it.
4. Make one change at a time. Then run `npm run review:operator -- after` and inspect every `compare-*.png`. The camera, light and poses match, so any difference comes from the edit.
5. Look at what the sheets do not cover: hand close-ups from both sides and below, reloads, crouching, healing, all vests and packs, and the real third-person camera. The player is seen from behind and above, so judge the outline of the back there: aiming, and aiming while walking left, right and backwards. Views from the side hide its defects.
6. Run the checks under [Handoff checks](#handoff-checks). Report remaining defects to Fabian. Keep the sheets for your own check.

Set `CHROME_PATH` if Chrome is not installed and `RAID_URL` if the server uses another port. To compare with an older commit, check it out with `git worktree add`, serve it on another port and take the `before` captures from there.

## Current state (2026-12-24)

Work happens on `claude/project-thread-4aznun`. Fabian accepted the bare model of `a2e3ce0`. The equipment, the camera and free look await his review.

| Step | Commit | Result |
|---|---|---|
| Silhouette and grips | `0cf7a4c`, `fc1eab6` | Wider shoulders, one skinned trouser mesh, one fitted glove per weapon and grip |
| Second agent | `46fdb07` | Rifle elbow opened while aiming, fuller sleeve cap and hands, back folds, slimmer lower upper arm |
| Upper arm | `098f084` | Deltoid wider than the elbow in profile, creases fanning out of the bent elbow, trigger elbow clear of the ribs at rest |
| Pose, head and vests | `8d93b05` | Rifle across the chest at rest, head ahead of the neck, straighter back while aiming, shorter empty hands, vests and pack straps fitted to the jacket |
| Bare model after two GLB references | `3e2b4e8` | New head, jacket and plain trousers. Jacket and sleeves are one mesh on 15 bones (16 since the waist bone). Armed poses retuned, elbows off the body |
| Fixes after Fabian's test | `448a950` | Shoulder shape for raised arms, balaclava inside the collar, even running, straight support hand, lower pistol, bandage on the sleeve, empty loading picture |
| Back line while aiming | `a2e3ce0` | The arm no longer drags the side of the jacket, a waist bone keeps the girth in a twist, fuller shape under the raised arm, gun closer to the middle, support hand further forward with new fingers |
| Equipment and camera | `5d65d68` | New vests and harness skinned to the jacket, slimmer packs, collar fixed after a respawn, nearer camera with a setting for the field of view, free look in a sprint |
| Turn into the aim | `e7879a5`, `62b1036` | Hips and chest turn together while aiming and the shoulders stay in place, head upright, crook of the elbow closed, higher and lighter vests with a square front, tier 3 with a collar and a groin panel, free look in every stance |
| Rigid head, lean, arms in a run | `81c9fbe` | Head keeps its shape in every animation, weight on the front foot while aiming, butt at the shoulder, shorter panel moved by contact only, lower rear of the K-2 and K-3 helmets, elbows driving in turns while running |
| Upright aim | `4e5e52d` | Half of the lean, a clearer turn, firing shoulder drawn back, aiming camera nearer and further to the side. Fabian likes it |
| Lighter bots | the commit after `4e5e52d` | Bots wear a lighter copy of the player's jacket, trousers, boots, gloves and balaclava and the player's vests, helmets and packs with fewer details. Muted uniforms, team color on armbands and patches. Poses, hitboxes and draw calls unchanged or lower |

Open points:

- Fabian's review of the equipment, free look and the bots.
- `body`, `head`, `hold` and the forearms carry fixed non-uniform scales that define the proportions. The jacket and the gloves compensate them through `metres` in [grasp.js](../../src/grasp.js).
- GPU frame time was never measured on real hardware. The bare player has 41,721 triangles in 10 draws. Boots (4,068 each) and the face (4,256) are the densest parts left.

## Where to change what

| Part | Place |
|---|---|
| Jacket, sleeves, cuffs, folds | `chest` in [operator.blend](../../assets/source/operator/operator.blend). Paint `Yoke` and `Arm` and fit `Raise` again after changes near the armpit. |
| Bones of the arm and how the elbow and upper arm share them | `sleeveBones` and `sleeveShares` in [tailoring.js](../../src/tailoring.js) |
| Elbow height for each stance and weapon | `rifleElbows` and `pistolElbows` in [hero.js](../../src/hero.js) |
| Limit of the wrist for each grip | `wristLimits` in [grasp.js](../../src/grasp.js) |
| Shoulder of a raised arm | `Raise` in the blend file, `raisedShapes` in [waist.js](../../src/waist.js), `raisedArm` in [tailoring.js](../../src/tailoring.js) |
| Girth of the jacket when hips and chest twist | `Waist` in [waist.js](../../src/waist.js), `hipTurn` in `animate` |
| Balaclava against the collar. Only its three lowest rings may bend | `neckJoint` in [hero.js](../../src/hero.js), `collarRim` in [waist.js](../../src/waist.js) |
| Height of the hips while walking and running | `sink`, `hipSink` and `bounce` in `animate` |
| Bandage, medkit and plates | [fieldCare.js](../../src/fieldCare.js) |
| Elbow direction, gun position, torso turn, head | `animate` in [hero.js](../../src/hero.js). Guard player changes with `isBot`. |
| Lowered rifle and pistol, at rest and standing | `eased` in `animate`: `carryPosition`, `carryAngles` and the `rest` rows of the elbow tables |
| Lean into the gun and weight on the front foot | `into` in `animate`, before the bladed turn, and the last term of `pelvis.position.z` |
| Place of the butt at the shoulder | `translateX` and `translateZ` after the bladed turn in `animate` |
| Arms and gun in a run | `haul` in `animate` moves the gun and the elbows, `carry` in `chest.rotation` adds the turn of the shoulders |
| Turn of the body while aiming | `bladed` (hips), `planted` (feet) and `turned` (chest) in `animate`. `reach` lets the player's shoulder roll forward by 2 cm at most. |
| Groin panel of the heavy vest | `Apron` in [waist.js](../../src/waist.js) |
| Arm length | `armReach` with a weapon, `freeReach` for empty hands. `reach` never stretches the player's bones. |
| Vests and pack straps | `Player` collections in [equipment](../../assets/source/equipment). `wearOver`, `plates` and `straps` in [waist.js](../../src/waist.js) skin them to the jacket. After a change to the jacket, fit them again. |
| Distance of the gun from a worn vest | `plated` in [hero.js](../../src/hero.js) |
| Camera distance, field of view, free look | [view.js](../../src/view.js), `cameraStep` in [game.js](../../src/game.js) |
| Head in free look | `gaze` in `animate` |
| Hand shape and choice of grip | `hand_*` parts in the blend file and [grasp.js](../../src/grasp.js). `ahead` there sets how far forward the support hand holds each gun. |
| Skeleton of the jacket, trousers, knees, jacket under a vest | [waist.js](../../src/waist.js) |

After editing the blend file run `npm run assets:operator`. Keep the source, manifest and GLB in one commit. A reshaped weapon needs new hands.

## Decisions by Fabian

- Balaclava only. The cap with a scarf was rejected. No hood, wrist watch, decorative jacket lines or strap between holster and belt.
- Stylized realism, about 70/30. No higher texture resolution or polygon count.
- Tall black laced boots, thin belt, plain trousers without pockets, knee pads or a holster. Leave the folds in the crotch and on the jacket alone.
- At rest the rifle hangs diagonally across the chest with the muzzle down, the trigger elbow wide and the support elbow back. The feet stand apart with the toes out.
- Elbows stand 20 to 30 degrees off the body in every armed stance. Arms stay bent and the gun close while walking and running.
- The head must not drift sideways while aiming, and the collar touches the balaclava.
- Tell Fabian before changing the scale of a weapon.
- The support hand lies straight on the handguard, well forward and in line with the forearm. A pistol is held low with bent arms.
- While aiming the back keeps the full outline it has when standing, also in sidesteps. The gun sits close to the body.
- A standing player faces almost forward, so both arms show from behind.
- The loading screen shows the depot without the player. The menu keeps the player.
- Fabian checks motion in the test build. Give him only the test `index.html`: no films and no before and after sheets.
- Vests sit close to the body and are curved in profile. The hem stays clear of the belt, the front ends level between two wide straps. Tier 3 has a high collar and a groin panel. Helmets of tier 2 and 3 reach low at the back, like a high-cut combat helmet and not like a bicycle helmet. Shape from Fabian's pictures, own details, few triangles.
- The camera is closer than before, like in PUBG and Fortnite, and the zoom while aiming is stronger. While aiming it stands to the side, so that the turned body and the gun show. Do not add zoom, it changes the gameplay. Free look works in every stance while left Alt is held.
- While aiming: support elbow wide, rifle away from the body, the back upright, the whole body clearly turned (about 35 degrees) and the head upright. It must look turned, not hunched. The shoulders and the collar must not move ahead of the trunk. The neck must not look longer than at rest from the game camera. The weight rests on the front foot. A lean of more than about 6 degrees reads as a hunch from behind.
- The head is rigid. It must never deform, neither while aiming nor in another animation.
- The stock rests at the shoulder and does not sink into the body.
- The groin panel is short and stiff and moves only when a thigh touches it.
- In a run the elbows and the gun move with the shoulders, in turns, not sideways together.
- The arm must read as part of the body: full at the shoulder, slimmer at the elbow, apart from the ribs.
- Hitboxes, damage and animation timing stay unchanged, for bots too. Bots follow the look of the player with fewer details and a subtle team color.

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
- [Third-person aim](celowanie-tpp.png) guides the pose. Lean slightly forward, relax the shoulders and keep the head close to the stock with minimal sideways tilt. Check the neck and collar from the gameplay camera. Preserve HUD, aiming behavior, hitboxes and animation timing.

## Weapon grip review

[Close-up 1](grip-before-1.png) and [close-up 2](grip-before-2.png) show the reported problems. Check each weapon and foregrip with [the current grip code](../../src/grasp.js) and the [Blender workflow](../BLENDER.md). Fit the palm and opposing thumb to the grip. Bend each finger at its joints with varied lengths, thicknesses and curvature. Check spacing, contact, clipping and the transition from forearm through wrist to glove. Moving the whole hand alone cannot correct finger contact.

## Visual acceptance

Match character height, perspective, lighting and camera between captures. Inspect the silhouette without gear or textures first, then restore the loadout. Compare front, side, rear and three-quarter views in A-pose, idle and aim. Check aiming from the actual third-person camera and inspect both hands from either side and below during idle and aim. Check movement and reload transitions for clipping. Share matched before/after views and list remaining defects. Keep the existing texture and geometry budgets unless measurements justify a change.
