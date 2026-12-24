# Stickman Battle — Hero & Gear Full Reference

> Auto-synced directly from live runtime registries (`src/data/heroes/*.json`, `src/game/features/heroTierSystem.ts`, `src/game/features/heroProgression.ts`, `src/game/features/gearCatalog.ts`).

## 1. Roster Tier Distribution & Economy

- **Total Playable Heroes:** 34 (2 SSS Max · 2 SSS · 4 SS · 6 S+ · 6 S · 5 A+ · 6 A · 3 B — including 4 Rescue-Exclusive Legendary Heroes with 0% Gacha & Not For Sale)
- **Acquisition Split:** 4 Rescue-Exclusive (`SSS`/`SSS Max`) · 12 Gacha-Only · 18 Direct-Buy (S, A+, 4 A, B)
- **Hero Gacha Cost:** 220 Xu Vàng / 1 roll · 1980 Xu Vàng / 10 rolls · Shards per unlock/upgrade: 40
- **Pity Thresholds:** Guaranteed ≥ S Hero at 25 rolls · Guaranteed ≥ S+ Hero at 70 rolls
- **Universal Specialization Grid (`heroCircuitGrid.ts`):** All 34 heroes share the 80-node radial tree (`68` core nodes + `12` PvE tactical nodes including 3 `support_oath` Support nodes `s_1`/`s_2a`/`s_2b`) and keep three independent presets each (`24` core + `5` tactical = `29` pts max). Requires combining **Thạch Anh Hư Không (`circuitCores`, starter `0`)** + **Hồng Ngọc Chiến Trận (`crimsonRubies`, starter `0`)** + **Xu Vàng**. Strictly gated to **Map 5+, Maps 6–12, or Hardcore mode** (plus Expedition Act 2–3, Boss Rush, Survival Wave 6+; Map 1–4 Normal drops `0`). Xu Vàng refining (`720 + 180×n`, capped `3,600`) mints Thạch Anh only. Reconfiguring owned nodes is free outside fights. Existing v2 unlocks merge into the library without duplicate refunds.

| Tier | Count | Direct Buy | Cinematic Slot | Lv.5 Power Target | Lv.1→Lv.5 Emeralds | Full Hero Gacha % | Shards (1–5) Gacha % |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **SSS Max** | 2 | Rescue-Only (Not For Sale) | Yes | 1245 | 2,840 (300/520/820/1200) | 0.00% | 0.00% |
| **SSS** | 2 | Rescue-Only (Not For Sale) | Yes | 1140 | 2,300 (240/420/660/980) | 0.00% | 0.00% |
| **SS** | 4 | Gacha-Only | Yes | 1005 | 1,790 (180/320/510/780) | 0.30% | 1.80% |
| **S+** | 6 | Gacha-Only | Yes | 980 | 1,336 (136/240/380/580) | 0.80% | 4.00% |
| **S** | 6 | 12,750 Xu Vàng | No | 955 | 986 (100/176/280/430) | 2.10% | 9.00% |
| **A+** | 5 | 7,200 Xu Vàng | No | 930 | 680 (54/112/204/310) | 2.75% | 11.50% |
| **A** | 6 | 3,900 Xu Vàng (4) / Gacha+Map6-8 (2) | No | 905 | 487 (35/74/148/230) | 3.45% | 14.20% |
| **B** | 3 | 1,800 Xu Vàng | No | 880 | 340 (24/52/104/160) | 6.60% | 23.50% |

- **General Hero Gacha Breakdown (100.00% Total):** Full Hero **16.00%** · Shards (1–5) **64.00%** · Emeralds **20.00%** (+3: 11%, +6: 5.5%, +12: 2.5%, +25: 0.8%, +50: 0.2%).
- **Anti-Inflation Stat Hard Caps (`gearEngine.ts`):** `critRate ≤ 80%` · `critDamage ≤ 280%` · `attackSpeedMult ≤ 1.65×` · `cdrPct ≤ 40%` · `lifestealPct ≤ 25%` · `armorPen / magicPen ≤ 50%`.

## 2. All 34 Playable Heroes — Stats, Ratings, Gacha & Lv.5 Power

