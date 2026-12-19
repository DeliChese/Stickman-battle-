# STICKMAN BATTLE — Đặc Tả Kiến Trúc & Hệ Thống Game (Game Architecture Spec)

> Tài liệu kỹ thuật tổng quan dành cho các phiên phát triển kế tiếp: mô tả rõ vòng lặp engine, công thức combat, địa hình tương tác, Style Rank, chế độ chơi, lưu trữ dữ liệu và cấu trúc UI/Router.

---

## 1. Kiến Trúc Tổng Thể (PixiJS v8 WebGPU/WebGL + Spine 2D + GSAP + JSON Data + React)

```text
React Shell (src/App.tsx + src/components/* + src/hooks/useGsapOverlayEntrance.ts)
   │  ▲
   │  │ HudSnapshot (throttled ~15–20Hz; polymorphic statusPills[] + skillHint — zero flat per-hero fields)
   ▼  │
StickmanGameEngine (src/game/engine.ts)
   ├── Data Layer (JSON): src/data/{heroes,attacks,enemies}/*.json + src/data/dataRegistry.ts
   ├── Rendering: PixiJS v8 (WebGPU preferred + safe WebGL fallback via pixiBootstrap.ts)
   ├── Rig & Spine 2D: src/game/rig.ts + src/game/rig/ikSolver.ts (2-Bone IK) + src/game/render/spineAdapter.ts (@esotericsoftware/spine-pixi-v8)
   ├── Motion (GSAP — VFX/Camera/UI only): src/game/features/gsapMotion.ts
   ├── Polymorphic HUD Builders: src/game/features/heroStatusPills.ts + src/game/features/heroSkillHints.ts
   ├── Combat Feel & Posture: src/game/features/combatFeel.ts (Active Deflect, Input Buffer, Directional Impact)
   ├── Combat Specs: src/game/attacks.ts + src/game/attacks/enemyAttacks.ts (loaded from JSON)
   ├── Heroes (18): src/game/classes.ts + src/game/heroes/<hero>.ts + heroProgression.ts
   ├── Enemies & Bosses (13): bestiaryCatalog.ts + enemiesAndBosses.ts + enemyAiController.ts (Attack Token)
   ├── Modes: campaignMode.ts + expeditionMode.ts + waveSpawner.ts + duelAi*.ts + localPvp*.ts
   ├── Progression: heroProgression.ts + heroTierSystem.ts + gearCatalog.ts + gearEngine.ts + simpleStats.ts + relicsAndSave.ts
   └── Audio: src/game/audio.ts (Hybrid file + Web Audio API synth)
```

### Nhịp mô phỏng và hiển thị
- `src/game/features/frameTiming.ts` tích lũy `ticker.elapsedMS` trước khi Pixi giới hạn thời gian. Mỗi bước mô phỏng dài 1/60 giây. Engine giữ phần dư, chạy tối đa 15 bước mỗi lần gọi và giới hạn thời gian tồn đọng ở 1 giây khi tab bị treo. Hitstop và hiệu ứng làm chậm vẫn áp dụng trong từng bước.
- Pixi vẽ tối đa 60 khung hình/giây. Khung hình không có bước mới được bỏ qua. Các bước chạy bù dùng chung lần vẽ cuối và bỏ qua phần lớn thao tác dựng hình trung gian.
- Trong trận LAN, hai khoảng đo liên tiếp có thời gian khung hình trung bình trên 23 ms sẽ giảm độ phân giải canvas. Mức thấp nhất thông thường là 0,9× và có thể xuống 0,6× khi vượt 40 ms. Sau 10 khoảng liên tiếp dưới 17,5 ms, độ phân giải tăng dần. Khi rời trận, game khôi phục độ phân giải ban đầu. HUD và tọa độ thế giới giữ nguyên.
- Bấm FPS trên HUD để xem trung bình và phân vị 95 của thời gian giữa các lần vẽ trong khoảng một giây gần nhất. JS heap là ước lượng bộ nhớ JavaScript đang dùng (MiB). Trình duyệt thiếu API sẽ hiển thị N/A. Các số đo chỉ nằm trong bộ nhớ phiên chơi.
- Chạy `node --test tests/frameTiming.test.mjs` với Node.js 24 trở lên để kiểm tra nhịp mô phỏng, khung hình chậm và điều chỉnh độ phân giải.

