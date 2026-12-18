# Stickman Battle

## Tìm đúng ngữ cảnh

- Bắt đầu từ ID, tên hàm, tên component hoặc dòng lỗi. Dùng `rg` trong thư mục liên quan, đọc đoạn khớp và nơi gọi trực tiếp. Với `engine.ts`, `App.tsx`, `index.css` và GDD, tìm theo ký hiệu, CSS selector hoặc tiêu đề rồi mở đoạn cần thiết. Mở rộng khi thay đổi hợp đồng dùng chung hoặc chưa đủ bằng chứng.
- Sửa cục bộ (lỗi, chuỗi UI, CSS, số liệu) đi thẳng vào module sở hữu. Khi cần quy trình chuyên môn, ưu tiên một skill phù hợp nhất trong `.agents/skills/` và mở thêm skill khi có phần việc riêng cần đến. [Chỉ mục skill](SKILL.md).
- Chỉ tra [bản đồ mã nguồn](SYSTEM_MAP_FOR_AI.md) khi chưa rõ điểm bắt đầu. Đối chiếu hành vi thực tế từ code, dữ liệu và test. Tra mục liên quan trong `GAME_DESIGN_DOC.md` để xác nhận thiết kế và trong `docs/` khi cần đặc tả.

## Quy ước dự án

- Dữ liệu tướng, Bestiary và phần lớn khung hình đòn đánh nằm trong `src/data/`. Lần theo `src/data/dataRegistry.ts`, `classes.ts`, `attacks.ts` hoặc module tướng nếu cần xác nhận dữ liệu được dùng ở runtime.
- Logic tướng mới và tính năng lớn nằm trong `src/game/heroes/<id>.ts` hoặc `src/game/features/<name>.ts`. Giữ điểm nối trong `engine.ts` gọn. React nhận trạng thái trận qua `HudSnapshot` và gọi API công khai của engine.
- Ưu tiên PvE (Chiến Dịch 5×10, Đột Kích 3×5, Survival, Boss Rush). Người chơi điều khiển một nhân vật thuộc `fighter`, `assassin`, `marksman`, `mage`, `summoner` hoặc `hybrid`. Mỗi tướng, quái và Boss có silhouette, hoạt ảnh và cơ chế riêng.
- `1m = 50px`, sàn chuẩn `100m = 5000px`. Q cần `100` năng lượng và hết hồi chiêu. `attackSpeedMult > 1` làm đòn nhanh hơn (`duration / attackSpeedMult`). Hồi chiêu mặc định E `4.5s`, Q `8.0s`, né `0.78s`, có ghi đè theo tướng.
- Boss miễn choáng, trói và kéo hút cứng. Chuyển các hiệu ứng này thành làm chậm 25% hoặc sát thương phụ. Sát thương nổ từ dấu ấn/cộng dồn dùng `bossMarkScale = 0.7`. Bestiary chỉ mở sau chạm trán thật, Training Dummy không mở khóa.

## Hoàn tất

- Luôn chạy `npm run build`. Chạy test liên quan hoặc kiểm tra luồng bị tác động khi có thể. Báo rõ bước nào chưa kiểm chứng.
- Khi thêm tướng, quái/Boss hoặc đổi cơ chế lõi, cập nhật mục liên quan trong `GAME_DESIGN_DOC.md` và các tài liệu chịu ảnh hưởng trong `docs/`.
- Giữ bản vá đúng phạm vi và tóm tắt thay đổi cùng kết quả kiểm chứng. Trích code khi cần minh họa hoặc khi người dùng yêu cầu.