| Hero | ID | Tier | Role | Diff ★ | Label | Power/Mob | HP | ATK | ARM/MR | SPD | DmgMult | Lv.1→Lv.5 Power | Full Pull % | Shard Pull % | Direct Buy |
| :--- | :--- | :---: | :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **RUANGUANG** | `ruanguang` | **SSS Max** | fighter | 6★ | Huyền Thoại | 9/8 | 340 | 42 | 30/26 | 395 | 1.38 | 742→1244 | 0.0000% | 0.0000% | Rescue-Only |
| **SHURUNJI** | `shurunji` | **SSS Max** | assassin | 7★ | Huyền Thoại | 9/9 | 285 | 44 | 20/22 | 465 | 1.40 | 744→1246 | 0.0000% | 0.0000% | Rescue-Only |
| **ONU-KATOME** | `onukatome` | **SSS** | marksman | 6★ | Huyền Thoại | 9/8 | 268 | 39 | 18/20 | 410 | 1.28 | 667→1139 | 0.0000% | 0.0000% | Rescue-Only |
| **MOGOLLE** | `mogolle` | **SSS** | mage | 6★ | Huyền Thoại | 9/7 | 260 | 40 | 16/30 | 385 | 1.28 | 668→1140 | 0.0000% | 0.0000% | Rescue-Only |
| **CHIND** | `chind` | **SS** | assassin | 7★ | Cực Hạn | 9/8 | 225 | 36 | 0/10 | 446 | 1.32 | 570→1017 | 0.1000% | 0.6000% | Gacha |
| **MUJINKAFU** | `mujinkafu` | **SS** | assassin | 7★ | Cực Hạn | 9/9 | 190 | 24 | 0/6 | 420 | 1 | 566→1003 | 0.1000% | 0.6000% | Gacha |
| **ZHIMING** | `zhiming` | **SS** | mage | 7★ | Cực Hạn | 9/6 | 210 | 29 | 6/16 | 382 | 1.06 | 565→1011 | 0.1000% | 0.6000% | Gacha |
| **CENTONE** | `centone` | **S+** | marksman | 5★ | Cộng Hưởng | 8/7 | 206 | 34 | 6/12 | 382 | 1.09 | 549→981 | 0.1882% | 0.9412% | Gacha |
| **CHRONOS** | `chronos` | **S+** | mage | 5★ | Chiến Thuật | 8/6 | 205 | 28 | 6/22 | 364 | 1.06 | 549→981 | 0.1882% | 0.9412% | Gacha |
| **ENADER** | `enader` | **S+** | marksman | 4★ | Đột Kích | 8/4 | 200 | 28 | 8/12 | 350 | 1.08 | 548→980 | 0.0471% (0.25×) | 0.2353% | Gacha |
| **KENSEI** | `kensei` | **S+** | fighter | 6★ | Siêu Khó | 8/6 | 240 | 29 | 14/10 | 374 | 1.08 | 553→986 | 0.1739% | 0.8696% | Gacha |
| **MS-CAPETANK** | `mscapetank` | **SS** | hybrid | 5★ | Chiến Thuật | 8/5 | 285 | 31 | 26/22 | 392 | 1.06 | 548→979 | 0.0609% (0.35×) | 0.3043% | Gacha |
| **TAKII-RO** | `takiiro` | **S+** | hybrid | 6★ | Siêu Khó | 8/6 | 225 | 30 | 11/17 | 376 | 1.08 | 549→981 | 0.1739% | 0.8696% | Gacha |
| **ALKONE** | `alkone` | **S** | assassin | 6★ | Siêu Khó | 7/7 | 205 | 29 | 4/8 | 370 | 1.05 | 537→955 | 0.3500% | 1.5000% | 12,750 |
| **DENRAI** | `denrai` | **S** | marksman | 5★ | Căn Nhịp | 8/7 | 210 | 27 | 0/8 | 385 | 1.06 | 540→962 | 0.3500% | 1.5000% | 12,750 |
| **KOHANO** | `kohano` | **S** | assassin | 5★ | Săn Lẻ | 8/9 | 220 | 30 | 8/10 | 412 | 1.06 | 537→955 | 0.3500% | 1.5000% | 12,750 |
| **MOUTTE** | `moutte` | **S** | mage | 4★ | Đột Kích | 8/8 | 215 | 31 | 7/16 | 362 | 1.06 | 538→957 | 0.3500% | 1.5000% | 12,750 |
| **RONIN** | `ronin` | **S** | fighter | 3★ | Cân Bằng | 8/5 | 255 | 31 | 22/15 | 364 | 1.12 | 537→956 | 0.3500% | 1.5000% | 12,750 |
| **TFUNEON** | `tfuneon` | **S** | hybrid | 5★ | Kỹ Năng Cao | 8/5 | 255 | 31 | 27/18 | 360 | 1.12 | 539→959 | 0.3500% | 1.5000% | 12,750 |
| **ACHIKO** | `achiko` | **A+** | hybrid | 4★ | Tâm Ngắm | 7/6 | 201 | 30 | 6/10 | 392 | 1.08 | 525→932 | 0.4583% | 1.9167% | 7,200 |
| **AODAWA** | `aodawa` | **A+** | fighter | 3★ | Chiến Thuật | 8/4 | 266 | 34 | 19/9 | 340 | 1.12 | 527→934 | 0.4583% | 1.9167% | 7,200 |
| **BOESHOKO** | `boeshoko` | **A+** | fighter | 4★ | Phản Kích | 8/5 | 252 | 31 | 17/11 | 356 | 1.08 | 526→932 | 0.4583% | 1.9167% | 7,200 |
| **G-NYX** | `gnyx` | **A+** | summoner | 6★ | Kỹ Thuật | 7/5 | 218 | 29 | 6/16 | 356 | 1.16 | 521→924 | 0.4583% | 1.9167% | 7,200 |
| **JURAEN** | `juraen` | **A+** | hybrid | 6★ | Siêu Khó | 7/6 | 235 | 28 | 12/8 | 360 | 1.08 | 527→928 | 0.4583% | 1.9167% | 7,200 |
| **TAKAYO** | `takayo` | **S+** | fighter | 3★ | Chiến Thuật | 8/4 | 298 | 36 | 30/20 | 358 | 1.1 | 527→934 | 0.4583% | 1.9167% | 7,200 |
| **HUYIYANG** | `huyiyang` | **A** | marksman | 3★ | Bùng Nổ | 7/6 | 215 | 28 | 5/10 | 394 | 1.06 | 514→901 | 0.8625% | 3.5500% | 3,900 |
| **NAGOZAE** | `nagozae` | **A** | assassin | 5★ | Tốc Biến | 7/9 | 196 | 26 | 4/8 | 422 | 1.02 | 514→900 | 0.8625% | 3.5500% | 3,900 |
| **OCEANOR** | `oceanor` | **A** | summoner | 3★ | Kỹ Thuật | 7/5 | 238 | 30 | 10/18 | 374 | 1.08 | 513→903 | 0.8625% | 3.5500% | 3,900 |
| **VELDRIS** | `veldris` | **A** | marksman | 4★ | Tâm Ngắm | 7/7 | 208 | 29 | 4/8 | 396 | 1.04 | 517→913 | 0.7218% | 2.9707% | 3,900 |
| **PILERA** | `pilera` | **A** | support | 3★ | Chiến Thuật | 7/5 | 235 | 26 | 12/16 | 350 | 1 | 512→904 | 0.2743% (0.38×) | 1.1289% | Map 6–8 / Gacha |
| **LORTENCHA** | `lortencha` | **A** | support | 4★ | Kỹ Thuật | 7/7 | 218 | 27 | 9/15 | 372 | 1.02 | 513→905 | 0.2887% (0.40×) | 1.1883% | Gacha |
| **AETHER** | `aether` | **B** | mage | 2★ | Nhập Môn | 6/5 | 205 | 30 | 5/25 | 355 | 1.06 | 498→882 | 2.2000% | 7.8333% | 1,800 |
| **FUTUGO** | `futugo` | **B** | mage | 2★ | Nhập Môn | 6/4 | 260 | 27 | 16/24 | 350 | 1.12 | 499→878 | 2.2000% | 7.8333% | 1,800 |
| **KAZETSU** | `kazetsu` | **B** | assassin | 2★ | Nhập Môn | 6/8 | 218 | 26 | 2/6 | 410 | 1.12 | 499→879 | 2.2000% | 7.8333% | 1,800 |

## 3. Hero Lv.2–Lv.5 Awakening Passives & Lv.5 Scaling

### CHIND (`chind` · SS · assassin)
- **Lv.5 Scaling Bonus:** +64% HP · +68% ATK · +22 Armor · +22 MR · Power Rating 567 → **1113**
- **Lv.2 — Vết Cắt Sát Dữ Dội:** Nổ Dấu Ấn Vết Cắt & Xích Lửa +22% sát thương.
- **Lv.3 — Anh Đào Đỏ Huyết:** Hút máu +6% & Phá Giáp Thế +24%.
- **Lv.4 — Dị Thể Thức Tỉnh Sớm:** Kỹ năng E/Q +24% ST & +24% ST Chí Mạng.
- **Lv.5 — Thức Tỉnh · Nhật Thực Vô Tận:** Nội tại Vết Cắt +32% ST · Kỹ năng +26% ST · +3 NL/đòn.

