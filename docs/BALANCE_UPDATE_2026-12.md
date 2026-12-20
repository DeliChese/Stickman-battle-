# Void Tower, thiên tai và cân bằng — 2026-12

> **Lưu ý lịch sử (Historical Patch Snapshot):** Tài liệu này lưu lại delta của đợt cân bằng tháng 2026-12. Một số hạng mục sau đó đã tiếp tục được cập nhật ở các bản vá kế tiếp — cụ thể: **Ronin** đã được chuẩn hóa về Hạng **`S`** (`255 HP`, `31 ATK`, `22/15 Giáp/GP`, `damageMult 1.12`, mua thẳng `12,750 Souls`) và giao diện cảm ứng **`MobileAovControls.tsx`** đã bị gỡ trong đợt chuyển sang desktop-only web. Luôn đối chiếu số liệu hiện hành tại [`HERO_AND_GEAR_FULL_REFERENCE.md`](../HERO_AND_GEAR_FULL_REFERENCE.md), [`docs/HERO_ROSTER_REFERENCE.md`](HERO_ROSTER_REFERENCE.md) và [`docs/GAME_ARCHITECTURE_SPEC.md`](GAME_ARCHITECTURE_SPEC.md).

Các giá trị dưới đây là delta so với trạng thái workspace ngay trước bản vá. Workspace đã có nhiều thay đổi khác; danh sách file cuối trang chỉ liệt kê phạm vi bản vá này.

## Tháp Hư Không và đá che chắn

- `astral_void_spire`: sét đánh ở mọi ải, cứ **7 giây** một lần, báo trước **2 giây**. Đồng hồ dùng bước mô phỏng trước slow motion và dừng khi tạm dừng trận hoặc Chronos ngưng đọng thời gian.
- Sát thương là **3 × sát thương cơ bản đã làm tròn**, trước khi khiên hấp thụ:

| Mục tiêu | Công thức cơ bản | Sau buff |
|---|---|---|
| Người chơi | `round(clamp(maxHp × 0.24, 48, 115))` | 144–345 |
| Quái thường | `round(clamp(maxHp × 0.28, 95, 210))` | 285–630 |
| Boss | `round(clamp(maxHp × 0.14, 115, 240))` | 345–720 |

- Trúng sét gắn `revivalBlocked` ngay cả khi khiên hấp thụ hết sát thương. Né bằng bất tử hoặc có đá chắn tia sẽ tránh cả sát thương lẫn lời nguyền. Cờ không bị hồi máu hay tẩy debuff xóa; giữ qua các wave cùng theme và xóa khi đổi map hoặc tạo nhân vật cho trận mới. HUD hiện **CẤM HỒI SINH — HẾT MAP**. Mọi nguồn hồi sinh phải dùng `canRevive`/`reviveFighter`; code hiện có hồi sinh rơi vực, chưa có hồi sinh đồng đội hoặc vật phẩm cho người chơi. Các callback hồi máu dùng `healLivingFighter` để không làm sống lại người đã chết.
- Mỗi cánh đá chính: tối đa **6 → 8** tảng trong biên map cũ; khoảng hở gốc **78–126 → 48–80 px**. Đá tầng 2 chuyển từ mỗi **3** vị trí sang mỗi **2** vị trí. Số tảng thực tế phụ thuộc seed và biên map.
- Sét chạm đá: **nguyên → nứt → bị phá hủy**. Lần đầu đổi vết nứt/màu viền, giữ mặt đứng đầy đủ; lần thứ hai xóa tảng khỏi danh sách va chạm, bám mặt, tìm chỗ đáp, tìm chỗ hồi sinh và kiểm tra che chắn. Bệ bật và cầu nổ gắn trên đá bị xóa cùng đá. Không tự mọc lại trong một layout; lần dựng địa hình tiếp theo tạo layout mới theo vòng đời wave hiện hữu.
- Tia sét dừng ở đá che đầu tiên; vùng nổ vẫn kiểm tra đường che cho từng mục tiêu trước khi phá đá. Hình tia và vị trí nổ dùng cùng điểm chạm.

