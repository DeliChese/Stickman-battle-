# AI Code Index (v0.2.0)

> Auto-generated (`npm run ai:index`). Jump to §1 domain files or §2 `engine.ts` lines.

## 1. Direct Domain Jump Map
| Domain | Target (`src/game/features/*` unless prefixed) |
|---|---|
| HUD & Training | `engineHudEmitter, hudDefaults, heroSkillHints, trainingTelemetry, CombatHudOverlay` |
| Vietnamese UI | `src/i18n/{i18n, I18nProvider}, locales/{vi, uiExtraVi}` |
| Shell & Armory | `useGameEngineShell, ArmoryOverlay, components/armory/*` |
| Step Loop (4p) | `stepTimeAndWorldPhase, stepHeroControllersPhase, stepTerrainAndVfxRenderPhase, stepPostSimAndPvpSyncPhase` |
| Combat & AI | `combatHitExecutor, combatDefenseAndDirectDamage, enemySmartAi, enemyAiRuntime, enemyAiController, squadAiDirector` |
| PvP / Co-op | `localPvpSessionRuntime, localPvpHitAndVisuals, coopLanRuntime, duelAi` |
| Modes & Input | `matchLifecycleRuntime, fighterSpawner, expansionAndExpeditionRuntime, playerCommandDispatch, fighterPhysicsRuntime` |
| Heroes & Render | `heroes/actions/*, src/game/{audio.ts, rig.ts, vfx.ts}` |

## 2. `src/game/engine.ts` (3261L — read ranges only)
L847 Public Lobby & UI Controls · L862 EconomyState facade & Progression methods · L1742 Player Command Dispatch & Virtual Controls API · L2406 clearProjectiles & Wave-0 legacy reset · L2682 resetRun (match lifecycle reset) · L2813 Input Handling · L2837 Player Actions · L3029 Main Step · L3031 step() fixed-timestep simulation loop · L3047 Wave-0 Hero Module Host Adapters & Delegators (Ronin, Alkone, Denrai, ChinD, Aether) · L3182 applyHit() combat damage pipeline · L3188 Enemy AI · L3200 Camera & Screen Flash · L3259 emitHud() lazy 30-hero HUD snapshot

## 3. CSS (`src/styles/` load order)
`01-base-and-lobby.css` (344L) · `02-combat-hud.css` (576L) · `03-hero-vault.css` (810L) · `04-armory-and-shop.css` (1056L) · `05-pvp-and-expedition.css` (1575L) · `06-campaign-and-radial-armory.css` (681L) · `06b-radial-armory.css` (1608L) · `07-bestiary-and-cinematics.css` (1137L) · `08-progression-coop-and-charts.css` (1194L) · `legendary.css` (102L)

## 4. Largest Files (Skip Full Reads)
`src/game/engine.ts` (3261L/152KB) · `src/data/attacks/wave2Heroes.json` (2155L/48KB) · `src/data/attacks/coreHeroes.json` (2064L/46.8KB) · `src/game/features/heroCircuitGrid.ts` (2046L/67KB) · `src/game/vfx.ts` (2011L/66.5KB)
