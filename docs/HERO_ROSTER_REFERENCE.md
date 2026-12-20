# STICKMAN BATTLE — Bảng Tra Cứu Toàn Bộ 25 Nhân Vật (Hero Roster Reference)

> Nguồn dữ liệu thực tế trích xuất từ hệ thống JSON chia nhóm (`src/data/heroes/*.json`, nạp qua `src/data/dataRegistry.ts` → `src/game/classes.ts`). Dùng làm bảng tra cứu nhanh khi cân bằng DPS, thiết kế trang bị/ngọc, viết AI Duelist hoặc thiết kế tướng thứ 19+.

---

## 1. Bảng Tổng Hợp Chỉ Số Gốc (25 Tướng)

| # | ID | Tên | Danh Hiệu | Role · Hạng | Sao ★ | HP | Base ATK | Loại ST | Giáp / GP | Tốc Chạy | Tốc Đánh | CD E / Q (s) | Vũ Khí (`weaponStyle`) |
| :-: | :--- | :--- | :--- | :--- | :-: | :-: | :-: | :--- | :-: | :-: | :-: | :-: | :--- |
| 1 | `ronin` | **RONIN** | Lãng Khách Trường Kiếm | Đấu Sĩ · S | 3★ | 255 | 31 | Vật lý | 22 / 15 | 364 | 1.04x | 5.4 / 9.6 | `longsword` |
| 2 | `alkone` | **ALKONE** | Huyết Đao Hành Giả | Sát Thủ · S+ | 6★ | 205 | 31 | Vật lý | 10 / 12 | 370 | 1.04x | 7.2 / 9.6 | `throwing_daggers` |
| 3 | `denrai` | **DENRAI** | Xạ Thủ Cao Bồi | Xạ Thủ · S | 5★ | 210 | 25 | Vật lý | 0 / 8 | 385 | 1.05x | 6.2 / 9.6 | `revolver` |
| 4 | `chind` | **CHIND** | Xích Ảnh Dị Sát | Sát Thủ · SS | 7★ | 225 | 34 | Vật lý | 0 / 10 | 405 | 0.88x | 7.8 / 9.6 | `chain_spear` |
| 5 | `aether` | **AETHER** | Lôi Tinh Pháp Sư | Pháp Sư · B | 2★ | 205 | 29 | Phép | 5 / 25 | 355 | 0.96x | 12.0 / 20.4 | `magic_staff` |
| 6 | `kazetsu` | **KAZETSU** | Phong Lưu Kiếm Khách | Sát Thủ · B | 2★ | 218 | 26 | Vật lý | 2 / 6 | 410 | 0.935x | 6.0 / 14.4 | `wind_katana` |
| 7 | `gnyx` | **G-NYX** | Chủ Nhân Con Rối | Triệu Hồi · S | 6★ | 218 | 29 | Phép | 6 / 16 | 356 | 0.98x | 7.2 / 16.8 | `puppet_strings` |
| 8 | `juraen` | **JURAEN** | Hiệp Sĩ Xích Thương | Đa Năng · S+ | 6★ | 235 | 25 | Lai | 12 / 8 | 360 | 1.00x | 6.6 / 12.0 | `gun_lance` |
| 9 | `mujinkafu` | **MUJINKAFU** | Vô Ảnh Kiếm Tôn | Sát Thủ · SS | 7★ | 190 | 24 | Vật lý | 0 / 6 | 420 | 1.18x | 8.4 / 16.8 | `invisible_blade` |
| 10 | `takayo` | **TAKAYO** | Chiến Giáp Titan | Đấu Sĩ · A+ | 3★ | 280 | 31 | Vật lý | 26 / 16 | 348 | 0.96x | 7.8 / 16.8 | `cyber_gauntlet` |
| 11 | `oceanor` | **OCEANOR** | Hải Vương Đinh Ba | Triệu Hồi · A+ | 3★ | 238 | 30 | Lai | 10 / 18 | 374 | 1.02x | 7.2 / 14.4 | `trident` |
| 12 | `huyiyang` | **HUYIYANG** | Bạo Pháo Hoa Đăng | Xạ Thủ · A | 3★ | 215 | 28 | Lai | 5 / 10 | 394 | 1.08x | 6.6 / 13.2 | `firecrackers` |
| 13 | `kensei` | **KENSEI** | Vô Kiếm Phản Đao | Đấu Sĩ · S+ | 6★ | 240 | 29 | Vật lý | 14 / 10 | 374 | 1.00x | 5.4 / 0 | `nodachi_parry` |
| 14 | `chronos` | **CHRONOS** | Thời Không Thuật Sư | Pháp Sư · S+ | 5★ | 205 | 28 | Phép | 6 / 22 | 364 | 1.02x | 9.6 / 19.2 | `chrono_clock` |
| 15 | `nagozae` | **NAGOZAE** | Ảnh Độn Phân Thân | Sát Thủ · S | 5★ | 196 | 26 | Vật lý | 4 / 8 | 422 | 1.18x | 6.6 / 15.6 | `shadow_kunai` |
| 16 | `zhiming` | **ZHIMING** | Thần Long Kiếm Pháp Sư | Pháp Sư · SS | 7★ | 210 | 29 | Lai | 6 / 16 | 382 | 1.06x | 7.2 / 15.6 | `dragon_alcohol_sword` |
| 17 | `tfuneon` | **TFUNEON** | Đặc Nhiệm Lá Chắn SWAT | Đa Năng · S | 5★ | 255 | 31 | Vật lý | 27 / 18 | 360 | 1.00x | 5.94 / 12.96 | `swat_shield` |
| 18 | `veldris` | **VELDRIS** | Xạ Tiễn Bóng Nguyệt | Xạ Thủ · A | 4★ | 208 | 29 | Vật lý | 4 / 8 | 396 | 1.08x | 5.6 / 10.5 | `railbow` |
| 19 | `futugo` | **FUTUGO** | Pháp Sư Gieo Mầm | Pháp Sư · B | 2★ | 230 | 27 | Phép | 8 / 18 | 350 | 1.06x | 5.6 / 12 | `seed_staff` |
| 20 | `aodawa` | **AODAWA** | Đao Thủ Thế Núi | Đấu Sĩ · A+ | 3★ | 266 | 34 | Vật lý | 19 / 9 | 340 | 0.95x | 12 / 15 | `stone_cleaver` |
| 21 | `moutte` | **MOUTTE** | Pháp Sư Cánh Sét | Pháp Sư · S+ | 4★ | 215 | 35 | Phép | 7 / 16 | 362 | 1.02x | 4.5 / 20 | `lightning_wings` |
| 22 | `achiko` | **ACHIKO** | Ưng Thủ Vân Lâm | Đa Năng · S | 4★ | 201 | 34 | Vật lý | 6 / 10 | 392 | 1.04x | 5.6 / 16.0 | `hawk_bow` |
| 23 | `kohano` | **KOHANO** | Ẩn Ảnh Gậy Sắt | Sát Thủ · S+ | 5★ | 220 | 30 | Vật lý | 8 / 10 | 412 | 1.06x | 10.0 / 12.0 | `iron_bat` |
| 24 | `enader` | **ENADER** | Ảo Ảnh Xạ Thủ | Xạ Thủ · SS (0.25× Gacha) | 4★ | 200 | 28 | Vật lý | 8 / 12 | 350 | 1.05x | 10.0 / 17.0 | `tactical_pistol` |
| 25 | `takiiro` | **TAKII-RO** | Chúa Tể Trọng Lực | Đa Năng · SS | 6★ | 225 | 30 | Lai | 11 / 17 | 376 | 1.04x | 11.0 / 22.0 (R: 18.0) | `gravity_sigil` |

