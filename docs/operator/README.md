# Player model references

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