### Quy Ước Bắt Buộc Để Tránh Phình `engine.ts`
- `src/game/engine.ts` chỉ đóng vai trò **nhạc trưởng (orchestrator)** điều phối vòng lặp `update(dt)` và gọi sang các module con.
- Mọi tính năng mới PHẢI đặt tại `src/game/features/<name>.ts`, mọi tướng mới tại `src/game/heroes/<id>.ts`, mọi UI mới tại `src/components/<Name>.tsx`.

---

## 2. Công Thức Combat & Vật Lý

- **Đơn vị không gian:** `1 mét = 50 px`. Sàn đấu chuẩn `100m = 5000px` (tâm tại `2500px`).
- **Tốc độ đánh (`attackSpeedMult`):** `> 1` nghĩa là **nhanh hơn**:
  - `stateDuration = spec.duration / fighter.attackSpeedMult`
- **Giảm sát thương theo Giáp / Giáp Phép (Dimishing Returns):**
  - `effectiveArmor = Math.max(0, armor * (1 - armorPenPct))`
  - `reduction = effectiveArmor / (effectiveArmor + 100)`
- **Chí Mạng:** `dmg = baseDmg * (isCrit ? critDamage : 1)`
- **Năng Lượng & Tuyệt Chiêu (`Q`):** `maxEnergy = 100`. Dùng Q cần `energy >= 100` và `skillQCooldown <= 0`.
- **Quy Tắc Boss PvE:**
  - Miễn choáng cứng / trói cứng / kéo hút (chuyển thành làm chậm `25%` hoặc sát thương phụ).
  - Bùng nổ từ dấu ấn / cộng dồn áp hệ số `bossMarkScale = 0.7`.
- **Phản Đòn Chủ Động (`Deflect`), Báo Hiệu 2 Tầng & Phá Thế (`Posture Break`):**
  - **Phím điều khiển:** PC `K` / `C` / `Chuột Phải` (riêng ChinD khi còn cánh hoa dùng `K`/`C`), Mobile nút `PHẢN` cạnh `NÉ`. `Shift` giữ nguyên là Né (`Dodge`).
  - **Báo hiệu 2 tầng:** Đòn **Vàng `✦`** (Parryable) có thể gạt trong cửa sổ hoàn hảo `0.24s` → chặn `100%` sát thương, vỡ mạnh Giáp Thế địch, hồi Năng Lượng và kích hoạt **Phản Công 100% Crit** cho đòn kế tiếp; đòn **Đỏ `⚠`** (Unblockable) phá phòng thủ nên bắt buộc **Né/Nhảy**.
  - **Phá Thế (`STAGGER`):** Thanh Giáp Thế hổ phách (`guardHp`) hiển thị rõ dưới thanh máu địch & Boss; khi vỡ về `0`, kẻ địch/Boss choáng thế (`2.2s` / `1.55s`), nhận `+35%` sát thương và mở khóa `[X] KẾT LIỄU` nếu máu `≤ 30%`.
  - **Hoạt ảnh Né:** Người chơi luân phiên lộn người, trượt thấp và bật né. Tư thế theo hướng tiến hoặc lùi, với cùng cơ chế dịch chuyển, miễn đòn và hồi chiêu. PvP LAN đồng bộ kiểu né và hướng né.
  - **Chống Khựng Địch (`Enemy Poise`), Né Chủ Động & Nhịp Đánh Nhanh:** Quái thường kháng khựng trên đòn đánh nhẹ liên tiếp (~75%, Boss/Khiên/Cuồng Chiến ~88%; chỉ khựng chắc chắn mỗi đòn thứ 4 hoặc đòn nặng/kỹ năng/Phản Công/Phá Thế) và tự lộn né khỏi chuỗi spam từ 2 đòn trở lên (`cooldown 1.4–2.1s`). Thời gian nghỉ giữa các lượt ra đòn (`aiCooldown`) rút ngắn rõ rệt để địch chủ động áp sát và đánh ngay thay vì đứng nhìn.
  - **Ít quái & Attack Token:** Survival/Campaign giới hạn 1–3 tinh anh chất lượng mỗi đợt, tối đa 2 kẻ áp sát đánh cùng lúc (hoặc 1 khi đi cùng Boss) để trận đấu công bằng và đậm tính đọc chiêu.

---

## 3. Các Hệ Thống Đặc Trưng (Signature Systems)

