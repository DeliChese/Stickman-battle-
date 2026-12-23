# Bản đồ mã nguồn Stickman Battle

Tra dòng liên quan khi chưa biết điểm bắt đầu. [`AGENTS.md`](AGENTS.md) chứa quy ước làm việc theo mô hình công ty game, quy tắc phản biện và cổng đồng bộ tài liệu bắt buộc. Mã nguồn, dữ liệu và test cho biết game đang chạy thế nào; GDD và `docs/` ghi thiết kế và đặc tả đồng bộ với code.

## Điểm vào theo công việc

| Công việc | Tìm trước | Lần tiếp khi cần |
|---|---|---|
| Chỉ số, màu, mô tả, thứ tự **27 tướng** | `src/data/heroes/` theo ID, `src/data/heroes/meta.json` | `src/data/dataRegistry.ts` → `src/game/classes.ts` |
| Sát thương, tầm, timing của đòn | Tìm ID/state trong `src/data/attacks/` và `src/game/heroes/` | `src/game/attacks.ts` để kiểm tra phần ghép bảng và ghi đè |
| Hành vi kỹ năng riêng | `src/game/heroes/<id>.ts` (`sonLam.ts`, `kenseiQ.ts`, `futugoBalance.ts`, `sharedSkills.ts`) | Nơi gọi controller trong `src/game/engine.ts` |
| HUD, Minimap và nút kỹ năng | `heroHudRegistry.ts` (`HudMetaSliceCache` + 27 adapter lazy), `heroStatusPills.ts`, `heroSkillHints.ts`, `minimap.ts`, `matchSummary.ts`, `trainingTelemetry.ts` trong `src/game/features/` | `HudSnapshot` (`metaRevision`), `hudDefaults.ts`, `TrainingTelemetryCard.tsx`, `src/components/Minimap.tsx`, `NewHeroStatusPills.tsx`, `PostMatchSummaryChart.tsx` |
| Helper thuần, Combat Resolver, Economy Service, Camera & Pipeline | `combatDamageResolver.ts`, `progressionEconomyService.ts`, `legacyHeroReset.ts`, `simulationPipeline.ts`, `cameraAndFlash.ts`, `engineCombatMath.ts`, `pvpFxSnapshot.ts` trong `src/game/features/` | `eslint.config.js` (`npm run lint`), `tests/architectureRefactor.test.mjs`, `tests/tokenOptimization.test.mjs`, `tests/engineExtractedModules.test.mjs` |
| **21 Quái/Boss**, Traits và Bestiary | `src/data/enemies/`, `src/data/attacks/enemyAttacks.json` | `enemyAiController.ts`, `flyingEnemyAi.ts`, `enemiesAndBosses.ts`, `enemyTraits.ts`, `newEnemyMechanics.ts`, `spawnVortex.ts`, `bestiaryCatalog.ts` |
| Spawn, Campaign (8 map / 135 ải: `5×15` + Map 6–8), Đột Kích (`3×10` Roguelite) | `campaignMode.ts` (`getCampaignStageCounts`, `getNextCampaignMapId`), `expeditionMode.ts`, `expeditionMutations.ts`, `waveSpawner.ts`, `src/config/balanceRules.ts` | `src/types/mapExpansion.ts`, `CampaignMapPage.tsx`, `ExpeditionOverlay.tsx`, `engine.startCampaignStage` (cả 8 map), `matchLifecycleRuntime.ts` |
| Đội hình chơi đơn, preset 4 bộ, phím 1/2, quyền sở hữu chiêu | `soloParty.ts`, `partyPresets.ts`, `matchLifecycleRuntime.ts` | `PartyPresetOverlay.tsx`, `ArmoryOverlay.tsx`, `CombatHudOverlay.tsx`, `tests/soloParty.test.mjs` |
| Ba cảnh Map 6–8 | `src/game/render/expansionBackdrop.ts`, `arenaParallax.ts` | `terrainGenerator.ts`, `expansionAndExpeditionRuntime.ts` |
| Seed, chìa/cửa khóa, checkpoint Chiến Dịch chơi đơn Map 6–8 (trong lượt) | `campaignJourney.ts`, `campaignJourneyRuntime.ts` | `triggerZoneSpawner.ts`, `fighterPhysicsRuntime.ts`, `combatHitExecutor.ts`, `enemyTraits.ts`, `HudSnapshot.campaignJourney`, `tests/campaignJourney.test.mjs` |
| Cân bằng PvE, Cổng vào màn, AI Phối hợp/Tinh Anh, Vật lý & Địa hình Map 1–8, Thiên tai | `pveBalance.ts`, `stageEntryPortal.ts`, `squadAiDirector.ts`, `mapPhysics.ts`, `arenaEnvironment.ts`, `naturalHazards.ts`, `voidTowerHazard.ts`, `voidFloatingRocks.ts`, `revivalRules.ts` | `stageTerrain.ts`, `terrainGenerator.ts`, `hazardManager.ts`, `arena.ts` |
| Combat Feel, Style Rank, Hurtboxes, nhịp kiếm Ronin | `combatFeel.ts`, `rig/roninPoses.ts`, `combatResolve.ts`, `hurtboxes.ts`, `styleAndFinisher.ts` | `StyleRankHud.tsx`, `engine.ts` |
| Trang bị (68), Ngọc (15), Cầu Vồng (4), Bán đồ Kho, Chuyên môn 4 nhánh 77 nút riêng từng tướng (24 + 5 điểm, 16 đích Bậc 4, 3 bộ, Cố Vấn 1K Xu), Gacha, Save | `progressionEconomyService.ts`, `gearCatalog.ts`, `gearExpansion.ts`, `gearEngine.ts`, `gearOnHitControl.ts`, `heroCircuitGrid.ts`, `heroCircuitAdvisor.ts`, `heroTierSystem.ts`, `heroProgression.ts`, `relicsAndSave.ts` | `rewardSystem.ts`, `ShopGachaOverlay.tsx`, `ArmoryOverlay.tsx`, `CircuitGridPanel.tsx`, `circuitGrid.css`, `RainbowGearCollection.tsx` |
| Sảnh, chọn tướng, chọn chế độ và bản đồ, cửa hàng | `src/App.tsx`, `src/components/LobbyStageView.tsx`, `src/components/frontEnd.css`, `BattleMark.tsx`, `BattleHubOverlay.tsx`, `CampaignMapPage.tsx` | `ArmoryOverlay.tsx`, `ShopGachaOverlay.tsx`, `useHeroPortraits.ts`, `cameraAndFlash.ts`, `tests/lobbyPresentation.test.mjs` |
| Xu Vàng (trình bày tiền tệ, số dư save/LAN vẫn là `souls`, tỷ lệ 1:1) | `src/components/GoldAmount.tsx`, `src/styles/01-base-and-lobby.css` | `relicsAndSave.ts`, `progressionEconomyService.ts`, `tests/campaignGold.test.mjs`, `tests/playerAccounts.test.mjs` |
| Giao diện Desktop Web, CSS theo miền & Điều khiển | `src/styles/*.css` (nhập theo thứ tự từ `src/index.css`), `src/components/` | `docs/AI_CODE_INDEX.md`, `src/App.tsx`, `src/hooks/useGsapOverlayEntrance.ts` |
| Rig, VFX, audio, Spine | `src/game/rig/` (`signaturePose.ts`), `src/game/render/` (`signatureHeroVisuals.ts`), `src/game/vfx.ts`, `src/game/audio.ts` | `rig.ts`, `fighterRenderer.ts`, `heroRenderOptions.ts`, `src/data/spineManifest.json`, `public/audio/README.md` |
| Hiệu năng, Tài khoản LAN, Co-op LAN Combat & Router và PvP LAN | `frameTiming.ts`, `playerAccounts.ts`, `coopLanTypes.ts`, `coopLanClient.ts`, `coopCombatSync.ts`, `localPvpClient.ts`, `localPvpSync.ts`, `localPvpRewards.ts` | `CoopLanLobbyModal.tsx`, `pvpHeroBridge.ts`, `localPvpVfx.ts`, `server/pvpRelayPlugin.mjs`, `server/playerAccountsPlugin.mjs` |
| Kiểm thử gọn, Đồng bộ bảng & Chỉ mục AI | `scripts/runTestsQuiet.mjs`, `scripts/syncDocTables.mjs`, `scripts/generateAiIndex.mjs`, `scripts/checkDocsSync.mjs` | `docs/AI_CODE_INDEX.md`, `tests/tokenOptimization.test.mjs`, `tests/docsSync.test.mjs` |
| Cốt truyện kiệm lời, Biên Niên Sử & Elite Battle | `storyCatalog.ts`, `storyProgress.ts`, `eliteBattle.ts`, `eliteBattleRuntime.ts`, `audio/storyEliteSfx.ts` | `StoryDialogueOverlay.tsx`, `StoryChronicleModal.tsx`, `EliteBattleOverlay.tsx`, `tests/storyEliteAndI18n.test.mjs` |
| Đa ngôn ngữ (`vi` / `en`) | `src/i18n/i18n.ts`, `src/i18n/I18nProvider.tsx`, `src/i18n/locales/vi.ts`, `src/i18n/locales/en.ts` | `LobbyStageView.tsx`, `LobbyDialogs.tsx`, `BattleHubOverlay.tsx` |

