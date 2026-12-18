---
name: vfx-audio-rig
description: Chỉnh pose, animation, VFX cục bộ và âm thanh hybrid trong Stickman Battle.
---

# Rig, VFX và âm thanh

Với minh họa, bối cảnh hoặc thiết kế silhouette, dùng [visual-art](../visual-art/SKILL.md). Với VFX nhiều lớp hoặc cinematic, dùng [advanced-vfx](../advanced-vfx/SKILL.md).

- **Dáng và vũ khí.** Tìm ID/state trong `src/game/rig/` và `src/game/render/` trước khi mở đoạn điều phối trong `rig.ts` hoặc `fighterRenderer.ts`. Giữ silhouette neon tương phản cao. Với nhân vật mới, tạo idle, vũ khí và phụ kiện chuyển động riêng.
- **Nhịp đòn.** Đồng bộ wind-up, active và recovery với `AttackSpec`. Tham khảo `hitstop` 0.025–0.09s và `shake` 4–26 theo sức nặng. Đưa tín hiệu cơ chế quan trọng vào nhân vật hoặc chiến trường.
- **VFX.** Dùng API Graphics của PixiJS v8 (`fill`, `stroke`). Giữ lõi sáng và viền dễ đọc, tôn trọng `stats.vfxScale` và giải phóng particle/đồ họa khi hết hạn hoặc reset trận.
- **Audio.** Tra cue trong `src/game/audio.ts`. Dùng asset thật khi có và fallback Web Audio cho cue mới. Ghi đường dẫn trong `public/audio/README.md`, dùng `pitchJitter` nhẹ cho đòn lặp.
- Chạy `npm run build`. Kiểm tra hiệu ứng trong trận, bật/tắt Rig bằng `T` với thay đổi rig, kiểm tra fallback với cue âm thanh mới.
