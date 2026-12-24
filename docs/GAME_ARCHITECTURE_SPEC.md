# STICKMAN BATTLE — Đặc Tả Kiến Trúc & Hệ Thống Game (Game Architecture Spec)

> Tài liệu kỹ thuật tổng quan dành cho các phiên phát triển kế tiếp: mô tả rõ vòng lặp engine, công thức combat, địa hình tương tác, Style Rank, chế độ chơi, lưu trữ dữ liệu và cấu trúc UI/Router (đồng bộ 100% với mã nguồn hiện hành).

---

## 1. Kiến Trúc Tổng Thể (PixiJS v8 WebGPU/WebGL + Spine 2D + GSAP + JSON Data + React)

```text
React Shell — Desktop Web (src/App.tsx + src/components/* + src/hooks/useGsapOverlayEntrance.ts)
   │  ▲
   │  │ HudSnapshot (throttled ~15–20Hz; polymorphic statusPills[] + skillHint + minimap)
   ▼  │
StickmanGameEngine (src/game/engine.ts)
   ├── Data Layer (JSON): src/data/{heroes,attacks,enemies}/*.json + src/data/dataRegistry.ts
   ├── Balance Config: src/config/balanceRules.ts + src/types/mapExpansion.ts + src/game/features/pveBalance.ts
   ├── Rendering: PixiJS v8 (WebGPU preferred + safe WebGL fallback via pixiBootstrap.ts)
   ├── Rig & Spine 2D: src/game/rig.ts + src/game/rig/ikSolver.ts (2-Bone IK) + src/game/render/spineAdapter.ts (@esotericsoftware/spine-pixi-v8)
   ├── Motion (GSAP — VFX/Camera/UI only): src/game/features/gsapMotion.ts
   ├── Polymorphic HUD & Minimap: heroHudRegistry.ts (HudMetaSliceCache + 34 lazy hero adapters) + heroStatusPills.ts + heroSkillHints.ts + minimap.ts + Minimap.tsx + LobbyStageView.tsx
   ├── Combat Feel, Damage & Posture: combatDamageResolver.ts + combatFeel.ts + combatResolve.ts + hurtboxes.ts + revivalRules.ts
   ├── Simulation Pipeline & Legacy Reset: simulationPipeline.ts + legacyHeroReset.ts
   ├── Terrain & Hazards: stageTerrain.ts + terrainGenerator.ts + naturalHazards.ts + voidTowerHazard.ts + voidFloatingRocks.ts + hazardManager.ts
   ├── Combat Specs: src/game/attacks.ts + src/game/attacks/enemyAttacks.ts (loaded from JSON)
   ├── Heroes (34): src/game/classes.ts + src/game/heroes/<hero>.ts + legendaryHeroes.ts + supportTeamBus.ts + liveAllyAi.ts + heroProgression.ts
   ├── Enemies & Bosses (26): bestiaryCatalog.ts + enemiesAndBosses.ts + enemyAiController.ts + flyingEnemyAi.ts + enemyTraits.ts + newEnemyMechanics.ts + spawnVortex.ts
   ├── Modes (12 maps / 215 stages + Rescue): campaignMode.ts + celestialGate.ts + rescueMode.ts + rescueRuntime.ts + expeditionMode.ts + waveSpawner.ts + duelAi*.ts + localPvp*.ts
   ├── Progression & Economy: progressionEconomyService.ts + heroProgression.ts + heroTierSystem.ts + gearCatalog.ts + gearExpansion.ts + gearEngine.ts + rewardSystem.ts + relicsAndSave.ts
   ├── LAN Services (Vite Plugins): server/pvpRelayPlugin.mjs + server/playerAccountsPlugin.mjs + server/audioAssetPlugin.mjs
   └── Audio: src/game/audio.ts (Hybrid file + Web Audio API synth)
```

### Nhịp mô phỏng và hiển thị
- `src/game/features/frameTiming.ts` tích lũy `ticker.elapsedMS` trước khi Pixi giới hạn thời gian. Mỗi bước mô phỏng dài 1/60 giây. Engine giữ phần dư, chạy tối đa 15 bước mỗi lần gọi và giới hạn thời gian tồn đọng ở 1 giây khi tab bị treo. Hitstop và hiệu ứng làm chậm vẫn áp dụng trong từng bước.
- Pixi vẽ tối đa 60 khung hình/giây. Khung hình không có bước mới được bỏ qua. Các bước chạy bù dùng chung lần vẽ cuối và bỏ qua phần lớn thao tác dựng hình trung gian.
- Trong trận LAN, hai khoảng đo liên tiếp có thời gian khung hình trung bình trên 23 ms sẽ giảm độ phân giải canvas. Mức thấp nhất thông thường là 0,9× và có thể xuống 0,6× khi vượt 40 ms. Sau 10 khoảng liên tiếp dưới 17,5 ms, độ phân giải tăng dần. Khi rời trận, game khôi phục độ phân giải ban đầu. HUD và tọa độ thế giới giữ nguyên.
- Bấm FPS trên HUD để xem trung bình và phân vị 95 của thời gian giữa các lần vẽ trong khoảng một giây gần nhất. JS heap là ước lượng bộ nhớ JavaScript đang dùng (MiB). Trình duyệt thiếu API sẽ hiển thị N/A. Các số đo chỉ nằm trong bộ nhớ phiên chơi.
- Chạy `npm test` (dùng `tests/registerTypeScript.mjs`) để kiểm tra toàn bộ bộ test tự động, trong đó có `tests/frameTiming.test.mjs` và `tests/docsSync.test.mjs`.