**ACHIKO:** Tên thường là đạn bay có thân, lông và đầu mũi. Ưng Truy hiện đường bay trước khi thả ưng, tầm tối đa 13 m (+25%). Ưng đánh dọc đường bay, gây rỉ máu 3 nhịp trong 3 giây. Thiên Không Liệp mở góc nhìn 40%, cho ngắm trong 2,4 giây và phóng một đại tiễn có tầm 120 m. Đại tiễn xuyên giáp, khiên và vật cản, gây choáng 2 giây lên mục tiêu thường. Sau khi bắn, Achiko nhận +45% tốc bắn và +10% hút máu trong 5 giây.

---

## 2. Phân Bổ Chất Tướng (Role Balance)

- **Đấu Sĩ (`fighter` — 4 tướng):** `ronin`, `takayo`, `kensei`, `aodawa`
- **Sát Thủ (`assassin` — 6 tướng):** `kazetsu`, `alkone`, `nagozae`, `chind`, `mujinkafu`, `kohano`
- **Xạ Thủ (`marksman` — 4 tướng):** `denrai`, `huyiyang`, `veldris`, `enader`
- **Pháp Sư (`mage` — 5 tướng):** `aether`, `chronos`, `zhiming`, `futugo`, `moutte`
- **Triệu Hồi (`summoner` — 2 tướng):** `gnyx`, `oceanor`
- **Đa Năng (`hybrid` — 4 tướng):** `juraen`, `tfuneon`, `achiko`, `takiiro`

