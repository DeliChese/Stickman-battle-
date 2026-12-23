# Dự kiến — Chiến dịch 8 map, đội 2 tướng và Xu Vàng

> Đặc tả thiết kế từ trao đổi với chủ dự án. **Đã triển khai đầy đủ mốc 1–5 gồm 8 map, Xu Vàng, seed, cửa khóa, checkpoint, đội hình chơi đơn, 5 quái mới (21 thực thể Bestiary), vòng xoáy sinh quái hữu hạn, động đất làm choáng và hiệu ứng nhẹ chuyển tướng**; trạng thái chi tiết ở mục 6. Các ghi chú playtest thủ công được báo rõ ở cuối mục 6.

## 1. Quyết định đã chốt

### Chiến dịch và sinh màn

- Map 6–8 trở thành các map chính tiếp nối map 1–5.
- Map 1–5 giữ 15 ải/map; map 6–8 giữ 20 ải/map.
- Cơ chế chia khu bằng cửa khóa chỉ bắt đầu từ map 6.
- Seed ngẫu nhiên quyết định sự xuất hiện của cơ chế; không bắt buộc mọi ải đều có cửa khóa.
- Trong một ải, người chơi hạ quái giữ chìa, lấy chìa và mở cửa sang khu tiếp theo ngay trong màn đó. Có thể có nhiều khu nối tiếp.
- Quái giữ chìa chắc chắn làm rơi chìa.
- Khi thất bại, tiếp tục từ cổng checkpoint đã mở gần nhất.
- Checkpoint lưu trạng thái cả hai tướng. Mở cổng không hồi sinh tướng đã chết.
- Khi cả đội thất bại, khôi phục đúng trạng thái sống/chết cùng HP và năng lượng đã lưu của từng tướng tại checkpoint.
- Bỏ hoàn toàn đề xuất lật màn hình, đảo điều khiển hoặc chiến đấu trên trần. Map 8 tiếp tục hoạt động bình thường.

### Vòng xoáy sinh quái

- Vòng xoáy có chức năng sinh quái; không đảo trọng lực.
- Xuất hiện, sinh quái rồi biến mất; người chơi không phá được vòng xoáy.
- Có thể xuất hiện trong cả màn thường, không giới hạn ở màn Boss.
- Chủ dự án từng nêu phạm vi “các map có Boss”. Không tự diễn giải thành chỉ map 8 hoặc chỉ màn Boss; các map chiến dịch hiện đều có Boss cuối.

### Quái và thiên tai

- Bổ sung quái có đòn sốc sát thương, chí mạng, đóng băng, làm chậm và biến hình.
- Đòn chí mạng nguy hiểm có tín hiệu báo trước để đọc và né; không chọn thiết kế chí mạng bất ngờ theo xác suất.
- Quái mới có hình nhận diện và thông tin trong Sổ Tay Kẻ Địch.
- Có thiên tai động đất. Runtime đã có động đất ở map 4 và 7; cần đánh giá và phát triển từ hệ thống đó.
- Giữ luật miễn khống chế cứng của Boss và quy tắc Training Dummy không mở Bestiary.

### Đội 2 tướng và preset

- Giảm đề xuất đội 3 tướng xuống tối đa **2 tướng**.
- Có preset đội hình, cho phép chuyển linh hoạt giữa các tướng trong trận với thời gian hồi chuyển.
- Một tướng được điều khiển tại một thời điểm; không tự thêm đồng đội AI trên sân.
- Áp dụng khi đánh map và các chế độ chơi đơn khác.
- **Không áp dụng trong PvP hoặc Co-op, bao gồm Co-op LAN.** Không chỉ kiểm tra tên chế độ: phiên Co-op sử dụng nền chiến dịch cũng phải tắt chuyển tướng.
- Một tướng chết thì tự chuyển sang tướng còn sống; cả đội chết mới thất bại.
- Chiêu đã đặt trên sân tiếp tục tồn tại khi chủ sở hữu chuyển ra dự bị.

