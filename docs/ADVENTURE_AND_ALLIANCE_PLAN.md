# Truy tìm bảo vật, giải cứu và kết giao — Kế hoạch thiết kế

> Ngày cập nhật: 2026-12-23. **Trạng thái: kế hoạch, chưa triển khai runtime.** Chủ dự án chọn hướng đồng hành để xây dựng niềm tin, tiếp tục câu chuyện sau kết giao và tạo mục tiêu cho các chế độ hiện có. Theo điều chỉnh mới nhất, bỏ đề xuất kinh nghiệm, thông thạo và chứng nhận kỹ năng; tập trung vào hành trình và tình huống chiến đấu.
> Ưu tiên: một hành trình mẫu có mục tiêu rõ, lựa chọn chiến thuật và kết quả trong thế giới. Các chi tiết nhiệm vụ và phần thưởng dưới đây là đề xuất cần playtest, chưa phải tính năng đang chạy.

## 1. Mục tiêu và ranh giới

Một vòng chơi phải trả lời được ba câu: **đang theo đuổi điều gì; trận này cần quyết định gì; sau trận câu chuyện hoặc cơ hội tiếp cận đã thay đổi thế nào?**

- Mục tiêu dài hạn: truy tìm bảo vật, giải cứu, đồng hành, kết giao và xử lý hệ quả trong thế giới Kỷ Nguyên Nhật Thực.
- Mục tiêu trong trận: chọn mục tiêu, đọc tín hiệu, quản lý khoảng cách/tài nguyên và phối hợp đội hình hai tướng.
- Rèn chiến thuật và phản xạ thông qua bố trí trận, tín hiệu rõ và cơ hội thử lại. Không cần hệ điểm hoặc bậc kỹ năng mới.
- Mỗi chương khép lại một việc cụ thể. Kết giao mở tiếp hành trình, chưa đóng toàn bộ câu chuyện.
- Giữ hành động 2D, khung sức mạnh B→SS, luật Boss, điều khiển desktop và khả năng đọc chiến trường.
- Dùng cấp tướng, đồ/ngọc và Chuyên Môn hiện có làm nền chuẩn bị đội hình. Không bổ sung XP, bậc thông thạo, chứng nhận hay bộ đếm trận riêng từng tướng.
- Không thêm tiền tệ, việc điểm danh hoặc yêu cầu thắng PvP để hoàn thành tuyến PvE. Không yêu cầu tướng hiếm cụ thể để giải một mục tiêu bắt buộc.

**Phản biện cần giữ:** nhiều điều kiện không tự tạo chiều sâu. Yêu cầu lặp đủ số trận, sở hữu đúng tướng hiếm hoặc đi hết mọi chế độ sẽ biến hành trình thành việc vặt. Mỗi điều kiện cần tạo một quyết định chiến đấu hoặc một bước truyện có ý nghĩa.

## 2. Nền hiện có đã đối chiếu