> **Lưu ý mở rộng:** Mọi tướng mới bắt buộc khai báo hồ sơ tiến cấp 5 bậc tại `HERO_PROGRESSION_REGISTRY` (`src/game/features/heroProgression.ts`) — TypeScript kiểm tra exhaustive theo `CharacterId`. Không thêm thuần `tank` hay `support`.

---

## 3. Bản Đồ Module Code Của Từng Nhóm Tướng

- **5 Tướng Khởi Nguyên (`ronin`, `alkone`, `denrai`, `chind`, `aether`):** Logic chính trong `src/game/engine.ts` + VFX trong `src/game/vfx.ts`.
- **Đợt 1 (`kazetsu`, `gnyx`, `juraen`, `mujinkafu`):** Tách riêng tại `src/game/heroes/kazetsu.ts`, `gnyx.ts`, `juraen.ts`, `mujinkafu.ts`.
- **Đợt 2 (`takayo`, `oceanor`, `huyiyang`, `kensei`, `chronos`, `nagozae`, `zhiming`, `tfuneon`):** Tách riêng tại `src/game/heroes/<id>.ts`, hỗ trợ HUD pill tại `src/components/NewHeroStatusPills.tsx`, và AI Duelist tại `src/game/features/duelAiNewHeroes.ts` & `src/game/features/duelAiWave2Heroes.ts`.
- **Phe Sơn Lâm:** Dữ liệu nằm theo vai trò trong `src/data/heroes/`. Logic kỹ năng và thông số đòn đánh nằm ở `src/game/heroes/sonLam.ts` và `sonLamAttacks.ts`. Dáng đứng, vũ khí và hiệu ứng có module riêng trong `src/game/render/`.

---

## 4. Tóm Tắt Cơ Chế Độc Quyền Của 25 Tướng

