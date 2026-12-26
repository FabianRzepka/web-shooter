# Economy and progression

[Task index](README.md) · [Agent guide](AGENT_GUIDE.md) · [Combat balance](BALANCE.md) · [Blender and HUD](BLENDER.md)

Use this page for design targets, prices, loot values, XP and the reasons behind economy decisions. Check the runtime code when changing values and update this page in the same change. The currency is credits (cr).

## Where to make changes

| Concern | Implementation |
|---|---|
| Base prices, valuables, condition and resale | [rules.js](../src/rules.js) — `prices`, `items.value`, `itemInfo`, `buyback`, `sellPrice`, `saleValue` |
| Catalog, quantities, purchase | [shop.js](../src/shop.js) — `categories`, `offer`, `batches`, `trade` |
| What every level opens | [unlocks.js](../src/unlocks.js) — `unlocks`, `itemLevel`, `openedBetween`, `nextUnlocks` |
| Conditions of skins and clothes | [unlocks.js](../src/unlocks.js) — `skinKills`, `skinState`, `lookState`, `keepWorn` |
| TDM cards and kills per weapon | [cards.js](../src/cards.js) — `cardLimit`, `cardTime`, `cardXP`, `refill`, `settleMatch`, `countKill` |
| Loot pools and key chance | [loot.js](../src/loot.js) — `rollSupply`, `finds`, `tagChance` |
| Missions and their rewards | [missions.js](../src/missions.js) — `story`, `pools`, `taskPay`, `record`, `handIn`, `collect`, `renew`. Screens in [missionView.js](../src/missionView.js) |
| Skills and contact perks | [skills.js](../src/skills.js) — `skills`, `contactPerks`, `resetPrice`, `perksOf`. Screen in [skillView.js](../src/skillView.js), plain values in `plainPerks` of [rules.js](../src/rules.js) |
| Rooms, base levels and modules | [base.js](../src/base.js) — `rooms`, `stashLevels`, `modules`, `buyRoom`, `buyStash`, `placeModule`, `stashFits`, `storeAll`, `grantStash`. Screens in [baseView.js](../src/baseView.js) and [baseScene.js](../src/baseScene.js) |
| Recipes, crates, repairs, module levels | [production.js](../src/production.js) — `recipes`, `crates`, `cratePool`, `repairShare`, `upgrades`, `levelSpeed`, `startJob`, `takeJob`. The Credit rig is `rigRates` and `rigHours` in [base.js](../src/base.js) |
| Starting money and legacy saves | [profile.js](../src/profile.js) — `startingCredits`, `economyScale`, `economyVersion` |
| Levels, ranks and points | [ranks.js](../src/ranks.js) — `levelStep`, `progress`, `ranks`, `pointsAt`, `credit`. Screens in [career.js](../src/career.js) |
| XP values and calculation | [rules.js](../src/rules.js) — `xpRewards`, `killXP`, `extractionXP` |
| Crediting XP and selling | [game.js](../src/game.js) — `reportHit`, `bag`, `finish`, `sellOne`, `sell` |
| Formatting | [money.js](../src/money.js) — `credits(n, compact)` displays 52,000 cr or 1.23M cr |

## Current rules