### ENADER (`enader` · SS · marksman)
- **Lv.5 Scaling Bonus:** +50% HP · +58% ATK · +14 Armor · +15 MR · Power Rating 558 → **1100**
- **Lv.2 — Băng Đạn Chiến Thuật:** Viên đạn thứ 7 và 8 của súng lục gây +20% ST và giảm 0.3s thời gian nạp đạn.
- **Lv.3 — Mạng Lưới Ảo Ảnh:** Khi Ảo Ảnh Thành Phố [E] đang kích hoạt, tăng +15% Phá Giáp Thế và +10% Tốc Độ Đánh.
- **Lv.4 — Thấu Kính Scouter:** Giảm 6% hồi chiêu và phát bắn tỉa [Q] đầu tiên được +15% ST Chí Mạng.
- **Lv.5 — Thức Tỉnh · Sát Thủ Bóng Đô Thị:** [Q] tăng +20% ST; mỗi khi 1 NPC Ảo Ảnh bị phá hủy, hồi +3 Năng Lượng và tăng +12% Tốc Chạy trong 1.5s.

### MUJINKAFU (`mujinkafu` · SS · assassin)
- **Lv.5 Scaling Bonus:** +56% HP · +72% ATK · +16 Armor · +20 MR · Power Rating 564 → **1098**
- **Lv.2 — Vô Hình Kiếm Khí:** Đòn rút kiếm & bước hư không +22% sát thương.
- **Lv.3 — Đoạn Hồn Chí Mạng:** Sát thương Chí Mạng +28% & giảm 7% hồi chiêu.
- **Lv.4 — Hư Không Thu Kiếm:** Hút máu +5.5% & Phá Giáp Thế +25%.
- **Lv.5 — Thức Tỉnh · Vô Ảnh Tuyệt Diệt:** Nội tại rút kiếm +35% ST · Kỹ năng +28% ST.

### TAKII-RO (`takiiro` · SS · hybrid)
- **Lv.5 Scaling Bonus:** +54% HP · +60% ATK · +16 Armor · +22 MR · Power Rating 559 → **1101**
- **Lv.2 — Áp Suất Xuyên Giáp:** Giảm Giáp/Kháng Phép từ Nội tại tăng từ 12% lên 18% và mỗi tia cơ bản hồi thêm +1.5 Năng Lượng.
- **Lv.3 — Trọng Lực Trùng Phạt:** [E] Ấn Kéo Vô Hình tăng +20% Phá Giáp Thế và giảm 1.5s hồi chiêu nếu mục tiêu đang bị giảm giáp từ Nội tại.
- **Lv.4 — Lõi Đá Không Gian:** Khi [R] Không Gian Lực Trường đang bật, nhận +5% Hút Máu, -6% Hồi Chiêu và +18% sát thương Nghiền Cầu Đá.
- **Lv.5 — Thức Tỉnh · Thiên Thể Hủy Diệt:** [Q] Thiên Thạch Vô Trọng tăng +24% sát thương va chạm, khiên tạm khi lơ lửng tăng từ 15% lên 22% HP hiện tại, và tâm thiên thạch lập tức áp dụng giảm 18% Giáp/Kháng Phép trong 4.0s.

### ZHIMING (`zhiming` · SS · mage)
- **Lv.5 Scaling Bonus:** +62% HP · +68% ATK · +20 Armor · +26 MR · Power Rating 563 → **1106**
- **Lv.2 — Túy Long Hỏa Khí:** Hơi Rồng & Kiếm Tửu +22% sát thương.
- **Lv.3 — Rượu Tiên Hồi Lực:** Hút máu +6% & hồi +3 NL mỗi đòn trúng.
- **Lv.4 — Long Ngâm Chấn Phách:** Kỹ năng E/Q +24% ST & Phá Giáp Thế +26%.
- **Lv.5 — Thức Tỉnh · Chân Long Hàng Thế:** Kỹ năng Rồng +30% ST · Nội tại +30% ST · -8% CD.

### ALKONE (`alkone` · S+ · assassin)
- **Lv.5 Scaling Bonus:** +44% HP · +52% ATK · +12 Armor · +12 MR · Power Rating 544 → **1006**
- **Lv.2 — Dao Găm Rỉ Máu:** Đòn đâm cường hóa & Phi đao +16% sát thương.
- **Lv.3 — Tốc Biến Sát Yếu Huyệt:** Sát thương Chí Mạng tăng thêm +18%.
- **Lv.4 — Khát Máu Huyết Nộ:** Hút máu +5% & giảm 6% hồi chiêu E/Q.
- **Lv.5 — Thức Tỉnh · Huyết Ảnh Liên Trảm:** Kỹ năng +22% ST · Nội tại kết liễu +24% ST.

### CHRONOS (`chronos` · S+ · mage)
- **Lv.5 Scaling Bonus:** +46% HP · +54% ATK · +15 Armor · +24 MR · Power Rating 543 → **1006**
- **Lv.2 — Nhịp Đồng Hồ Lệch Pha:** Mỗi đòn trúng hồi thêm +2.5 Năng Lượng.
- **Lv.3 — Vết Nứt Thời Gian:** Kỹ năng Tua Ngược & Ngưng Đọng +18% ST.
- **Lv.4 — Gia Tốc Vòng Lặp:** Giảm thêm 8% hồi chiêu & +18% phá Giáp Thế.
- **Lv.5 — Thức Tỉnh · Chúa Tể Vĩnh Hằng:** Kỹ năng +24% ST · Nội tại thời gian +22% ST.

### JURAEN (`juraen` · S+ · hybrid)
- **Lv.5 Scaling Bonus:** +52% HP · +56% ATK · +22 Armor · +18 MR · Power Rating 544 → **1002**
- **Lv.2 — Chuyển Dạng Liên Hoàn:** Đòn chuyển dạng Thương / Pháo / Dao +18% ST.
- **Lv.3 — Đạn Pháo Xuyên Chiến:** Phá Giáp Thế +22% & Kỹ năng +18% ST.
- **Lv.4 — Hiệp Sĩ Thiết Giáp:** Hút máu +4.5% & hồi +2.5 NL mỗi đòn trúng.
- **Lv.5 — Thức Tỉnh · Kỵ Sĩ Hỏa Lực Tối Thượng:** Kỹ năng +24% ST · Nội tại chuyển dạng +26% ST.

### KENSEI (`kensei` · S+ · fighter)
- **Lv.5 Scaling Bonus:** +54% HP · +54% ATK · +24 Armor · +18 MR · Power Rating 547 → **1011**
- **Lv.2 — Kiếm Thế Phá Giáp:** Phản đòn & Nodachi phá Giáp Thế +22%.
- **Lv.3 — Trảm Sóng Chân Không:** Đòn phản trảm & Kỹ năng +20% sát thương.
- **Lv.4 — Kiếm Tâm Bất Bại:** Hút máu +5% & +20% sát thương Chí Mạng.
- **Lv.5 — Thức Tỉnh · Kiếm Thánh Nhất Kích:** Phá Giáp Thế +28% · Nội tại phản trảm +28% ST.

