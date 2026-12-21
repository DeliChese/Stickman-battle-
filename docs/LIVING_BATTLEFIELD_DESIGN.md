# STICKMAN BATTLE — Thiết Kế "Chiến Trường Sống" (Living Battlefield) · Phase 0

> **Trạng thái.** Chủ dự án đã duyệt hướng Chiến Trường Sống ngày 2026-12-20. Phạm vi thử Phase 1 và tầm nhìn idle dưới đây là đề xuất để thảo luận. Phase 1 chưa được triển khai. Khi một phần chạy được trong game, đồng bộ phần đó sang `GAME_DESIGN_DOC.md`, `docs/GAME_ARCHITECTURE_SPEC.md` và `SYSTEM_MAP_FOR_AI.md` theo `lore-and-docs`.
> Mọi con số trong tài liệu này là **giá trị khởi điểm** để `balance-and-audit` thẩm định, không phải số cuối.
> Lưu ý trung thực: chẩn đoán dưới đây dựa trên đọc tài liệu + code, **chưa có playtest thủ công**.

---

## 1. Vấn Đề Cần Giải

Vòng lặp hiện tại: `vào ải → diệt quái → Boss → Souls → gacha/mua tướng → đồ → vào ải`.

| # | Triệu chứng | Bằng chứng trong repo |
|---|---|---|
| 1 | Mục tiêu Chiến Dịch lặp lại | 25 tướng, 8 map / 135 ải, 16 thực thể Bestiary. Địa hình và đội hình địch thay đổi, nhưng mục tiêu qua ải vẫn dựa vào hạ địch. |
| 2 | Thiên tai là debuff thụ động | `naturalHazards.ts`: 1 vùng/`12s`, chỉ áp debuff lên **người chơi** (`-2% HP/s`, `-20%` tốc…). Không có tương tác, không có phần thưởng khi khai thác. |
| 3 | Tướng không "nói chuyện" với môi trường | `src/data/heroes/*.json` có `archetype` ("Lôi Pháp", "Thần Long Lửa", "Độc Tiễn"…) nhưng **không có tag nguyên tố nào** ở runtime. Chỉ có timer rời rạc: `burnTimer`, `poisonTimer`, `electrifiedTimer`, `slowTimer` (`engineTypes.ts`). |
| 4 | Địa hình/vật thể nổ tách rời combat | `stageTerrain.ts`: `ExplosiveProp`, `DestructiblePillar` có `effectKind` (`thunder_chain`, `molten_pool`…) nhưng chỉ là hiệu ứng độc lập, không phản ứng với đòn đánh có nguyên tố. |
| 5 | Tiến trình sưu tập dễ lấn át lựa chọn chiến thuật | 25 tướng, 52 trang bị và 15 ngọc tạo nhiều hướng lên sức mạnh. Phản Đòn, né và Style đã thưởng kỹ năng tay. Chiến Trường Sống bổ sung quyết định về vị trí và thời điểm ra đòn. |
| 6 | Cốt truyện đứng yên | Chiến Dịch có **8 map / 135 ải** (`75` + `3×20`, Map 6–8 đã chơi được qua `activateExpansionStage`) nhưng cốt truyện chưa kể theo từng vùng; Boss Expedition Raiden-X / Eclipse Sovereign còn "tạm thời". |
| 7 | Hazard thân thiện-địch đã có nhưng chưa nguyên tố | `hazardManager.ts` (Map 6–8) đã có `TOXIC_TANK`, `COLLAPSING_PILLAR`, `LIGHTNING_PYLON` với `hitMask: ['player','enemy']` — nền sẵn cho Bề Mặt/Phản Ứng. |

> **Đính chính (2026-12-20):** bản nháp đầu và vài doc cũ ghi Map 6–8 là "khung cấu hình / chờ mở combat". Sai: cờ `combatEnabled: false` trong `balanceRules.ts` không được code nào đọc; Map 6–8 đang chơi được. Các doc `AGENTS.md`, `GAME_DESIGN_DOC.md`, `GAME_ARCHITECTURE_SPEC.md`, `LORE_AND_WORLD.md` đã được sửa theo.

