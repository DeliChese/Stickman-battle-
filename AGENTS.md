# Stickman Battle — AI Agent Core Rules (v0.2.0)

> SKILL.md · SYSTEM_MAP_FOR_AI.md · docs/AI_CODE_INDEX.md
> Visual changes MUST preserve cue clarity and provide before/after evidence. Small+ follow docs/VISUAL_ACCEPTANCE.md.

## 1. 4-Scale Workflow (Declare `[Scale: Micro/Small/Medium/Large]`)
- **Micro** (CSS/copy/fix): `AGENTS.md` + `docs/AI_CODE_INDEX.md` (**0 skills**) → `npm run test:changed && npm run build:quiet`.
- **Small** (stats/panel/local fix): + `SYSTEM_MAP_FOR_AI.md` (**0–1 skill**) → `docs:sync-tables` (if stats) + `npm run verify:fast`.
- **Medium** (module/refactor): + **1–2 skills** lazily → `docs:sync-tables` + `check:docs` + `npm run verify:fast`.
- **Large** (new Hero, Enemy/Boss, Mode, Save migration): `game-director` → specialist → `qa-tester` → `lore-and-docs` → `docs:sync-tables` + `ai:index` + `check:docs` + `npm run verify:full`.

## 2. Mandatory Pushback (3 Points)
Reject requests breaking Core Pillars (2D skill-based action, Gold `✦`/Red `⚠` telegraphs), `B→SS` Power Budget, Boss CC immunity, VFX/HUD clarity, legacy saves, or tests/docs: state **(1) Issue + evidence**, **(2) Impact**, **(3) 1–2 alternatives**.

## 3. Runtime Invariants (Code = Truth)
- **Catalogs:** **34 heroes** (`src/data/heroes/`, 4 Rescue `SSS`/`SSS Max`), **26 Bestiary** (`src/data/enemies/`: 4 common, 16 adv, 6 Bosses), **68 gears / 15 runes / 4 Rainbow Cards**, `src/config/balanceRules.ts`.
- **Layout:** Kits `src/game/heroes/<id>.ts`; systems `src/game/features/*.ts`; CSS `src/styles/*.css`; keep `engine.ts` thin (`docs/AI_CODE_INDEX.md`).
- **Modes & Save:** Desktop (`M` map, `N` mute). Campaign **12 maps / 215 stages** (**5×15** + Map 6–12, 20/map; 9–12 via 8 Celestial Stones), Rescue, Expedition **3×10**, Survival, Boss Rush, Training, PvP/LAN. Gold = 1:1 `souls`; Save v2 `stickman_battle_save_v1` (+ LAN SQLite).
- **Combat, Boss & AI:** `1m = 50px`; `attackSpeedMult > 1` faster; `Q` = `100` Energy. Boss ignores hard CC (→ `25%` slow), `bossMarkScale = 0.7`. `+20 Smart AI` (`enemySmartAi.ts`) keeps telegraphs fair. Training Dummy skips Bestiary. Void Tower strikes every **`7s`** (`revivalBlocked`). Map 6–8 checkpoints: `≤80% → +20%`, no revives (`campaignJourney.ts`).
- **i18n & Docs:** Full `vi`/`en` parity (`src/i18n/`). English AI docs, Vietnamese GDD/Lore. Prefer quiet gates. Report automated and manual checks separately.
