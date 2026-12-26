# Blender migration history

[Current workflow and next steps](BLENDER.md) · [Task index](README.md) · [Agent guide](AGENT_GUIDE.md)

These are historical results from separate builds. Use the current manifests for production counts. Arrows and paired values show before and after within a stage. Spaces group thousands. Raid views appear in spawn, crossroads, south order. Patrol visibility varies. Unless stated otherwise, GPU memory, texture residency and scoped P95 were unmeasured.

## 0. Baseline

The pilot used Node 22.16.0 and Blender 5.3.1. The legacy lookup and import scripts recovered Spark from the original scene. All 120 tests passed before and after export. HTML was 7 135 860 B. The initial Chrome run at 960 × 600 collected only 14 frames per view.

| View | Draw calls | Triangles | Median frame (ms) | 240 steps (ms) |
|---|---:|---:|---:|---:|
| spawn | 388 | 657 478 | 14 | 15 |
| crossroads | 228 | 477 772 | 7 | 16 |
| south | 117 | 341 924 | 7 | 14 |

Initial triangle estimates per optimized instance were planning targets. Visual parity took priority during the pilot.

| Part | LOD0 | LOD1 | LOD2 |
|---|---:|---:|---:|
| Operator | 15 000 | 7 500 | 2 500 |
| Equipment | 6 000 | 3 000 | 800 |
| Weapon with attachments | 12 000 | 4 000 | 800 |
| Total | 33 000 | 14 500 | 4 100 |

## 1. Spark AR pilot

Spark retained 13 030 body and 860 magazine triangles. Geometry tolerance was 0.00002 m. Image differences covered 294–309 pixels with no mean RGB difference above 10. The early Meshopt experiment displaced vertices and was rejected. Embedded size went from 1 002 800 to 148 109 and then 197 480 B as packing evolved. HTML reached 6 975 184 and then 6 987 337 B. All 132 tests passed.

Three extended runs per version used 45 warm-up frames and 300 samples per view. Median frame time was 7 ms throughout. P95 reached 14 ms once at spawn after integration and otherwise stayed at 7 ms.

| View | Median draw calls | Median triangles |
|---|---:|---:|
| spawn | 367 / 367 | 633 058 / 633 142 |
| crossroads | 210 / 186 | 451 692 / 432 898 |
| south | 135 / 160 | 362 154 / 403 962 |

## 2. Four original weapons

The first four GLBs totaled 51 972 triangles. Lossless packing and `_normal8` retained shading. This snapshot predates redesigns and Honey Badger.

| Model | Body triangles | Magazine triangles | Embedded GLB after gzip and base64 |
|---|---:|---:|---:|
| [Spark AR](../assets/source/weapons/spark.blend) | 13 030 | 860 | 213 416 B |
| [Kite P9](../assets/source/weapons/kite.blend) | 3 774 | 60 | 60 948 B |
| [Ridge S1](../assets/source/weapons/ridge.blend) | 18 822 | 60 | 301 740 B |
| [Ember K7](../assets/source/weapons/ember.blend) | 12 126 | 3 240 | 258 008 B |

HTML reached 6 333 887 B. All 132 tests passed. Eight offline views differed by 2–377 pixels with no mean RGB difference above 10. An incremental export changed only Kite. An invalid manifest blocked publication. P95 was 7–8 ms. One south run took 29 ms for 240 simulation steps.

| View | Draw calls | Triangles | Median frame time | 240 simulation steps |
|---|---:|---:|---:|---:|
| spawn | 367 / 366 | 633 146 / 633 106 | 7 / 7 ms | 14 / 15 ms |
| crossroads | 215 / 225 | 450 440 / 479 044 | 7 / 7 ms | 16 / 15 ms |
| south | 177 / 117 | 431 134 / 341 452 | 7 / 7 ms | 17 / 14 ms |

## 3. Equipment, scenery and LOD

The first 15 props matched procedural colors with a maximum position error near 0.004 mm. The wooden crate and shipping container used TDM dimensions. The four weapon sources and exports retained their checksums during final LOD work. At that point Spark, Kite, Ridge and Ember had 5 124, 3 834, 18 882 and 4 262 triangles respectively.

Triangle counts at normal zoom follow. At 60 m, 3.5× zoom restored full detail for all eight items. The debug player with gear and no weapon had roughly 102 000 triangles.

