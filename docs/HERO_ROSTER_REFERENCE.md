# STICKMAN BATTLE — Bảng Tra Cứu Toàn Bộ 27 Nhân Vật (Hero Roster Reference)

> Nguồn dữ liệu thực tế đồng bộ từ hệ thống JSON chia nhóm (`src/data/heroes/*.json`, nạp qua `src/data/dataRegistry.ts` → `src/game/classes.ts`) và hồ sơ tiến cấp (`src/game/features/heroProgression.ts`, `src/game/features/heroTierSystem.ts`). Dùng làm bảng tra cứu nhanh khi cân bằng DPS, thiết kế trang bị/ngọc, viết AI Duelist hoặc thiết kế tướng mới (28+). Xem thêm bảng chi tiết tiến cấp Lv.1→Lv.5, xác suất Gacha và toàn bộ 52 Trang Bị / 15 Ngọc / 2 Thẻ Cầu Vồng tại [`HERO_AND_GEAR_FULL_REFERENCE.md`](../HERO_AND_GEAR_FULL_REFERENCE.md).

---

## 1. Bảng Tổng Hợp Chỉ Số Gốc (27 Tướng)

> **Lưu ý hồi chiêu:** Cột `CD E / Q (s)` ghi giá trị gốc (`baseCdE / baseCdQ`) trong JSON. Một số tướng có `cooldownMult < 1` (ví dụ `tfuneon` `cooldownMult = 0.90` → thực tế trước đồ là `5.94 / 12.96s`; `gnyx`/`mujinkafu` `0.95`; `alkone`/`denrai`/`chind`/`veldris` `0.96`; `huyiyang` `0.98`).