### Quy Ước Bắt Buộc Để Tránh Phình `engine.ts`
- `src/game/engine.ts` chỉ đóng vai trò **nhạc trưởng (orchestrator)** điều phối vòng lặp `update(dt)` và gọi sang các module con.
- Mọi tính năng mới PHẢI đặt tại `src/game/features/<name>.ts`, mọi tướng mới tại `src/game/heroes/<id>.ts`, mọi UI mới tại `src/components/<Name>.tsx`.
- Các module thuần/headless đã tách khỏi `engine.ts` gồm: `heroHudRegistry.ts` (bộ nhớ đệm `HudMetaSliceCache` + `metaRevision` chống clone 14 trường tiến trình mỗi nhịp HUD 20Hz và bảng 27 adapter lazy chỉ đánh giá đúng tướng đang chơi), `combatDamageResolver.ts` (xuyên giáp, chuỗi giảm sát thương người chơi, miễn khống chế Boss `25%` chậm & `bossMarkScale = 0.7`, chống khựng lazy-RNG bảo toàn PvP determinism, và khóa hồi sinh Tháp Hư Không/Hình Nhân), `progressionEconomyService.ts` (cửa hàng, gacha, phân giải bảo vệ đồ đang mặc, chuyên môn hóa, nâng cấp/ghép mảnh tướng), `legacyHeroReset.ts` (chuẩn hóa reset 5 tướng Wave-0 và hoàn `90%` CD Q Ronin), `simulationPipeline.ts` (thứ tự pha mô phỏng chuẩn và nhịp throttle HUD `20Hz`/`12.5Hz`), `cameraAndFlash.ts` (tính tiêu điểm/zoom/clamp tầm nhìn rộng và dựng overlay chớp màn hình), `engineCombatMath.ts`, `pvpFxSnapshot.ts`, và `matchSummary.ts`. Bảng kiểu giao diện được chia thành 8 mô-đun theo miền tại `src/styles/*.css` (nhập đúng thứ tự từ `src/index.css`). Kiểm tra tĩnh toàn bộ `src/` qua `npm run lint`, kiểm thử đầu ra gọn qua `npm run test:quiet` / `npm run test:fast`, tự đồng bộ bảng chỉ số qua `npm run docs:sync-tables`, và sinh chỉ mục vùng mã nóng qua `npm run ai:index` (`docs/AI_CODE_INDEX.md`, kiểm chứng bởi `tests/architectureRefactor.test.mjs` và `tests/tokenOptimization.test.mjs`).

---

## 2. Công Thức Combat & Vật Lý

- **Đơn vị không gian:** `1 mét = 50 px`. Sàn đấu chuẩn mặc định (Lobby, Training, Duel, PvP, Map 5) là `100m = 5000px` (tâm tại `2500px`); trong **PvE combat**, Map 1–4 mở rộng lên `124m (6200px)` và Map Mở Rộng 6–8 lần lượt `132m (6600px)`, `144m (7200px)` và `156m (7800px)`.
- **Tốc độ đánh (`attackSpeedMult`):** `> 1` nghĩa là **nhanh hơn**:
  - `stateDuration = spec.duration / fighter.attackSpeedMult`
- **Giảm sát thương theo Giáp / Giáp Phép (Diminishing Returns):**
  - `effectiveArmor = Math.max(0, armor * (1 - armorPenPct))`
  - `reduction = effectiveArmor / (effectiveArmor + 100)` *(riêng công thức tiệm cận Map 6–8 dùng `DAMAGE_FORMULA_K = 200` trong `src/config/balanceRules.ts`)*
- **Chí Mạng:** `dmg = baseDmg * (isCrit ? critDamage : 1)`
- **Năng Lượng & Tuyệt Chiêu (`Q`):** `maxEnergy = 100`. Dùng Q cần `energy >= 100` và `skillQCooldown <= 0` *(ngoại lệ: Kensei Q cần `50` năng lượng và `baseCdQ = 11s` để mở Kiếm Vực; bấm Q trong miền nối đánh thường)*.
- **Quy Tắc Boss PvE:**
  - Miễn choáng cứng / trói cứng / kéo hút (chuyển thành làm chậm `25%` hoặc sát thương phụ).
  - Bùng nổ từ dấu ấn / cộng dồn áp hệ số `bossMarkScale = 0.7`.
- **Phản Đòn Chủ Động (`Deflect`), Báo Hiệu 2 Tầng & Phá Thế (`Posture Break`):**
  - **Phím điều khiển (Desktop):** `K` / `C` / `Chuột Phải` (riêng ChinD khi còn cánh hoa dùng `K`/`C`). `Shift` giữ nguyên là Né (`Dodge`).
  - **Báo hiệu 2 tầng (`combatFeel.ts`):** Đòn **Vàng `✦`** (Parryable) có thể gạt trong cửa sổ hoàn hảo `0.24s` → chặn `100%` sát thương, vỡ mạnh Giáp Thế địch, hồi Năng Lượng và kích hoạt **Phản Công 100% Crit** (`1.35s`) cho đòn kế tiếp; đòn **Đỏ `⚠`** (Unblockable) phá phòng thủ nên bắt buộc **Né/Nhảy**.
  - **Phá Thế (`STAGGER`):** Thanh Giáp Thế hổ phách (`guardHp`) hiển thị dưới thanh máu địch & Boss; khi vỡ về `0`, kẻ địch/Boss choáng thế (`2.2s` / `1.55s`), nhận `+35%` sát thương và mở khóa `[X] KẾT LIỄU` nếu máu `≤ 30%`.
  - **Hoạt ảnh Né:** Người chơi luân phiên lộn người, trượt thấp và bật né theo hướng tiến/lùi, dùng chung cơ chế dịch chuyển, miễn đòn và hồi chiêu. PvP LAN đồng bộ kiểu né và hướng né.
  - **Chống Khựng Địch (`Enemy Poise`), Né Chủ Động & Nhịp Đánh Nhanh:** Quái thường kháng khựng trên đòn đánh nhẹ liên tiếp (~75%, Boss/Khiên/Cuồng Chiến ~88%; chỉ khựng chắc chắn mỗi đòn thứ 4 hoặc đòn nặng/kỹ năng/Phản Công/Phá Thế) và tự lộn né khỏi chuỗi spam từ 2 đòn trở lên (`cooldown 1.4–2.1s`). Trong Stage Campaign giảm thêm 60% tỷ lệ khựng (`stageFlinchScale = 0.4`).
  - **Ít quái & Attack Token:** Survival/Campaign giới hạn 1–3 tinh anh chất lượng mỗi đợt, tối đa 2 kẻ áp sát đánh cùng lúc (hoặc 1 khi đi cùng Boss) để trận đấu công bằng và đậm tính đọc chiêu.

---

## 3. Các Hệ Thống Đặc Trưng (Signature Systems)

### A. Đấu Trường Đa Tầng & Địa Hình Tương Tác (`src/game/features/stageTerrain.ts`, `terrainGenerator.ts`)
Mỗi trong 5 Map kinh điển có bố cục địa hình riêng sinh theo seed gồm 3 yếu tố tương tác:
1. **Bệ Cao & Bệ Di Chuyển (`moving` platforms):** Người chơi lẫn AI địch đều biết nhảy lên / bám theo bệ (AI có đường dẫn nhảy theo mục tiêu ở tầng cao).
2. **Bệ Bật Nhảy (`bounce` pads):** Chạm chân phóng cao vút lên không chiến, mở góc Air Combo hoặc né Laser/Bể Dung Nham.
3. **Vật Thể Nổ Theo Map (`explosive` barrels/crystals):** Đánh trúng kích nổ AoE gây sát thương mạnh + phá giáp cho địch đứng gần.

