---
name: add-feature
description: Thêm tính năng, chế độ chơi, hệ thống tiến trình hoặc refactor một hệ thống Stickman Battle.
---

# Thêm tính năng

- Xác định luồng người chơi và điều kiện hoàn thành. Tra mục GDD hoặc đặc tả khi tính năng chạm luật chơi, tiến trình hay chế độ đã có. Dùng component/module đang sở hữu luồng đó làm mẫu tích hợp.
- Đặt logic lớn ở `src/game/features/`, UI ở `src/components/`. Nối vòng đời qua điểm gọi gọn trong `engine.ts` hoặc `App.tsx`. Đặt thông số cân bằng cạnh dữ liệu hoặc module sử dụng.
- Với UI trong trận, nối trạng thái qua `HudSnapshot` và các giá trị mặc định tương ứng. Nếu thêm input, kiểm tra xung đột phím và nút desktop/mobile. Dùng VFX, SFX hoặc toast phù hợp với loại phản hồi.
- Nếu đổi cấu trúc lưu, xem `src/game/features/relicsAndSave.ts` và kiểm tra cả dữ liệu cũ lẫn lượt chơi mới. Nếu đổi hợp đồng chung, tìm các chế độ và nơi gọi chịu ảnh hưởng.
- Chạy `npm run build` và kiểm tra luồng mới cùng hồi quy liên quan. Cập nhật GDD và đặc tả liên quan khi đổi cơ chế lõi.
