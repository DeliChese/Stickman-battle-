# Hành trình, kết giao và thông thạo tướng — Kế hoạch thiết kế

> Ngày lập: 2026-12-23. **Trạng thái: kế hoạch, chưa triển khai runtime.** Chủ dự án đã chọn hướng đồng hành để xây dựng niềm tin, tiếp tục câu chuyện sau kết giao, và bổ sung thông thạo theo trải nghiệm chiến đấu thực tế; trận đã quá yếu không cho hoặc cho rất ít điểm. Các công thức, tỷ lệ và phạm vi thử dưới đây là đề xuất để kiểm chứng, chưa phải luật đang chạy.
> Phán quyết thiết kế: **DUYỆT CÓ ĐIỀU CHỈNH**. Ưu tiên thông thạo và một hành trình mẫu; mở rộng sau khi chứng minh được người chơi có thêm quyết định chiến thuật và đọc chiêu tốt hơn.

## 1. Mục tiêu và ranh giới

Một vòng chơi phải trả lời được ba câu: **đang theo đuổi điều gì; trận này cần quyết định gì; sau trận đã học hoặc thay đổi điều gì?**

- Mục tiêu dài hạn: truy tìm bảo vật, giải cứu, kết giao và xử lý hệ quả trong thế giới Kỷ Nguyên Nhật Thực.
- Mục tiêu trong trận: chọn mục tiêu, đọc tín hiệu, quản lý khoảng cách/tài nguyên và phối hợp đội hình hai tướng.
- Tiến bộ cá nhân: thông thạo riêng từng tướng, có bằng chứng thực hành; ghi nhận lịch sử sử dụng kể cả khi không còn được XP.
- Mỗi chương có kết quả trọn vẹn. Kết giao mở tiếp hành trình, chưa đóng toàn bộ câu chuyện.
- Giữ hành động 2D, khung sức mạnh B→SS, luật Boss, điều khiển desktop và khả năng đọc chiến trường. Không tăng chỉ số vô hạn bằng thông thạo.
- Không thêm tiền tệ, việc điểm danh hoặc yêu cầu thắng PvP để hoàn thành tuyến PvE. Không yêu cầu tướng hiếm cụ thể để giải một mục tiêu bắt buộc.

**Phản biện cần giữ:** số trận không tự chứng minh kỹ năng; DPS không đại diện đủ cho đóng góp; nhiều điều kiện không tự tạo chiều sâu. Thưởng cho hành vi được chấm điểm có thể khiến người chơi cố kéo dài trận để phản đòn, cố nhận sát thương hoặc ép dùng chiêu. Bởi vậy cần ngân sách thưởng hữu hạn và bài kiểm chứng riêng.

## 2. Nền hiện có đã đối chiếu

| Nền runtime | Nguồn hiện có | Tác động đến kế hoạch |
| --- | --- | --- |
| 27 tướng, 21 thực thể Bestiary; Chiến Dịch 8 map / 135 ải; Đột Kích 3×10 | `../AGENTS.md`, `../SYSTEM_MAP_FOR_AI.md` | Tận dụng nội dung hiện có trước khi tăng roster/map |
| Đội hình hai tướng, đổi 1/2, bốn preset | `../src/game/features/soloParty.ts`, `../src/game/features/partyPresets.ts` | Phải ghi đóng góp và thông thạo riêng; tướng dự bị không mặc nhiên nhận công |
| Cấp tướng, đồ/ngọc và Chuyên Môn đã là các đường tăng sức mạnh | `../src/game/features/heroProgression.ts`, `../src/game/features/gearEngine.ts`, `../src/game/features/heroCircuitGrid.ts` | Thông thạo cần đo trải nghiệm và kỹ năng; tránh mở thêm cây cộng chỉ số |
| Tổng kết có DPS, sát thương, hồi phục, phân bổ chiêu và sát thương đội hình | `../src/game/features/matchSummary.ts` | Chưa phải bộ đo thông thạo; cần sự kiện phòng thủ/mục tiêu và chủ sở hữu bằng ID |
| Training đo sát thương, có tùy chọn vô hạn NL/CD | `../src/game/features/trainingTelemetry.ts`, mục chế độ trong `../GAME_DESIGN_DOC.md` | Tập tự do không cấp XP; bài kiểm chứng phải tắt hỗ trợ và cố định điều kiện |
| Có kết quả Phản Đòn/né thành công trong combat | `../src/game/features/combatDefenseAndDirectDamage.ts`, `../src/game/features/combatFeel.ts` | Nối sự kiện từ kết quả xử lý đòn; không suy đoán từ phím đã bấm |
| Biên Niên Sử, tiến độ cảnh và Truy Nã Tinh Anh | `../src/game/features/storyCatalog.ts`, `../src/game/features/storyProgress.ts`, `../src/game/features/eliteBattle.ts` | Mở rộng nhật ký/cảnh đã có; dùng hợp đồng tinh anh để thử lựa chọn mục tiêu và đối phó Trait |
| Save v2, tài khoản và checkpoint trong lượt | `../src/game/features/relicsAndSave.ts`, `../src/game/features/playerAccounts.ts`, `../src/game/features/campaignJourney.ts` | Cần migration, quyết toán một lần, tương thích thử lại và đồng bộ tài khoản |