## Quái và AI

`features/pveBalance.ts` là cấu hình chung cho quái và Boss PvE ở cả năm map, gồm Campaign, Survival, Boss Rush và Expedition:

| Chỉ số | Hệ số thêm vào cân bằng hiện tại |
|---|---:|
| HP lúc spawn | ×1.25, làm tròn một lần |
| Sát thương cận chiến và hazard/đạn của quái | ×1.38 |
| Tốc chạy/bay | ×1.12 |
| Tốc hoạt ảnh đòn và nhịp hồi chiêu đặc biệt | ×1.265 |
| Tỷ lệ né lúc sinh quái | +5 điểm phần trăm |
| Kháng CC | 25% |
| Tần suất phản ứng đỡ/né đòn người chơi | ×1.30 |
| Ngắm đón hướng chạy | 0.18 giây, giới hạn điểm ngắm cách biên 75 px |

Kháng CC rút thời gian choáng, xiên/giữ và slow còn 75% bằng nhịp đếm thời gian; giảm sức mạnh slow 25% (ví dụ slow 40% còn 30%). Hất văng cận chiến nhân vận tốc 0.75; mọi trạng thái hit/knockback/thrown của quái còn thêm giảm vận tốc ngang theo `0.75^(10 × dt)`. Boss giữ miễn choáng/trói/hút cứng; sửa Kazetsu để Boss chỉ nhận slow thay vì bị ép vào xoáy. Dummy và duelist không nhận gói buff PvE.

AI ưu tiên rời vùng sét/phun lửa đã hiện cảnh báo trước khi tung chiêu, kiểm tra mép vực/lối chạy an toàn, đỡ khi người chơi hướng đòn về mình và phản ứng với mọi đòn nặng. Caster/Boss ngắm trước vị trí người chơi thay vì chỉ vị trí hiện tại. Giữ nguyên thời gian telegraph để còn cửa né.

Bot Duel: sát thương **×1.12**, tốc di chuyển **×1.10**, nhịp hồi E/né/đánh thường **×1.15**. Riêng đánh thường Kensei giữ nhịp tối thiểu **1.5 giây**. Bot chọn hướng né vào trong biên sân. Kensei bot dùng Q miễn năng lượng, miền **4.0 → 4.5 giây**, không cấp bất tử khi mở miền và giữ khóa thi triển **0.46 giây**. PvP LAN giữa người chơi không nhận các hệ số bot.

## Thiên tai từ Map 2

Giả định cho các số chưa được chỉ định: **mỗi 12 giây**, chọn đều một trong sáu loại, đặt vùng quanh vị trí hiện tại của người chơi với lệch ngang tối đa **120 px** (chặn trong 350–4650 px). Bán kính ngang **145 px**, dung sai cao **140 px**; vòng vàng và HUD báo trước **2 giây**, vùng hoạt động **3 giây**. Người chơi ra khỏi vùng hoặc khác cao độ có thể tránh hiệu ứng. Áp hiệu ứng một lần mỗi vùng, kéo dài **6 giây**:

| Loại | Hiệu ứng |
|---|---|
| Độc khí | Mất 2% max HP/giây, tổng tối đa 12% max HP/lần; có thể kết liễu |
| Cạn kiệt | Mất 8 năng lượng/giây, tổng 48; Mujinkafu mất thêm cùng lượng Mana Kiếm Khí |
| Ăn mòn | Giáp và giáp phép hiệu dụng ×0.75, gồm cả trang bị/buff |
| Gió ngược | Tốc di chuyển ×0.80 |
| Mệt mỏi | Tốc hoạt ảnh đánh ×0.80, đồng hồ hồi đánh thường chạy ×0.80 |
| Suy nhược | Hệ số sát thương người chơi ×0.80 |

