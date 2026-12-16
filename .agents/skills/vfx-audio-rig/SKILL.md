---
name: vfx-audio-rig
description: >-
  Use this skill when creating or polishing character silhouettes, skeletal
  poses/rigs, PixiJS WebGL VFX, or Hybrid SFX/BGM audio cues in Stickman Battle.
---

# Workflow: Thiết Kế Silhouette, Rig, VFX & Âm Thanh

Đảm bảo mọi tướng và chiêu thức mới giữ đúng bản sắc **High-Contrast Neon Silhouette** và hệ thống âm thanh lai của dự án.

## Bước 1 — Nhận diện Silhouette (Zero-Reskin)
Mỗi tướng phải nhận ra ngay trong 0.5 giây chỉ từ bóng đen + viền sáng:
1. Chọn bảng màu `FighterPalette` (`core`, `outline`, `glow`, `slashOuter/Mid/Core`, `eye`, `aura`) không trùng tông chủ đạo với tướng đã có.
2. Thiết kế ít nhất **1 phụ kiện chuyển động** (băng đô, khăn quàng, áo choàng, dây chỉ, vòng sao) và **1 dáng Idle cá tính** trong `src/game/rig.ts`.
3. Định nghĩa hình dáng vũ khí riêng theo `WeaponStyle` trong `src/game/fighterRenderer.ts`.

## Bước 2 — Animation & Cảm giác đòn (Game Feel)
1. Tách rõ 3 pha cho mỗi đòn trong `rig.ts` + `attacks.ts`: **Wind-up (chuẩn bị)** → **Active (vung chém)** → **Recovery (thu đòn)**.
2. Căn chỉnh `hitstop` (0.025–0.09s) và `shake` (4–26) tỷ lệ với độ nặng của đòn để đòn nặng cảm giác đầm tay.
3. Với cơ chế đặc biệt (ví dụ trạng thái vẽ Q trắng-đen, sợi chỉ căng, thanh nhiệt), hiển thị tín hiệu trực quan ngay trên nhân vật/chiến trường để người chơi không phải dán mắt vào HUD.

## Bước 3 — VFX PixiJS (`src/game/vfx.ts`)
1. Giữ độ tương phản cao trên nền đấu trường đêm; dùng lõi sáng (`slashCore`) kết hợp viền màu (`slashMid`, `slashOuter`).
2. Luôn dọn dẹp đồ họa/particle hết hạn để tránh rò rỉ bộ nhớ khi chơi Survival Wave dài.
3. Tôn trọng `stats.vfxScale` (tăng theo nâng cấp Souls `Bộc Phá`).

## Bước 4 — Hybrid Audio (`src/game/audio.ts` & `public/audio/`)
1. Mọi âm thanh mới phải có **fallback Web Audio API synth** trong `src/game/audio.ts` để game luôn có tiếng ngay cả khi chưa có file `.mp3/.wav/.ogg`.
2. Đăng ký đường dẫn file âm thanh thật trong `public/audio/` và ghi rõ vào `public/audio/README.md` (giữ `pitchJitter` nhẹ cho đòn đánh lặp lại để nghe tự nhiên).

## Bước 5 — Kiểm tra hiệu năng & build
1. Chạy `npm run build` để xác nhận không lỗi TypeScript.
2. Kiểm tra bật/tắt `T` (hiện Rig) hoạt động bình thường với tướng mới.