Tài liệu `LIVING_BATTLEFIELD_DESIGN.md` còn là thiết kế dự kiến. Hồ nước, phản ứng nguyên tố và các mục tiêu biến thể trong đó **không được coi là tính năng sẵn có** hoặc phụ thuộc bắt buộc của đợt thử này. Các con số lịch sử trong tài liệu cũ không thay thế runtime.

## 3. Vòng chơi thống nhất

`Chọn hồ sơ → chọn chặng/đường tiếp cận → chuẩn bị hai tướng → đọc tình huống và chiến đấu → xem kết quả + một gợi ý luyện tập → nhận hệ quả truyện và chọn bước tiếp.`

Ba hệ thống có trách nhiệm riêng:

| Hệ thống | Trả lời | Không dùng thay cho |
| --- | --- | --- |
| Hồ sơ hành trình | Tôi đang tìm ai/cái gì, vì sao, bước tiếp ở đâu? | Một bảng cày điểm chung cho mọi chế độ |
| Quan hệ với nhân vật | Những việc đã làm cùng nhau thay đổi quan hệ/thế giới thế nào? | Tiền tệ mua lòng tin hoặc điểm danh hằng ngày |
| Thông thạo tướng | Tôi đã sử dụng tướng này ra sao, qua thử thách nào, còn cần luyện gì? | Cấp tướng, Chuyên Môn, xếp hạng PvP hoặc chỉ số thông minh/phản xạ ngoài game |

Sảnh cho ghim một hồ sơ chính và một mục tiêu phụ. Trong trận chỉ hiện mục tiêu ngắn và trạng thái cần hành động; phần lý do thưởng và bài học nằm ở tổng kết.

## 4. Thông thạo: nhật ký, kinh nghiệm và bằng chứng

### 4.1. Ba lớp dữ liệu riêng cho từng tướng

1. **Nhật ký trận mạc:** lượt tham chiến hợp lệ, thắng/thua, thời gian thực chiến, chế độ và thử thách cao nhất. Trận dễ vẫn có thể được ghi vào lịch sử, kèm nhãn không tăng thông thạo. Không tính trận vừa vào đã thoát hoặc tướng chưa có đóng góp.
2. **XP Thông Thạo:** chỉ tăng từ nội dung đủ thách thức và mức tham gia thực tế; có giảm thưởng khi lặp. Không bị trừ vì thua hoặc nghỉ chơi.
3. **Chứng nhận thực hành:** hoàn thành bài đọc chiêu và bài chiến thuật phù hợp với tướng. Bậc cao cần cả XP lẫn chứng nhận; chơi nhiều không tự lên Bậc Thầy.

Một lượt bắt đầu đến kết thúc là một trận trong nhật ký của mỗi tướng đủ điều kiện. Retry checkpoint nằm trong cùng lượt; số lần thử lại ghi riêng. Boss/wave/tầng được tính là chặng, không vừa cộng một trận/chặng vừa cộng thêm một trận cho toàn lượt vào cùng chỉ số. BO3/BO5 là một loạt đấu, các ván ghi riêng. Training ghi lịch sử luyện tập riêng.

Bậc hiển thị đề xuất: **Làm Quen → Thực Chiến → Thuần Thục → Tinh Thông → Bậc Thầy**. Tên và ngưỡng XP chưa chốt; không dùng Lv.1–5 để tránh lẫn cấp tướng. Đợt thử chỉ cần hoàn thiện hai bậc đầu và một chứng nhận, sau đó mới chọn tốc độ tiến triển cho toàn bộ đường dài.

### 4.2. Điểm xuất phát để thử nghiệm

```text
XP(h, chặng) = floor(B × R_h × L_h × A_h × (1 + S_h))
```

- `B`: ngân sách của chặng, do nội dung quy định. Mốc so sánh ban đầu là 100 điểm cho một trận chuẩn; không mặc định mọi wave ngắn hoặc mọi Boss đều đáng 100 điểm. Hiệu chỉnh theo độ dài hợp lý và độ phức tạp bằng playtest.
- `R_h`: hệ số thử thách đối với tướng h, có xét cả sức mạnh đội được mang vào.
- `L_h`: hệ số lặp của nội dung đối với tướng h.
- `A_h`: tỷ trọng tham gia thực tế. Tổng `A_h` của hai tướng không vượt 1; đổi tướng không nhân đôi ngân sách.
- `S_h`: thưởng thể hiện kỹ năng, giới hạn 0–0.20. Nhân sau các cổng đủ điều kiện; trận có `R_h = 0` luôn nhận 0 XP dù phản đòn nhiều.

