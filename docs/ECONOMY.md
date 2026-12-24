# Economy and progression

[Task index](README.md) · [Agent guide](AGENT_GUIDE.md) · [Combat balance](BALANCE.md) · [Blender and HUD](BLENDER.md)

Use this page for design targets, prices, loot values, XP and the reasons behind economy decisions. Check the runtime code when changing values and update this page in the same change. The currency is credits (cr).

## Where to make changes

| Concern | Implementation |
|---|---|
| Base prices, valuables, condition and resale | [rules.js](../src/rules.js) — `prices`, `items.value`, `itemInfo`, `buyback`, `sellPrice`, `saleValue` |
| Catalog, unlock fee, quantities, purchase | [shop.js](../src/shop.js) — `categories`, `offer`, `unlockFee`, `batches`, `trade` |
| Loot pools and key chance | [loot.js](../src/loot.js) — `rollSupply` |
| Starting money and legacy saves | [profile.js](../src/profile.js) — `startingCredits`, `economyScale`, `economyVersion` |
| Levels, ranks and points | [ranks.js](../src/ranks.js) — `levelStep`, `progress`, `ranks`, `pointsAt`, `credit`. Screens in [career.js](../src/career.js) |
| XP values and calculation | [rules.js](../src/rules.js) — `xpRewards`, `killXP`, `extractionXP` |
| Crediting XP and selling | [game.js](../src/game.js) — `reportHit`, `bag`, `finish`, `sellOne`, `sell` |
| Formatting | [money.js](../src/money.js) — `credits(n, compact)` displays 52,000 cr or 1.23M cr |

## Current rules

- A new profile receives **100,000 cr** and a Kite P9. Legacy credits are multiplied by 60 once when the profile upgrades to `economyVersion` 2.
- A locked shop item costs `max(5000, round(price × 1.5))` to unlock. Buying it is a separate transaction. The golden key requires no unlock. A first Spark AR costs 78,000 + 52,000 = 130,000 cr. Found equipment can be used without unlocking it.
- Valuables with a `value` field sell for full value. Equipment sells for 10% of its evaluated price, rounded to whole credits. Condition, remaining rounds and stack count can change that price. A found Spark sells for 5,200 cr and five full rifle magazines sell for 2,250 cr.
- Stackable magazines, medkits, bandages and plates support purchases of 1, 5 or 10. Stash stacks hold up to five. Right-click Sell handles individual items. The bulk action sells valuables.
- The golden key has a 0.4% roll per eligible container. Lockers are excluded. The initial estimate was about 7% per fully searched raid.

## Shop catalog

The tables cover each entry in `categories` with a fresh locked profile. Prices refer to one unit at full condition. A dash means no fee or no historical shop price on record. For weapon performance and armor protection see [Combat balance](BALANCE.md).

### Weapons

| Item | ID | Price (cr) | Unlock once (cr) | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| Kite P9 | `kite` | 18,000 | 27,000 | 1,800 | 210 |
| Honey Badger | `badger` | 42,000 | 63,000 | 4,200 | — |
| Spark AR | `spark` | 52,000 | 78,000 | 5,200 | 640 |
| Ember K7 | `ak` | 64,000 | 96,000 | 6,400 | 780 |
| SRR-200 | `summit` | 95,000 | 142,500 | 9,500 | 1,100 |
| Combat knife | `knife` | 9,000 | 13,500 | 900 | — |

### Gear

| Item | ID | Price (cr) | Unlock once (cr) | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| K-1 helmet | `lightHelmet` | 14,000 | 21,000 | 1,400 | 160 |
| K-2 helmet | `helmet` | 32,000 | 48,000 | 3,200 | 280 |
| K-3 helmet | `heavyHelmet` | 68,000 | 102,000 | 6,800 | 480 |
| Basic vest | `basicVest` | 12,000 | 18,000 | 1,200 | 135 |
| Light vest | `lightVest` | 28,000 | 42,000 | 2,800 | 235 |
| Heavy vest | `vest` | 58,000 | 87,000 | 5,800 | 390 |
| Scout pack | `scout` | 9,000 | 13,500 | 900 | 150 |
| Field pack | `pack` | 34,000 | 51,000 | 3,400 | 320 |
| Military pack | `militaryPack` | 85,000 | 127,500 | 8,500 | new |
| Mag pouch | `lightPouch` | 6,000 | 9,000 | 600 | new |
| Chest rig | `chestRig` | 28,000 | 42,000 | 2,800 | new |

### Attachments

| Item | ID | Price (cr) | Unlock once (cr) | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| Red dot | `reflex` | 12,000 | 18,000 | 1,200 | 165 |
| Green dot | `greenDot` | 45,000 | 67,500 | 4,500 | — |
| Scope ×2.0 | `scope` | 28,000 | 42,000 | 2,800 | 230 |
| Vertical grip | `grip` | 24,000 | 36,000 | 2,400 | 90 |
| Angled grip | `angle` | 14,000 | 21,000 | 1,400 | 95 |
| Echo suppressor | `silencer` | 34,000 | 51,000 | 3,400 | 195 |
| Phantom suppressor | `phantom` | 62,000 | 93,000 | 6,200 | — |
| Muzzle brake | `comp` | 18,000 | 27,000 | 1,800 | — |
| Skeleton stock | `lightStock` | 12,000 | 18,000 | 1,200 | — |
| Tactical stock | `heavyStock` | 40,000 | 60,000 | 4,000 | — |
| Light bolt | `quickBolt` | 40,000 | 60,000 | 4,000 | — |