- Địa Mạch Phá của Aodawa dùng biên dạng từng cột đá trong `heroes/aodawa.ts` để vẽ mặt sàn, chặn lướt, chặn đường dịch chuyển và cho phép đáp lên đỉnh cột. Trên Tháp Hư Không, các cột nhô từ mặt những tảng đá có sẵn. Các cột giữ nguyên trong lượt dựng và bắt đầu đếm thời gian sụp (`6s`) sau khi lượt dựng kết thúc. PvP LAN đồng bộ tọa độ, chỉ số hình dạng, tuổi và thời gian tồn tại của từng cột.
- Moutte dùng `heroes/moutte.ts` để lưu vệt điện, giáp điện và trạng thái ngắm Q (`aimTime = 5s`, tự tan biến nếu không khóa mục tiêu và hồi nửa CD Q). Lôi Bộ (`blink = 750` / `15m`, CD `7.2s`, `ePower = 2.9`) kiểm tra đường lao một lần để tính cú trúng trực tiếp, rồi kiểm tra vùng điện rộng hơn để tính từng nhịp giật nhẹ. Engine giữ ID mục tiêu đã ghim khi Sư Điểu (`qPower = 3.4`) đuổi theo. PvP LAN đồng bộ hành trình, điểm nổ và thời gian làm chậm.
- Trong Q của Chronos (`1.9s`), các đối thủ và đạn của họ dừng cập nhật. PvP LAN áp dụng trạng thái đóng băng theo thứ tự input của máy chủ, kể cả khi hai bên bấm chiêu trong cùng một bước.
- Veldris chỉ đưa tia vệ tinh vào hàng chờ sau khi E trúng địch. Q tiêu một lượt ghim và tia chỉ kiểm tra đúng ID đã ghim; Siêu Tiễn ngang vẫn đi theo hướng ngắm.
- Máy khách LAN gom cập nhật con trỏ liên tiếp theo khung hình, gửi phím và thao tác bấm ngay khi nhận. Khung bù mạng đi qua đủ các bước chiến đấu với giới hạn số bước mỗi lần vẽ và độ phân giải thích ứng theo thời gian khung hình.

### B. Cân Bằng PvE, Thiên Tai & Hồi Sinh (`pveBalance.ts`, `naturalHazards.ts`, `voidTowerHazard.ts`, `revivalRules.ts`)
- `features/pveBalance.ts` giữ các hệ số quái/bot (`×1.12 HP`, `×1.25 ST`, `×1.12 speed`, `×1.265 attackSpeed`, `+5% dodge`, `25% ccResistance`); HP nhân một lần trong `spawnEnemy`, tốc đánh tại `beginAttack`, sát thương tại các cổng melee/hazard. Không áp gói PvE cho dummy/duelist.
- `features/naturalHazards.ts` sở hữu lịch (`12s`), cảnh báo (`2s`), vùng hoạt động (`3s`) và 6 debuff tạm thời (`6s`) cho Map 2–5 (`sakura_ruins`, `thunder_citadel`, `obsidian_foundry`, `astral_void_spire`). `stageTerrain.clear/setupForTheme` dọn vòng đời; Map 1, Training, Duel và PvP LAN không sinh thiên tai.
- `voidTowerHazard.ts` dùng thời gian trước slow motion, chu kỳ cố định **`7s`** (`VOID_TOWER_LIGHTNING_INTERVAL = 7`, cảnh báo `2s`, sát thương `×3`) ở mọi ải Tháp Hư Không (`astral_void_spire`). `voidFloatingRocks.ts` tìm đá che, chuyển nguyên → nứt → vỡ và xóa collider/điểm bám/điểm hồi sinh; `stageTerrain.ts` dọn cả bệ bật/prop mất đá chủ. Fighter nhận `revivalBlocked` từ đòn sét: kiểm tra chung qua `features/revivalRules.ts`, không bị xóa bởi hồi máu/tẩy debuff, chỉ đổi map hoặc tạo Fighter mới mới bỏ. Tất cả nguồn hồi sinh phải gọi `canRevive`/`reviveFighter`; callback hồi máu gọi `healLivingFighter`.
- `heroes/kenseiQ.ts` quyết định Q mở miền (`4.5s`, tốn `50` NL, hồi `11s`)/đánh thường/buffer/khóa. `heroes/futugoBalance.ts` tập trung hệ số kỹ năng Futugo (`brambleHp = 180`, `brambleDuration = 6`, `qRange = 580`, chặn cả đạn xuyên & cận chiến, phản `20%` gai). Xem lịch sử delta tại [BALANCE_UPDATE_2026-12.md](BALANCE_UPDATE_2026-12.md).

### C. Minimap & Giao Diện Desktop-Only Web (`minimap.ts`, `Minimap.tsx`)
- `features/minimap.ts` định nghĩa snapshot và hệ số tầm nhìn mặc định `1.15`. Engine đưa vị trí đối thủ đang sống từ `enemies` vào `HudSnapshot.minimap`, gồm cả đối thủ PvP đã đồng bộ. `components/Minimap.tsx` vẽ SVG người chơi/địch/Boss, hướng nhìn tham khảo (`300px` thường, `420px` Boss, `680px` caster), mặt sàn/đá còn lại và khung camera. `M` đóng/mở Minimap cục bộ trước cổng capture input Duel, `N` bật/tắt âm thanh; không gửi hai hotkey này sang đối thủ.
- Camera trong trận dùng `defaultGameplayZoom` (chia zoom cho `1.15` tăng 15% khoảng nhìn theo mỗi chiều; giữ nguyên camera sảnh). Giao diện web là **desktop-only** (viewport `1280`, chiều rộng tối thiểu `1100px`; đã gỡ toàn bộ điều khiển/sảnh cảm ứng di động; giữ API virtual input nội bộ cho replay/đồng bộ Duel).

### D. Style Rank D → SSS & Kết Liễu Điện Ảnh (`src/game/features/styleAndFinisher.ts`)
- Tăng điểm Style khi đa dạng hóa đòn đánh (đánh thường, trên không, E, Q, Né Hoàn Hảo, Parry, kích nổ vật thể địa hình); bị đánh trúng hoặc spam 1 chiêu lặp lại (Stale Move Queue 4 đòn) sẽ tụt/kìm Style.
- Cấp hạng: `D → C → B → A → S → SS → SSS`. Hạng `S / SS / SSS` thưởng `+25% / +50% / +100% Xu Vàng` và `+12% / +18% / +25%` hồi Năng Lượng.
- **Kết Liễu Điện Ảnh (Cinematic Finisher):** Phím `X` xác nhận lại mục tiêu còn sống theo khoảng cách, HP (`≤ 30%`) và Style Rank (dành cho Đấu Sĩ / điều kiện Stagger). Cảnh kết liễu đi cùng luồng xử lý tử vong chuẩn để ghi nhận hạ gục, phần thưởng và tiến độ đợt quái đúng một lần.
- **Va chạm (`hurtboxes.ts`):** Đòn cận chiến và đạn ngắm kiểm tra vùng đầu theo khớp đầu đang hiển thị độc lập với vùng thân.

