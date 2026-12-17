# STICKMAN BATTLE — Đặc Tả Kiến Trúc & Hệ Thống Game (Game Architecture Spec)

> Tài liệu kỹ thuật tổng quan dành cho các phiên phát triển kế tiếp: mô tả rõ vòng lặp engine, công thức combat, địa hình tương tác, Style Rank, chế độ chơi, lưu trữ dữ liệu và cấu trúc UI/Router.

---

## 1. Kiến Trúc Tổng Thể (PixiJS v8 WebGPU/WebGL + Spine 2D + GSAP + JSON Data + React)

```text
React Shell (src/App.tsx + src/components/* + src/hooks/useGsapOverlayEntrance.ts)
   │  ▲
   │  │ HudSnapshot (throttled ~15–20Hz + instant on phase/event changes)
   ▼  │
StickmanGameEngine (src/game/engine.ts)
   ├── Data Layer (JSON): src/data/{heroes,attacks,enemies}/*.json + src/data/dataRegistry.ts
   ├── Rendering: PixiJS v8 (WebGPU preferred + safe WebGL fallback via pixiBootstrap.ts)
   ├── Rig & Spine 2D: src/game/rig.ts + src/game/rig/ikSolver.ts (2-Bone IK) + src/game/render/spineAdapter.ts (@esotericsoftware/spine-pixi-v8)
   ├── Motion (GSAP — VFX/Camera/UI only): src/game/features/gsapMotion.ts
   ├── Combat Specs: src/game/attacks.ts + src/game/attacks/enemyAttacks.ts (loaded from JSON)
   ├── Heroes (17): src/game/classes.ts + src/game/heroes/<hero>.ts
   ├── Enemies & Bosses (13): bestiaryCatalog.ts + enemiesAndBosses.ts + enemyAiController.ts
   ├── Modes: campaignMode.ts + expeditionMode.ts + waveSpawner.ts + duelAi*.ts + localPvp*.ts
   ├── Progression: gearCatalog.ts + gearEngine.ts + relicsAndSave.ts
   └── Audio: src/game/audio.ts (Hybrid file + Web Audio API synth)
```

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

---

## 3. Các Hệ Thống Đặc Trưng (Signature Systems)

### A. Đấu Trường Đa Tầng & Địa Hình Tương Tác (`src/game/features/arenaTerrain.ts`)
Mỗi trong 5 Map có bố cục địa hình riêng gồm 3 yếu tố tương tác:
1. **Bệ Cao & Bệ Di Chuyển (`moving` platforms):** Người chơi lẫn AI địch đều biết nhảy lên / bám theo bệ (AI có đường dẫn nhảy theo mục tiêu ở tầng cao).
2. **Bệ Bật Nhảy (`bounce` pads):** Chạm chân phóng cao vút lên không chiến, mở góc Air Combo hoặc né Laser/Bể Dung Nham.
3. **Vật Thể Nổ Theo Map (`explosive` barrels/crystals):** Đánh trúng kích nổ AoE gây sát thương mạnh + phá giáp cho địch đứng gần.

### B. Style Rank D → SSS & Kết Liễu Điện Ảnh (`src/game/features/styleRank.ts`)
- Tăng điểm Style khi đa dạng hóa đòn đánh (đánh thường, trên không, E, Q, Né Hoàn Hảo, Parry, kích nổ vật thể địa hình); bị đánh trúng hoặc spam 1 chiêu lặp lại sẽ tụt/kìm Style.
- Cấp hạng: `D → C → B → A → S → SS → SSS`. Hạng càng cao thưởng thêm tốc độ hồi Năng Lượng và Souls sau trận.
- **Kết Liễu Điện Ảnh (Cinematic Finisher):** Khi hạ Boss hoặc kẻ địch cuối cùng ở Style Rank cao / đòn kết liễu nặng, kích hoạt slow-motion điện ảnh + đường cắt tương phản + zoom nhẹ.