### Supplies

| Item | ID | Price (cr) | Unlock once (cr) | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| Medkit | `med` | 6,500 | 9,750 | 650 | 65 |
| Plate | `armor` | 6,500 | 9,750 | 650 | 85 |
| Bandage | `bandage` | 1,800 | 5,000 | 180 | 30 |
| Repair kit | `repair` | 14,000 | 21,000 | 1,400 | 120 |
| Rifle mag | `energy` | 4,500 | 6,750 | 450 | 75 |
| Pistol mag | `pulse` | 1,800 | 5,000 | 180 | 30 |
| Sniper mag | `ridge` | 2,400 | 5,000 | 240 | 20 |
| SMG mag | `badgerMag` | 4,000 | 6,000 | 400 | — |

### Valuables

| Item | ID | Price (cr) | Unlock once (cr) | Sell (cr) | Old price (cr) |
|---|---|---:|---:|---:|---:|
| Golden key | `goldKey` | 200,000 | — | 20,000 | 10,000 |
| Gold token | `coin` | 5,000 | 7,500 | 5,000 | — |
| Microchip | `gear` | 9,000 | 13,500 | 9,000 | — |
| Aurora core | `core` | 40,000 | 60,000 | 40,000 | — |

## Inventory space

Storage is a grid filled row by row: six cells wide for the backpack and containers, nine for the stash (`STASH_COLUMNS`, `setColumns`/`columnsOf`). Grids are drawn as joined squares. Each item has a `width` and `height` in `items` ([rules](../src/rules.js)); stacks and worn variants inherit them. Fit checks use `room()`, which packs largest items first. `layout()` in [profiles](../src/profile.js) repacks in the same order, so a passed check always gets a place.

| Size | Items |
|---|---|
| 4×2 | SRR-200 sniper |
| 3×2 | Spark AR, Ember K7 |
| 2×2 | Honey Badger SMG, all vests, all helmets, all backpacks |
| 2×1 | Kite P9, medkit, gold bar, repair kit, both pouches |
| 1×1 | Magazines, plates, bandages, attachments, combat knife, other valuables |

Pockets without a pack are one row (6×1), so rifles, SMGs, vests and helmets need a pack. The Scout pack has two rows (12 cells), the Field pack has four (24), and the Military pack has seven (42). Rarity controls the inventory glow. The black Field pack has a violet glow and the olive Military pack has a gold glow. The 1.8 kg Military pack costs more in the shop for its extra 18 cells over the Field pack.

Lockers upgrade 12% of Field pack rolls to a Military pack. The base Field pack roll is 1 in 12, giving a 1% Military pack chance per locker. Searching all ten lockers on Outpost gives a 9.56% chance of at least one per raid (`1 − 0.99¹⁰`). This keeps the total backpack chance unchanged. Other containers and raiders do not drop the Military pack.

Lockers, armory crates and supply crates each have an 8% chance of an extra Combat knife. It comes on top of the other rolls. The knife has its own slot beside quick use (`p.worn.melee`), so it takes no backpack cell while worn.

A vehicle trunk is 6×2. Other containers add rows until their loot fits. Magazine slots sit above quick use and take only magazines, one per slot: 1 slot without a pouch, 2 with a Mag pouch, 4 with a Chest rig (`magSlots`, `p.mags`). Picked-up magazines fill free slots first. Reloads take from the slots before the backpack, and the spent magazine returns to a free slot. A smaller pouch spills extra magazines to the backpack. Quick-use slots hold up to `quickLimit` (4) units each, and the surplus goes to the backpack. Old saves move items that no longer fit in the backpack, plus quick-use surplus, to the stash. Search time grows with an item's area (`searchTime` in [loot](../src/loot.js)).

## Example loadouts

These totals use current unit prices and exclude one-time unlock fees.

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

Death or timeout retains earned kill XP and gives no extraction bonus. Eight patrol and three raider kills give 240 base XP, excluding headshot bonuses. A successful extraction with 50–100 loot XP and 60–100 search XP gives 360–450 XP before kills. This example uses the original raid population.

## Levels and ranks

The level follows from the total XP in the profile, so saves have no extra field and older profiles start at the level they already earned. Level 2 costs 200 XP and each further level 15 XP more, up to 920 XP for level 50 (27,440 XP in total). A new rank comes every 5 levels and one point every 10 levels. Points have no use yet. Levels do not change items or prices.

A simulation of 40,000 raids per player type gave the estimates below. It used the current XP values and `rollSupply`. The extraction rate, kills and searched containers are assumptions, because the game does not record them.

| Player | Extraction rate | Average XP per raid | Raids to level 10 | Raids to level 50 |
|---|---:|---:|---:|---:|
| Weaker | 35% | 171 | 14 | 161 |
| Average | 55% | 335 | 7 | 82 |
| Good | 75% | 559 | 4 | 49 |

TDM and the firing range give no XP. Reloading the page during a raid loses the XP of that raid.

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
- **Open idea** — XP-based access to tier 2 and 3 items, for example 500 × level in cumulative XP, remains a proposal. Current purchases use the unlock fee.

After changing this system, run `node --test test/ranks.test.js test/shop.test.js test/loadout.test.js test/cargo.test.js` and follow the [browser verification steps](AGENT_GUIDE.md#verification).
