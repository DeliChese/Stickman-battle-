---
name: add-feature
description: Quy trình thêm tính năng, chế độ chơi, hệ thống tiến trình hoặc refactor một hệ thống trong Stickman Battle.
---

# Quy Trình Thêm Tính Năng / Refactor Hệ Thống

## Bước 1 — Thẩm Định Phạm Vi & Tác Động (Game Director + Balance)
1. Nếu tính năng lớn hoặc chạm luật chơi lõi, áp dụng [game-director](../game-director/SKILL.md) để kiểm tra **Core Pillars**, **Scope Creep** và **Phản biện sớm** nếu có điểm bất hợp lý.
2. Nếu tính năng chạm kinh tế (Linh Hồn, Ngọc Lục Bảo, Gacha, tỷ lệ rơi đồ, công thức sát thương/giáp), áp dụng [balance-and-audit](../balance-and-audit/SKILL.md) trước khi viết code.
3. Xác định rõ luồng người chơi và điều kiện hoàn thành. Tra mục tương ứng trong `GAME_DESIGN_DOC.md` hoặc `docs/GAME_ARCHITECTURE_SPEC.md`.

## Bước 2 — Triển Khai Đúng Kiến Trúc (Engineering)
1. Đặt logic lớn ở `src/game/features/`, cấu hình cân bằng ở `src/config/balanceRules.ts` (hoặc cạnh module sở hữu), UI ở `src/components/`. Nối vòng đời qua điểm gọi gọn trong `src/game/engine.ts` hoặc `src/App.tsx`.
2. Với UI trong trận, truyền dữ liệu qua `HudSnapshot` và cập nhật giá trị mặc định tương ứng.
3. **Nền tảng Desktop-Only Web:** Kiểm tra xung đột phím bàn phím/chuột (`WASD`/mũi tên, `J/K/L`, `E/Q/R/F`, `Space/Shift`, `M` minimap, `N` mute, `Esc` tạm dừng) — không tạo nút cảm ứng mobile.
4. Nếu thay đổi cấu trúc lưu (`stickman_battle_save_v1` ở `src/game/features/relicsAndSave.ts` hoặc tài khoản LAN SQLite ở `server/playerAccountsPlugin.mjs`), đảm bảo **tương thích ngược (migration)** với save cũ lẫn lượt chơi mới.
5. Nếu đổi văn bản UI/toast/nút bấm, áp dụng [narrative-and-voice](../narrative-and-voice/SKILL.md) để giữ văn phong ngắn gọn, đúng thuật ngữ.

## Bước 3 — Kiểm Thử & Tự Động Đồng Bộ Tài Liệu (QA + Doc-Sync)
1. Áp dụng [qa-tester](../qa-tester/SKILL.md): viết unit test trong `tests/` cho logic mới, kiểm tra luồng mới và hồi quy ở các chế độ liên quan (Chiến Dịch 5×15, Đột Kích 3×10, Survival, Boss Rush, PvP/LAN nếu liên quan).
2. Áp dụng [lore-and-docs](../lore-and-docs/SKILL.md): cập nhật ngay `GAME_DESIGN_DOC.md`, `docs/GAME_ARCHITECTURE_SPEC.md`, `SYSTEM_MAP_FOR_AI.md` (nếu thêm/đổi module), và `AGENTS.md` (nếu đổi quy ước cốt lõi).
3. **Cổng hoàn tất bắt buộc:** chạy `npm run check:docs`, `npm test` và `npm run build` — cả 3 phải xanh trước khi báo xong.