V0 chỉ cấp XP khi hoàn thành chặng hợp lệ. Thua vẫn ghi sự kiện học tập, không trừ tiến độ. Nếu thử nghiệm cho thấy người chơi ngại thử nội dung mới, đánh giá thưởng một phần cho mốc phụ hoàn thành lần đầu; không cấp điểm theo thời gian cố sống hoặc mỗi lần chết/thử lại.

### 4.3. Xác định một trận đã quá yếu

Không chỉ nhìn số map hoặc số wave. Mỗi biến thể nội dung cần hồ sơ thử thách: mức chuẩn `C`, sức mạnh tham chiếu, loại địch/chiêu/địa hình, mục tiêu và độ khó. Cùng HP nhưng có hoặc không có áp lực mục tiêu có thể là hai mức khác nhau. Hai seed chỉ đổi bố trí nhẹ không tạo mức mới.

`F_h` là mức thử thách cao nhất tướng h đã **thực sự góp phần vượt qua**, không lấy toàn bộ tiến độ tài khoản gán cho tướng mới. Đánh giá trên thang nội bộ đã được hiệu chỉnh giữa các chế độ; không dùng sao độ khó thao tác của tướng làm độ khó trận.

| So với mốc của tướng | Hệ số tiến trình đề xuất |
| --- | ---: |
| Thấp hơn từ 3 mức trở lên | 0% |
| Thấp hơn 2 mức | 10% |
| Thấp hơn 1 mức | 50% |
| Ngang hoặc cao hơn | 100% |

Các khoảng trên chỉ là giá trị thử. Mức vượt khả năng không có hệ số tăng vô hạn. `F_h` chỉ tăng sau chiến thắng có đóng góp, không tăng vì vừa vào một map khó.

**Cổng sức mạnh riêng:** so sức mạnh tham chiếu của trận với tổng lực chiến thực của đội, gồm cấp, đồ/ngọc và Chuyên Môn. Dùng `computeTeamCombatPower` làm đầu vào tham khảo; không nhầm `computeHeroPowerRating` chỉ có tướng/cấp với tổng sức mạnh. Hàm quy đổi sang mức chênh lệch phải được hiệu chỉnh, chưa lấy tỷ lệ lực chiến làm kết luận tuyệt đối về độ khó.

`R_h` lấy mức thấp hơn giữa hệ số tiến trình và hệ số sức mạnh. Do đó tướng mới được mang theo một tướng rất mạnh không làm trận cũ tự trở thành thử thách đáng thưởng đầy đủ.

Lưu mốc lực chiến của từng tướng từ các chặng đã hoàn thành hợp lệ. Tham chiếu đầu trận dùng giá trị lớn hơn giữa bộ đang dùng và mốc đã ghi; không hạ mốc vì tháo đồ, reset Chuyên Môn hoặc đổi preset. Phải có phiên bản quy tắc và chuyển đổi khi rebalance lớn để tránh giữ một mốc lịch sử không còn đúng.

Mốc cao theo tài khoản không khóa việc luyện tướng mới. Các **bài chuẩn hóa được thiết kế riêng** dùng trang bị/cấp cố định phù hợp từng tướng, có ngân sách riêng và không bị mốc lực chiến đồ thật lấn át. Chỉ bài chuẩn hóa chính thức được dùng ngoại lệ; tự tháo đồ vào màn thường không được coi là bài chuẩn hóa.

### 4.4. Lặp nội dung và chia công trong đội

