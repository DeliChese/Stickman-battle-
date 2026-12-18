---
name: advanced-vfx
description: Thiết kế và tích hợp VFX nhiều lớp cho kỹ năng, hazard Boss, finisher hoặc cinematic trong Stickman Battle.
---

# VFX nâng cao

1. Đọc [định hướng đồ họa](../../../docs/ART_DIRECTION.md). Chọn một mô-típ và mốc nhìn chính cho hiệu ứng. Khi sửa chiêu có sẵn, xác nhận state, vị trí phát, vùng tác động và các mốc `AttackSpec` hoặc sự kiện hiện có.
2. Dựng nhịp theo **chuẩn bị → tác động → tan**. Giai đoạn chuẩn bị chỉ rõ hướng hoặc biên nguy hiểm. Ở thời điểm tác động, dùng lớp chính cho đường đòn và lõi sáng ngắn ở điểm chạm. Dùng trail, hạt, dư sáng và rung camera có tiết chế. Giữ tín hiệu hazard/đòn không thể đỡ nhận ra bằng hình hoặc nhịp, kể cả khi giảm lớp trang trí.
3. Dùng `src/game/vfx.ts` cho hiệu ứng dùng chung và `src/game/render/` cho hiệu ứng riêng của tướng. Với finisher tra `src/game/features/styleAndFinisher.ts`. Đọc vị trí, hướng mặt và tiến độ từ dữ liệu trận. Đặt hiệu ứng thế giới theo tọa độ sân, overlay cinematic theo khung hình. Giữ timing combat, hitbox và kết quả sát thương trong lớp gameplay. Khi sửa hiệu ứng có hiển thị qua LAN, kiểm tra `src/game/features/localPvpVfx.ts` và dữ liệu hiệu ứng phía đối thủ.
4. Dùng Graphics v8 và các lớp/container có sẵn. Tôn trọng `stats.vfxScale` ở hiệu ứng áp dụng hệ số này. Giới hạn hạt sống đồng thời và vòng đời, tái dùng tài nguyên và dọn khi hết hạn/reset. Với filter hoặc texture mới, giữ đường hiển thị đơn giản khi thiếu tài nguyên hoặc không chạy được trên WebGL. Ưu tiên giảm glow, hạt và hậu cảnh khi cần giảm tải.
5. Chạy `npm run build`. Kiểm tra hiệu ứng khi trúng, hụt, lặp nhanh và chồng với hazard. Thử trên khung nhỏ và WebGL fallback khi thay đổi pipeline. Với hiệu ứng nặng, so sánh FPS/P95 qua `src/game/features/frameTiming.ts` ở cùng kịch bản gameplay.
