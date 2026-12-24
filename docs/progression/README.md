# Progression, base and missions

[Task index](../README.md) · [Agent guide](../AGENT_GUIDE.md) · [Economy](../ECONOMY.md) · [Combat balance](../BALANCE.md)

Approved plan for the levels, menu, skins, missions and base. It is a working document: once a stage ships, its numbers move to [Economy](../ECONOMY.md) (prices, XP, unlocks, missions, base) or [Combat balance](../BALANCE.md) (anything that changes a fight), and the code is the source of truth. The numbers are starting values and may change after play tests.

Work happens on `claude/project-thread-46z4ct`. Every stage must be playable, keep `outpost.profile.v1` compatible and pass the full verification in the agent guide.

| Stage | Content | Mockup | Status |
|---|---|---|---|
| 1 | Tabbed menu, new XP curve, shop opened by level | [menu](mockups/menu.webp) | done, Fabian to try it |
| 1b | Angular interface, TDM cards | [menu](mockups/menu-angular.webp) | in progress |
| 2 | Weapons and Operator screens, kills per weapon, skin locks, Gold Prestige, balaclava prints | [weapons](mockups/weapons.webp) | |
| 3 | Mission tree, contacts, daily and weekly missions, new items, skill tree | [missions](mockups/missions.webp), [contact](mockups/contact.webp), [skills](mockups/skills.webp) | |
| 4 | Base rooms, computer, stash limit and upgrades | [base](mockups/base.webp) | |
| 5 | Production, raid crates, repairs, comms room | [crate](mockups/crate.webp) | |
| 6 | Unique barrels | | |

Art: portraits, rooms and skin references are in [assets/source/progression](../../assets/source/progression). Crop and compress them for the build when a stage uses them.

## Stage 1

**Menu.** The top bar holds the title, tabs, level points, credits, rank icon, level and XP bar. It stays on every tab. Tabs: Play, Stash, Weapons, Operator, Shop. Base and Missions appear in the stage that builds them. Weapons and Operator open the existing customisation panels until stage 2. Esc returns to Play. The controls list moves to Settings, and every current setting stays reachable.

**Play.** The character stands in the centre. Firing range, TDM 8 vs 8 and a large yellow Play button are stacked bottom left. A small "Next unlocks" panel sits top right until missions replace it in stage 3. Check 1600x900, 1280x720 and 740x900: nothing covers the head or overflows.

**Levels.** `levelStep(level) = 300 + 55 * (level - 1)`, 79,380 XP to level 50. One point every 5 levels, 10 in total, together with the new rank. Points cannot be spent before stage 3.

**Shop.** A level replaces the unlock fee. Everything already in `account.unlocked` stays unlocked. Found gear is usable at any level. Magazines follow their gun. The level-up screen lists what the new level opened.

| Level | Weapons | Armour and bags | Attachments and other |
|---:|---|---|---|
| 1 | Kite P9 | K-1, Basic vest, Scout pack, Mag pouch | Red dot, medkit, plate, bandage |
| 4 | Honey Badger, Combat knife | | Repair kit, Angled grip |
| 7 | Spark AR | Light vest, K-2 | Skeleton stock |
| 10 | | Chest rig | Scope ×2.0, Muzzle brake |
| 13 | Ember K7 | Field pack | Echo suppressor |
| 16 | | Heavy vest | Vertical grip |
| 20 | SRR-200 | | Tactical stock, Green dot |
| 25 | | K-3 | Phantom suppressor, Light bolt |
| 30 | | Military pack | Golden key |

The golden key is always unlocked today. Keep it buyable for profiles that existed before this change. Other valuables keep their current rule without the fee, from level 1.

## Stage 1b

**Angular interface.** Follow [the mockup](mockups/menu-angular.webp) on every screen: menu, stash, shop, settings, customisation, ranks, TDM setup, reports, pause. The combat HUD keeps its layout and only loses large radii.