- Khóa nội dung gồm chế độ + chặng/hợp đồng + độ khó + biến thể cơ chế có ý nghĩa. Seed mới, đổi tướng ra/vào preset, tải lại hoặc đổi tên nhiệm vụ không làm mới khóa.
- Lần hoàn thành đủ điều kiện 1/2/3/4/5+ của cùng nội dung với cùng tướng có `L_h` thử nghiệm lần lượt **100/70/40/20/10%**. Lưu lâu dài, không reset theo ngày. Không tiêu lượt thưởng khi XP bằng 0 hoặc tướng không góp công.
- Ví dụ với `B=100`, chơi một mình, không thưởng kỹ năng: ngang sức/lần đầu nhận 100; thấp hai mức/lần đầu nhận 10; thấp hai mức/lần thứ năm nhận 1; quá yếu nhận 0. Số này chưa phải cân bằng cuối.
- Chia `A_h` bằng thời gian điều khiển có đóng góp được xác nhận. Chỉ đếm cửa sổ thực chiến gắn với gây sát thương hữu hiệu, xử lý mối đe dọa hoặc làm mục tiêu; không đếm đứng chờ, bấm né vào khoảng trống hay để game mở. Cửa sổ và tiêu chí định vị cần chốt qua nguyên mẫu trước khi mở XP thật.
- Tướng không ra sân và không có hành động hợp lệ nhận 0. Tướng vào ngắn xử lý một tình huống nhận phần công tương ứng, không nhận toàn bộ điểm trận. Chuyển nhanh qua lại không tạo thêm thời gian hoặc sự kiện.
- Chiêu tồn tại, triệu hồi, bẫy và sát thương theo thời gian phải giữ `ownerHeroId` ngay khi sinh. Sát thương vẫn thuộc chủ cũ sau khi đổi tướng; sát thương tự chạy không tự tạo thêm thời gian điều khiển hoặc một phần XP thứ hai.
- Không yêu cầu tỷ lệ DPS tối thiểu chung cho mọi tướng; phòng thủ, khống chế đúng luật và hoàn thành mục tiêu cũng là đóng góp. Nhiệm vụ không sinh cơ hội phòng thủ thì không được chấm thiếu phòng thủ là kém.
- Điểm thưởng kỹ năng dựa trên cơ hội hữu hạn được nội dung xác định. Chặn trần theo đòn/tình huống; không thể giữ lại một địch để tích điểm phản đòn mãi. Style là tín hiệu phụ, không được dùng một mình làm chứng nhận.

**Điểm cần chốt sau nguyên mẫu:** bảng mức `C`, quy đổi lực chiến, cửa sổ đóng góp và ngưỡng XP các bậc. Chưa có dữ liệu để chốt trung thực những giá trị này. Luật 0 điểm khi quá yếu, không nhận ké toàn trận, trần thưởng kỹ năng và giảm thưởng lặp là ràng buộc thiết kế.

### 4.5. Phần thưởng và chứng nhận

- Thưởng chính: danh hiệu, huy hiệu hồ sơ, khung chân dung, tư thế ngoài trận, mục truyện và bộ bài luyện tập sâu hơn. Hiệu ứng trang trí không che tín hiệu combat.
- Không cộng ATK/HP/giáp, kéo cửa sổ Phản Đòn, giảm hồi chiêu hoặc cấp điểm Chuyên Môn nhờ số trận. Tránh vòng lặp chơi lâu → mạnh hơn → XP dễ hơn.
- Chứng nhận đầu kiểm tra đọc Vàng/Đỏ và phản ứng đúng; chứng nhận chiến thuật kiểm tra chọn mục tiêu hoặc quản lý tài nguyên; bậc cao kết hợp trong trận có áp lực.
- Dùng nhóm bài phù hợp lối chơi. Tướng đánh xa có thể chứng minh giữ khoảng cách/né; không ép mọi tướng đứng cận chiến để lấy đủ số Phản Đòn.
- Không khóa kỹ năng cơ bản hoặc đường giải cứu chính sau bậc thông thạo cao. Chứng nhận mở thử thách phụ và cách thể hiện, không là vé đi tiếp duy nhất.
- Save cũ không đủ dữ kiện để suy ra hàng trăm trận hay phản xạ đã có. Giữ tiến độ cũ, hiển thị ngày bắt đầu ghi nhật ký; có thể cho huy hiệu cựu binh từ mốc clear đã lưu, nhưng không bịa XP/chứng nhận.

## 5. Rèn tư duy chiến thuật và phản xạ trong game

| Năng lực | Bài học/thiết kế trận | Bằng chứng đo được |
| --- | --- | --- |
| Đọc chiêu | Phân biệt Vàng có thể Phản Đòn với Đỏ cần né/thoát vùng | Phản ứng phù hợp trên số cơ hội có đe dọa thật |
| Chọn mục tiêu | Địch hỗ trợ phía sau, địch cận chiến giữ đường; hai hướng tiếp cận | Thứ tự xử lý và kết quả mục tiêu; chấp nhận nhiều cách giải hiệu quả |
| Quản lý tài nguyên | Hai đợt áp lực, có cơ hội dùng hoặc giữ Q | Tài nguyên tại thời điểm quan trọng, không chấm chỉ vì đã bấm Q |
| Vị trí và địa hình | Vùng nguy hiểm có báo trước, đường tiếp cận thay thế | Ra khỏi đe dọa đúng lúc; không yêu cầu đứng lại để được tính né |
| Đổi tướng có chủ đích | Hai mối đe dọa mà hai tướng giải quyết khác nhau | Đổi đúng cơ hội, xử lý được tình huống, không chấm bằng số lần đổi |