| Nền runtime | Nguồn hiện có | Cách tận dụng |
| --- | --- | --- |
| 27 tướng, 21 thực thể Bestiary; Chiến Dịch 8 map / 135 ải; Đột Kích 3×10 | `../AGENTS.md`, `../SYSTEM_MAP_FOR_AI.md` | Tận dụng địch, vùng đất và chế độ trước khi tăng roster/map |
| Đội hình hai tướng, đổi 1/2, bốn preset | `../src/game/features/soloParty.ts`, `../src/game/features/partyPresets.ts` | Tạo nhiều cách tiếp cận; không bắt đổi tướng đủ số lần |
| Cấp tướng, đồ/ngọc và Chuyên Môn | `../src/game/features/heroProgression.ts`, `../src/game/features/gearEngine.ts`, `../src/game/features/heroCircuitGrid.ts` | Chuẩn bị đội theo thử thách, không thêm đường tăng sức mạnh mới |
| Tổng kết sát thương, hồi phục và phân bổ chiêu | `../src/game/features/matchSummary.ts` | Giữ bảng hiện có; chỉ thêm kết quả mục tiêu và gợi ý thực sự cần thiết |
| Training và kết quả Phản Đòn/né trong combat | `../src/game/features/trainingTelemetry.ts`, `../src/game/features/combatDefenseAndDirectDamage.ts` | Có nơi tập lại tình huống; phản hồi dựa trên kết quả thật khi đã có dữ liệu |
| Biên Niên Sử, tiến độ cảnh và Truy Nã Tinh Anh | `../src/game/features/storyCatalog.ts`, `../src/game/features/storyProgress.ts`, `../src/game/features/eliteBattle.ts` | Dùng lại cảnh/nhật ký và hợp đồng để dẫn manh mối, đối phó Trait |
| Save v2, tài khoản và checkpoint trong lượt | `../src/game/features/relicsAndSave.ts`, `../src/game/features/playerAccounts.ts`, `../src/game/features/campaignJourney.ts` | Lưu chặng nhiệm vụ và quyết toán một lần, tương thích thử lại/đồng bộ |

Tài liệu `LIVING_BATTLEFIELD_DESIGN.md` còn là thiết kế dự kiến. Hồ nước, phản ứng nguyên tố và các mục tiêu biến thể trong đó không được coi là tính năng sẵn có hoặc phụ thuộc bắt buộc của đợt thử này. Runtime là nguồn đối chiếu các con số hiện hành.

## 3. Vòng chơi và thông tin cho người chơi

`Chọn hồ sơ → chọn chặng/đường tiếp cận → chuẩn bị đội hình → đọc tình huống và chiến đấu → nhận kết quả, manh mối hoặc thay đổi quan hệ → chọn bước tiếp.`

- **Hồ sơ hành trình** ghi đang tìm ai/cái gì, động cơ, manh mối đã biết và bước tiếp ở đâu.
- **Quan hệ nhân vật** phát triển bằng sự kiện và việc đã cùng hoàn thành. Không thêm thanh điểm lòng tin hoặc tiền tệ quan hệ.
- **Biên Niên Sử** lưu các cảnh đã mở, cho xem lại kết quả và các mối liên hệ trong truyện.

Sảnh cho ghim một hồ sơ chính và một mục tiêu phụ. Trong trận chỉ hiện mục tiêu ngắn và trạng thái cần hành động. Lựa chọn truyện và giải thích dài nằm trước/sau trận.

## 4. Truy tìm bảo vật

Vòng hành trình: `Phát hiện vụ mất cắp → tìm manh mối → xác định nơi cất giữ/đường vận chuyển → chọn đường tiếp cận → thu hồi → xử lý hệ quả`.

- Manh mối mở cơ hội cụ thể: địa điểm, nhân chứng, hợp đồng hoặc cách vượt phong ấn. Không yêu cầu gom một lượng điểm điều tra chung.
- Có thể tiếp cận bằng truy đuổi, truy bắt đầu mối hoặc đánh người canh giữ; các đường phải đủ khác nhau về cách chơi.
- Bảo vật có vai trò trong truyện: mở đường, phá phong ấn, khôi phục ký ức hoặc quyết định ai được sử dụng nó. Không mặc định món nào cũng cộng chỉ số.
- Phân biệt bảo vật cốt truyện với Cổ Vật theo lượt hiện có. Nếu thêm đồ chiến đấu, cần kiểm toán riêng về sức mạnh và kinh tế.
- Lựa chọn trả lại, thanh tẩy hoặc sử dụng chỉ xuất hiện khi có hệ quả được thiết kế đủ rõ; tránh lựa chọn giả mà kết quả hoàn toàn giống nhau.

## 5. Giải cứu, đồng hành và kết giao

Trạng thái đề xuất: `Chưa phát hiện → Có manh mối → Đã xác định → Có đường tiếp cận → Đã giải cứu → Đồng hành → Kết giao → Hậu truyện`.