### Xu Vàng

- Xu Vàng thay thế cách thể hiện tiền tệ Souls, không tạo thêm một loại tiền song song.
- Giữ tỷ lệ 1:1, giá, thưởng, số dư, xác suất và tiến độ kinh tế hiện có.
- Có hình đồng xu dùng trong các nơi thể hiện tiền tệ.
- Không thay máy móc các từ chỉ linh hồn trong cốt truyện hoặc tên kỹ năng.
- Save cũ và dữ liệu tài khoản LAN phải tiếp tục đọc được số dư cũ.

## 2. Checkpoint

Chủ dự án yêu cầu: phục hồi như lúc mở cổng, cộng thêm 20%; nếu tài nguyên hiện tại trên 80% thì giữ nguyên.

Công thức đã được chủ dự án xác nhận ngày 2026-12-23:

- Xét độc lập HP và năng lượng của từng tướng.
- Khi mở cổng: tài nguyên đang ở mức ≤80% được cộng 20% mức tối đa, giới hạn ở mức tối đa; mức >80% giữ nguyên.
- Ví dụ: HP 75% → 95%, năng lượng 90% → 90%.
- Chụp trạng thái sau phần hồi một lần. Thất bại phục hồi ảnh chụp, không cộng lặp phần thưởng hồi qua mỗi lần chết.

**Đã được xác nhận riêng:** lưu cả hai tướng, không hồi sinh tướng đã chết khi mở cổng mới. Khi tải lại checkpoint, phục hồi tình trạng sống/chết cùng HP và năng lượng của mỗi người theo ảnh chụp tại mốc đó. Tướng chết sau checkpoint có thể sống lại khi tải đúng ảnh chụp mà ở đó họ còn sống; đây không phải phần thưởng hồi sinh khi mở cổng.

## 3. Đề xuất cơ chế để chơi thử

Các thông số và hành vi dưới đây là đề xuất kỹ thuật/thiết kế, chưa phải cam kết cân bằng cuối.

### Cửa khóa và seed

- Sinh một seed khi bắt đầu lượt mới, dùng lại seed khi hồi sinh tại checkpoint.
- Seed tạo bố cục hợp lệ và lựa chọn cơ chế, không dùng may rủi để quyết định có rơi chìa hay không.
- Đánh dấu quái giữ chìa và cửa tương ứng rõ ràng.
- Chìa rơi ra ngoài vùng tiếp cận phải được đưa về điểm an toàn cùng khu.
- Cửa khóa chặn cả đi bộ, lướt và dịch chuyển; không sinh quái giữ chìa ở phía không thể tiếp cận.
- Không cho kẻ địch hoặc đạn gây sát thương trong lúc tải lại checkpoint.
- Khi mở lại cùng một cổng hoặc đứng qua lại, không hồi thêm và không ghi đè checkpoint liên tục.
- Khu đã hoàn thành và phần thưởng đã nhận cần được đánh dấu để tránh nhân thưởng qua hồi sinh.

### Đội hình

- Preset chỉ chứa tướng đã sở hữu, không trùng ID. Người chỉ có một tướng vẫn chơi được.
- Giữ HP, năng lượng, hồi chiêu, trạng thái và cơ chế tài nguyên riêng của từng tướng.
- Hồi chiêu tiếp tục chạy khi dự bị; không tự hồi HP hoặc năng lượng do dự bị.
- Đề xuất thời gian hồi chuyển dùng chung ban đầu là 2 giây; chỉnh sau chơi thử.
- Đề xuất phím 1/2 chọn trực tiếp hai ô; cần rà xung đột phím trước khi chốt.
- Không dùng chuyển tướng để làm mới chiêu, xóa trạng thái xấu hoặc nhận bất tử vô hạn.
- Phải phân biệt chuyển tự nguyện với tự chuyển khi chết.
- Chiêu còn trên sân giữ chủ sở hữu, chỉ số sát thương và nguồn ghi nhận; không biến thành chiêu của tướng vừa vào sân.
- Không xóa chiêu cũ khi chuyển tướng. Các giới hạn số thực thể và thời lượng của chính kỹ năng vẫn giữ nguyên.
- Kỹ năng gắn với bản thân, đang ngắm hoặc đang thi triển cần quy tắc hủy/chuyển rõ ràng; không mặc định mọi animation đều cho phép chuyển ngay.