Tiến trình dạy: **một tín hiệu → phân biệt hai tín hiệu → thêm quyết định chiến thuật → phối hợp trong biến thể mới**. Không tăng khó bằng giấu tín hiệu, tăng VFX hoặc bắt phản ứng ngoài cửa sổ công bằng hiện có.

Tổng kết chỉ ưu tiên một gợi ý có bằng chứng, ví dụ minh họa: “Bạn trúng 3 đòn Đỏ khi đang giữ đỡ. Thử bài né đòn Đỏ.” Bảng chi tiết là tùy chọn. Nếu dữ liệu chưa đủ, báo chưa đủ dữ liệu; không suy ra phản xạ kém từ DPS thấp.

Đánh giá tiến bộ bằng bài trước/sau cùng tướng, cấp và trang bị; có biến thể chưa gặp để giảm hiệu ứng học thuộc. Ghi số cơ hội hợp lệ, kết quả và điều kiện máy; không tuyên bố điểm trong game chứng minh thay đổi nhận thức ngoài game.

## 6. Hành trình và kết giao

Trạng thái đề xuất: `Chưa phát hiện → Có manh mối → Đã xác định → Có đường tiếp cận → Đã giải cứu → Đồng hành → Kết giao → Hậu truyện`.

- Mỗi bước có điều kiện vào, mục tiêu bắt buộc, mục tiêu phụ, điều kiện thất bại, cách thử lại, phần thưởng và cảnh tiếp nối.
- Một bước có thể có hai đường tương đương, như Boss Rush đoạt quyền mở ấn hoặc Survival giữ nghi thức. Không bắt đi đủ mọi chế độ cho từng hồ sơ.
- Giải cứu thành công có kết quả chắc chắn trong truyện. Khuyến nghị kết giao chắc chắn sau lời nguyện; nếu giữ cơ hội gia nhập sớm thì phải công bố tỷ lệ, có trần bảo đảm và không mất tiến độ khi trượt. Chưa triển khai xác suất trong đợt đầu.
- “Thần thoại” là thân phận/lore. SSS không trở thành hạng sức mạnh mới; nếu có tướng chơi được, cần thiết kế trong ngân sách hiện hành và quy trình thêm tướng riêng.
- Đã kết giao không tụt quan hệ vì nghỉ chơi và không mất quyền sở hữu vì thua. Câu chuyện tiếp tục bằng trách nhiệm, vùng đất hoặc liên hệ mới.
- Tướng đã sở hữu vẫn đi được câu chuyện; không yêu cầu khóa tướng cũ để diễn lại cảnh giải cứu. Quy đổi thưởng sở hữu phải công bố và kiểm toán trước khi thêm nguồn chiêu mộ.
- Mỗi chương kết thúc một việc cụ thể và mở lựa chọn tự nguyện. Tránh cứ thắng xong lại báo toàn bộ thành quả sắp mất.

### Vai trò các chế độ

| Chế độ | Vai trò riêng | Liên kết và cách ghi thông thạo |
| --- | --- | --- |
| Chiến Dịch | Khám phá vùng đất và đẩy truyện chính | Manh mối, trở lại địa điểm với mục tiêu mới; XP theo chặng đã hiệu chỉnh |
| Đột Kích | Thích nghi với lựa chọn và tài nguyên trong lượt | Truy tìm đường vận chuyển/bảo vật; ngân sách theo tầng, không thưởng thêm vì kéo dài |
| Survival | Giữ vị trí, ưu tiên và sức bền qua nhiều đợt | Bảo vệ nghi thức; XP theo mốc wave, không theo thời gian đứng sống |
| Boss Rush | Đọc bộ chiêu và chọn thời điểm trừng phạt | Những kẻ giữ ấn; chấm theo Boss/mốc, không thêm bản sao thưởng toàn lượt |
| Truy Nã Tinh Anh | Giải bài toán Trait, lính hộ vệ và mục tiêu ưu tiên | Truy bắt đầu mối; giữ phân biệt Tinh Anh với Boss và luật CC hiện có |
| Training | Luyện kỹ năng trong điều kiện kiểm soát | Tập tự do không XP; bài chuẩn hóa chính thức có thưởng lần đầu/giảm lặp |
| 1v1 với AI | Tập đọc đối thủ và xử lý tình huống đấu tay đôi | Nhật ký đấu riêng; chưa cấp XP chung đến khi có đánh giá bot và vòng lặp farm |
| PvP/LAN | Đấu trí và thành tích đối kháng | Nhật ký/danh hiệu riêng; không bắt buộc cho PvE, chưa đổ vào XP chung khi chưa có kiểm chứng trận |
| Co-op LAN | Phối hợp người chơi trong PvE | Bổ sung sau khi nhiệm vụ solo ổn định; ghi chủ sở hữu, đóng góp và quyết toán mạng riêng |