**Nợ kỹ thuật phải tôn trọng:** `src/game/engine.ts` ~`785 KB`. Mọi logic mới **bắt buộc** nằm ở `src/game/features/`, engine chỉ thêm điểm nối mỏng.

---

## 2. Ý Tưởng Trụ: "Chiến Trường Sống"

> **Môi trường là vũ khí dùng chung.** Thời tiết có thể để lại **Bề Mặt** trên sàn. Đòn đánh và vật thể trên map có thể kích **Phản Ứng**. Người chơi tận dụng địa hình và dụ quái vào đúng vị trí. Về sau, địch cũng có thể chủ động khai thác địa hình nếu tín hiệu báo trước đủ rõ.

Vì sao hợp 4 Core Pillars:
1. **Skill-based:** Phản ứng đòi hỏi định vị, đọc báo trước, canh nhịp. Không thể spam một nút.
2. **Zero-Reskin:** Nguyên tố là lớp *bổ sung*, không đổi bộ chiêu, không sinh tướng trùng.
3. **Readability:** Bề Mặt là decal dưới chân, mỗi loại có **hình dạng riêng** (không chỉ màu).
4. **Kiến trúc:** Một module `features/surfaceReactions.ts`, test độc lập bằng `node:test`.

### 2.1. Các Bề Mặt dự kiến

Phase 1 chỉ thử Vũng Nước. Các Bề Mặt khác là ý tưởng mở rộng.

| Bề Mặt | Nguồn sinh | Dấu hiệu nhìn | Tồn tại |
|---|---|---|---|
| **Vũng Nước** (Ướt) | Mưa Map 3, bình/hầm nước | Viền sóng gợn đồng tâm | `8s` |
| **Khí Độc** | `blight` Map 2, `TOXIC_TANK` | Bong bóng nổi lên, viền lượn | `6s` |
| **Xỉ Dầu** | Lò rèn Map 4 | Mặt bóng đen, viền vân nhớt | `8s` |
| **Gió Cuốn** | `sakura_updraft`, `headwind` | Vệt gió cong + lá bay | `4s` |

Giới hạn: tối đa `3` Bề Mặt cùng lúc; bề mặt mới đẩy bề mặt cũ nhất đi (chống rối màn hình & tụt FPS).

### 2.2. Nguyên Tố và Phản Ứng dự kiến

Phase 1 chỉ dùng Lôi và Dẫn Điện. Hỏa, Độc, Băng và Hư Vô là ứng viên cho các map sau.

| Phản Ứng | Điều kiện | Hiệu quả (khởi điểm) | Tên UI |
|---|---|---|---|
| **Dẫn Điện** | Đòn Lôi hoặc Lôi Trụ thử nghiệm kích Vũng Nước | Hồ quang đánh tối đa hai quái chạm sàn trong vũng ở Phase 1. Chi tiết ở mục 5. | *Dẫn Điện* |
| **Bùng Độc** | Đòn Hỏa chạm Khí Độc | Khí nổ, xóa bề mặt, AoE `0.8× ATK` + cháy `3s` | *Hỏa Bùng Độc Vụ* |
| **Biển Lửa** | Đòn Hỏa chạm Xỉ Dầu | Vùng cháy `4s`, DoT theo tick | *Biển Lửa Xỉ Dầu* |
| **Cuốn Tản** | Gió Cuốn chồng lên Khí Độc/Vũng | Đẩy bề mặt sang ngang, mở rộng `×1.5` diện tích nhưng giảm sát thương | *Phong Cuốn Tản* |