### Vòng xoáy

- Có giai đoạn báo trước trước khi quái xuất hiện; không gây sát thương vô hình trong cùng khung hình sinh ra.
- Số đợt và số quái có giới hạn; không lặp sinh vô hạn làm chặn hoàn thành ải.
- Hoàn thành màn phải xét cả quái còn sống và đợt sinh đã được lên lịch.
- Không sinh quái bên kia cửa khóa hoặc chồng vào checkpoint vừa phục hồi.
- Quái do xoáy sinh ra không tự động giữ chìa chính nếu có thể làm màn phụ thuộc một sự kiện không chắc chắn.
- Dừng sự kiện khi thắng, rời màn hoặc tải lại checkpoint; không để callback cũ tiếp tục sinh quái.

### Quái mới — ý tưởng, chưa chốt hồ sơ

| Ý tưởng | Vai trò | Cửa đối phó |
| --- | --- | --- |
| Đao Phủ Phá Giáp | Đòn bổ sốc sát thương sau tích lực | Đọc báo đỏ, né rồi đánh vào thời gian hồi thế |
| Xạ Thủ Điểm Huyệt | Đòn chí mạng khi ngắm đủ lâu | Phá đường ngắm hoặc ngắt tích lực |
| Thợ Săn Băng | Tích dấu hàn, đủ dấu mới đóng băng ngắn | Né để dấu tan; có khoảng kháng đóng băng sau khi thoát |
| Kẻ Gài Bẫy | Đặt vùng làm chậm nhìn thấy được | Đổi đường hoặc phá bẫy |
| Kén Dị Thể | Dạng giáp chậm đổi thành dạng săn mồi khi phá giáp | Đánh vào điểm yếu dạng giáp; né cú vồ dạng săn mồi |

- Biến hình không tự hồi đầy HP hoặc làm mới phần thưởng hạ quái.
- Mỗi chủng mới cần silhouette, nhịp đánh và cách khắc chế riêng; không chỉ đổi màu quái hiện có.
- Sổ tay ghi nơi gặp, chỉ số nền, tín hiệu chiêu, hiệu ứng và thời lượng, mẹo đối phó; quái biến hình có thông tin cả hai dạng.

## 4. Điểm tích hợp đã kiểm tra lúc lập thiết kế

- `src/game/features/campaignMode.ts`: danh sách 5 map cổ điển và 15 ải/map.
- `src/config/balanceRules.ts`: cấu hình map 6–8, 20 ải/map và mở khóa tuần tự.
- `src/components/CampaignMapPage.tsx`: hai luồng chọn map cổ điển và map 6–8.
- `src/game/features/expansionAndExpeditionRuntime.ts`: khởi tạo và thưởng map 6–8.
- `src/game/features/triggerZoneSpawner.ts`: các khu sinh quái theo vị trí trên map rộng.
- `src/game/features/terrainGenerator.ts`: bộ sinh số theo seed, có thể tái sử dụng.
- `src/game/engine.ts`, `selectCharacter`: hiện đổi tướng ngoài lobby sẽ gọi `resetRun()`. Không tái sử dụng đường này để chuyển tướng giữa trận.
- `src/game/features/matchLifecycleRuntime.ts`: tạo player và reset controller, kỹ năng, thực thể phụ.
- `src/game/features/stepHeroControllersPhase.ts`: nhiều controller cập nhật theo tướng đang được chọn. Chỉ giữ hình/đạn khi đổi tướng chưa đủ để bảo đảm kỹ năng tiếp tục hoạt động.
- `src/game/features/arenaEnvironment.ts`: động đất map 4 và 7.
- `src/game/features/relicsAndSave.ts`: số dư `souls` và tiến độ map cũ. Đổi nhãn tiền không bắt buộc đổi khóa lưu nội bộ.