Cùng loại làm mới về 6 giây, không nhân chồng; các loại khác nhau có đồng hồ riêng. `clear`/`setupForTheme` dọn vùng và debuff khi đổi map/reset round hoặc wave. Chỉ chạy trong PvE đang chơi; Training, Duel và PvP LAN không sinh thiên tai. Độc khí dùng DoT, không thay max HP hoặc phá dữ liệu chỉ số gốc. HUD có nhãn loại, số giảm và thời gian còn lại.

Trong Stage, tỷ lệ khựng do nhận đòn thường hoặc đòn nặng giảm 60% so với tỷ lệ cũ. Phá thế và đòn phản chuẩn vẫn giữ hiệu lực. Nhịp hồi đòn thường chạy nhanh hơn 20%. Hạ quái Stage và phần thưởng Souls từ qua ải tăng 10%. Vệ Binh Xỉ Lửa và Thủ Vệ Trọng Lực là các quái Stage có miễn khống chế cứng. Kết Liễu [X] dành cho Đấu Sĩ.

## Tướng

Huyiyang tăng 45% tầm nhìn trong Q, từ lúc căn lực đến hết loạt pháo. Denrai ẩn thân 2,4 giây, miễn sát thương và ghim, tăng 50% tốc chạy và 20% tầm nhìn. Bắn thường giữ ẩn thân, Q kết thúc ẩn thân ngay khi kích hoạt. Viên cuối của ổ đạn có sát thương cơ bản cao hơn 20% so với đạn thường. Chronos ngưng đọng thời gian 1,5 giây. Aodawa tăng chiều cao mỗi cột Q thêm 4 m, với đỉnh cao nhất 9 m. Trong PvP, hết HP hủy đòn đang thi triển và giữ tư thế nằm đến hiệp sau.

### Ronin: B → S+

| Chỉ số | Trước | Sau |
|---|---:|---:|
| HP | 255 | 280 |
| Base ATK | 35 | 38 |
| Giáp / Giáp phép | 28 / 16 | 32 / 20 |
| damageMult | 1.24 | 1.32 |
| attackSpeedMult | 0.98 | 1.04 |

Tự dùng metadata/UI S+ đã có: mục tiêu Power Lv.1 **478 → 542**, Lv.5 **840 → 1005**, hệ số tăng trưởng **1.16 → 1.98** trước đường cong riêng; chi phí ngọc nâng bốn cấp **[18,32,52,80] → [68,120,190,290]**. Giá mua thẳng **1800 Souls → không mua thẳng**; dùng Chiêu Mộ hoặc ghép **40 mảnh**. Xác suất theo tier dùng bảng S+ hiện hữu (full hero 0.45%, mảnh 2.8% cho toàn tier, không phải riêng Ronin). Quyền sở hữu/cấp đã lưu vẫn được công nhận; Kazetsu vẫn là tướng khởi đầu.

### Kensei Q

**CD 15.6 → 0 giây; năng lượng/HP cần trả → 0.** Giữ Kiếm Vực thay vì bỏ cơ chế: Q khi hết miền mở miền **4.5 giây**, hoạt ảnh **0.46 giây**; Đòn thường nối nhanh thành chuỗi ba nhát rồi nghỉ **1 giây**. Click/J và Q trong miền bỏ hồi đánh thường, tăng 25% tốc chạy và thêm 10% cơ hội choáng khi nhát đánh trúng. Không làm mới miền, không cộng Kiếm Khí lại và không cấp bất tử từ Q. Đỡ E và nhát kết miền vẫn hoạt động. Chỉ nhận Q khi qua khóa hành động; dùng một ô input buffer hiện có (TTL 0.16 giây), không gia hạn buffer mỗi frame khi chưa hết hồi đánh. HUD desktop/mobile hiển thị Q sẵn sàng và ký hiệu ∞ ở trạng thái mở miền.

### Futugo