### A. Đấu Trường Đa Tầng & Địa Hình Tương Tác (`src/game/features/arenaTerrain.ts`)
Mỗi trong 5 Map có bố cục địa hình riêng gồm 3 yếu tố tương tác:
1. **Bệ Cao & Bệ Di Chuyển (`moving` platforms):** Người chơi lẫn AI địch đều biết nhảy lên / bám theo bệ (AI có đường dẫn nhảy theo mục tiêu ở tầng cao).
2. **Bệ Bật Nhảy (`bounce` pads):** Chạm chân phóng cao vút lên không chiến, mở góc Air Combo hoặc né Laser/Bể Dung Nham.
3. **Vật Thể Nổ Theo Map (`explosive` barrels/crystals):** Đánh trúng kích nổ AoE gây sát thương mạnh + phá giáp cho địch đứng gần.

Địa Mạch Phá của Aodawa dùng biên dạng từng cột đá trong `heroes/aodawa.ts` để vẽ mặt sàn, chặn lướt, chặn đường dịch chuyển và cho phép đáp lên đỉnh cột. Trên Tháp Hư Không, các cột nhô từ mặt những tảng đá có sẵn. Các cột giữ nguyên trong lượt dựng và bắt đầu đếm thời gian sụp sau khi lượt dựng kết thúc. PvP LAN đồng bộ tọa độ, chỉ số hình dạng, tuổi và thời gian tồn tại của từng cột.

Moutte dùng `heroes/moutte.ts` để lưu vệt điện, giáp điện và trạng thái ngắm Q. Lôi Bộ kiểm tra đường lao một lần để tính cú trúng trực tiếp, rồi kiểm tra vùng điện rộng hơn để tính từng nhịp giật nhẹ. Engine giữ ID mục tiêu đã ghim khi Sư Điểu đuổi theo. Cú lao và Sư Điểu chỉ phát hiệu ứng nổ tại mục tiêu chịu đòn. PvP LAN đồng bộ hành trình, điểm nổ và thời gian làm chậm.

Trong Q của Chronos, các đối thủ và đạn của họ dừng cập nhật. PvP LAN áp dụng trạng thái đóng băng theo thứ tự input của máy chủ, kể cả khi hai bên bấm chiêu trong cùng một bước. Sư Điểu của Moutte mang thông tin ghim trong gói trúng đòn để cả hai máy xử lý giống nhau khi đối thủ né.

Veldris chỉ đưa tia vệ tinh vào hàng chờ sau khi E trúng địch. Q tiêu một lượt ghim và tia chỉ kiểm tra đúng ID đã ghim. Siêu Tiễn ngang vẫn đi theo hướng ngắm.

Máy khách LAN gom cập nhật con trỏ liên tiếp theo khung hình, gửi phím và thao tác bấm ngay khi nhận. Khung bù mạng đi qua đủ các bước chiến đấu với giới hạn số bước mỗi lần vẽ. Độ phân giải thích ứng theo thời gian khung hình trong trận. Hiệu ứng và tốc độ mô phỏng vẫn dùng cùng dữ liệu.

### Cân bằng PvE, thiên tai và hồi sinh (2026-12)

`features/pveBalance.ts` giữ các hệ số quái/bot; HP nhân một lần trong `spawnEnemy`, tốc đánh tại `beginAttack`, sát thương tại các cổng melee/hazard. Tenacity dùng nhịp đếm control riêng, giảm sức mạnh slow và giảm hất văng; không áp gói PvE cho dummy/duelist. AI caster ngắm đón, ưu tiên thoát vùng nguy hiểm và kiểm tra lối đi/mép vực trước khi né.

`features/naturalHazards.ts` sở hữu lịch, vùng báo và các debuff tạm thời. `stageTerrain.clear/setupForTheme` dọn vòng đời; engine tick khi chơi PvE, áp DoT/rút tài nguyên và đọc modifier khi tính giáp/sát thương/tốc chạy/tốc đánh. Dữ liệu gốc không bị thay đổi; React đọc cảnh báo, lời nguyền và thời gian qua `HudSnapshot.statusPills`. Map 1, Training, Duel và PvP LAN không sinh thiên tai mới.

