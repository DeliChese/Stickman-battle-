# Stickman Battle — Studio Skills Router (v0.2.0)

> Lazy-loading index of all 11 studio playbooks under `.agents/skills/`. Follow 4-Scale loading limits from `AGENTS.md` to minimize token usage.

## 1. Loading Policy by Task Scale

- **Micro:** Load **0 skills** (use `AGENTS.md` + `docs/AI_CODE_INDEX.md` only).
- **Small:** Load **0–1 skill** directly matching the touched domain.
- **Medium:** Load **1–2 skills** max.
- **Large:** Run Studio sequence: `game-director` → domain specialist(s) → `qa-tester` → `lore-and-docs`.

## 2. Specialist Playbooks (11 Skills)

| Department / Role | Skill Path | Load When |
|---|---|---|
| **Game Director & Producer** | [`.agents/skills/game-director/SKILL.md`](.agents/skills/game-director/SKILL.md) | New major feature/hero/boss/mode, scope check, red-flag pushback |
| **Balance & Economy Lead** | [`.agents/skills/balance-and-audit/SKILL.md`](.agents/skills/balance-and-audit/SKILL.md) | DPS/EHP/TTK audit, `B→SS` Power Budget, Gacha/Gold/Emerald economy |
| **Art Director & Visual Craft** | [`.agents/skills/visual-art/SKILL.md`](.agents/skills/visual-art/SKILL.md) | Silhouettes, portraits, arena parallax, icons, visual hierarchy |
| **Narrative & UX Copywriter** | [`.agents/skills/narrative-and-voice/SKILL.md`](.agents/skills/narrative-and-voice/SKILL.md) | Hero/skill naming, concise combat copy, `vi`/`en` glossary, Bestiary lore |
| **QA Lead & Playtester** | [`.agents/skills/qa-tester/SKILL.md`](.agents/skills/qa-tester/SKILL.md) | Test plan, edge cases (Boss/LAN/Save/Bestiary), P0–P3 release veto |
| **Auto Doc-Sync Manager** | [`.agents/skills/lore-and-docs/SKILL.md`](.agents/skills/lore-and-docs/SKILL.md) | Syncing code changes to GDD, reference docs, `check:docs`, `ai:index` |
| **Hero Integration Pipeline** | [`.agents/skills/add-hero/SKILL.md`](.agents/skills/add-hero/SKILL.md) | Adding a new playable hero end-to-end (data, kit, rig, HUD, tests, docs) |
| **Enemy & Boss Pipeline** | [`.agents/skills/add-enemy-boss/SKILL.md`](.agents/skills/add-enemy-boss/SKILL.md) | Adding a new enemy/Boss archetype, AI, spawns, Bestiary, tests, docs |
| **Feature & Refactor Pipeline** | [`.agents/skills/add-feature/SKILL.md`](.agents/skills/add-feature/SKILL.md) | Adding a mode, progression system, save migration, or module refactor |
| **Rig, Local VFX & Audio** | [`.agents/skills/vfx-audio-rig/SKILL.md`](.agents/skills/vfx-audio-rig/SKILL.md) | Stickman poses, weapons, attack timing, local Pixi v8 VFX, hybrid SFX |
| **Advanced Multi-Layer VFX** | [`.agents/skills/advanced-vfx/SKILL.md`](.agents/skills/advanced-vfx/SKILL.md) | Boss hazards, multi-layer Q/finisher VFX, cinematic overlays, WebGL perf |

## 3. Completion Gate

- Every **Small/Medium/Large** code change that touches stats or architecture must pass `npm run docs:sync-tables` (if stats changed), `npm run check:docs`, `npm run verify:fast` (or `verify:full` for Large).
- Never claim manual playtesting when only automated checks ran.