### E. Chế Độ Chơi & Tiến Trình
1. **Chiến Dịch 5 Map Kinh Điển × 15 Stage + 3 Map Mở Rộng (`campaignMode.ts`, `balanceRules.ts`, `CampaignMapPage.tsx`):**
   - Toàn màn hình `100vw × 100vh`, hỗ trợ 2 độ khó **Normal** và **Hardcore** (`+35% HP/ATK/DEF`, không tăng tốc chạy/tốc đánh; tiến độ mở map/ải dùng chung từ Normal, thành tích Style Hardcore lưu riêng).
   - **5 Map Kinh Điển (`STAGES_PER_MAP = 15`, tổng 75 ải):** Ban đầu mở Map 1; vượt Stage 5 & 10 (Mini-Boss/Tinh Anh) và **Stage 15 (Boss độc quyền)** để mở Map tiếp theo.
   - **Map chính 6–8 (`EXPANSION_MAP_CONFIGS`):** *Pháo Đài Băng Giá* (`map6`, 132m), *Thung Lũng Hủy Diệt* (`map7`, 144m), *Điện Thờ Hư Vô* (`map8`, 156m), mỗi map `20` ải kèm debuff/hazard thân thiện-địch (`hitMask: ['player', 'enemy']`) và mốc thưởng Hardcore (`5/10/15/20`); `combatEnabled: true`. `startCampaignStage(ArenaThemeId | ExpansionMapId, stage, seed?, difficulty?)` kiểm tra mở khóa trước khi đổi trạng thái, rồi khởi tạo trận mới. `matchLifecycleRuntime.resetRun` chụp map/ải/độ khó đang chơi, dọn các hệ thống map rộng và thực thể cũ, tạo player mới rồi gọi `activateExpansionStage`; không sinh quái của map kinh điển trong lượt này. Đánh lại, chết và ải tiếp theo cùng dùng vòng đời này. Co-op dùng chung đường khởi tạo và giữ `coopBypassUnlock` trong phạm vi phiên hợp lệ. Tổng Chiến Dịch: **8 map / 135 ải** (`75` + `3×20`).
2. **Hành Trình Đột Kích Roguelike (`expeditionMode.ts` & `ExpeditionOverlay.tsx`):**
   - **3 Chương × 10 Tầng** (`totalStages: 10`, tổng 30 tầng; Tầng 5 là *Thử Thách Giữa Chương*, Tầng 10 là *Boss Chương*).
   - Chương 1 gặp **Kurogane**; Chương 2 và Chương 3 tạm dùng **Raiden-X** và **Eclipse Sovereign** (`Boss Tạm Thời`).
   - Nút Biến Cố (`anomaly`) và Kho Báu Nguyền (`cursed`) đều dẫn trực tiếp vào trận phục kích/Vệ Binh ngay sau khi chọn; chỉ Đền Nghỉ (`sanctuary`) cho nghỉ an toàn.
3. **Survival Waves & Boss Rush (`waveSpawner.ts`):**
   - Survival: Quái leo thang qua 9 chủng (`striker..sky_stalker`); mỗi 3 Wave gặp 1 Boss trong vòng xoay 5 Boss; chọn Cổ Vật (10 Relics) ở mốc Wave.
   - Boss Rush: Chinh phục liên tiếp 5 Boss xoay vòng (từ Wave 6 trở đi nâng lên `MK.6+`) kèm trang bị & cổ vật.
4. **LAN / Local Realtime PvP (`localPvpClient.ts`, `server/pvpRelayPlugin.mjs`), 1v1 AI Duel & Phòng Tập (`Training`):**
   - Gói chọn tướng PvP LAN gửi cấp và bộ trang bị/ngọc đã lắp cho tướng sở hữu, hoặc `null` cho tướng dùng thử cấp 1. Màn chọn, hai phía mô phỏng và bảng soi đồ dùng chung phép tính chỉ số từ bộ đồ.
   - Khi có kết quả chung cuộc, engine người thắng gọi `localPvpRewards.ts` một lần: **BO1 `300` / BO3 `1,000` / BO5 `1,500` Xu Vàng** + `3–10` Ngọc Lục Bảo + `1` trang bị ngẫu nhiên (`65%` Thường / `25%` Hiếm / `10%` Sử Thi).
   - Đấu LAN qua WebSocket (`/ws/pvp`), dự phòng bằng `BroadcastChannel` cho hai tab cùng máy, và **Online P2P qua WebRTC DataChannel** (`webrtcP2pTransport.ts` — STUN Wi-Fi, signaling Supabase tự ngắt khi mở kênh, Blind Pick Commit–Reveal SHA-256 qua `pvpCommitHash.ts`, jitter buffer `2` tick). Chỉ số RTT đo ping/pong tới relay mỗi `1.4s` hoặc trực tiếp qua DataChannel P2P mỗi `1.5s`.
   - Danh sách bạn bè & trạng thái trực tuyến (`onlineSocialClient.ts`, `FriendsModal.tsx`): dùng bảng `public.friendships` (RLS + 5 RPC `security definer` giới hạn cột công khai), kênh Supabase Realtime Presence `sb_presence:global` và hộp thư mời trực tiếp `sb_inbox:<userId>` qua `httpSend`.
   - Phòng Tập (`trainingTelemetry.ts`, `TrainingTelemetryCard.tsx`): theo dõi DPS trượt `3.0s`, DPS đỉnh, sát thương chuỗi (đánh dấu idle sau `3.5s`), đòn cuối và phân bổ `%` 4 nhóm (`basic` / `skillE` / `skillQ` / `other`) qua 2 điểm ghi rời nhau (`recordPlayerDamageOut`, `subtractFighterHp`); công tắc `Vô hạn NL & CD` chỉ nạp năng lượng & xóa hồi chiêu (E/Q/Dodge/Grab/Blink), giữ nguyên `attackCooldown` và tự tắt khi rời Training.