`voidTowerHazard` dùng thời gian trước slow motion, chu kỳ cố định 10s có Boss. `voidFloatingRocks` tìm đá che, chuyển nguyên → nứt → vỡ và xóa collider/điểm bám/điểm hồi sinh; `stageTerrain` dọn cả bệ bật/prop mất đá chủ. Fighter nhận `revivalBlocked` từ đòn sét: kiểm tra chung qua `features/revivalRules.ts`, không bị xóa bởi hồi máu/tẩy debuff, chỉ đổi map hoặc tạo Fighter mới mới bỏ. Tất cả nguồn hồi sinh tương lai phải gọi `canRevive`/`reviveFighter`; callback hồi máu gọi `healLivingFighter` để không hồi sinh ngầm.

`heroes/kenseiQ.ts` quyết định Q mở miền/đánh thường/buffer/khóa mà không đọc chi phí năng lượng. Miền không refresh khi bấm lặp; input buffer chỉ được tiêu khi hành động sẵn sàng. `heroes/futugoBalance.ts` tập trung hệ số kỹ năng Futugo. `npm test` dùng loader TS trong `tests/registerTypeScript.mjs` để chạy unit và integration fixture từ module thực. [Delta, danh sách file và giới hạn kiểm chứng](BALANCE_UPDATE_2026-12.md).

### Minimap và desktop-only web

`features/minimap.ts` định nghĩa snapshot và hệ số tầm nhìn mặc định 1.15. Engine đưa vị trí đối thủ đang sống từ `enemies` vào `HudSnapshot.minimap`, gồm cả đối thủ PvP đã được đồng bộ. Không thêm bản tin mạng. `components/Minimap.tsx` vẽ SVG người chơi/địch/Boss, hướng nhìn tham khảo (300px thường, 420px Boss, 680px caster), mặt sàn/đá còn lại và khung camera; camera xoay điện ảnh được biểu diễn bằng khung chưa xoay. M đổi trạng thái UI cục bộ trước cổng capture input Duel, N bật/tắt âm thanh; không gửi hai hotkey này sang đối thủ. Minimap giữ lựa chọn hiện/ẩn qua pause và round, mở mặc định khi tạo engine.

Camera trong trận dùng `defaultGameplayZoom`, tức chia zoom cho 1.15 để tăng đúng 15% khoảng cách nhìn theo mỗi chiều; giữ nguyên bố cục camera sảnh. Xóa `MobileAovControls`, `MobileLobbyOverlay`, phát hiện điện thoại, gesture/touch listener, các biến thể HUD/CSS điện thoại và mobile skill hints. App dùng bố cục desktop, viewport 1280 và chiều rộng tối thiểu 1100px. API virtual input còn được replay/đồng bộ Duel dùng nên tiếp tục giữ. `tests/minimap.test.mjs` kiểm tra tất cả mode, marker chết/di chuyển, địa hình Hư Không, phím M không đi qua capture, hệ số tầm nhìn và render SVG/ẩn.

### B. Style Rank D → SSS & Kết Liễu Điện Ảnh (`src/game/features/styleRank.ts`)
- Tăng điểm Style khi đa dạng hóa đòn đánh (đánh thường, trên không, E, Q, Né Hoàn Hảo, Parry, kích nổ vật thể địa hình); bị đánh trúng hoặc spam 1 chiêu lặp lại sẽ tụt/kìm Style.
- Cấp hạng: `D → C → B → A → S → SS → SSS`. Hạng càng cao thưởng thêm tốc độ hồi Năng Lượng và Souls sau trận.
- **Kết Liễu Điện Ảnh (Cinematic Finisher):** `X` xác nhận lại mục tiêu còn sống theo khoảng cách, HP và Style Rank. Cảnh kết liễu gọi cùng luồng xử lý tử vong với các đòn đánh thường để ghi nhận hạ gục, phần thưởng và tiến độ đợt quái một lần.
- **Va chạm.** Đòn cận chiến và đạn ngắm kiểm tra vùng đầu theo khớp đầu đang hiển thị bên cạnh vùng thân.

### C. Chế Độ Chơi & Tiến Trình
1. **Chiến Dịch 5 Map × 10 Stage (`campaignMode.ts` & `CampaignMapPage.tsx`):**
   - Toàn màn hình `100vw × 100vh`.
   - Khóa tiến trình tuyến tính: Ban đầu mở Map 1; vượt xong Stage 10 (hạ Boss Map) mới mở khóa Map tiếp theo (tổng 50 Stage, 5 Boss độc quyền).