### KOHANO (`kohano` · S+ · assassin)
- **Lv.5 Scaling Bonus:** +44% HP · +50% ATK · +12 Armor · +12 MR · Power Rating 543 → **1005**
- **Lv.2 — Cú Vung Gậy Sắt:** Đòn 5 (×2 ST) và pha lao [E] gây +18% ST và +15% Phá Giáp Thế.
- **Lv.3 — Bước Hẻm Đêm:** Sau khi dùng Tốc Biến [F] hoặc Thoát Thân [R], đòn tiếp theo trong 2.5s chắc chắn Chí Mạng (+18% ST Chí Mạng).
- **Lv.4 — Đoạt Khí Săn Lẻ:** Giảm 6% hồi chiêu mọi kỹ năng (gồm [F]) và +4% Hút Máu khi đánh mục tiêu đơn độc.
- **Lv.5 — Thức Tỉnh · Bóng Đêm Trùm Phố:** [E]/[Q] tăng +22% ST; hạ gục mục tiêu hoặc phá vỡ thanh kháng cự [Q] hoàn trả 30% Năng Lượng.

### MOUTTE (`moutte` · S+ · mage)
- **Lv.5 Scaling Bonus:** +44% HP · +53% ATK · +13 Armor · +22 MR · Power Rating 545 → **1008**
- **Lv.2 — Tia Sét Liên Hoàn:** Tia Điện đánh thường tăng +14% ST phép và hồi thêm +1.8 Năng Lượng mỗi phát trúng.
- **Lv.3 — Vệt Điện Quá Tải:** Vệt điện Lôi Bộ [E] gây thêm +20% ST mỗi nhịp và khiên [E] tăng từ 10% → 13% Máu Tối Đa.
- **Lv.4 — Đôi Cánh Lôi Quang:** Giảm 6% hồi chiêu toàn bộ kỹ năng và +18% Phá Giáp Thế khi cú lao [E] trúng trực tiếp.
- **Lv.5 — Thức Tỉnh · Thiên Lôi Phán Quyết:** Sư Điểu Lôi Quang [Q] tăng +22% ST và +15% ST Chí Mạng lên mục tiêu đang bị làm chậm.

### ACHIKO (`achiko` · S · hybrid)
- **Lv.5 Scaling Bonus:** +38% HP · +46% ATK · +12 Armor · +14 MR · Power Rating 532 → **983**
- **Lv.2 — Mắt Ưng Truy Dấu:** Mục tiêu dính Dấu Săn chịu thêm +12% ST từ tên bắn và Ưng Truy [E].
- **Lv.3 — Móng Vuốt Rách Giáp:** Sát thương rỉ máu của Ưng Truy [E] tăng +20% và thêm +18% Phá Giáp Thế.
- **Lv.4 — Cung Thủ Vân Lâm:** Giảm 6% hồi chiêu và kéo dài bùa tốc bắn / hút máu sau Thiên Không Liệp [Q] từ 5.0s → 6.5s.
- **Lv.5 — Thức Tỉnh · Đại Tiễn Xuyên Mây:** Đại tiễn Thiên Không Liệp [Q] tăng +22% ST và hoàn trả 15% Năng Lượng khi trúng mục tiêu có Dấu Săn.

### DENRAI (`denrai` · S · marksman)
- **Lv.5 Scaling Bonus:** +36% HP · +49% ATK · +9 Armor · +12 MR · Power Rating 533 → **986**
- **Lv.2 — Đạn Thứ 6 Nạp Sét:** Đạn nổ sét & Đạn Độc phản xạ +18% sát thương.
- **Lv.3 — Đồng Xu Chuẩn Góc:** Sát thương Chí Mạng +20% · Hồi +2 NL mỗi phát trúng.
- **Lv.4 — Rút Súng Chớp Nhoáng:** Dual High Noon Q +18% ST & giảm 6% CD.
- **Lv.5 — Thức Tỉnh · Phán Quyết Hoàng Hôn:** Nội tại độc sét +25% ST · +22% ST Chí Mạng.

### G-NYX (`gnyx` · S · summoner)
- **Lv.5 Scaling Bonus:** +31% HP · +33% ATK · +10 Armor · +14 MR · Power Rating 527 → **974**
- **Lv.2 — Tơ Rối Gia Cường:** Sát thương từ Rối & Kỹ năng triệu hồi +12%.
- **Lv.3 — Điều Khiển Song Mạch:** Giảm 5% hồi chiêu & hồi +1.8 NL mỗi đòn trúng.
- **Lv.4 — Kịch Bản Hút Hồn:** Hút máu +4% khi Rối & đòn dây gây sát thương.
- **Lv.5 — Thức Tỉnh · Nhà Hát Hư Không:** Kỹ năng triệu hồi +18% ST · Nội tại Rối +18% ST.

### NAGOZAE (`nagozae` · S · assassin)
- **Lv.5 Scaling Bonus:** +36% HP · +47% ATK · +10 Armor · +12 MR · Power Rating 532 → **975**
- **Lv.2 — Ảnh Phân Thân Sắc Lẹm:** Đòn phối hợp Ảnh Phân Thân +18% sát thương.
- **Lv.3 — Hoán Ảnh Chớp Mắt:** Giảm 6% hồi chiêu & +16% sát thương chí mạng.
- **Lv.4 — Kunai Đoạt Hồn:** Kỹ năng E/Q +16% ST & Hút máu +4%.
- **Lv.5 — Thức Tỉnh · Dạ Ảnh Tuyệt Sát:** Nội tại Phân Thân +26% ST · Kỹ năng +20% ST.

### RONIN (`ronin` · S · fighter)
- Sau khi đòn thường mặt đất gây sát thương, Ronin có thể nối E hoặc né ngay khi hết khung đánh. Đòn hụt hoặc bị chặn phải thu kiếm hết nhịp trước khi dùng E hoặc né. Hồi đánh thường vẫn được tính.
- **Lv.5 Scaling Bonus:** +45% HP · +46% ATK · +18 Armor · +12 MR · Power Rating 531 → **981**
- **Lv.2 — Thiết Kiếm Cố Thủ:** Đòn chém & Phản công phá Giáp Thế +15%.
- **Lv.3 — Hỏa Xuyên Kiếm Ý:** Kỹ năng E/Q tăng +10% sát thương thiêu đốt.
- **Lv.4 — Huyết Chiến Bền Bỉ:** Hút máu +3% trên mọi đòn kiếm cận chiến.
- **Lv.5 — Thức Tỉnh · Vạn Kiếm Quy Tông:** Phá Giáp Thế +18% · Kỹ năng +14% ST.

