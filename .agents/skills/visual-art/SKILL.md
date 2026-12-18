---
name: visual-art
description: Vẽ hoặc chỉnh chân dung, key art, bối cảnh, icon và silhouette nhân vật cho Stickman Battle.
---

# Vẽ và tích hợp đồ họa

1. Đọc [định hướng đồ họa](../../../docs/ART_DIRECTION.md) và xem một hoặc hai asset đang dùng ở đúng màn hình. Chốt nơi sử dụng, tỉ lệ/crop, nền trong hay nền đục, palette và đặc điểm nhận diện cần giữ. Tra mục lore hoặc dữ liệu tướng khi thêm thiết kế mới.
2. Chọn cách vẽ theo đích sử dụng. Dùng ImageGen khi cần tạo hoặc chỉnh ảnh minh họa. Với silhouette, vũ khí và phụ kiện biến hình theo rig, vẽ trong module PixiJS của nhân vật và lấy joint, hướng mặt, tỉ lệ từ renderer. Khi vẽ chân dung từ hình trong trận, giữ dáng và trang bị đồng nhất.
3. Tìm consumer trước khi đặt asset:
   - **Chân dung:** `src/game/render/heroPortraits.ts` dựng ảnh lobby từ rig. `src/components/PvpLocalModal.tsx` dùng ảnh tĩnh dưới `public/assets/pvp-portraits/`.
   - **Đấu trường:** tra theme và URL trong `src/game/arena.ts`, các lớp trong `src/game/render/arenaParallax.ts`. Giữ vùng combat ít chi tiết và kiểm tra mép ảnh khi camera di chuyển hoặc zoom.
   - **Nhân vật và icon:** tìm ID trong `src/game/render/` và nơi dùng `heroRenderOptions.ts` cho preview. Với icon, theo tỉ lệ khung, nét và quy ước màu ở component đang hiển thị.
4. Khi tích hợp, dùng kích thước phù hợp với đích hiển thị, kiểm tra crop và viền alpha trên nền thật. Kiểm tra hình ở kích thước nhỏ và trong các màn hình bị ảnh hưởng. Nếu sửa silhouette, xem cả lúc đứng, di chuyển và ra đòn. Chạy `npm run build` theo quy ước repo.
