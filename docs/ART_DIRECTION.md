# Định hướng đồ họa Stickman Battle

## Nhận diện

- **Nhân vật.** Giữ lõi stickman tối, viền neon và dáng đọc được ở kích thước trong trận. Dáng nghỉ, đường nét vũ khí và phụ kiện chính nhận diện tướng kể cả ở thang xám. Giữ các đặc điểm này giữa chân dung, preview và combat.
- **Màu.** Lấy palette và mô-típ của tướng/quái từ dữ liệu hiện hành. Giữ lõi chiêu sáng (`slashCore`), lớp giữa (`slashMid`) và viền ngoài dịu hơn (`slashOuter`). Với nội dung mới, đối chiếu một vài thực thể gần nhất để tránh trùng nhận diện.
- **Đấu trường.** Giữ chất đêm và chiều sâu parallax. Đặt chi tiết nổi bật xa làn giao chiến. Mặt sàn, bệ có thể đứng và vùng nguy hiểm cần dễ phân biệt khi đang di chuyển.

## Giao diện ngoài trận

- Logo kiếm và vành nhật thực nối màn đăng nhập với sảnh. Tựa nghiêng màu ngà, vạch vàng hổ phách và góc vát đánh dấu thao tác chính. Giữ màu riêng của tướng ở danh hiệu và chân dung.
- Sảnh dùng tranh Đêm Trăng Đỏ. Các dải tranh nghiêng phân biệt bốn chế độ. Trên bản đồ, đường nối chỉ thứ tự ải và bảng chi tiết địa hình có thể thu gọn để thấy cảnh nền.
- Kho Tướng và Cửa Hàng dùng chân dung dựng từ rig. Vòng sáng xem trước ở Chiêu Mộ dừng xoay khi hệ điều hành yêu cầu giảm chuyển động.

## Ưu tiên thị giác trong trận

1. Đọc được vị trí nhân vật, vũ khí, đường đạn và tín hiệu nguy hiểm. Dùng hình dạng, viền hoặc nhịp chuyển động để phân biệt các tín hiệu ngay cả khi mất thông tin màu.
2. Nhìn rõ hướng, điểm chạm và thời điểm đòn có hiệu lực. Ép nền và lớp trang trí xuống khi chúng cạnh tranh với thông tin combat.
3. Dành độ sáng, độ phủ và chuyển động mạnh nhất cho cao trào như Q, đổi pha Boss và finisher. Mỗi chiêu giữ một mô-típ chính qua cả chuẩn bị, tác động và tan hiệu ứng.

## Nền map rộng và HUD

- Map 6 có cực quang, trăng khuyết và tháp băng xanh ngọc. Map 7 có vành mặt trời, miệng núi lửa và tro đồng. Map 8 dùng nhật thực, quỹ đạo tím, cổng và đá nổi. Ba lớp chạy ở tốc độ parallax cũ. Chi tiết nền dựng theo seed khi tạo cảnh, giữ làn giao tranh tối và tách màu vàng của chìa khỏi nền.
- HUD desktop có sinh lực và ô dự bị trên trái, Boss hoặc công cụ tập ở giữa, tiện ích trên phải. Cảnh báo ở trái dưới, kỹ năng ở giữa dưới và minimap bên phải. Sinh lực chuyển đỏ khi còn tối đa 25%. Q sẵn sàng có cả chữ và viền vàng.

## Cập nhật mỹ thuật tướng SS/S+ (2026-12)

- **ChinD & Mujinkafu (`src/game/render/ssAssassinVisuals.ts`):** Chuyển hướng sắc thái lạnh và sắc nét hơn — áo choác/haori cắt đa giác nhiều tầng, dải mắt xếch lạnh, bao kiếm trang trí có vòng hư không/đốm băng nhẹ, giữ nguyên nhận diện ở thang xám và đồng bộ giữa lobby, preview và chiến đấu.
- **Takii-ro (`src/game/heroes/takiiro.ts`):** Nâng cấp VFX tia lục xoắn kép, vòng ấn lục giác khi `[E]`, xung chấn Quyền Không Gian khi `[R]`, và thiên thạch hắc diện thạch đa diện khi `[Q]`.
- **Centone S+ (`src/game/heroes/centone.ts`, `src/game/vfx.ts`, `src/game/render/signatureHeroVisuals.ts`):** Bổ sung tia sóng âm 360° theo chuột (vòng nén Mach vuông góc & sóng đôi ngược pha), vòng tụ lực hội tụ 3 tia `[R]` Đại Hòa Tấu Phá Giáp, hào quang Quá Tải Âm Tần và 3 mảnh tinh thể âm thoa quay quanh áo.