## 5. Thứ tự triển khai và nghiệm thu dự kiến

1. Thống nhất trải nghiệm chiến dịch 8 map và thay cách thể hiện tiền tệ bằng Xu Vàng, có hình ảnh; bảo toàn save cũ.
2. Xây module seed, cửa khóa và checkpoint; kiểm tra chìa chắc chắn, đường đi hợp lệ và chống nhận thưởng lặp.
3. Xây trạng thái đội 2 tướng, preset và chuyển tướng; kiểm tra nguồn kỹ năng còn trên sân và tắt tuyệt đối trong PvP/Co-op.
4. Tích hợp quái mới, Bestiary, vòng xoáy hữu hạn và phát triển thiên tai động đất.
5. Cân bằng qua trận chơi thực tế; không tự động tăng toàn bộ HP quái để bù việc người chơi có hai tướng.

Mỗi phần phải có test hành vi tương ứng trước khi ghép phần tiếp theo. Bản hoàn chỉnh cần chạy `npm run docs:sync-tables`, `npm run ai:index`, `npm run check:docs`, `npm run test:quiet` và `npm run build`, đồng thời báo rõ phần nào đã hoặc chưa playtest thủ công.

### Các ca nghiệm thu quan trọng

- Save cũ giữ nguyên tiền, tướng, trang bị và tiến độ map 6–8; không cấp lại thưởng lần đầu.
- Cùng seed và checkpoint khôi phục đúng khu; chìa không bị mất hoặc nằm sau cửa chưa mở.
- HP/năng lượng ở các mốc 0%, 79%, 80%, 81%, 100%; không hồi lặp bằng cách đi qua lại cổng hoặc chết nhiều lần.
- Đội một tướng và hai tướng; chuyển tự nguyện khi hồi chuyển chưa xong; một người chết; cả hai chết; tướng chết trước khi mở checkpoint.
- Đổi tướng khi còn đạn, triệu hồi, vùng sát thương, dấu ấn hoặc hiệu ứng khống chế; không mất chiêu, nhân sát thương hoặc gán sai chủ sở hữu.
- Co-op dùng nền chiến dịch, Co-op LAN và PvP đều không cho chuyển tướng.
- Vòng xoáy hết hạn đúng lúc; toàn bộ đợt quái hoàn tất; thoát màn giữa lúc báo sinh quái không để sót callback.
- Biến hình không tính là hạ hai quái, không làm rơi hai chìa, không nhân thưởng và không phá quy tắc Bestiary.
- Giữ miễn khống chế cứng của Boss; Training Dummy không mở Sổ Tay Kẻ Địch.

## 6. Tiến độ triển khai

### Mốc 1 — Chiến Dịch 8 map và Xu Vàng