| Bot equipment | 5 m | 30 m | 60 m |
|---|---:|---:|---:|
| Helmet K-1 | 728 | 596 | 400 |
| Helmet K-2 | 1 124 | 880 | 568 |
| Helmet K-3 with marking | 5 862 | 2 348 | 1 502 |
| Basic vest | 528 | 424 | 336 |
| Light vest | 692 | 636 | 388 |
| Heavy vest | 1 388 | 1 244 | 732 |
| Backpack scout | 3 300 | 2 708 | 1 308 |
| Backpack pack | 5 636 | 3 998 | 2 128 |

All 151 tests and 21 model validations passed. Browser checks included safe interaction, extraction and a TDM match with 15 bots, 4 vehicles, 12 crates and 18 containers. The 17 prop GLBs occupied 1 449 884 B embedded once each. Final LOD integration changed HTML from 7 165 832 to 7 169 873 B. Other weapon and TDM changes prevent comparison directly against stage 2.

Three extended runs per version at 960 × 600 produced the following medians. P95 was 7 ms except for a 14 ms south result.

| View | Draw calls | Triangles | Median frame time |
|---|---:|---:|---:|
| spawn | 394 / 365 | 586 458 / 559 034 | 7 / 7 ms |
| crossroads | 210 / 186 | 408 826 / 394 240 | 7 / 7 ms |
| south | 102 / 117 | 326 140 / 333 158 | 7 / 7 ms |

## 4. Inventory and original HUD

The 36-image atlas dropped from 312 310 B and 11.25 MiB RGBA at 256 px per cell to 207 412 B and 4.39 MiB at 160 px (1440 × 800). Five white images and two outlines used 44 432 B and 1.06 MiB decoded. These estimates count pixels only. HTML grew from 7 347 560 to 7 684 759 B. Atlas decoding began during equipment loading.

Chrome at 1440 × 900 opened each offline build on three fresh pages. Display time includes decoding and two frames. Some runs overlapped other tests. The empty stash displayed more slowly despite a faster click handler.

| Stash and loadout | Click handler | Display time | WebGL readbacks |
|---|---:|---:|---:|
| Empty stash and Kite | 46.5 → 32.3 ms | 56.5 → 64.2 ms | 1 → 0 |
| 20 items and Kite | 219.8 → 38.8 ms | 281.7 → 83.9 ms | 21 → 0 |

All 167 tests passed. Browser checks covered dragging, attachment menus, offline images and distinct cached previews for Spark Forest Grid, its suppressed variant and Ember with a light stock. Base Ember used the atlas. The Spark tooltip test adopted 18 / 15 / 12 damage without changing gameplay. One raid run recorded 387 / 165 / 100 calls and 555 258 / 370 875 / 315 647 triangles. Median and P95 were 7 ms without a control run.

## 5. Operator preparation

The reference scene preserved 32 local transforms within 0.00000069 after axis conversion. Blender validated 96 214 player and 9 932 bot triangles. [Indexing](../src/operatorBuffers.js) retained distinct normals, colors, masks and weights. The bare player PNG stayed identical. The test kit contained helmet, vest, pack and Spark AR.

| Visible at 5 m | Vertices | Attribute and index bytes | Draw calls | Triangles |
|---|---:|---:|---:|---:|
| Player | 276 660 → 56 125 | 14 363 460 → 3 497 720 | 17 | 96 326 |
| Player with kit | 383 658 → 98 211 | 18 960 804 → 5 536 940 | 23 | 135 208 |
| Bot | 29 940 → 6 994 | 1 273 380 → 354 256 | 14 | 9 980 |
| Bot with kit | 43 362 → 15 404 | 1 810 716 → 726 304 | 18 | 17 628 |

| Distance | Unequipped bot triangles | 15 equipped bots, triangles | Group draw calls |
|---|---:|---:|---:|
| 5 m | 9 980 → 9 980 | 264 420 → 264 420 | 270 |
| 30 m | 9 980 → 7 516 | 258 180 → 187 770 | 270 |
| 60 m | 6 802 → 5 490 | 195 810 → 121 935 | 270 |

