---
name: add-hero
description: >-
  Use this skill whenever designing, implementing, or integrating a new playable
  character (hero) in Stickman Battle. Covers types, stats, attacks, modular
  hero logic, rig/renderer, VFX/audio, HUD, GDD sync, and build verification.
---

# Workflow: Thêm Nhân Vật Mới (Add Hero)

Quy trình chuẩn để đưa một nhân vật mới từ thiết kế vào game mà không làm phình `src/game/engine.ts` và không bỏ sót thành phần nào.

## Bước 1 — Đối chiếu thiết kế & hợp đồng dữ liệu
1. Đọc mục tương ứng trong `GAME_DESIGN_DOC.md` (nhận diện, chỉ số, nội tại, đánh thường, E, Q, quy tắc Boss).
2. Kiểm tra không trùng lặp `CharacterId`, `WeaponStyle`, tên `FighterState` trong `src/game/types.ts`.
3. Xác nhận tướng chỉ dùng tối đa **1 phím phụ** ngoài `A/D/W/Space/LMB/Shift/E/Q` (ưu tiên `R`, hoặc `F` nếu thật sự cần).

## Bước 2 — Khai báo kiểu & chỉ số lõi
1. **`src/game/types.ts`:**
   - Thêm `<id>` vào union `CharacterId`.
   - Nếu cần role mới (ví dụ `summoner`, `hybrid`), thêm vào `HeroRole`.
   - Thêm `<weapon_style>` vào `WeaponStyle`.
   - Thêm các trạng thái animation vào `FighterState` với tiền tố `<id>` (ví dụ `kazetsuAttack1`, `kazetsuSkillE`).
   - Thêm các trường HUD riêng của tướng vào `HudSnapshot` (ví dụ thanh Gió, Đạn/Nhiệt, Vết Trảm, HP Hình Nhân).
2. **`src/game/classes.ts`:**
   - Thêm entry vào `CHARACTER_DEFINITIONS` (đủ `stats`, `palette`, `skills`, `difficultyStars` trên thang 1–7★).
   - Thêm vào `CHARACTER_LIST` và cập nhật `HERO_ROLE_FILTERS` nếu thêm role mới.
3. **`src/game/attacks.ts`:**
   - Khai báo đầy đủ `AttackSpec` cho combo mặt đất, biến thể `Chạy+Click` / `Lùi+Click`, đòn trên không, E và Q.
   - Nhớ quy ước: `attackSpeedMult > 1` là đánh nhanh hơn (`stateDuration = duration / attackSpeedMult`).

## Bước 3 — Tách module logic riêng cho tướng (Bắt buộc)
Không viết dồn hàng trăm dòng `if (this.characterId === '<id>')` trực tiếp vào `src/game/engine.ts`.
1. Tạo `src/game/heroes/<id>.ts` chứa:
   - State riêng của tướng (tài nguyên nội tại, thực thể phụ như Hình Nhân / Ảnh Kiếm / Vết Trảm / Nét vẽ Q).
   - Hàm `reset()`, `update(dt, ctx)`, `onBasicAttack()`, `onSkillE()`, `onSkillQ()`, `onExtraKeyR()`, `onHitEnemy()`, `getHudFields()`.
2. Trong `src/game/engine.ts`, chỉ giữ lớp điều phối mỏng gọi sang module `src/game/heroes/<id>.ts`.
3. Áp dụng đầy đủ **quy tắc PvE với Boss**: Boss miễn choáng/trói/hút cứng (chuyển thành làm chậm 25% hoặc sát thương phụ) và sát thương cộng dồn dấu áp `bossMarkScale = 0.7`.

## Bước 4 — Rig, Renderer, VFX & Âm thanh
1. **`src/game/rig.ts`:** Thêm tư thế idle đặc trưng + keyframe cho từng `FighterState` mới.
2. **`src/game/fighterRenderer.ts`:** Vẽ phụ kiện nhận diện (băng đô, vỏ kiếm rỗng, thương-pháo, dây chỉ...) và vũ khí theo `WeaponStyle` đúng phong cách High-Contrast Neon Silhouette.
3. **`src/game/vfx.ts`:** Thêm VFX đặc trưng cho đánh thường, nội tại, E, Q (và vẽ thực thể phụ nếu có).
4. **`src/game/audio.ts` & `public/audio/README.md`:** Thêm âm thanh fallback Web Audio synth + khai báo đường dẫn file âm thanh tùy chọn cho tướng.

## Bước 5 — HUD & Giao diện chọn tướng
1. **`src/App.tsx`:**
   - Hiển thị thanh tài nguyên nội tại / trạng thái riêng của tướng từ `HudSnapshot` (chỉ hiện khi đang chọn tướng đó).
   - Kiểm tra card trong Kho Nhân Vật hiển thị đúng Role, số sao 1–7★, bảng mô tả chiêu và nút test trong Training Room.

## Bước 6 — Kiểm chứng & đồng bộ tài liệu
1. Chạy `npm run build` (`tsc -b && vite build`) và xử lý sạch mọi lỗi TypeScript/build.
2. Cập nhật trạng thái tướng trong `GAME_DESIGN_DOC.md` (chuyển từ kế hoạch sang danh sách chính thức nếu đã playable).
3. Kiểm tra nhanh các kịch bản trong Training Room: đứng yên, đỡ đòn (Guard Break), chiến đấu thật và Boss Rush.