- Màn chọn map cho vào các ải Map 6–8 đã mở; tổng tiến độ Thường/Hardcore tính đủ 135 ải từ hai nhánh save hiện có.
- `startCampaignStage` nhận ID của cả 8 map. Đánh lại, chết rồi chơi lại và ải tiếp theo dọn trận cũ, khởi tạo player/cooldown mới và đúng hệ thống map rộng. Màn tổng kết nối Map 5 → 6 → 7 → 8; HUD Map 6–8 hiển thị đúng số ải trên 20.
- `GoldAmount.tsx` cung cấp hình đồng xu dùng chung cho số dư, giá và phần thưởng trên UI; thông báo tiền tệ dùng Xu Vàng. Giữ trường `souls`, save v2, khóa cũ, payload LAN và số dư 1:1. Giá, thưởng, xác suất và quy tắc mở khóa không đổi.
- Test hồi quy: `tests/campaignGold.test.mjs`; kiểm tra lưu/tải tiến độ và số dư LAN SQLite được bổ sung vào `tests/playerAccounts.test.mjs`.
- Kiểm chứng tự động ngày 2026-12-23: `docs:sync-tables` và `ai:index` hoàn tất, `check:docs` đạt 196/196, `test:quiet` đạt 216 test/37 file, `build` thành công (Vite còn cảnh báo chunk lớn). Test Denrai cũ thất bại cả trên HEAD đã được cập nhật để chờ hết slow motion và kiểm tra đúng hướng của hai animation gục; không sửa runtime PvP.
- Chưa playtest thủ công bố cục desktop hoặc cảm giác chiến đấu của thay đổi này.

### Mốc 2 — Seed, cửa khóa và checkpoint chơi đơn

- Sửa phần bị sót ở thẻ Chiến Dịch trong `BattleHubOverlay`: dùng cùng `getCampaignStageCounts` với màn chọn map, cộng đúng tiến độ Map 6–8 và phân biệt độ khó đang chọn; không còn tổng 75 ải chính.
- `campaignJourney.ts` giữ seed, cửa/chìa, snapshot checkpoint và sổ thưởng trong lượt. `campaignJourneyRuntime.ts` nối vào sinh quái, vật lý, HUD, render và đánh lại; không thêm logic lớn vào engine.
- Mỗi lượt mới của Map 6–8 có seed mới, hoặc dùng seed nhập trong màn chọn map. Dùng lại seed khi thất bại. Có thể sinh 0–3 cửa theo các ranh giới khu hiện có; xác suất kỹ thuật ban đầu là 55% mỗi ranh giới, còn cần playtest. Quái giữ chìa có biểu tượng vàng; hạ quái luôn thả chìa xuống điểm an toàn trong khu. Đến gần để nhặt, mang chìa tới gần cửa để tự mở; không thêm phím điều khiển.
- Cửa khóa chặn di chuyển, lướt, đích ngắm/dịch chuyển và ngăn sinh khu phía sau khi chưa mở. HUD ghi cổng/chìa/checkpoint; cửa, chìa và quái giữ chìa có dấu hiệu trong chiến trường.
- Mở cổng hồi đúng công thức mục 2 một lần rồi lưu snapshot. Bấm thử lại sau khi thất bại trở về cổng gần nhất; nếu chưa mở cổng thì trở về đầu ải cùng seed. HP, năng lượng và hồi chiêu cơ bản/E/Q/né khôi phục từ snapshot. Đi qua lại hoặc chết nhiều lần không cộng hồi tiếp.
- Snapshot hỗ trợ tối đa hai tướng và giữ trạng thái chết. Mốc 3 đã nối dự bị vào cùng snapshot. Snapshot còn giữ các khu đã kích hoạt và quái còn sống với chỉ số cuối, gồm liên kết quái triệu hồi/chủ sở hữu. Quái đã chết trước checkpoint không sinh lại. Sổ thưởng giữ qua thử lại, nên hạ lại quái sau checkpoint không cộng lặp tiền, Bestiary hoặc thưởng hạ quái.
- Tải lại checkpoint dọn thực thể/đạn/kỹ năng và callback cũ qua vòng đời trận, chặn sát thương trong lúc phục hồi; có 1 giây bảo vệ lúc trở lại. Trạng thái này nằm trong lượt đang mở, **chưa lưu để tiếp tục sau khi đóng/tải lại trang**; save v2 và LAN SQLite giữ nguyên schema.
- Cửa/checkpoint mới **chưa áp dụng trong Co-op/LAN hoặc PvP**; những phiên đó giữ luồng mạng/hồi sinh hiện có, tránh tạo cửa khác nhau giữa hai máy. Chưa có đồng bộ mạng cho cửa/checkpoint.
- Test: `tests/campaignJourney.test.mjs` và test thẻ chế độ trong `tests/campaignGold.test.mjs`. Chưa playtest thủ công bố cục hoặc cảm giác vượt cửa trên desktop.
- Kiểm chứng tự động: `docs:sync-tables` và `ai:index` hoàn tất; `check:docs` đạt 197/197; `test:quiet` đạt 228 test/38 file; `build` thành công (Vite còn cảnh báo chunk lớn).