### 2.3. Luật An Toàn (không đàm phán)
- **Boss.** Phase 1 thử trên ải thường. Khi mở rộng, Boss vẫn miễn choáng, trói và kéo cứng. Giữ quy tắc làm chậm `25%` hoặc sát thương phụ, và dùng `bossMarkScale = 0.7` cho nổ dấu ấn/cộng dồn. Hệ số riêng của Phản Ứng lên Boss cần cân bằng trước khi đưa vào ải 15.
- **Tự trúng.** Sau các bước giảm sát thương hiện hành, sát thương Phản Ứng lên người chơi nhân `0.5×` và chặn ở `15% HP tối đa` mỗi lần. Điều này vẫn có thể hạ người chơi đang ít HP.
- **Tần suất.** Mỗi vũng ở Phase 1 chỉ kích một lần rồi tiêu hết. Cân nhắc hồi riêng theo mục tiêu khi map có nhiều Bề Mặt đồng thời.
- **Chế độ.** Phase 1 chỉ chạy trong hai ải Chiến Dịch Normal đã chọn. PvP LAN, Duel, Training và các chế độ khác nằm ngoài đợt thử.
- **Lưu trữ.** Trạng thái Phase 1 chỉ tồn tại trong lượt chơi. Các tính năng lưu dài hạn về sau cần kiểm tra tương thích save v2 và luồng tài khoản LAN trước khi chọn cách lưu.

### 2.4. Cách Người Chơi Tiếp Cận Nguyên Tố (tránh lệ thuộc tướng)
- **Tướng có sẵn nguyên tố (gợi ý, cần `balance-and-audit` duyệt):**
  - **Lôi:** `E` của Aether trong Phase 1. Moutte và Veldris là ứng viên về sau.
  - **Hỏa:** Zhiming (Thần Long Lửa), Huyiyang (Pháo Đỏ)
  - **Độc:** Denrai (Độc Tiễn), Futugo (Trượng Mầm)
  - Còn lại **không đổi bộ chiêu**; chỉ gắn nguyên tố cho *một* đòn đã có (thường là `E`), không thêm chiêu mới.
- **Lối dùng chung trong Phase 1.** Mọi tướng có thể đánh Lôi Trụ thử nghiệm để kích cùng một Vũng Nước. Kazetsu là ca kiểm chứng cho tướng khởi đầu.
- **Nhiễm Nguyên Tố (ý tưởng sau Phase 1).** Né xuyên (`Shift`) qua nguồn nguyên tố đã định danh để mang nguyên tố trong `5s` cho tối đa `3` đòn. Cần định nghĩa nguồn Lôi riêng để Vũng Nước thường không tự cấp năng lượng kích chính nó.
  - **Quyết định đã duyệt:** `Nhiễm Nguyên Tố` chỉ đạt `0.5×` hiệu quả so với tướng gốc nguyên tố (áp cho phần sát thương phản ứng). Lý do: tránh "meta bắt buộc". Cần test cân bằng khi triển khai.

### 2.5. Tích Hợp Hệ Thống Có Sẵn Sau Đợt Thử
- **Địa hình:** `ExplosiveProp` (`tesla_coil`, `fire_keg`…) trở thành *nguồn nguyên tố* khi trúng đòn đúng loại.
- **Thiên tai:** chuyển dần từ "debuff lên người chơi" → "sinh Bề Mặt + vẫn giữ debuff ở cường độ giảm" (cần audit để không đổi độ khó tổng).
- **Style Rank:** phản ứng đếm là **loại đòn mới** trong Stale Move Queue (4 đòn) — **không** thêm hệ số Souls riêng, tránh chồng buff `+25/50/100%`.
- **Bestiary:** thêm 1 Trait "Kháng/Yếu nguyên tố" theo từng quái (hiển thị chỉ sau chạm trán thật, Training Dummy **không** mở).

---

## 3. Ba Việc Khác Bạn Nêu (xếp vào Phase 2)

### 3.1. Ải Biến Thể — phá vòng lặp "diệt hết quái"
Dùng `triggerZoneSpawner.ts`. 4 mẫu mục tiêu thêm vào các ải Tinh Anh/giữa chương:
- **Giữ Đài:** đứng/bảo vệ trụ trong vùng `N` giây, thiên tai nhắm vào trụ.
- **Nạp Lôi Trụ** — chọn thứ tự để kích hoạt 3 trụ. Mỗi trụ có một đường kích hoạt bằng vật thể hoặc đòn thường, đủ cho tướng khởi đầu.
- **Thoát Bão:** vùng an toàn thu hẹp theo thời gian.
- **Truy Sát:** một quái mục tiêu chạy trốn qua thiên tai.
Mỗi mẫu có phần thưởng Souls/Cổ Vật khác nhau. Tối đa 1 mẫu mới/map ở lần đầu.