### F. Tiến Cấp 5 Bậc, Sơ Đồ Chuyên Môn Hóa, Ngọc Lục Bảo, Gacha & Kinh Tế (`heroProgression.ts`, `heroCircuitGrid.ts`, `heroTierSystem.ts`, `gearEngine.ts`)
- **Quyền sở hữu Tướng:** Người chơi mới mở khóa miễn phí **Kazetsu (hạng `B`, Cấp 1/5)**, `180 Xu Vàng`, `0 Ngọc Lục Bảo`, `0 Thạch Anh Hư Không`, `0 Hồng Ngọc Chiến Trận` và bộ đồ khởi đầu. 30 tướng phân bổ **6 hạng (`B`, `A`, `A+`, `S`, `S+`, `SS` — không có hạng `C`)**: `3 SS · 6 S+ · 6 S · 6 A+ · 6 A · 3 B` (3 Trợ Thủ `pilera`/`mscapetank`/`lortencha` khóa mua thẳng và giữ trọng số Gacha thấp).
- **Sơ Đồ Chuyên Môn Hóa 4 Nhánh + Trụ Trợ Thủ (`heroCircuitGrid.ts`, `CircuitGridPanel.tsx`):** Khung sơ đồ **80 nút** (`68` nút Nền Tảng 4 hướng `vanguard`/`overclock`/`bastion`/`agility` với 6 nhánh con và **4 đích Bậc 4 riêng biệt mỗi hướng** — tổng `16` đỉnh Bậc 4 + `12` nút Chiến Thuật PvE gồm 3 nút Trợ Thủ `support_oath`: `s_1`/`s_2a`/`s_2b`) trên canvas rộng `2640×1960` dùng chung cấu trúc cho 30 tướng nhưng **mỗi tướng có tiến độ mở khóa độc lập từ đầu** lưu tại `heroCircuits[heroId].ownedNodes` (`getHeroOwnedCircuitNodes`). `heroCircuits` chứa `unlockedNodes` đang gắn, `ownedNodes` đã mở của riêng tướng, `slot` và tối đa 3 `presets` mỗi tướng. `sanitizeHeroCircuitState` lọc điều kiện, bảo toàn `ownedNodes` khi đặt lại bộ, giới hạn **24 điểm nền tảng** và **5 điểm chiến thuật PvE** (`CIRCUIT_MAX_POINTS = 29`, dùng chung cho các chế độ/quái PvE) cho từng bộ và tự di trú ID nút cũ (`v_2 -> v_2a`, `b_2 -> b_2a`, `o_2 -> o_2b`, `h_vb -> g_2c`, `h_bo -> b_2a`, `h_ov -> g_2d`, và `v_4/o_4/b_4/g_4` theo nhánh Bậc 3 tương ứng). Đồng bộ `HudSnapshot.heroCircuits`, `circuitCores` (Thạch Anh Hư Không), `crimsonRubies` (Hồng Ngọc Chiến Trận), `circuitForges`, `specializationMaterialsUnlocked` và `runMaterialDrop` — nguyên liệu **chỉ rơi sau khi mở khóa Map 5 Thường hoặc Hardcore Map 3+** (`isSpecializationMaterialUnlocked` & `computeSpecializationMaterialDrop`), các mode phụ rơi ít hơn và hiển thị trên bảng tổng kết nếu có rơi. Tinh luyện Xu Vàng `×1.2` (`720 + 180×n`, trần `3,600`) bị khóa trước khi mở điều kiện. Mở nút tốn nguyên liệu riêng cho từng tướng; `editCircuit` đổi bộ và gỡ/gắn lại nút đã mở của tướng đó miễn phí ngoài trận; `getPvpLoadout` chỉ mang nút nền tảng; Co-op hiển thị tổng trên `29`. `gearEngine.ts` áp trần cứng chống lạm phát (`ANTI_INFLATION_STAT_CAPS`: `critRate ≤ 0.80`, `critDamage ≤ 2.80`, `attackSpeedMult ≤ 1.65`, `cdrPct ≤ 0.40`, `lifestealPct ≤ 0.25`, `armorPen/magicPen ≤ 0.50`, `burstMitigationPct ≤ 0.45`, `critResistPct ≤ 0.45`, `stunResistPct ≤ 0.50`, `trueDamageChance ≤ 0.35`, `hpRegenPctPerSec ≤ 0.025`, `energyRegenPerSec ≤ 8.0`, v.v.) và xuất `computeHeroStatCapAudit` để hiển thị chạm trần/phần dư ở Kho Trang Bị và Sơ Đồ Chuyên Môn. **Cố Vấn & Lộ Trình Chuyên Môn (`heroCircuitAdvisor.ts`)** lưu tùy chọn tại `heroCircuits[heroId].advisor` (`contextHash`, `lines` tối đa 3 hướng `max_dps`/`balanced`/`skill_tempo`, `savedStyleId`, `savedNodes`), hoàn toàn tách biệt với `ownedNodes` (không tự cấp quyền sở hữu nút). Ba thao tác `consultCircuitAdvisorInEconomy` (thu `1,000` Xu Vàng), `saveCircuitAdvisorBlueprintInEconomy`, và `applyCircuitAdvisorOwnedNodesInEconomy` (thay thế sạch Bộ hiện tại bằng tập con hợp lệ đã sở hữu) chạy ngoài trận qua `progressionEconomyService.ts` và tự đồng bộ save v2/LAN.
- `engine.ts` kiểm tra `hasTactic` tại thiên tai tự nhiên, hiểm họa bản đồ 6–8 (`hazardManager.ts`), né, đỡ, trừ thế và hạ quái. `rig/roninPoses.ts` điều chỉnh khớp theo tỷ lệ thời gian từ `AttackSpec`. `waitForRoninRecovery` chỉ cho nối E và né sớm khi `applyHit` xác nhận sát thương. `CombatFeel` giữ lệnh qua hitstop và phần còn lại của khung đánh, không đổi dữ liệu sát thương hay tốc độ.
- **Vật Lý Chiến Đấu, Địa Hình Gồ Ghề & Thời Tiết (`mapPhysics.ts`, `arenaEnvironment.ts`, `arena.ts`):** `ArenaScene.setBattleWidth` và `setFloorElevation` mở rộng sàn PvE (`6200px` cho Map 1–4; `6600/7200/7800px` cho Map 6–8), vẽ đa lớp đất đá gồ ghề (`sampleMapTerrainElevation`, biên độ `-30..+20px`, Map 5 giữ phẳng để bảo toàn `VoidFloatingRockField` với mật độ đá bay tăng cao và giảm `10%` sức mạnh địch qua `getMapEnemyPowerMult`) cùng chi tiết nền xác định. `ArenaEnvironmentController` quản lý Bùn Lầy (`-32%` tốc), Lốc Xoáy di động chỉ có ở Map 2 & Map 8 (`vy = -460`, Boss miễn hút/hất, quái không chạy trốn lốc; reset sạch khi đổi map/chế độ), Động Đất `14s` (cảnh báo `1.5s`, nhảy để né, Boss miễn hất/choáng) và lớp Mưa Bão / Bão Tuyết / Khói viền màn hình giữ vùng trung tâm rõ nét.
- **Đồng Bộ Combat Co-op LAN 2 Người (`coopCombatSync.ts`, `coopLanClient.ts`, `server/pvpRelayPlugin.mjs`):** `CoopPartyHub` (`/ws/coop`) chuyển tiếp thêm 4 gói `coop_guest_state` (`30Hz`, Guest → Host), `coop_host_snapshot` (`25Hz`, Host → Guest), `coop_combat_end` (Host → Guest, hỗ trợ `emeraldsEarned`, tự reset phòng về `forming`), và `coop_return_party`. `CoopCombatController` áp hệ số `×1.65` HP quái / `×1.85` HP Boss / `×1.12` ST địch, cộng **`+20%` Xu Vàng** (chồng **`+30%` Xu Vàng** ngoài PvP `nonPvpSoulsMult = 1.30`), rớt thêm Ngọc Lục Bảo có thông báo (`rollCoopEmeraldDrop`), chọn aggro chia đều & giữ khóa `1.8–2.6s` chống khựng (`resolveCoopTargetSlot`), và vận hành máy trạng thái Gục Ngã (`18s` bleedout) / Hồi Sinh (`95px`, `2.2s`, `[F]` tăng tốc `×1.4`, hồi `45% HP` + `1.6s` bất tử). `MinimapSnapshot.ally` là trường tùy chọn để giữ nguyên hợp đồng solo.
- **Cổng Bước Vào Màn, AI Phối Hợp & Co-op LAN Router (`stageEntryPortal.ts`, `squadAiDirector.ts`, `expeditionMutations.ts`, `CoopLanLobbyModal.tsx`):** `MapPhysicsController.setupDual` hỗ trợ chồng 2 cơ chế bản đồ cùng lúc trong Đột Kích (cùng **8 Biến Dị Kỹ Năng** run-only & **6 Tổ Hợp Đa Hiệu Ứng**). `StageEntryPortalController` đưa người chơi bước ra từ cửa/cổng bên trái ở mọi mode PvE (kèm `1.35s` khoảng lặng định hình). `SquadAiDirector` điều phối Khiên che Cung Thủ, Sát Thủ bọc hậu và Quái Tinh Anh (`Thiết Vệ / Lôi Bộ / Huyết Trảm`). `PVE_BALANCE` (`hp = 1.344`, `damage = 1.50`, `reactionRate = 1.48`, `predictionSeconds = 0.24`, `stageFlinchScale = 0.30`, `bossOverallPowerMult = 0.95`, `nonPvpSoulsMult = 1.30`) và `DUEL_BOT_BALANCE` (`damage = 1.344`, `hp = 1.20`, `cooldownRate = 1.24`, `moveSpeed = 1.14`), AI chủ động nhảy né Động Đất, tránh Lốc Xoáy và ép góc khi mục tiêu `stagger/stun/getup`. `ArmoryOverlay` luôn hiện toàn bộ kho sở hữu qua `fullInventory` và dùng `getEquippedHoldersForItem` để khóa áp dụng / nhảy nhanh tới tướng đang giữ đồ.
- **Tiến Cấp 5 Bậc & Lực Chiến (`heroProgression.ts`):**
  - Mọi tướng khai báo bắt buộc trong `HERO_PROGRESSION_REGISTRY` gồm đường cong tăng trưởng riêng (`HERO_LEVEL_GROWTH_COMPRESSION = 0.78`) và 4 nội tại thức tỉnh ở Cấp `2 → 5`.
  - **Sức Mạnh Tổng Thể (`Hiện tại / Trần`)** chỉ tính từ **Tướng + Cấp 1–5**, dao động quanh trần hạng: `B ~880`, `A ~905`, `A+ ~930`, `S ~955`, `S+ ~980`, `SS ~1005`.
  - Nâng cấp tốn **`1` Bản sao trùng + Ngọc Lục Bảo** (`B: 24/52/104/160 ◆` → `SS: 180/320/510/780 ◆`).