2. **Hành Trình Đột Kích Roguelike (`expeditionMode.ts` & `ExpeditionOverlay.tsx`):**
   - **3 Chương × 10 Tầng** (tổng 30 tầng; tầng 5 là Tinh Anh / Thử Thách, tầng 10 là Boss Chương).
   - Chương 1 gặp **Kurogane**; Chương 2 và Chương 3 tạm dùng **Raiden-X** và **Eclipse Sovereign** (`Boss Tạm Thời`) cho đến khi thiết kế Boss mới riêng.
   - Chọn xong tầng sẽ lập tức vào trận chiến thực tế của tầng đó; thắng trận mới mở bản đồ chọn tầng kế tiếp.
3. **Survival Waves & Boss Rush (`waveSpawner.ts`):**
   - Survival: Quái leo thang dần qua đủ 8 chủng; mỗi 3 Wave gặp 1 Boss trong vòng xoay 5 Boss; chọn Cổ Vật (Relic) ở mốc Wave.
   - Boss Rush: Chinh phục liên tiếp 5 Boss tăng cấp sức mạnh & trang bị.
4. **LAN / Local Realtime PvP (`localPvpClient.ts`, `server/pvpRelayPlugin.mjs`) & Phòng Tập (`Training`):**
   - Gói chọn tướng PvP LAN gửi cấp và bộ trang bị/ngọc đã lắp cho tướng sở hữu, hoặc `null` cho tướng dùng thử cấp 1. Cả WebSocket và BroadcastChannel thay thế bộ đồ cũ khi nhận `null`. Màn chọn, hai phía mô phỏng và bảng soi đồ dùng chung phép tính chỉ số từ bộ đồ, với HP tối đa lấy trực tiếp từ kết quả.
   - Khi có kết quả chung cuộc, engine chính của người thắng gọi `localPvpRewards.ts` một lần cho trận, cộng Souls, Ngọc Lục Bảo và trang bị vào kho, lưu tiến trình và chuyển phần thưởng qua `HudSnapshot`. Lượt tái đấu có mã trận mới.
   - `localPvpDuel.ts` áp kết quả chung cuộc cho P2 trước bước giảm bộ đếm của cùng tick để cả hai mở màn kết quả ở tick cuối. P1 xác nhận yêu cầu pause từ hai phía và dừng phát tick cho đến khi tiếp tục. Sau trận, cả hai có thể giữ mã phòng bằng cách về phòng chờ. WebSocket và BroadcastChannel đều chuyển quyền chủ phòng cho người còn lại khi P1 rời.
   - Đấu LAN qua WebSocket, dự phòng bằng BroadcastChannel cho hai tab. Chỉ số RTT đo thời gian gửi ping và nhận pong từ relay WebSocket mỗi 1,4 giây, bao gồm cả thời gian chờ trình duyệt xử lý. Độ trễ từ thao tác đến khi đối thủ nhìn thấy còn phụ thuộc máy đối thủ và nhịp truyền trạng thái.

### D. Tiến Cấp 5 Bậc, Ngọc Lục Bảo, Gacha Mảnh (1–5) & Kinh Tế (`heroProgression.ts`, `heroTierSystem.ts`, `gearEngine.ts`)
- **Quyền sở hữu Tướng:** Người chơi mới mở khóa miễn phí **Kazetsu (hạng `B`, Cấp 1/5)** và trang bị khởi đầu (`180 Souls`, `0 Ngọc Lục Bảo`); các tướng còn lại khóa trong Chiêu Mộ, Ghép Mảnh & Cửa Hàng. Hạng tướng từ `B` đến `SS`; Style Rank là thang riêng.
- **Tiến Cấp 5 Bậc & Sức Mạnh Tổng Thể (`heroProgression.ts`):**
  - Mọi tướng định nghĩa bắt buộc trong `HERO_PROGRESSION_REGISTRY: Record<CharacterId, HeroProgressionProfile>` (kèm fallback runtime theo Role/Tier) gồm đường cong tăng trưởng riêng và 4 mốc nội tại riêng ở Cấp `2 → 5`.
  - **Sức Mạnh Tổng Thể (`Hiện tại / Trần`)** chỉ tính từ **Tướng + Cấp 1–5** (không cộng Đồ & Ngọc), dao động riêng từng tướng quanh trần hạng: `B ~840`, `A ~900`, `A+ ~935`, `S ~980`, `S+ ~1005`, `SS ~1100`.
  - Nâng mỗi cấp tiêu hao **`1` Bản sao trùng + Ngọc Lục Bảo** tăng dần theo hạng (`B: 18..80 ◆` → `SS: 90..390 ◆`), xem trước trực tiếp tăng/giảm chỉ số & Sức Mạnh ngay trong Armory.