| # | ID | Tên | Danh Hiệu | Role · Hạng | Sao ★ | HP | Base ATK | Loại ST | Giáp / GP | Tốc Chạy | Tốc Đánh | CD E / Q (s) | Vũ Khí (`weaponStyle`) |
| :-: | :--- | :--- | :--- | :--- | :-: | :-: | :-: | :--- | :-: | :-: | :-: | :-: | :--- |
| 1 | `ronin` | **RONIN** | Lãng Khách Trường Kiếm | Đấu Sĩ · S | 3★ | 255 | 31 | Vật lý | 22 / 15 | 364 | 1.04x | 5.4 / 9.6 | `longsword` |
| 2 | `alkone` | **ALKONE** | Huyết Đao Hành Giả | Sát Thủ · S | 6★ | 205 | 29 | Vật lý | 4 / 8 | 370 | 1.04x | 7.2 / 9.6 | `throwing_daggers` |
| 3 | `denrai` | **DENRAI** | Xạ Thủ Cao Bồi | Xạ Thủ · S | 5★ | 210 | 27 | Vật lý | 0 / 8 | 385 | 1.05x | 6.2 / 9.6 | `revolver` |
| 4 | `chind` | **CHIND** | Xích Ảnh Dị Sát | Sát Thủ · SS | 7★ | 225 | 36 | Vật lý | 0 / 10 | 446 | 1.00x | 7.8 / 9.6 | `chain_spear` |
| 5 | `aether` | **AETHER** | Lôi Tinh Pháp Sư | Pháp Sư · B | 2★ | 205 | 30 | Phép | 5 / 25 | 355 | 1.02x | 12.0 / 20.4 | `magic_staff` |
| 6 | `kazetsu` | **KAZETSU** | Phong Lưu Kiếm Khách | Sát Thủ · B | 2★ | 218 | 26 | Vật lý | 2 / 6 | 410 | 0.935x | 6.0 / 14.4 | `wind_katana` |
| 7 | `gnyx` | **G-NYX** | Chủ Nhân Con Rối | Triệu Hồi · A+ | 6★ | 218 | 29 | Phép | 6 / 16 | 356 | 0.98x | 7.2 / 16.8 | `puppet_strings` |
| 8 | `juraen` | **JURAEN** | Hiệp Sĩ Xích Thương | Đa Năng · A+ | 6★ | 235 | 28 | Lai | 12 / 8 | 360 | 1.00x | 6.6 / 12.0 | `gun_lance` |
| 9 | `mujinkafu` | **MUJINKAFU** | Vô Ảnh Kiếm Tôn | Sát Thủ · SS | 7★ | 190 | 24 | Vật lý | 0 / 6 | 420 | 1.18x | 8.4 / 16.8 | `invisible_blade` |
| 10 | `takayo` | **TAKAYO** | Chiến Giáp Titan | Đấu Sĩ · A+ | 3★ | 280 | 31 | Vật lý | 26 / 16 | 348 | 0.96x | 7.8 / 16.8 | `cyber_gauntlet` |
| 11 | `oceanor` | **OCEANOR** | Hải Vương Đinh Ba | Triệu Hồi · A | 3★ | 238 | 30 | Lai | 10 / 18 | 374 | 1.02x | 7.2 / 14.4 | `trident` |
| 12 | `huyiyang` | **HUYIYANG** | Bạo Pháo Hoa Đăng | Xạ Thủ · A | 3★ | 215 | 28 | Lai | 5 / 10 | 394 | 1.08x | 6.6 / 13.2 | `firecrackers` |
| 13 | `kensei` | **KENSEI** | Vô Kiếm Phản Đao | Đấu Sĩ · S+ | 6★ | 240 | 29 | Vật lý | 14 / 10 | 374 | 1.00x | 5.4 / 11.0 | `nodachi_parry` |
| 14 | `chronos` | **CHRONOS** | Thời Không Thuật Sư | Pháp Sư · S+ | 5★ | 205 | 28 | Phép | 6 / 22 | 364 | 1.02x | 9.6 / 19.2 | `chrono_clock` |
| 15 | `nagozae` | **NAGOZAE** | Ảnh Độn Phân Thân | Sát Thủ · A | 5★ | 196 | 26 | Vật lý | 4 / 8 | 422 | 1.18x | 6.6 / 15.6 | `shadow_kunai` |
| 16 | `zhiming` | **ZHIMING** | Thần Long Kiếm Pháp Sư | Pháp Sư · SS | 7★ | 210 | 29 | Lai | 6 / 16 | 382 | 1.06x | 7.2 / 15.6 | `dragon_alcohol_sword` |
| 17 | `tfuneon` | **TFUNEON** | Đặc Nhiệm Lá Chắn SWAT | Đa Năng · S | 5★ | 255 | 31 | Vật lý | 27 / 18 | 360 | 1.00x | 6.6 / 14.4 (`5.94 / 12.96`) | `swat_shield` |
| 18 | `veldris` | **VELDRIS** | Xạ Tiễn Bóng Nguyệt | Xạ Thủ · A | 4★ | 208 | 29 | Vật lý | 4 / 8 | 396 | 1.08x | 5.6 / 10.5 | `railbow` |
| 19 | `futugo` | **FUTUGO** | Pháp Sư Gieo Mầm | Pháp Sư · B | 2★ | 260 | 27 | Phép | 16 / 24 | 350 | 1.06x | 5.4 / 12.0 | `seed_staff` |
| 20 | `aodawa` | **AODAWA** | Đao Thủ Thế Núi | Đấu Sĩ · A+ | 3★ | 266 | 34 | Vật lý | 19 / 9 | 340 | 0.95x | 12.0 / 15.0 | `stone_cleaver` |
| 21 | `moutte` | **MOUTTE** | Pháp Sư Cánh Sét | Pháp Sư · S | 4★ | 215 | 31 | Phép | 7 / 16 | 362 | 1.02x | 7.2 / 20.0 | `lightning_wings` |
| 22 | `achiko` | **ACHIKO** | Ưng Thủ Vân Lâm | Đa Năng · A+ | 4★ | 201 | 30 | Vật lý | 6 / 10 | 392 | 1.04x | 5.6 / 16.0 | `hawk_bow` |
| 23 | `kohano` | **KOHANO** | Ẩn Ảnh Gậy Sắt | Sát Thủ · S | 5★ | 220 | 30 | Vật lý | 8 / 10 | 412 | 1.06x | 10.0 / 12.0 | `iron_bat` |
| 24 | `enader` | **ENADER** | Ảo Ảnh Xạ Thủ | Xạ Thủ · S+ (`0.25×` Gacha) | 4★ | 200 | 28 | Vật lý | 8 / 12 | 350 | 1.05x | 10.0 / 17.0 | `tactical_pistol` |
| 25 | `takiiro` | **TAKII-RO** | Chúa Tể Trọng Lực | Đa Năng · S+ | 6★ | 225 | 30 | Lai | 11 / 17 | 376 | 1.04x | 11.0 / 22.0 (`R: 18.0`) | `gravity_sigil` |
| 26 | `centone` | **CENTONE** | Đại Tông Sư Âm Thoa | Xạ Thủ · S+ | 5★ | 218 | 31 | Vật lý | 8 / 14 | 382 | 1.05x | 5.8 / 11.0 (`R: 12.0`) | `resonance_fork` |
| 27 | `boeshoko` | **BOESHOKO** | Hộ Vệ Song Côn | Đấu Sĩ · A+ | 4★ | 252 | 31 | Vật lý | 17 / 11 | 356 | 1.04x | 5.0 / 10.0 | `twin_tonfa` |