- Mỗi bước có điều kiện vào, mục tiêu bắt buộc/phụ, điều kiện thất bại, cách thử lại, phần thưởng và cảnh tiếp nối.
- Giải cứu thành công có kết quả chắc chắn: nhân vật được tự do và tiếp tục xuất hiện trong câu chuyện.
- Đồng hành xoay quanh lời nguyện riêng: tìm lại tên thật, chuộc lỗi, bảo vệ một vùng đất hoặc làm rõ lý do bị phong ấn. Tiến triển bằng việc hoàn thành, không bằng tích lũy điểm quan hệ.
- Khuyến nghị kết giao chắc chắn sau lời nguyện. Nếu giữ cơ hội gia nhập sớm, phải công bố tỷ lệ, có trần bảo đảm và không mất tiến độ khi trượt. Chưa triển khai xác suất trong đợt đầu.
- “Thần thoại” là thân phận/lore. SSS không trở thành hạng sức mạnh mới; tướng chơi được phải trong ngân sách hiện hành và qua quy trình thêm tướng riêng.
- Đã kết giao không mất quan hệ vì nghỉ chơi hoặc mất quyền sở hữu vì thua. Tiếp tục câu chuyện bằng trách nhiệm, vùng đất và liên hệ mới.
- Tướng đã sở hữu vẫn đi được câu chuyện; không khóa tướng cũ để diễn lại cảnh giải cứu. Thưởng đối ứng cho người đã sở hữu cần công bố và kiểm toán trước khi thêm nguồn chiêu mộ.
- Mỗi chương có kết quả trọn vẹn và bước tiếp tự nguyện. Tránh liên tục xóa giá trị chiến thắng bằng một nguy cơ mới ngay sau đó.

## 6. Thiết kế trận để rèn chiến thuật và phản xạ

| Tình huống | Quyết định cần tạo | Luật thiết kế |
| --- | --- | --- |
| Kẻ đưa tin mang đầu mối đang rút lui | Đuổi theo hay xử lý địch đánh xa chặn đường? | Có hai lối tiếp cận, không bắt có tướng dịch chuyển |
| Các địch duy trì phong ấn | Phá mắt xích nào trước để mở cơ hội? | Có tín hiệu liên kết rõ; không biến Boss thành mục tiêu bị CC cứng |
| Nghi thức giải cứu đang diễn ra | Rời vị trí ngắt chiêu hay giữ khu vực? | Có khoảng nghỉ và đường quay lại; không bắt đứng yên chịu đòn |
| Hai đợt áp lực liên tiếp | Dùng Q ngay hay giữ tài nguyên? | Cả hai phương án có thể hợp lý theo tình huống |
| Địch cận chiến giữ đường, địch hỗ trợ phía sau | Chọn mục tiêu, vị trí và tướng tiếp cận | Chấp nhận nhiều cách giải, không áp một chuỗi thao tác duy nhất |

Tiến trình dạy: **một tín hiệu → phân biệt hai tín hiệu → thêm quyết định chiến thuật → kết hợp trong biến thể mới**. Giữ tín hiệu Vàng/Đỏ và cửa sổ phản ứng công bằng; không tăng khó bằng giấu chiêu hoặc làm rối VFX.

Mỗi chặng phân biệt mục tiêu chính với thành tích phụ. Người chưa hoàn thành mục tiêu phụ vẫn tiếp tục truyện nếu đã đạt điều kiện chính. Không dùng bài thi hoặc danh hiệu làm vé mở tuyến giải cứu.

Ưu tiên nhân vật được cứu ở điểm giam cố định hoặc di chuyển sau khi khu vực an toàn. Chưa làm AI hộ tống tự do dễ lao vào nguy hiểm.

Phản hồi sau trận ưu tiên kết quả mục tiêu và tối đa một gợi ý có bằng chứng. Nếu cần đếm Phản Đòn/né, nối từ kết quả combat thực, không suy từ phím bấm. Chưa cần một bộ chấm điểm hành vi toàn diện để làm hành trình đầu tiên.