### TFUNEON (`tfuneon` · S · hybrid)
- **Lv.5 Scaling Bonus:** +43% HP · +45% ATK · +20 Armor · +16 MR · Power Rating 533 → **984**
- **Lv.2 — Khiên Chống Bạo Động:** Cú đẩy & đập khiên phá Giáp Thế +20%.
- **Lv.3 — Đạn Xuyên Giáp SWAT:** Chế độ súng & Tiểu Liên Q +14% sát thương.
- **Lv.4 — Thay Băng Chiến Thuật:** Giảm 6% hồi chiêu & hồi +2 NL mỗi đòn trúng.
- **Lv.5 — Thức Tỉnh · Áp Chế Tuyệt Đối:** Kỹ năng +18% ST · Phá Giáp Thế +20% · Hút máu +3%.

### AODAWA (`aodawa` · A+ · fighter)
- **Lv.5 Scaling Bonus:** +40% HP · +36% ATK · +16 Armor · +11 MR · Power Rating 518 → **939**
- **Lv.2 — Đại Đao Trầm Trọng:** Tỷ lệ sát thương chuẩn đòn thường tăng từ 25% → 32% và đòn chọc cuối +18% Phá Giáp Thế.
- **Lv.3 — Dư Chấn Thạch Trấn:** Sát thương bộc phát Thạch Trấn [E] tăng +16% và thời gian làm chậm tăng +1.0s (3.0s → 4.0s).
- **Lv.4 — Thế Núi Vững Chắc:** Giảm 6% hồi chiêu; mỗi tầng Thế Sơn đang kích hoạt cộng +4 Giáp và +4 Giáp Phép (tối đa 3 tầng).
- **Lv.5 — Thức Tỉnh · Địa Mạch Sụp Đổ:** Địa Mạch Phá [Q] tăng +20% ST khi tiêu hao tầng Thế Sơn, kèm +4% Hút Máu trên đòn nặng.

### BOESHOKO (`boeshoko` · A+ · fighter)
- **Lv.5 Scaling Bonus:** +40% HP · +36% ATK · +15 Armor · +12 MR · Power Rating 526 → **932**
- **Lv.2 — Trúc Phá Thế:** +15% sát thương Giáp Thế.
- **Lv.3 — Nội Kình Hồi Chuyển:** +3% Hút Máu.
- **Lv.4 — Song Côn Liên Hoàn:** Giảm 5% hồi chiêu.
- **Lv.5 — Thức Tỉnh · Trúc Hỏa:** +16% sát thương E và Q.

### CENTONE (`centone` · S+ · marksman)
- **Lv.5 Scaling Bonus:** +48% HP · +56% ATK · +13 Armor · +18 MR · Power Rating 549 → **981**
- **Lv.2 — Tần Số Sắc Bén:** Cộng Hưởng tăng +28% → +34% ST & +10% ST Chí Mạng.
- **Lv.3 — Xung Âm Xuyên Thấu:** Sát thương Vỡ Âm & loạt [R] tăng +25%, hồi +1.5 Năng Lượng mỗi đòn trúng.
- **Lv.4 — Quá Tải Bền Vững:** Thời gian Quá Tải [R] tăng 4.5s → 5.5s, giảm 6% hồi chiêu & làm chậm [E]/[R] +0.8s.
- **Lv.5 — Thức Tỉnh · Giao Hưởng Tuyệt Âm:** Chiêu [Q] và loạt [R] tăng +22% ST; bắn [Q] khi đang Quá Tải [R] kích hoạt Tuyệt Âm Quá Tải (+25% ST & gia hạn 1.5s Quá Tải).

### OCEANOR (`oceanor` · A+ · summoner)
- **Lv.5 Scaling Bonus:** +38% HP · +38% ATK · +14 Armor · +16 MR · Power Rating 516 → **933**
- **Lv.2 — Thủy Triều Dâng Trào:** Sóng triều & đệ thủy tộc +14% sát thương.
- **Lv.3 — Đinh Ba Đè Nặng:** Phá Giáp Thế +16% & giảm 5% hồi chiêu.
- **Lv.4 — Hải Lưu Hồi Phục:** Hút máu +4.5% khi gây sát thương kỹ năng.
- **Lv.5 — Thức Tỉnh · Uy Quyền Đại Dương:** Kỹ năng +20% ST · Nội tại thủy triều +20% ST.

### TAKAYO (`takayo` · A+ · fighter)
- **Lv.5 Scaling Bonus:** +40% HP · +34% ATK · +17 Armor · +13 MR · Power Rating 518 → **939**
- **Lv.2 — Khung Giáp Titan:** Đòn đấm cơ giới phá Giáp Thế +18%.
- **Lv.3 — Đấm Tên Lửa Tăng Áp:** Kỹ năng E/Q tăng +14% sát thương hỏa lực.
- **Lv.4 — Lò Phản Ứng Tự Sửa:** Hút máu +4% & hồi +2 NL mỗi đòn nặng.
- **Lv.5 — Thức Tỉnh · Overdrive Titan:** Phá Giáp Thế +22% · Kỹ năng +18% ST.

### HUYIYANG (`huyiyang` · A · marksman)
- **Lv.5 Scaling Bonus:** +28% HP · +35% ATK · +8 Armor · +10 MR · Power Rating 502 → **896**
- **Lv.2 — Thuốc Pháo Tinh Luyện:** Ngòi Nổ dây chuyền tăng +14% sát thương nổ.
- **Lv.3 — Sóng Xung Kích Đỏ:** Pháo nổ phá thêm +16% Giáp Thế địch.
- **Lv.4 — Long Pháo Liên Hoàn:** Tràng Pháo E & Long Pháo Q +14% ST & -5% CD.
- **Lv.5 — Thức Tỉnh · Hỏa Pháo Thiên Triều:** Nội tại Ngòi Nổ +22% ST · +18% ST Chí Mạng.

### VELDRIS (`veldris` · A · marksman)
- **Lv.5 Scaling Bonus:** +25% HP · +38% ATK · +6 Armor · +10 MR · Power Rating 505 → **908**
- **Lv.2 — Thấu Kính Bắn Tỉa:** Thưởng bắn xa (>5m) tăng từ +18% → +24% ST.
- **Lv.3 — Mũi Tên Xuyên Tâm:** Nổ 3 điểm Mạch Ngắm +25% ST & +16% Phá Giáp Thế.
- **Lv.4 — Dây Neo Phản Xạ:** Giảm hồi chiêu E khi nổ Mạch Ngắm (1.0s → 1.6s) & -5% CD.
- **Lv.5 — Thức Tỉnh · Xạ Tiễn Liên Hoàn:** Nổ Mạch Ngắm hồi +12 NL & bắn thêm 1 tiễn phản xạ tự động!