---

## 2. Phân Bổ Chất Tướng (Role Balance) & Hạng (Tier Split)

- **Theo Role (27 tướng):**
  - **Đấu Sĩ (`fighter` — 5 tướng):** `ronin`, `takayo`, `kensei`, `aodawa`, `boeshoko`
  - **Sát Thủ (`assassin` — 6 tướng):** `kazetsu`, `alkone`, `nagozae`, `chind`, `mujinkafu`, `kohano`
  - **Xạ Thủ (`marksman` — 5 tướng):** `denrai`, `huyiyang`, `veldris`, `enader`, `centone`
  - **Pháp Sư (`mage` — 5 tướng):** `aether`, `chronos`, `zhiming`, `futugo`, `moutte`
  - **Triệu Hồi (`summoner` — 2 tướng):** `gnyx`, `oceanor`
  - **Đa Năng (`hybrid` — 4 tướng):** `juraen`, `tfuneon`, `achiko`, `takiiro`
- **Theo Hạng (27 tướng — Phương án A giảm lạm phát):**
  - **SS (3 tướng — Gacha/40 Mảnh):** `chind`, `mujinkafu`, `zhiming`
  - **S+ (5 tướng — Gacha/40 Mảnh):** `centone`, `chronos`, `enader` (`gachaWeight: 0.25`), `kensei`, `takiiro`
  - **S (6 tướng — `12,750` Souls):** `alkone`, `denrai`, `kohano`, `moutte`, `ronin`, `tfuneon`
  - **A+ (6 tướng — `7,200` Souls):** `achiko`, `aodawa`, `boeshoko`, `gnyx`, `juraen`, `takayo`
  - **A (4 tướng — `3,900` Souls):** `huyiyang`, `nagozae`, `oceanor`, `veldris`
  - **B (3 tướng — `1,800` Souls; `kazetsu` miễn phí khởi đầu):** `aether`, `futugo`, `kazetsu`

> **Lưu ý mở rộng:** Mọi tướng mới bắt buộc khai báo hồ sơ tiến cấp 5 bậc tại `HERO_PROGRESSION_REGISTRY` (`src/game/features/heroProgression.ts`) — TypeScript kiểm tra exhaustive theo `CharacterId`. Không thêm thuần `tank` hay `support`.

---

## 3. Bản Đồ Module Code Của Từng Nhóm Tướng

- **5 Tướng Khởi Nguyên (`ronin`, `alkone`, `denrai`, `chind`, `aether`):** Tách module riêng tại `src/game/heroes/ronin.ts`, `alkone.ts`, `denrai.ts`, `chind.ts` (kèm `chindMarks.ts`) và `aether.ts`; nối host adapter mỏng trong `src/game/engine.ts`, VFX trong `src/game/vfx.ts`, kiểm chứng bởi `tests/wave0Heroes.test.mjs`.
- **Đợt 1 (`kazetsu`, `gnyx`, `juraen`, `mujinkafu`):** Tách riêng tại `src/game/heroes/kazetsu.ts`, `gnyx.ts`, `juraen.ts`, `mujinkafu.ts`.
- **Đợt 2 (`takayo`, `oceanor`, `huyiyang`, `kensei`, `chronos`, `nagozae`, `zhiming`, `tfuneon`, `veldris`):** Tách riêng tại `src/game/heroes/<id>.ts` (kèm `kenseiQ.ts`, `sharedSkills.ts`), HUD pill đa hình qua `src/game/features/heroStatusPills.ts` + `src/components/NewHeroStatusPills.tsx`, AI Duelist tại `src/game/features/duelAiNewHeroes.ts` & `duelAiWave2Heroes.ts`.
- **Phe Sơn Lâm (`futugo`, `aodawa`, `moutte`, `achiko`):** Dữ liệu theo vai trò trong `src/data/heroes/`. Logic kỹ năng nằm tại `src/game/heroes/sonLam.ts`, `sonLamAttacks.ts`, `futugoBalance.ts`, `aodawa.ts`, `moutte.ts`, `achiko.ts`; đồ họa riêng tại `src/game/render/sonLamVisuals.ts`, `sonLamEffects.ts`, `aodawaVisuals.ts`, `moutteVisuals.ts`.
- **Đợt 3 (`kohano`, `enader`, `takiiro`):** Module độc lập tại `src/game/heroes/kohano.ts`, `enader.ts`, `takiiro.ts` cùng test tự động `tests/kohanoEnader.test.mjs`, `tests/takiiro.test.mjs`.
- **Đợt 4 (`centone`, `boeshoko`):** Logic & attack spec tại `src/game/heroes/centone.ts`, `src/game/heroes/boeshoko.ts`; hoạt ảnh & đồ họa riêng tại `src/game/rig/signaturePose.ts`, `src/game/render/signatureHeroVisuals.ts`; test tự động `tests/centoneBoeshoko.test.mjs`.