## Tài liệu theo chủ đề

- Quy ước Studio, phản biện & Definition of Done → [`AGENTS.md`](AGENTS.md) · [`SKILL.md`](SKILL.md)
- Thiết kế tổng thể, bộ kỹ năng, luật chơi → [`GAME_DESIGN_DOC.md`](GAME_DESIGN_DOC.md)
- Bảng đầy đủ 27 tướng, Lv.1→Lv.5, Gacha & 68 Đồ / 15 Ngọc / 4 Cầu Vồng → [`HERO_AND_GEAR_FULL_REFERENCE.md`](HERO_AND_GEAR_FULL_REFERENCE.md)
- Chỉ số 27 tướng & cơ chế riêng → [`docs/HERO_ROSTER_REFERENCE.md`](docs/HERO_ROSTER_REFERENCE.md)
- 21 Quái/Boss, Bestiary & 12 Traits → [`docs/ENEMY_AND_BOSS_CODEX.md`](docs/ENEMY_AND_BOSS_CODEX.md)
- Kiến trúc, combat, địa hình, tiến trình, LAN & save → [`docs/GAME_ARCHITECTURE_SPEC.md`](docs/GAME_ARCHITECTURE_SPEC.md)
- Thế giới quan, phe phái, tiểu sử → [`docs/LORE_AND_WORLD.md`](docs/LORE_AND_WORLD.md)
- Định hướng đồ họa → [`docs/ART_DIRECTION.md`](docs/ART_DIRECTION.md)
- Lịch sử delta cân bằng 2026-12 → [`docs/BALANCE_UPDATE_2026-12.md`](docs/BALANCE_UPDATE_2026-12.md)