### 3.2. Kinh tế — bớt "mua chỉ số"
- Giữ hệ Chiêu Mộ, trang bị và nguyên liệu hiện có làm nền. Ưu tiên thử một Cổ Vật trong Hành Trình Đột Kích để đổi cách khai thác địa hình, ví dụ kéo dài cơ hội kích phản ứng với đánh đổi số mục tiêu. Đo giá trị của lựa chọn trước khi mở rộng kho đồ hoặc nguồn Souls/Ngọc Lục Bảo.
- Mọi thay đổi phải qua kiểm toán `balance-and-audit` (DPS/TTK/EHP, nguồn Souls).

### 3.3. Cốt truyện — thống nhất với Kỷ Nguyên Nhật Thực
- Giả thuyết lore: **Vết Nứt Hư Không làm "nguyên khí" bốn phương rối loạn** → thiên nhiên thành vũ khí. Mỗi Ma Tướng là một cực: Raiden-X (Lôi), Ignis Titan (Hỏa), Vexa (Độc/Huyết), Eclipse Sovereign (Hư Vô).
- Phải theo `narrative-and-voice`: Hán-Việt hiện đại, tên chiêu `2–5` từ, không lộ lore quái trước khi gặp (`BestiaryOverlay`).
- Dùng Map 6–8 để **kể** (Pháo Đài Băng, Thung Lũng Tro, Điện Thờ Hư Vô) thay vì chỉ thêm ải.

---

## 4. Đồ Họa — "Mực & Bóng Đổ" (giữ nguyên stickman)

**Mục tiêu.** Giữ silhouette stickman rõ giữa hậu cảnh mực và bóng đổ. Phase 1 chỉ cần decal và hiệu ứng Dẫn Điện. Hậu cảnh mới thuộc đợt mỹ thuật sau khi lát cắt đã qua playtest.

| Lớp | Việc làm | Giới hạn |
|---|---|---|
| Xa | Núi/tháp kiểu mực loang, sương | Vẽ 1 lần ra offscreen canvas, chỉ dịch parallax |
| Giữa | Cây/cột/đá silhouette đậm | Giảm bão hòa, không viền sáng |
| Gần | Cành, khói, mưa cạnh màn hình | Alpha ≤ `0.35`, **không** chắn dải giao chiến |
| Sàn | Decal Bề Mặt (mục 2.1) | Mỗi loại hình dạng riêng; đọc được ở thang xám |

- Sửa vào `src/game/render/arenaParallax.ts` (đã `~44 KB`: tách file nếu thêm lớp).
- Hạt thời tiết (mưa, lá, tro) dùng **object pool**, trần `150` hạt.
- Tín hiệu combat (`✦` Vàng, `⚠` Đỏ) luôn sáng hơn hậu cảnh và decal. Theo `docs/ART_DIRECTION.md`: ép nền xuống khi tranh thông tin.
- Ngân sách: giữ `60 FPS` (bước mô phỏng `1/60s`) — đo trước/sau trên Map 3.

---

## 5. Lộ Trình & Tiêu Chí Nghiệm Thu

### Phase 1 — Lát Cắt Dọc trên **Map 3 (Đỉnh Lôi Đài Cổ)**
**Thử ở ải 2 và 4 Chiến Dịch Normal.** Ải 2 có một địch cận chiến và một địch đánh xa để học cách chọn mục tiêu. Ải 4 có ba địch, gồm Khiên Thép và Pháp Sư, để thử xem người chơi có tự đổi vị trí và nhịp kích hoạt. Map đã có Cuộn Lôi Điện (`tesla_coil`), hiệu ứng `thunder_chain` và nền bão điện. Thiên tai runtime hiện chọn debuff ngẫu nhiên sau `12s` và chưa sinh nước. Đợt thử đặt cơ hội đầu trận để người chơi gặp được cơ chế kể cả khi qua ải nhanh.

