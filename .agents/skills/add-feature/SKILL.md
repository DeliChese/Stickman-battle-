---
name: add-feature
description: >-
  Use this skill when planning or implementing any new gameplay feature, game
  mode, progression system (e.g., Relics/Gear, Story stages, Boss AI, UI
  overlays), or architectural refactor in Stickman Battle.
---

# Workflow: Phát Triển Tính Năng Mới (Add Feature)

Quy trình chuẩn để thêm bất kỳ tính năng mới nào vào Stickman Battle một cách an toàn, dễ bảo trì và không phá vỡ các tướng hiện có.

## Bước 1 — Xác định phạm vi & thiết kế ngắn gọn
1. Đọc `AGENTS.md` và `GAME_DESIGN_DOC.md` để đảm bảo tính năng khớp với định hướng **PvE trước, PvP sau** và 4 trụ cột cốt lõi.
2. Chốt rõ 4 điểm trước khi viết code:
   - **Mục tiêu người chơi:** tính năng giải quyết vấn đề gì hoặc tạo trải nghiệm gì mới?
   - **Điểm chạm dữ liệu:** cần thêm field nào vào `types.ts` / `HudSnapshot` / save state?
   - **Tương tác chéo:** có ảnh hưởng đến các tướng hiện có, Boss AI, hay 3 chế độ (Survival / Boss Rush / Training) không?
   - **Điều kiện hoàn thành:** tiêu chí cụ thể để xác nhận tính năng hoạt động.

## Bước 2 — Tách module tính năng
1. Đặt logic mới vào module độc lập dưới `src/game/features/<feature-name>.ts` (hoặc `src/components/<FeatureName>.tsx` nếu là UI).
2. Chỉ nối các điểm gọi gọn (lifecycle hooks: `init`, `reset`, `update(dt)`, `onEvent`, `render`) vào `src/game/engine.ts` hoặc `src/App.tsx`.
3. Tránh dùng số cứng rải rác — gom hằng số cân bằng vào đầu module để dễ playtest chỉnh sửa.

## Bước 3 — Kết nối HUD, Điều khiển & Phản hồi
1. Mọi trạng thái người chơi cần biết trong chiến đấu phải phản ánh qua `HudSnapshot` (không đọc trực tiếp internal state của engine từ React).
2. Đảm bảo phản hồi đủ 3 kênh: **VFX** (dễ đọc trên nền tối), **SFX** (hybrid audio), và **Event/Toast** nếu là mốc quan trọng.
3. Kiểm tra không xung đột phím nóng (`WASD`, `Space`, `J/K`, `Shift`, `E`, `Q`, `R`, `F`, `U`, `T`, `Esc`).

## Bước 4 — Kiểm chứng & cập nhật tài liệu
1. Chạy `npm run build` để xác nhận không lỗi biên dịch TypeScript và đóng gói Vite.
2. Kiểm tra không gây hồi quy (regression) cho chế độ Survival, Boss Rush và Training Room.
3. Cập nhật `GAME_DESIGN_DOC.md` nếu tính năng thay đổi luật chơi, điều khiển hoặc roadmap.