Zoom at 3.5× restored all five weapons at 60 m. After 20 warm-up frames and 100 samples, bot P95 at 5 / 30 / 60 m was 7.1 / 7.6 / 7.9 ms in one baseline run and 7.1–13.4 / 7.0–13.8 / 7.0–13.8 ms across three later runs. Concurrent tests limited interpretation. Raid medians stayed at 7 ms across two baseline and three later runs. Spawn P95 rose to 8 ms twice. Other views stayed at 7 ms. The build passed 169 tests and measured 7 685 998 B.

## 5. Production operator and HUD attachments

The player matched all seven original PNG checksums across bare, equipped, ADS, crouch, reload, run and fall views. The equipped player retained 23 calls, 135 208 triangles and 5 536 940 visible buffer bytes.

Changes to the bot included face and neck coverings, headphones, long sleeves, gloves, pockets, knees and boots. Patrol and team colors remained intact. Skinning reduced calls from 14 to 2 bare and 18 to 6 equipped. At 5 m the equipped bot increased from 17 628 to 18 948 triangles and 726 304 to 976 312 visible buffer bytes. Shared buffers make per-bot multiplication unreliable for GPU memory estimates.

Chrome at 960 × 600 measured 15 stationary equipped bots over three extended runs. The 100 m rows cover only the new version. Zoom changed LOD selection with camera framing held fixed.

| Distance | Draw calls | Triangles | P95 frame time |
|---|---:|---:|---:|
| 5 m | 270 → 90 | 264 420 → 284 220 | 7.1 → 7.3 ms |
| 30 m | 270 → 90 | 187 770 → 202 530 | 7.1 → 7.3 ms |
| 60 m | 270 → 90 | 121 935 → 129 795 | 7.3 → 7.2 ms |
| 100 m | 90 | 129 795 | 7.3 ms |
| 100 m, 5× | 90 | 284 220 | 7.3 ms |

Draw calls fell 66.7% in the group. Frame times did not establish an FPS gain. One zoomed 100 m run reached 13.4 ms P95. The extended raid recorded 268 / 151 / 105 calls with 7 ms median and P95.

The operator GLB occupied 3 022 856 B, or 624 007 B after Meshopt and gzip before base64. The HUD update added 32 compatible weapon and attachment layers totaling 53 148 B. Combined HTML grew from 7 685 998 to 8 576 940 B. Three offline Chrome launches per build yielded median readiness of 4 992 → 3 531 ms, equipment preparation of 585 → 477 ms and operator creation of 1 243 → 416 ms. These timings cover complete loading steps.

All 169 tests passed alongside lossless validation of 28 parts, HUD, falls, recovery, TDM, LOD, browser and offline checks. An incorrect `Player_chest` count in a test copy blocked publication and left the previous GLB byte-identical.

## 2026-12-22 · Operator legs

Reshaped the trousers, knee guards and boots in the Blender source. The equipped player went from 135,208 to 111,472 triangles at 23 draws and from 5,536,940 to 4,787,396 visible buffer bytes. The equipped bot at 5 m went from 18,948 to 18,684 triangles at 6 draws. The GLB shrank from 3,022,856 to 2,384,044 bytes. Local offline builds measured 9,073,617 and 9,022,392 bytes during concurrent build work.

Chrome raid benchmark at 960 × 600, 45 warm-up frames and 300 samples per view. One baseline run measured 7 ms median and P95 in all views. Across three subsequent runs the median stayed at 7 ms. P95 was 7 ms except for one 14 ms spawn sample set. Median draw counts and triangles across runs were 270 and 609,527 at spawn, 143 and 469,528 at crossroads, and 105 and 419,911 facing south. Patrol visibility varies between runs. GPU time and total GPU memory were not measured.

## 2026-12-22 · Player refresh

Replaced the hooded sweatshirt with a plain single-color field jacket: stand collar, full zip and a square patch field on each sleeve. Added black lace-up boots, slimmer lower legs, knee pads centred on the joint with one strap at mid height, larger eyes, a narrower belt, one plain cargo pocket and a thigh holster that empties when the pistol is drawn.

The seat and both thighs are now one mesh in `pelvis`. `bindSeat` skins it to the pelvis and both hip joints, so the thighs no longer cut through the seat and back pockets while running. The player has no `leg0_hip` or `leg1_hip` part any more. Bots still do.