### AETHER (`aether` · B · mage)
- **Lv.5 Scaling Bonus:** +22% HP · +28% ATK · +5 Armor · +12 MR · Power Rating 475 → **841**
- **Lv.2 — Mạch Lôi Dẫn Truyền:** Mỗi đòn phép hồi thêm +2 Năng Lượng.
- **Lv.3 — Lôi Quang Khuếch Đại:** Tia Lôi Quang E & Bão Sét Q +12% sát thương.
- **Lv.4 — Tụ Điện Tức Thì:** Giảm thêm 6% hồi chiêu & +12% sát thương nội tại sét.
- **Lv.5 — Thức Tỉnh · Lôi Đình Vĩnh Cửu:** Kỹ năng phép +18% ST · Hồi +2.5 Năng Lượng/đòn.

### FUTUGO (`futugo` · B · mage)
- **Lv.5 Scaling Bonus:** +24% HP · +28% ATK · +6 Armor · +12 MR · Power Rating 477 → **838**
- **Lv.2 — Mầm Nảy Rễ Sâu:** Nổ Hạt Mầm gây thêm +12% ST và kéo dài thời gian gắn Hạt Mầm từ 5.0s → 6.0s.
- **Lv.3 — Bụi Gai Cứng Cáp:** Độ bền Bụi Gai [E] tăng (+25 độ bền: 80 → 105 chuẩn) và phản sát thương phép nhẹ lên địch cận chiến đập vào bụi.
- **Lv.4 — Sinh Lực Rừng Xanh:** Giảm 5% hồi chiêu và hồi thêm +1.5 Năng Lượng mỗi hạt đánh thường trúng địch.
- **Lv.5 — Thức Tỉnh · Cổ Thụ Bừng Nở:** Cổ Mộc Trỗi Dậy [Q] tăng +18% ST và +18% Phá Giáp Thế lên mục tiêu có 3 tầng Hạt Mầm.

### KAZETSU (`kazetsu` · B · assassin)
- **Lv.5 Scaling Bonus:** +22% HP · +24% ATK · +6 Armor · +6 MR · Power Rating 477 → **839**
- **Lv.2 — Gió Nhẹ Xuyên Khe:** Đòn kỹ năng +8% sát thương & tăng nhịp chém gió.
- **Lv.3 — Bão Thức Nén Lực:** Phá Giáp Thế địch +12% trên chuỗi kiếm gió.
- **Lv.4 — Tâm Phong Tụ Khí:** Mỗi đòn trúng hồi thêm +1.5 Năng Lượng & giảm 4% CD.
- **Lv.5 — Thức Tỉnh · Phong Nhận Tuyệt Kỹ:** Kỹ năng +12% ST · Đòn chí mạng thêm +15% sát thương.

## 4. Gear, Runes & Rainbow Cards Catalog

- **Total Gear Items:** 68
- **Total Runes:** 15
- **Rainbow Mythic Cards:** 4

### Gear Items