- Corners are square, at most 2 px. Circles stay only where the shape means something (crosshair, spinner, coin).
- Panels and main buttons have one cut corner, bottom right, 14 px (8 px on small buttons and cards). The 1 px outline follows the cut. A short yellow line, 46x3 px, marks the top left of a panel.
- Primary button: yellow gradient, two cut corners (top right, bottom left), faint diagonal stripes on the right half, a light top edge and three chevrons. Label left, large condensed capitals. Hover: brighter, chevrons move 6 px. Press: 1 px down. Smaller primary buttons drop the chevrons and stripes. All primary buttons share this colour, the mint Buy button included.
- Secondary button: dark, left-aligned capitals, 4 px bar on the left edge that turns yellow on hover or focus.
- Progress bars are slanted segments without radii.
- `clip-path` cuts outlines and shadows, so focus must stay visible: use an inner focus line. Reduced motion turns the hover movement off.
- Put the cut sizes and colours in CSS variables instead of repeating them.

**TDM cards.** A card makes one TDM match count. The profile holds at most 3, one returns every 4 hours, also while the game is closed, and a new profile starts with 3. The timer runs only below 3 and never goes negative if the clock moves back. TDM stays playable without a card, for fun.

- The card is spent when a match is finished. Leaving early spends nothing and gives nothing.
- XP: 5 per kill for up to 20 kills, plus 50 for a win or 25 for a loss or draw. At most 150 XP, about half of an average raid. No credits.
- The first 10 kills of a match with a card count towards weapon skins, for the gun that made them. Raid kills have no limit. Per-weapon counters are stored in the profile from now on, although the skins that use them arrive in stage 2.
- The TDM button shows the three cards and the time to the next one. The match report shows the XP count-up like the raid report, or "No card, no XP".

## Stage 2

Weapons: gun list on the left, large model in the centre, skins at the bottom, attachments one click away. A locked skin can be previewed and shows its condition. Operator works the same way for clothes, colours and prints.

Kills are counted per weapon from raids and from TDM matches with a card (see stage 1b), from the first kill, also below the level a skin needs. A condition that is already met unlocks the skin at once. Kills count even if the raid is lost.

| Skin | Rifles and SMG | Kite P9 and SRR-200 |
|---|---|---|
| Desert Dune, Forest Grid, Urban Shard, Night Topo, Jungle Tiger | levels 2, 6, 12, 18, 24 | same |
| Matte Black | 25 kills | 15 kills |
| Amber Fade | 100 kills | 50 kills |
| Frost Circuit | 200 kills | 100 kills |
| **Gold Prestige** (legendary) | level 50 and 300 kills | level 50 and 150 kills |

Gold Prestige belongs to one gun at a time: each gun needs its own kills. The look follows [the reference](../../assets/source/progression/gold-prestige-reference.webp): black body with fine gold engraving, polished gold handguard and grip panel, gold rings on the magazine and muzzle. Draw the engraving ourselves.

Balaclava prints are legendary, bone-white drawings on the lower half of the mask that follow the knit: Stitched Smile at level 25, Fangs at 35, Skull at 45. Sources: [smiles](../../assets/source/progression/mask-smiles.webp), [skull](../../assets/source/progression/mask-skull.webp), [on the head](../../assets/source/progression/mask-skull-reference.webp).

Operator colours: black, grey, olive and tan from the start, the rest, camouflage and patches every few levels up to 28. What a profile wears now stays unlocked, weapon skins included.

## Stage 3

One story tree with 30 missions: Relay (3) opens Stitch and Broker, *Signal* needs one finished contact and opens Volt and Barrel, *Black box* needs two and opens Hound, *Last broadcast* needs four. Stitch, Broker, Volt and Barrel have 5 missions, Hound 4, Relay 6. Each contact except Relay forks into a hand-in path and a raid path; either opens the contact's finale, the other stays available. All available missions progress at once. Progress survives death. Items are handed in from the stash, a few at a time.

