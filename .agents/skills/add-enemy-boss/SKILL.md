---
name: add-enemy-boss
description: Quy trình chuẩn thêm chủng kẻ địch mới hoặc Boss mới cho Stickman Battle — đảm bảo có đủ chỉ số, bộ kỹ năng riêng, rig animation, silhouette PixiJS, AI, spawner và hồ sơ Sổ Tay Kẻ Địch (Bestiary).
---

# Skill: Thêm Kẻ Địch Hoặc Boss Mới (`add-enemy-boss`)

Dùng skill này bất cứ khi nào cần thêm một loại quái thường, quái tinh nhuệ màn sau, hoặc Boss mới vào **Stickman Battle**.

## Nguyên Tắc Cốt Lõi
1. **Không reskin chỉ tăng máu/ATK:** Mọi kẻ địch/Boss mới bắt buộc có ít nhất **1–2 kỹ năng riêng**, **tạo hình silhouette PixiJS riêng**, và **hoạt ảnh Rig riêng**.
2. **Bảo mật Sổ Tay Kẻ Địch (`Bestiary`):** Mọi thực thể mới PHẢI đăng ký vào `BESTIARY_CATALOG` để tự động khóa (`???`) cho tới khi người chơi thực sự chạm trán trong chiến đấu.
3. **Không nhồi logic vào `engine.ts`:** Đặt toàn bộ dữ liệu & AI vào các module tách biệt dưới đây.

## Checklist 9 Bước Bắt Buộc

1. **Định nghĩa Type (`src/game/types.ts`):**
   - Thêm ID mới vào union `EnemyArchetype` (ví dụ `'pyromancer'` hoặc `'boss_tempest'`).
   - Nếu có trạng thái đòn đánh/cast mới, thêm vào `FighterState`.

2. **Đăng ký Sổ Tay & Palette (`src/game/features/bestiaryCatalog.ts`):**
   - Tạo palette màu nổi bật (`FighterPalette`).
   - Thêm entry đầy đủ vào `BESTIARY_CATALOG` và mảng `BESTIARY_LIST`: `code` (`E-09` / `B-06`), `name`, `titleVi`, `category`, `threatStars`, `firstSeenHint`, `weaponLabel`, `baseStats`, `skills`, `counterTip`, `lore`.

3. **Thông Số Khung Hình Đòn Đánh (`src/game/attacks/enemyAttacks.ts`):**
   - Định nghĩa `AttackSpec` cho các chiêu cận chiến/lướt/đập mới trong `ENEMY_SKILL_ATTACKS` (tự động merge vào `ENEMY_ATTACKS`).

4. **Hoạt Ảnh Rig Khung Xương (`src/game/rig/enemyPoses.ts`):**
   - Bổ sung dáng đứng `idle`, kiểu di chuyển `move` (đi nặng / lơ lửng / khom sát thủ) và hoạt ảnh cho các state kỹ năng mới.

5. **Tạo Hình Silhouette & Phụ Kiện PixiJS (`src/game/render/enemyVisuals.ts`):**
   - Vẽ vũ khí, mũ/sừng/vòng hào quang/khiên/hạt quỹ đạo trong `renderEnemyVisualProps`.
   - Thêm biểu tượng SVG tương ứng vào `EnemySilhouetteSvg` trong `src/components/BestiaryOverlay.tsx`.

6. **Kỹ Năng Tầm Xa, Hazard & Boss Profile (`src/game/features/enemiesAndBosses.ts`):**
   - Nếu là Boss: thêm vào `BOSS_PROFILES` (có Phase 1 + Phase 2 `<50% HP`) và cập nhật vòng xoay `getBossProfileForWave`.
   - Nếu cần loại đạn hoặc hazard địa hình mới (ví dụ bẫy băng, hố đen, dung nham, ấn hồi máu): thêm vào `ProjectileManager` / `HazardManager` kèm cảnh báo telegraph rõ ràng.

7. **Bộ Não AI (`src/game/features/enemyAiController.ts`):**
   - Cài đặt hành vi thông minh trong `tryRunEnemySpecialBehavior` & `selectEnemyMeleeAttack` (khoảng cách ưu tiên, điều kiện kích Phase 2 / Frenzy, phối hợp nhảy bám bệ tầng cao).

8. **Phân Bổ Xuất Hiện & Loadout Boss:**
   - Cập nhật `src/game/features/campaignMode.ts` (Map/Stage), `src/game/features/waveSpawner.ts` (Survival Wave & Boss Rush), và `src/game/engine.ts` (Expedition squads nếu cần).
   - Nếu là Boss: thêm bộ trang bị riêng trong `generateBossLoadout` tại `src/game/features/gearEngine.ts`.

9. **Kiểm Chứng & Đồng Bộ Tài Liệu:**
   - Chạy `npm run build` (`tsc -b && vite build`) đảm bảo 0 lỗi TypeScript.
   - Cập nhật `docs/ENEMY_AND_BOSS_CODEX.md`, `docs/LORE_AND_WORLD.md` và `GAME_DESIGN_DOC.md`.
