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
   ├── Heroes (17): src/game/classes.ts + src/game/heroes/<hero>.ts
   ├── Enemies & Bosses (13): bestiaryCatalog.ts + enemiesAndBosses.ts + enemyAiController.ts (Attack Token)
   ├── Modes: campaignMode.ts + expeditionMode.ts + waveSpawner.ts + duelAi*.ts + localPvp*.ts
   ├── Progression: gearCatalog.ts + gearEngine.ts + simpleStats.ts + relicsAndSave.ts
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
- **Phản Đòn Chủ Động (`Deflect`), Báo Hiệu 2 Tầng & Phá Thế (`Posture Break`):**
  - **Phím điều khiển:** PC `K` / `C` / `Chuột Phải` (riêng ChinD khi còn cánh hoa dùng `K`/`C`), Mobile nút `PHẢN` cạnh `NÉ`. `Shift` giữ nguyên là Né (`Dodge`).
  - **Báo hiệu 2 tầng:** Đòn **Vàng `✦`** (Parryable) có thể gạt trong cửa sổ hoàn hảo `0.24s` → chặn `100%` sát thương, vỡ mạnh Giáp Thế địch, hồi Năng Lượng và kích hoạt **Phản Công 100% Crit** cho đòn kế tiếp; đòn **Đỏ `⚠`** (Unblockable) phá phòng thủ nên bắt buộc **Né/Nhảy**.
  - **Phá Thế (`STAGGER`):** Thanh Giáp Thế hổ phách (`guardHp`) hiển thị rõ dưới thanh máu địch & Boss; khi vỡ về `0`, kẻ địch/Boss choáng thế (`2.2s` / `1.55s`), nhận `+35%` sát thương và mở khóa `[X] KẾT LIỄU` nếu máu `≤ 30%`.
  - **Né Lộn Nhào 360° (`Somersault Dodge`):** Né tiến lộn người về trước (`dodgeDir = +1`), né lùi khỏi kẻ địch lộn ngược về sau (`dodgeDir = -1`) nhưng vẫn giữ mặt hướng về đối thủ để sẵn sàng phản công.
  - **Chống Khựng Địch (`Enemy Poise`), Né Chủ Động & Nhịp Đánh Nhanh:** Quái thường kháng khựng trên đòn đánh nhẹ liên tiếp (~75%, Boss/Khiên/Cuồng Chiến ~88%; chỉ khựng chắc chắn mỗi đòn thứ 4 hoặc đòn nặng/kỹ năng/Phản Công/Phá Thế) và tự lộn né khỏi chuỗi spam từ 2 đòn trở lên (`cooldown 1.4–2.1s`). Thời gian nghỉ giữa các lượt ra đòn (`aiCooldown`) rút ngắn rõ rệt để địch chủ động áp sát và đánh ngay thay vì đứng nhìn.
  - **Ít quái & Attack Token:** Survival/Campaign giới hạn 1–3 tinh anh chất lượng mỗi đợt, tối đa 2 kẻ áp sát đánh cùng lúc (hoặc 1 khi đi cùng Boss) để trận đấu công bằng và đậm tính đọc chiêu.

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
   - **3 Chương × 10 Tầng** (tổng 30 tầng; tầng 5 là Tinh Anh / Thử Thách, tầng 10 là Boss Chương).
   - Chương 1 gặp **Kurogane**; Chương 2 và Chương 3 tạm dùng **Raiden-X** và **Eclipse Sovereign** (`Boss Tạm Thời`) cho đến khi thiết kế Boss mới riêng.
   - Chọn xong tầng sẽ lập tức vào trận chiến thực tế của tầng đó; thắng trận mới mở bản đồ chọn tầng kế tiếp.
3. **Survival Waves & Boss Rush (`waveSpawner.ts`):**
   - Survival: Quái leo thang dần qua đủ 8 chủng; mỗi 3 Wave gặp 1 Boss trong vòng xoay 5 Boss; chọn Cổ Vật (Relic) ở mốc Wave.
   - Boss Rush: Chinh phục liên tiếp 5 Boss tăng cấp sức mạnh & trang bị.
