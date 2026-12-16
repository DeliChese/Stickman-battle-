# Stickman Battle — Project Rules & Architecture Guide

Tài liệu này là quy ước chung cho mọi phiên phát triển trên dự án **Stickman Battle (WebGL / PixiJS + React + TypeScript + Vite)**.

## 1. Bản đồ mã nguồn

| Đường dẫn | Vai trò |
|---|---|
| `GAME_DESIGN_DOC.md` | Nguồn chân lý (source of truth) về tầm nhìn, role, bộ kỹ năng tướng, hệ thống combat & roadmap. |
| `src/game/types.ts` | Toàn bộ kiểu dữ liệu: `CharacterId`, `HeroRole`, `WeaponStyle`, `FighterState`, `CharacterDefinition`, `HudSnapshot`. |
| `src/game/classes.ts` | Định nghĩa chỉ số & mô tả tướng (`CHARACTER_DEFINITIONS`, `CHARACTER_LIST`), bộ lọc role (`HERO_ROLE_FILTERS`), nâng cấp Souls. |
| `src/game/attacks.ts` | Thông số khung hình (`AttackSpec`) cho từng đòn đánh người chơi & kẻ địch. |
| `src/game/engine.ts` | Vòng lặp game chính, vật lý, AI, combat, trạng thái. **Cảnh báo:** file đã ~180 KB — mọi tướng mới hoặc tính năng lớn PHẢI tách logic sang module riêng (`src/game/heroes/<id>.ts`, `src/game/features/<name>.ts`) và chỉ gọi hook gọn từ `engine.ts`. |
| `src/game/rig.ts` | Tư thế khung xương (`BonePose`, `SkeletonJoints`) cho từng trạng thái. |
| `src/game/fighterRenderer.ts` | Vẽ stickman silhouette neon, phụ kiện, vũ khí theo `WeaponStyle`. |
| `src/game/vfx.ts` | Hiệu ứng chém, hạt, sét, cánh hoa, cắt màn hình. |
| `src/game/audio.ts` | Hybrid Audio Engine: ưu tiên file thật trong `public/audio/`, dự phòng Web Audio API synth. |
| `src/game/arena.ts` | Bản đồ 100m, nền parallax, ánh sáng đấu trường. |
| `src/App.tsx` | Giao diện Sảnh chờ, Kho nhân vật, HUD, bảng nâng cấp, Training controls. |

## 2. Quy ước kỹ thuật bắt buộc

1. **Đơn vị & thông số:**
   - `1 mét = 50 px` (sàn đấu 100m = 5000px).
   - `maxEnergy = 100` (chiêu Q yêu cầu đủ 100 năng lượng + hết hồi chiêu).
   - `attackSpeedMult > 1` nghĩa là **đánh nhanh hơn** (`stateDuration = spec.duration / attackSpeedMult`).
   - Mặc định: `baseSkillECooldown = 4.5s`, `baseSkillQCooldown = 8.0s`, `baseDodgeCooldown = 0.78s` (có thể ghi đè theo tướng).
2. **Định hướng gameplay:**
   - Ưu tiên **PvE (Survival Waves & Boss Rush)** trước, PvP sau.
   - Điều khiển **1 nhân vật**: không thêm role thuần `tank` hay `support`; hỗ trợ `fighter`, `assassin`, `marksman`, `mage`, `summoner`, `hybrid`.
   - **Zero-Reskin Roster:** mỗi tướng phải có silhouette riêng, dáng idle riêng, cơ chế nội tại/E/Q riêng biệt.
3. **Quy tắc PvE với Boss:**
   - Boss miễn choáng cứng / trói cứng / kéo hút (thay bằng làm chậm 25% hoặc sát thương phụ).
   - Sát thương bùng nổ từ dấu ấn / cộng dồn áp hệ số `bossMarkScale = 0.7` (có thể tinh chỉnh qua hằng số).
4. **Kiểm chứng trước khi hoàn tất:**
   - Luôn chạy `npm run build` (`tsc -b && vite build`) để chắc chắn không lỗi TypeScript hay bundle.
   - Cập nhật `GAME_DESIGN_DOC.md` khi thêm tướng hoặc thay đổi cơ chế lõi.

## 3. Bộ Skills chuyên dụng của dự án

Khi thực hiện các tác vụ tương ứng, ưu tiên dùng các skill trong `.agents/skills/`:
- `add-hero`: Quy trình thêm nhân vật mới từ thiết kế đến code & HUD.
- `add-feature`: Quy trình phát triển bất kỳ tính năng mới nào (mode, gear/relics, AI, hệ thống combat, UI).
- `balance-and-audit`: Quy trình cân bằng DPS, cooldown, Boss Rush và chấm lại độ khó 1–7★.
- `vfx-audio-rig`: Quy trình làm silhouette, rig, VFX PixiJS và Hybrid Audio.