### Kế hoạch chưa triển khai

- Hành trình truy tìm bảo vật, giải cứu, đồng hành và kết giao → [`docs/ADVENTURE_AND_ALLIANCE_PLAN.md`](docs/ADVENTURE_AND_ALLIANCE_PLAN.md). Đây là kế hoạch thiết kế và nghiệm thu; không mô tả tính năng đang chạy.

## Tìm theo từ khóa

```powershell
rg -n -i -m 5 'takiiro' src/data/heroes src/game/heroes
rg -n -m 5 'virtualSkillR' src/App.tsx src/components src/game/engine.ts
rg -n -C 3 -m 2 'attackSpeedMult' src/game/engine.ts
rg -n '^#{2,4} .*KENSEI' GAME_DESIGN_DOC.md
```

## Lệnh kiểm chứng & tiết kiệm token

```bash
npm run test:fast -- tests/takiiro.test.mjs  # Làn 1: chạy nhanh đúng bài test liên quan (log < 0.5 KB)
npm run test:quiet                           # Làn 2/3: chạy toàn bộ unit test với log gọn 1 dòng khi xanh
npm run docs:sync-tables                     # Tự động đồng bộ bảng chỉ số Tướng & Quái từ runtime
npm run ai:index                             # Làm mới tọa độ vùng mã nóng (docs/AI_CODE_INDEX.md)
npm run check:docs                           # Phát hiện lệch giữa code runtime và toàn bộ tài liệu
npm run build                                # Kiểm tra TypeScript (tsc -b) và đóng gói Vite
```