- **Chiêu Mộ Chung (`220 Souls ×1` / `1,980 Souls ×10`, Tổng `100%`):**
  - **16% Tướng Nguyên Con** (`SS 0.15%`, `S+ 0.45%`, `S 1.2%`, `A+ 2.2%`, `A 3.5%`, `B 4.0%`, `C 4.5%`; Pity `25` lượt `≥ S`, `70` lượt `S+/SS`).
  - **64% Mảnh Tướng (`1–5` mảnh/lượt theo hạng, số mảnh càng nhiều tỷ lệ càng thấp):** cộng dồn theo từng tướng & màu hạng; đủ **`40` mảnh ghép `1` tướng** (mở khóa hoặc `+1` bản sao nâng cấp).
  - **20% Ngọc Lục Bảo** (`3 / 6 / 12 / 25 / 50 ◆`).
- **Gacha Ngọc Lục Bảo Riêng** có giá `160 Souls ×1` hoặc `1,440 Souls ×10`. Phần thưởng lần lượt là `1 / 3 / 4 / 9 / 17 / 40 ◆`. Sau 19 lượt liên tiếp dưới 9 ngọc, lượt thứ 20 bảo đảm ít nhất 9 ngọc.
- **Cầu Vồng trong Đúc Cổ Vật.** Mỗi lượt kiểm tra 0,01% trước bảng rơi thường khi còn thiếu thẻ. Kết quả cập nhật kho ngay trong vòng lặp quay ×10 và thẻ đã có bị loại khỏi danh sách quay. Save chuẩn hóa số bản Cầu Vồng về một. Mua và phân giải đều chặn hai thẻ này.
- **Chỉ số trang bị.** Danh mục tạo dòng chỉ số hiển thị từ giá trị dùng để tính sức mạnh. Cầu Vồng dùng chung giới hạn lắp với Thần Thoại. Chỉ số ẩn chỉ hợp vào bộ chỉ số trận khi lắp thẻ. Phản sát thương dùng lượng máu thực mất sau khiên từ đòn trực tiếp, có lực phản giới hạn và dùng luồng phản đòn hiện có trong PvP LAN.
- **Kinh Tế Siết Chặt (`×1.5`):** Mua trực tiếp hạng `B → S` (`B: 1,800`, `A: 3,900`, `A+: 7,200`, `S: 12,750`; `S+/SS` chỉ qua Gacha / 40 Mảnh); giá Đồ/Ngọc `×1.5`, Đúc Cổ Vật `180/1,620`, Đổi Kệ `135`, Phân giải hoàn `30%`, thu nhập Souls trong trận giảm ~45% và đã bỏ nút test `+300 Souls`.

---

## 4. Cấu Trúc Lưu Trữ và Tài Khoản LAN

Chạy `START_GAME.bat` hoặc `npm run dev` bằng Node.js 22.13 trở lên. Bản đã build dùng `npm run preview`. Người chơi mở địa chỉ LAN và cổng mà Vite in ra. Dịch vụ `/api/player-account/` chạy trên cùng máy, dùng SQLite tích hợp trong Node.js. Cần có thư viện game đã cài để khởi động khi ngoại tuyến.

Mặc định, cơ sở dữ liệu nằm tại `%USERPROFILE%\.stickman-battle-accounts\stickman-accounts.sqlite` trên Windows. Có thể đặt `STICKMAN_ACCOUNTS_DIR` thành đường dẫn tuyệt đối tới một thư mục riêng ngoài thư mục mã nguồn. Giữ thư mục này khi cài bản mới hoặc khởi động lại. Khi chuyển máy hoặc sao lưu, tắt server rồi sao chép thư mục dữ liệu. Nếu chạy bằng tài khoản hệ điều hành khác, cấu hình cùng đường dẫn dữ liệu và cấp quyền phù hợp. Nếu dùng tên máy tùy chỉnh trong LAN, có thể thêm tên đó qua `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS`.