## 7. Vai trò các chế độ

| Chế độ | Lý do quay lại | Đóng góp phù hợp vào hành trình |
| --- | --- | --- |
| Chiến Dịch | Khám phá vùng đất và tiến triển truyện | Manh mối, nhân chứng, trở lại địa điểm với mục tiêu mới |
| Đột Kích | Thích nghi với lựa chọn và tài nguyên trong lượt | Tìm đường vận chuyển, khám phá nơi giấu bảo vật, chọn mức rủi ro |
| Survival | Ưu tiên, giữ vị trí và sức bền qua nhiều đợt | Bảo vệ nghi thức hoặc giữ đường thoát |
| Boss Rush | Thành thạo đọc bộ chiêu và chọn lúc trừng phạt | Đối đầu các kẻ giữ ấn, giành quyền mở cửa |
| Truy Nã Tinh Anh | Đối phó Trait, lính hộ vệ và mục tiêu ưu tiên | Truy bắt đầu mối hoặc kẻ tổ chức vụ mất cắp |
| Training | Tập lại tình huống và hiểu bộ chiêu | Luyện tự nguyện, gợi ý từ tình huống vừa gặp |
| 1v1 với AI | Đọc đối thủ và thử cách xử lý đấu tay đôi | Thử thách phụ tự nguyện, không khóa truyện PvE |
| PvP/LAN | Đấu trí, so tài và thể hiện bản sắc | Danh hiệu/thành tích đối kháng; không bắt buộc cho giải cứu |
| Co-op LAN | Phối hợp với người chơi khác | Bổ sung nhiệm vụ PvE phù hợp sau khi bản solo ổn định |

Một hồ sơ dùng vài chế độ hợp chủ đề, không bắt đi hết bảng. Một bước có thể cho chọn Boss Rush hoặc Survival để đạt cùng mục tiêu theo hai trải nghiệm khác nhau. Phần thưởng kinh tế hiện hành không tự đổi theo kế hoạch này.

## 8. Hành trình mẫu

**Tên làm việc: “Dấu Ấn Bị Đánh Cắp”** — đề xuất ở Đỉnh Lôi Đài Cổ, mở khi người chơi đã tới vùng tương ứng. Bảo vật và nhân vật trong hồ sơ chưa phải canon. Không phụ thuộc phản ứng nguyên tố chưa triển khai.

1. **Dấu vết:** chặng Chiến Dịch có kẻ đưa tin được địch đánh xa bảo vệ; hai đường tiếp cận rõ. Ngăn báo động là mục tiêu phụ.
2. **Đầu mối:** chọn một hợp đồng Truy Nã Tinh Anh phù hợp vùng hoặc một nhánh Đột Kích. Cả hai dẫn đến nơi giữ ấn, có lời thoại/thông tin phụ khác nhau.
3. **Giải cứu:** bảo vệ điểm giải ấn trong biến thể Survival ngắn. Địch có thể làm chậm nghi thức; thua được thử lại chặng mà không phải tìm lại toàn bộ manh mối.
4. **Hậu quả:** bảo vật được thu hồi, nhân vật được tự do và mở cảnh trong Biên Niên Sử. Một lời nguyện mở hành trình đồng hành tiếp theo.

Phạm vi bản mẫu: một hồ sơ, một bảo vật truyện, một nhân vật trong truyện và hai cách giải một bước. Mỗi chặng chỉ thêm một cơ chế mục tiêu chính. Chưa thêm tướng thứ 28 hoặc hạng sức mạnh mới, chưa thay toàn bộ 135 ải. Phải chơi được bằng tướng khởi đầu với chuẩn bị phù hợp.

## 9. Lộ trình triển khai