| Chỉ số/cơ chế | Trước | Sau |
|---|---:|---:|
| HP / Base ATK | 207 / 24 | 230 / 27 |
| Giáp / Giáp phép | 5 / 15 | 8 / 18 |
| damageMult / attackSpeedMult | 1.04 / 0.99 | 1.12 / 1.06 |
| CD E / Q | 6.4 / 13.6s | 5.6 / 12s |
| Rating sức mạnh | 4/9 | 6/9 |
| Sát thương hạt | 82% ATK | 98% ATK |
| Bụi gai HP / thời gian | 80 / 4s | 110 / 5s |
| Mỗi đợt rễ Q | 70% ATK | 90% ATK |
| Nổ mỗi hạt | 38% ATK | 48% ATK |
| Slow đợt đầu / bán kính Q | 0.8s / 125px | 1.1s / 145px |

Ba đợt rễ cách nhau 0.3 giây, tối đa ba hạt; nổ hạt lên Boss tiếp tục nhân 0.7. Các hệ số sát thương kỹ năng nhân tiếp với damageMult và trang bị hiện hành.

### Kazetsu

Lốc gió **0.4 → 0.2s** choáng; refresh xoáy và choáng nhát giữa **0.5 → 0.25s**; choáng nhát cuối **1.0 → 0.5s**. Bot Duel nhát cuối **0.75 → 0.5s** trước giảm CC liên tiếp. Quái tiếp tục áp kháng CC chung sau các số này.

### Giải Khống, Thế Thân và Lôi Bộ

- Kensei, TFuneon và Chronos có 50% cơ hội kháng khựng. F thoát khống chế ngay và cho 2 giây miễn khống chế, giảm 50% sát thương nhận, hồi cơ bản 24 giây.
- TFuneon giảm 10% hồi chiêu và có 27 giáp / 18 giáp phép. Kazetsu còn 0,935× tốc đánh.
- ChinD né đòn hoặc chiêu đầu tiên khi bật Q và tạo 34 hoa. Đòn trúng tiếp theo gây sát thương và phá toàn bộ hoa. Takayo có ánh vàng và miễn gián đoạn trong 10 giây dạng Robot.
- Moutte dùng trang phục Lôi Vũ. E đi tối đa 24 m, phát nổ khi lao trúng địch, gây 435% ATK phép đã tính chí mạng và làm chậm 1,6 giây. Vệt điện tồn tại 2 giây và gây sát thương nhẹ mỗi 0,4 giây. Nhịp đầu gây 12% ATK phép, các nhịp sau tăng thêm 50% mức nhịp đầu. Q cho 3 giây từ lúc ghim để bắn. Sư Điểu trúng địch gây 460% ATK phép và làm chậm 2,2 giây. Hụt cửa sổ bắn chịu 50% hồi chiêu.
- Các đòn ném được kiểm tra bằng đường bay quét qua đầu. Chiến Dịch lưu kết quả Hardcore riêng và lấy tiến độ Normal để mở ải cho cả hai chế độ.

## File trong bản vá

