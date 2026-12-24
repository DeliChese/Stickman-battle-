---
name: add-feature
description: Studio pipeline for adding gameplay modes, progression systems, UI modals, save migrations, or modular refactors in Stickman Battle.
---

# Add Feature / Refactor System (Scale: Medium–Large)

For visuals use the matching SKILL.md route and docs/VISUAL_ACCEPTANCE.md.

## 1. Scope & Impact Check
- For core gameplay/mode additions, apply `game-director` (Core Pillars, scope check) and `balance-and-audit` (if touching Gold/Emeralds/Gacha/combat math).
- Verify target flow against `GAME_DESIGN_DOC.md` and `docs/GAME_ARCHITECTURE_SPEC.md`.

## 2. Clean Modular Implementation
- Place domain logic in `src/game/features/`, balance constants in `src/config/balanceRules.ts`, UI in `src/components/`, styles in `src/styles/*.css`. Keep `src/game/engine.ts` and `src/App.tsx` thin.
- Pass in-combat UI data through `HudSnapshot` (`hudDefaults.ts`, `engineHudEmitter.ts`).
- **Desktop-Only Controls:** Check key conflicts (`WASD`/Arrows, `J/K/L`, `E/Q/R/F`, `Space/Shift`, `1/2`, `M`, `N`, `Esc`); never add mobile touch controls.
- **Backward-Compatible Saves:** Any change to `stickman_battle_save_v1` (`relicsAndSave.ts`) or LAN SQLite (`server/playerAccountsPlugin.mjs`) must migrate legacy saves cleanly without data loss.
- **Full `vi`/`en` i18n:** Wire new UI copy via `useI18n()` (`t()`/`tx()`) with matching keys in `src/i18n/locales/` so zero untranslated strings leak in English mode.

## 3. QA & Auto Doc-Sync
- Add `node:test` unit coverage in `tests/` (happy path + edge/regression cases across relevant modes).
- Update `GAME_DESIGN_DOC.md`, `docs/GAME_ARCHITECTURE_SPEC.md`, `SYSTEM_MAP_FOR_AI.md`, and `AGENTS.md` (if invariants changed).
- **Mandatory Gate:** `npm run ai:index` (if hot structure changed) + `npm run check:docs` + `npm run verify:fast` (Medium) or `verify:full` (Large).
