---
name: lore-and-docs
description: Chỉnh lore, đặc tả và bảng tra cứu khi tài liệu Stickman Battle cần đồng bộ với thiết kế hoặc mã nguồn.
---

# Đồng bộ tài liệu

Dùng tiêu đề hoặc ID để tìm đúng mục. Đối chiếu số liệu và hành vi với dữ liệu được nạp, logic runtime hoặc test liên quan. Với nội dung đã triển khai, ghi rõ trạng thái theo repo. Với lore và thiết kế dự kiến, đối chiếu nội dung đã duyệt.

| Mục cần cập nhật | Tài liệu | Nguồn đối chiếu |
|---|---|---|
| Thiết kế, bộ chiêu, luật chơi, roadmap | `GAME_DESIGN_DOC.md` | Thiết kế đã duyệt và logic của tính năng |
| Chỉ số, role, độ khó và cơ chế tướng | `docs/HERO_ROSTER_REFERENCE.md` | `src/data/heroes/`, bảng đòn và module tướng |
| Chiêu, chỉ số và hồ sơ quái/Boss | `docs/ENEMY_AND_BOSS_CODEX.md` | `src/data/enemies/`, AI và profile Boss |
| Cốt truyện, phe phái, tiểu sử | `docs/LORE_AND_WORLD.md` | Mục lore đã có và thiết kế đã duyệt |
| Combat, địa hình, chế độ, save | `docs/GAME_ARCHITECTURE_SPEC.md` | Module sở hữu luật hoặc hợp đồng lưu |

Dùng tiếng Việt và ghi rõ đơn vị. Khi thay đổi roster, kiểm tra các số đếm và hàng tương ứng có cập nhật trong tài liệu bị tác động. Chỉnh `AGENTS.md` hoặc `SYSTEM_MAP_FOR_AI.md` khi quy ước hay điểm vào thay đổi. Thực hiện kiểm chứng chung theo `AGENTS.md`.