Vai trò của một mode không phụ thuộc nó có cấp nhiều XP hay không. Các phần thưởng kinh tế hiện hành không tự đổi theo bảng này.

## 7. Một hành trình mẫu để kiểm chứng

**Tên làm việc: “Dấu Ấn Bị Đánh Cắp”** — đề xuất ở Đỉnh Lôi Đài Cổ, mở khi người chơi đã tới vùng tương ứng. Bảo vật và nhân vật trong hồ sơ là nội dung dự kiến, chưa phải canon. Không phụ thuộc hồ nước/phản ứng nguyên tố chưa triển khai.

1. **Dấu vết:** một chặng Chiến Dịch có kẻ đưa tin được bảo vệ bởi địch đánh xa. Cho hai đường tiếp cận rõ. Mục tiêu phụ là ngăn báo động, không bắt phải có tướng lướt/dịch chuyển.
2. **Đầu mối:** dùng một hợp đồng Truy Nã Tinh Anh phù hợp vùng, hoặc một nhánh Đột Kích có ngân sách/độ khó tương đương. Cả hai dẫn đến nơi giữ ấn, có lời thoại phụ khác nhau.
3. **Giải cứu:** bảo vệ điểm giải ấn trong một biến thể Survival ngắn. Địch có thể làm chậm nghi thức, không xóa hết tiến độ hồ sơ. Dùng điểm giam cố định; chưa làm AI hộ tống tự do.
4. **Hậu quả:** nhân vật được cứu mở cảnh trong Biên Niên Sử và một lời nguyện sau chương. Có kết quả rõ cho người chơi dù chưa có tướng mới gia nhập.

Mỗi chặng chỉ thêm một cơ chế mục tiêu chính. Độ khó đến từ tổ hợp địch, vị trí, nhịp áp lực và tài nguyên. Tín hiệu mới phải đọc được bằng hình/chuyển động, không chỉ dựa vào màu.

**Phạm vi bản mẫu:** một hồ sơ, một bảo vật truyện, một nhân vật trong truyện và hai cách giải một bước. Chưa thêm tướng thứ 28, hạng SSS, trang bị chiến đấu hoặc cây nguyên tố. Chưa thay toàn bộ 135 ải. Bản mẫu vẫn phải chơi được với tướng khởi đầu và đồ phù hợp.

## 8. Lộ trình triển khai có cổng nghiệm thu

| Mốc | Bàn giao | Cổng trước khi sang mốc sau |
| --- | --- | --- |
| P0 — Thiết kế, lượt hiện tại | Kế hoạch này; nguồn runtime; ràng buộc, giả thuyết và test plan | Rõ đã có/chưa có, không ghi đề xuất thành tính năng đang chạy |
| P1a — Đo và giải thích | Sự kiện combat/mục tiêu, ID chủ sở hữu, nhật ký và bản xem thử điểm chưa ghi XP; UI một lý do thưởng và một gợi ý | Ghi đúng hai tướng, cơ hội đe dọa và checkpoint; không suy từ tên nhân vật hoặc số phím bấm |
| P1b — Thông thạo tối thiểu | XP đã hiệu chỉnh, giảm thưởng trận yếu/lặp, hai bậc đầu, một bài chuẩn hóa và chứng nhận đầu; save/migration | Chống nhận ké và cộng lặp; trận yếu 0/rất ít; có bài phù hợp cho tướng mới; thông thạo không tăng chỉ số |
| P2 — Hành trình mẫu | Hồ sơ, mục tiêu chiến đấu, hai cách tiếp cận, giải cứu và cảnh sau cứu | Người chơi biết vì sao vào trận và có ít nhất hai cách giải khả thi; mục tiêu thực sự đổi hành vi |
| P3 — Đồng hành và kiểm chứng sâu | Lời nguyện, kết giao theo thiết kế kinh tế đã thẩm định; bộ bài chuẩn hóa nâng cao và mở rộng chứng nhận | Giữ giá trị sở hữu hiện có; không khóa tuyến chính sau cày XP; có tiến bộ trong bài biến thể |
| P4 — Mở rộng có chọn lọc | Thêm hồ sơ/vùng, ghép nội dung Chiến Trường Sống đã được kiểm chứng; đánh giá Co-op/PvP riêng | Mở từng nhánh sau playtest, giữ hiệu năng và khả năng đọc chiêu; không nhân số hệ thống cùng lúc |

P1a/P1b thử nội bộ trước trên Kazetsu, Aether và G-Nyx để bao phủ cận chiến, đánh xa và triệu hồi. Phần thông thạo chưa hỗ trợ không xuất hiện như tính năng đã hoàn thiện; các chế độ và tướng hiện có vẫn giữ luồng chơi hiện hành. Chỉ mở rộng ghi XP cho cả roster sau khi các ca sở hữu chiêu và đóng góp đã được kiểm chứng. Các bài chuẩn hóa có tiêu chí phù hợp từng lối chơi, không sao chép một yêu cầu Phản Đòn cho mọi tướng.