- A new profile receives **100,000 cr** and a Kite P9. Legacy credits are multiplied by 60 once when the profile upgrades to `economyVersion` 2.
- The account level puts an item on sale, see [Shop levels](#shop-levels). There is no unlock fee. A first Spark AR costs 52,000 cr from level 7. Found equipment can be used at any level.
- Everything a profile unlocked with the old fee stays on sale below its level (`account.unlocked`). The golden key never had a fee, so profiles from before `economyVersion` 3 keep it on sale too.
- Valuables with a `value` field sell for full value. Equipment sells for 10% of its evaluated price, rounded to whole credits. Condition, remaining rounds and stack count can change that price. A found Spark sells for 5,200 cr and five full rifle magazines sell for 2,250 cr.
- Stackable magazines, medkits, bandages and plates support purchases of 1, 5 or 10. Stash stacks hold up to five. Right-click Sell handles individual items. The bulk action sells valuables and leaves what open missions still ask for (`spares`).
- The golden key has a 0.4% roll per eligible container. Lockers and the barracks are excluded. About 7.5% of fully searched raids hold a key, simulated over 30,000 raids without the safe and the sealed room.

## Shop levels

Level 1 opens Kite P9, K-1 helmet, Basic vest, Scout pack, Mag pouch, Red dot, Medkit, Plate, Bandage, Gold token, Aurora core. After that a level opens one item at a time. The levels missing in this table open skins and clothes, listed [below](#skins-and-clothes). Rooms, base levels and decorations open beside these items, see [Base](#base).

| Level | Total XP | New in the shop |
|---:|---:|---|
| 2 | 300 | Combat knife |
| 3 | 655 | Honey Badger |
| 4 | 1,065 | Repair kit |
| 6 | 2,050 | Angled grip |
| 7 | 2,625 | Spark AR |
| 8 | 3,255 | Light vest |
| 9 | 3,940 | Skeleton stock |
| 10 | 4,680 | K-2 helmet |
| 12 | 6,325 | Scope ×2.0 |
| 13 | 7,230 | Muzzle brake |
| 14 | 8,190 | Chest rig |
| 15 | 9,205 | Ember K7, Extended mag |
| 16 | 10,275 | Field pack |
| 18 | 12,580 | Echo suppressor |
| 20 | 15,105 | SRR-200 |
| 21 | 16,450 | Heavy vest |
| 23 | 19,305 | Vertical grip, Zoom optic ×6 |
| 26 | 24,000 | K-3 helmet |
| 28 | 27,405 | Green dot |
| 30 | 31,030 | Military pack |
| 32 | 34,875 | Golden key |
| 34 | 38,940 | Tactical stock |
| 37 | 45,450 | Light bolt |
| 41 | 54,900 | Phantom suppressor |

Magazines go on sale with their first gun and are not listed as a separate unlock: Pistol mag with the Kite P9, SMG mag with the Honey Badger, Rifle mag with the Spark AR and Sniper mag with the SRR-200. The Extended mag comes with the Ember K7. One table, `unlocks`, feeds the shop, the next five unlocks on the Play tab, the ranks view and the level-up screen. The first test build with levels opened some items earlier. Its profiles (`economyVersion` 3) keep what their level had already opened.

## Shop catalog

The tables cover each entry in `categories`. Shop level is the account level that puts the item on sale. Prices refer to one unit at full condition. A dash means no historical shop price on record. For weapon performance and armor protection see [Combat balance](BALANCE.md).

### Weapons

| Item | ID | Price (cr) | Shop level | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| Kite P9 | `kite` | 18,000 | 1 | 1,800 | 210 |
| Honey Badger | `badger` | 42,000 | 3 | 4,200 | — |
| Spark AR | `spark` | 52,000 | 7 | 5,200 | 640 |
| Ember K7 | `ak` | 64,000 | 15 | 6,400 | 780 |
| SRR-200 | `summit` | 95,000 | 20 | 9,500 | 1,100 |
| Combat knife | `knife` | 9,000 | 2 | 900 | — |

### Gear

| Item | ID | Price (cr) | Shop level | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| K-1 helmet | `lightHelmet` | 14,000 | 1 | 1,400 | 160 |
| K-2 helmet | `helmet` | 32,000 | 10 | 3,200 | 280 |
| K-3 helmet | `heavyHelmet` | 68,000 | 26 | 6,800 | 480 |
| Basic vest | `basicVest` | 12,000 | 1 | 1,200 | 135 |
| Light vest | `lightVest` | 28,000 | 8 | 2,800 | 235 |
| Heavy vest | `vest` | 58,000 | 21 | 5,800 | 390 |
| Scout pack | `scout` | 9,000 | 1 | 900 | 150 |
| Field pack | `pack` | 34,000 | 16 | 3,400 | 320 |
| Military pack | `militaryPack` | 85,000 | 30 | 8,500 | new |
| Mag pouch | `lightPouch` | 6,000 | 1 | 600 | new |
| Chest rig | `chestRig` | 28,000 | 14 | 2,800 | new |

### Attachments

| Item | ID | Price (cr) | Shop level | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| Red dot | `reflex` | 12,000 | 1 | 1,200 | 165 |
| Green dot | `greenDot` | 45,000 | 28 | 4,500 | — |
| Scope ×2.0 | `scope` | 28,000 | 12 | 2,800 | 230 |
| Zoom optic ×6 (SRR-200) | `zoomScope` | 36,000 | 23 | 3,600 | — |
| Vertical grip | `grip` | 24,000 | 23 | 2,400 | 90 |
| Angled grip | `angle` | 14,000 | 6 | 1,400 | 95 |
| Echo suppressor | `silencer` | 34,000 | 18 | 3,400 | 195 |
| Phantom suppressor | `phantom` | 62,000 | 41 | 6,200 | — |
| Muzzle brake | `comp` | 18,000 | 13 | 1,800 | — |
| Skeleton stock | `lightStock` | 12,000 | 9 | 1,200 | — |
| Tactical stock | `heavyStock` | 40,000 | 34 | 4,000 | — |
| Light bolt | `quickBolt` | 40,000 | 37 | 4,000 | — |

Handguard modules (Range chip `rangeChip`, Quick chip `quickChip`, Stable chip `stableChip`) are not for sale. They drop only in the barracks safe (25%), in the sealed room of the bunker (12%) and in a supply drop (15%), see `moduleChance` in [loot.js](../src/loot.js). The Workshop makes them after Barrel's mission Masterpiece (50 kills) for 4 Weapon parts, 1 Microchip, 20,000 cr and two more parts: Optical lenses for the Range chip, CPUs for the Quick chip and Power cells for the Stable chip. Their value of 70,000 cr only sets what they sell for, 7,000 cr.

### Supplies

| Item | ID | Price (cr) | Shop level | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| Medkit | `med` | 6,500 | 1 | 650 | 65 |
| Plate | `armor` | 6,500 | 1 | 650 | 85 |
| Bandage | `bandage` | 1,800 | 1 | 180 | 30 |
| Repair kit | `repair` | 14,000 | 4 | 1,400 | 120 |
| Rifle mag | `energy` | 4,500 | 7 | 450 | 75 |
| Pistol mag | `pulse` | 1,800 | 1 | 180 | 30 |
| Sniper mag | `ridge` | 2,400 | 20 | 240 | 20 |
| SMG mag | `badgerMag` | 4,000 | 3 | 400 | — |
| Extended mag | `bigMag` | 9,000 | 15 | 900 | — |
| Frag grenade | `frag` | not for sale | — | 900 | — |

### Valuables

| Item | ID | Price (cr) | Shop level | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| Golden key | `goldKey` | 200,000 | 32 | 20,000 | 10,000 |
| Gold token | `coin` | 5,000 | 1 | 5,000 | — |
| Aurora core | `core` | 40,000 | 1 | 40,000 | — |

These valuables come only from raids. They replace part of the Gold tokens, Microchips and Aurora cores, see `finds`. A raider carries an Operator tag in a quarter of the raids, the one at the exit always. Hound asks for tags in the story, and one daily and one weekly mission do too (1 and 3 tags).

| Item | ID | Value (cr) | Found in |
|---|---|---:|---|
| Microchip | `gear` | 9,000 | every maintenance crate, field containers, lockers, trunks |
| Copper wire | `wire` | 2,000 | maintenance crates, field containers, trunks |
| Gun oil | `oil` | 2,500 | armory crates, trunks |
| Blood sample | `blood` | 3,000 | medical crates, lockers |
| Weapon parts | `weaponParts` | 4,000 | armory crates, field containers |
| Antibiotics (also heals 35 and stops bleeding in 2.5 s) | `antibiotics` | 5,000 | medical crates, lockers |
| Operator tag | `tag` | 6,000 | raiders |
| Energy drink (+40 stamina and 50% faster recovery for 90 s, 1.6 s to drink) | `energyDrink` | 1,800 | field containers and maintenance crates 10%, lockers and trunks 12%, medical crates 8% |
| CPU | `cpu` | 7,000 | maintenance crates, field containers, trunks |
| Optical lens | `lens` | 8,000 | armory crates |
| Power cell | `powerCell` | 9,000 | maintenance crates, field containers |
| Old watch | `watch` | 11,000 | field containers, lockers and trunks |
| Hard drive | `drive` | 12,000 | maintenance crates, field containers |
| Surgical kit | `surgicalKit` | 14,000 | medical crates, lockers |
| Silver case | `silverCase` | 16,000 | field containers, lockers and trunks |
| Secret documents | `documents` | 20,000 | field containers, lockers and trunks |

Bots now and then carry one more of these (`prizes` and `dropPrize` in [loot.js](../src/loot.js)). In half of these drops it is something a mission in progress still asks for, if the pool has it.

| Bot | Chance | Pool | Average worth of a kill (cr) |
|---|---:|---|---:|
| Guard | 4% | Antibiotics, Blood sample, Gun oil, Copper wire, CPU, Weapon parts, Optical lens | 160 |
| Raider | 15% | Optical lens, Power cell, Old watch, Hard drive, Surgical kit, Silver case | 1,630 |
| Raider at the exit, in one raid out of four | 100% | Hard drive, Old watch, Silver case, Surgical kit, Secret documents, Military crate | 14,080 |

The averages follow from the weights and leave out the choice for missions and the Operator tag. Microchips and the crates of the contacts never come from bots.

## Inventory space

Items can lie turned by a quarter. **R** turns the item under the cursor, also during a drag, and the right-click menu has *Rotate*. An item that fits only on its side is put that way. Only the layout knows how an item lies: `p.cells`, `stashCells`, `caseCells` and `vaultMarks` hold its id with `^` in front (`markOf` in [rules.js](../src/rules.js)), and lists of items always hold plain ids. Within one grid an item bigger than one cell never changes places with another one, so nothing jumps away from under the cursor. Between two grids items of the same shape still swap.

An empty quick slot shows only its key and belongs to nobody. A found supply without a slot takes over an empty one, the last first (`freeQuick`). The icons above the stash show one kind of things at a time, moved together (`groupOf` in [cases.js](../src/cases.js)).

Storage is a grid filled row by row: six cells wide for the backpack and containers, nine for the stash (`STASH_COLUMNS`, `setColumns`/`columnsOf`). Grids are drawn as joined squares. Each item has a `width` and `height` in `items` ([rules](../src/rules.js)); stacks and worn variants inherit them. Fit checks use `room()`, which packs largest items first. `layout()` in [profiles](../src/profile.js) repacks in the same order, so a passed check always gets a place.

| Size | Items |
|---|---|
| 4×2 | SRR-200 sniper |
| 3×2 | Spark AR, Ember K7 |
| 2×2 | Honey Badger SMG, all vests, all helmets, all backpacks |
| 2×1 | Kite P9, medkit, gold bar, repair kit, both pouches |
| 1×1 | Magazines, plates, bandages, attachments, combat knife, other valuables |

Pockets without a pack are one row (6×1), so rifles, SMGs, vests and helmets need a pack. The Scout pack has two rows (12 cells), the Field pack has four (24), and the Military pack has seven (42). Rarity controls the inventory glow. The black Field pack has a violet glow and the olive Military pack has a gold glow. The 4.5 kg Military pack costs more in the shop for its extra 18 cells over the Field pack.

Lockers upgrade 12% of Field pack rolls to a Military pack. The base Field pack roll is 1 in 12, giving a 1% Military pack chance per locker. A raid on Outpost has 7.6 lockers on average, and searching all containers gives about a 7% chance of at least one (30,000 simulated raids). This keeps the total backpack chance unchanged. Other containers and raiders do not drop the Military pack.

Lockers, armory crates and supply crates each have an 8% chance of an extra Combat knife. It comes on top of the other rolls. The knife has its own slot beside quick use (`p.worn.melee`), so it takes no backpack cell while worn.

A vehicle trunk is 6×2. Other containers add rows until their loot fits. Magazine slots sit above quick use and take only magazines, one per slot: 1 slot without a pouch, 2 with a Mag pouch, 4 with a Chest rig (`magSlots`, `p.mags`). Picked-up magazines fill free slots first. Reloads take from the slots before the backpack, and the spent magazine returns to a free slot. A smaller pouch spills extra magazines to the backpack. Quick-use slots hold up to `quickLimit` (4) units each, and the surplus goes to the backpack. The player chooses what the four slots hold (`p.quickSlots`): any of `quickTypes`, so also antibiotics, a surgical kit, an energy drink or a repair kit, two of each (`looseLimit`). A type without a slot stays in the backpack, and what a slot held returns there or to the stash when another type takes it over. In a slot antibiotics, surgical kits and drinks count as gear, not as loot. Old saves move items that no longer fit in the backpack, plus quick-use surplus, to the stash. Search time grows with an item's area (`searchTime` in [loot](../src/loot.js)).

Frag grenades decide fights, so they are a rare find of violet grade. No shop sells them, the base has no recipe and its crates never hold one. Their quick slot holds two (`fragLimit`). Without a slot G takes them from the backpack or the pockets. An extra roll (`fragChance`) puts one into 3% of armory crates, 25% of the barracks safes and 20% of the sealed rooms in the bunker. A supply drop always holds one, and 3% of the raiders carry one (`raiderFrag`). The price of 9,000 cr in the rules only sets what a found one sells for. Older profiles keep their grenades and finished work on the Production bench. An Extended mag lies in 12% of armory crates.

## Difficulty

The player picks the difficulty of a raid on the mission map (`difficulties` in [difficulty.js](../src/difficulty.js)). The choice stays in the browser and not in the profile. Without one, players up to level 5 start on Easy and the others on Normal.

| Difficulty | Opens at level | Bots | Loot | Valuables of a full clear |
|---|---:|---:|---|---:|
| Easy | 1 | 10 guards, 2 raiders | No violet or gold items except Gold tokens, and every other valuable is missing with a chance of 25% | 84,000 cr |
| Normal | 3 | 16 guards, 3 raiders | As in the tables | 154,000 cr |
| Hard | 12 | 16 guards, 3 raiders | 30% of the containers hold one more find | 203,000 cr |

The valuables are averages over 6,000 simulated raids with `stockPlace`, with gold zones and without the safe, the sealed room and the bots. Easy raids are `basic`: `plain` takes violet and gold items out of containers, off guns and from what bots drop, keys and keycards included. The barracks safe and the sealed room stay closed and take no key, and there is no supply drop and no gold zone. The entry crate stays the same. XP per kill, search and extraction does not change, but there are fewer kills and less to carry out. [Combat balance](BALANCE.md) describes the bots.

Missions follow the difficulty (`tier` in [missions.js](../src/missions.js)). A raid below it does not move the raid goals of a mission. Items for a hand-in count wherever they come from, but violet and gold ones are not found on Easy.

| Missions | Raids that count |
|---|---|
| The first three of Relay, First aid, Clean supplies, Opening offer, Good haul and all daily missions | Any |
| The rest of Stitch and Broker, Signal, Volt, Barrel and all weekly missions | Normal or Hard |
| Hound and Last broadcast | Hard |

The XP of the story missions before them is always enough to open the difficulty that a mission needs, and a test keeps it so.

## Kit cards

A kit card lends a whole kit for one raid (`issues` in [issue.js](../src/issue.js)). The own kit stays in the base. The main menu shows which cards are ready (`menuCards`). The briefing before a raid shows every card with its gun, gear and ammunition (`issuePicker`), and the player picks one there, on any difficulty.

| Card | Where it comes from | Kit | Price in the shop | Supplies the player keeps |
|---|---|---|---:|---:|
| Blue | One a day, until local midnight | Honey Badger with a Red dot, K-1, Light vest, Mag pouch, Scout pack | 135,600 cr | 24,600 cr |
| Violet | All three daily missions collected, up to 3 wait | Spark AR with a Red dot and a Vertical grip, K-2, Heavy vest, Mag pouch, Field pack | 256,600 cr | 38,600 cr |
| Gold | All three weekly missions collected, up to 2 wait | Ember K7 with a Green dot, a Vertical grip and an Echo suppressor, K-3, Heavy vest, Chest rig, Field pack | 405,100 cr | 50,100 cr |

The gun, its parts and everything worn go back after the raid (`keptOf`), wherever the player has put them. The attachments of the borrowed gun are locked (`lentInHand`, `lentAt` in [rules.js](../src/rules.js)), so nothing goes on or off it. An arrow marks it in the inventory and on the weapon slot of the HUD. Supplies, magazines and everything found stay and go to the stash, even past its size. If the player kept the gear, every extraction with a blue card would add 111,000 cr of equipment, and the shop would lose much of its purpose. The way it is, a card takes the risk away but nobody owns a better gun because of it. That is also why the cards need no level.

A card is used when the raid starts, however it ends. A loss or a closed tab costs nothing else. The safe case comes along. It takes everything but the borrowed gun and gear (`vaultTakes`). The cards are saved in `account.passes`.

## Briefing

The briefing stands between the mission map and the raid. A bar shows whether the kit has a rifle, a helmet, a vest, two spare magazines for the main gun, a medkit and a bandage (`checksOf` in [ready.js](../src/ready.js)). Gaps are only marked, the raid starts with any kit. A click on one offers what the stash and the cases hold and what the shop sells at the player's level, at the normal shop prices. The button Fill gaps takes everything it can from the stash and buys the missing magazines, medkits and bandages. It never buys a gun, a helmet or a vest, because those cost most of a new player's credits.

## Supply drop

One raid in five has a supply drop (`dropChance` in [airdrop.js](../src/airdrop.js)). A plane leaves a crate with 44 to 56% of the raid time left. It falls for 24 seconds onto one of ten open spots, 35 to 150 m from the player, and violet smoke and a marker on the map show it. The nearest guard with nobody in sight leaves the post for it (`dropGuard`), and raiders come for it as before. It holds a Collector crate in 40% and a Military crate otherwise, a Golden key in 20%, a Bunker keycard in 20% (`dropShare` in [loot.js](../src/loot.js)), one of Old watch, Hard drive, Silver case, Surgical kit or Secret documents, a Frag grenade, an Energy drink, one good piece of gear and in 15% a handguard module. That sells for about 56,000 cr, averaged over 40,000 rolls without the module, or 11,000 cr per raid once the chance is counted in.

## Example loadouts

These totals use current unit prices.

| Loadout | Contents | Cost (cr) |
|---|---|---:|
| Budget | Kite P9, K-1 helmet, Basic vest, 2 × Bandage, 2 × Pistol mag | 51,200 |
| Mid | Spark AR, Red dot, K-2 helmet, Light vest, Scout pack, 2 × Medkit, 3 × Rifle mag | 159,500 |
| Heavy | Ember K7, Scope ×2.0, Vertical grip, K-3 helmet, Heavy vest, Field pack, 3 × Medkit, 4 × Rifle mag | 313,500 |

## Raid rewards

| Event | Current XP | Before the rescale |
|---|---:|---:|
| Patrol kill | 15 | 100 |
| Raider kill | 40 | 100 |
| Headshot kill bonus | +10 | 0 |
| First search of a container in the raid | 5 | 0 |
| Successful extraction | 250 | 0 |
| Extracted bag contents | 1 per full 1,000 cr of sale value | 0 |

Death or timeout retains earned kill XP and gives no extraction bonus. Eight patrol and three raider kills give 240 base XP, excluding headshot bonuses. A successful extraction with 50–100 loot XP and 60–100 search XP gives 360–450 XP before kills. This example uses the population before the bigger map. A raid now has 16 guards and three raiders.

## Levels and ranks

The level follows from the total XP in the profile, so saves have no extra field and older profiles start at the level their XP is worth. Going from a level to the next costs `300 + 55 × (level − 1)` XP: 300 XP for level 2, 2,940 XP for level 50 and 79,380 XP in total. Every 5 levels bring a new rank and one point, 10 points in total. Points buy [skills](#skills-and-perks). Levels open the shop and do not change prices or combat.

| Level | Rank | Points | Total XP | XP to the next level | Average raids |
|---:|---|---:|---:|---:|---:|
| 1 | Recruit | 0 | 0 | 300 | 0 |
| 5 | Private | 1 | 1,530 | 520 | 5 |
| 10 | Corporal | 2 | 4,680 | 795 | 14 |
| 15 | Sergeant | 3 | 9,205 | 1,070 | 27 |
| 20 | Staff Sergeant | 4 | 15,105 | 1,345 | 45 |
| 25 | Master Sergeant | 5 | 22,380 | 1,620 | 67 |
| 30 | Lieutenant | 6 | 31,030 | 1,895 | 93 |
| 35 | Captain | 7 | 41,055 | 2,170 | 123 |
| 40 | Major | 8 | 52,455 | 2,445 | 157 |
| 45 | Colonel | 9 | 65,230 | 2,720 | 195 |
| 50 | Commander | 10 | 79,380 | — | 237 |

The raid counts come from an earlier simulation of 40,000 raids per player type with the current XP values and `rollSupply`. The extraction rate, kills and searched containers are assumptions, because the game does not record them. [Missions](#missions) add XP on top.

| Player | Extraction rate | Average XP per raid | Raids to level 7 | Raids to level 10 | Raids to level 50 |
|---|---:|---:|---:|---:|---:|
| Weaker | 35% | 171 | 15 | 27 | 464 |
| Average | 55% | 335 | 8 | 14 | 237 |
| Good | 75% | 559 | 5 | 8 | 142 |

The firing range gives no XP. Reloading the page during a raid loses the XP of that raid.

## Missions

The story has 36 missions from six contacts and pays 200–1,800 XP each, about 620 XP on average, plus credits. Each contact except Relay forks into a path with items and a path with raids; either opens the last mission. *Hash power* from Volt is a side mission that opens nothing: extract with a graphics card found in that raid, which the player keeps. Five more side missions belong to one location each: *Ward round* (Hospital), *Stocktaking* (Depot), *Night shift* (Works), *Inspection* (Barracks) and *Going under* (Bunker). Searches and kills count only there (`goal.at`). They pay 500 to 700 XP and 20,000 to 60,000 cr, and *Stocktaking* from Broker also gives one Bunker keycard. Otherwise only the last mission of each contact pays with an item (`gives`): one crate, and two for *Last broadcast*. Four of the ten simple daily missions name a location too. *Signal* needs one finished contact, *Black box* two and *Last broadcast* four. Three daily missions pay 250 XP and 10,000 cr each and change at local midnight. Three weekly missions pay 1,000 XP and 50,000 cr each and change on Monday. The golden operator in the base raises the credits of both to 11,000 and 55,000 cr. A finished mission that nobody collected is paid when the list changes.

At most two story missions are in progress at once (`takenLimit`). The player takes them, and one put aside keeps its progress. A finished one frees its place before the reward is collected, and a lone available mission is taken without asking. Older saves keep the two that are the furthest. Daily and weekly missions need no choice.

Every weekly mission also pays with a crate of its contact (`weeklyCrates`). The strip above the pages of the Missions tab lists the missions in progress, free places and everything that pays or takes items now.

The missions in progress move on together. Kills, first searches of containers, healing and extractions count in raids only, not in TDM or on the firing range, and stay after death. Items are handed in from the stash, a few at a time. The rewards wait until the player collects them. The profile keeps everything in `account.missions`.

## Base

Rooms and base levels open by level and are bought one after another in the Base tab.

| Room | Level | Price |
|---|---:|---:|
| 1, stash and computer | 1 | free |
| 2 | 4 | 50,000 cr |
| 3 | 8 | 100,000 cr |
| 4 | 12 | 170,000 cr |
| 5 | 18 | 250,000 cr |
| 6 | 26 | 400,000 cr |

| Base level | Player level | Rooms | Price | Stash cells | Look of the bunker |
|---:|---:|---:|---:|---:|---|
| 1 | 1 | 1 | free | 72 | Raw concrete |
| 2 | 5 | 2 | 60,000 cr | 108 | Proper lamps and cables |
| 3 | 12 | 3 | 150,000 cr | 144 | Lit hall, and the drone |
| 4 | 20 | 5 | 300,000 cr | 189 | Renewed hall |
| 5 | 30 | 6 | 600,000 cr | 243 | Trophies |

The base level was the level of the stash at first and is still saved as `account.base.stash` (`stashLevels`). A profile keeps the level it has, even with fewer rooms than the table asks for. Only the next level waits for them.

| Module | Price in the shop |
|---|---:|
| Crate bench | 20,000 cr |
| Production bench | 25,000 cr |
| Armor bench | 25,000 cr |
| Workshop | 35,000 cr |
| Credit rig | 80,000 cr |

Rooms and base levels cost 2,080,000 cr together, all five modules 185,000 cr more. The module prices are a first proposal. Every bought room adds a row of 9 cells to the stash, 45 with all rooms. The Extra shelf skill adds 18 cells to any stash.

- **Full stash.** The shop, transfers and "Store all" stop when the grid has no place for an item. After a raid the loot stays in the backpack, the pockets and the safe case, and the player decides what to sell, store or take along (`settle` in [profile.js](../src/profile.js)). Only the loot of a raid with a kit card goes straight to the stash, because the operator wears the own kit again. A stash can hold more than its limit after a skill reset, when an attachment or a gun comes back in an exchange, or when supplies leave a shrunken quick slot. It then shows every item, gives them out and takes in nothing new.
- **Older profiles** had an endless stash. They start with the smallest size that holds everything they own, at no cost. A profile with more than 243 cells of items keeps that space in `account.base.kept`.
- **Modules.** Rooms 2 to 6 hold one module each and there are five kinds: Crate bench, Workshop, Production bench, Armor bench and Credit rig. The shop sells each of them once, under *Base*, as soon as the player owns room 2. A module that a player used while they were still free stays theirs. Placing and swapping is free, and a module keeps its level or graphics cards. A module with work in its queue or under upgrade cannot leave the base until everything is collected.

### Work

Work runs in real time, also while the game is closed. Jobs of one module wait for each other. Finished things stay in the module until the player collects them, and they need a place in the stash. A clock that was moved back never makes a wait longer than the work itself.

| Module | Time | Work |
|---|---:|---|
| Crate bench | 10 / 15 min | opens a Sealed crate (3 items), a Military crate (4 items) or a [crate of a contact](#swaps-and-crates) |
| Workshop | 12 min | attachments from Weapon parts, Gun oil, Copper wire and Optical lenses, handguard modules after Masterpiece |
| Production bench | 8 min | magazines, bandages, medkits, plates, repair kits and Energy drinks, at level 2 also Extended mags, at level 3 the Surgical kit (full health, stops bleeding, 5 s) |
| Armor bench | 10 min | repairs a vest or helmet from the stash for 40% of the value it lost, strips a gun into 1 to 4 Weapon parts and gives its attachments back |
| Credit rig | — | 1,500 / 2,500 / 3,500 cr per hour with 1 / 2 / 3 graphics cards, full after 8 hours |

Every recipe costs more than the things sell for and, apart from the handguard modules that no shop has, less than in the shop, so making gear is useful but never a way to earn. The table is `recipes`.

Levels 2 and 3 of a module cost 40,000 cr and 100,000 cr with parts of its own, so no single part holds up the whole base (`upgradeParts`):

| Module | Level 2 | Level 3 |
|---|---|---|
| Crate bench | 3 Weapon parts, 2 Gun oil, 2 Microchips | 3 Microchips, Silver case, Secret documents |
| Workshop | 3 Weapon parts, 3 Gun oil, 2 Microchips | 2 Optical lenses, 4 Microchips, Hard drive |
| Production bench | 3 Copper wire, 3 Blood samples | Power cell, 3 Microchips, Surgical kit |
| Armor bench | 3 Weapon parts, 3 Copper wire | 5 Weapon parts, 3 Microchips, 2 Operator tags |
| Drone | 3 Copper wire, 2 CPUs, 2 Microchips | 4 CPUs, 4 Microchips, 2 Power cells |

Each level adds a place in the queue, up to three, and shortens the work to 90% and 80%. In the Workshop and the Production bench they also open recipes. Volt takes 20% off crates. The Credit rig has no levels.

Credits and parts are paid at once, then the builders need 5 minutes for level 2, 10 minutes for level 3 and 5 minutes for every base level (`buildMinutes`, `stashMinutes`). The time runs in raids and while the game is closed. The module works at its old level meanwhile and cannot leave the base.

An installed graphics card stays in the rig. Installing another one, or taking the rig out of its room, pays out what it has earned so far.

### Swaps and crates

Three contacts offer a swap each in the Missions tab ([swaps.js](../src/swaps.js)). The offers are random, change every 6 hours and work once. The first one can be paid from the stash where possible. Each takes a pack of common parts, mostly Microchips, CPUs and Copper wire, for one or two rarer things. What a swap gives is worth 45 to 90% of what it takes, also when the dealer pays 140% or a crate is opened, so no swap earns credits (`test/swaps.test.js`).

Three crates come only from swaps and missions. Opening takes 15 minutes at the Crate bench (`crates` in [production.js](../src/production.js), weights in percent).

| Crate | Sells for | Items | Contents | Average sale value of the contents |
|---|---:|---:|---|---:|
| Electronics crate `techCrate` | 28,000 | 3 | Power cell 34, Hard drive 32, Optical lens 28, Graphics card 5, Aurora core 1 | 33,000 |
| Gunsmith crate `gunCrate` | 14,000 | 4 | Weapon parts 46, Optical lens 12, attachments 39, handguard modules 3 | 17,000 |
| Collector crate `rareCrate` | 34,000 | 3 | Old watch 33, Silver case 26, Gold token 24, Secret documents 14, Aurora core 3 | 39,000 |

### Stash cases

Cases make room in a full stash ([cases.js](../src/cases.js)). A case is an item that lies in the stash, takes a few of its cells and holds many more, but only one kind of things. The shop sells them on the shelf *Base*, and the button *Buy case* above the stash leads there. A player can own two of each. The second one is an item of its own (`partsCase2`) and keeps its own contents.

| Case | Holds | Level | Price | Parts | Takes | Cells inside |
|---|---|---:|---:|---|---:|---:|
| Parts case `partsCase` | parts, chips, crates and other valuables | 20 | 250,000 | 5 Microchips | 4 | 30 |
| Supply case `supplyCase` | magazines, medical supplies, plates, attachments | 28 | 250,000 | 5 CPUs | 4 | 30 |
| Weapon case `weaponCase` | guns, vests, helmets, packs, pouches, knives | 36 | 500,000 | 8 Weapon parts | 6 | 54 |

All six add 200 cells for 2,000,000 cr. A click opens the window of a case, which can be moved by its title. Items are dragged in and out, also straight onto the tile in the stash. Ctrl + click moves an item between the open case and the stash, and *Fill from stash* puts in everything that belongs there. Nothing goes into a case on its own. Missions, swaps, upgrades, recipes, decorations and the bulk sale count what lies in one (`held`, `spend`). A case never leaves the stash, so it cannot be carried, sold or lost in a raid. The contents are saved in `account.cases` and their places in `account.caseCells`. Profiles of the first build, with cases as tabs beside the stash, are converted by `readCases`.

### Generator

The generator stands beside the computer and needs no room. One Fuel canister fills 60 minutes, the tank holds three. Fuel burns only while the game is open and one of the three fuelled modules works, raids included. Without the game the usual time counts. Fuel in the tank also shortens the rest between two counted sets in the gym from five to four hours. The gym burns no fuel, because it rests nearly all the time and would empty the tank before the modules get any.

| Module level | Work time without fuel | Fuel | Work time with fuel |
|---:|---:|---:|---:|
| 1 | 100% | ×1.2 | 83% |
| 2 | 90% | ×1.35 | 67% |
| 3 | 80% | ×1.5 | 53% |

A flat bonus would have kept the gap between the levels as it was. The growing one widens it: level 3 is 25% faster than level 1 without fuel and 56% faster with it. The Crate bench, the Workshop and the Production bench use it. The Credit rig does not, so fuel never turns into credits, and neither does the Armor bench. A canister costs more to make than it sells for. The rules are in [generator.js](../src/generator.js).

### Safe case

The case under the pockets (`p.vault`, [vault.js](../src/vault.js)) survives death. It is a grid two cells wide and takes everything that fits, except gear borrowed with a kit card (`vaultTakes`). A Graphics card needs level 2, a helmet level 3. Magazines in it do not count for a reload. An older build finds the things it did not allow there in `aside` (`saveText`). Putting something in takes 5 seconds in a raid, taking it out none, and a key or a card opens its door from the case. After a raid everything stays inside until the player takes it out. The saved profile follows the case during the raid, so closing the tab neither loses nor doubles anything.

| Level | Player level | Price | Size |
|---:|---:|---|---|
| 1 | 1 | — | 1 × 1 |
| 2 | 10 | 80,000 cr, 2 Microchips | 2 × 1 |
| 3 | 25 | 350,000 cr, 5 Microchips, 5 Weapon parts | 2 × 2 |

The case is rented for 15,000 cr per 24 hours of real time, at most two days ahead, and the price is the same for every size (`rentVault`). A bought size stays. The computer rents it out in the tab *Safe case*, and the inventory only says where to go. Rent that runs out during a raid still counts until the raid ends. After that the things in the case move to the stash (`closeVault`).

### Decorations

The computer sells them in the tab *Decorations*. They stand in the hall and give credits and parts a use late in the game, most of them after level 30, when every room and base level is bought. Until then an outline with a lock shows their place, and a click on it opens the tab. The rules are in [decor.js](../src/decor.js).

| Decoration | Player level | Price | Parts | Bonus |
|---|---:|---:|---|---|
| Neon sign | 35 | 300,000 | 3 Power cells, 4 Copper wires, 5 Microchips | A fifth offer on the black market |
| Gym corner | 20 | 150,000 | 3 Weapon parts | +1 kg without slowdown, +3 stamina, more after a [set](#gym) |
| Motorcycle | 41 | 550,000 | 8 Weapon parts, 6 Gun oil, 5 CPUs | The black market changes every 2 h 30 min instead of 3 h |
| Golden operator | 50 | 1,500,000 | 3 Gold bars | +10% credits from daily and weekly missions |

They cost 2,500,000 cr together, and the levels of the gym another 650,000 cr. The bonus of the gym adds to skills and contacts (`perksOf`): with Mule the limit is 23 kg instead of 22, with Hound the stamina is 118 instead of 115. TDM and the firing range use an operator without it.

The other three bonuses never reach a raid (`decorBonus`). The motorcycle turns 8 rounds of the market a day into 9.6. The golden operator adds 1,000 cr to a daily and 5,000 cr to a weekly mission. With every one of them done that is 3,000 cr a day and 15,000 cr a week, 36,000 cr a week in total, so its credits alone pay back in about 42 weeks. Story missions and all XP stay the same.

### Gym

A set at the bar of the gym adds a boost to the bonus of the decoration ([training.js](../src/training.js), shown by [gymView.js](../src/gymView.js)). Every push lifts the bar, and it sinks all the time, faster with each repetition and each step. Pushes less than 80 ms apart do not count. A bar that falls back costs one of three tries, and a lost set can be repeated at once. The boost lasts for the next two raids, however they end, and a new set renews it. It does not add up.

| Condition | Gym level | Sets | Repetitions | Boost for two raids |
|---:|---:|---:|---:|---|
| 1 | 1 | — | 5 | +1 kg, +3 stamina |
| 2 | 2 | 3 | 6 | +1.5 kg, +5 stamina |
| 3 | 3 | 7 | 7 | +2 kg, +7 stamina |
| 4 | 4 | 14 | 8 | +3 kg, +9 stamina |

A set counts for the condition once every five hours (`setGap`), or every four with fuel in the generator (`fuelGap`), so somebody who plays two or three times a day has the last step in five to seven days. Sets in between only renew the boost, and the button says what the next set brings (`setGain`). After three days without a set the condition loses a step, and another one every two days, down to the first. The level of the gym only holds a step back, the sets stay.

| Gym level | Player level | Price | Parts | Look |
|---:|---:|---:|---|---|
| 1 | 20 | 150,000 | 3 Weapon parts | Bench, bag and dumbbells |
| 2 | 25 | 150,000 | 4 Weapon parts | A rack of dumbbells |
| 3 | 30 | 200,000 | 6 Weapon parts, 3 Gun oil | Kettlebells and a new mat |
| 4 | 35 | 300,000 | 8 Weapon parts, 2 CPUs | Light and gold trim |

The whole gym costs 800,000 cr, more than the motorcycle. A gym bought for 400,000 cr before the levels counts as level 3 (`oldLevel`). The most the gym gives is +4 kg and +12 stamina: 26 kg with Mule and 127 stamina with Hound.

### Drone

Base level 3 brings a drone on a pad in front of the rooms ([drone.js](../src/drone.js)). The player sends it out, it comes back with a load and waits until somebody opens it. The battery charges for 2 hours after the last flight, counted from the landing. Time runs in raids and while the game is closed. It costs nothing but attention, because nobody sends it out while the player is away. A sent drone takes off in the picture and leaves over the rooms (`fly` in [baseScene.js](../src/baseScene.js)), except with reduced motion.

| Level | Flight | Flights per battery | Items | Sale value per flight | Per hour, if every flight starts at once |
|---:|---:|---:|---:|---:|---:|
| 1 | 60 min | 3 | 3 | 7,200 | 4,300 |
| 2 | 50 min | 4 | 3 | 7,200 | 5,400 |
| 3 | 40 min | 5 | 4 | 9,700 | 9,100 |

Every level has the same odds: 62% grey, 30% green, 7% blue, 0.9% violet and 0.1% gold (`droneOdds`), and an item sells for about 2,400 cr on average. A whole battery of level 3 brings about 48,000 cr in 5 hours 20 minutes, which is less than one average raid. The per hour column is a ceiling that needs a click every 40 minutes.

### Look of the bunker

The hall and the lamps follow the base level (`styles` in [baseScene.js](../src/baseScene.js)). Level 1 has bare bulbs and a dim hall, level 2 proper lamps and cables, level 3 bright tubes, fresh floor lines and the drone, level 4 a renewed hall: an even, light grey epoxy floor with its own light at the front (`front`, `edge`), light wall panels under a mint line of light, and no loose crates in front of the rooms or by the left wall. Level 5 keeps all of that, clears the container and the crates behind the rooms for the golden rifle in its glass case, hangs banners on the hall walls and adds golden edges. The look changes no rule.

The paint of a room follows only its module (`tones`). Level 1 is raw concrete, level 2 has painted bands and a painted floor, level 3 has whole painted walls, golden edges and a glowing strip. The Credit rig follows its graphics cards. The first room has no module, so it follows the base level: raw at 1, bands at 2 and 3, the full color at 4 and 5. Benches and furniture are the same at every level.

### The Decoder is gone

The Decoder and damaged golden keys left the game on 25 December 2026. An older profile gets the price of the module, its levels and their parts back in credits (60,000, 120,000 or 258,000 cr), 16,000 cr for every damaged key, and what waited in the queue (`refundDecoder`).

### Computer and black market

The computer in room 1 has tabs with an overview of the base, the lifetime statistics (`account.stats`, counted since 25 December 2026), the safe case and the black market. Buying room 4 opens the market. It shows four offers for three hours, each sold once (`src/market.js`). The motorcycle shortens the round to 2 h 30 min (`marketEvery`), which brings new offers once at its purchase:

- one lot of parts at their plain value: 3 Weapon parts, 3 Gun oil, 4 Copper wire, 3 Blood samples, 2 Antibiotics, 2 CPUs, 2 Optical lenses or a Power cell
- two pieces of gear, weapons or attachments that the level has opened, 25% below the shop
- one rare thing: Sealed crate 8,000 cr, Military crate 27,000 cr, Surgical kit 17,000 cr or Graphics card 38,000 cr
- with the neon sign a second, different lot of parts. Bought during a round, the sign adds it at once and leaves the other offers as they are

Keys and keycards never turn up, so raids keep them. The dealer also buys up to three pieces of one thing at 140% of its value: Old watch, Silver case, Secret documents, Operator tag or Hard drive. The market sells none of these, and nothing it sells brings a profit when sold on. A test checks both, crates included.

The bulk sale in the stash leaves enough parts for the biggest recipe and the next level of every owned module, and for the decorations that the level has opened.

### Things for the base

| Item | ID | Value (cr) | Found in |
|---|---|---:|---|
| Graphics card | `gpu` | 30,000 | maintenance crates, 6% |
| Sealed crate | `sealedCrate` | 5,000 | supply crates 8%, armory crates 5%, lockers 2% |
| Military crate | `militaryCrate` | 20,000 | armory crates 2%, supply crates 0.5% |
| Fuel canister | `fuel` | 6,000 | maintenance crates, 12%; Production bench from 2 Gun oil and Copper wire |
| Bunker keycard | `keycard` | 20,000 | guards of the Hospital, Works and Depot, 4%, or 8% where the gold zone is |

They sell at full value, but the bulk sale leaves them alone. Opened crates are worth more than sealed ones: about 7,200 cr and 24,000 cr when everything inside is sold. A Military crate always ends with something violet or gold.

**Effect on raids.** Measured before the fuel canister replaced a part of the wire and the CPUs in maintenance crates, about 300 cr more per crate. Simulated with 30,000 rolls per container on the map of that time (41 containers, barracks safe and tags left out):

| Full map, everything extracted | Before | After |
|---|---:|---:|
| Valuables | 140,000 cr | 158,000 cr |
| Graphics cards | — | 0.30 |
| Sealed / Military crates | — | 1.13 / 0.18 |
| Golden keys | 0.09 | 0.09 |

The 13% more is mostly the graphics card, and it gets spent in the base. The current map draws 35 containers and has a gold zone in 35% of the raids. A full clear holds about 151,000 cr of valuables, 0.34 graphics cards and 1.02 Sealed and 0.13 Military crates (30,000 raids, without the safe, opponents and the sealed room). A successful average raid takes only a part of the map. The CPU chance in supply crates went from 13% to 10% to make room.

## Skills and perks

A skill costs one point, and the ten points of level 50 do not cover all 18. In every branch the second row needs one skill, the fork two and the last skill four; only one side of the fork can be learned. A full reset costs 50,000 cr. Finishing a contact adds one more perk. `operator()` puts the sum in `p.perks`, so raids and the menu use it, while TDM and the firing range have no perks. Scrounger adds a find to one container in ten. Such a find is worth about 4,300 to 7,500 cr by container, so about 600 cr per searched container on average, computed from `finds`. None of them raises damage, armor or maximum health.

Extra shelf adds 18 stash cells. Volt's perk speeds up crates in [the base](#work). Every operator has 3 pockets under the backpack for single-cell items or stacks, and Big pockets makes it 6. Locksmith keeps one golden key or keycard in four.

**Weight.** An operator moves at full speed up to 18 kg, with Mule up to 22 kg, the gym adds 1 kg and a set in it 1 to 3 kg more for two raids. Every kilogram above takes 1.2% of the speed, at most 20% (`loadPace` in [rules.js](../src/rules.js)). The starting kit weighs about 1 kg, a middle one 15 kg and the heaviest with an empty Military pack 22 kg. Empty packs weigh 1, 2.5 and 4.5 kg. Weight counts only in raids, not in TDM or on the range, and bots ignore it.

## TDM cards

A card makes one TDM match count towards the level. A profile holds at most 3 cards and a new or older profile starts with 3. One card returns every 4 hours, also while the game is closed. The timer runs only below 3 cards, and a clock moved back restarts the wait of 4 hours at most.

- A finished match spends one card. Leaving early spends nothing and gives nothing. Without a card TDM stays playable and gives no XP.
- XP: 5 per kill for up to 20 kills, plus 50 for a win or 25 for a loss or a draw. The maximum is 150 XP, a little under half of an average raid (335 XP). TDM gives no credits.
- Every kill of a finished match counts towards weapon skins, with or without a card, each for the gun that made it. Raid kills count without a limit, also in a lost raid. The counters are in `account.kills`. Kills made before the counters existed were not recorded.

Six cards a day, the most that four-hour refills allow, give at most 900 XP. A player who uses three cards a day gets at most 450 XP.

## Skins and clothes

Skins and clothes cost nothing. A level or kills open them, and a locked one can be tried on in the Weapons and Operator tabs.

| Weapon skin | Rifles and SMG | Kite P9 and SRR-200 |
|---|---|---|
| Desert Dune | 100 kills | 50 kills |
| Sunset Tiger | 150 kills | 75 kills |
| Urban Shard | 200 kills | 100 kills |
| Forest Grid | 225 kills | 110 kills |
| Matte Black | 250 kills | 125 kills |
| Jungle Tiger | 300 kills, 50 headshot kills | 150 kills, 25 headshot kills |
| Arctic White | 350 kills, 25 raider kills | 175 kills, 12 raider kills |
| Amber Fade | 400 kills, 100 headshot kills | 200 kills, 50 headshot kills |
| Frost Circuit | 500 kills, 50 raider kills | 250 kills, 25 raider kills |
| Gold Prestige | level 45, 600 kills, 150 headshot kills | level 45, 300 kills, 75 headshot kills |

Kills count per gun, so each gun earns its own skins. Headshots and raiders are counted with the same gun (`skinFeats` in [unlocks.js](../src/unlocks.js), counters in `account.feats`). Headshots also count in a finished TDM match, raiders only exist in raids. These counters started on 2026-12-25; a skin that kills alone had opened before stays open. The list in the Weapons tab has the order of this table. Only Gold Prestige needs a level, and its kills count from the first one, also below that level.

| Look | Levels |
|---|---|
| Recruit outfit, and Default, Black, Olive and Tan for own outfits | 1 |
| Outfits: Night Watch, Timber, Concrete, Rust Belt, Dust | 5, 11, 17, 22, 27 |
| Outfits: Blackout, Whiteout, Wasteland, Crimson, Night Raid, Deep Woods | 31, 35, 38, 40, 44, 48 |
| Dead Smile, Visitor, Hazard, Star, Cobra, Wolf, Skull, Ace, Reaper patches | 24, 25, 29, 36, 39, 42, 46, 47, 49 |
| Combat Duck, Black Cat, Gas Mask, Night Owl, Oni, Phoenix patches, next to another unlock | 6, 10, 14, 19, 37, 43 |
| Goggles: Blue, Green, Silver, next to another unlock | 23, 32, 48 |
| Balaclava prints: Stitched Smile, Fangs, Skull | 19, 33, 43 |
| All colours of the prints | with the first print |

Two looks need no level (`deeds` in [unlocks.js](../src/unlocks.js)). Red goggles open after 20 extractions, counted by the statistics of the base. The Kraken patch opens when the player searches the case in the sealed room of the bunker, which needs a keycard, and stays open also when that raid is lost.

A patch opens for the shoulder, the helmet and the backpack at once. The backpack shows it from the Field pack up, because the Scout pack has no room for it. Goggles belong to the K-2 and K-3 helmet; the K-1 has none.

An outfit also opens its colours and its camo tone for the player's own outfits, Crimson the red balaclava too. The table is `outfits` in [dyes.js](../src/dyes.js). Three own outfits are kept in `account.outfits`.

Profiles from before the outfits (`economyVersion` below 6) keep the skins and clothes they wore. The old camouflage switch becomes the tone closest to its shade. A kept kill skin stays open only for the gun that wore it. Version 7 tied all skins to kills and moved the clothes to earlier levels. A profile keeps the skins it wore and the attachments that its level had already opened (`secondLevels`).

## Design targets and historical estimates

The 2026-12-18 rescale aimed to let a player replace a typical kit after one or two successful raids. It prioritized extraction over kills, targeted 50,000–70,000 cr for a budget kit and 250,000–300,000 cr for a heavy kit. Those targets and the early estimates of 51,000 / 158,000 / 290,000 cr predate the current catalog. The table above recomputes the actual examples.

The original 20,000-raid simulation searched all fixed containers with `rollSupply`. It included seven armories, five medical and five technical containers, three lockers, a weapon crate, a supply crate, a starting crate and four vehicle trunks. The following figures are historical estimates. Rerun the simulation after changing the map or loot pools.

| Valuable | ID | Old unit value | New unit value | Mean count per full raid | Estimated new proceeds |
|---|---|---:|---:|---:|---:|
| Gold token | `coin` | 80 | 5,000 | 2.35 | 11,700 |
| Microchip | `gear` | 140 | 9,000 | 8.35 | 75,000 |
| Aurora core | `core` | 400 | 40,000 | 0.27 | 10,800 |
| Gold bar | `bullion` | 6,000 | 150,000 | 2 per safe | 300,000 per safe |

A full clear without the safe was estimated at 98,000 cr from valuables, typically 50,000–80,000 cr with partial looting. Two bars, a core and another item put the safe around 360,000–410,000 cr, roughly three to four full raids.

## Decision history

- Phantom trades aim speed for a smaller alert radius. It costs 62,000 cr and has a 1 in 7 chance in the barracks safe bonus slot. Echo remains available at 34,000 cr.

- **Before 2026-12-18** — A new player had a Kite and zero credits. The original unlock fee was `max(200, price × 4)`. One of each ordinary shop item cost roughly 8,700 cr before fees. Valuables yielded about 1,470 cr per full clear. About 12,500 cr of equipment could not be sold. The safe provided at least 12,400 cr, about eight raids. A 1% key chance per eligible container gave an estimated 17.6% per raid. Eleven kills gave about 1,100 XP with no extraction XP.
- **2026-12-18** — The economy rescale increased prices roughly 60–150 times, widened tier gaps, revised loot and XP, introduced 100,000 starting credits, migrated legacy saves and added bulk purchases and compact currency displays. Keeping the old fee multiplier would have made the K-3 unlock alone cost 272,000 cr.
- **2026-12-18** — Fabian reduced equipment buyback from 40% to 10%. At 40% the simulation valued a full raid's equipment at around 370,000 cr, including 215,000 cr of weapons. At 10% the estimate fell to 92,000 cr, including 54,000 cr of weapons and 5,000 cr of magazines. This kept equipment income close to valuable loot.
- **2026-12-24** — Levels replaced the one-time unlock fee of `max(5000, round(price × 1.5))`, which came to 1,623,750 cr for the whole catalog without the golden key. A first Spark AR used to cost 130,000 cr. The same change made levels slower: level 50 needs 79,380 XP instead of 27,440, the first step 300 instead of 200 and each further step 55 more instead of 15. Points come every 5 levels instead of 10. The golden key moved to level 30.
- **2026-12-24** — Fabian found the grouped unlocks too crowded, so each level after the first now opens one item, from the Combat knife at level 2 to the Golden key at level 32. TDM gives a little XP and weapon kills through cards that refill over time, so it cannot replace raids as the main source of XP.
- **2026-12-24** — Weapon skins and clothes, free until now, became rewards for levels and for kills with one gun. Gold Prestige asks for the last level and the most kills, separately for each gun.

- **2026-12-25** — Fabian asked for Frag grenades, an Energy drink, a rare supply drop, more reinforcements after the safe and the keycard door (five instead of three) and 45-round magazines for the Spark and the Ember. Handguard modules got stronger effects on both sides and a rare drop behind the two locked doors and in the supply drop. The Workshop still makes them. The numbers are first proposals.
- **2026-12-26** — Fabian proposed kit cards like in other extraction shooters, in blue, violet and gold, and left the balance open. The borrowed gear goes back after the raid, so that the cards do not replace the shop. The kits and what earns a card are a first proposal.
- **2026-12-26** — Fabian found the start with only a pistol too hard and asked for a choice of difficulty with fewer bots and poorer loot. The entry crate holds two Pistol mags instead of one, and raids have three [difficulties](#difficulty). The levels that open them and the numbers of Hard are a first proposal.
- **2026-12-26** — Fabian asked for an Easy without rare finds, the safe and the sealed room, and for later story missions that need a harder raid. Which mission needs which difficulty is a first proposal.
- **2026-12-26** — With a kit card for everybody, Easy felt empty to Fabian. It has 12 bots instead of 7, and each of them is a little weaker (`ease` 0.6 instead of 0.5). The loot stays as it was.
- **2026-12-26** — Fabian asked for a briefing after Play with the own inventory or the kit cards, quiet hints about what is missing and a quick way to buy it. He also asked to lock the attachments of a borrowed gun. The limits of the hints and what Fill gaps may buy are a first proposal.
- **2026-12-26** — Fabian asked for a raider who waits at the exit, roles and better movement for the bots, and a rare interesting item from them, for example for missions. Only items that already existed drop. The chances are first proposals.
- **2026-12-25** — The Frag grenade left the shop (level 4), the Production bench, the crates of the base and the field containers, because it changes fights a lot. It is violet now and lies only in raids, at the chances given under the containers.
- **2026-12-25** — The neon sign, the motorcycle and the golden operator got a bonus: a fifth offer on the black market, rounds of 2 h 30 min instead of 3 h, and 11,000 / 55,000 cr instead of 10,000 / 50,000 cr for daily and weekly missions. Gold Prestige moved from level 50 to 45 with the same kills, because the last level left too little time to enjoy it. Level 50 keeps the golden operator. Level 4 of the base got a light floor and walls, since it looked almost like level 3.
- **2026-12-25** — The level of the stash became the level of the base. It asks for rooms and changes the hall, which followed the player level before. The gym and the motorcycle, for a few hours a free part of stash levels 4 and 5, are for sale again with a neon sign and a golden statue, because nothing big was left to buy after level 30.
- **2026-12-25** — The black market, statistics and stash rows per room arrived. Upgrades of modules ask for different parts, handguard modules for one Microchip instead of two, and guns, drives and documents got a use in the base. Rounds without a magazine from old saves, which the HUD counted but no slot showed, become magazines in the stash.
- **2026-12-24** — Three skills were replaced after a play test: Mission sense by Scrounger, Appraiser by Mag work and Night shift by Big pockets. Saved trees keep the new ones in the same places. Raids no longer mark containers with mission items; the items carry a dot in the inventory.
- **2026-12-25** — Forest Grid came too late for Fabian, so it became the fourth weapon skin with 225 kills instead of level 25 and 300 kills. No other skin changed, so nobody loses one. The skins now stand in the order in which they open. The Visitor patch moved from level 28 to 25, which would have opened nothing.
- **2026-12-25** — Fabian wanted a second condition on the later weapon skins and a level on only a few. Jungle Tiger, Amber Fade and Gold Prestige ask for headshot kills, Arctic White and Frost Circuit for raider kills. Forest Grid and Gold Prestige stayed the only ones with a level. The numbers are first proposals.
- **2026-12-25** — Sunset Tiger, muted orange stripes on worn black, replaced Night Topo at the same number of kills. Guns that wore or had opened Night Topo now have Sunset Tiger.
- **2026-12-25** — Arctic White, eight patches, four colours of goggles and a patch on the backpack arrived. Every level up to 49 already opened something, so the patches and goggles share a level with a bigger unlock, at most one per level, 4 to 6 levels apart and never on a level of the base. Fabian asked for some looks without a level, so the Red goggles count extractions and the Kraken patch is found in a raid. The first patch now comes at level 6 instead of 24.
- **2026-12-25** — Fabian wanted more TDM kills for skins. Every kill of a finished match counts now, with or without a card; before, the first 20 with a card did. XP keeps its card and its limit of 20 kills.
- **2026-12-24** — Handguard modules gave Weapon parts and Microchips a late use. They stay out of random loot, so Barrel's story is the only way to them.
- **2026-12-24** — Modules started to work. Crates, graphics cards and damaged keys joined the loot. The first drop chances (Sealed crates worth 7,000 cr, more Military crates) raised the valuables of a map by 18%, so both were cut.
- **2026-12-24** — The base opened and gave the stash a size. Rooms and stash levels are the first large use for credits besides gear.
- **2026-12-24** — Missions, skills and 14 new valuables arrived. The new items took the place of some tokens and microchips. Valuables of a whole map without the safe went from about 137,000 to 145,000 cr with tags included, computed from simulated averages per container.
- **2026-12-24** — The bigger map draws 34 containers per raid instead of 41 fixed ones. Valuables of a full clear without the safe and without opponents went from about 139,000 to 136,000 cr, averaged over 20,000 raids with `rollSupply`. Prices and loot tables stayed the same.
- **2026-12-24** — The bunker holds 6 containers instead of 2, so a raid draws 38 instead of 34. Valuables of a full clear, counted as above with the current loot tables, went from about 154,000 to 169,000 cr. The bunker holds 26,000 cr of them instead of 11,000. Prices and loot tables stayed the same.
- **2026-12-25** — Fabian asked for a gold zone and for the earnings of the whole map to be balanced again. A raid draws 35 containers instead of 38 (one less in the Works, in the bunker and in the woods). In the gold zone half of the containers hold one more find of their own pool and 20% a prize worth 11,000 to 20,000 cr. In all other containers with finds each valuable is missing with a chance of 30%, except things for the base. A full clear is worth about 153,000 cr, counted as above over 20,000 raids: 154,000 before the bunker, 169,000 with it.
- **2026-12-25** — The sealed room of the bunker opens with a keycard. Its case holds about 137,000 cr, two fifths of the barracks safe, and one golden key in ten cases. Killing all eight guards who may carry a card gives one in 28% of raids, or in 34 to 37% when the gold zone is at one of their locations. Keys and damaged keys no longer lie in the barracks beside the safe.
- **2026-12-25** — Fabian wanted the gold zone in some raids only, so 35% of them have one (`goldChance`). Valuables elsewhere are now missing with a chance of 10% instead of 30%, in raids with and without a zone. A full clear, counted as above over 20,000 raids, is worth about 174,000 cr with a zone, 138,000 without and 151,000 on average, against 153,000 before. Killing all eight guards who may carry a card gives one in 28% of the raids without a zone and in 29.5% of all raids, computed from the chances.

Valuables of a location by the zone, without opponents and the sealed room:

| Location | Usual (cr) | As the gold zone (cr) |
|---|---:|---:|
| Barracks | 13,000 | 48,000 |
| Hospital | 15,000 | 51,000 |
| Works | 52,000 | 96,000 |
| Depot | 19,000 | 51,000 |
| Bunker | 20,000 | 51,000 |

- **2026-12-25** — Fabian had piles of Microchips, CPUs and Copper wire at level 40 and no Hard drives. A full map holds 5.3 Microchips on average, while story, upgrades and decorations asked for 11 in total. Microchips left the shop and joined the upgrades and two decorations, random swaps with the contacts and three new crates arrived, and finales and weekly missions pay with a crate. Sixteen missions with a crate were too many for Fabian. The Credit rig earns 28,000 instead of 20,000 cr in 8 hours with three cards. The story went by too quickly, so only two of its missions are in progress at once. All numbers are first proposals.
- **2026-12-26** — The stash was too small for Fabian at level 45. Stash cases arrived, as in Tarkov. Packs still hold nothing in the stash. The levels and prices of the cases are first proposals.
- **2026-12-26** — The first cases were tabs beside the stash that filled themselves. Fabian found that weak: a case is now an item in the stash with a window of its own, and nothing is sorted for the player, also after a raid. Supply drops got better chances for a gold crate, a key and a card, and the nearest guard waits at the crate.
- **2026-12-26** — Fabian asked for a safe case that takes anything, turned items, quick slots that look empty when they are, and icons for the kinds of things in the stash. Size is now the only limit of the safe case.
- **2026-12-26** — Fabian asked for a minigame in the gym. Its bonus is now mostly earned by a set, and the condition grows with sets and fades without them. One set a day was too slow for Fabian, who wants to reward active players, so a set counts every five hours. Fuel in the generator takes an hour off, also at the request of Fabian. The gym opens at level 20 instead of 38, because 38 was nearly the end of the game. It is cheap at first, and three paid levels that also change its look open the better steps of the condition. The levels and prices are a first proposal. Outlines show the places of decorations that are not owned.

After changing this system, run `node --test test/cases.test.js test/turning.test.js test/swaps.test.js test/base.test.js test/production.test.js test/market.test.js test/missions.test.js test/skills.test.js test/ranks.test.js test/shop.test.js test/cards.test.js test/loadout.test.js test/cargo.test.js` and follow the [browser verification steps](AGENT_GUIDE.md#verification).
