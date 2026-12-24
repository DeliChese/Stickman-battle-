---
name: add-hero
description: End-to-end studio pipeline to design, balance, rig, localize, test, and document a new playable hero in Stickman Battle.
---

# Add Playable Hero Pipeline (Scale: Large)

For visuals use the matching SKILL.md route and docs/VISUAL_ACCEPTANCE.md.

## 1. Concept & Balance Lock (`game-director` + `balance-and-audit`)
- Check `GAME_DESIGN_DOC.md` for existing drafts; confirm unique silhouette, weapon, and resource loop (no reskins).
- Lock Role, Tier (`B→SS`), Difficulty (`1–7★`), Lv.1 stats within Tier Power Budget (`±15` at Lv.5), Boss rules (`bossMarkScale = 0.7`, hard CC → `25%` slow), and max 1 extra key (`R`/`F`).

## 2. Data & Gameplay Engineering
- Add hero ID, `WeaponStyle`, and prefixed runtime fields to `src/game/types.ts`.
- Add hero data to `src/data/heroes/<role>.json`, register ID in `rosterOrder` (`src/data/meta.json`), and add `AttackSpec` entries in `src/data/attacks/` (ground combo, run/backstep attack, aerial, `E`, `Q`).
- Isolate kit/passive/skills in `src/game/heroes/<id>.ts` and wire thin action hooks via `src/game/heroes/actions/*` and `engine.ts`.
- Register tier/pricing (`heroTierSystem.ts`), faction (`storyCatalog.ts`), HUD pills (`heroStatusPills.ts`), skill dock hints (`heroSkillHints.ts`), and 1v1/LAN hooks (`duelAi*`, `pvpHeroBridge.ts`).
- Add curated `en` translations for hero title/role/weapon/callouts in `src/i18n/catalogLocalizer.ts`.

## 3. Art, Rig, VFX, Audio & Copy (`visual-art` + `vfx-audio-rig` + `narrative-and-voice`)
- Build distinct idle/attack poses and weapon silhouette (`src/game/rig/`, `src/game/render/`, `heroRenderOptions.ts`) readable at 50% scale without clashing with same-role palettes.
- Add hybrid SFX for `E`, `Q`, and signature procs (`src/game/audio.ts`).
- Write concise, stat-accurate skill descriptions (1–2 sentences) in Vietnamese Hán-Việt style + verified `en` localization.

## 4. QA & Auto Doc-Sync (`qa-tester` + `lore-and-docs`)
- Add dedicated unit tests in `tests/` covering happy path, Boss CC/mark rules, Training reset cleanup, and `i18nFullCoverage`.
- Update `GAME_DESIGN_DOC.md`, `docs/LORE_AND_WORLD.md`, `SYSTEM_MAP_FOR_AI.md`, and run `npm run docs:sync-tables` + `npm run ai:index`.
- **Mandatory Gate:** `npm run check:docs && npm run verify:full` must pass green.