4. **LAN / Local Realtime PvP (`localPvpClient.ts`, `server/pvpRelayPlugin.mjs`) & Phòng Tập (`Training`):**
   - Đấu LAN/2-Tab qua WebSocket/BroadcastChannel độ trễ ~1–3ms (chế độ 1v1 Hero Duel AI đã được gỡ khỏi Battle Hub để tập trung chất lượng PvE).

### D. Tướng Sở Hữu, Chiêu Mộ Gacha Chuẩn % & Trang Bị (`heroTierSystem.ts`, `gearEngine.ts`, `simpleStats.ts`)
- **Quyền sở hữu Tướng:** Người chơi mới chỉ mở khóa mặc định **Kazetsu (hạng `C`)** và trang bị khởi đầu; 16 tướng còn lại khóa trong Chiêu Mộ & Cửa Hàng.
- **Phân tầng rõ ràng (chỉ mã hạng `C`, `B`, `A`, `A+`, `S`, `S+`, `SS`):**
  - Mua trực tiếp bằng Souls cho hạng **`B → S`** (`B: 350`, `A: 650`, `A+: 1100`, `S: 1800`).
  - Hạng **`S+`** và **`SS`** chỉ mở khóa qua **Gacha Chiêu Mộ** (`×1: 120 Souls`, `×10: 1080 Souls`).
  - Tỷ lệ Gacha tổng chuẩn `100%`: `SS 1%`, `S+ 3%`, `S 8%`, `A+ 14%`, `A 22%`, `B 26%`, `C 26%`, kèm Pity `≥ S` mỗi `20` lượt và `≥ S+` mỗi `50` lượt.
- **Trang Bị & Armory 2 cột tinh giản:** 4 ô trang bị (`Vũ Khí`, `Giáp`, `Giày`, `Lõi`) + 3 ô Ngọc (`Đỏ`, `Lam`, `Vàng`, tối đa 1 Thần Thoại). Armory chỉ liệt kê tướng đã sở hữu, hiển thị 3 Bộ Gợi Ý 1 chạm (`Cân Bằng`, `Phá Thế`, `Phản Đòn`) và 4 Chỉ Số Cốt Lõi.

---

## 4. Cấu Trúc Lưu Trữ (`localStorage` — `stickman_battle_save_v2`)

Quản lý tại `src/game/features/relicsAndSave.ts`:
- `souls`, `bestWave`, `bestExpeditionAct`, `highestStyleRank`
- `campaignProgress`: tiến độ mở khóa Map 1–5 và số Stage cao nhất mỗi Map (`0..10`)
- `inventory`: số lượng trang bị & ngọc sở hữu
- `heroLoadouts`: bộ trang bị & ngọc riêng từng tướng
- `heroCopies` & `heroGachaPity`: số bản sao tướng sở hữu (`kazetsu` mặc định) và bộ đếm Pity Chiêu Mộ Tướng (`sinceS`, `sinceTop`).
- `gachaPity`: bộ đếm bảo hiểm Gacha Trang bị (Epic / Legendary / Mythic)
- `shopRotation`: danh sách xoay vòng cửa hàng
- `bestiaryProgress`: bản ghi `encounters`, `kills`, `discoveredAt` cho từng trong 13 kẻ địch/Boss đã chạm trán.

---

## 5. Điều Hướng Lobby, HUD Gọn & Phím Tắt

- **Lobby gọn kiểu Mobile:** Sân khấu mở toàn màn hình, thanh trên gọn (`Sổ Tay Địch [B]`, `Chiêu Mộ & Cửa Hàng`, âm thanh), góc dưới trái thẻ Tướng + `Đổi Tướng & Đồ [U]`, góc dưới phải 1 nút **`BATTLE!`** duy nhất.
- **HUD Trong Trận Sạch Rối:** Đã gỡ thanh chú thích phím dưới đáy, gỡ nút `Rig [T]` và nút `Lobby` ở thanh trên khi đang chiến đấu (dùng `Tạm Dừng [Esc]` để thoát về sảnh).
- **Hash Routes:** `#/lobby` → `#/battle` (`BattleHubOverlay`) → `#/battle/maps` (`CampaignMapPage`).
- **Phím tắt toàn cục:** `U` (Armory ở Lobby / Soi đồ trong trận), `B` (Sổ Tay Kẻ Địch ở Lobby), `Tab` (Soi đồ 2 bên), `M` (Tắt/bật âm thanh), `Esc` (Đóng modal / Tạm dừng).