1. **Một cơ hội rõ mỗi lượt.** Mưa tụ tại một đoạn sàn dễ tới, báo trước bằng viền gợn sóng rồi tạo một Vũng Nước trong `8s`. Dùng cùng vị trí ở mỗi lượt thử của một ải. Quái bay và mục tiêu đứng trên bệ phía trên nằm ngoài vùng chạm sàn. Ưu tiên cân thời điểm để cơ hội kết thúc trước thiên tai thường đầu tiên, giữ chu kỳ thiên tai hiện hành để có baseline so sánh.
2. **Hai cách châm điện.** Aether dùng tia `E` đã có. Kazetsu hay bất kỳ tướng nào có thể dùng đòn đánh trực tiếp lên một Lôi Trụ đặt liền vũng. Lôi Trụ thử dùng hình dáng Cuộn Lôi Điện, có vệt nối báo trước và chỉ kích vũng qua một đường sát thương. Các vật nổ thông thường vẫn dùng hành vi riêng. Nếu bỏ lỡ, người chơi vẫn qua ải bằng cách hạ quái như thường.
3. **Một quyết định có đánh đổi.** Kích sớm để hạ một mục tiêu hoặc đợi cho hai quái vào vũng và tự rời vùng nguy hiểm. Dẫn Điện tiêu vũng, trúng tối đa hai quái đang chạm sàn theo thứ tự gần tâm vũng, hòa thì theo ID. Aether bắt đầu ở `0.6× ATK` cho mỗi quái. Lôi Trụ dùng sát thương riêng theo ải để hiệu quả của lối dùng chung ít lệ thuộc trang bị. Phản Ứng qua luồng sát thương hiện có, bỏ chí mạng, proc dây chuyền, choáng cứng và cộng Style riêng trong đợt thử. Chặn sát thương lên người chơi theo mục 2.3.
4. **Giới hạn triển khai.** Module `src/game/features/surfaceReactions.ts` sở hữu vòng đời và chọn mục tiêu. Engine nối sự kiện, sát thương và render. Decal và hồ quang giữ tín hiệu Phản Đòn `✦` và Không Thể Chặn `⚠` dễ đọc. Raiden-X, Hardcore, Nhiễm Nguyên Tố, mỹ thuật nền, save, kinh tế và lớp idle thuộc các quyết định sau đợt thử.

**Cổng playtest đề xuất.** Dùng 5 người, mỗi người thử cả hai ải với cả Aether và Kazetsu. Với mỗi tướng, chơi một lượt bản hiện hành và một lượt bật tính năng. Giữ nguyên seed, trang bị và cấp tướng trong từng cặp so sánh. Luân phiên tướng chơi trước để giảm hiệu ứng học. Ghi đủ ba quan sát trước khi mở rộng:

- Ít nhất `4/5` người giải thích được vì sao hồ quang trúng quái, ít nhất `3/5` chủ động tái tạo ở ải 4 bằng Kazetsu mà không được chỉ lại. Đếm lần người chơi tự canh thời điểm, không đếm kích hoạt tình cờ. Đây là tín hiệu sàng lọc từ mẫu nhỏ.
- So thời gian hạ quái (TTK), sát thương người chơi nhận, số quái trúng mỗi lần và số lượt thắng mà không kích phản ứng với baseline. Giữ cùng tướng và trang bị khi đánh giá ảnh hưởng của cơ chế. Nếu phản ứng thành cách thắng hiển nhiên hoặc đường Lôi Trụ khó tới dưới áp lực, chỉnh bố trí và sức mạnh ngay trên hai ải.
- Dễ phân biệt vũng chờ kích với vùng nguy hiểm trên màn hình desktop, kể cả ở thang xám. Đo FPS và thời gian khung hình P95 cả bản baseline và bản thử trên cùng máy. Lấy `60 FPS` làm mục tiêu, ghi rõ máy, độ phân giải và tình huống tụt khung hình.

**Cổng kỹ thuật.** Test vòng đời và reset khi chơi lại/đổi mode, kích một lần kể cả tia `E` nhiều tick, chọn mục tiêu trên sàn, trần tự trúng, chia bước `dt` và cờ cho đúng hai ải Normal. Sau khi triển khai, đồng bộ tài liệu runtime theo `lore-and-docs` rồi chạy `npm run check:docs`, `npm test` và `npm run build`.

