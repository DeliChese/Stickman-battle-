# Stickman Battle — AI Agent Core Rules (v0.2.0)

> Canonical rulebook. Skills: `SKILL.md` · Map: `SYSTEM_MAP_FOR_AI.md` · Hot lines: `docs/AI_CODE_INDEX.md`.

## 1. 4-Scale Workflow (Declare `[Scale: Micro/Small/Medium/Large]`)
- **Micro** (CSS, i18n copy, 1-file fix): Read `AGENTS.md` + `docs/AI_CODE_INDEX.md` (**0 skills**) → `npm run test:changed && npm run build:quiet`.
- **Small** (stat tweak, 1 UI modal/panel, local AI/VFX fix): + `SYSTEM_MAP_FOR_AI.md` (**0–1 skill**) → `docs:sync-tables` (if stats) + `npm run verify:fast`.
- **Medium** (feature module, AI system, multi-file refactor): + **1–2 skills** lazily → `docs:sync-tables` + `check:docs` + `npm run verify:fast`.
- **Large** (new Hero, Enemy/Boss, Mode, Save migration): `game-director` → specialist → `qa-tester` → `lore-and-docs` → `docs:sync-tables` + `ai:index` + `check:docs` + `npm run verify:full`.

## 2. Mandatory Pushback (3 Points)
Reject requests breaking Core Pillars (2D skill-based action, Gold `✦`/Red `⚠` telegraphs), `B→SS` Power Budget, Boss CC immunity, VFX/HUD clarity, legacy saves, or tests/docs: state **(1) Issue + evidence**, **(2) Impact**, **(3) 1–2 alternatives**.

## 3. Runtime Invariants (Code = Truth)
- **Catalogs:** **30 heroes** (`src/data/heroes/`), **21 Bestiary** (`src/data/enemies/`: 4 common, 12 advanced, 5 Bosses), **68 gears / 15 runes / 4 Rainbow Cards**, balance in `src/config/balanceRules.ts`.
- **Layout:** Hero kits `src/game/heroes/<id>.ts`; systems `src/game/features/*.ts`; CSS `src/styles/*.css`; keep `engine.ts` thin & jump via `docs/AI_CODE_INDEX.md`.
- **Modes & Save:** Desktop-only (`M` minimap, `N` mute). Campaign **8 maps / 135 stages** (**5×15** + Map 6–8, 20/map), Expedition **3×10**, Survival, Boss Rush, Training, PvP 1v1/2v2/LAN. Gold (`Xu Vàng`) = 1:1 `souls`; Save v2 `stickman_battle_save_v1` (+ LAN SQLite).
- **Combat, Boss & AI:** `1m = 50px`; `attackSpeedMult > 1` faster; `Q` = `100` Energy. Boss ignores hard CC (→ `25%` slow), `bossMarkScale = 0.7`. `+20 Smart AI` (`enemySmartAi.ts`) scales progressively while keeping telegraphs fair. Training Dummy never unlocks Bestiary. Void Tower strikes every **`7s`** (`revivalBlocked`). Map 6–8 solo checkpoints: `≤80% → +20%`, no revives/duplicate rewards (`campaignJourney.ts`).
- **i18n & Docs:** Full `vi`/`en` parity (`src/i18n/`). Compact English AI docs; keep Vietnamese GDD/Lore. Prefer quiet CLI gates (`verify:fast`, `test:changed`, `bench:workflow`) and report automated vs. manual verification honestly.