Mật khẩu lưu dưới dạng băm scrypt với muối riêng. Mã khôi phục ngẫu nhiên chỉ hiện khi tạo tài khoản, khi đặt lại mật khẩu hoặc khi chủ tài khoản tạo mã mới. Mỗi lần đổi mật khẩu cấp mã thay thế và vô hiệu phiên cũ. Cookie phiên sống tối đa 30 ngày. Đăng nhập cùng tài khoản ở trình duyệt khác thay thế phiên trước. [Node.js Crypto](https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback) · [Node.js SQLite](https://nodejs.org/download/release/v22.13.1/docs/api/sqlite.html)

Mặc định địa chỉ LAN chạy HTTP, nên chỉ dùng trên mạng tin cậy và đặt mật khẩu riêng cho game. Khi chạy qua HTTPS trực tiếp, cookie phiên có thêm thuộc tính `Secure`. [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)

Bản lưu tài khoản có số phiên bản để tránh ghi đè từ tab cũ. Bản gửi chưa xác nhận được giữ tạm trong tab để gửi lại khi mạng phục hồi hoặc khi tải lại trang. Bản lưu Khách dùng khóa `stickman_battle_save_v1` theo từng địa chỉ trong `localStorage`. Khi tạo tài khoản, người chơi có thể chọn nhập dữ liệu đang có tại địa chỉ đó. Trên máy mới, đăng nhập sẽ đọc bản lưu tài khoản từ server.

Quản lý tại `src/game/features/relicsAndSave.ts`:
- `souls`, `emeralds`, `bestWave`, `bestExpeditionAct`, `highestStyleRank`
- `campaignProgress`: tiến độ mở khóa Map 1–5 và số Stage cao nhất mỗi Map (`0..10`)
- `inventory`: số lượng trang bị & ngọc sở hữu
- `heroLoadouts` lưu bộ trang bị và ngọc riêng từng tướng. Mỗi bản sao trong kho chỉ có thể lắp cho một tướng. Kho Tướng chỉ hiện bản còn dùng được cho tướng đang chọn. Khi save cũ gán vượt số bản trong kho, game giữ bộ đồ của tướng đang chọn trước rồi giữ các lượt gán còn đủ bản theo thứ tự lưu. Số bản đồ hoặc ngọc thông thường trong kho được giữ nguyên. Mỗi thẻ Cầu Vồng giữ tối đa một bản.
- `heroLevels`, `heroCopies`, `heroShards`: cấp độ `1..5`, số bản sao dư, số mảnh từng tướng (`40` mảnh = `1` tướng)
- `heroGachaPity`, `emeraldGachaPity`, `gachaPity`: bộ đếm Pity Chiêu Mộ Tướng, Gacha Ngọc Lục Bảo và Đúc Cổ Vật
- `shopRotation`: danh sách xoay vòng cửa hàng
- `bestiaryProgress`: bản ghi `encounters`, `kills`, `discoveredAt` cho từng trong 13 kẻ địch/Boss đã chạm trán.

---

## 5. Điều Hướng Lobby, HUD Gọn & Phím Tắt

- Góc trên phải của lobby có Hồ sơ, Cài đặt và ví Souls/Ngọc. Góc dưới trái có thẻ Tướng và `Đổi Tướng & Đồ [U]`. Góc dưới phải có `Sổ Tay Địch [B]`, `Chiêu Mộ` và `Cửa Hàng` cạnh **`BATTLE!`**. Cài đặt chứa âm thanh, nhạc nền và xóa tiến trình.
- **HUD Trong Trận Sạch Rối:** Đã gỡ thanh chú thích phím dưới đáy, gỡ nút `Rig [T]` và nút `Lobby` ở thanh trên khi đang chiến đấu (dùng `Tạm Dừng [Esc]` để thoát về sảnh).
- **Hash Routes:** `#/lobby` → `#/battle` (`BattleHubOverlay`) → `#/battle/maps` (`CampaignMapPage`).
- **Phím tắt toàn cục:** `U` (Armory ở Lobby / Soi đồ trong trận), `B` (Sổ Tay Kẻ Địch ở Lobby), `Tab` (Soi đồ 2 bên), `M` (bản đồ nhỏ), `N` (tắt/bật âm thanh), `Esc` (đóng cửa sổ / tạm dừng).
