# Outpost 07 · Project documentation

[Project overview](../README.md) · [Agent guide](AGENT_GUIDE.md) · [Combat balance](BALANCE.md) · [Economy](ECONOMY.md) · [Blender](BLENDER.md) · [Migration history](MIGRATION_HISTORY.md)

## Start here

Agents should read the [working agreements](AGENT_GUIDE.md) first, then use the row closest to the task. Paths in commands are relative to the repository root. The code defines current behavior. Historical measurements belong to the version that produced them.

| Task | Read | Start in the code | Verify |
|---|---|---|---|
| Damage, armor, recoil, weapon stats | [Combat balance](BALANCE.md) | [Rules](../src/rules.js), [projectiles](../src/flight.js), [movement](../src/movement.js) | `node --test test/combat.test.js test/armor.test.js` and `node scripts/balance.mjs` |
| Prices, loot, XP, inventory, saves | [Economy](ECONOMY.md) | [Shop](../src/shop.js), [loot](../src/loot.js), [profiles](../src/profile.js) | `node --test test/shop.test.js test/loadout.test.js test/cargo.test.js` |
| Weapon models, attachments, HUD | [Blender](BLENDER.md), [balance](BALANCE.md), [prices](ECONOMY.md) | [Models](../src/models.js), [HUD](../src/hud.js), [icons](../scripts/thumbs.mjs) | Rebuild changed assets, then run the browser checks |
| Player, bots, animation, LOD | [Blender](BLENDER.md), [benchmarks](MIGRATION_HISTORY.md) | [Operator](../src/assets/operator.js), [rig](../src/hero.js), [LOD](../src/detail.js) | `npm run test:operator -- --extended` and `node scripts/check-detail.mjs` |
| Terrain, buildings, extraction | [Map](map/README.md), [development](../README.md#development) | [World](../src/world.js), [locations](../src/locations.js), [sector](../src/sector.js), [collision](../src/collision.js) | `node --test test/map.test.js test/bunker.test.js`, `node scripts/sector-check.mjs` and `node scripts/bunker-check.mjs` |
| AI, perception, movement | [Agent guide](AGENT_GUIDE.md), [bot fire](BALANCE.md#raid-bot-fire) | [AI](../src/ai.js), [roles](../src/roles.js), [aim](../src/botAim.js), [navigation](../src/navigation.js) | `node --test test/ai.test.js test/roles.test.js` and `node scripts/ai-check.mjs` |
| Levels, missions, base, skin unlocks | [Economy](ECONOMY.md), [design notes](progression/README.md) | [Unlocks](../src/unlocks.js), [ranks](../src/ranks.js), [TDM cards](../src/cards.js), [career](../src/career.js), [shop](../src/shop.js), [missions](../src/missions.js), [skills](../src/skills.js), [base](../src/base.js), [production](../src/production.js) | `node --test test/base.test.js test/production.test.js test/missions.test.js test/skills.test.js test/ranks.test.js test/shop.test.js test/cards.test.js test/unlocks.test.js` |
| Safe case, drone, market, decorations, gym, generator | [Base in the economy](ECONOMY.md#base) | [Safe case](../src/vault.js), [drone](../src/drone.js), [market](../src/market.js), [decorations](../src/decor.js), [gym](../src/training.js), [generator](../src/generator.js) | `node --test test/vault.test.js test/drone.test.js test/market.test.js test/decor.test.js test/training.test.js test/generator.test.js` |
| Team deathmatch | [Overview](../README.md#team-deathmatch), [freight kit](BLENDER.md#equipment-scenery-and-detail), [cards](ECONOMY.md#tdm-cards) | [Rules and arena](../src/tdm.js), [cards](../src/cards.js), [match HUD](../src/matchHud.js) | `node --test test/tdm.test.js test/cards.test.js` |
| Jump, stairs, slopes, weight | [Current balance](../README.md#current-balance), [weight](ECONOMY.md#skills-and-perks) | [Movement](../src/movement.js), [jump poses](../src/leap.js), [stairs](../src/stairs.js), [terrain](../src/terrain.js) | `node --test test/movement.test.js test/leap.test.js test/stairs.test.js test/terrain.test.js` |
| UI, offline build, release | [Agent guide](AGENT_GUIDE.md#verification) | [HTML](../src/index.html), [styles](../src/style.css), [build](../build.mjs) | `npm run build` and `npm run test:browser -- --no-previews` |

## Keep the documents in sync

- A weapon change can affect combat, shop prices, save compatibility and the illustrated HUD. Follow the affected rows together.
- Update the [balance generator](../scripts/balance.mjs) when changing its explanatory text. Regenerate the report and review the diff.
- Record price and XP decisions in [Economy](ECONOMY.md). Update [Blender](BLENDER.md) when the asset workflow changes. Append dated measurements to [Migration history](MIGRATION_HISTORY.md).
- Keep [AGENTS.md](../AGENTS.md) and [CLAUDE.md](../CLAUDE.md) at the root so agents can discover these guides. Keep detailed instructions in one place.