Daily: 3 missions (one hand-in, one combat, one simple), 250 XP and 10,000 cr each. Weekly: 3 missions, 1,000 XP and 50,000 cr each. Story: about 600 XP on average.

| Contact | Finale perk |
|---|---|
| Relay | containers are searched in 85% of the time |
| Stitch | bandage heals 24 (20), medkit 60 (50) |
| Broker | gear sells for 12% (10%) |
| Volt | crates open in 8 and 12 min (10 and 15) |
| Barrel | reload takes 94% of the time |
| Hound | 115 stamina (100) |

Skills cost 1 point. The fork allows one of two. The last skill needs 4 points in its branch. A full reset costs 50,000 cr. Every skill has its own icon, drafted in [skill-icons.mjs](skill-icons.mjs).

| Step | Survival | Mobility | Scavenger |
|---|---|---|---|
| Start | Calm hands: healing 10% faster | Deep breath: stamina returns after 0.75 s (0.95) | Mission sense: marks nearby mission items |
| Middle | Field walk: 40% walking speed while healing (25%) | Second lung: stamina returns 10% faster | Light fingers: vests, helmets and packs search faster |
| Middle | Thick skin: bleeding takes 1 HP per 1.5 s (1 s) | Quick draw: weapon swap 10% faster | Appraiser: rarity colour shows before the item |
| Fork | Plate carrier: plates 15% faster | Runner: sprint costs 8% less | Night shift: base works 10% faster |
| Fork | Deep pouch: 5 per quick slot (4) | Mule: 38 kg limit (35) | Extra shelf: 18 stash cells |
| End | Field kit: medkits stop bleeding | Second wind: sprint again at 15 stamina (30) | Safe pocket: one 1x1 item survives death, no gold |

Perks and skills are off in TDM. None raises damage, armour or maximum health.

New items, found only in raids. They replace part of the current loot, so a successful average raid stays near 80,000 cr.

| Item | Size | Value | Item | Size | Value |
|---|---|---:|---|---|---:|
| CPU | 1x1 | 7,000 | Weapon parts | 1x1 | 4,000 |
| Hard drive | 1x1 | 12,000 | Gun oil | 1x1 | 2,500 |
| Power cell | 2x1 | 9,000 | Optical lens | 1x1 | 8,000 |
| Copper wire | 1x1 | 2,000 | Old watch | 1x1 | 11,000 |
| Antibiotics | 1x1 | 5,000 | Silver case | 1x1 | 16,000 |
| Blood sample | 1x1 | 3,000 | Secret documents | 1x1 | 20,000 |
| Surgical kit | 2x1 | 14,000 | Operator tag | 1x1 | 6,000 |

## Stages 4 to 6

Rooms open at levels 1, 4, 8, 12, 18 and 26 for 0, 50,000, 100,000, 170,000, 250,000 and 400,000 cr. Stash: 72, 108, 144, 189 and 243 cells at levels 1, 5, 12, 20 and 30 for 0, 60,000, 150,000, 300,000 and 600,000 cr. Existing profiles get enough room for everything they own. The base is a dark bunker in the style of the menu hangar.

Modules (one per room, 3 levels): Crate bench (10 or 15 min), Workshop (12 min), Ammo press (8 min), Medical station (8 min), Armor bench, Comms room. Time also passes while the game is closed.

A crate reveals its items one by one, the best last. Violet gets a glow and a short sound, gold gets rays, a light sweep and a success sound. A click skips it, and reduced motion shows the result at once.

Barrels: Long (+20% range, +15% bullet speed, 12% slower aiming), Short (12% faster aiming, -20% range), Heavy (-12% recoil, 8% slower aiming, +0.8 kg). Barrel's mission with 50 kills opens them. Making one costs 6 weapon parts, 2 microchips and 20,000 cr.