| ID | Name | Slot | Rarity | Price | Stat Lines |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `wpn_iron_edge` | Kiếm Thép Rèn | weapon | common | 165 | +3% ATK |
| `wpn_azure_blade` | Lưỡi Lam Quang | weapon | rare | 360 | +3% ATK; +2,4% Tỉ lệ chí mạng; +3% Tốc đánh |
| `wpn_blood_dagger` | Dao Huyết Tế | weapon | rare | 390 | +4% ATK; +1,5% Hút máu; −5,6% Máu tối đa |
| `wpn_siege_cleaver` | Đại Đao Phá Thành | weapon | epic | 720 | +8% ATK; +6,4% Xuyên giáp; +6,4% Xuyên giáp phép; −2,5% Tốc đánh |
| `wpn_obsidian_sunder` | Hắc Ấn Phá Giáp | weapon | epic | 750 | +10% ATK; +10% Xuyên giáp; +10% Xuyên giáp phép; −6% Tốc đánh; −3% Tốc chạy |
| `wpn_astral_saber` | Tinh Thần Kiếm Phách | weapon | legendary | 1320 | +8% ATK; +5,5% Tỉ lệ chí mạng; +8,8% Sát thương chí mạng; +2,5% Máu tối đa hồi khi hạ địch |
| `wpn_crimson_reaper` | Huyết Ma Đoạn Hồn | weapon | legendary | 1380 | +8% ATK; +3,5% Hút máu; −8,8% Máu tối đa; +6% Sát thương khi dưới nửa máu |
| `wpn_mythic_godslayer` | Thiên Ma Sát Thần | weapon | mythic | 2475 | +10% ATK; +7% Tỉ lệ chí mạng; +12% Sát thương chí mạng; −7 Giáp; −7 Giáp phép; +4 Sát thương đốt mỗi giây trong 2,5 giây |
| `arm_leather_vest` | Giáp Da Cổ | armor | common | 165 | +5 HP; +3 Giáp; +2 Giáp phép |
| `arm_silver_mail` | Chiến Giáp Bạc | armor | rare | 360 | +10 HP; +5 Giáp; +4 Giáp phép |
| `arm_iron_bulwark` | Thiết Bích Nặng | armor | rare | 375 | +7 HP; +5 Giáp; +5 Giáp phép; −4% Tốc chạy |
| `arm_sanctum_plate` | Thánh Quang Khải | armor | epic | 720 | +15 HP; +7 Giáp; +6 Giáp phép; +4,8% Máu tối đa làm khiên đầu đợt/hiệp |
| `arm_citadel_fortress` | Thành Lũy Bất Hoại | armor | epic | 765 | +13 HP; +7 Giáp; +7 Giáp phép; −6,4% Tốc chạy; +5,5% Máu tối đa làm khiên đầu đợt/hiệp |
| `arm_dragon_scale` | Long Lân Thần Khải | armor | legendary | 1320 | +21 HP; +9 Giáp; +9 Giáp phép; +6,4% Máu tối đa làm khiên đầu đợt/hiệp; +2,4% Máu tối đa hồi khi hạ địch |
| `arm_mythic_aegis` | Bất Tử Thiên Khải | armor | mythic | 2475 | +29 HP; +11 Giáp; +11 Giáp phép; −4% Hồi chiêu; +8,8% Máu tối đa làm khiên đầu đợt/hiệp; +3,5% Máu tối đa hồi khi hạ địch |
| `mob_breeze_boots` | Ủng Gió Nhẹ | mobility | common | 165 | +4 Tốc chạy; +2,4% Tốc đánh |
| `mob_shadow_step` | Giày Ảnh Bộ | mobility | rare | 360 | +7 Tốc chạy; −3,5% Hồi chiêu |
| `mob_crimson_greaves` | Xích Hỏa Cước | mobility | rare | 385 | +6 Tốc chạy; +4% Tốc đánh; −4 Giáp |
| `mob_thunder_striders` | Chiến Hài Lôi Điện | mobility | epic | 720 | +10 Tốc chạy; +5,6% Tốc đánh; −4,8% Hồi chiêu |
| `mob_void_pact_boots` | Hư Không Khắc Ấn | mobility | epic | 765 | +7 Tốc chạy; +5,6% Tốc đánh; −6% Hồi chiêu; −2,2% Máu hiện tại mất khi dùng chiêu |
| `mob_zephyr_wings` | Phong Thần Vũ Dực | mobility | legendary | 1320 | +12 Tốc chạy; +7,5% Tốc đánh; −7,2% Hồi chiêu; +8% Tích năng lượng |
| `mob_mythic_chrono` | Thời Không Phá Giới Hài | mobility | mythic | 2475 | +14 Tốc chạy; +9,5% Tốc đánh; −9% Hồi chiêu; +12% Tích năng lượng; −6% Máu tối đa; −1,7% Máu hiện tại mất khi dùng chiêu |
| `cor_crystal_shard` | Mảnh Tinh Thể | core | common | 165 | +4 HP; +3% Tích năng lượng; +1,5% Tỉ lệ chí mạng |
| `cor_focus_prism` | Lõi Tụ Khí | core | rare | 360 | +4% ATK; +5% Tích năng lượng; −3,2% Hồi chiêu |
| `cor_berserk_orb` | Hạch Bạo Nộ | core | rare | 390 | +2,5% Tỉ lệ chí mạng; +4% Sát thương chí mạng; −4 Giáp; −4 Giáp phép |
| `cor_frost_heart` | Hàn Băng Cổ Hạch | core | epic | 720 | +6% ATK; +8 HP; +5,6% Xuyên giáp; +5,6% Xuyên giáp phép; +0,4 giây Làm chậm khi đánh trúng |
| `cor_eclipse_sigil` | Nhật Thực Ma Hạch | core | epic | 780 | +4,5% Tỉ lệ chí mạng; +7% Sát thương chí mạng; −7 Giáp; −7 Giáp phép |
| `cor_solar_reactor` | Lõi Thái Dương | core | legendary | 1350 | +8% ATK; +14 HP; +10% Tích năng lượng; −5,6% Hồi chiêu; +3 Sát thương đốt mỗi giây trong 2,5 giây; +4% Máu tối đa làm khiên đầu đợt/hiệp |
| `cor_void_overdrive` | Quá Tải Hư Vô | core | legendary | 1395 | +8% ATK; +9% Xuyên giáp; +9% Xuyên giáp phép; +10% Tích năng lượng; −8% Máu tối đa |
| `cor_mythic_elder_heart` | Trái Tim Cổ Thần | core | mythic | 2520 | +10% ATK; +20 HP; +7% Tỉ lệ chí mạng; +10% Sát thương chí mạng; +4% Hút máu; +10% Tích năng lượng; +0,4 giây Làm chậm khi đánh trúng; +3,2% Máu tối đa hồi khi hạ địch |
| `wpn_eclipse_blade` | Kiếm Nhật Thực | weapon | mythic | 2475 | +9% ATK; +4% Tỉ lệ chí mạng |
| `wpn_thunderheart` | Lưỡi Lôi Tâm | weapon | mythic | 2475 | +6% ATK; +10% Tốc đánh |
| `wpn_tempest_twins` | Song Đao Cuồng Phong | weapon | mythic | 2475 | +6% ATK; +13% Tốc đánh; −5 Giáp; −5 Giáp phép |
| `arm_stormweave` | Áo Dệt Lôi Quang | armor | mythic | 2475 | +6% Máu tối đa; +8 Giáp phép; +8% Tốc đánh |
| `wpn_bloodmoon` | Huyết Nguyệt Đao | weapon | mythic | 2475 | +7% ATK; +4% Hút máu; +6% Sát thương khi dưới nửa máu; −6% Máu tối đa |
| `arm_dark_mirror` | Giáp Gương Đen | armor | mythic | 2475 | +8% Máu tối đa; +5 Giáp; +12% Sát thương trực tiếp phản lại |
| `arm_ash_bastion` | Thành Lũy Tro | armor | mythic | 2475 | +9% Máu tối đa; +7% Máu tối đa làm khiên đầu đợt/hiệp |
| `arm_silent_storm` | Áo Choàng Bão Lặng | armor | mythic | 2475 | +10 Giáp phép; +6% Máu tối đa |
| `mob_meteor_treads` | Hài Sao Băng | mobility | mythic | 2475 | +9% Tốc chạy; +4% Tốc đánh |
| `mob_void_steps` | Bước Chân Hư Không | mobility | mythic | 2475 | +6% Tốc chạy; +10% Tốc né |
| `cor_spring_heart` | Tim Suối Nguồn | core | mythic | 2475 | +8% Máu tối đa; +3% Máu tối đa hồi khi hạ địch; +2% Hút máu |
| `cor_lightning_coil` | Lõi Dẫn Sét | core | mythic | 2475 | +4% ATK; +6% Tốc đánh; +10% Tích năng lượng |
| `arm_mythic_bastion_heart` | Thánh Khải Bất Xâm | armor | mythic | 2475 | +8% Máu tối đa; +8 Giáp; +8 Giáp phép; +22% Chống sốc sát thương; +22% Chống CRIT; +6% Máu tối đa làm khiên đầu đợt/hiệp |
| `cor_mythic_eternal_font` | Lõi Vĩnh Tuyền | core | mythic | 2475 | +6% Máu tối đa; −6% Hồi chiêu; +10% Tích năng lượng; +4,5/s Hồi NL/Mana/giây; +10% Chống sốc sát thương; +12% Chống CRIT |
| `wpn_glacial_maul` | Trọng Chùy Băng Ngục | weapon | legendary | 1350 | +12% ATK; +0,7 giây Làm chậm khi đánh trúng; +1,2 giây Giảm 15% tốc đánh địch khi trúng (Boss: 7,5%); −6% Tốc đánh; −3% Tốc chạy |
| `arm_frostguard` | Giáp Hàn Vệ | armor | legendary | 1350 | +12 HP; +6 Giáp; +1 giây Giảm 15% tốc đánh địch khi trúng (Boss: 7,5%); −4% Tốc chạy |
| `cor_tempo_heart` | Lõi Nhịp Chiến | core | legendary | 1350 | +8% Tốc đánh; +7% Tích năng lượng; −3% Hồi chiêu |
| `wpn_cloudpiercer` | Thương Xuyên Vân | weapon | legendary | 1350 | +7% ATK; +6% Xuyên giáp |
| `cor_tidal_charm` | Bùa Triều Hồi | core | legendary | 1350 | +6% Máu tối đa; +2,5% Hút máu |
| `arm_stonescale` | Khiên Vảy Đá | armor | legendary | 1350 | +8 Giáp; +5% Máu tối đa |
| `mob_headwind` | Hài Gió Ngược | mobility | legendary | 1350 | +7% Tốc chạy; +4% Tốc né |
| `cor_amber_core` | Lõi Hổ Phách | core | legendary | 1350 | +6% Máu tối đa; +5 Giáp phép |
| `arm_ironveil_anti_crit` | Chiến Khải Phá Ám | armor | legendary | 1350 | +18 HP; +7 Giáp; +6 Giáp phép; +18% Chống CRIT; +12% Chống sốc sát thương |
| `cor_astral_chalice` | Chén Thánh Tụ Nguyên | core | legendary | 1350 | +5% ATK; −5% Hồi chiêu; +8% Tích năng lượng; +3,4/s Hồi NL/Mana/giây |
| `wpn_gale_fangs` | Nanh Gió Song Nhận | weapon | epic | 735 | +3% ATK; +6% Tốc đánh |
| `wpn_frost_saber` | Kiếm Sương Hàn | weapon | epic | 735 | +4% ATK; +0,6 giây Làm chậm khi đánh trúng; +0,8 giây Giảm 15% tốc đánh địch khi trúng (Boss: 7,5%); −3% Tốc chạy |
| `mob_duelist_treads` | Hài Đấu Sĩ | mobility | epic | 735 | +4% Tốc chạy; +7% Tốc đánh; −3 Giáp |
| `wpn_serrated` | Kiếm Răng Cưa | weapon | epic | 735 | +4% ATK; +2% Tỉ lệ chí mạng; +4% Tốc đánh |
| `arm_drakehide` | Giáp Da Rồng | armor | epic | 735 | +5% Máu tối đa; +3 Giáp |
| `mob_wayfarer` | Ủng Đường Trường | mobility | epic | 735 | +6% Tốc chạy |
| `cor_sapling_charm` | Bùa Lá Non | core | epic | 735 | +4% Máu tối đa; +1% Máu tối đa hồi khi hạ địch |
| `cor_spark_core` | Lõi Tia Lửa | core | epic | 735 | +4% ATK; +3% Tốc đánh |
| `arm_aegis_dampener` | Giáp Triệt Chấn | armor | epic | 735 | +12 HP; +5 Giáp; +14% Chống sốc sát thương |
| `cor_mana_wellspring` | Suối Nguồn Linh Lực | core | epic | 735 | +8 HP; +6% Tích năng lượng; +2,2/s Hồi NL/Mana/giây |
| `cor_rainbow_rebirth` | Lăng Kính Hồi Sinh | core | rainbow | 0 | +14% Máu tối đa; +6 Giáp; +6 Giáp phép |
| `cor_rainbow_spectrum` | Ấn Phổ Quang | core | rainbow | 0 | +13% ATK; +8% Tích năng lượng |
| `wpn_rainbow_prismatic_edge` | Song Nhận Thất Sắc | weapon | rainbow | 0 | +8% ATK; +12% Tốc đánh; −6% Máu tối đa |
| `mob_rainbow_aurora` | Hài Cực Quang | mobility | rainbow | 0 | +9% Tốc chạy; +10% Tốc đánh |