### Mốc 3 — Đội hình chơi đơn

- Chọn tối đa hai tướng đã sở hữu tại **Kho Tướng / Trang Bị → Overlay Đội Hình 2 Tướng** (`PartyPresetOverlay.tsx`), hỗ trợ 4 bộ preset đặt tên riêng và tính **Tổng Sức Mạnh Đội Hình** (Tướng + Đồ & Ngọc + Chuyên Môn). Ô 1 ra sân trước. Ô 2 có thể để trống. Nếu chọn tướng dự bị làm đội trưởng thì hai ô đổi chỗ. Đội hình được giữ trong save v2 qua `selectedCharacter`, `partyReserve` tùy chọn và `partyPresets`/`activePartyPresetIndex`. Đổi trong trận không ghi đè đội trưởng.
- Chiến Dịch, Sinh Tồn, Boss Rush, Đột Kích và Luyện Tập dùng phím **1/2** hoặc bấm thanh dự bị. Hồi chuyển chung **2 giây** là thông số chơi thử. Không chuyển khi đang ngắm, ra đòn, đỡ, lướt, bị khống chế cứng hoặc trong hoạt cảnh. Đổi tự nguyện không cấp bất tử. Đối Kháng 1v1, PvP LAN và Co-op kể cả phiên dùng nền Chiến Dịch không có đội dự bị.
- Mỗi tướng có HP, năng lượng, khiên, bộ trang bị, trạng thái và hồi chiêu riêng. Hồi chiêu tiếp tục ở dự bị, không nhận hồi HP/NL thụ động. Đòn đã đặt, đạn, vùng, dấu và triệu hồi tiếp tục dưới chủ cũ. Không điều khiển hai tướng đồng thời. Khi tướng gục, tự chuyển ngay nếu còn người sống, kể cả đang hồi chuyển. Hết tướng mới thua.
- Checkpoint lưu tướng đang điều khiển trước, tiếp theo là dự bị. Cả hai áp dụng mục 2. Thử lại khôi phục HP, NL, sống/chết và bốn hồi chiêu đã quy định ở mốc 2. Hiệu ứng và thực thể chiến đấu tạm thời được dọn khi tải checkpoint.
- Map 6–8 có cảnh parallax riêng, dùng luồng số ngẫu nhiên tách theo map, ải và mục đích. Seed nhập lại tái hiện cảnh và cửa, độc lập seed địa hình Map 1–5. Mã seed để nhập lại hiện ở góc trái dưới HUD.
- HUD chung thu gọn thanh sinh lực, kỹ năng, nút tiện ích và cảnh báo. Tổng kết tách sát thương đã ghi nhận của từng tướng, biểu đồ kỹ năng gộp theo nhóm phím. Kiểm thử ở `tests/soloParty.test.mjs`, `tests/campaignJourney.test.mjs`, `tests/campaignGold.test.mjs`.

### Mốc 4 — Quái mới, Bestiary, vòng xoáy hữu hạn và động đất làm choáng