- **Chiêu Mộ Tướng (`280 Xu Vàng ×1` / `2,520 Xu Vàng ×10`, Tổng `100%`):**
  - **16.0% Tướng Nguyên Con:** `SS 0.30% · S+ 0.80% · S 2.10% · A+ 2.75% · A 3.45% · B 6.60%` (`enader` có `gachaWeight = 0.25` trong bể S+; Pity `25` lượt `≥ S`, `70` lượt `≥ S+`).
  - **64.0% Mảnh Tướng (`1–5` mảnh/lượt):** `SS 1.80% · S+ 4.00% · S 9.00% · A+ 11.50% · A 14.20% · B 23.50%`; đủ **`40` mảnh ghép `1` tướng**.
  - **20.0% Ngọc Lục Bảo:** `3 (11%) / 6 (5.5%) / 12 (2.5%) / 25 (0.8%) / 50 (0.2%) ◆`.
- **Gacha Ngọc Lục Bảo Riêng (`200 Xu Vàng ×1` / `1,800 Xu Vàng ×10` — ×2 lượng Ngọc):** Rơi `2 / 6 / 8 / 18 / 34 / 80 ◆`; bảo đảm `≥ 18 ◆` ở lượt thứ `20` nếu 19 lượt liên tiếp dưới 18 ngọc.
- **Trang Bị (`68` món, gồm `4` thẻ Cầu Vồng) & Vòng Ngọc (`15` viên):**
  - **Tốc đánh & làm chậm:** `gearOnHitControl.ts` dùng `onHitAttackSlowSec` và `Fighter.attackSlowTimer`: giảm `15%` tốc đánh (`7.5%` với Boss), tối đa `1.2s`, không cộng dồn; giảm nhịp khởi đòn và hồi đánh AI, giữ timing cố định của các chiêu đặc biệt. Tôn trọng miễn khống chế, thanh tẩy và hết hạn; gói PvP/LAN và báo cáo đòn đánh khách Co-op có trường tùy chọn để tương thích dữ liệu cũ. Trang bị nhanh/nặng vẫn chịu trần `attackSpeedMult = 1.65`; chuyên môn giữ `24+5`.
  - **Đúc Cổ Vật:** `220 Xu Vàng ×1` / `1,980 Xu Vàng ×10` (Pity Sử Thi `10`, Huyền Thoại/Thần Thoại `30`). Mỗi lượt thử Cầu Vồng với tỷ lệ `0.01%` (`RAINBOW_DROP_RATE = 0.0001`) trước bảng rơi thường khi còn thiếu thẻ; mỗi thẻ Cầu Vồng sở hữu tối đa 1 bản, không mua/phân giải được và dùng chung giới hạn tối đa `1` món Thần Thoại/Cầu Vồng mỗi bộ đồ. **Luật rơi đồ & Hardcore:** Chỉ Boss (`Stage 15`, `Stage 20`, Boss Đột Kích, Boss Rush) gọi `rollBossGearDrop`; ải/đợt thường không rớt đồ. Chế độ Hardcore nhân `×1.75` tài nguyên (`HARDCORE_RULES.resourceMultiplier = 1.75`) và loại `common`/`rare` khỏi bể đồ Boss.
  - **Mua thẳng & Bán đồ trực tiếp trong Kho:** Tướng `B/A/A+/S` mua thẳng `1,800 / 3,900 / 7,200 / 12,750 Xu Vàng` (`S+`/`SS` chỉ qua Gacha/40 Mảnh); Đổi Kệ Shop `135 Xu Vàng`. Tab Phân Giải ở Cửa Hàng đã được thay bằng chế độ **Bán Đồ** (`sellSelectedItemsInEconomy`) ngay trong `ArmoryOverlay.tsx`: chọn nhiều trang bị/ngọc để bán hoàn `30%` Xu Vàng (`SALVAGE_REFUND_RATE = 0.3`), tự động khóa mọi bản sao đang lắp/khảm trên toàn bộ 30 tướng.