Player hands are separate flat-shaded meshes fixed to the weapon, and the arm IK follows their wrists. The relaxed pistol pose points forward with the elbows out. While aiming, the lower balaclava rings stay in the collar. The rig baseline changed only for the player's head and four arm transforms.

The player's head is 4% smaller and sits 0.028 lower than that of the bots, clear of the collar, over a visible neck. The torso tapers from the shoulders to a lower belt. The seat is fuller, and the lower trouser legs are loose and bloused over the boots.

The jacket and sleeves form one surface. The `jacket` torso is cut by a plane at each armhole, and the exporter writes that edge on the sleeve as `armhole` and `plane`. `armholeCurve` in [tailoring.js](../src/tailoring.js) starts every sleeve on the edge and shares its normals, so the shoulder line stays continuous in every pose. `squash` corrects cross-sections stretched by the body scale, `fitHand` keeps free hands as round as the sleeve.

Strafing was rebuilt. The hips turn into the course and each boot keeps its own lane, so the feet no longer collide. In the strafe test rig the largest slide of a planted foot fell from 1.53 to 0.41 m/s. Aiming leans the head to the stock instead of hunching the back, and the support elbow points down and out. Standing still shifts the weight to one leg. Sprinting needs forward input. A worn vest switches the jacket to `pressedJacket`, which is flatter and follows the chest rigidly.

A later pass on the same day compared the player with reference pictures. The sleeves and thighs are fuller, the collar is higher and the crotch hangs as a flat V: `seatWeights` now lets go of the two legs over a longer stretch. The armhole plane sits higher, which closed the pit under the arm. The gloves are charcoal and run into a closed cuff. The wrist watch, the strap between the holster and the belt and the contrasting belt loops are gone. While aiming, the gun is lower and the head comes down to it.

Rifles are carried further from the body. At rest, in the low-ready walk and at a sprint the muzzle points more forward, so the supporting wrist no longer folds back over the ribs. Measured between the forearm and the hand, the bend fell from 92 to 48 degrees at rest, from 64 to 53 while walking and from about 120 to 80 at a sprint. The sprint assertion in `scripts/check.mjs` accepts the smaller sideways angle of the barrel.

Aiming is bladed. The torso turns about 35 degrees with a rifle and 22 with a pistol, so the shoulder with the stock goes back while the head and the gun stay on the sight line. The turn is applied in `animate` after the gun is aimed: `head` and `hold` are counter-rotated around the vertical axis. It is smaller when a sidestep turns the hips the other way. The feet stand closer front to back outside aiming, because a long stagger dropped one knee pad below the other.

The shoulders are broader and the sleeve is sewn on with a visible armhole seam. Each hand is now one continuous mesh made from swept capsules with a smooth union, 1,500 triangles each, instead of separate faceted fingers and a palm.

The menu's main light has a softer, higher-resolution shadow, because the old one drew a jagged stain on the trousers.

On 2026-12-23 a second set of reference pictures reshaped the silhouette. The trousers are one skinned mesh from the belt to the boots. `bindSeat` adds a kneecap bone per leg that turns half as far as the knee, so the back of the knee folds once instead of showing a gap. The calves are slimmer and carry no ring folds. The shoulders are wider and slope less, the armhole sits further out and leans over the shoulder, and the chest narrows towards the waist.

The hands were replaced again, this time with one shape per weapon and grip: `trigger0` to `trigger4`, `guard0`, `guard2`, `guard3`, `guard4`, `cup`, `wrap`, `mag0`, `mag1` and the free `open` and `fist`. A solver bent every finger joint against the distance field of the gun and kept neighbouring fingers together. Each glove reaches 8 cm into the sleeve and bends at the wrist through two bones, so the separate `arm0_lower` and `arm1_lower` glove tubes of the player are gone. Gun and elbow positions moved a little to straighten the wrists. Measured between hand and forearm with the Spark, the trigger wrist bends 27 degrees at rest instead of 61 and 30 while aiming instead of 42.

The upper arm was reshaped afterwards. In profile the sleeve is widest over the deltoid and narrows to the elbow, where it used to widen. `armholeCurve` rounds the cap out to the front and back of the narrower armhole, which a vest had left looking pinched. `elbowFold` replaces the ripples inside the elbow with creases that fan out of the crook as the arm bends. The trigger elbow stands off the ribs at rest and opens further while aiming. Triangles and draws did not change. `npm run review:operator` renders matched before and after sheets.