### Runes

| ID | Name | Color | Rarity | Price | Stat Lines |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `rune_crimson_common` | Hồng Ngọc Sơ Khai | crimson | common | 120 | +1,4% ATK; +0,9% Tỉ lệ chí mạng |
| `rune_crimson_rare` | Huyết Tinh Sắc Bén | crimson | rare | 270 | +2,6% ATK; +1,7% Tỉ lệ chí mạng; +1,7% Xuyên giáp; +1,7% Xuyên giáp phép |
| `rune_crimson_epic` | Xích Ấn Đồ Long | crimson | epic | 540 | +4,1% ATK; +2,9% Tỉ lệ chí mạng; +4,1% Sát thương chí mạng; +3,5% Xuyên giáp; +3,5% Xuyên giáp phép |
| `rune_crimson_legendary` | Chiến Thần Cuồng Ấn | crimson | legendary | 1020 | +6,4% ATK; +4,3% Tỉ lệ chí mạng; +6,4% Sát thương chí mạng; +5,2% Xuyên giáp; +5,2% Xuyên giáp phép; −3,2% Máu tối đa |
| `rune_crimson_mythic` | Thần Ma Sát Ấn | crimson | mythic | 1800 | +7,5% ATK; +5,2% Tỉ lệ chí mạng; +8,1% Sát thương chí mạng; +6,4% Xuyên giáp; +6,4% Xuyên giáp phép; +1,7% Hút máu |
| `rune_azure_common` | Lam Ngọc Hộ Thân | azure | common | 120 | +2 HP; +1 Giáp; +1 Giáp phép |
| `rune_azure_rare` | Thủy Tinh Tĩnh Lặng | azure | rare | 270 | +4 HP; +2 Giáp; +2 Giáp phép; +0,9% Hút máu |
| `rune_azure_epic` | Bích Hải Trường Sinh | azure | epic | 540 | +6 HP; +3 Giáp; +3 Giáp phép; +1,4% Máu tối đa hồi khi hạ địch |
| `rune_azure_legendary` | Huyền Vũ Thánh Hạch | azure | legendary | 1020 | +10 HP; +4 Giáp; +4 Giáp phép; +2,9% Máu tối đa làm khiên đầu đợt/hiệp; +1,7% Máu tối đa hồi khi hạ địch |
| `rune_azure_mythic` | Thương Hải Bất Diệt Ấn | azure | mythic | 1800 | +14 HP; +5 Giáp; +5 Giáp phép; +4,3% Máu tối đa làm khiên đầu đợt/hiệp; +1,7% Hút máu; +2,3% Máu tối đa hồi khi hạ địch |
| `rune_amber_common` | Hoàng Ngọc Nhanh Nhẹn | amber | common | 120 | +1,4% Tốc đánh; −1,2% Hồi chiêu; +1,7% Tích năng lượng |
| `rune_amber_rare` | Hổ Phách Lôi Tốc | amber | rare | 270 | +2,9% Tốc đánh; −2,3% Hồi chiêu; +3,5% Tích năng lượng; +1 Tốc chạy |
| `rune_amber_epic` | Kim Ô Xung Nhịp | amber | epic | 540 | +4,3% Tốc đánh; −3,8% Hồi chiêu; +5,8% Tích năng lượng; +2 Tốc chạy |
| `rune_amber_legendary` | Nhật Luân Quá Tốc | amber | legendary | 1020 | +7% Tốc đánh; −5,8% Hồi chiêu; +8,1% Tích năng lượng; +3 Tốc chạy; −3 Giáp; −3 Giáp phép |
| `rune_amber_mythic` | Thái Dương Vĩnh Cửu Ấn | amber | mythic | 1800 | +8,1% Tốc đánh; −6,4% Hồi chiêu; +10,1% Tích năng lượng; +4 Tốc chạy |
