---
name: add-hero
description: Thiết kế và tích hợp tướng chơi được mới trong Stickman Battle.
---

# Thêm tướng

1. Tra mục thiết kế của tướng trong `GAME_DESIGN_DOC.md` nếu đã có. Chốt nội tại, bộ đòn, tài nguyên, phản ứng với Boss và tối đa một phím phụ `R` hoặc `F` ngoài bộ phím chuẩn.
2. Thêm ID, `WeaponStyle` và các state có tiền tố riêng trong `src/game/types.ts`. Dùng role hiện có. Thêm hồ sơ theo role vào `src/data/heroes/` và ID vào `rosterOrder` trong `meta.json`. Đặt `AttackSpec` ở bảng trong `src/data/attacks/` hoặc module đòn riêng phù hợp. Kiểm tra combo mặt đất, chạy/lùi + đánh, đòn trên không, E và Q theo thiết kế.
3. Tách state, nội tại và kỹ năng vào `src/game/heroes/<id>.ts`. Dùng một tướng có cơ chế gần nhất làm mẫu cho vòng đời, điểm nối input, trúng đòn, reset và HUD trong `engine.ts`. Áp dụng quy tắc Boss ở `AGENTS.md` khi cơ chế tác động đến Boss.
4. Thêm dáng nghỉ, hoạt ảnh, silhouette vũ khí và phản hồi đòn ở các module rig/render/VFX hiện có. Kiểm tra `src/game/render/heroRenderOptions.ts` cho lobby và preview. Thêm âm thanh tùy biến qua hệ hybrid khi thiết kế cần.
5. Dùng `src/game/features/heroStatusPills.ts` và `heroSkillHints.ts` cho tài nguyên, trạng thái và gợi ý kỹ năng. Kiểm tra phím phụ có nút cảm ứng tương ứng. Kiểm tra roster hiển thị đúng role, số sao 1–7★ và mô tả. Với kỹ năng dùng trong 1v1/LAN, kiểm tra các điểm nối `duelAi*`, `pvpHeroBridge.ts` và đồng bộ hiệu ứng liên quan.
6. Chạy `npm run build`. Kiểm tra Training (đòn thường, thủ, E/Q, reset) và tương tác Boss theo bộ chiêu. Cập nhật trạng thái playable và phần thiết kế trong GDD, mục tương ứng trong bảng tướng và lore.
