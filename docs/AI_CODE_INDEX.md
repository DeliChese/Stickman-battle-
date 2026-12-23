# AI Code Index — Tọa Độ Nhanh Vùng Mã Nóng

> Tự sinh bởi `npm run ai:index`. Nhảy thẳng vào file đích (mục 1) hoặc đúng dòng (mục 2).

## 1. Nhảy thẳng theo miền (bỏ qua `engine.ts`)

| Miền | Tệp đích (`src/game/features/*` trừ khi ghi rõ) |
| :--- | :--- |
| HUD & Training | `engineHudEmitter, hudDefaults, trainingTelemetry, CombatHudOverlay, TrainingTelemetryCard` |
| Shell & Armory | `useGameEngineShell, ArmoryOverlay, components/armory/*` |
| Step Loop (4 pha) | `stepTimeAndWorldPhase, stepHeroControllersPhase, stepTerrainAndVfxRenderPhase, stepPostSimAndPvpSyncPhase` |
| Combat & AI Quái | `combatHitExecutor, combatDefenseAndDirectDamage, enemyAiRuntime` |
| PvP / Co-op / Duel | `localPvpSessionRuntime, localPvpHitAndVisuals, coopLanRuntime, duelAi, duelOpponentUpdater` |
| Vòng đời & Map | `matchLifecycleRuntime, fighterSpawner, expansionAndExpeditionRuntime` |
| Input / Physics / Frame | `playerCommandDispatch, playerMovementAndAttackStart, fighterPhysicsRuntime, fighterFrameRenderer` |
| Chiêu tướng | `heroes/actions/{heroActionRegistry, heroBasicActions, heroSkillEActions, heroSkillQActions}` |
| Audio & Rig | `src/game/audio.ts + audio/*, src/game/rig.ts + rig/*` |

## 2. `src/game/engine.ts` (2966 dòng — đọc theo khoảng dòng)

| Dòng | Vùng / Hàm mốc |
| ---: | :--- |
| L771 | Public Lobby & UI Controls |
| L786 | EconomyState facade & Progression methods |
| L1469 | Player Command Dispatch & Virtual Controls API |
| L2128 | clearProjectiles & Wave-0 legacy reset |
| L2396 | resetRun (match lifecycle reset) |
| L2520 | Input Handling |
| L2544 | Player Actions |
| L2736 | Main Step |
| L2738 | step() fixed-timestep simulation loop |
| L2754 | Wave-0 Hero Module Host Adapters & Delegators (Ronin, Alkone, Denrai, ChinD, Aether) |
| L2889 | applyHit() combat damage pipeline |
| L2895 | Enemy AI |
| L2907 | Camera & Screen Flash |
| L2964 | emitHud() lazy 27-hero HUD snapshot |

## 3. CSS (`src/index.css` theo thứ tự)

| Tệp | Dòng | Phạm vi |
| :--- | ---: | :--- |
| `src/styles/01-base-and-lobby.css` | 344 | ALL-IN-ONE LIVE LOBBY |
| `src/styles/02-combat-hud.css` | 576 | LIVE COMBAT HUD |
| `src/styles/03-hero-vault.css` | 810 | SLIM LOBBY HERO CARD & HERO VAULT MODAL |
| `src/styles/04-armory-and-shop.css` | 1056 | 3-COLUMN ARMORY OVERLAY (LIVE STAGE + P... |
| `src/styles/05-pvp-and-expedition.css` | 1575 | LOCAL REALTIME PVP ROOM HUB & MINI-LOL ... |
| `src/styles/06-campaign-and-radial-armory.css` | 681 | FULLSCREEN 5-MAP × 15-STAGE CAMPAIGN MA... |
| `src/styles/06b-radial-armory.css` | 1608 | EXPANDED LIVE HERO + RADIAL [+] DIAGRAM... |
| `src/styles/07-bestiary-and-cinematics.css` | 1137 | SỔ TAY KẺ ĐỊCH & BOSS (BESTIARY) |
| `src/styles/08-progression-coop-and-charts.css` | 1194 | EMERALDS, SHARDS & 5-LEVEL HERO PROGRES... |

## 4. Top tệp lớn (tránh đọc nguyên file)

| Tệp | Dòng | KB |
| :--- | ---: | ---: |
| `src/game/engine.ts` | 2966 | 140.1 |
| `src/data/attacks/coreHeroes.json` | 2064 | 46.8 |
| `src/game/vfx.ts` | 2004 | 66.2 |
| `src/game/features/heroCircuitGrid.ts` | 1931 | 62.6 |
| `src/data/attacks/wave2Heroes.json` | 1706 | 37.9 |
| `src/game/fighterRenderer.ts` | 1645 | 67.4 |