Thứ tự chuyên môn: `game-director` chốt phạm vi → `balance-and-audit` hiệu chỉnh độ khó/XP/kinh tế → `narrative-and-voice` nối hồ sơ với lore và câu chữ → `add-feature` triển khai → `qa-tester` kiểm chứng → `lore-and-docs` cập nhật runtime docs. Chỉ kích hoạt mỹ thuật/VFX hoặc quy trình thêm tướng/Boss khi có phần việc tương ứng.

## 9. Tích hợp kỹ thuật dự kiến

Các tên mới sau đây là đề xuất, **chưa tồn tại do kế hoạch này**:

- `heroMastery.ts`: trạng thái, hệ số, kiểm tra chứng nhận và tính delta bằng hàm thuần.
- `masteryChallengeCatalog.ts`: mức thử thách, ngân sách từng chế độ, biến thể và phiên bản quy tắc. Không rải số trong engine.
- `combatLearningTracker.ts`: sự kiện đã xác nhận, cơ hội có ý nghĩa và đóng góp theo `CharacterId`; gom số đếm tại chỗ, không ghi log vô hạn.
- `adventureCatalog.ts` + `adventureProgress.ts`: dữ liệu hồ sơ và chuyển trạng thái; liên kết ID cảnh trong `storyCatalog`/`storyProgress`, không tạo một bộ cờ xem thoại thứ hai.
- `progressionSettlement.ts`: quyết toán chung cho XP và hồ sơ bằng một ID, tích hợp dịch vụ kinh tế hiện có khi cần thưởng; không cấp trực tiếp từ từng tick combat.
- UI mở rộng từ Kho Tướng, tổng kết và Biên Niên Sử hiện có; truyền snapshot có mặc định, không cập nhật React mỗi frame. Nội dung hiển thị có khóa `vi`/`en`.

**Dữ liệu save dự kiến:** trường tùy chọn `heroMastery` (XP, nhật ký, chứng nhận, frontier, mốc lực chiến, bộ đếm lặp), `adventureProgress` và thông tin quyết toán hữu hạn. Mỗi nhóm có `rulesVersion`; normalize bỏ ID lạ, chặn NaN/âm/vượt giới hạn và tạo mặc định. Giữ khóa save và trường kinh tế hiện có; không đổi version nếu thay đổi chỉ mang tính bổ sung tương thích.

Quyết toán cần idempotent: cùng `runId + segmentId + settlementVersion` chỉ áp dụng một lần. Chụp delta, trạng thái nhiệm vụ và dấu nhận thưởng trong cùng bản lưu. Dùng cơ chế revision/write ID của tài khoản khi đồng bộ, không cộng delta lần nữa khi retry request. Kiểm tra cả nhánh tài khoản đang hỗ trợ, không giả định chỉ có localStorage/LAN SQLite.

Checkpoint Map 6–8 vẫn chỉ trong lượt theo luật hiện hành. Chụp/khôi phục bộ đo cùng snapshot hoặc chỉ quyết toán ở mốc kết thúc hợp lệ; không cộng XP từng hit rồi cho đánh lại. Không tự mở rộng checkpoint qua reload/Co-op trong đợt này. Cảnh đã xem và chặng đã quyết toán bền vững không bị mất khi thất bại bước sau.

Sự kiện cần có `runId`, `segmentId`, `heroId`, `sourceOwnerId`, `enemySpawnId`, `attackSequenceId` và thời gian mô phỏng khi phù hợp. Một đòn nhiều tick không thành nhiều cơ hội Phản Đòn/né. Dùng kết quả từ combat resolver; không suy bằng tìm chữ “parry” trong damage bucket. Chỉ giữ dữ liệu thô của chặng đang chạy, lưu tổng hợp và ledger hữu hạn sau trận.

Phần thưởng dựa trên save khách không được quảng bá là bằng chứng chống gian lận cho xếp hạng cạnh tranh. PvP cần thiết kế xác thực kết quả riêng trước khi có thưởng thông thạo liên thông.

## 10. Kiểm chứng trước khi phát hành

### Tự động — khi triển khai runtime

