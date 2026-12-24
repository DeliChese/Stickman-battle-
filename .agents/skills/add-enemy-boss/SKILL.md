---
name: add-enemy-boss
description: End-to-end studio pipeline to design, rig, program Smart AI, spawn, localize, test, and document a new enemy or Boss archetype.
---

# Add Enemy or Boss Pipeline (Scale: Large)

For visuals use the matching SKILL.md route and docs/VISUAL_ACCEPTANCE.md.

## 1. Tactical Design & Balance (`game-director` + `balance-and-audit`)
- Define clear tactical role (Common / Advanced / Boss) without duplicating existing Bestiary archetypes.
- Lock base stats (`hp`, `atk`, `armor`, `magicArmor`, speed, range) and readable Gold `✦` / Red `⚠` telegraphs.
- Bosses require 2 distinct phases with clear HP threshold, hard CC immunity (→ `25%` slow), and `bossMarkScale = 0.7`.

## 2. Data, Smart AI & Spawns
- Add `EnemyArchetype` / `FighterState` in `src/game/types.ts`.
- Add stats, palette, and Bestiary entry to `src/data/enemies/{common,advanced,bosses}.json`, register ID in `bestiaryOrder` (`src/data/meta.json`), and add attack frames in `src/data/attacks/enemyAttacks.json`.
- Implement traits in `enemyTraits.ts`, tactical AI in `enemyAiController.ts` / `enemySmartAi.ts` (progressive `+4..+20` smartness scaling), and Boss profiles in `src/game/features/enemiesAndBosses.ts`.
- Wire spawn tables across Campaign (`campaignMode.ts`: 5×15 + Map 6–8), Expedition (`expeditionMode.ts`: 3×10), and Survival / Boss Rush (`waveSpawner.ts`).
- Add curated `en` translations for enemy title/callouts in `src/i18n/catalogLocalizer.ts`.

## 3. Visuals & Bestiary Copy (`visual-art` + `vfx-audio-rig` + `narrative-and-voice`)
- Add poses (`src/game/rig/enemyPoses.ts`), visuals (`src/game/render/enemyVisuals.ts`), and Bestiary preview (`BestiaryOverlay.tsx`) with high-contrast telegraphs.
- Author accurate `firstSeenHint`, skill tags/descriptions, practical `counterTip`, and concise lore.

## 4. QA & Auto Doc-Sync (`qa-tester` + `lore-and-docs`)
- Test spawning, telegraphs, Boss Phase 2 transition, Boss CC immunity, Smart AI scaling, and Bestiary unlock rule (**Training Dummy never unlocks Bestiary**).
- Update `GAME_DESIGN_DOC.md`, `docs/LORE_AND_WORLD.md`, run `npm run docs:sync-tables` + `npm run ai:index`.
- **Mandatory Gate:** `npm run check:docs && npm run verify:full` must pass green.