1. **RONIN:** Kiếm Ý 5 đòn phóng Song Sóng Hỏa Kiếm (+12 HP, +15% tốc chạy). Q treo giữa trời 7s tự chỉ chuột bắn 15 kiếm; không bắn đáp đất choáng 5m & hoàn 90% CD.
2. **ALKONE:** Phi đao Tam Giác Ngược (▽) + `[R]` tốc biến tới dao; nhặt đủ 3 dao nổ X-Cross & Huyết Nhãn (+20% ST). Q Huyết Nộ 5s miễn ST vật lý, đánh vô hạn, 6 đòn kích 100% CRIT.
3. **DENRAI** có ổ 6 viên, né để nạp đầy. Bắn thường theo chuột tới khoảng 27,5m và ưu tiên đồng xu đang bay. Lùi kích Tiêu Điểm 11 giây (+30% tầm nhìn, xuyên khiên). Viên cuối có sát thương cơ bản cao hơn 20%. E tung xu cao trong tối đa 3,4 giây. Denrai ẩn thân trong 2,4 giây, miễn sát thương và ghim, tăng 50% tốc chạy và 20% tầm nhìn. Bắn thường giữ ẩn thân. Vùng xanh gây Độc leo thang 10→20%/s. Vùng đỏ tự phản khi hết ẩn thân. Q kết thúc ẩn thân rồi bắn 12 phát xuyên mọi địch trên đường đạn tới khoảng 34,4m và tăng 25% tầm nhìn.
4. **CHIND (7★):** Dưới 20% HP hóa Dị Thể (Nón Kasa + mắt lam). E Radar 10m không auto-aim. Q né đòn hoặc chiêu đầu tiên và tạo 34 hoa anh đào. Trúng đòn khi đã có hoa gây sát thương và làm mất toàn bộ hoa. LMB tiến đánh / gắn Vết Cắt Sát (đủ 7 vết tự siết nổ máu & -30% chiến đấu 24s), RMB tự biến sang hoa né đòn, `[F]` gọi hoa, `[R]` bê ném.
5. **AETHER:** Toàn bộ ST Phép. E Lôi Quang 360° giữ chuột xoay quanh người (+15% xuyên GP, chậm 40%). Q Cắm trượng bay tự do `[W/S]` trong 7s bão sét.
6. **KAZETSU (hạng B, mở khóa miễn phí):** Phong Lực 0–100 phóng Lốc Xoáy hất tung. E lướt xuyên đạn hoàn 40% CD. Q tạo bão tại con trỏ, gây sát thương mỗi 0,45 giây rồi quay chém 8 nhát với tối thiểu 0,15 giây giữa hai lần trúng trên mỗi mục tiêu. Trong PvP LAN, đối thủ chịu choáng theo từng nhịp trúng.
7. **G-NYX:** Điều khiển Hình Nhân (120 HP, 78% ST) nối 10 sợi chỉ (`[R]` đổi Theo Chân / Giữ Chỗ). Kẹp Chỉ +55% ST & Choáng. Q Sân Khấu Rối Ma trói 10 địch lan 62% ST (Độc Diễn Boss +38% ST).
8. **JURAEN (6★):** Quản lý Đạn (0–4) và Nhiệt (0–100), `[R]` đổi Thương ↔ Pháo. `[F]` tăng 30% tốc chạy trong 3 giây, hồi 9 giây. Đòn Thương xa thêm 8%. Pháo bắn xa 16,1m, xuyên 30% giáp. E cho vừa di chuyển vừa ngắm với tầm nhìn +50% và ẩn dấu ngắm với đối thủ PvP LAN. E dạng Pháo móc xa 11m. Q ngắm radar tầm 23,6m với tốc quét giảm 10%, bấm Đánh để phi hoặc Q để hủy. Giáo tự rơi về sau 2 giây chờ nhặt. Khi trúng đòn liên tiếp trong vòng 0,75 giây, Juraen có 25% cơ hội kháng gián đoạn.
9. **MUJINKAFU (7★)** có sát thương đánh thường tăng 10%. Đánh thường tốn 14 Mana Kiếm Khí và gắn Vết Trảm Ẩn. Bấm `[R]` Tra Kiếm kích nổ (Nhất Thiểm +25% ST). E để lại Ảnh Kiếm trong 4,5 giây. Q vẽ tối đa 9 nét trong 3,7 giây ở PvE hoặc 2,4 giây ở PvP, tăng 40% tầm nhìn và giới hạn chiều dài nét. Nét thường gây sát thương lên địch trên đường, giao điểm kích nổ. Cả hai người chơi PvP LAN thấy đường chém khi tra kiếm.
10. **TAKAYO:** Hit 3 Uppercut hất tung. E Vật Ngã giảm 20% ATK địch 10s. Q biến hình Robot Đại Cỡ 10 giây. Robot có +85 giáp, +45 giáp phép, +8% tốc chạy và chỉ nhận sát thương trực tiếp. Hai tay đấm luân phiên, đáp đất gây địa chấn và E đổi thành Đấm Tên Lửa theo chuột, choáng 1,35 giây.
11. **OCEANOR:** Đòn đánh thường xa thêm 10%, có vệt vụt theo mũi đinh ba. Thủy Ấn tăng sát thương E Tia Sét Đại Dương. Q Cá Mập Trắng lớn hơn 45%, săn mục tiêu toàn đấu trường và kéo mọi mục tiêu đủ điều kiện xuyên qua Oceanor, kể cả đối thủ PvP, rồi đâm xiên và ném nổ sét. Né đúng lúc cá mập chạm ở lượt về có 40% cơ hội thoát cú gắp.
12. **HUYIYANG:** **Ném tự do 100% không định vị/không khóa mục tiêu.** Pháo Đỏ parabol AoE (mỗi 3 quả tung Tam Liên Pháo, 4 tầng Ngòi Nổ kích Nổ Dây Chuyền). E Tràng Pháo 6 tiếng. Q Long Pháo: nhấn `Q` vào thế căn lực (di chuyển chậm 55%, nhấn `RMB`/`Esc`/`Shift` hủy không mất NL/CD), giữ Chuột trái tụ lực rồi thả để ném lên trời (Mưa Pháo Hoa) hoặc ném ngang (Công Phá điểm va chạm) kèm hoạt ảnh quăng pháo ba pha. Tầm nhìn tăng 45% từ lúc căn lực đến khi hết loạt pháo.
13. **KENSEI (6★):** Đòn thường có hồi 1,5 giây. E Tuyệt Phản Parry `0.24s` chặn 100% mọi ST, phản Sóng Chân Không & RESET ngay CD E. Q không hồi chiêu/tốn NL hoặc HP: mở Kiếm Vực 4.5s, nới Parry lên `0.40s` + Ảo Ảnh Phản Kiếm; bấm Q trong miền đánh thường theo nhịp 1.5s, không refresh miền hay cấp bất tử. [Bảng delta cân bằng](BALANCE_UPDATE_2026-12.md).
14. **CHRONOS:** Bóng Thời Gian lưu vị trí & HP của 3.5s trước. E tua ngược về bóng & hồi 70% HP đã mất. Q Đóng Băng Thời Gian 3.5s tích toàn bộ ST nổ dồn 1 lần (+25%).
15. **NAGOZAE:** Né / E để lại Bóng Đen (tối đa 3 bóng, 6s) tự lặp lại đòn đánh sau `0.25s` (45% ST/bóng). E có thể hoán đổi vị trí với Bóng. Q 3 bóng hợp kích 6 nhát chữ X.
16. **ZHIMING (7★):** Kiếm Cổ gắn Rượu Độc + Tiểu Long lửa. `Nhảy + E` uống rượu hóa Túy Kiếm → `E` mặt đất phun rượu vào lửa Tiểu Long thổi bùng Tửu Hỏa cực đại (hết giờ không thổi bị Ngấm Rượu chậm 30%). Q vẽ đường Cự Long Lửa trong 2 giây. Tầm nhìn và chiều dài đường vẽ tăng 40%. Đối thủ PvP LAN không thấy đường vẽ.
17. **TFUNEON:** Tự đổi cự ly (`<=1.5m` Dùi Cui + Khiên SWAT giảm 22% ST ↔ `>1.5m` Súng Trường 6 viên). Giữ E / `[R]` Thủ Sâu phản 15% ST tích Thanh Ức Chế 100 cường hóa E/Q (không dùng tự hồi 15% HP + 25% Giáp). Air E Đập Đầu Choáng 2s. Q gần đập Khiên + Dùi Cui 190% BaseAtk / Q xa rút Tiểu Liên quá nhiệt.
18. **VELDRIS (Hạng A · 5★ · Xạ Thủ):** Nỏ Ray Nhật Thực bắn 360° theo vị trí chuột kèm 2-Bone IK. Mỗi phát gắn **Dấu Khóa Tiễn** (tối đa 3 tầng); bắn xa `>5m` nhận bonus sát thương cự ly; phát thứ 3 phóng **Tiễn Xuyên Giáp** xuyên toàn hàng; đủ 3 tầng tự **Kích Nổ Khóa Tiễn** (phá mạnh Giáp Thế + hoàn CD chiêu E; mở khóa hiệu ứng nảy mục tiêu ở Cấp 5). E Lộn Ngược Móc Dây ghim chốt từ trường + bắn giật lùi tạo khoảng cách. Q Vệ Tinh Nhật Thực oanh kích chùm tia ray đa nhịp theo vị trí mục tiêu.
19. **KOHANO (Hạng S+ · 5★ · Sát Thủ thuần · Hoodie Streetwear đa sắc):** Đòn thường Gậy Bóng Chày Sắt combo 5 nhịp (nhịp cuối `×2` sát thương, hồi `0.7s`). E (`10s`) lộn sau né đòn rồi lao theo chuột gây xuất huyết + **Khóa Tuyệt Chiêu Q `2.8s`** (hiện đồng hồ đếm ngược cho cả hai người chơi) và mở cửa sổ `[R]` Bật Ngược Thoát Thân; `[F]` Tốc Biến (`12s`). Q Siết Cổ 1v1 (`100` NL, `12s`, không gọi phân thân) tăng `+25%` tốc chạy, tăng né và `+20%` kháng khống chế, lao thẳng tới địch gần con trỏ khóa siết cổ 1v1 kèm 2 dư ảnh holographic đan chéo (thuần VFX); giữ `LMB` tăng ST, địch nhấn `E` kháng cự; vỡ kháng cự giáng gậy `×1.5` chí mạng + choáng `2s` (Boss đổi thành đột kích dư ảnh làm chậm `25%` trong `3s` + nổ `×1.5` CRIT × `bossMarkScale = 0.7`). Nội tại Cấp 2–5 riêng (Cú Vung Gậy Sắt, Bước Hẻm Đêm, Đoạt Khí Săn Lẻ, Thức Tỉnh · Bóng Đêm Trùm Phố).
20. **ENADER (Hạng SS · 4★ · Xạ Thủ · Hiếm `gachaWeight: 0.25`):** HP gốc `200`, tốc chạy `350`. Đánh thường Súng Lục `8` viên (tầm `25m`, nhịp `0.15s`, nạp `2.0s` / `1.7s` từ Cấp 2). E Ảo Ảnh Thành Phố ép nền bản đồ thành đô thị đêm (đồng bộ cả PvP), triệu hồi **`10` NPC thường dân (`70 HP`/NPC, tổng `700 HP`)** chắn đạn/chiêu và **mở rộng `+40%` tầm nhìn bản đồ** (GSAP mượt, khóa chặt trong biên `5000px`, thu về ngay khi ảo ảnh tan/hết trận). Ảo ảnh chỉ tan và bắt đầu hồi E (`10s`) khi cả `10` NPC bị hạ. Q Scouter Sniper (`100` NL, `17s`, yêu cầu E đang bật) bỏ balo, kích hoạt kính Scouter 1 mắt + súng tỉa railgun không thể né tầm toàn bản đồ (giảm `10%` ST mỗi phát, tự kế thừa tầm nhìn `+40%` của E, không cộng dồn thêm), khóa tia laser đỏ, bắn mỗi `2.0s` để lại vệt trắng-cyan. Nội tại Cấp 2–5 riêng (Băng Đạn Chiến Thuật, Mạng Lưới Ảo Ảnh, Thấu Kính Scouter, Thức Tỉnh · Sát Thủ Bóng Đô Thị).
21. **TAKII-RO (Hạng SS · 6★ · Đa Năng Hybrid · Chúa Tể Trọng Lực):** HP gốc `225`, ATK `30`, Giáp/GP `11/17`, Tốc chạy `376`. Nội tại **Xiềng Trọng Lực**: đòn thường dạng gốc bắn tia xanh phát sáng xa `15m` theo chuột; đủ `6` đòn trói `1.5s` (Boss chuyển thành Làm Chậm `25%`) và giảm `12%` Giáp/Kháng Phép `4s` (`-18%` & `+1.5` NL/tia ở Cấp 2). **E Ấn Kéo Vô Hình (`11s`)**: ghim địch gần chuột trong `14m` (ưu tiên mục tiêu có cộng dồn), hiện vòng xanh `0.28s` rồi kéo về trước nện **100% Crit + `+25%` Crit DMG** (Boss ép trọng lực tại chỗ + Làm Chậm `25%`). **R Không Gian Lực Trường (Buff `12s` · CD `18s` sau buff)**: chuyển LMB sang cận chiến 3 nhịp Quyền Đá (`+12%` tốc đánh, tăng Phá Giáp Thế) + mở khóa **Nghiền Cầu Đá** (ICD `6s`, tối đa `2` lần/buff, đòn mở đầu Vàng ✦ Parryable `0.24s`, Boss bỏ qua nhấc/xoay để ép trực tiếp + chậm `2s`). **Q Thiên Thạch Vô Trọng (`100` NL, `22s`)**: đặt Vùng Vô Trọng `10m`/`4m` (`2.2s`), bay lên mở rộng tầm nhìn **`+40%`** (GSAP, khóa biên `5000px`, hiện trên Minimap), **không bất tử** — chỉ nhận khiên tạm `15%` HP hiện tại (`22%` ở Cấp 5, mất ngay khi đáp đất), rồi thả thiên thạch Đỏ ⚠ Không Thể Chặn. Nội tại Cấp 2–5 riêng (Áp Suất Xuyên Giáp, Trọng Lực Trùng Phạt, Lõi Đá Không Gian, Thức Tỉnh · Thiên Thể Hủy Diệt).