---

## 4. Cấu Trúc Lưu Trữ và Tài Khoản LAN

Chạy `START_GAME.bat` hoặc `npm run dev` bằng Node.js 22.13 trở lên. Bản đã build dùng `npm run preview`. Dịch vụ `/api/player-account/` (`server/playerAccountsPlugin.mjs`) chạy trên cùng máy, dùng SQLite tích hợp trong Node.js.

Mặc định, cơ sở dữ liệu nằm tại `%USERPROFILE%\.stickman-battle-accounts\stickman-accounts.sqlite` trên Windows (có thể đổi bằng `STICKMAN_ACCOUNTS_DIR`). Mật khẩu băm `scrypt` kèm muối riêng; mã khôi phục ngẫu nhiên cấp 1 lần; cookie phiên tối đa 30 ngày.

Bản lưu Khách dùng khóa **`stickman_battle_save_v1`** (`version: 2`) trong `localStorage`, quản lý tại `src/game/features/relicsAndSave.ts`:
- `souls`, `emeralds`, `bestWave`, `bestBossKills`, `bestExpeditionAct`, `bestExpeditionStage`, `highestStyleRank`
- `campaignProgress`: tiến độ mở khóa Map 1–5, số Stage cao nhất mỗi Map (`0..15`), hạng Style Normal & Hardcore riêng
- `expansionProgress`: tiến độ Map 6–8 (`map6..map8` Normal & Hardcore `0..20`, độ khó đang chọn)
- **Xu Vàng / tương thích save:** Souls được đổi tên hiển thị thành Xu Vàng theo tỷ lệ **1:1**. Giữ nguyên trường `souls`, phiên bản save `2`, khóa `stickman_battle_save_v1`, payload LAN và SQLite; không thêm trường tiền tệ mới hoặc chuyển đổi số dư. `GoldAmount.tsx` vẽ SVG đồng xu có tên truy cập Xu Vàng; CSS dùng chung trong `01-base-and-lobby.css`. Logic kinh tế tiếp tục dùng các hàm và hằng số `Souls` hiện có; đổi nhãn không cấp lại thưởng hay thay giá.
- `inventory`: số lượng trang bị & ngọc sở hữu (Cầu Vồng chuẩn hóa tối đa 1 bản)
- `heroLoadouts`: bộ trang bị và ngọc riêng từng tướng (mỗi bản sao trong kho chỉ lắp cho một tướng tại một thời điểm)
- `heroLevels`, `heroCopies`, `heroShards`: cấp độ `1..5`, bản sao dư, mảnh từng tướng (`40` mảnh = `1` tướng)
- `heroGachaPity`, `emeraldGachaPity`, `gachaPity`: bộ đếm Pity Chiêu Mộ Tướng, Gacha Ngọc Lục Bảo và Đúc Cổ Vật
- `shopRotation`: danh sách xoay vòng cửa hàng
- `bestiaryProgress`: bản ghi `encounters`, `kills`, `discoveredAt` cho từng trong **16 kẻ địch/Boss** đã chạm trán.

---

## 5. Điều Hướng Lobby, HUD Gọn & Phím Tắt

- `CampaignMapPage` đặt Cổng 8 Đá ở đầu danh sách. Cả bước chọn ải và `startGame` dùng `celestialGate.gateOpened`. Hộp thoại `LegendaryDialog` dùng lớp trên cùng của trình duyệt. Đóng cổng trả về màn vừa mở cổng.
- `legendaryArts.ts` định nghĩa vùng ngắm R, chi phí và tên chiêu. `legendaryHeroes.ts` lưu vùng theo từng đấu sĩ, giải quyết một lần sau 0,46 giây và kết thúc động tác sau 0,18 giây nữa. `fighterFrameRenderer` vẽ đúng vùng đã lưu. HUD đọc hồi chiêu và năng lượng từ engine.
- `campaignText.ts` và `legendaryText.ts` cung cấp bản dịch nguyên câu cho dữ liệu cũ. Khi đổi về tiếng Việt, trình quan sát giao diện chỉ khôi phục văn bản còn khớp với bản dịch đã chèn.


