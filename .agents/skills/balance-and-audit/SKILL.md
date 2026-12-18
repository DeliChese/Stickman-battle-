---
name: balance-and-audit
description: Tinh chỉnh chỉ số, khung hình đòn, hồi chiêu hoặc rà soát cân bằng và độ khó trong Stickman Battle.
---

# Cân bằng và rà soát

- Tìm ID trong `src/data/heroes/` hoặc `src/data/enemies/`. Tìm `AttackSpec` theo state trong `src/data/attacks/` và module tướng. Xác nhận bảng được dùng qua `classes.ts`, `attacks.ts` hoặc Bestiary. Khi chỉnh cooldown hay hệ số runtime, lần theo ghi đè của kỹ năng rồi mở đúng đoạn engine nếu cần.
- Với thay đổi một thông số, kiểm tra giá trị có hiệu lực và mô tả của đúng kỹ năng. Khi tính DPS, lấy tổng sát thương chuỗi đã áp hệ số chia cho thời gian chuỗi thực tế, gồm thời gian chờ nếu có. `attackSpeedMult > 1` rút ngắn thời lượng đòn.
- Khi rà hiệu quả PvE, xét máu, giáp vật lý/phép, né, hồi máu và miễn nhiễm theo phạm vi. Với nổ dấu hoặc khống chế, so sánh mục tiêu thường và Boss theo quy tắc trong `AGENTS.md`.
- Khi được yêu cầu chấm sao, xét bốn trục là ngắm/thao tác, căn nhịp, quản lý tài nguyên/thực thể và mức phạt khi lỗi. Mốc tham chiếu 2★ nhập môn, 3★ chiến thuật, 4★ kỹ thuật, 5★ đa nhiệm/đổi dạng, 6★ thao tác chặt và 7★ yêu cầu thực thi cực cao.
- Đồng bộ mô tả trong game và các giá trị được ghi trong đúng mục GDD hoặc bảng tra cứu khi chúng thay đổi. Chạy `npm run build` và kiểm tra kịch bản cân bằng bị tác động.