---

## 4. Tóm Tắt Cơ Chế Độc Quyền Của Toàn Bộ 27 Tướng

1. **RONIN (`S · 3★`):** Kiếm Ý 5 đòn phóng Song Sóng Hỏa Kiếm (+12 HP, +15% tốc chạy). Q mở rộng tầm nhìn +40%, treo giữa trời tối đa 7s để người chơi tự chỉ chuột bắn 15 kiếm; nếu hết 7s không bắn thì đáp đất choáng 5m & hoàn 90% CD. Sau khi đòn thường mặt đất gây sát thương, Ronin có thể nối E hoặc né ngay khi hết khung đánh. Đòn hụt hoặc bị chặn phải thu kiếm hết nhịp trước khi dùng E hoặc né. Hồi đánh thường vẫn được tính.
2. **ALKONE (`S · 6★`):** Phi đao Tam Giác Ngược (▽) choáng `0.65s` (Boss chậm `25%` `1.5s`) + `[R]` tốc biến tới dao; nhặt đủ 3 dao nổ X-Cross, gắn Huyết Ấn & Huyết Nhãn (`+12%` ST, đốt `12/s`). Q Huyết Nộ 5s giảm `30%` ST vật lý nhận vào, hút máu `5–9%`, chạm 6 tầng tăng `+38%` ST Huyết Nộ.
3. **DENRAI (`S · 5★`):** Ổ 6 viên, né để nạp đầy; viên cuối có sát thương cơ bản cao hơn 20%. Bắn thường 360° theo chuột tới ~27.5m và ưu tiên đồng xu đang bay. Lùi kích Tiêu Điểm 11s (+30% tầm nhìn, xuyên khiên). E tung xu cao (tối đa 3.4s) + ẩn thân 2.4s (miễn ST/ghim, +50% tốc chạy, +20% tầm nhìn, bắn thường giữ ẩn thân); vùng xanh gây Độc leo thang `10→20%/s`, vùng đỏ tự phản khi hết ẩn thân. Q kết thúc ẩn thân rồi bắn 12 phát xuyên mọi địch tới ~34.4m (+25% tầm nhìn).
4. **CHIND (`SS · 7★`):** Thiết kế ngoại hình SS lạnh lùng (mặt nạ góc cạnh, áo khoác quý tộc obsidian, bao kiếm uốn, nón Kasa viền lam khi Dị Thể). Dưới 20% HP hóa Dị Thể (`+15%` ST, `-10%` CD). ATK `36`, `damageMult 1.32`, tốc chạy `446`, quăng xích nhanh hơn (`1.00x`), **E Radar `11.5m`** (`575px`) không auto-aim. Q tạo `34` hoa anh đào khắp sàn `100m`, LMB tiến đánh / gắn **Vết Cắt Sát** (7 vết nổ máu & `-30%` chiến đấu `9s`), RMB biến hoa né, `[F]` gọi hoa, `[R]` bê ném.
5. **AETHER (`B · 2★`):** Toàn bộ ST Phép. E Lôi Quang 360° giữ chuột xoay quanh người (+15% xuyên GP, chậm 40%). Q cắm trượng bay tự do `[W/S]` trong 7s bão sét kèm khiên hộ thể.
6. **KAZETSU (`B · 2★ · Miễn phí`):** Phong Lực 0–100 phóng Lốc Xoáy hất tung (choáng 0.2s). E lướt xuyên đạn hoàn 40% CD. Q tạo bão tại con trỏ gây ST mỗi 0.45s rồi quay chém 8 nhát (tối thiểu 0.15s giữa hai lần trúng/mục tiêu; nhát cuối choáng 0.5s). Trong PvP LAN, đối thủ chịu choáng theo từng nhịp trúng.
7. **G-NYX (`A+ · 6★`):** Điều khiển Hình Nhân (120 HP, 78% ST) nối 10 sợi chỉ (`[R]` đổi Theo Chân / Giữ Chỗ). Kẹp Chỉ +55% ST & Choáng 0.8s. Q Sân Khấu Rối Ma trói tối đa 10 địch lan 62% ST (Độc Diễn 1 mục tiêu/Boss +38% ST trực tiếp).
8. **JURAEN (`A+ · 6★`):** Quản lý Đạn (0–4) và Nhiệt (0–100), `[R]` đổi Thương ↔ Pháo, `[F]` tăng 30% tốc chạy 3s (CD 9s). Thương xa thêm 8%; Pháo bắn xa 16.1m, xuyên 30% giáp. E Thương mở +50% tầm nhìn vừa di chuyển vừa ngắm (ẩn dấu ngắm với đối thủ LAN); E Pháo móc xa 11m. Q ngắm radar tầm 23.6m (tốc quét giảm 10%), trúng đầu kết liễu tức thì; giáo tự rơi về sau 2s chờ nhặt. Trúng đòn liên tiếp trong 0.75s có 25% kháng gián đoạn.
9. **MUJINKAFU (`SS · 7★`):** Đánh thường tốn 14 Mana Kiếm Khí (lướt 18) và gắn Vết Trảm Ẩn; bấm `[R]` Tra Kiếm kích nổ (Nhất Thiểm +25% ST). E để lại Ảnh Kiếm 4.5s. Q vẽ tối đa 9 nét trong 3.7s (PvE) / 2.4s (PvP), tăng 40% tầm nhìn và chiều dài nét; nét thường chém gây ST + choáng 1s, giao điểm kích nổ cộng dồn.
10. **TAKAYO (`A+ · 3★`):** Combo 4 đòn luân phiên hai tay (Hit 3 Uppercut 115% ATK hất tung). E Vật Ngã giảm 20% ATK địch 10s. Q biến hình Robot Đại Cỡ 10s (+85 Giáp, +45 GP, +8% tốc chạy, ánh vàng miễn gián đoạn/CC/DoT, chỉ nhận ST trực tiếp), đáp đất gây Địa Chấn, E đổi thành Đấm Tên Lửa theo chuột (choáng 1.35s).
11. **OCEANOR (`A · 3★`):** Đánh thường xa thêm 10%, gắn Thủy Ấn tăng ST cho E Tia Sét Đại Dương. Q Cá Mập Trắng lớn hơn 45% săn toàn sàn đấu và kéo mọi mục tiêu đủ điều kiện xuyên qua Oceanor (kể cả đối thủ PvP) rồi đâm xiên nổ sét; né đúng lúc chạm lượt về có 40% thoát cú gắp.
12. **HUYIYANG (`A · 3★`):** Ném tự do 100% không khóa mục tiêu. Pháo Đỏ parabol AoE (mỗi 3 quả tung Tam Liên Pháo, 4 tầng Ngòi Nổ kích Nổ Dây Chuyền). E Tràng Pháo 6 tiếng phá giáp. Q Long Pháo vào thế căn lực (+45% tầm nhìn đến hết loạt pháo), giữ LMB thả lên trời (Mưa Pháo Hoa) hoặc bắn ngang (Công Phá điểm va chạm).
13. **KENSEI (`S+ · 6★`):** Đòn thường combo 3 nhát rồi nghỉ 1s; có 50% kháng khựng + `[F]` Giải Khống (`24s` CD). E Tuyệt Phản Parry `0.24s` chặn 100% ST, phản Sóng Chân Không & reset CD E. Q tốn `50` NL, hồi `11s`: mở Kiếm Vực 4.5s, bỏ hồi đánh thường, tăng 25% tốc chạy, 10% choáng 0.35s/nhát và nới Parry lên `0.40s` (bấm Q trong miền nối đánh thường; không refresh miền, không bất tử).
14. **CHRONOS (`S+ · 5★`):** Có 50% kháng khựng + `[F]` Giải Khống (`24s` CD). Bóng Thời Gian lưu vị trí & HP của 3.5s trước. E tua ngược về bóng & hồi 70% HP đã mất. Q Đóng Băng Thời Gian `1.5s` dừng toàn bộ địch/đạn/hazard đối thủ, tích toàn bộ ST nổ dồn 1 lần (+25%, Boss ×0.7).
15. **NAGOZAE (`A · 5★`):** Né / E để lại Bóng Đen (tối đa 3 bóng, 6s) tự lặp lại đòn đánh sau `0.25s` (45% ST/bóng). E hoán đổi vị trí với Bóng khi trỏ chuột vào bóng. Q 3 bóng hợp kích 6 nhát chữ X.
16. **ZHIMING (`SS · 7★`):** Kiếm Cổ gắn Rượu Độc + Tiểu Long lửa. `Nhảy + E` uống rượu hóa Túy Kiếm → `E` mặt đất phun rượu vào lửa Tiểu Long thổi bùng Tửu Hỏa cực đại (hết giờ không thổi bị Ngấm Rượu chậm 30%). Q vẽ đường Cự Long Lửa trong 2s (`+45%` tầm nhìn và độ dài nét, ẩn đường vẽ với đối thủ PvP LAN).
17. **TFUNEON (`S · 5★`):** Có 50% kháng khựng + `[F]` Giải Khống (`24s` CD). Tự đổi cự ly (`<=1.5m` Dùi Cui + Khiên SWAT giảm 22% ST ↔ `>1.5m` Súng Trường 6 viên). Giữ E / `[R]` Thủ Sâu phản 15% ST tích Thanh Ức Chế 100 cường hóa E/Q (không dùng tự hồi 15% HP + 25% Giáp). Air E Đập Đầu Choáng 2s. Q gần đập Khiên + Dùi Cui 190% BaseAtk / Q xa rút Tiểu Liên quá nhiệt.
18. **VELDRIS (`A · 4★`):** Nỏ Ray Nhật Thực bắn 360° theo vị trí chuột kèm 2-Bone IK. Mỗi phát gắn **Dấu Khóa Tiễn** (tối đa 3 tầng); bắn xa `>5m` nhận bonus sát thương cự ly; phát thứ 3 phóng **Tiễn Xuyên Giáp** xuyên toàn hàng; đủ 3 tầng tự **Kích Nổ Khóa Tiễn** (phá Giáp Thế + hoàn CD chiêu E; Cấp 5 bắn thêm tiễn phản xạ). E Lộn Ngược Móc Dây ghim chốt từ trường (chỉ đưa tia vệ tinh vào hàng chờ khi E trúng địch). Q Vệ Tinh Nhật Thực oanh kích đúng ID đã ghim kèm Siêu Tiễn ngang theo hướng ngắm.
19. **FUTUGO (`B · 2★` · Sơn Lâm):** HP gốc `260`, Giáp/GP `16/24`, `reachMult 1.15`. Bắn Hạt Mầm xa `15m` (98% ATK) gắn tối đa 3 tầng Hạt Mầm (5s; Cấp 2 là 6s). E dựng Bụi Gai (`180` độ bền, `6s`, CD `5.4s`, cao `135px`) chắn **cả đạn xuyên lẫn đòn cận chiến** và phản `20%` sát thương gai. Q Cổ Mộc Trỗi Dậy gọi 3 đợt rễ cách nhau 0.3s tại tầm ngắm `11.6m` (`580px`, 90% ATK/đợt, bán kính 145px, slow 1.1s), kích nổ mỗi Hạt Mầm thêm 48% ATK (Boss ×0.7).
20. **AODAWA (`A+ · 3★` · Sơn Lâm):** Tầm nhìn thường +15%. Combo 3 đòn Đại Đao (`40 → 45 → 61`, Air `47`), mỗi đòn thường có 25% gây thêm ST chuẩn (35% ATK; Cấp 2 tăng tỉ lệ lên 32%). Đòn chọc cuối hoặc E trúng tích tối đa 3 tầng Thế Sơn. E Thạch Trấn (`12s`, +35% tầm nhìn) nhảy đập 180% ATK (+30% burst, slow 20% 3s). Q Địa Mạch Phá (`15s`) vừa đi vừa đặt tối đa 7 cột đá (cao thêm 4m/cột, đỉnh tối đa 9m; chặn lướt/dịch chuyển, đứng thêm 6s sau lượt dựng), mỗi cột gây 255% ATK + 25 (+78% ATK/Thế Sơn, Boss ×0.7).
21. **MOUTTE (`S · 4★` · Sơn Lâm):** Trang phục Lôi Vũ; đánh thường luân phiên hai tay tầm 7m. E Lôi Bộ (`7.2s`) lao tối đa `15m` (`750px`) cấp khiên 10% HP (5s), phát nổ khi lao trúng (`290%` ATK phép, làm chậm 1.6s) và để lại vệt điện 2s giật nhẹ mỗi 0.4s (nhịp đầu 12% ATK phép, tăng dần; Moutte chịu nửa ST giật phụ). Q Sư Điểu Lôi Quang (`20s`) mở vòng ngắm 16m **tối đa `5s`** (tự tan biến nếu không khóa mục tiêu và hồi 10s, +20% tầm nhìn), ghim địch rồi bấm Q/Click trong 3s để bắn Sư Điểu xuyên né gây `340%` ATK phép + làm chậm 2.2s (hụt/hủy hồi 50% CD = 10s).
22. **ACHIKO (`A+ · 4★` · Sơn Lâm):** Tên vật lý đặt Dấu Săn (5s); nội tại ẩn gây thêm 62% ATK ở mũi tên thứ 3 trên cùng Dấu Săn (Boss ×0.7). E Ưng Truy (`5.6s`) hiện trước đường bay ưng tối đa 13m, đánh dọc đường gây rỉ máu 3 nhịp/3s. Q Thiên Không Liệp (`16s`) mở +40% tầm nhìn, ngắm tối đa 2.4s thả đại tiễn tầm 120m xuyên giáp/khiên/vật cản gây choáng 2s (Boss làm chậm), sau đó nhận +45% tốc bắn & +10% hút máu trong 5s (Cấp 4 là 6.5s).
23. **KOHANO (`S · 5★`):** Sát Thủ thuần streetwear. Gậy Bóng Chày Sắt combo 5 nhịp (nhịp cuối `×2` ST, hồi `0.7s`). E (`10s`) lộn sau né đòn rồi lao theo chuột gây xuất huyết + **Khóa Tuyệt Chiêu Q `2.8s`** và mở cửa sổ `[R]` Bật Ngược Thoát Thân; `[F]` Tốc Biến (`12s`). Q Siết Cổ 1v1 (`100` NL, `12s`, không gọi phân thân) tăng `+25%` tốc chạy, tăng né và `+20%` kháng CC, lao tới địch gần chuột khóa siết cổ 1v1 kèm 2 dư ảnh holographic (thuần VFX); giữ `LMB` tăng ST, địch nhấn `E` kháng cự; vỡ kháng cự giáng gậy `×1.5` chí mạng + choáng `2s` (Boss đổi thành đột kích dư ảnh làm chậm `25%` 3s + nổ `×1.5` CRIT × `0.7`).
24. **ENADER (`S+ · 4★ · Hiếm 0.25×`):** HP gốc `200`, tốc chạy `350`. Súng Lục `8` viên (tầm `25m`, nhịp `0.15s`, nạp `2.0s` / `1.7s` ở Cấp 2). E Ảo Ảnh Thành Phố ép nền đô thị đêm (đồng bộ cả PvP), triệu hồi **`10` NPC thường dân (`70 HP`/NPC, tổng `700 HP`)** chắn đạn/chiêu, tăng **`+14%` tốc chạy**, giảm **`30%` thời gian nạp súng lục** (`1.4s`; Cấp 2 còn `1.19s`) và mở rộng `+40%` tầm nhìn (GSAP, khóa biên `5000px`). Ảo ảnh chỉ tan và bắt đầu hồi E (`10s`) khi cả `10` NPC bị hạ. Q Scouter Sniper (`100` NL, `17s`, yêu cầu E đang bật) bỏ balo, đeo Scouter bắn tỉa railgun không thể né toàn bản đồ mỗi `2.0s` (kế thừa `+40%` tầm nhìn của E, không cộng dồn); bấm **`[R]`** chuyển qua lại giữa Súng Tỉa và Súng Lục trong Thành Phố.
25. **TAKII-RO (`S+ · 6★`):** HP gốc `225`, ATK `30`, Giáp/GP `11/17`, tốc chạy `376`, **tầm nhìn mặc định `-15%`**. Nội tại **Xiềng Trọng Lực**: đòn thường dạng gốc bắn tia lục xoắn kép xa `15m` theo chuột; đủ `6` đòn trói `1.5s` (Boss: Làm Chậm `25%`) và giảm `12%` Giáp/GP `4s` (`-18%` & `+1.5` NL/tia ở Cấp 2). **E Ấn Kéo Vô Hình (`11s`)**: ghim địch gần chuột trong `14m`, cảnh báo `0.28s` rồi kéo thật (cả PvE lẫn PvP qua carry sync) về trước nện **100% Crit + `+25%` Crit DMG** (Boss ép tại chỗ + Làm Chậm `25%`). **R Không Gian Lực Trường (`12s` buff · `18s` CD sau buff)**: chuyển LMB sang Quyền Đá 3 nhịp với VFX xung chấn không gian (`+12%` tốc đánh) + mở **Nghiền Cầu Đá** (ICD `6s`, tối đa `2` lần/buff, đòn mở đầu Vàng ✦ Parryable `0.24s`). **Q Thiên Thạch Vô Trọng (`100` NL, `22s`)**: đặt Vùng Vô Trọng `10m`/`4m` (`2.2s`), bay lên mở **`+55%` tầm nhìn** (tăng mạnh từ `-15%`), nhận khiên tạm `15%` HP hiện tại (`22%` ở Cấp 5, mất khi đáp đất, không bất tử) rồi thả thiên thạch Đỏ ⚠ Không Thể Chặn.
26. **CENTONE (`S+ · 5★`):** HP gốc `218`, ATK `31`, Giáp/GP `8/14`, tốc chạy `382`. Nội tại **Cộng Hưởng & Hòa Âm**: đòn đánh và kỹ năng gây thêm **`+28%` ST** (Lv.2: `+34%`) lên mục tiêu cách `4–8m` (`200–400px`) hoặc đứng trong vùng Trụ Âm, tích 3 tầng **Hòa Âm** kích nổ **Vỡ Âm** (`-1.0s` CD E). **Tam Âm** bắn ngang `3` nhịp xuyên địch tầm `11.6–12m` (`580–600px`, `1` nhịp trên không, xuyên Trụ Âm kích **Dội Âm**). **E Nghịch Âm Chấn Ba (`5.8s`)**: lùi nhanh (`lungeSpeed -860`) phóng sóng đẩy địch tầm `10.8m` (`540px`) kèm làm chậm `2.0s` (Lv.4: `2.8s`). **`[R]` Trụ Cộng Hưởng (`12s`)**: đặt trụ `7s` (Lv.4: `8.5s`) dội âm & mở vùng Cộng Hưởng; bấm `[R]` lần 2 kích nổ AoE (Choáng `0.8s`, Boss chậm `25%`). **Q Tuyệt Âm Tuyến (`100` NL, `11s`)**: tụ lực `0.45s` bắn xuyên hàng địch tầm `19m` (`950px`; Lv.5 xuyên Trụ kích **Siêu Dội Âm**).
27. **BOESHOKO (`A+ · 4★`):** HP gốc `252`, ATK `31`, Giáp/GP `17/11`, tốc chạy `356`. Nội tại **Tá Lực**: Phản Đòn (`perfect_deflect`) hoặc đánh trúng nhịp `3` (*Liên Côn*) nhận **Tá Lực** trong `5s`; chiêu **E** hoặc **Q** kế tiếp tiêu lực khi xuất chiêu để tăng **`+30%` ST**. Mọi đòn trúng gây **Tích Điện** rút **`10 HP/s`** trong `5s` (**`16 HP/s`** với nhịp `3` / `E` / `Q`, kèm Tê `1.5s`; Boss `×0.7`). **Liên Côn** `3` nhịp (`22/25/34`, Air `28`). **E Xung Trúc (`5s`)**: lao tới thúc song côn `3m` (`125` rangeX, `46`). **Q Hỏa Luân Phá (`100` NL, `10s`)**: xoay song côn quét cả hai phía trong `4m` (`200px`, `86`).