- Bổ sung 5 quái Tinh Nhuệ mới trong `src/data/enemies/advancedEnemies.json` và `meta.json` (tổng Bestiary `16 → 21`: `4` Thường, `12` Tinh Nhuệ, `5` Boss):
  - `armor_breaker` (`E-12` — Đao Phủ Phá Giáp): đòn bổ báo đỏ `0.64s`, không thể đỡ, xuyên giáp, hồi thế chậm `0.95s`.
  - `pressure_sniper` (`E-13` — Xạ Thủ Điểm Huyệt): chiếu tia ngắm báo trước `0.95s`, khóa hướng ở `0.30s` cuối rồi bắn chí mạng `1.85×` (không dựa vào RNG chí mạng); ngắt được khi đánh khựng.
  - `frost_hunter` (`E-14` — Thợ Săn Băng): tích Dấu Hàn (tự tan sau `4s`); đủ `3` dấu đóng băng `1.1s` rồi cấp `5s` kháng đóng băng.
  - `trap_setter` (`E-15` — Kẻ Gài Bẫy): đặt tối đa `2` bẫy thấy rõ trên sàn sau `0.55s` báo trước, tồn tại `9s`, làm chậm và rỉa máu; có thể nhảy né hoặc đánh vỡ bẫy.
  - `mutant_cocoon` (`E-16` — Kén Dị Thể): 2 dạng nhận diện rõ trong trận và Bestiary (`cocoon` giảm `25%` đòn nhẹ / nhận `+15%` đòn nặng; vỡ thế hoặc `≤55% HP` chuyển `predator` tốc độ `335`, giảm mạnh giáp, không hồi máu, không nhân thưởng hay tính 2 kill; checkpoint lưu đúng dạng).
- `src/game/features/spawnVortex.ts`: vòng xoáy sinh quái hữu hạn, không phá được, chạy bằng `dt` (không dùng `setTimeout`), báo trước `1.6s` không gây sát thương ngay lúc sinh. Áp dụng cho Chiến Dịch cả màn thường và màn Boss; ở Map 6–8 chỉ sinh trong khu trước cửa khóa và cách checkpoint tối thiểu `260px`; chặn thắng ải khi còn đợt sinh chờ; dọn sạch khi thắng/reset/tải checkpoint.
- `src/game/features/arenaEnvironment.ts`: phát triển thiên tai động đất ở Map 4 và Map 7 — báo trước `1.8s` kèm vết nứt và đá văng, gây choáng người chơi đang đứng đất (`1.05s`, tôn trọng `stunResistPct`) và quái thường (`1.25s`). Nhảy/né để tránh; Boss và quái miễn CC cứng giữ nguyên miễn choáng/hất tung (Boss chỉ nhận chậm).

### Mốc 5 — Cân bằng đội 2 tướng và hiệu ứng nhẹ chuyển tướng

- Giữ nguyên HP quái khi chơi đội 2 tướng chơi đơn — **không tự động tăng toàn bộ HP quái** để bù cho tướng dự bị.
- `src/game/features/soloParty.ts`: thêm hiệu ứng chuyển tướng gọn nhẹ gồm dư ảnh (afterimage) của tướng rời sân, nháy viền sáng ngắn, 2 vòng aura, 4 hạt ember và âm thanh lướt nhẹ khi đổi tự nguyện (`invincibleTimer` vẫn bằng `0`, giữ hồi chuyển `2s`); khi tự chuyển do tướng gục thì phát hiệu ứng vàng `TIẾP ỨNG!`.
- Kiểm thử tự động: `tests/milestone4And5.test.mjs` và mở rộng `tests/balanceUpdates.test.mjs`. Chưa playtest thủ công cảm giác chiến đấu/cân bằng trên trình duyệt desktop (cần người chơi thử kiểm tra nhịp động đất, bẫy và vòng xoáy thực tế).
- Kiểm chứng tự động ngày 2026-12-23: `docs:sync-tables` OK; `ai:index` hoàn tất; `check:docs` đạt 203/203; `test:quiet` đạt 250 test/40 file; `build` thành công (Vite còn cảnh báo chunk lớn).