### C. Chế Độ Chơi & Tiến Trình
1. **Chiến Dịch 5 Map × 10 Stage (`campaignMode.ts` & `CampaignMapPage.tsx`):**
   - Toàn màn hình `100vw × 100vh`.
   - Khóa tiến trình tuyến tính: Ban đầu mở Map 1; vượt xong Stage 10 (hạ Boss Map) mới mở khóa Map tiếp theo (tổng 50 Stage, 5 Boss độc quyền).
2. **Hành Trình Đột Kích Roguelike (`expeditionMode.ts` & `ExpeditionOverlay.tsx`):**
   - 3 Chương × 5 Tầng (mỗi tầng chọn nhánh phòng: Chiến Đấu, Tinh Anh, Biến Cố Đấu Trường, Trạm Nghỉ, Boss Chương).
   - Chọn xong tầng sẽ lập tức vào trận chiến thực tế của tầng đó; thắng trận mới mở bản đồ chọn tầng kế tiếp.
3. **Survival Waves & Boss Rush (`waveSpawner.ts`):**
   - Survival: Quái leo thang dần qua đủ 8 chủng; mỗi 3 Wave gặp 1 Boss trong vòng xoay 5 Boss; chọn Cổ Vật (Relic) ở mốc Wave.
   - Boss Rush: Chinh phục liên tiếp 5 Boss tăng cấp sức mạnh & trang bị.
4. **1v1 Hero Duel (BO3 AI) & Local Realtime PvP (`localPvpClient.ts`, `server/pvpRelayPlugin.mjs`):**
   - Hỗ trợ AI 17 tướng + đấu LAN/2-Tab qua WebSocket/BroadcastChannel độ trễ ~1–3ms.

### D. Trang Bị, Ngọc & Gacha Pity (`gearCatalog.ts`, `gearEngine.ts`, `ArmoryOverlay.tsx`)
- 4 ô trang bị (`Vũ Khí`, `Giáp`, `Giày`, `Lõi`) + 3 ô Ngọc (`Đỏ`, `Lam`, `Vàng`). Tối đa **1 món Thần Thoại (`mythic`)** mỗi bộ đồ.
- **Giao diện Armory 2 cột:** Trái là sân khấu sống nhân vật chiếu đèn theo màu tướng + sơ đồ đường line dấu `[+]` xung quanh nhân vật (bấm ô hoặc nút Kho Đồ sẽ mở lưới kho gọn ngay bên trái kèm xem trước chênh lệch chỉ số xanh/đỏ trực tiếp trên bảng thông tin bên phải).

---

## 4. Cấu Trúc Lưu Trữ (`localStorage` — `stickman_battle_save_v2`)

Quản lý tại `src/game/features/relicsAndSave.ts`:
- `souls`, `bestWave`, `bestExpeditionAct`, `highestStyleRank`
- `campaignProgress`: tiến độ mở khóa Map 1–5 và số Stage cao nhất mỗi Map (`0..10`)
- `inventory`: số lượng trang bị & ngọc sở hữu
- `heroLoadouts`: bộ trang bị & ngọc riêng từng tướng
- `gachaPity`: bộ đếm bảo hiểm Gacha (Epic / Legendary / Mythic)
- `shopRotation`: danh sách xoay vòng cửa hàng
- `bestiaryProgress`: bản ghi `encounters`, `kills`, `discoveredAt` cho từng trong 13 kẻ địch/Boss đã chạm trán.

---

## 5. Điều Hướng Lobby & Phím Tắt

- **Lobby gọn kiểu Mobile:** Sân khấu mở toàn màn hình, thanh trên gọn (`Sổ Tay Địch [B]`, `Cửa Hàng & Gacha`, âm thanh, rig), góc dưới trái thẻ Tướng + `Đổi Tướng & Đồ [U]`, góc dưới phải 1 nút **`BATTLE!`** duy nhất.
- **Hash Routes:** `#/lobby` → `#/battle` (`BattleHubOverlay`) → `#/battle/maps` (`CampaignMapPage`).
- **Phím tắt toàn cục:** `U` (Armory ở Lobby / Soi đồ trong trận), `B` (Sổ Tay Kẻ Địch ở Lobby), `Tab` (Soi đồ 2 bên), `T` (Hiện khung xương Rig), `M` (Tắt/bật âm thanh), `Esc` (Đóng modal / Tạm dừng).