The next pass changed the pose and the vests. At rest a rifle hangs across the chest with the muzzle down, the trigger elbow wide and the support elbow back, and the feet stand further apart with the toes out. The head leads the neck. While aiming the chest opens by 0.075 rad, the shoulders stay down, and the head and the gun stay on the sight line. Empty hands use a shorter arm, and `reach` no longer stretches the player's bones towards a distant target, which had lengthened loose arms by up to 2.8%. In the `Player` collections every vest part keeps about half of its former distance from the jacket. The shoulder pads of the vests and the pack harness were straight blocks that ran through the body. They are now bands laid over the shoulder. The refitted parts share smooth corner normals, which cut the GLB files of the vests from 794 to 466 KB.

The eleventh pass rebuilt the bare player after two GLB references of a green uniform and kept the game's eyes, materials and ribbed balaclava. The head, neck, jacket and trousers follow the shape of the reference. The trousers are plain: no pockets, knee pads, holster or stowed pistol. Folds are baked into a shade per vertex and pull tight over a bent knee through a blend shape made at load.

The jacket and both sleeves became one skinned mesh. The separate sleeve parts, `armholeCurve` and `elbowFold` are gone. Fifteen bones carry the jacket: pelvis, chest, collar and, for each arm, a shoulder yoke, three steps of the upper arm, a half-angle elbow and the forearm. The weights around the shoulder are Blender heat weights stored in the model. Separate sleeves had flattened the shoulder and torn the armpit as soon as an arm was raised to aim.

Armed poses were retuned against a penetration check. The elbows stand 20 to 30 degrees off the body, rifles hang closer with the stock in front of the chest, and the pistol is held with bent arms. A standing player lowers the rifle until the next shot. A hand turns around the grip before its wrist bends past the limit in [grasp.js](../src/grasp.js).

The bare player went from 48,566 triangles in 12 draws to 41,721 in 10. In headless Chromium in the cloud workspace, animating the player took 0.15 to 0.22 ms per frame instead of 0.6 to 1.15 ms. GPU frame time was not measured.

Bots kept their meshes and poses.

A follow-up fixed what Fabian saw in the test build:

- The jacket has a blend shape per shoulder for an arm raised in front, and `reach` slides the shoulder forward with it. Bones alone left a dent in the flank and a corner on the shoulder while aiming.
- `collarRim` measures the edge of the collar and the lower rings of the balaclava stay inside it. The jaw used to cut through the collar whenever the head leaned.
- `fitPelvis` pulled the hips down at every push-off, so the body jerked upwards at a sprint and in slow walks. The player's hips now ride low enough for a stretched leg. Peak acceleration of the hips fell from 59 to 12 m/s² at a sprint, measured at 100 steps per second.
- The support hand turns on the handguard and stays in line with the forearm. Gloves narrow inside the sleeve. The pistol is held lower, and a standing player faces almost forward.
- The bandage lies on the sleeve and winds around the forearm. The fist, the medkit and the armor plate were fitted to the new sleeve.
- The loading picture shows the empty depot.

A second look from the game camera showed that the back still caved in while aiming:

- The heat weights gave the side of the trunk 10 to 35% of the arm, so a raised arm pulled the whole flank forward. That share now fades out below the armpit, and `Raise` was fitted again until the outline from behind had no dents.
- Hips and chest twist against each other while aiming and walking towards the support hand. Two bones alone shrink the waist then. A sixteenth bone, `Waist`, turns half as far as the chest and keeps the girth. The hips also turn less in that direction.
- The gun sits about 7 cm closer to the middle, and the support hand holds the handguard 5.5 to 8 cm further forward with refitted fingers.

Fabian accepted the bare model on 2026-12-23. The equipment and the camera were fitted to it next:

- The three player vests were modelled again around the new body, with a curved back, a waist and real armholes. They used to be straight tubes. The packs are about a quarter shallower and lean on the back, and the harness became ribbons on the cloth.
- Vests and harness are skinned to the skeleton of the jacket (`wearOver`). A rigid vest let the back of the jacket through while aiming. Plates stay stiff, and the straps follow the shoulders. The gun moves 2 to 7 cm away from a worn vest, so the stock rests on it.
- After the first death the balaclava covered the collar until the page was reloaded. The ragdoll had switched the head back to automatic matrices, which skipped the neck joint. `falls.js` now returns the matrix it took.
- The camera moved from 3.63 to 2.9 m behind the player and the horizontal field of view from 87° to 80°, with a setting from 75 to 95°. A standing player fills about 65% of the screen height instead of 47%. Iron and dot sights zoom further in, scopes are unchanged, and no sight depends on the setting.
- Holding left Alt in a sprint turns the camera without the player.

| Player equipment | Triangles before | After |
|---|---:|---:|
| Basic vest | 3 536 | 3 821 |
| Light vest | 4 164 | 4 459 |
| Heavy vest | 17 112 | 6 805 |
| Harness | 2 876 | 1 210 |

The packs, the helmets and all bot equipment keep their triangles.

Fabian's test on the range showed that aiming still bent the shoulders instead of turning the player:

- The support shoulder used to slide up to 8.8 cm forward to reach the handguard. It now moves by about 2 cm. The hips and the chest turn together by about 29° instead of 22° and 23°, the feet turn with them, and the gun sits 3 cm closer. Seen from the game camera, the back beside the spine stays 19 to 21 cm wide at the shoulders while the gun comes up. It used to drop from 22 to 16 cm. The head no longer leans to the side.
- From the nearer aiming camera the neck looked longer than at rest, although the head kept its distance of about 13 cm from the shoulders. For one test build the head and the gun settled 3 cm lower while aiming, which squashed the balaclava. The list below replaces that.
- The cloth in the crook of the elbow folds within 2.6 cm of the joint. A wider fold left a hole at its ends in a sharp bend.
- The vests end higher above the belt, close level in front and have wider straps. The light and the heavy vest carry padded straps with buckles. The heavy vest got a collar and a groin panel. The panel hangs on a seventeenth bone, `Apron`, which swings out in front of the thigh that is further forward. Protection values did not change.
- Holding left Alt turns the camera in every stance, not only in a sprint.

The next test asked for a rigid head, a stock that stays out of the body, a calmer groin panel, helmets that reach lower at the back and livelier arms in a run:

- Only the three rings of the balaclava inside the collar bend. The jaw and everything above it are rigid and keep their shape in every animation. They used to lose up to 5 cm of depth while aiming.
- While aiming the player leans about 14° into the gun, with the weight on the front foot. The head and the gun stay level, so the jaw comes out in front of the collar and the neck does not look longer.
- The butt of a rifle rests at the shoulder. Without a vest its lower edge used to sit 11 cm inside of the jacket and now sits under 5 cm in the soft crook of the shoulder. The gun moves forward by the thickness of the vest.
- The groin panel is shorter and narrows at the bottom. It moves only when a thigh reaches it and sinks back within about a second.
- The shells of the K-2 and K-3 helmets reach about 3 cm lower behind the ears and the neck. The vents are gone and the rear carries loop tape and a dial. Rivets with fewer sides pay for it.
- In a run the elbows used to flap sideways together while the chest hardly turned. Now the shoulders turn further and the gun follows them a little later, one elbow drives back while the other comes forward. In a sprint each elbow travels 15 to 16 cm along the way of the run instead of 7 to 9 cm, and the chest turns by 22° instead of 16°. Carrying a rifle in both hands [increases the rotation of the trunk in a run](https://read.qxmd.com/read/21294016/carrying-a-rifle-with-both-hands-affects-upper-body-transverse-plane-kinematics-and-pelvis-trunk-coordination). Speed, cadence and the time to raise the gun did not change.
- The hips ease into the depth of a slow step. The player used to squat by about 12 cm for a moment at the start of every run, and now by 9 cm and more slowly.

From behind, the lean still read as a hunch and hid the turn of the body. Fabian's pictures of Fortnite and Rob Run showed an upright back, a clear turn and a camera further to the side:

- The trunk leans about 6° while aiming instead of 12° and turns by about 35° instead of 29°. The shoulder behind the stock is drawn 2 cm back.
- The aiming camera stands 1.8 m behind the player instead of 2.3 m and 0.64 m to the side instead of 0.36 m. It sees the player at an angle of about 20° instead of 9°, so the shoulder, the arm and the whole gun show. The magnification of the sights did not change.

The new camera also showed the pistol and the fists from the side:

- An aimed pistol stands on the line of sight instead of under the right shoulder, with both arms nearly straight and the elbows down. The support hand `cup` was solved again, so its fingers close over the firing hand and no longer reach past the gun.
- Free fists come up to a guard in front of the chin when they are drawn and after a punch, and sink again after four seconds, in a sprint or while a supply is used.
- Fists moved from F to 3 and the quick slots to 4, 5 and 6.
- The combat knife is built in code ([knife.js](../src/knife.js)), used for the hand, the inventory and the shop. It hangs on the palm bone of the right hand. `bendWrist` turns the fist with the thumb up, so the blade points forward. The free fist now has a cuff bone and a narrower end, as the gloves on the guns already had, so it stays inside the sleeve. Cuts and stabs alternate.

Bots now follow the look of the player with less detail:

- The body is one skinned mesh on the same 13 joints with a lighter copy of the player's jacket, trousers, boots, gloves and balaclava. It replaces 13 rigid segments and a separate hair mesh. Vests, helmets and packs are the player's models with fewer triangles.
- The K-3 marking and the glass of the goggles are part of the baked helmet or left out on bots, so equipment never needs more than one draw per piece.
- Uniforms are muted. The team color sits on armbands and patches and only tints the cloth.
- All 65 recorded combinations of weapon and pose kept their joint matrices. Hitboxes did not change.

| Bot with Spark AR | Triangles before, 5 / 30 / 60 m | After |
|---|---:|---:|
| K-1 helmet, basic vest | 16 764 / 11 550 / 7 397 | 11 432 / 7 986 / 3 860 |
| K-2 helmet, light vest, field pack | 17 988 / 12 682 / 8 025 | 12 481 / 8 960 / 4 375 |
| K-3 helmet, heavy vest, military pack | 24 522 / 15 722 / 10 223 | 12 995 / 9 495 / 4 919 |

| 15 equipped bots with shadows, software rendering at 1280 × 720 | Before | After |
|---|---:|---:|
| Draw calls | 111 | 101 |
| Triangles at 6 / 30 / 60 m | 290 597 / 194 892 / 126 252 | 178 767 / 129 272 / 65 382 |
| Median frame at 6 / 30 / 60 m | 321 / 110 / 59 ms | 226 / 83 / 35 ms |

The frame times come from a CPU renderer and only show the direction. GPU times were not measured.

| Player equipment | Triangles before | After |
|---|---:|---:|
| K-2 helmet | 17 544 | 12 160 |
| K-3 helmet | 18 252 | 12 868 |

| Player equipment | Triangles before | After |
|---|---:|---:|
| Basic vest | 3 821 | 2 292 |
| Light vest | 4 459 | 2 844 |
| Heavy vest | 6 805 | 4 553 |

With the rifle and a stowed pistol the bare player went from 77,684 to 53,852 triangles at 16 draws, and with kit from 111,426 to 89,934 triangles at 20 draws. The extra hand shapes add about 450 KB to the operator GLB. The operator check ran under software rendering, so GPU frame times were not measured.

## Raid fog and hidden people, 2026-12-26

The dusk fog density fell from 0.0092 to 0.0036. Fog never removed geometry from a frame, so more view costs no draw calls. People completely behind one solid wall and shadows of people outside the picture are no longer drawn. Chrome on an RTX 3060 Laptop, 1920 × 1080, no frame limit, development server, mean of the medians of two runs of 500 frames per view:

| View | Frame before | After | Draw calls | Triangles (thousands) |
|---|---:|---:|---:|---:|
| spawn | 4.8 ms | 4.55 ms | 234 → 193 | 672 → 640 |
| crossroads | 4.4 ms | 4.5 ms | 111 → 110 | 435 → 431 |
| south | 4.45 ms | 4.4 ms | 126 → 114 | 370 → 365 |
| west | 4.75 ms | 4.45 ms | 190 → 157 | 536 → 513 |
| north | 4.4 ms | 4.55 ms | 193 → 189 | 611 → 604 |

Runs of one version differ by up to 0.3 ms, so only spawn and west show a gain. Occlusion queries for scenery removed up to a third of the triangles in these views without a shorter frame, because the questions cost as much as they saved. They were taken out again.
