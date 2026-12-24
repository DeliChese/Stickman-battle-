---
name: lore-and-docs
description: Auto Doc-Sync Manager — enforces zero runtime-vs-docs drift across GDD, reference tables, AI routing maps, and studio skills.
---

# Auto Doc-Sync Manager

Code/runtime data is the Single Source of Truth. Never leave docs stale after changing stats, rosters, modes, economy, or architecture.

## 1. Code → Docs Sync Matrix

| Runtime Change | Required Docs / Commands |
|---|---|
| `src/data/heroes/*`, `meta.json` (`rosterOrder`), `heroes/*.ts`, `classes.ts`, `heroTierSystem.ts` | `npm run docs:sync-tables` + `GAME_DESIGN_DOC.md`, `docs/LORE_AND_WORLD.md` (if new), `SYSTEM_MAP_FOR_AI.md` |
| `src/data/enemies/*`, `meta.json` (`bestiaryOrder`), `bestiaryCatalog.ts`, `enemyTraits.ts`, `enemiesAndBosses.ts` | `npm run docs:sync-tables` + `GAME_DESIGN_DOC.md`, `docs/LORE_AND_WORLD.md` (if new) |
| `gearCatalog.ts`, `gearEngine.ts`, `heroTierSystem.ts` (Gacha/prices) | `GAME_DESIGN_DOC.md`, `HERO_AND_GEAR_FULL_REFERENCE.md`, `docs/GAME_ARCHITECTURE_SPEC.md` |
| `campaignMode.ts`, `expeditionMode.ts`, `naturalHazards.ts`, `voidTowerHazard.ts`, `balanceRules.ts` | `GAME_DESIGN_DOC.md`, `docs/GAME_ARCHITECTURE_SPEC.md`, `AGENTS.md` |
| `relicsAndSave.ts`, `playerAccountsPlugin.mjs`, `engine.ts`, `enemySmartAi.ts`, `src/i18n/*` | `docs/GAME_ARCHITECTURE_SPEC.md`, `SYSTEM_MAP_FOR_AI.md`, `npm run ai:index` |
| `.agents/skills/*` | `SKILL.md`, `AGENTS.md` |

> Never overwrite dated historical records (e.g. `docs/BALANCE_UPDATE_2026-12.md`); add a top banner note if superseded.

## 2. Live Totals & Language Policy
- **Live Totals (verify before writing):** **30 heroes**, **21 Bestiary**, **8 maps / 135 stages** (`5×15` + Map 6–8), **3×10** Expedition, **68 gears**, **15 runes**, **4 Rainbow Cards**.
- **Language Strategy:** Keep AI operational docs (`AGENTS.md`, `SKILL.md`, `SYSTEM_MAP_FOR_AI.md`, `docs/AI_CODE_INDEX.md`, `.agents/skills/*`) compact English; keep creative Lore/GDD (`GAME_DESIGN_DOC.md`, `docs/LORE_AND_WORLD.md`) in Vietnamese Hán-Việt style.
- **Units:** Always state `m`, `px` (`1m = 50px`), `s`, `%`, `HP`, `ATK`, `ARM`, `MR`, `Gold (souls)`, `Emeralds`.

## 3. Mandatory Gate & Pushback
- Run `npm run docs:sync-tables` (if hero/enemy stats changed), `npm run ai:index` (if hot structure changed), and `npm run check:docs`.
- **Push back** if a change ships without doc-sync, adds unimplemented features to active docs without a Roadmap tag, or reintroduces deleted symbols (`MobileAovControls.tsx`, `arenaTerrain.ts`, `styleRank.ts`, stale `25`/`27` hero counts).