- `App.tsx` tách riêng giao diện sảnh vào `LobbyStageView.tsx` (`React.memo`) với chỉ số, trang bị và lối vào Kho Tướng (U) bên trái; bên phải có Chiêu Mộ, Cửa Hàng, Sổ Tay Địch (B) và Tổ Đội LAN; thanh trên giữ ví, hồ sơ và cài đặt; hàng dưới có thử chiêu và Chiến Đấu. `SkillHintSnapshot.hudThemeVariant` thay thế kiểm tra chuỗi pill cứng trong React.
- `BattleMark.tsx` dùng chung cho đăng nhập và sảnh. `frontEnd.css` nạp sau `index.css` trong `main.tsx`. Engine đặt ảnh Đêm Trăng Đỏ dưới lớp nhân vật khi ở sảnh, giữ nền đấu trường nếu tải ảnh thất bại. Camera chuyển giữa tướng ở giữa, khung thử chiêu có Hình Nhân và sân khấu Kho Tướng bên trái. Khi vào trận, engine khôi phục nền đấu trường và góc nhìn chiến đấu.
- `ArmoryOverlay` và `ShopGachaOverlay` dùng bộ nhớ đệm `useHeroPortraits`. Danh sách phân biệt tướng sở hữu bằng `isHeroOwned`. Vòng xem trước trong Chiêu Mộ dùng `getHeroEffectivePullRatePct` và chỉ thay đổi chỉ mục cục bộ. Các kệ mua trực tiếp dùng chung ví và hàm giao dịch của engine.
- `CampaignMapPage` mở chi tiết địa hình theo yêu cầu, giữ quy tắc mở khóa và chọn độ khó. Cả 8 map gọi `startCampaignStage` từ nút vào ải. `getCampaignStageCounts` cộng tiến độ từ `campaignProgress` và `expansionProgress`, `getNextCampaignMapId` nối thứ tự 8 map cho màn tổng kết. `HudSnapshot.activeExpansionStage` cung cấp ID map và số ải thực cho HUD, không đổi kiểu ID của save kinh điển.
- `BattleHubOverlay` cũng dùng `getCampaignStageCounts` theo `selectedDifficultyMode`, gồm cả Map 6–8; thẻ Chiến Dịch và màn chọn map có cùng tổng 135 ải.
- **Đội chơi đơn** (`soloParty.ts`, `partyPresets.ts`) quản lý 4 bộ preset trong `partyPresets`/`activePartyPresetIndex`, lưu đội trưởng trong `selectedCharacter` và ID dự bị tùy chọn trong `partyReserve` của save v2. Overlay cấu hình nằm tại Khu Trang Bị (`PartyPresetOverlay.tsx`) với công thức `computeTeamCombatPower` tính tổng lực chiến 2 tướng (Tướng + Đồ & Ngọc + Chuyên Môn). `partyAllowed` kiểm tra cả mode, phiên PvP, Co-op và cờ khởi tạo LAN. Phím **1/2** và nút HUD cùng gọi `switchPartyHero` với thời gian hồi **2 giây**. Khi gục, `rescueParty` bỏ qua hồi chuyển. Một Fighter hiện trên sân. `withReserve` gắn tạm Fighter, chỉ số, hồi chiêu và controller dùng chung của chủ chiêu rồi trả lại trong `finally`. Các controller theo ID và nhóm đạn chạy một lần mỗi bước. Không chạy lại AI, vòng lặp thế giới hay hồi thụ động. Đổi ô không gọi resetRun.
- **Nền chiến đấu** dùng `ArenaScene.setExpansionBackdrop`, `arenaParallax.ts` và `expansionBackdrop.ts`. `expansionSeed` trộn seed người chơi với tên luồng và map/ải. Hệ cửa lấy tên khu đầu, nền dùng nhánh sky. Không đưa map rộng vào danh sách theme địa hình cổ điển. Hệ số PvE tra ID map đang hoạt động. `CombatHudOverlay` dùng `HudSnapshot.party` và CSS chung cho mọi chế độ.
- **Checkpoint chơi đơn Map 6–8:** `campaignJourney.ts` quản lý seed/chìa/cửa, `defeatedKeys`, sổ thưởng và snapshot tối đa hai `CheckpointMember` (HP, năng lượng, sống/chết, hồi chiêu cơ bản/E/Q/né). Phần tử đầu là tướng đang điều khiển, phần tử thứ hai nếu có là dự bị. `campaignJourneyRuntime.ts` tạo/chụp/khôi phục/render; `HudSnapshot.campaignJourney` mang seed, số cổng, trạng thái chìa và checkpoint. Seed nằm ở `campaignCustomSeed`, dùng Mulberry32 hiện có để chọn cửa (55% mỗi ranh giới khu, tối đa ba cửa); người chơi được nhập seed trong màn chọn map. Không thay save v2 hoặc payload LAN; checkpoint chỉ nằm trong lượt, không tồn tại qua tải lại trang; tắt toàn bộ trong Co-op/PvP.
- Mở cửa áp công thức HP/năng lượng **≤80% +20% tối đa, >80% giữ nguyên**, không hồi sinh slot chết; sau đó chụp một lần. `restartGame` từ gameover gọi `restoreCampaignCheckpoint`: dọn trận cũ bằng `resetRun`, phục hồi cùng seed/cửa/khu đã kích hoạt, player và quái sống theo chỉ số cuối (không nhân PvE lần nữa), nối lại minion với summoner có ID runtime mới. Giữ ledger thưởng qua retry để không nhân tiền/Bestiary/thưởng hạ quái; quái chết trước checkpoint không sinh lại. Hồi chiêu và HP/năng lượng được tải nguyên ảnh chụp, không cộng hồi lại; callback/đạn cũ được dọn, sát thương bị chặn trong `campaignCheckpointRestoring`, có 1s bất tử lúc trở lại. `constrainX` được áp trước sinh khu, vào vật lý/spawn/đích ngắm và cuối pha controller để chặn cả dịch chuyển qua cửa.
- Thanh kỹ năng cố định ở cột giữa của `.hud-bottom`. Cảnh báo nằm ở cột trái và Minimap được giới hạn chiều rộng ở góc phải để giữ nút Q cùng phím phụ luôn thao tác được.
- **HUD Trong Trận Sạch Rối:** Không có thanh chú thích phím dưới đáy, không có nút `Rig [T]` hay nút `Lobby` ở thanh trên khi đang chiến đấu (dùng `Tạm Dừng [Esc]` để thoát về sảnh).
- **Hash Routes:** `#/lobby` → `#/battle` (`BattleHubOverlay`) → `#/battle/maps` (`CampaignMapPage`).
- **Phím tắt toàn cục:** `U` (Armory ở Lobby / Soi đồ trong trận), `B` (Sổ Tay Kẻ Địch ở Lobby), `Tab` (Soi đồ 2 bên), `M` (bản đồ nhỏ), `N` (tắt/bật âm thanh), `Esc` (đóng cửa sổ / tạm dừng).

### Cốt Truyện, Elite Battle, Hybrid SFX & i18n
- Giao diện chỉ dùng tiếng Việt. `useI18n` giữ các hàm tra cứu cho màn hình cũ. Khi đọc bản lưu, `relicsAndSave.ts` đặt `language` về `vi`. Bộ công cụ kiểm thử vẫn có thể tra cứu từ điển cũ trong Node.
- **Cốt truyện & Biên Niên Sử:** `src/game/features/storyCatalog.ts` (`HERO_FACTION_BY_ID` cho 30 tướng, `ALL_STORY_SCENES`, `BOSS_PHASE_CALLOUT_KEYS`), `storyProgress.ts` (`deriveUnlockedStorySceneIds` tương thích save cũ). UI: `StoryDialogueOverlay.tsx`, `StoryChronicleModal.tsx`, `storyDialogue.css` (import trực tiếp từ component để giữ nguyên 9 `@import` của `src/index.css`).
- **Elite Battle (`mode: 'elite_battle'`):** `src/game/features/eliteBattle.ts` (8 hợp đồng, `ELITE_BREAK_STAGGER_SECONDS = 3.5`, thưởng & mở khóa), `eliteBattleRuntime.ts` (`isBoss: false`, `isEliteCommander: true` để giữ nguyên bất biến Boss), `EliteBattleOverlay.tsx`, `eliteBattle.css`. Route `#/battle/elite`.
- **Save v2 tương thích ngược (`stickman_battle_save_v1`):** Bổ sung các trường tùy chọn/có mặc định `language`, `storyProgress`, `eliteProgress` trong `PersistentSaveData` (`relicsAndSave.ts`); `HudMetaRawSource` để optional với fallback mặc định trong `HudMetaSliceCache`.
- **Audio Hybrid:** `src/game/audio/storyEliteSfx.ts` + `sound.setDialogueDucking(boolean)` (hạ BGM còn `25%` khi mở hộp thoại, tuyệt đối không dùng TTS).
