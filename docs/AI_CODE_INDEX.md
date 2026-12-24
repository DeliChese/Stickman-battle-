# AI Code Index (v0.2.0)

> Auto-generated (`npm run ai:index`). Jump to §1 domain files or §2 `engine.ts` lines.

## 1. Direct Domain Jump Map
| Domain | Target (`src/game/features/*` unless prefixed) |
|---|---|
| HUD & Training | `engineHudEmitter, hudDefaults, heroSkillHints, trainingTelemetry, CombatHudOverlay` |
| i18n (vi/en) | `src/i18n/{i18n, I18nProvider, catalogLocalizer}, locales/{vi, en, uiExtra*}` |
| Shell & Armory | `useGameEngineShell, ArmoryOverlay, components/armory/*` |
| Step Loop (4p) | `stepTimeAndWorldPhase, stepHeroControllersPhase, stepTerrainAndVfxRenderPhase, stepPostSimAndPvpSyncPhase` |
| Combat & AI | `combatHitExecutor, combatDefenseAndDirectDamage, enemySmartAi, enemyAiRuntime, enemyAiController, squadAiDirector` |
| PvP / Co-op | `localPvpSessionRuntime, localPvpHitAndVisuals, coopLanRuntime, duelAi` |
| Modes & Input | `matchLifecycleRuntime, fighterSpawner, expansionAndExpeditionRuntime, playerCommandDispatch, fighterPhysicsRuntime` |
| Heroes & Render | `heroes/actions/*, src/game/{audio.ts, rig.ts, vfx.ts}` |

## 2. `src/game/engine.ts` (3266L — read ranges only)
L849 Public Lobby & UI Controls · L864 EconomyState facade & Progression methods · L1751 Player Command Dispatch & Virtual Controls API · L2411 clearProjectiles & Wave-0 legacy reset · L2687 resetRun (match lifecycle reset) · L2818 Input Handling · L2842 Player Actions · L3034 Main Step · L3036 step() fixed-timestep simulation loop · L3052 Wave-0 Hero Module Host Adapters & Delegators (Ronin, Alkone, Denrai, ChinD, Aether) · L3187 applyHit() combat damage pipeline · L3193 Enemy AI · L3205 Camera & Screen Flash · L3264 emitHud() lazy 30-hero HUD snapshot

## 3. CSS (`src/styles/` load order)
`01-base-and-lobby.css` (344L) · `02-combat-hud.css` (576L) · `03-hero-vault.css` (810L) · `04-armory-and-shop.css` (1056L) · `05-pvp-and-expedition.css` (1575L) · `06-campaign-and-radial-armory.css` (681L) · `06b-radial-armory.css` (1608L) · `07-bestiary-and-cinematics.css` (1137L) · `08-progression-coop-and-charts.css` (1194L)

## 4. Largest Files (Skip Full Reads)
`src/game/engine.ts` (3266L/151.8KB) · `src/data/attacks/wave2Heroes.json` (2155L/45.9KB) · `src/data/attacks/coreHeroes.json` (2064L/44.8KB) · `src/game/features/heroCircuitGrid.ts` (2046L/65KB) · `src/game/vfx.ts` (2011L/64.5KB)
