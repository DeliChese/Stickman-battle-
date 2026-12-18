# Stickman Battle — Project Rules & Architecture Guide

Tài liệu này là quy ước chung cho mọi phiên phát triển trên dự án **Stickman Battle (WebGL / PixiJS + React + TypeScript + Vite)**.

## 1. Bản đồ mã nguồn

| Đường dẫn | Vai trò |
|---|---|
| `GAME_DESIGN_DOC.md` | Nguồn chân lý (source of truth) về tầm nhìn, role, bộ kỹ năng tướng, hệ thống combat & roadmap. |
| `docs/LORE_AND_WORLD.md` | Cốt truyện *Kỷ Nguyên Nhật Thực*, 5 vùng đất, phe phái 17 anh hùng & Quân Đoàn Nhật Thực. |
| `docs/HERO_ROSTER_REFERENCE.md` | Bảng tra cứu nhanh chỉ số gốc, Role, Sao độ khó & cơ chế độc quyền của toàn bộ 17 tướng. |
| `docs/ENEMY_AND_BOSS_CODEX.md` | Bách khoa toàn bộ 8 chủng quái & 5 Boss (chỉ số, chiêu thức, Rig, PixiJS visual, AI & Bestiary). |
| `docs/GAME_ARCHITECTURE_SPEC.md` | Đặc tả kiến trúc engine, công thức combat, địa hình tương tác, Style Rank, chế độ chơi & Save v2. |
| `src/game/types.ts` | Toàn bộ kiểu dữ liệu: `CharacterId`, `EnemyArchetype`, `HeroRole`, `WeaponStyle`, `FighterState`, `HudSnapshot`. |
| `src/game/classes.ts` | Định nghĩa chỉ số & mô tả 17 tướng (`CHARACTER_DEFINITIONS`, `CHARACTER_LIST`), bộ lọc role (`HERO_ROLE_FILTERS`). |
| `src/game/attacks.ts` + `attacks/enemyAttacks.ts` | Thông số khung hình (`AttackSpec`) cho đòn đánh người chơi & chiêu riêng kẻ địch/Boss. |
| `src/game/features/frameTiming.ts` | Bước mô phỏng cố định 1/60 giây, đo thời gian khung hình và điều chỉnh độ phân giải canvas khi đấu LAN. |
| `src/game/engine.ts` | Vòng lặp game chính, vật lý, combat, trạng thái. **Cảnh báo:** mọi tướng mới hoặc tính năng lớn PHẢI tách logic sang module riêng (`src/game/heroes/<id>.ts`, `src/game/features/<name>.ts`) và chỉ gọi hook gọn từ `engine.ts`. |
| `src/game/rig.ts` + `rig/enemyPoses.ts` | Tư thế khung xương (`BonePose`, `SkeletonJoints`) cho người chơi & tư thế riêng 8 quái / 5 Boss. |
| `src/game/fighterRenderer.ts` + `render/enemyVisuals.ts` | Vẽ stickman silhouette neon, phụ kiện, vũ khí theo `WeaponStyle` & phụ kiện riêng từng kẻ địch/Boss. |
| `src/game/features/bestiaryCatalog.ts` | Nguồn chân lý 13 thực thể Sổ Tay Kẻ Địch (8 quái + 5 Boss), palette, chỉ số, kỹ năng, mẹo & cốt truyện. |
| `src/game/features/enemiesAndBosses.ts` + `enemyAiController.ts` | Boss profiles (5 Boss), đạn đặc biệt, hazard địa hình (Băng/Trọng Lực/Dung Nham/Ấn Tế) & AI chiến đấu. |
| `src/game/vfx.ts` | Hiệu ứng chém, hạt, sét, cánh hoa, cắt màn hình. |
| `src/game/audio.ts` | Hybrid Audio Engine: ưu tiên file thật trong `public/audio/`, dự phòng Web Audio API synth. |
| `src/game/arena.ts` + `features/arenaTerrain.ts` | Bản đồ 100m, 5 theme Map, bệ đa tầng, bệ bật nhảy, bệ di chuyển & vật thể nổ. |
| `src/App.tsx` + `src/components/*` | Lobby gọn, Armory 2 cột, Shop/Gacha, Battle Hub, Campaign 5×10, Expedition 3×5 & Sổ Tay Kẻ Địch (`BestiaryOverlay.tsx`). |

## 2. Quy ước kỹ thuật bắt buộc

1. **Đơn vị & thông số:**
   - `1 mét = 50 px` (sàn đấu 100m = 5000px).
   - `maxEnergy = 100` (chiêu Q yêu cầu đủ 100 năng lượng + hết hồi chiêu).
   - `attackSpeedMult > 1` nghĩa là **đánh nhanh hơn** (`stateDuration = spec.duration / attackSpeedMult`).
   - Mặc định: `baseSkillECooldown = 4.5s`, `baseSkillQCooldown = 8.0s`, `baseDodgeCooldown = 0.78s` (có thể ghi đè theo tướng).
2. **Định hướng gameplay:**
   - Ưu tiên **PvE (Chiến Dịch 5×10, Đột Kích 3×5, Survival Waves & Boss Rush)** trước, PvP sau.
   - Điều khiển **1 nhân vật**: không thêm role thuần `tank` hay `support`; hỗ trợ `fighter`, `assassin`, `marksman`, `mage`, `summoner`, `hybrid`.
   - **Zero-Reskin Roster:** mỗi tướng, quái và Boss phải có silhouette riêng, dáng đứng/hoạt ảnh riêng, cơ chế chiêu thức riêng biệt.
3. **Quy tắc PvE với Boss & Sổ Tay Kẻ Địch:**
   - Boss miễn choáng cứng / trói cứng / kéo hút (thay bằng làm chậm 25% hoặc sát thương phụ).
   - Sát thương bùng nổ từ dấu ấn / cộng dồn áp hệ số `bossMarkScale = 0.7` (có thể tinh chỉnh qua hằng số).
   - Sổ Tay Kẻ Địch (`BestiaryOverlay`) khóa tuyệt đối mọi thực thể chưa từng chạm trán trong trận thực tế (Training Dummy không mở khóa).
4. **Kiểm chứng trước khi hoàn tất:**
   - Luôn chạy `npm run build` (`tsc -b && vite build`) để chắc chắn không lỗi TypeScript hay bundle.
   - Cập nhật `GAME_DESIGN_DOC.md` và bộ tài liệu trong `docs/` khi thêm tướng, quái/Boss hoặc thay đổi cơ chế lõi.

## 3. Bộ Skills chuyên dụng của dự án

Khi thực hiện các tác vụ tương ứng, ưu tiên dùng các skill trong `.agents/skills/`:
- `add-hero`: Quy trình thêm nhân vật mới từ thiết kế đến code & HUD.
- `add-enemy-boss`: Quy trình thêm chủng kẻ địch hoặc Boss mới (Bestiary, AttackSpec, Rig, PixiJS Silhouette, AI, Spawner).
- `add-feature`: Quy trình phát triển bất kỳ tính năng mới nào (mode, gear/relics, AI, hệ thống combat, UI).
- `balance-and-audit`: Quy trình cân bằng DPS, cooldown, Boss Rush và chấm lại độ khó 1–7★.
- `vfx-audio-rig`: Quy trình làm silhouette, rig, VFX PixiJS và Hybrid Audio.
- `lore-and-docs`: Quy trình đồng bộ tài liệu đặc tả game, cốt truyện & bảng chỉ số trong `docs/`.
