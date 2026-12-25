# Progression, base and missions

[Task index](../README.md) · [Agent guide](../AGENT_GUIDE.md) · [Economy](../ECONOMY.md) · [Combat balance](../BALANCE.md)

Approved plan for the levels, menu, skins, missions and base. All stages are on `main`. The text keeps the reasons and the visual rules. The current numbers are in [Economy](../ECONOMY.md) (prices, XP, unlocks, missions, base) and [Combat balance](../BALANCE.md) (anything that changes a fight), and the code is the source of truth.

The game differs from the plan in these points:

- The story has 36 missions. *Hash power* and five missions tied to locations joined the first 30.
- Base levels replaced the stash levels and ask for rooms. Every room also adds a row of 9 cells to the stash.
- The Decoder and damaged keys are gone. The generator, the safe case, the drone, the black market and the decorations are new.
- Handguard modules cost fewer common parts and one Microchip, and each kind needs a second part of its own.

| Stage | Content | Mockup | Status |
|---|---|---|---|
| 1 | Tabbed menu, new XP curve, shop opened by level | [menu](mockups/menu.webp) | done, Fabian to try it |
| 1b | Angular interface, TDM cards | [menu](mockups/menu-angular.webp) | done, Fabian to try it |
| 2 | Weapons and Operator screens, kills per weapon, skin locks, Gold Prestige, balaclava prints | [weapons](mockups/weapons.webp) | done |
| 3 | Mission tree, contacts, daily and weekly missions, new items, skill tree | [missions](mockups/missions.webp), [contact](mockups/contact.webp), [skills](mockups/skills.webp) | done |
| 4 | Base rooms, computer, stash limit and upgrades | [base](mockups/base.webp) | done |
| 5 | Production, raid crates, repairs, credit rig | [crate](mockups/crate.webp) | done, the decoder was removed again |
| 6 | Handguard modules | | done |

Art: portraits, rooms and skin references are in [assets/source/progression](../../assets/source/progression). Crop and compress them for the build when a stage uses them.

## Stage 1

**Menu.** The top bar holds the title, tabs, level points, credits, rank icon, level and XP bar. It stays on every tab. Tabs: Play, Stash, Weapons, Operator, Shop. Base and Missions appear in the stage that builds them. Weapons and Operator open the existing customisation panels until stage 2. Esc returns to Play. The controls list moves to Settings, and every current setting stays reachable.

**Play.** The character stands in the centre. Firing range, TDM 8 vs 8 and a large yellow Play button are stacked bottom left. A small "Next unlocks" panel sits top right until missions replace it in stage 3. Check 1600x900, 1280x720 and 740x900: nothing covers the head or overflows.

**Levels.** `levelStep(level) = 300 + 55 * (level - 1)`, 79,380 XP to level 50. One point every 5 levels, 10 in total, together with the new rank. Points cannot be spent before stage 3.

**Shop.** A level replaces the unlock fee. Everything already in `account.unlocked` stays unlocked. Found gear is usable at any level. Magazines follow their gun. The level-up screen lists what the new level opened.