### Phase 2 — Mở Rộng
Chọn một nhánh sau playtest. Nếu người chơi thích thay đổi cách đánh, thử một ải biến thể ngay ở Map 3 rồi chọn Map 2 hoặc Map 4 làm map tiếp theo. Nếu người chơi đã thích địa hình nhưng ít đổi tướng, thử một hành động hỗ trợ của đúng một đồng đội PvE hoặc một lựa chọn Cổ Vật trong Hành Trình Đột Kích. Dùng cùng một logic chuẩn bị và kết thúc để so sánh với lát cắt đầu tiên trước khi tăng số cơ chế.

### Phase 3 — Mở Rộng Nguyên Tố Cho Map 6–8
Map 6–8 đã chơi được. Map 6 có `TOXIC_TANK`, Map 8 có `LIGHTNING_PYLON` và Map 7 có `COLLAPSING_PILLAR` để khảo sát các bài toán khác nhau. Ưu tiên cơ chế thay đổi cách đánh trên từng map và chỉ bổ sung Băng/Hư Vô khi chúng mở ra lựa chọn mới. Co-op PvE LAN hai người là hướng nghiên cứu xa, cần vai trò phối hợp đã chơi vui trong PvE đơn và đánh giá đồng bộ mạng riêng.

---

## 6. Rủi Ro & Cờ Đỏ Cần Theo Dõi

| Rủi ro | Hệ quả | Giảm thiểu |
|---|---|---|
| Rối màn hình (bề mặt + VFX tướng + thiên tai) | Khó đọc tín hiệu nguy hiểm | Một vũng ở Phase 1, decal alpha thấp, test thang xám |
| Phản ứng thành "meta bắt buộc" | Power creep, tướng người chơi yêu thích bị bỏ rơi | Lối Lôi Trụ cho mọi tướng, đo TTK và khả năng qua ải theo cách cũ |
| Phình `engine.ts` | Nợ kỹ thuật | Điểm nối mỏng, mọi logic ở `features/` |
| Quái bị phản ứng quá mạnh làm giảm thử thách | Độ khó biến mất | Hệ số quái/Boss riêng, Hardcore giữ `+35%` |
| Đổi thiên tai lệch cân bằng Map 2–5 | Sốc độ khó | Cờ tính năng, bật từng map, so sánh clear-rate |
| Ôm đồm Co-op sớm | Hồi quy LAN PvP | Đẩy sang Phase 3 |

## 7. Phân Công Phòng Ban
`game-director` (phạm vi) → `balance-and-audit` (sát thương, TTK) → `add-feature` (`surfaceReactions.ts`) → `visual-art` + `advanced-vfx` (decal, hồ quang) → `narrative-and-voice` (tín hiệu ngắn) → `qa-tester` (test mục 5) → `lore-and-docs` (đồng bộ tài liệu runtime).

## 8. Tầm Nhìn Dài Hạn — Tướng quen, vùng đất có thay đổi

**Định vị đề xuất.** Stickman Battle hiện là action 2D điều khiển một tướng. Nếu phát triển idle, giữ chiến đấu trực tiếp ở tuyến đầu và dùng thời gian vắng mặt để tướng làm việc chuẩn bị có mục tiêu. Người chơi trở lại để xem quyết định của mình đã mở ra cách đánh nào và tự thực hiện phần quan trọng.