| File | Thay đổi |
|---|---|
| `src/game/features/pveBalance.ts` (mới) | Cấu hình quái/bot, kháng slow, ngắm đón, chọn hướng né |
| `src/game/features/revivalRules.ts` (mới) | Cờ cấm hồi sinh, cổng hồi sinh, hồi máu chỉ cho người còn sống |
| `src/game/features/naturalHazards.ts` (mới) | Lịch/vùng thiên tai, hiệu ứng, hết hạn/reset |
| `src/game/features/voidTowerHazard.ts` | Chu kỳ 7s, ×3 ST, đồng bộ điểm tia chạm cover |
| `src/game/features/voidFloatingRocks.ts` | Đá dày hơn, che sét, nứt/vỡ, xóa collider/điểm đứng |
| `src/game/features/stageTerrain.ts` | Tích hợp cover, dọn prop gắn đá, lifecycle/VFX thiên tai, đồng hồ tháp |
| `src/game/features/enemyAiController.ts` | Nhịp đặc chiêu và ngắm đón |
| `src/game/features/flyingEnemyAi.ts` | Tốc bay/nhịp tấn công và kháng slow |
| `src/game/features/duelAi.ts` | Bot mạnh hơn, né theo biên, Kensei Q miễn phí, Kazetsu CC |
| `src/game/features/duelAiWave2Heroes.ts` | Miền Kensei 4.5s, khóa thi triển, bỏ bất tử mở Q |
| `src/game/features/heroSkillHints.ts` | Nhãn Kensei Q |
| `src/game/heroes/kensei.ts` | Không refresh miền / tích lại Kiếm Khí |
| `src/game/heroes/kenseiQ.ts` (mới) | Quy tắc hành động/khóa/buffer Q và thời gian miền |
| `src/game/heroes/kazetsu.ts` | Cấu hình choáng giảm một nửa |
| `src/game/heroes/sonLam.ts` | Buff kỹ năng Futugo |
| `src/game/heroes/futugoBalance.ts` (mới) | Hệ số kỹ năng Futugo tập trung |
| `src/game/engine.ts` | Nối runtime quái, cấm hồi sinh/hồi máu, thiên tai/HUD, Q/input, AI |
| `src/game/engineTypes.ts` | Trạng thái cấm hồi sinh trên Fighter |
| `src/game/arena.ts` | Mô tả thiên tai, tháp và đá trong chọn map |
| `src/data/heroes/fighters.json` | Ronin S+/chỉ số, Kensei CD và mô tả Q |
| `src/data/heroes/mages.json` | Chỉ số và mô tả Futugo |
| `src/data/heroes/assassins.json` | Mô tả choáng Kazetsu |
| `src/components/MobileAovControls.tsx` | Nhãn Q miễn phí/trong miền trên mobile |
| `package.json` | Lệnh `npm test` |
| `tests/registerTypeScript.mjs` (mới) | Loader TS/JSON/asset và SFX ảo cho test Node, không mở trình duyệt |
| `tests/balanceUpdates.test.mjs` (mới) | Test đơn vị và tích hợp engine/terrain |
| `tests/sonLam.test.mjs` | Kỳ vọng E Futugo 110 HP/5s |
| `GAME_DESIGN_DOC.md` | Quy tắc map, thiên tai và các tướng |
| `docs/HERO_ROSTER_REFERENCE.md` | Chỉ số và mô tả tướng |
| `docs/GAME_ARCHITECTURE_SPEC.md` | Điểm nối lifecycle/cấu hình/test |
| Tài liệu này | Delta, giả định, phạm vi và các điểm cần kiểm tra |

## Kiểm chứng và giới hạn

`npm test` chạy code TS thực bằng Node (cần Node hỗ trợ `module.registerHooks` và `--test-isolation=none`; môi trường hiện tại Node 25.8). Test dùng Graphics/Pixi thật và fixture engine không khởi tạo DOM/audio. Bao phủ nhịp tháp theo nhiều bước thời gian, ×3 sát thương, cờ trên người/quái/Boss, khiên/né/cover, chặn hồi sinh rơi vực qua wave, reset map, đá hai giai đoạn/collider/pad/prop, sáu thiên tai từ Map 2, né vùng, refresh/hết hạn/reset/DoT chết, stat hiệu dụng, Kensei Q 0 NL/khóa/buffer và luật sở hữu S+.

Kết quả: **31/31 test đạt**, **`npm run build` đạt** cả TypeScript và Vite; `git diff --check` không có lỗi khoảng trắng. Vite còn cảnh báo chunk JavaScript lớn hơn 500 kB sau minify.

Chơi tay/quan sát animation trên desktop và mobile, một trận PvP LAN hai thiết bị và cân bằng dài nhiều wave chưa được xác minh bằng test tự động. Cover hiện dùng giao tia với hộp bao tảng đá dốc, không phải chính xác từng cạnh đa giác. Địa hình có thể mất toàn bộ chỗ đứng trong một trận Boss rất dài; khi đó rơi vực là thất bại dự kiến. Telegraphed hazard cũ và thiên tai mới có thể cùng xuất hiện. Các số buff quái, Futugo, Ronin và thiên tai không được người dùng chỉ định cụ thể là lựa chọn cân bằng cần đánh giá thêm qua chơi thực tế.