| Nhóm | Ca bắt buộc |
| --- | --- |
| Đủ điều kiện | Trận ngang sức có điểm; thấp sâu bằng 0; điểm kỹ năng không mở lại điểm của trận quá yếu |
| Tính đơn điệu | Giữ điều kiện khác, giảm độ khó hoặc tăng sức mạnh đội không tăng XP; lặp nhiều không tăng hệ số |
| Đóng góp | Tướng không ra sân nhận 0; đổi tướng cuối trận không nhận công cả trận; hai tướng không nhân đôi ngân sách; đóng góp phòng thủ/mục tiêu có giá trị |
| Chủ sở hữu | Bẫy, triệu hồi, DoT và chiêu kéo dài vẫn thuộc tướng đã tạo sau đổi slot; không gán bằng tên hiển thị |
| Farm và hỗ trợ | AFK, bấm phím vào khoảng trống, Dummy, vô hạn NL/CD và custom seed không mở nguồn XP ngoài quy định |
| Retry và lifecycle | Thử lại checkpoint, nhận callback thắng hai lần, pause/resume, đổi mode/nhân vật, reconnect và tải lại sau quyết toán không cấp lặp |
| Truyện | Hai đường về cùng một bước không nhận thưởng hai lần; chưa mở vùng không bị lộ nội dung; thất bại không mất đồng minh/tiến độ đã chốt |
| Tương thích | Save cũ và save thiếu/lỗi trường mới giữ tướng, đồ, tiền, gacha, tiến độ; không dựng lịch sử trận không có bằng chứng |
| Tài khoản | Retry write, xung đột revision và hai phiên không cộng delta hai lần hoặc ghi đè tiến độ mới bằng bản cũ |
| Hồi quy | Boss vẫn miễn CC cứng/chậm 25%, bossMarkScale 0.7; Dummy không mở Bestiary; không phá đội hình, thưởng mode hoặc luật checkpoint |

Sau mỗi thay đổi runtime: `npm run docs:sync-tables`, `npm run ai:index`, `npm run check:docs`, `npm run test:quiet`, `npm run build`. Bổ sung test logic có giá trị; không viết test chỉ để chép lại bảng hằng số. Đồng bộ GDD, kiến trúc và bản đồ module khi phần đó chạy thật.

### Playtest — cổng chất lượng thiết kế

- Thử nhóm nhỏ ban đầu khoảng 5 người với mức quen game khác nhau; ghi đây là tín hiệu sàng lọc, chưa phải kết luận thống kê.
- Ít nhất 4/5 người giải thích được mục tiêu hiện tại, bước tiếp theo và vì sao trận dễ cho ít/không cho XP mà không cần người hướng dẫn giải thích lại.
- Ít nhất 3/5 tự nêu và thử được hai cách tiếp cận trong hành trình mẫu. Nếu có một cách áp đảo trong mọi lượt, sửa bố trí trước khi mở thêm hồ sơ.
- So bài trước/sau với điều kiện cố định và biến thể chưa gặp: tỷ lệ phản ứng đúng trên cơ hội hợp lệ, kết quả mục tiêu, sát thương nhận và cách dùng tài nguyên. Báo số gốc, không kết luận từ DPS hoặc số lần bấm né.
- So XP/phút thực tế giữa các mode và giữa chơi mới/lặp; bản thử nên khiến trận đủ thử thách có tiến triển đáng kể hơn farm màn cũ. Mức mục tiêu ban đầu: màn đã quá yếu cho 0, màn thấp hai mức/lặp nhiều chỉ cỡ 1% ngân sách trước chia đóng góp.
- Kiểm tra tướng khởi đầu, tướng đánh xa và tướng triệu hồi; đội một/hai tướng; trang bị thấp/cao. Tướng mới có đường luyện phù hợp, không bị frontier tài khoản khóa đường.
- Đọc được mục tiêu và tín hiệu trên desktop; so P95 thời gian khung hình/FPS cùng máy và tình huống với baseline. Giữ mục tiêu 60 FPS; ghi máy, độ phân giải, cảnh tụt và kết quả thật.

**Dừng mở rộng nếu:** người chơi kéo dài trận để kiếm sự kiện, né nội dung mới vì mất lợi ích, đổi tướng chỉ để nhận ké, không hiểu vì sao điểm bằng 0, hoặc hoàn thành hồ sơ mà không thay đổi cách chơi. Sửa quy tắc/bố trí tại bản mẫu trước khi tăng số nhân vật và phần thưởng.

## 11. Trạng thái bàn giao kế hoạch

- Đã làm trong lượt lập kế hoạch: đối chiếu module tiến triển, đội hình, tổng kết, Training, combat defense, truyện/Tinh Anh và save; viết kế hoạch này.
- Chưa làm: thêm code thông thạo/nhiệm vụ, chọn ngưỡng cân bằng cuối, chạy playtest hoặc xác nhận tác dụng lên kỹ năng người chơi.
- Kết quả các lệnh kiểm tra repo được báo riêng khi bàn giao; chúng chỉ xác nhận tài liệu/build/test hiện hành, không xác nhận hệ thống dự kiến đã chạy.
