# Stickman Battle — System Map for AI (v0.2.0)

> Compact architectural router. Pair with [`docs/AI_CODE_INDEX.md`](docs/AI_CODE_INDEX.md) for hot line numbers and [`AGENTS.md`](AGENTS.md) for 4-Scale rules.
> 34 heroes · 12 maps / 215 stages. Visual standards in docs/ART_DIRECTION.md. Select one route via SKILL.md.

## 1. Domain Entry Points (Jump Directly Here)

| Domain | Primary Files |
|---|---|
| **App Shell & Modals** | `src/App.tsx`, `src/hooks/useGameEngineShell.ts`, `src/components/*` (`CombatHudOverlay`, `ArmoryOverlay`, `BestiaryOverlay`, `CampaignMapPage, LegendaryDialog, CelestialGateModal, RescueLegendaryModal`, `ExpeditionOverlay`, `PvpLocalModal`, `CoopLanModal`, `MailboxModal`, `AccountModal`, `AdminPanel`) |
| **Vietnamese UI** | `src/i18n/{i18n.ts, I18nProvider.tsx, locales/vi.ts, locales/uiExtraVi.ts}`. English catalog retained for offline compatibility checks. Save v2 normalizes language to `vi`. |
| **Engine Core (Thin)** | `src/game/engine.ts` (orchestrator only), `src/game/types.ts`, `src/game/classes.ts`, `src/game/features/enemiesAndBosses.ts` |
| **Step Loop (4 Phases)** | `src/game/features/{stepTimeAndWorldPhase, stepHeroControllersPhase, stepTerrainAndVfxRenderPhase, stepPostSimAndPvpSyncPhase}.ts` |
| **Combat & Physics** | `src/game/features/{combatHitExecutor, combatDefenseAndDirectDamage, combatFeel, fighterPhysicsRuntime, playerCommandDispatch, playerMovementAndAttackStart, styleAndFinisher, revivalRules}.ts` |
| **Enemy AI (+20 Smart)** | `src/game/features/{enemySmartAi, enemyAiRuntime, enemyAiController, squadAiDirector, flyingEnemyAi, enemyTraits, pveBalance}.ts` |
| **34 Hero Kits & Actions** | `src/data/heroes/*.json`, `src/data/meta.json`, `src/data/attacks/*.json`, `src/game/heroes/<id>.ts`, `src/game/heroes/{legendaryHeroes, legendaryArts}.ts`, `src/game/heroes/actions/{heroActionRegistry, heroBasicActions, heroSkillEActions, heroSkillQActions}.ts` |
| **Modes, Maps & Hazards** | `src/config/balanceRules.ts`, `src/game/features/{campaignMode, campaignJourney, celestialGate, rescueMode, rescueRuntime, expansionAndExpeditionRuntime, expeditionMode, eliteBattle, waveSpawner, stageTerrain, naturalHazards, voidTowerHazard}.ts` |
| **Progression, Armory & Save** | `src/game/features/{heroTierSystem, heroProgression, heroCircuitGrid, gearCatalog, gearEngine, relicsAndSave, rewardSystem, soloParty, storyCatalog, storyProgress}.ts` |
| **HUD, Telemetry & Minimap** | `src/game/features/{engineHudEmitter, hudDefaults, heroSkillHints, heroStatusPills, minimap, trainingTelemetry, matchSummary, frameTiming}.ts` |
| **Render, Rig, VFX & Audio** | `src/game/{rig.ts, arena.ts, vfx.ts, audio.ts}`, `src/game/rig/*`, `src/game/render/*`, `src/game/audio/*`, `src/styles/01..08*.css` |
| **PvP / Co-op / Online P2P** | `src/game/features/{webrtcP2pTransport, onlineSocialClient, pvpCommitHash, pvpMaps, localPvpSessionRuntime, localPvpHitAndVisuals, localPvpClient, localPvpDuel, localPvpRewards, localPvpVfx, pvpHeroBridge, coopLanClient, coopLanRuntime, coopCombatSync, duelAi, duelOpponentUpdater}.ts`, `src/components/{PvpLocalModal, CoopLanLobbyModal, TeamFriendsModal}.tsx`, `server/{localPvpPlugin, coopLanPlugin, playerAccountsPlugin}.mjs` |

## 2. Automation & Quality Tooling (`scripts/`)

| Command | Script | Purpose |
|---|---|---|
| `npm run verify:fast` | `scripts/verifyGate.mjs fast` | Typecheck + changed tests + quiet build (Micro/Small/Medium gate) |
| `npm run verify:full` | `scripts/verifyGate.mjs full` | Typecheck + lint + full quiet tests + quiet build (Large gate) |
| `npm run docs:sync-tables` | `scripts/syncDocTables.mjs` | Auto-sync hero/Bestiary stat tables from runtime JSON |
| `npm run ai:index` | `scripts/generateAiIndex.mjs` | Regenerate `docs/AI_CODE_INDEX.md` hot line coordinates |
| `npm run check:docs` | `scripts/checkDocsSync.mjs` | Verify 100+ live runtime-vs-docs invariants & skill index |
| `npm run bench:workflow` | `scripts/benchmarkWorkflow.mjs` | Benchmark v0.1.0 vs v0.2.0 docs tokens, i18n, AI & CLI efficiency |

## 3. Creative & Reference Docs

- **Design & Lore (Vietnamese):** `GAME_DESIGN_DOC.md`, `docs/LORE_AND_WORLD.md`
- **Auto-Synced Reference Tables:** `docs/HERO_ROSTER_REFERENCE.md`, `HERO_AND_GEAR_FULL_REFERENCE.md`, `docs/ENEMY_AND_BOSS_CODEX.md`, `docs/GAME_ARCHITECTURE_SPEC.md`
- **Workflow Evaluation Report:** `docs/WORKFLOW_BENCHMARK_V0_2.md`