Các mô tả chính thức đã cho thấy phần nền có nhiều tiền lệ. *Stickman Legends* quảng bá đánh action, nhiều tướng để thu thập, vật phẩm và nâng cấp. *Stickman vs Monster* đã có đánh tự động, thưởng offline, Chiêu Mộ, chọn đội và combo. Vì vậy thêm đội hình hay thêm nguyên tố chỉ là nguyên liệu. Giả thuyết cần kiểm chứng là **chọn đồng đội vì họ có thể thay đổi một địa điểm cụ thể, rồi tự biến thay đổi đó thành chiến thuật trong trận**. [Stickman Legends trên Google Play](https://play.google.com/store/apps/details?id=com.zitga.ninja.stickman.legends.shadow.wars), [Stickman vs Monster trên Google Play](https://play.google.com/store/apps/details?id=com.stickman.monster.epic.stickman.war.shadow.idle.game).

| Người chơi muốn | Quyết định có thể tạo gắn bó |
|---|---|
| **Có tướng ruột** | Vai trò ngoài trận lấy từ năng lực và xuất thân đã có. Nhật ký vùng ghi vài lần người chơi thực sự dựa vào tướng đó, rồi cho một lời thoại ngắn gắn với kết quả. Ưu tiên một tướng quen xuất hiện đúng lúc hơn một thanh thân mật cộng ATK. |
| **Tư duy phối hợp** | Một người chuẩn bị địa hình, người còn lại quyết định lúc khai thác. Cùng nhiệm vụ có hai đánh đổi dễ hiểu, ví dụ tạo đường dụ quái dưới thấp hoặc mở lối né lên cao. Tướng hạng thấp có thể giải đúng việc. |
| **Muốn quay lại** | Để lại một kết quả có thể thấy ở lượt tới, ví dụ Lôi Trụ đã được dựng lại hoặc một lối dẫn đã được khơi. Nhật ký cho biết ai làm gì và ở đâu. Một vùng đáng quay lại khi cách đi qua nó thay đổi. |

### Ví dụ về vòng lặp idle trên Map 3

1. **Chọn việc trước khi rời game.** Người chơi giữ Kazetsu đánh chính và giao Aodawa từ phe Sơn Lâm một trong hai việc thử nghiệm. Gia cố lối thấp để gom địch cạnh Lôi Trụ, hoặc mở lối cao để tránh ép sân nhưng mất vị trí gom địch thuận lợi. Vai trò này dựa trên xuất thân trấn giữ đường núi của Aodawa trong [Lore & World](LORE_AND_WORLD.md).
2. **Nhận kết quả cụ thể.** Báo cáo chỉ ra tuyến đường nào đã đổi và tướng nào đã làm. Đợt thử chỉ cần một nhiệm vụ một lần cho lượt sau, thời lượng hữu hạn và tối đa một kết quả chờ nhận. Mở lại game muộn vẫn nhận được. Người đang chơi có thể chuẩn bị tương đương ngay qua một việc ngắn, cùng giá trị chiến thuật.
3. **Tự giải trận.** Kazetsu dùng lối thấp để nhử địch rồi đánh Lôi Trụ, hoặc dùng lối cao để áp sát Pháp Sư. Người chơi có thể vào trận với bố trí gốc. Tiến độ Chiến Dịch, Boss, Bestiary và thành tích Style vẫn do trận thực tế quyết định. Bản thử idle trả thay đổi địa hình cho lượt tới, tránh cộng sản lượng Souls, Ngọc Lục Bảo hoặc lượt quay vào nền kinh tế.

**Mức đầu tư theo bằng chứng.** Trước hết thử bố trí A/B bằng mock hoặc seed trên cùng một ải. Chỉ thêm nhiệm vụ chạy theo thời gian nếu người chơi hiểu báo cáo, chọn hai hướng vì những lý do khác nhau và chủ động dùng kết quả khi vào trận. Một lần quay lại để thử phương án còn lại và một lần chọn lại tướng vì vai trò cụ thể có giá trị kiểm chứng hơn số lượt thu thưởng. Khi bản thử có lưu, nghiệm thu việc nhận một lần qua reload và khả năng mở save cũ. Nếu chỉ số này không xuất hiện, tiếp tục phát triển Chiến Trường Sống trong action PvE và giữ idle ở mức ý tưởng.

**Có thể đi xa đến đâu.** Một vài vùng có quan hệ với tướng, tuyến đường thay đổi và thử thách tự chọn đã đủ dựng một chiến dịch chiến thuật chơi lại được trên nền 8 map hiện có. Khi mỗi vùng tạo được cách phối hợp riêng, có thể cho người chơi chia sẻ seed và phương án vượt ải trước khi đầu tư co-op LAN. Nếu chọn idle làm lối chơi chính, studio cần một nguyên mẫu riêng để chứng minh phần xếp đội và ra lệnh đủ hấp dẫn khi thiếu nhịp phản đòn/né trực tiếp. Quyết định đó ảnh hưởng đến AI, nhịp tiến trình và thiết kế Boss, nên nằm ngoài phạm vi thử Map 3.
