[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wwwaang3/makefun-tactics-sluicegate/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wwwaang3/makefun-tactics-sluicegate/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# SLUICEGATE TACTICS

Turn-based isometric diorama tactics built in pure zero-dependency static HTML, CSS, and 18 ES modules for the [make.fun Best Turn-Based Tactics Game Bounty](https://make.fun/c/best-turn-based-tactics-game-20261213-1600).

## Core Tactical Systems

- **Sluicegate Flood & Chain Combos**: Strike or trigger brass floodgates to unleash pressurized turquoise canals across dry channels—pushing lightweight enemies downstream, extinguishing fires, and turning the Stormwright's **Voltaic Arc** into a **`SHOCK CHAIN`** across every unit standing in connected water tiles.
- **Elevation, Flanking & Knockback Crash**: Claim elevated masonry tiers (`H0–H3`) for `+3 DMG / +15% HIT`, flank enemies opposite allies for `+4 DMG / +20% HIT`, and slam foes into walls, cover pillars, cliffs, or adjacent enemies for `+4 CRASH` bonus damage.
- **Directional Cover & Transparent Miss Telemetry**: Carved half-cover parapets (`+25%`) and full-cover obelisks (`+45%`) deflect incoming bolts with animated ricochet sparks and sky-offset callouts explaining the exact roll vs hit threshold (`e.g., MISS (71 > 35%) · Full Cover -45% · Uphill -20%`).
- **24-Operation, 4-Biome Campaign + Seeded Skirmish**:
  1. **Act I · Sunstone Aqueducts** (Ops 01–06)
  2. **Act II · Amber Mill Locks** (Ops 07–12)
  3. **Act III · Basalt Forge Causeway** (Ops 13–18)
  4. **Act IV · Cloudspire Observatory** (Ops 19–24)

## Squad & Enemy Roster

- **5 Hero Classes**: **Vaelen Shieldbreaker** (tower shield & knockback warhammer), **Kael Halberdier** (plumed polearm & hook pull), **Lyra Longbow Arbalest** (high-ground sunbolt & pinning shot), **Soren Stormwright** (conducted shock arc & gale surge), **Mira Sapper Engineer** (arcing mortar, oil flasks & brass wrench overclock).
- **6 Enemy Archetypes**: **Iron Pikeman**, **Sling Raider**, **Bulwark Shieldman**, **Pyre Alchemist**, **Wheeled Siege Ballista**, and **Citadel Juggernaut**.

## Controls

- **Click Tile**: Move active hero (blue range) or select an unacted hero
- **Click Highlighted Target / `[1]–[4]`**: Select ability and preview live trajectory, knockback crash, and hit breakdown; click target to execute
- **`[Tab]`**: Cycle unacted heroes
- **`[Z]`**: Undo last move/action
- **`[H]`**: Toggle enemy threat corridor overlay
- **`[C]`**: Open 24-Operation Campaign Atlas & Seeded Skirmish
- **`[E]`**: End Hero Turn
- **`[R]`**: Restart current operation
- **`[M]`**: Toggle Web Audio sound effects

## Running Locally

```bash
node serve.ts
# Open http://localhost:8080
```

To build `/output/dossier.json`:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