| Mốc | Bàn giao | Cổng trước khi mở rộng |
| --- | --- | --- |
| P0 — Thiết kế | Kế hoạch này; hồ sơ và mục tiêu từng chặng | Phân biệt runtime với đề xuất; điều kiện và phần thưởng rõ |
| P1 — Một chặng chơi được | Hồ sơ tối thiểu, một manh mối, mục tiêu chiến đấu và kết quả; lưu tiến độ/thưởng một lần | Người chơi hiểu đang làm gì và có quyết định khác trận diệt quái thường |
| P2 — Hành trình mẫu hoàn chỉnh | Hai đường tiếp cận, giải cứu và cảnh sau cứu | Hai cách giải khả thi; thử lại không mất manh mối hoặc cấp lại thưởng |
| P3 — Đồng hành và kết giao | Lời nguyện, thay đổi quan hệ qua sự kiện và hậu truyện; đường sở hữu đã kiểm toán | Câu chuyện tiếp tục sau kết giao, giữ giá trị tướng đã sở hữu |
| P4 — Mở rộng có chọn lọc | Thêm hồ sơ/vùng và nhiệm vụ phù hợp từng mode; đánh giá Co-op riêng | Mỗi hồ sơ có tình huống riêng; giữ hiệu năng và khả năng đọc chiêu |

Thử các chặng bằng Kazetsu, Aether và G-Nyx để bao phủ cận chiến, đánh xa và triệu hồi; đồng thời thử đội một/hai tướng. Đây là ma trận playtest, không giới hạn nhân vật được chơi nhiệm vụ.

Thứ tự chuyên môn: `game-director` chốt phạm vi → `balance-and-audit` thẩm định độ khó/phần thưởng → `narrative-and-voice` nối hồ sơ với lore → `add-feature` triển khai → `qa-tester` kiểm chứng → `lore-and-docs` đồng bộ tài liệu. Chỉ mở quy trình thêm tướng/Boss hoặc VFX khi có phần việc tương ứng.

## 10. Tích hợp kỹ thuật dự kiến

Các module mới dưới đây là đề xuất, chưa tồn tại do kế hoạch này:

- `adventureCatalog.ts`: hồ sơ, các bước, nhánh lựa chọn, tham chiếu mode/chặng và phần thưởng.
- `adventureProgress.ts`: chuyển trạng thái bằng hàm thuần; liên kết cảnh với `storyCatalog`/`storyProgress`, không tạo bộ cờ xem thoại thứ hai.
- `adventureObjectives.ts`: vòng đời mục tiêu theo sự kiện đã xác nhận, reset khi đổi mode hoặc thử lại.
- Quyết toán nối dịch vụ kinh tế hiện có, dùng khóa hồ sơ/chặng để ghi thưởng một lần. Chỉ tách module riêng nếu mức phức tạp thực tế đòi hỏi.
- UI ưu tiên mở rộng Biên Niên Sử, màn chọn chặng và tổng kết hiện có. Dùng snapshot có mặc định và khóa nội dung `vi`/`en`, không cập nhật React mỗi frame.

Save dự kiến chỉ thêm nhóm tiến độ nhiệm vụ cần thiết như `adventureProgress`: bước đã hoàn thành, đường đã chọn, trạng thái nhân vật và dấu nhận thưởng. Dùng mặc định tương thích save v2; normalize bỏ ID lạ và dữ liệu không hợp lệ, giữ tiền/tướng/trang bị/tiến độ cũ. Không tạo dữ liệu nghề nghiệp hoặc lịch sử sử dụng riêng từng tướng.

Quyết toán cùng kết quả hai lần chỉ được áp dụng một lần. Ghi trạng thái chặng và dấu nhận thưởng trong cùng bản lưu; dùng revision/write ID của tài khoản khi retry đồng bộ. Hai đường dẫn tới cùng mốc không nhận hai bản thưởng chính. Kiểm tra các nhánh tài khoản đang hỗ trợ, không chỉ localStorage.