Which level opens what: see [One unlock at a time](#one-unlock-at-a-time), which replaced the first grouped table.

The golden key is always unlocked today. Keep it buyable for profiles that existed before this change. Other valuables keep their current rule without the fee, from level 1.

## Stage 1b

**Angular interface.** Follow [the mockup](mockups/menu-angular.webp) on every screen: menu, stash, shop, settings, customisation, ranks, TDM setup, reports, pause. The combat HUD keeps its layout and only loses large radii.

- Corners are square, radius 0 everywhere, also on inventory cells, inputs, tags and the HUD. Circles stay only where the shape means something (crosshair, spinner, coin).
- Panels and main buttons have one cut corner, bottom right, 14 px (8 px on small buttons and cards). The 1 px outline follows the cut. A short yellow line, 46x3 px, marks the top left of a panel.
- Primary button: yellow gradient, two cut corners (top right, bottom left), faint diagonal stripes on the right half, a light top edge and three chevrons. Label left, large condensed capitals. Hover: brighter, chevrons move 6 px. Press: 1 px down. Smaller primary buttons drop the chevrons and stripes. All primary buttons share this colour, the mint Buy button included.
- Secondary button: dark, left-aligned capitals, 4 px bar on the left edge that turns yellow on hover or focus.
- Progress bars are slanted segments without radii.
- `clip-path` cuts outlines and shadows, so focus must stay visible: use an inner focus line. Reduced motion turns the hover movement off.
- Put the cut sizes and colours in CSS variables instead of repeating them.

**TDM cards.** A card makes one TDM match count. The profile holds at most 3, one returns every 4 hours, also while the game is closed, and a new profile starts with 3. The timer runs only below 3 and never goes negative if the clock moves back. TDM stays playable without a card, for fun.

- The card is spent when a match is finished. Leaving early spends nothing and gives nothing.
- XP: 5 per kill for up to 20 kills, plus 50 for a win or 25 for a loss or draw. At most 150 XP, about half of an average raid. No credits.
- Every kill of a finished match counts towards weapon skins, for the gun that made it, with or without a card. Raid kills have no limit. Per-weapon counters are stored in the profile from now on, although the skins that use them arrive in stage 2.
- The TDM button shows the three cards and the time to the next one. The match report shows the XP count-up like the raid report, or "No card, no XP".

## One unlock at a time

Fabian found the grouped unlocks too crowded. The level count stays at 50 and almost every level opens one thing. Clothes start at level 5 and alternate with gear, because Fabian found them too late. One table in code (`unlocks` in [unlocks.js](../../src/unlocks.js)) feeds the shop, the skins, the base, "Next unlocks", the ranks view and the level-up screen.

Level 1: Kite P9, K-1 helmet, Basic vest, Scout pack, Mag pouch, Red dot, medkit, plate, bandage. Default, black, olive and tan clothes.

| Level | Opens | Level | Opens |
|---:|---|---:|---|
| 2 | Combat knife | 27 | Dust outfit |
| 3 | Honey Badger | 28 | Green dot |
| 4 | Repair kit, room 2 | 29 | Hazard patch |
| 5 | Night Watch outfit, base level 2 | 30 | Military pack, base level 5 |
| 6 | Angled grip | 31 | Blackout outfit |
| 7 | Spark AR | 32 | Golden key |
| 8 | Light vest, room 3 | 33 | Fangs balaclava print |
| 9 | Skeleton stock | 34 | Tactical stock |
| 10 | K-2 helmet | 35 | Whiteout outfit, Neon sign |
| 11 | Timber outfit | 36 | Star patch |
| 12 | Scope ×2.0, room 4, base level 3 | 37 | Light bolt |
| 13 | Muzzle brake | 38 | Wasteland outfit, Gym corner |
| 14 | Chest rig | 39 | Cobra patch |
| 15 | Ember K7 | 40 | Crimson outfit |
| 16 | Field pack | 41 | Phantom suppressor, Motorcycle |
| 17 | Concrete outfit | 42 | Wolf patch |
| 18 | Echo suppressor, room 5 | 43 | Skull balaclava print |
| 19 | Stitched Smile balaclava print | 44 | Night Raid outfit |
| 20 | SRR-200, base level 4 | 45 | Gold Prestige skin (with kills) |
| 21 | Heavy vest | 46 | Skull patch |
| 22 | Rust Belt outfit | 47 | Ace patch |
| 23 | Vertical grip, Zoom optic ×6 | 48 | Deep Woods outfit |
| 24 | Dead Smile patch | 49 | Reaper patch |
| 25 | Forest Grid skin (with kills) | 50 | Golden operator for the base |
| 26 | K-3 helmet, room 6 | | |

Points still come every 5 levels. Magazines follow their gun and are not listed as a separate unlock.

**Pictures.** Unlocks and rewards use the real renders from the thumbnail atlas, like the shop: "Next unlocks", the level-up screen, crates and mission rewards. Flat icons stay where the picture would be under about 40 px or must be read in a fight: the HUD, counters, tags. Skins show the gun in that skin, clothes a swatch, rooms their own symbol. "Next unlocks" lists the next five entries, one row each, level on the right ([mockup](mockups/unlocks.webp)).

**Level up.** After a raid or a TDM match with a card this is the high point, so it gets a full sequence ([mockup](mockups/levelup.webp)):

1. The XP lines count up and the bar fills with a rising tick. The bar slows just before the end and hits it with a flash and a low thump.
2. The screen darkens in 150 ms. The rank emblem slams in from 160% to 100% with a small shake, sparks and a wide light sweep. The number rolls to the new level.
3. The unlocks turn over one by one, 250 ms apart, each with its picture, a light sweep and a click. A gun or a legendary item comes last, larger, with rays and the fuller success sound.
4. A new rank (every 5 levels) adds a longer fanfare, the old emblem breaking into the new one, the rank name and "+1 point".

Several levels at once play as one screen: the number rolls through them and the unlocks are collected, at most five cards and "+N more". The whole sequence is about 2.5 s, 4 s with a new rank. A click finishes the animation, a second click closes it. Reduced motion shows the final state at once with sound. Animate only transform and opacity.

**Level timeline.** A click on the level in the top bar opens a full-screen track of all 50 levels in place of the old ranks list ([mockup](mockups/timeline.webp)). Ship it with stage 2.

- Top: emblem, level, rank name, XP bar and amount on the left; the next rank, its level and "+1 point" on the right.
- Middle: the selected unlock, large, with its rarity, type, name and one line of facts. Below it "Unlocked" or "Opens at level N" with the XP still missing, and one button to its place: Show in shop, Weapons, Operator or Base. A skin, print or clothes colour is shown on the gun or the operator.
- Track: one card per level above a line that is filled gold up to the exact share of the current level, with a white marker. Opened levels have a gold diamond and a check, the next one a gold frame, later ones a lock and a slightly darker picture that stays readable. Two unlocks on one level share a card ("+ Stash 4") and the middle shows both.
- Every card uses the real picture from the atlas. Skins show the gun in that skin and prints the mask, never a flat pattern tile. Rooms and stash rows keep their symbol until stage 4 has renders.
- Moving: arrows on both sides, mouse wheel, drag, Left/Right and Home/End. The view opens on the next unlock and the track slides there from the current level with the line filling once, 500 ms. Cards fade out at both edges. Reduced motion skips the slide.
- Bottom: the 11 ranks on a thin line from 1 to 50. A click jumps to that level.
- Only cards near the view get a picture, so opening stays fast. A level whose entries have not shipped yet shows its number without a card. Level 1 shows the starting kit as one card.
- Esc and the Play tab close it. On a 740 px window the middle becomes one column and the ranks line hides.

## Stage 2

Weapons: gun list on the left, large model in the centre, skins at the bottom, attachments one click away. A locked skin can be previewed and shows its condition. In Attachments any part can be tried on, also several at once and also locked ones. A panel shows every stat with the change against the parts fitted now. One button fits owned parts or buys and fits the missing ones. Operator works the same way for clothes, colours and prints.

Kills are counted per weapon from raids and from finished TDM matches, from the first kill, also below the level a skin needs. A condition that is already met unlocks the skin at once. Kills count even if the raid is lost.

| Skin | Rifles and SMG | Kite P9 and SRR-200 |
|---|---|---|
| Desert Dune | 100 kills | 50 kills |
| Sunset Tiger | 150 kills | 75 kills |
| Urban Shard | 200 kills | 100 kills |
| Matte Black | 250 kills | 125 kills |
| Jungle Tiger | 300 kills | 150 kills |
| Arctic White | 350 kills | 175 kills |
| Amber Fade | 400 kills | 200 kills |
| Frost Circuit | 500 kills | 250 kills |
| Forest Grid | level 25 and 300 kills | level 25 and 150 kills |
| Gold Prestige | level 45 and 600 kills | level 45 and 300 kills |

Only Forest Grid and Gold Prestige need a level. The later skins also need headshot or raider kills with the same gun, see [Economy](../ECONOMY.md#skins-and-clothes). Kills count towards the second group below its level too. Every kill of a finished TDM match counts, with or without a card (Fabian, 2026-12-25; before that only the first 20 with a card).

**Skull fit.** The first version was cut off by the eye opening and too bright ([target](mockups/skull-fit.webp)). In the balaclava shader in `src/art.js` the skull uses box `vec2(1.02,.150)` and low `-.130`, so the whole drawing sits below the opening. Its dye is `inkColor*.3` with `ribAA*.34*rib`, the mix is `ink*worn*(.86+ribAA*.14*rib)` and `worn=mix(.62,1.,smoothstep(.25,.75,t))`, where `t` is the red channel of the drawing. Check the coloured inks and the Arctic mask with it: a dark ink factor may need to stay higher for Red, Amber, Green and Ice. The two smiles stay as they are.

**Outfits.** Clothes open as complete outfits, not as single colours ([mockup](mockups/outfits.webp), [Fabian's Crimson reference](../../assets/source/progression/outfit-crimson-reference.webp)). An outfit is worn with one click. It also opens its colours and its camo tone in the custom mode for good.

| Level | Outfit | Balaclava | Shirt | Trousers | Camo tone |
|---:|---|---|---|---|---|
| 1 | Recruit | Default | Default | Default | none |
| 5 | Night Watch | Black | Navy | Black | none |
| 11 | Timber | Olive | Forest | Forest | Moss `#5e5a3a` |
| 17 | Concrete | Black | Slate | Slate | Coal `#24272b` |
| 22 | Rust Belt | Black | Rust | Black | Bark `#33231c` |
| 27 | Dust | Tan | Tan | Tan | Clay `#5f4a35` |
| 31 | Blackout | Black | Black | Black | Graphite `#383c42` |
| 35 | Whiteout | Arctic | Arctic | Arctic | Stone `#7f888d` |
| 38 | Wasteland | Black | Olive | Earth | Mud `#3a3527` |
| 40 | **Crimson** (epic) | Slate | Wine `#4e1620` | Wine | Smoke `#45464a` |
| 44 | Night Raid | Navy | Black | Navy | Smoke |
| 48 | Deep Woods | Forest | Olive | Forest | Mud |

- Custom mode: balaclava, shirt and trousers each take any opened colour. Shirt and trousers each take a camo: Off or any opened tone. Black, Olive and Tan are open from level 1. Red for the balaclava opens with Crimson, Wine works for all three parts.
- The Operator tab gets two views at the top, Outfits and Custom. "Edit" on an outfit copies it into Custom. Three slots keep the player's own outfits. Prints and patches stay separate and are kept when the outfit changes.
- Two-tone camo tints towards the picked tone instead of a shade of the cloth. The blotches cover less than today (threshold about .56 instead of .5 in `printCamo`), so the main colour still leads.
- Migration: worn colours stay open. An old "On" camo becomes the closest tone, keeps showing and stays open. The levels for single colours and the two camo switches go away.
- The timeline, "Next unlocks" and the level-up screen show the operator in the outfit, not a colour swatch.

Matte Black gets red details, so it reads as a reward and not as plain paint ([reference](../../assets/source/progression/matte-black-reference.webp)). The body stays matt black with the fine carbon weave. Red `#e0262c` appears only as thin lines and rings, at most 5% of the visible surface:

- A line along the upper and lower edge of the handguard and an angular line framing the receiver panel.
- A line down the butt plate and along the lower strut of the stock.
- A ring at the foot of the magazine, on the pistol grip base, at the rear of the suppressor and at the foot of the vertical grip.
- Kite P9: a line along the slide and a ring at the magazine base. SRR-200, Honey Badger and Ember K7: the same places where the part exists.

The lines glow softly through the material, without a light, bloom or a visible trail for enemies in the dark. Lines follow the edges of the parts, never a repeating texture over the whole gun. Attachments keep their own colour except the listed rings, and the rings show only with this skin. Name, unlock condition and saved profiles stay the same.

Gold Prestige belongs to one gun at a time: each gun needs its own kills. The look follows [the reference](../../assets/source/progression/gold-prestige-reference.webp): black body with fine gold engraving, polished gold handguard and grip panel, gold rings on the magazine and muzzle. Draw the engraving ourselves.

Balaclava prints are legendary drawings on the lower half of the mask that follow the knit: Stitched Smile at level 19, Fangs at 33, Skull at 43. Sources: [smiles](../../assets/source/progression/mask-smiles.webp), [skull](../../assets/source/progression/mask-skull.webp), [on the head](../../assets/source/progression/mask-skull-reference.webp).

A print has its own colour, picked in Operator next to the print: Auto (default), Bone `#e4dfd0`, Black `#17191c`, Red `#a3262b`, Amber `#d9a02e`, Green `#6fae4a` and Ice `#8fc4d8`. Every colour comes with the first print and works for all prints. Auto uses Bone on dark masks and Black on light ones, so changing the mask colour never hides the print. The other colours stay as picked, but a swatch that is too close to the current mask (contrast ratio below 2) is dimmed with the note "Hard to see on this mask" and can still be chosen. The colour is saved with the outfit. An old or unknown value falls back to Auto. Store the print as a grey mask texture and tint it in the material, not as one texture per colour. Check all prints in all colours on the Arctic, Black and Red masks.

Operator colours, camouflage and patches open as listed in [One unlock at a time](#one-unlock-at-a-time). What a profile wears now stays unlocked, weapon skins included.

### Painted skins

Fabian paints some skins as one flat image per gun. The first is [Gold Prestige for the Spark AR](../../assets/source/progression/gold-prestige/spark-uv.webp) ([on the model](mockups/gold-prestige-spark.webp)). A painted skin replaces the repeating tile for that gun. Guns without a painted image keep the tile.

- **Second sheet.** Gold Prestige for the Ember K7 (`ember-uv.webp`) came on a white ground without transparency, so `npm run assets:skins` treats the white as empty (`paper`). A dark sliver on the front of the grip was painted over.
- **Mapping.** The guns have no UVs. `plan`, `layout` and the UV formula in `wear` of [weapon-uv.js](weapon-uv.js) define them. That file is a mockup tool, so port the calculation into the asset step or the model loader and cover it with a test. Templates already exist, so never change island order, scale or position. Compute UVs from the bare gun with its default magazine, before attachments are mounted.
- **Transparency.** Alpha 0 shows the gun's original finish, alpha 1 shows the skin, values between blend the two. Blend in the shader of the existing material: `mix(original, painted, alpha)`. Do not make the gun itself transparent.
- **Input.** A square PNG, 2048 or 4096, named `<gun>-<skin>.png`: `spark-ar`, `kite-p9`, `srr-200`, `ember-k7` or `honey-badger`. Paint outside the islands is ignored. Ship WebP at 2048 and check the size of the offline file.
- **Edges.** Bleed the colour a few pixels past each island in the build step, so that mipmaps show no dark seams.
- **Metal.** Gold Prestige needs metal response on its gold pixels. Derive the mask from the image, or accept an optional `<gun>-<skin>-metal.png`.
- **Attachments** keep the current rule for skins on attachments.

## Stage 3

One story tree, planned with 30 missions: Relay (3) opens Stitch and Broker, *Signal* needs one finished contact and opens Volt and Barrel, *Black box* needs two and opens Hound, *Last broadcast* needs four. Stitch, Broker, Volt and Barrel have 5 missions, Hound 4, Relay 6. Each contact except Relay forks into a hand-in path and a raid path; either opens the contact's finale, the other stays available. All available missions progress at once. Progress survives death. Items are handed in from the stash, a few at a time.

Daily: 3 missions (one hand-in, one combat, one simple), 250 XP and 10,000 cr each. Weekly: 3 missions, 1,000 XP and 50,000 cr each. Story: about 600 XP on average.

| Contact | Finale perk |
|---|---|
| Relay | containers are searched in 85% of the time |
| Stitch | bandage heals 24 (20), medkit 60 (50) |
| Broker | gear sells for 12% (10%) |
| Volt | crates open in 8 and 12 min (10 and 15) |
| Barrel | reload takes 94% of the time |
| Hound | 115 stamina (100) |

Skills cost 1 point. The fork allows one of two. The last skill needs 4 points in its branch. A full reset costs 50,000 cr. Every skill has its own icon, kept in [skillIcons.js](../../src/skillIcons.js).

| Step | Survival | Mobility | Scavenger |
|---|---|---|---|
| Start | Calm hands: healing 10% faster | Deep breath: stamina returns after 0.75 s (0.95) | Scrounger: 1 container in 10 holds one more find. It replaced Mission sense on Fabian's wish, who found it wrong as a skill. Mission items only carry a dot in the inventory |
| Middle | Field walk: 40% walking speed while healing (25%) | Second lung: stamina returns 10% faster | Light fingers: vests, helmets and packs search faster |
| Middle | Thick skin: bleeding takes 1 HP per 1.5 s (1 s) | Quick draw: weapon swap 10% faster | Mag work: magazines are combined, loaded and unloaded twice as fast (replaced Appraiser) |
| Fork | Plate carrier: plates 15% faster | Runner: sprint costs 8% less | Big pockets: 6 pockets instead of 3 (replaced Night shift, Fabian's idea) |
| Fork | Deep pouch: 5 per quick slot (4) | Mule: full speed up to 22 kg (18) | Extra shelf: 18 stash cells |
| End | Field kit: medkits stop bleeding | Second wind: sprint again at 15 stamina (30) | Locksmith: one key or card in four is not used up |

Perks and skills are off in TDM. None raises damage, armour or maximum health.

New items, found only in raids. They replace part of the current loot, so a successful average raid stays near 80,000 cr.

| Item | Size | Value | Item | Size | Value |
|---|---|---:|---|---|---:|
| CPU | 1x1 | 7,000 | Weapon parts | 1x1 | 4,000 |
| Hard drive | 1x1 | 12,000 | Gun oil | 1x1 | 2,500 |
| Power cell | 2x1 | 9,000 | Optical lens | 1x1 | 8,000 |
| Copper wire | 1x1 | 2,000 | Old watch | 1x1 | 11,000 |
| Antibiotics (also heals 35, stops bleeding, 2.5 s) | 1x1 | 5,000 | Silver case | 1x1 | 16,000 |
| Blood sample | 1x1 | 3,000 | Secret documents | 1x1 | 20,000 |
| Surgical kit | 2x1 | 14,000 | Operator tag | 1x1 | 6,000 |

## Stages 4 to 6

[Economy](../ECONOMY.md#base) has the current rules. The text below is the original plan with later notes.

Rooms open at levels 1, 4, 8, 12, 18 and 26 for 0, 50,000, 100,000, 170,000, 250,000 and 400,000 cr. Stash: 72, 108, 144, 189 and 243 cells at levels 1, 5, 12, 20 and 30 for 0, 60,000, 150,000, 300,000 and 600,000 cr. Existing profiles get enough room for everything they own. The base is a dark bunker in the style of the menu hangar.

Modules (one per room, 3 levels except the Credit rig): Crate bench (10 or 15 min), Workshop (12 min), Production bench (magazines and medical supplies, 8 min), Armor bench, Credit rig. The first room holds the stash and the computer, so each of the five modules has a room once all are bought. The plan had the Decoder as a sixth. On Fabian's wish (24 December) modules are bought in the shop first, for 20,000 to 80,000 cr, and then placed in a room. Prices are in `docs/ECONOMY.md`. A module can be swapped for another and keeps its level or cards. The Production bench joins the former Ammo press and Medical station, because they worked almost the same. The Decoder replaced the Comms room, so the fourth daily mission and the mission swap are gone. Time also passes while the game is closed.

**Computer.** Since 25 December it is a desktop with the overview of the base, statistics and, from room 4, the black market. Numbers are in `docs/ECONOMY.md`.

**Decoder (removed on 25 December 2026).** One damaged key or keycard and one microchip become a working one in 30 minutes. Damaged ones drop more often than working ones, cannot open anything and stay useful without giving away where a card door or safe is. Start with a damaged golden key. Damaged keycards follow with the bunker and its doors. The drop chance is not set yet: check in `docs/ECONOMY.md` how many extra safes it opens before choosing it.

**Credit rig.** Passive income that the player collects in the base. It needs graphics cards, which are found only in raids. Cards take the place of paid levels, so this module has none:

| Graphics cards | Credits per hour | Full after 8 h |
|---|---:|---:|
| 0 | off | 0 |
| 1 | 1,000 | 8,000 |
| 2 | 1,750 | 14,000 |
| 3 | 2,500 | 20,000 |

It stops after 8 hours until collected, so a full rig earns less than half of an average raid (about 45,000 cr with failed raids included). The rates were halved on 25 December 2026. An installed card cannot be taken out and stays in the rig when the module is swapped. Installing a card first pays out what the rig has earned at the old rate. It has no queue.

**Graphics card** (`gpu`): 2x1, value 30,000 cr, not sold in the shop. It can be sold or put into the rig. Maintenance crates hold it with a chance of 6% each, in place of the crate's other find. Most of them stand in the Works. A raid has 5.3 such crates on average, so searching 3 of them finds a card about 17% of the time.

**Volt's side mission.** *Hash power*: extract from a raid with one graphics card found in that raid, 600 XP and 40,000 cr. The player keeps the card. It opens after *Spare parts*, opens nothing further, and Volt's finale does not need it. The rig works without the mission. It names maintenance crates instead of a location.

A crate reveals its items one by one, the best last, with their atlas renders. Violet gets a glow and a short sound, gold gets rays, a light sweep and a success sound. A click skips it, and reduced motion shows the result at once.

**Handguard modules** replace the planned barrels, so no gun model changes. A module is a small box with a coloured light that clips onto the handguard rail, one mesh with one mount point per gun. It fits the Spark AR, Ember K7, SRR-200 and Honey Badger, not the Kite P9, and takes its own slot next to the grip.

| Module | Effect |
|---|---|
| Range chip (blue) | +20% range, +15% bullet speed, 12% slower aiming |
| Quick chip (green) | 12% faster aiming, -20% range |
| Stable chip (amber) | -12% recoil, 8% slower aiming, +0.3 kg |

Barrel's mission with 50 kills opens them. Making one costs 4 weapon parts, 1 microchip, 20,000 cr and two parts of its own: optical lenses, CPUs or power cells.