Checkpoint Map 6–8 giữ quy tắc hiện hành và chỉ trong lượt. Mục tiêu cục bộ phải khôi phục cùng snapshot; không tích lũy thêm phần tiến độ/thưởng từ nhánh chiến đấu đã bị rollback. Không tự mở checkpoint qua reload hoặc Co-op. Manh mối/chặng đã chốt bền vững vẫn còn khi thất bại bước sau.

## 11. Kiểm chứng

### Tự động — khi triển khai runtime

- Chuyển trạng thái hợp lệ; chưa có manh mối/điều kiện thì không mở sai bước; bỏ qua thoại không bỏ qua mục tiêu.
- Hai nhánh về một mốc không nhận thưởng lặp; callback thắng, retry checkpoint, reload sau quyết toán hoặc retry request không cấp lại.
- Thất bại không mất tiến độ đã chốt hoặc quyền sở hữu đồng minh; mục tiêu chưa hoàn thành được reset đúng khi thử lại.
- Tướng đã sở hữu vẫn trải nghiệm được câu chuyện và nhận thưởng đối ứng đúng thiết kế được duyệt.
- Save cũ/thiếu trường mới giữ nguyên tiền, tướng, đồ, gacha và tiến độ; xung đột revision không ghi đè tiến độ mới.
- Đổi mode/tướng, pause/resume và rời trận dọn sạch mục tiêu/entity tạm, không để nhiệm vụ ảnh hưởng ngoài mode dự kiến.
- Boss vẫn miễn CC cứng/chậm 25%, `bossMarkScale = 0.7`; Dummy không mở Bestiary; giữ luật đội hình, checkpoint và thưởng mode hiện có.

Khi triển khai, đồng bộ tài liệu runtime rồi chạy các cổng theo làn trong `AGENTS.md`. Viết test cho logic nhiệm vụ, lưu/thưởng và vòng đời mới; không viết test chỉ để chép lại bảng nội dung.

### Playtest — cổng chất lượng

- Thử nhóm nhỏ khoảng 5 người với mức quen game khác nhau; coi là tín hiệu sàng lọc, chưa là kết luận thống kê.
- Ít nhất 4/5 giải thích được mục tiêu, lý do theo đuổi và bước tiếp mà không cần hướng dẫn lại.
- Ít nhất 3/5 tự nêu và thử được hai cách tiếp cận. Nếu một cách áp đảo mọi tình huống, sửa bố trí trước khi mở rộng.
- So trước/sau bằng tình huống tương đương, cùng tướng/cấp/trang bị và một biến thể chưa gặp: cách chọn mục tiêu, phản ứng trước tín hiệu, dùng tài nguyên và kết quả mục tiêu. Không suy từ DPS hoặc số lần bấm né.
- Kiểm tra tướng khởi đầu, đánh xa và triệu hồi; đội một/hai tướng; trang bị thấp/cao. Không có mục tiêu bắt buộc chỉ tướng hiếm mới làm được.
- Đọc được mục tiêu và tín hiệu trên desktop; so FPS/P95 thời gian khung hình với baseline cùng máy. Giữ mục tiêu 60 FPS và báo kết quả thật.

Dừng mở rộng nếu người chơi chỉ làm theo danh sách việc vặt, không hiểu mục tiêu, phải lặp để mở cờ hoặc hoàn thành hồ sơ mà không đổi cách chơi. Sửa bản mẫu trước khi thêm bảo vật và nhân vật.

## 12. Trạng thái bàn giao

- Đã cập nhật kế hoạch theo phạm vi truy tìm, giải cứu, đồng hành và kết giao; đổi lộ trình để làm ngay một chặng nhiệm vụ thay vì xây hệ tiến triển nhân vật mới.
- Chưa triển khai code nhiệm vụ, chưa chốt phần thưởng kinh tế hoặc playtest hành trình.
- Kết quả kiểm tra repo được báo riêng khi bàn giao; không chứng minh hệ thống dự kiến đã chạy.
