# STICKMAN BATTLE — Master Game Design Document (GDD)

> Tài liệu thống nhất tầm nhìn, bản sắc gameplay, dàn **34 nhân vật**, **26 thực thể Bestiary**, chiến dịch **12 map / 215 ải** (**5×15** = 75 ải + 7 map mở rộng Map 6–12, Map 9–12 mở qua Cổng 8 Đá Thiên Thể), chế độ **Giải Cứu Huyền Thoại**, hệ thống trang bị/ngọc/kinh tế, ngôn ngữ hình ảnh (VFX) và âm thanh (SFX) cho dự án **Stickman Battle (PixiJS v8 WebGPU/WebGL + React · Desktop Web)**.
>
> **Các tài liệu chi tiết đồng bộ cùng GDD:**
> - Bảng chỉ số, tiến cấp Lv.1→Lv.5, Gacha & 68 Trang Bị / 15 Ngọc / 4 Thẻ Cầu Vồng: [`HERO_AND_GEAR_FULL_REFERENCE.md`](HERO_AND_GEAR_FULL_REFERENCE.md)
> - Bảng tra cứu 34 tướng & phân bổ module: [`docs/HERO_ROSTER_REFERENCE.md`](docs/HERO_ROSTER_REFERENCE.md)
> - Bách khoa 20 quái & 6 Boss (gồm Daritod) + 12 Traits: [`docs/ENEMY_AND_BOSS_CODEX.md`](docs/ENEMY_AND_BOSS_CODEX.md)
> - Đặc tả kiến trúc, vòng lặp engine, LAN & lưu trữ: [`docs/GAME_ARCHITECTURE_SPEC.md`](docs/GAME_ARCHITECTURE_SPEC.md)
> - Thế giới quan & tiểu sử: [`docs/LORE_AND_WORLD.md`](docs/LORE_AND_WORLD.md)
> - Định hướng đồ họa: [`docs/ART_DIRECTION.md`](docs/ART_DIRECTION.md)

---

## 1. Bản Sắc Cốt Lõi (Core Pillars)
1. **Stylish Skill-Based 2D Action:** Không phải game spam chuột vô não — mỗi tướng có nhịp đánh, khoảng cách, cơ chế căn thời điểm (timing), Phản Đòn Chủ Động (`Deflect`) và cách phá giải đối thủ riêng.
2. **High-Contrast Neon Silhouette Aesthetic:** Nhân vật stickman lõi tối viền phát sáng rực (có phụ kiện đặc trưng nhận diện ngay từ bóng dáng) trên nền đấu trường đêm có chiều sâu parallax.
3. **Zero-Reskin Roster:** Toàn bộ **34 tướng** đều là **Kit độc lập** về vũ khí, dáng đứng Idle, nội tại, chiêu `E`, chiêu `Q` và nội tại thức tỉnh Lv.2–Lv.5 riêng (gồm 4 Huyền Thoại `SSS` / `SSS Max` độc quyền Giải Cứu).
4. **Responsive Desktop-Only Controls (Chuột + WASD · Viewport `≥ 1100px`):**
   - Di chuyển: `A / D` • Nhảy: `W / Space`
   - Đánh thường: **Click Trái (`LMB`)** hoặc `J`
   - Né (`Dodge` i-frame): **`Shift`**
   - Phản Đòn Chủ Động (`Deflect` `0.24s`): **`K`**, **`C`** hoặc **Click Phải (`RMB`)** *(riêng ChinD khi còn hoa dùng `K`/`C`, `RMB` dùng tốc biến sang hoa)*
   - Kỹ năng: `E` (Kỹ năng đặc trưng) • `Q` (Tuyệt chiêu) • `R` / `F` (Chiêu phụ tướng / Giải Khống cho Kensei, TFuneon, Chronos) • `X` (Kết Liễu Điện Ảnh cho Đấu Sĩ khi đủ điều kiện)
   - Hệ thống: `U` (Armory ở Lobby / Soi Đồ trong trận) • `B` (Sổ Tay Kẻ Địch ở Lobby) • `Tab` (Soi Đồ 2 bên dạng MOBA) • `M` (Bật/tắt Minimap) • `N` (Bật/tắt âm thanh) • `T` (Bật/tắt Rig trong Training/debug) • `Esc` (Tạm dừng / đóng cửa sổ)

---

## 2. Hệ Thống Combat & Trạng Thái (Universal Mechanics)

| Cơ chế | Mô tả | Cách khắc chế / Tận dụng |
| :--- | :--- | :--- |
| **Active Deflect & Báo Hiệu 2 Tầng (`combatFeel.ts`)** | Đòn **Vàng `✦`** (Parryable) gạt chuẩn trong `0.24s` chặn `100%` ST, vỡ mạnh Giáp Thế địch, hồi NL và cấp **Phản Công 100% Crit** (`1.35s`). Đòn **Đỏ `⚠`** (Unblockable) phá phòng thủ, bắt buộc Né/Nhảy. | Đọc hình dạng/màu báo hiệu; không cố đỡ đòn Đỏ `⚠`. |
| **Posture Break (`STAGGER`) & Guard Break** | Thanh Giáp Thế (`guardHp`) vỡ về `0` khiến địch/Boss choáng thế (`2.2s` / `1.55s`), chịu `+35%` ST và mở `[X] KẾT LIỄU` khi HP `≤ 30%`. | Đánh nặng, phản đòn chuẩn, đòn sau lưng xuyên đỡ để ép vỡ thế. |
| **Dodge & Perfect Dodge** | Luân phiên lộn người, trượt thấp và bật né (dùng chung thời gian miễn đòn & hồi chiêu mặc định `0.78s`). | Né đúng khoảnh khắc trúng đòn kích **Slow-Mo + hồi 25% NL**. |
| **Enemy Poise & Attack Token** | Quái thường kháng khựng ~75% đòn nhẹ liên tiếp (Boss/Khiên/Cuồng Chiến ~88%; Stage Campaign giảm thêm 60% khựng). Tối đa 2 địch áp sát đánh cùng lúc (1 khi đi cùng Boss). | Kết hợp đòn nặng/E/Q/Deflect thay vì spam đòn nhẹ. |
| **Giải Khống `[F]` (Kensei, TFuneon, Chronos)** | 3 tướng có 50% kháng khựng; bấm `F` khi bị dồn đòn để thoát khống chế tức thì, nhận `2s` miễn CC + `-50%` ST nhận (CD cơ bản `24s`). | Giữ `F` cho combo khóa cứng hoặc đòn dồn sát thương lớn. |
| **Escalating Venom (Độc Leo Thang)** | Độc 5 giây từ Denrai: giảm hồi máu `-60%` và đốt HP tăng dần `10% → 12% → 14% → 17% → 20%/s`. | Khắc chế Boss máu dày và kẻ địch có `SELF_HEAL` / `LIFESTEAL`. |
| **Stealth (Tàng Hình — Độc Quyền Denrai)** | Denrai `E` ẩn thân `2.4s`, miễn sát thương & ghim, `+50%` tốc chạy và `+20%` tầm nhìn; bắn thường giữ ẩn thân, `Q` kết thúc ẩn thân ngay. | Đổi góc bắn đồng xu hoặc né đòn định vị. |
| **Hạ Gục PvP & Va Chạm Đầu (`hurtboxes.ts`)** | Khi HP về 0 trong PvP, hủy đòn đang thi triển và giữ tư thế nằm đến hết hiệp. Cận chiến và đạn kiểm tra vùng đầu độc lập vùng thân. | Tận dụng headshot (như Juraen Q) và kiểm soát góc cao độ. |

---

## 3. Phân Loại Chất Tướng (6 Roles) & Quy Ước Chung

| Chất Tướng (Role) | Số Lượng | Vai Trò & Phong Cách | Toàn Bộ 34 Tướng |
| :--- | :-: | :--- | :--- |
| **Đấu Sĩ (`fighter`)** | 6 | Công thủ cân bằng, combo đầm tay, mở `[X]` Kết Liễu | `RONIN`, `TAKAYO`, `KENSEI`, `AODAWA`, `BOESHOKO`, `RUANGUANG` (`ruanguang`, SSS Max) |
| **Sát Thủ (`assassin`)** | 7 | Cơ động/tốc biến cao, giáp mỏng, trần kỹ năng & sốc ST lớn | `KAZETSU`, `ALKONE`, `NAGOZAE`, `CHIND`, `MUJINKAFU`, `KOHANO`, `SHURUNJI` (`shurunji`, SSS Max) |
| **Xạ Thủ (`marksman`)** | 6 | Tầm xa, quản lý đạn/pháo/vị trí, căn góc & giữ cự ly | `DENRAI`, `HALIYANG`, `VELDRIS`, `ENADER`, `CENTONE`, `ONU-KATOME` (`onukatome`, SSS) |
| **Pháp Sư (`mage`)** | 6 | Kiểm soát nguyên tố/thời không diện rộng, combo phép tầm trung-xa | `AETHER`, `CHRONOS`, `ZHIMING`, `FUTUGO`, `MOUTTE`, `MOGOLLE` (`mogolle`, SSS) |
| **Triệu Hồi (`summoner`)** | 2 | Điều phối thực thể phụ (rối, cá mập) phối hợp khống chế & dồn ST | `G-NYX`, `OCEANOR` |
| **Đa Năng (`hybrid`)** | 5 | Chuyển dạng cận chiến ↔ tầm xa, đa tài nguyên hoặc kiểm soát không gian | `JURAEN`, `TFUNEON`, `ACHIKO`, `TAKII-RO`, `MS-CAPETANK` |
| **Trợ Thủ (`support`)** | 2 | Hồi phục, bất tử 2s Q (chặn Tháp Hư Không), truyền NL đồng đội | `PILERA`, `LORTENCHA` |

> **Định hướng Roster:** Game điều khiển **1 nhân vật** và ưu tiên **PvE trước, PvP sau**, vì vậy không thêm thuần `tank` hay `support`.

### Quy Ước Bất Biến & Thang Độ Khó 7 Sao ★
- **Thang độ khó:** `1–2★` Nhập môn • `3★` Chiến thuật • `4★` Kỹ thuật • `5★` Đa nhiệm / căn nhịp • `6★` Siêu khó (thao tác chặt) • `7★` Cực hạn (timing khung hình / vẽ tự do / phạt nặng khi sai).
- **Quy tắc Boss PvE:** Boss **miễn choáng cứng, trói cứng và kéo hút cứng** (chuyển sang làm chậm `25%` hoặc sát thương phụ); sát thương bùng nổ từ dấu ấn/cộng dồn áp hệ số **`bossMarkScale = 0.7`**.
- **Quy ước Engine:** `1m = 50px` • sàn chuẩn Map 1–5 là `100m = 5000px` • `maxEnergy = 100` • `attackSpeedMult > 1` là đánh **nhanh hơn** (`stateDuration = spec.duration / attackSpeedMult`).

---

## 4. Danh Sách Toàn Bộ 34 Nhân Vật Chơi Được (Live Runtime Sync)

> Chỉ số gốc dưới đây là giá trị **Lv.1** thực tế từ `src/data/heroes/*.json`. Bảng đầy đủ nội tại thức tỉnh Lv.2–Lv.5, lực chiến `Lv.1 → Lv.5` và tỷ lệ Gacha từng tướng xem tại [`HERO_AND_GEAR_FULL_REFERENCE.md`](HERO_AND_GEAR_FULL_REFERENCE.md).

### 1. RONIN — *Lãng Khách Trường Kiếm* (Đấu Sĩ · Hạng `S` · `3★` · Mua thẳng `12,750` Xu Vàng)
- **Nhịp kiếm.** Sau khi đòn thường mặt đất gây sát thương, Ronin có thể nối E hoặc né ngay khi hết khung đánh. Đòn hụt hoặc bị chặn phải thu kiếm hết nhịp trước khi dùng E hoặc né. Hồi đánh thường vẫn được tính. Lệnh E hoặc né nhập lúc khựng do trúng đòn được giữ đến hết khung đánh. Chuyển thế khi chạy, phản đòn, né, tiếp đất và nối chiêu dùng rig xương.
- **Chỉ số Lv.1:** `255 HP` · `31 ATK` (Vật lý) · `22 Giáp / 15 GP` · `364 SPD` · `damageMult 1.12` · `AS 1.04x` · `CD E 5.4s / Q 9.6s` · `longsword`.
- **Bộ chiêu:** Nội tại **Kiếm Ý** (5 đòn phóng Song Sóng Hỏa Kiếm + hồi `12 HP` + `+15%` tốc chạy `3s`); Perfect Dodge phản chém Iaido. **E** lướt xuyên mặt đất hoặc lao chéo nổ lửa từ trên không. **Q (*Vạn Kiếm Quy Tông*)** mở `+40%` tầm nhìn, lơ lửng tối đa `7s` tự chỉ chuột phóng 15 thanh kiếm (không tự tìm địch); hết `7s` không bắn đáp đất choáng `5m` (`2s`), `+20%` kháng ST (`3s`) và hoàn `90%` CD.

### 2. ALKONE — *Huyết Đao Hành Giả* (Sát Thủ · Hạng `S` · `6★` · Mua thẳng `12,750` Xu Vàng)
- **Chỉ số Lv.1:** `205 HP` · `29 ATK` (Vật lý) · `4 Giáp / 8 GP` · `370 SPD` · `damageMult 1.05` · `CRIT 24% / 172%` · `CD E 7.2s / Q 9.6s` (`cdM 0.96`) · `throwing_daggers`.
- **Bộ chiêu:** **E (*Tam Giác Ngược ▽*)** ném phi đao choáng `0.65s` (Boss chậm `25%` `1.5s`), tốc biến châm và bung `3` dao lơ lửng (`5s`); bấm **`[R]`** tốc biến tới dao. Nhặt đủ 3 dao nổ X-Cross, gắn Huyết Ấn đốt `12/s` (`3s`) & `+12%` ST vật lý (`4s`), giảm `15%` CD E. **Q (*Huyết Nộ*)** lao tầm ngắn kích `5s` giảm `30%` ST vật lý nhận vào (`-15%` tốc chạy), hút máu `5–9%`, chạm `6` tầng Nộ tăng `+38%` ST Huyết Nộ; hạ gục trong Q reset CD E (lao trượt hoàn `+30%` NL).

### 3. DENRAI — *Xạ Thủ Cao Bồi* (Xạ Thủ · Hạng `S` · `5★` · Mua thẳng `12,750` Xu Vàng)
- **Chỉ số Lv.1:** `210 HP` · `25 ATK` (Vật lý) · `0 Giáp / 8 GP` · `385 SPD` · `AS 1.05x` · `CD E 6.2s / Q 9.6s` (`cdM 0.96`) · `revolver`.
- **Bộ chiêu:** Ổ `6` viên, lộn né nạp đầy, viên thứ 6 nổ sét `+20%` sát thương cơ bản; bắn tự do 360° theo chuột tới `~27.5m` (ưu tiên đồng xu đang bay). Lùi kích **Tiêu Điểm (`11s`)** mở `+30%` tầm nhìn & đạn xuyên khiên. **E (*Đồng Xu Độc Tiễn + Tàng Hình*)** tung xu (`460px/s`, tồn tại `3.4s`) kèm ẩn thân `2.4s` (miễn ST/ghim, `+50%` tốc chạy, `+20%` tầm nhìn; bắn thường giữ ẩn thân). Thanh góc xu: vùng Xanh (`72°–108°`) bắn Đạn Độc (`+25% ATK`, Độc 5s `10→20%/s`, hồi `+2` đạn, `-20%` CD Q), vùng Vàng nảy lệch, vùng Đỏ (`<28°` / `>152°`) tự phản ngược khi hết ẩn thân. **Q (*Dual High Noon*)** kết thúc ẩn thân, mở `+25%` tầm nhìn, bắn `12` phát xuyên toàn bộ mục tiêu trên đường đạn tới `~34.4m`.

### 4. CHIND — *Xích Ảnh Dị Sát* (Sát Thủ · Hạng `SS` · `7★` · Gacha / 40 Mảnh)
- **Chỉ số Lv.1:** `225 HP` · `36 ATK` (Vật lý) · `0 Giáp / 10 GP` · `446 SPD` · `damageMult 1.32` · `AS 1.00x` · `CD E 7.8s / Q 9.6s` (`cdM 0.96`) · `chain_spear`.
- **Bộ chiêu:** Thiết kế ngoại hình SS lạnh lùng (mặt nạ obsidian góc cạnh, mắt xếch lạnh, áo choác quý tộc swallowtail, bao kiếm uốn, nón Kasa viền lam khi Dị Thể). Dưới `20% HP` hóa **Dị Thể** (`+15%` ST vật lý, `-10%` CD, `+5%` thời gian chiêu). **E (*Xích Giáo Lửa 11.5m*)** làm chậm thời gian `3s`, quét radar thủ công không tự ngắm, đâm xuyên `11.5m` (`575px`, `+120%` ST bộc phát + `impaled`). **Q (*Anh Đào Thế Thân*)** né đòn/chiêu đầu tiên và tạo `34` hoa anh đào khắp sàn `100m`; trúng đòn khi đã có hoa gây ST và phá toàn bộ hoa. `LMB` tiến đánh / gắn **Vết Cắt Sát** (đủ `7` vết tự siết nổ máu & `-30%` chiến đấu `9s`), `RMB` tự tốc biến sang hoa để né, **`[F]`** gọi/hủy gọi hoa, **`[R]`** bê ném kẻ địch.

### 5. AETHER — *Lôi Tinh Pháp Sư* (Pháp Sư · Hạng `B` · `2★` · Mua thẳng `1,800` Xu Vàng)
- **Chỉ số Lv.1:** `205 HP` · `29 ATK` (Phép) · `5 Giáp / 25 GP` · `355 SPD` · `damageMult 1.06` · `AS 0.96x` · `CD E 12.0s / Q 20.4s` · `magic_staff`.
- **Bộ chiêu:** Toàn bộ sát thương Phép. Đánh thường ném Túi Phép nổ AoE. **E (*Lôi Quang 360°*)** giữ chuột xoay quanh thân `5.8s` (`+15%` xuyên GP, làm chậm `40%` trong `2s`). **Q (*Bão Sét Trượng Thiên*)** cắm trượng bay tự do `[W/S]` `7s` kèm khiên bảo vệ và giáng sét gây choáng `1.2s`.

### 6. KAZETSU — *Phong Lưu Kiếm Khách* (Sát Thủ · Hạng `B` · `2★` · Tướng Khởi Đầu Miễn Phí)
- **Chỉ số Lv.1:** `218 HP` · `26 ATK` (Vật lý) · `2 Giáp / 6 GP` · `410 SPD` · `damageMult 1.12` · `AS 0.935x` · `CD E 6.0s / Q 14.4s` · `wind_katana`.
- **Bộ chiêu:** Nội tại **Phong Lực (`0–100`)**: `≥50` tăng `+8%` tốc chạy; `100` Gió đòn đánh kế tiếp phóng **Lốc Xoáy** xuyên địch `300px` (hất tung, choáng `0.2s`). **E (*Ngự Phong Bộ*)** lướt `220px` miễn nhiễm `0.18s` đầu, lướt xuyên đòn/đạn hoàn `40%` CD + `20` Gió. **Q (*Cuồng Phong Cửu Thiên*)** tạo bão tại con trỏ gây ST mỗi `0.45s` rồi quay chém `8` nhát (cách nhau tối thiểu `0.15s`/mục tiêu, giảm `30%` ST nhận, nhát cuối choáng `0.5s`, sau chiêu `+15%` tốc chạy `5s`; Boss chịu chậm `25%`).

### 7. G-NYX — *Chủ Nhân Con Rối* (Triệu Hồi · Hạng `S` · `6★` · Mua thẳng `12,750` Xu Vàng)
- **Chỉ số Lv.1:** `218 HP` · `29 ATK` (Phép) · `6 Giáp / 16 GP` · `356 SPD` · `damageMult 1.16` · `AS 0.98x` · `CD E 7.2s / Q 16.8s` (`cdM 0.95`) · `puppet_strings`.
- **Bộ chiêu:** Điều khiển **Hình Nhân** (`120 HP`, `78%` ST đồng bộ) nối 10 sợi chỉ; **`[R]`** đổi *Theo Chân / Giữ Chỗ*. Địch nằm trong dải `60px` quanh sợi chỉ bị **Kẹp Chỉ (`+55%` ST + Choáng `0.8s`)**. **E (*Giật Chỉ*)** chạm nhanh để kéo quét chỉ, giữ `≥0.3s` để ném rối tới con trỏ (tối đa `600px`). **Q (*Sân Khấu Rối Ma*)** trói tối đa `10` địch trong `640px` (`4s`), lan `62%` ST (khi chỉ có 1 mục tiêu/Boss đổi thành **Độc Diễn `+38%` ST trực tiếp**), hạ màn nổ `54 ST`.

### 8. JURAEN — *Hiệp Sĩ Xích Thương* (Đa Năng · Hạng `S+` · `6★` · Gacha / 40 Mảnh)
- **Chỉ số Lv.1:** `235 HP` · `25 ATK` (Lai) · `12 Giáp / 8 GP` · `360 SPD` · `damageMult 1.02` · `AS 1.00x` · `CD E 6.6s / Q 12.0s` · `gun_lance`.
- **Bộ chiêu:** Song tài nguyên **Đạn (`0–4`)** và **Nhiệt (`0–100`)**, **`[R]`** đổi Thương ↔ Pháo, **`[F]`** tăng `+30%` tốc chạy `3s` (CD `9s`). Thương xa thêm `8%`; Pháo bắn xa `16.1m` (`805px`), xuyên `30%` giáp, kích nổ Dấu Mục Tiêu `+60%` ST. Kháng gián đoạn `25%` khi trúng đòn liên tiếp trong `0.75s`. **E Thương** mở `+50%` tầm nhìn vừa đi vừa ngắm (ẩn dấu ngắm với đối thủ LAN), bổ `150` ST cơ bản + choáng `1.6s` + `+25%` tốc đánh `5s`; **E Pháo** móc xích `11m` (`550px`) xuyên `50%` giáp + hồi `1` Đạn. **Q (*Phi Giáo Đoạt Mệnh*)** quét radar tầm `23.6m` (`1180px`, tốc quét `-10%`), trúng thân `130%` ATK, **trúng đầu kết liễu tức thì**; giáo cắm sàn `2s` trước khi tự rơi về.

### 9. MUJINKAFU — *Vô Ảnh Kiếm Tôn* (Sát Thủ · Hạng `SS` · `7★` · Gacha / 40 Mảnh)
- **Chỉ số Lv.1:** `190 HP` · `24 ATK` (Vật lý) · `0 Giáp / 6 GP` · `420 SPD` · `AS 1.18x` · `CD E 8.4s / Q 16.8s` (`cdM 0.95`) · `invisible_blade`.
- **Bộ chiêu:** Đánh thường không tự ngắm, tốn `14` Mana Kiếm Khí (lướt `18`), gắn **Vết Trảm Ẩn** (`3.5s`, tối đa `6` vết); **`[R]`** Tra Kiếm kích nổ (`14 ST/vết`, từ 4 vết xuyên `50%` giáp, `0.5s` cuối kích Nhất Thiểm `+25%` ST). **E (*Hư Không Bộ*)** lướt `300px` đặt **Ảnh Kiếm (`4.5s`)**, bấm `E` lần 2 dịch chuyển cắt đường thẳng. **Q (*Vô Hình Trảm*)** vẽ tối đa `9` nét (`3.7s` PvE / `2.4s` PvP, `+40%` tầm nhìn & độ dài nét, tổng tối đa `4060px`); nét thường chém `22 ST` + choáng `1s`, giao điểm nhân thêm `+25%/giao điểm` (tối đa `+75%`, Boss ×`0.7`).

### 10. TAKAYO — *Chiến Giáp Titan* (Đấu Sĩ · Hạng `A+` · `3★` · Mua thẳng `7,200` Xu Vàng)
- **Chỉ số Lv.1:** `280 HP` · `31 ATK` (Vật lý) · `26 Giáp / 16 GP` · `348 SPD` · `damageMult 1.10` · `AS 0.96x` · `CD E 7.8s (4.2s trong Q) / Q 16.8s` · `cyber_gauntlet`.
- **Bộ chiêu:** Combo `4` đòn hai tay (Hit 3 Uppercut `115%` ATK hất tung, Hit 4 phá giáp). **E (*Vật Ngã Phá Giáp*)** tóm vật địch giảm `-20%` ATK địch, `+5%` ST vật lý & `+20%` tầm nhìn trong `10s`. **Q (*Biến Hình Robot Đại Cỡ* — `10s`)** bật văng + choáng `1s`, tăng `+85` Giáp, `+45` GP, `+8%` tốc chạy, `+55%` ST, `-28%` tốc đánh, `+20%` tầm nhìn; ánh vàng miễn gián đoạn/CC/DoT (vẫn nhận ST trực tiếp); đáp đất gây **Địa Chấn**; **E trong Q** đổi thành **Đấm Tên Lửa** theo chuột (`260%` ATK, choáng `1.35s`, CD `4.2s`).

### 11. OCEANOR — *Hải Vương Đinh Ba* (Triệu Hồi · Hạng `A+` · `3★` · Mua thẳng `7,200` Xu Vàng)
- **Chỉ số Lv.1:** `238 HP` · `30 ATK` (Lai) · `10 Giáp / 18 GP` · `374 SPD` · `damageMult 1.08` · `AS 1.02x` · `CD E 7.2s / Q 14.4s` · `trident`.
- **Bộ chiêu:** Đánh thường xa thêm `10%`, gắn **Thủy Ấn (`5s`)**, đòn 3 tạo Xoáy Nước. **E (*Đinh Ba Lôi Hải*)** bắn Tia Sét Đại Dương (`+15%` ST lên địch có Thủy Ấn, choáng `1.2s`). **Q (*Cá Mập Trắng & Đinh Ba Khổng Lồ*)** thả cá mập lớn hơn `45%` săn toàn sàn đấu (`250%` ATK lượt đi, `150%` ATK lượt về kéo mọi mục tiêu đủ điều kiện xuyên qua Oceanor kể cả đối thủ PvP, rồi đâm xiên ném nổ sét; né đúng lúc chạm lượt về có `40%` thoát gắp; Boss nhận Sóng Thủy Lôi Xung Kích).

### 12. HALIYANG — *Bạo Pháo Hoa Đăng* (Xạ Thủ · Hạng `A` · `3★` · Mua thẳng `3,900` Xu Vàng)
- **Chỉ số Lv.1:** `215 HP` · `28 ATK` (Lai) · `5 Giáp / 10 GP` · `394 SPD` · `damageMult 1.06` · `AS 1.08x` · `CD E 6.6s / Q 13.2s` (`cdM 0.98`) · `firecrackers`.
- **Bộ chiêu:** Ném pháo tự do `100%` không khóa mục tiêu; mỗi quả thứ 3 tung Tam Liên Pháo, `4` tầng Ngòi Nổ kích Nổ Dây Chuyền (`-0.8s` CD E). **E (*Tràng Pháo Bát Quái*)** nổ `6` tiếng đẩy lùi, phát cuối choáng `0.75s` + Guard Break. **Q (*Long Pháo Khai Xuân*)** mở `+45%` tầm nhìn từ lúc căn lực đến hết loạt pháo (hủy bằng `RMB`/`Esc`/`Shift` không mất NL/CD): thả lên trời gọi `8` chùm Mưa Pháo Hoa (choáng `2s` + đốt `6.5s`) hoặc bắn ngang dồn `100%` `6` đợt nổ + đốt `8s` tại điểm va chạm.

### 13. KENSEI — *Vô Kiếm Phản Đao* (Đấu Sĩ · Hạng `S+` · `6★` · Gacha / 40 Mảnh)
- **Chỉ số Lv.1:** `240 HP` · `29 ATK` (Vật lý) · `14 Giáp / 10 GP` · `374 SPD` · `damageMult 1.08` · `AS 1.00x` · `CD E 5.4s / Q 11.0s` · `nodachi_parry`.
- **Bộ chiêu:** Combo `3` đòn rồi nghỉ `1s`; có `50%` kháng khựng + **`[F]`** Giải Khống (`24s`). Parry chuẩn tích Kiếm Khí (tối đa `3` tầng, `+35%` ST & `+6` NL). **E (*Tuyệt Phản*)** Parry `0.24s` (`0.40s` trong Q) chặn `100%` ST, phản Sóng Chân Không choáng `0.9s`, `+22` NL và reset ngay CD E. **Q (*Nhất Kiếm Đoạt Thời*)** `11s` CD / `50` NL: mở Kiếm Vực `4.5s` (`0.46s` thi triển), bỏ hồi đánh thường, `+25%` tốc chạy, `10%` choáng `0.35s`/nhát, phóng Ảo Ảnh Phản Kiếm, kết miền Chém Đứt Không Gian (bấm Q trong miền nối đánh thường; không refresh miền, không bất tử).

### 14. CHRONOS — *Thời Không Thuật Sư* (Pháp Sư · Hạng `S+` · `5★` · Gacha / 40 Mảnh)
- **Chỉ số Lv.1:** `205 HP` · `28 ATK` (Phép) · `6 Giáp / 22 GP` · `364 SPD` · `damageMult 1.06` · `AS 1.02x` · `CD E 9.6s / Q 19.2s` · `chrono_clock`.
- **Bộ chiêu:** Có `50%` kháng khựng + **`[F]`** Giải Khống (`24s`). Nội tại **Bóng Thời Gian (`3.5s`)** lưu vị trí & HP quá khứ. Đánh thường bắn Tia Cát làm chậm `15%` (`1.5s`). **E (*Đảo Ngược Thời Gian*)** tua về Bóng, hồi `70%` HP đã mất và nổ xung phép 2 đầu. **Q (*Đóng Băng Thời Gian*)** ngưng đọng toàn bộ địch, đạn và hazard đối thủ trong `1.5s`, tích toàn bộ ST nổ dồn `+25%` khi hết giờ (Boss ×`0.7`).

### 15. NAGOZAE — *Ảnh Độn Phân Thân* (Sát Thủ · Hạng `S` · `5★` · Mua thẳng `12,750` Xu Vàng)
- **Chỉ số Lv.1:** `196 HP` · `26 ATK` (Vật lý) · `4 Giáp / 8 GP` · `422 SPD` · `damageMult 1.02` · `AS 1.18x` · `CD E 6.6s / Q 15.6s` · `shadow_kunai`.
- **Bộ chiêu:** Né / `E` để lại tối đa `3` **Bóng Đen (`6s`)** lặp lại đòn sau `0.25s` (`45%` ST/bóng). **E (*Ảnh Bộ Hoán Vị*)** lướt `280px` ném `3` kunai, hoặc hoán đổi vị trí & kích nổ khi trỏ chuột vào Bóng có sẵn. **Q (*Bách Ảnh Loạn Trảm*)** triệu hồi 3 Bóng hợp kích `6` nhát chữ X + nổ choáng `1.0s`.

### 16. ZHIMING — *Thần Long Kiếm Pháp Sư* (Pháp Sư · Hạng `SS` · `7★` · Gacha / 40 Mảnh)
- **Chỉ số Lv.1:** `210 HP` · `29 ATK` (Lai) · `6 Giáp / 16 GP` · `382 SPD` · `damageMult 1.06` · `AS 1.06x` · `CD E 7.2s (Air E 1.2s) / Q 15.6s` · `dragon_alcohol_sword`.
- **Bộ chiêu:** Kiếm Cổ gắn Rượu Độc (tối đa `4` tầng) + Tiểu Long lửa; mỗi tầng Hỏa Đạo (tối đa `6` tầng) tăng `+12%` ST (Boss ×`0.7`), chạm Rượu Độc kích nổ Tửu Hỏa. **E đất** Tiểu Long đậu vai phun lửa `1.1s`; **`Nhảy + E`** uống rượu hóa Túy Kiếm (`5.5s`, `+28%` tốc đánh, `+22%` ST kiếm; dùng E đất khi đang say thổi bùng Tửu Hỏa cực đại; hết giờ không thổi bị chậm `30%` trong `3.2s`). **Q (*Long Đạo Cửu Thiên*)** vẽ đường rồng trong `2.0s` (`+45%` tầm nhìn & độ dài nét tới `2610px`, ẩn với đối thủ LAN) gọi Cự Long Lửa lao dọc đường vẽ gây đa nhịp ST + choáng `1.4s`.

### 17. TFUNEON — *Đặc Nhiệm Lá Chắn SWAT* (Đa Năng · Hạng `S` · `5★` · Mua thẳng `12,750` Xu Vàng)
- **Chỉ số Lv.1:** `255 HP` · `31 ATK` (Vật lý) · `27 Giáp / 18 GP` · `360 SPD` · `damageMult 1.12` · `AS 1.00x` · `CD E 6.6s / Q 14.4s` (`cdM 0.90` → thực tế `5.94 / 12.96s`) · `swat_shield`.
- **Bộ chiêu:** Có `50%` kháng khựng + **`[F]`** Giải Khống (`24s`). Tự đổi cự ly (`<=1.5m` Dùi Cui + Khiên SWAT giảm `22%` ST ↔ `>1.5m` Súng Trường `6` viên). Thanh Ức Chế `100` cường hóa E/Q `+30%` ST (`5s`; không dùng tự hồi `15%` HP + `+25%` Giáp `6s`). **E** chạm đẩy lùi `5m` + dùi cui điện; giữ E / **`[R]`** Thủ Sâu giảm `55%` ST & phản `15%` ST; **Air E** Đập Đầu choáng `2s`. **Q gần (`<=2.2m`)** đập Khiên + Dùi Cui `190%` BaseAtk + choáng `1.6s`; **Q xa (`>2.2m`)** xả Tiểu Liên quá nhiệt `+20%` xuyên giáp.

### 18. VELDRIS — *Xạ Tiễn Bóng Nguyệt* (Xạ Thủ · Hạng `A` · `4★` · Mua thẳng `3,900` Xu Vàng)
- **Chỉ số Lv.1:** `208 HP` · `29 ATK` (Vật lý) · `4 Giáp / 8 GP` · `396 SPD` · `damageMult 1.04` · `AS 1.08x` · `CD E 5.6s / Q 10.5s` (`cdM 0.96`) · `railbow`.
- **Bộ chiêu:** Nỏ Ray bắn 360° theo chuột (2-Bone IK), bắn xa `>5m` nhận thưởng cự ly, gắn **Dấu Khóa Tiễn** (tối đa `3` tầng; phát 3 xuyên hàng; đủ 3 tầng nổ phá Giáp Thế + hoàn CD E). **E** lộn ngược móc dây ghim chốt từ trường (chỉ đưa tia vệ tinh vào hàng chờ khi E trúng địch). **Q (*Vệ Tinh Nhật Thực*)** oanh kích đúng ID đã ghim kèm Siêu Tiễn ngang theo hướng ngắm.

### 19. FUTUGO — *Pháp Sư Gieo Mầm* (Pháp Sư · Hạng `B` · `2★` · Phe Sơn Lâm · Mua thẳng `1,800` Xu Vàng)
- **Chỉ số Lv.1:** `260 HP` · `27 ATK` (Phép) · `16 Giáp / 24 GP` · `350 SPD` · `damageMult 1.12` · `AS 1.06x` · `reachMult 1.15` · `CD E 5.4s / Q 12.0s` · `seed_staff`.
- **Bộ chiêu:** Bắn Hạt Mầm tầm xa `15m` (`98%` ATK, gắn tối đa `3` tầng). **E** dựng Bụi Gai (`180` độ bền, `6s`, cao `135px`) **chắn cả đạn xuyên lẫn đòn cận chiến** và phản `20%` sát thương gai. **Q (*Cổ Mộc Trỗi Dậy*)** `3` đợt rễ tại tầm ngắm `11.6m` (`580px`), cách nhau `0.3s` (`90%` ATK/đợt, bán kính `145px`, slow `1.1s`), kích nổ mỗi hạt thêm `48%` ATK (Boss ×`0.7`).

### 20. AODAWA — *Đao Thủ Thế Núi* (Đấu Sĩ · Hạng `A+` · `3★` · Phe Sơn Lâm · Mua thẳng `7,200` Xu Vàng)
- **Chỉ số Lv.1:** `266 HP` · `34 ATK` (Vật lý) · `19 Giáp / 9 GP` · `340 SPD` · `damageMult 1.12` · `AS 0.95x` · `CD E 12.0s / Q 15.0s` · `stone_cleaver`.
- **Bộ chiêu:** Tầm nhìn thường `+15%`. Combo `40 → 45 → 61` (Air `47`), mỗi đòn thường `25%` gây thêm `35%` ATK chuẩn; đòn chọc / E tích tối đa `3` tầng Thế Sơn. **E (*Thạch Trấn*)** mở `+35%` tầm nhìn, nhảy đập `180%` ATK (`+30%` burst, slow `20%` `3s`). **Q (*Địa Mạch Phá*)** vừa đi vừa đặt tối đa `7` cột đá (mỗi cột cao thêm `4m`, đỉnh tối đa `9m`, đứng thêm `6s` sau lượt dựng; chặn lướt/dịch chuyển), gây `255%` ATK + `25` + `78%` ATK/Thế Sơn (Boss ×`0.7`) và giảm `15%` ST & tốc chạy `15s`.

### 21. MOUTTE — *Pháp Sư Cánh Sét* (Pháp Sư · Hạng `S` · `4★` · Phe Sơn Lâm · Mua thẳng `12,750` Xu Vàng)
- **Chỉ số Lv.1:** `215 HP` · `31 ATK` (Phép) · `7 Giáp / 16 GP` · `362 SPD` · `damageMult 1.06` · `AS 1.02x` · `CD E 7.2s / Q 20.0s` · `lightning_wings`.
- **Bộ chiêu:** Trang phục Lôi Vũ; đánh thường hai tay tầm `7m`. **E (*Lôi Bộ*)** tốc biến `15m` (`750px`), cấp khiên `10%` HP (`5s`), nổ khi lao trúng (`290%` ATK phép, chậm `1.6s`) và để lại vệt điện `2s` giật mỗi `0.4s` (nhịp đầu `12%` ATK phép, tăng dần; Moutte chịu nửa ST giật phụ). **Q (*Sư Điểu Lôi Quang*)** mở vòng ngắm `16m` tối đa `5s` (tự tan biến nếu không khóa mục tiêu và hồi `10s`, `+20%` tầm nhìn), ghim địch rồi bắn trong `3s` thả Sư Điểu xuyên né gây `340%` ATK phép + chậm `2.2s` (quá hạn/hủy hồi `50%` CD = `10s`).

### 22. ACHIKO — *Ưng Thủ Vân Lâm* (Đa Năng · Hạng `A+` · `4★` · Phe Sơn Lâm · Mua thẳng `7,200` Xu Vàng)
- **Chỉ số Lv.1:** `201 HP` · `30 ATK` (Vật lý) · `6 Giáp / 10 GP` · `392 SPD` · `damageMult 1.08` · `AS 1.04x` · `CD E 5.6s / Q 16.0s` · `hawk_bow`.
- **Bộ chiêu:** Tên vật lý đặt **Dấu Săn (`5s`)** (đi theo bản thể thật nếu Nagozae hoán đổi); nội tại ẩn gây thêm `62%` ATK ở mũi tên thứ 3 trong cùng Dấu Săn (Boss ×`0.7`). **E (*Ưng Truy*)** hiện trước đường bay ưng tối đa `13m`, đánh dọc đường gây rỉ máu `3` nhịp trong `3s`. **Q (*Thiên Không Liệp*)** mở `+40%` tầm nhìn, ngắm tối đa `2.4s`, phóng đại tiễn tầm `120m` xuyên giáp/khiên/vật cản gây choáng `2s` (Boss chậm `25%`), sau đó nhận `+45%` tốc bắn & `+10%` hút máu trong `5s`.

### 23. KOHANO — *Ẩn Ảnh Gậy Sắt* (Sát Thủ · Hạng `S` · `5★` · Mua thẳng `12,750` Xu Vàng)
- **Chỉ số Lv.1:** `220 HP` · `30 ATK` (Vật lý) · `8 Giáp / 10 GP` · `412 SPD` · `damageMult 1.06` · `AS 1.06x` · `CD E 10.0s / Q 12.0s` · `iron_bat`.
- **Bộ chiêu:** Sát Thủ thuần hoodie streetwear (không gọi phân thân). Đánh thường Gậy Bóng Chày Sắt combo `5` nhịp (đòn 5 `×2` ST, hồi `0.7s`). **E** lộn sau né đòn rồi lao theo chuột gây xuất huyết + **Khóa Tuyệt Chiêu Q `2.8s`** và mở cửa sổ **`[R]`** Bật Ngược Thoát Thân; **`[F]`** Tốc Biến (`12s`). **Q (*Siết Cổ 1v1*)** `10s` tăng `+25%` tốc chạy, tăng né và `+20%` kháng CC, lao tới địch gần con trỏ khóa siết cổ 1v1 kèm `2` dư ảnh holographic (thuần VFX); giữ `LMB` tăng ST, địch nhấn `E` kháng cự; vỡ kháng cự giáng gậy `×1.5` CRIT + choáng `2s` (Boss: đột kích dư ảnh làm chậm `25%` `3s` + nổ `×1.5` CRIT × `0.7`).

### 24. ENADER — *Ảo Ảnh Xạ Thủ* (Xạ Thủ · Hạng `S+` · Hiếm Gacha `0.25×` · `4★` · Gacha / 40 Mảnh)
- **Chỉ số Lv.1:** `200 HP` · `28 ATK` (Vật lý) · `8 Giáp / 12 GP` · `350 SPD` · `damageMult 1.08` · `AS 1.05x` · `CD E 10.0s / Q 17.0s` · `tactical_pistol`.
- **Bộ chiêu:** Súng Lục `8` viên (tầm `25m` / `1250px`, nhịp `0.15s`, nạp `2.0s`; `1.7s` từ Cấp 2). **E (*Ảo Ảnh Thành Phố*)** ép nền trận đấu sang đô thị đêm xanh lơ (đồng bộ cả 2 phía PvP), triệu hồi **`10` NPC thường dân (`70 HP`/NPC, tổng `700 HP`)** chắn đạn/chiêu (không tàng hình), tăng **`+14%` tốc chạy**, giảm **`30%` thời gian nạp súng lục** (`1.4s`; Cấp 2 còn `1.19s`) và mở rộng **`+40%` tầm nhìn bản đồ** (GSAP, khóa chặt biên `5000px`, thu về ngay khi ảo ảnh tan/hết trận). Ảo ảnh chỉ tan và bắt đầu hồi E (`10s`) khi cả `10` NPC bị hạ. **Q (*Scouter Sniper* — yêu cầu E đang bật)** bỏ balo, đeo kính Scouter bắn tỉa railgun không thể né toàn bản đồ mỗi `2.0s` (kế thừa `+40%` tầm nhìn từ E, không cộng dồn thêm); bấm **`[R]`** chuyển qua lại giữa Súng Tỉa và Súng Lục ngay trong Thành Phố.

### 25. TAKII-RO — *Chúa Tể Trọng Lực* (Đa Năng · Hạng `S+` · `6★` · Gacha / 40 Mảnh)
- **Chỉ số Lv.1:** `225 HP` · `30 ATK` (Lai) · `11 Giáp / 17 GP` · `376 SPD` · `damageMult 1.08` · `AS 1.04x` · `CD E 11.0s / R 18.0s / Q 22.0s` · `gravity_sigil`.
- **Bộ chiêu:** Tầm nhìn mặc định **`-15%`**. Nội tại **Xiềng Trọng Lực**: đánh thường bắn tia lục xoắn kép xa `15m` (`750px`) theo chuột; đủ `6` đòn trói `1.5s` (Boss: chậm `25%`) và giảm `12%` Giáp/GP `4s` (`-18%` & `+1.5` NL/tia từ Cấp 2). **E (*Ấn Kéo Vô Hình*)** ghim địch gần chuột trong `14m`, cảnh báo `0.28s` rồi kéo thật (PvE & PvP qua carry sync) về trước nện `100%` CRIT + `+25%` ST CRIT (Boss ép tại chỗ + chậm `25%`). **`[R]` (*Không Gian Lực Trường* — Buff `12s`, CD `18s` sau buff)** chuyển `LMB` sang cận chiến 3 nhịp Quyền Đá với VFX xung chấn không gian (`+12%` tốc đánh) + mở **Nghiền Cầu Đá** (ICD `6s`, tối đa `2` lần/buff, đòn mở đầu Vàng `✦` Parryable `0.24s`; Boss bỏ qua nhấc/xoay). **Q (*Thiên Thạch Vô Trọng*)** đặt Vùng Vô Trọng `10m`/`4m` (`2.2s`), bay lên mở **`+55%` tầm nhìn** (tăng mạnh từ `-15%`), nhận khiên tạm `15%` HP hiện tại (`22%` ở Cấp 5, mất ngay khi đáp đất, **không bất tử**), rồi thả thiên thạch Đỏ `⚠` Không Thể Chặn.

### 26. CENTONE — *Đại Tông Sư Âm Thoa* (Xạ Thủ · Hạng `S+` · `5★` · Gacha / 40 Mảnh)
- **Chỉ số Lv.1:** `206 HP` · `34 ATK` (Vật lý) · `6 Giáp / 12 GP` · `382 SPD` · `damageMult 1.05` · `reachMult 1.1` · **`+15%` Xuyên Giáp VL & `15%` tỷ lệ ST chuẩn** · `AS 1.05x` · `CD E 5.8s / R 11.0s / Q 11.0s` · `resonance_fork`.
- **Bộ chiêu:** Nội tại **Cộng Hưởng & Hòa Âm**: đòn đánh và kỹ năng bắn **360° theo hướng chuột**, gây thêm **`+28%` ST** (Lv.2: `+34%`) lên mục tiêu cách `4–8m` (`200–400px`) hoặc khi đang **Quá Tải `[R]`**, tích 3 tầng **Hòa Âm** kích nổ **Vỡ Âm** (`-1.0s` CD E). **Tam Âm** bắn `3` nhịp xuyên địch tầm cơ bản `12.2–12.6m` (`610–630px`, ×`1.1` `reachMult`; có thể bắn `1` nhịp trên không). **E (*Nghịch Âm Chấn Ba*)** lùi nhanh phóng sóng đẩy địch tầm cơ bản `11.4m` (`570px`) kèm làm chậm `2.0s` (Lv.4: `2.8s`). **`[R]` (*Đại Hòa Tấu Phá Giáp*, `11s`)** tụ `0.18s` rồi bắn loạt `3` tia sóng âm hội tụ (`-7°/0°/+7°`, tầm `15m`, `+20%` Xuyên Giáp thêm, `35%` ST chuẩn); trúng `≥2` tia kích nổ **Vỡ Âm Phá Giáp** (Choáng `0.7s`; Boss chậm `25%` `1.5s`) và bật **Quá Tải Âm Tần `4.5s`** (Lv.4: `5.5s`, `+18%` tốc đánh & Cộng Hưởng mọi cự ly). **Q (*Tuyệt Âm Tuyến*)** tụ lực `0.45s` rồi bắn xuyên hàng địch tầm cơ bản `20m` (`1000px`; Lv.5 bắn khi đang Quá Tải `[R]` kích hoạt **Tuyệt Âm Quá Tải** `+25%` ST & gia hạn `1.5s`).

### 27. BOESHOKO — *Hộ Vệ Song Côn* (Đấu Sĩ · Hạng `A+` · `4★` · Mua thẳng `7,200` Xu Vàng)
- **Chỉ số Lv.1:** `252 HP` · `31 ATK` (Vật lý) · `17 Giáp / 11 GP` · `356 SPD` · `damageMult 1.08` · `AS 1.04x` · `CD E 5.0s / Q 10.0s` · `twin_tonfa`.
- **Bộ chiêu:** Nội tại **Tá Lực**: Phản Đòn hoặc đánh trúng nhịp `3` nhận **Tá Lực** trong `5s`; chiêu **E** hoặc **Q** kế tiếp tiêu lực khi xuất chiêu, tăng **`+30%` ST**. Mọi đòn trúng gây **Tích Điện** rút **`10 HP/s`** trong `5s` (**`16 HP/s`** với nhịp `3` / `E` / `Q`, kèm chậm đánh Tê `1.5s`; Boss `×0.7`). **Liên Côn** `3` nhịp cận chiến (`22/25/34`, Air `28`). **E (*Xung Trúc*)** lao tới thúc song côn `3m` trước mặt (`46`). **Q (*Hỏa Luân Phá*)** xoay song côn quét cả hai phía trong `4m` (`200px`, `86`).

### 28. MS-CAPETANK (`mscapetank`) — *Cơ Giáp Biến Hình Hộ Vệ* (Trợ Thủ · Hạng `S+` · `5★` · Chỉ Gacha `0.35×` / 40 Mảnh)
- **Chỉ số Lv.1:** `275 HP` · `29 ATK` (Vật lý) · `24 Giáp / 22 GP` · `346 SPD` · `damageMult 1.06` · `AS 0.98x` · `CD E 6.8s / Q 14.5s` · `aegis_cape`.
- **Bộ chiêu:** 6 tấm khiên lục giác sau lưng chặn đòn tích Điện Tích Khiên cấp giáp ảo đồng đội. **E (*Tường Lục Giác*)** dựng tường năng lượng chặn đạn địch & cấp khiên `14%` Max HP cho đồng đội. **Q (*Biến Hình Thiết Giáp*)** ghép áo choàng thành **Xe Tăng Pháo Đài** trong `9.0s` (`10.5s` Lv.5): `+40` Giáp, `+35` GP, hấp thụ `35%` sát thương thay đồng đội, bắn đạn pháo nổ `12m` và dậm xung kích E.

### 29. PILERA (`pilera`) — *Thánh Trụ Hộ Sinh* (Trợ Thủ · Hạng `A` · `3★` · Thưởng Map 6–8 & Gacha `0.38×`, không bán Shop)
- **Chỉ số Lv.1:** `235 HP` · `26 ATK` (Phép) · `12 Giáp / 16 GP` · `350 SPD` · `damageMult 1.00` · `AS 1.02x` · `CD E 7.0s / Q 13.0s` · `pylon_staff`.
- **Bộ chiêu:** Nội tại **Hào Quang Hộ Sinh** giảm sát thương và hồi máu bền bỉ trong vùng trụ (có trần chống câu giờ). **E (*Thánh Trụ Tụ Lực*)** cắm trụ `7s` (giữ nguyên khi đổi tướng) liên tục hồi máu + cấp khiên (trần `35%` Max HP) và làm chậm địch `25%`. **Q (*Thánh Trụ Giáng Lâm*)** thanh tẩy hiệu ứng xấu, ban khiên đội hình và đẩy lùi địch (Boss chậm `25%`). Mở khóa chắc chắn khi vượt lần đầu Boss ải 20 bất kỳ Map 6–8 (trùng quy đổi `+30` Mảnh + `2,500` Xu Vàng).

### 30. LORTENCHA (`lortencha`) — *Quân Sư Đèn Hồn* (Trợ Thủ · Hạng `A` · `4★` · Chỉ Gacha `0.40×` / 40 Mảnh, không bán Shop)
- **Chỉ số Lv.1:** `218 HP` · `27 ATK` (Phép) · `9 Giáp / 15 GP` · `372 SPD` · `damageMult 1.02` · `AS 1.08x` · `CD E 6.2s / Q 12.5s` · `soul_lantern`.
- **Bộ chiêu:** Đòn thường gắn **Dấu Hồn** (tối đa 3 tầng; đồng đội đánh trúng nhận `+4` NL & nổ ST phép `×0.7` lên Boss). **E (*Khúc Dẫn Nhịp*)** tăng tốc đánh/chạy + truyền `+16` NL Q cho đồng đội và làm suy yếu ATK/DEF địch (có trần chống cộng dồn quá đà). **Q (*Đèn Hồn Đảo Chiều*)** liên kết 5 đèn hồn làm chậm địch (`25%` lên Boss) rồi phát nổ hồi máu & nạp thêm NL Q cho đội.

### Backlog Thiết Kế Tướng Tương Lai (Chưa Triển Khai)
- **IGNIS** (*Hỏa Ngục Pháo Thủ* · Pháp Sư · `4★`): Cầu lửa parabol + Rocket Jump phản lực + kích nổ lõi dung nham.
- **ORION** (*Tinh Tú Thuật Sư* · Pháp Sư · `5★`): Cắm Điểm Sao, đạn khúc xạ, E nối lưới laser chòm sao.

---

## 5. Chế Độ Chơi, Kẻ Địch, Boss & Địa Hình

### Giải cứu huyền thoại và Cổng 8 Đá Thiên Thể

Trong **Chiến dịch**, mở cổng ở đầu danh sách bản đồ. Trùm cuối mỗi bản đồ 1–8 ở mức Hardcore có 15% cơ hội rơi viên đá riêng. Khảm đủ tám viên và chọn **Mở cổng**. Bản đồ 9–12 vẫn cần vượt ải 20 mức Thường của bản đồ liền trước.

Từ **Chọn chế độ → Giải cứu huyền thoại**, xem các ấn ký còn thiếu, đọc manh mối của tướng và chọn đủ nhánh. Cả bốn nhiệm vụ cần mở cổng. Tướng SSS cần đúng ba ấn và hai lựa chọn, SSS Max cần đủ năm ấn và ba lựa chọn. Chỉ chiêu mộ tướng đã chọn nếu đi đúng nhánh, thắng trận và đạt thử thách.

Tướng SSS có khung lam tím, SSS Max có khung vàng hồng. Mỗi tướng có dáng vũ khí và hiệu ứng riêng. Kim cương trên đường ngắm của Onu-katome đánh dấu mốc chí mạng 6 m. Vòng của Mogolle thu vào tâm hút, còn vòng của RuanGuang lan từ tâm ra ngoài. Hai vệt chéo của Shurunji cho biết đường lướt.

Chiêu **R** tiêu hao 30 năng lượng ngay lúc nhấn, hồi trong 8 giây. Vùng báo trước giữ nguyên trong 0,46 giây. Nếu bị ngắt, chiêu không gây sát thương. Q vẫn cần 100 năng lượng.

| Tướng | R | Cách dùng |
|---|---|---|
| Onu-katome · SSS | Xuyên Nguyệt | Bắn xuyên 12 m theo hướng ngắm, chắc chắn chí mạng từ 6 m. |
| Mogolle · SSS | Hấp Tinh | Chọn tâm trong 7 m, gom địch trong bán kính 2,6 m. Trùm chỉ bị làm chậm. |
| RuanGuang · SSS Max | Nhật Chấn | Dậm kích trong bán kính 3 m, phá 60 điểm Giáp Thế. |
| Shurunji · SSS Max | Ảnh Trảm | Lướt chém 4 m, tăng 25% sát thương khi mục tiêu còn tối đa 45% HP. |


### A. Các Chế Độ Chơi
1. **Chiến Dịch (`campaignMode.ts` & `CampaignMapPage.tsx`) — 5 Map Kinh Điển × 15 Stage (`75` ải) + 3 Map Mở Rộng:**
   - **5 Map Kinh Điển (`STAGES_PER_MAP = 15`):** *Đêm Trăng Đỏ* (`crimson_moon`), *Rừng Anh Đào Đêm* (`sakura_ruins`), *Đỉnh Lôi Đài Cổ* (`thunder_citadel`), *Hầm Lò Huyết Thiết* (`obsidian_foundry`), *Tháp Hư Không* (`astral_void_spire`). Stage 5 & 10 là Mini-Boss/Tinh Anh, **Stage 15 là Boss độc quyền mở khóa Map tiếp theo**.
   - **Normal & Hardcore:** Tiến độ mở khóa map/ải lấy theo Normal; kết quả Style Hardcore lưu riêng. Hardcore cộng `+35%` HP/ATK/DEF quái (không tăng tốc chạy/tốc đánh).
   - **Map chính tiếp nối 6–8 (`src/config/balanceRules.ts`):** *Pháo Đài Băng Giá* (`132m`), *Thung Lũng Hủy Diệt* (`144m`), *Điện Thờ Hư Vô* (`156m`) — 20 ải/map kèm debuff cố định & hazard thân thiện-địch (`hitMask: ['player', 'enemy']`). Vào trận từ màn chọn map qua `startCampaignStage`, dùng camera map rộng, trigger zone, AI chiến thuật, hazard và thưởng Hardcore `5/10/15/20`; `combatEnabled: true`. Tổng Chiến Dịch: **8 map / 135 ải** (`75` + `3×20`). Cả thẻ chọn chế độ và màn chọn map cộng hai nhánh save theo độ khó đang chọn; chỉ Thường mở đường. Màn tổng kết nối Map 5 → 6 → 7 → 8 khi đủ điều kiện.
   - **Cửa khóa & checkpoint chơi đơn Map 6–8 (`campaignJourney.ts`):** Mỗi lượt có seed mới (hoặc seed tùy chọn), giữ nguyên khi thử lại. Seed chọn 0–3 cửa ở ranh giới khu; xác suất thử nghiệm 55% mỗi ranh giới. Quái giữ chìa có biểu tượng vàng, luôn rơi chìa an toàn; tự nhặt và mở cửa khi đến gần. Cửa chặn cả lướt/dịch chuyển và sinh khu kế tiếp. Mở cổng lưu checkpoint sau khi hồi riêng HP/năng lượng: **≤80% cộng 20% tối đa; >80% giữ nguyên; tướng chết không hồi sinh**. Thất bại trở lại đúng ảnh chụp, không hồi tiếp hoặc nhận thưởng hạ quái lặp. Checkpoint hiện chỉ tồn tại trong lượt trên trang đang mở, chưa lưu qua tải lại trang, chưa đồng bộ Co-op/LAN và không áp dụng PvP. Snapshot lưu cả hai tướng, gồm ô đang điều khiển và tình trạng sống/chết.
   - **Đội chơi đơn** thiết lập tại **Kho Tướng / Trang Bị → Overlay Đội Hình 2 Tướng** (`PartyPresetOverlay.tsx`), quản lý **4 bộ preset** (`partyPresets`, `activePartyPresetIndex`), tính **Tổng Sức Mạnh Đội Hình** (`Tướng + Đồ & Ngọc + Chuyên môn`), lưu đội trưởng và một tướng dự bị tùy chọn (`partyReserve`). Dùng phím **1/2** hoặc bấm thanh dự bị, hồi chuyển chung **2 giây**. Tướng dự bị giữ HP/NL và trạng thái riêng, tiếp tục hồi chiêu và duy trì chiêu đã đặt. Không đổi tự nguyện khi đang ra chiêu hay bị khống chế. Tự chuyển khi gục, thua khi hết người sống. Áp dụng Chiến Dịch, Sinh Tồn, Boss Rush, Đột Kích và Luyện Tập. Tắt trong 1v1, PvP và Co-op LAN.
   - **Nền Map 6–8** có ba lớp parallax riêng cho pháo đài băng, thung lũng tro và điện thờ. Seed nền và seed cửa tách theo map và ải, độc lập với địa hình Map 1–5. HUD chiến đấu dùng chung hiển thị thanh tướng, kỹ năng, cảnh báo và tiện ích thu gọn.
2. **Hành Trình Đột Kích Roguelike (`expeditionMode.ts` & `ExpeditionOverlay.tsx`) — 3 Chương × 10 Tầng:**
   - Tổng 30 tầng (Tầng 5 Thử Thách Giữa Chương, Tầng 10 Boss Chương: Kurogane / Raiden-X tạm thời / Eclipse Sovereign tạm thời), gồm 6 Biến Cố Đấu Trường và 6 Ẩn Chú Hardcore (`CURSED_BOONS`). Nút `anomaly` và `cursed` luôn dẫn vào trận phục kích ngay sau khi chọn; chỉ `sanctuary` cho nghỉ an toàn.
3. **Survival Waves & Boss Rush (`waveSpawner.ts`):**
   - **Survival:** Quái leo thang qua `9` chủng; cứ mỗi `3` Wave gặp 1 Boss trong vòng xoay `5` Boss; chọn 1 trong 3 Cổ Vật (10 Relics) sau các mốc Wave.
   - **Boss Rush:** Solo chuỗi `5` Boss xoay vòng (từ Wave 6 trở đi là `MK.6+`), chọn Cổ Vật sau mỗi Boss hạ gục.
4. **1v1 Hero Duel (VS AI Duelist — BO3) & Phòng Tập (`Training`):**
   - AI Duelist hỗ trợ toàn bộ 30 tướng (`duelAi.ts`, `duelAiNewHeroes.ts`, `duelAiWave2Heroes.ts`), hệ số bot `×1.12` ST, `×1.10` tốc chạy, `×1.15` nhịp chiêu; Training Dummy có 3 chế độ (Đứng yên / Đỡ / Đánh thật), bảng đo **DPS (`3.0s` trượt / Peak / Chuỗi / Đòn cuối / phân bổ `%` 4 nhóm)**, công tắc **`Vô hạn NL & CD`** (giữ nguyên khung hoạt ảnh & `attackCooldown`), nút **`Reset Tập`**, và **không mở khóa Bestiary**.
5. **1v1 LAN / Local Realtime PvP (`localPvpClient.ts`, `PvpLocalModal.tsx`, `server/pvpRelayPlugin.mjs`):**
   - WebSocket LAN relay (`/ws/pvp`) + `BroadcastChannel` dự phòng 2 tab. Tạo phòng 4 ký tự, chọn tướng ẩn 25s kiểu LOL Mini, thể thức `BO1 / BO3 / BO5`.
   - Tướng sở hữu dùng cấp + đồ/ngọc đang lắp; tướng dùng thử dùng Cấp 1 đồ trống. Thưởng thắng trận (`localPvpRewards.ts`): **BO1 `300` / BO3 `1,000` / BO5 `1,500` Xu Vàng** + `3–10` Ngọc + `1` trang bị (`65%` Thường / `25%` Hiếm / `10%` Sử Thi).
   - Bước mô phỏng cố định `1/60s`, tự điều chỉnh độ phân giải canvas theo thời gian khung hình; P1 & P2 đều có thể Pause (`Esc`), về phòng chờ giữ mã phòng, tự chuyển chủ phòng khi P1 rời.

### B. 21 Thực Thể Bestiary (`16` Quái + `5` Boss)
- **4 Quái Thường:** `E-01` Shadow Striker · `E-02` Iron Shieldbearer · `E-03` Arcane Ranger · `E-04` Abyss Assassin.
- **12 Quái Tinh Nhuệ:** `E-05` Crimson Berserker · `E-06` Frost Cryomancer · `E-07` Gravity Warden · `E-08` Soul Necromancer · `E-09` Void Nightwing (Dạ Ưng bay) · `E-10` Slag Guard (Vệ Binh Xỉ Lửa Map 4 ải 11 & 14, miễn CC cứng) · `E-11` Void Archer (Ảnh Tiễn Hư Không Map 5 ải 9 & 12) · `E-12` Armor Breaker · `E-13` Pressure Sniper · `E-14` Frost Hunter · `E-15` Trap Setter · `E-16` Mutant Cocoon (2 dạng Vỏ Kén → Săn Mồi, không hồi máu/nhân thưởng).
- **5 Boss Độc Quyền (Phase 2 `<50% HP`):** `B-01` Shogun Kurogane · `B-02` Vexa · `B-03` Raiden-X · `B-04` Ignis Titan · `B-05` Eclipse Sovereign.
- **Sổ Tay Kẻ Địch (`BestiaryOverlay.tsx`, phím `[B]`):** Chỉ mở khóa sau chạm trán thật (không tính Training Dummy). Xem chi tiết chỉ số, chiêu & 12 Traits tại [`docs/ENEMY_AND_BOSS_CODEX.md`](docs/ENEMY_AND_BOSS_CODEX.md).
- **Vòng Xoáy Sinh Quái Hữu Hạn (`spawnVortex.ts`):** Xuất hiện ở cả màn thường lẫn màn Boss Chiến Dịch (không phá được), báo trước `1.6s`, sinh giới hạn đợt quái rồi đóng lại; không sinh sau cửa khóa hoặc chồng lên checkpoint; dọn sạch khi thắng/reset/tải checkpoint.
- **Động Đất Làm Choáng (`arenaEnvironment.ts`):** Map 4 và Map 7 cảnh báo `1.8s` rồi rung chấn gây choáng (`1.05s` người chơi, tôn trọng kháng choáng; `1.25s` quái thường). Nhảy/né để tránh; Boss và quái miễn CC cứng không bị choáng hay hất tung.
- **Cân Bằng Đội Hình & Hiệu Ứng Đổi Tướng:** Không tự động tăng toàn bộ HP quái để bù đội 2 tướng chơi đơn; chuyển tướng `1/2` có dư ảnh, vòng sáng, tia sáng nhẹ và âm thanh chuyển gọn (0 bất tử khi đổi tự nguyện).

### C. Địa Hình Tương Tác, Thiên Tai, Tháp Hư Không & Minimap
- **3 Yếu Tố Địa Hình (`stageTerrain.ts`):** Bệ Bật Nhảy, Bệ Di Chuyển, Vật Thể Nổ theo Map.
- **Thiên Tai Map 2–5 (`naturalHazards.ts`):** Mỗi `12s` tạo vùng báo trước `2s`, tồn tại `3s`, áp 1 trong 6 debuff `6s` (Độc Khí `-2% HP/s`, Cạn Kiệt `-8 NL/s`, Ăn Mòn `-25% Giáp/GP`, Gió Ngược `-20% Tốc chạy`, Mệt Mỏi `-20% Tốc đánh`, Suy Nhược `-20% ST`). Không sinh ở Map 1, Training, Duel hay LAN PvP.
- **Tháp Hư Không (`voidTowerHazard.ts`, `voidFloatingRocks.ts`):** Sét tím đánh mỗi **`7s`** ở mọi ải Tháp Hư Không (báo `2s`, sát thương `×3`, trúng gắn cờ **Cấm Hồi Sinh** tới hết map qua `revivalRules.ts`). Đảo đá che sét chịu 2 nhịp (`nguyên → nứt → vỡ`, xóa collider/bệ bật/prop đi kèm).
- **Minimap & Camera Desktop (`minimap.ts`, `Minimap.tsx`):** Mở sẵn khi vào trận (`M` bật/tắt); tầm nhìn camera mặc định rộng hơn `15%` (`zoom / 1.15`).
- **Style Rank (`D → SSS`) & Kết Liễu (`[X]`):** Stale Move Queue 4 đòn; hạng `S / SS / SSS` thưởng `+25% / +50% / +100% Xu Vàng` và `+12% / +18% / +25%` hồi NL.

---

## 6. Trang Bị, Ngọc, Kinh Tế, Lưu Trữ & Âm Thanh

- **Build Đồ (`4` Slot Trang Bị + `3` Ô Vòng Ngọc):** `weapon`, `armor`, `mobility`, `core` + `crimson`, `azure`, `amber`. Tổng cộng **`68` trang bị** (gồm **`4` thẻ Cầu Vồng**: *Lăng Kính Hồi Sinh*, *Ấn Phổ Quang*, *Song Nhận Thất Sắc*, *Hài Cực Quang*) và **`15` vòng ngọc**. Giới hạn tối đa **`1` món Thần Thoại hoặc Cầu Vồng** mỗi bộ đồ; mỗi bản sao trong kho chỉ lắp cho một tướng tại một thời điểm. Có các lựa chọn tốc đánh ở cả 4 ô, vũ khí nặng giảm tốc bản thân và trang bị làm chậm địch khi đánh trúng. Giảm tốc đánh từ trang bị: `15%`, Boss `7.5%`, tối đa `1.2s`, chỉ làm mới thời gian, không cộng dồn; không làm gián đoạn đòn đang thi triển. Giữ trần tốc đánh `1.65×` và chuyên môn `24+5`. Xem [bảng cân bằng trang bị tốc đánh](docs/GEAR_TEMPO_BALANCE_2026-12.md).
- **Xu Vàng:** Tên tiền tệ hiển thị mới của Souls, tỷ lệ **1:1**. `GoldAmount.tsx` dùng chung hình đồng xu cho số dư, giá và phần thưởng trên UI; nhãn/toast combat dùng Xu Vàng. Dữ liệu vẫn lưu ở `souls` trong save v2 (`stickman_battle_save_v1`) và tài khoản LAN SQLite; giữ nguyên giá, tỷ lệ rơi, thưởng và tiến độ. Từ chỉ linh hồn trong cốt truyện/tên kỹ năng giữ nguyên.
- **Khởi Đầu Tài Khoản Mới:** Mở khóa miễn phí **Kazetsu (Hạng `B`, Lv.1/5)**, **`180 Xu Vàng`** (`STARTER_SOULS`), `0 Ngọc Lục Bảo` và bộ đồ Thường khởi đầu.
- **Chiêu Mộ Tướng (`280` ×1 / `2,520` ×10 · `3 SS · 5 S+ · 6 S · 6 A+ · 4 A · 3 B` — Phương án A giảm lạm phát):**
  - **16.0% Tướng Nguyên Con:** `SS 0.30% · S+ 0.80% · S 2.10% · A+ 2.75% · A 3.45% · B 6.60%` (`enader` trọng số `0.25×` trong bể S+).
  - **64.0% Mảnh Tướng (`1–5` mảnh):** `SS 1.80% · S+ 4.00% · S 9.00% · A+ 11.50% · A 14.20% · B 23.50%` (`40` mảnh ghép 1 tướng).
  - **20.0% Ngọc Lục Bảo:** `3 / 6 / 12 / 25 / 50 ◆`.
  - **Pity:** `≥ S` ở lượt `25`, `≥ S+` ở lượt `70`.
  - **Mua thẳng bằng Xu Vàng:** `B 1,800` · `A 3,900` · `A+ 7,200` · `S 12,750` (`S+` & `SS` chỉ qua Gacha / 40 Mảnh).
- **Sơ Đồ Chuyên Môn Hóa 4 Nhánh Hình Sao (`heroCircuitGrid.ts`, `CircuitGridPanel.tsx`):** Cả 30 tướng dùng chung khung sơ đồ **77 nút** (`68` nút Nền Tảng tỏa 4 hướng Bắc/Đông/Nam/Tây, mỗi hướng 6 nhánh con kết nối ra **4 đích Bậc 4 riêng biệt** — tổng `16` đỉnh Bậc 4 không gom về 1 điểm duy nhất: **Chiến Ý**, **Huyền Thuật**, **Bất Khuất**, **Thân Pháp** — bổ sung tốc độ đánh, tỉ lệ ST chuẩn, hồi máu/giây, hồi NL/Mana/giây, kháng choáng, chống sốc ST, chống CRIT và giáp ảo khởi trận + `9` nút Chiến Thuật PvE), nhưng **mỗi tướng có tiến độ mở khóa riêng biệt từ đầu** (`ownedNodes` theo từng tướng, không mở chung giữa các tướng). Mỗi tướng tự lưu 3 bộ, trần **29 điểm** mỗi bộ (`24` điểm Nền Tảng + `5` điểm Chiến Thuật PvE dùng chung cho mọi màn và quái PvE), bố cục kéo rộng chống chồng lấn (`2640×1960`), tách riêng toàn màn hình và hỗ trợ kéo/thu phóng. Yêu cầu **kết hợp 2 nguyên liệu cuối game** có biểu tượng riêng: **Thạch Anh Hư Không (`circuitCores`, khởi đầu `0`)** + **Hồng Ngọc Chiến Trận (`crimsonRubies`, khởi đầu `0`)** + **Xu Vàng** — **chỉ mở khóa rơi khi đạt Map 5 Thường hoặc Hardcore từ Map 3 trở lên** (`isSpecializationMaterialUnlocked`, tính cả Map 6–8); các chế độ khác (Đột Kích Hồi 2–3, Boss Rush, Survival Wave 6+) chỉ rơi ở mức ít hơn sau khi mở khóa điều kiện trên và hiển thị rõ số lượng nhận được ở màn tổng kết trận. Tinh luyện bằng Xu Vàng `×1.2` (`720 + 180×n`, trần `3,600`) chỉ tạo Thạch Anh sau khi mở khóa. Nút đã mở trên tướng nào được gắn/gỡ và đổi bộ miễn phí giữa 3 bộ của riêng tướng đó; bản lưu v2 tự di trú nút cũ (`v_2/b_2/o_2/h_vb/h_bo/h_ov` và `v_4/o_4/b_4/g_4` theo nhánh Bậc 3) và giữ tiến độ độc lập cho từng tướng. Bảng tích hợp **Cố Vấn & Lộ Trình Chuyên Môn (`heroCircuitAdvisor.ts`)**: trả **`1,000` Xu Vàng** mỗi lần phân tích theo đúng chất tướng (30 hồ sơ riêng), cấp `Lv.1–5` và trang bị/ngọc đang mặc (chống tràn trần `ANTI_INFLATION_STAT_CAPS`), sinh **3 lộ trình `24+5` điểm** (*Sát Thương Cực Hạn · Công Thủ Toàn Diện · Khai Thác Chiêu Thức / Cơ Động & Nhịp Đánh*). Cả 3 phương án được lưu ngay vào `advisor` để không mất phí nếu thoát; người chơi chọn lưu **1 Lộ Trình Chính** làm lớp phủ sáng đường đi trực tiếp (`#1, #2...`) trên bản đồ 77 nút, hỗ trợ **Gắn nhanh nút đã sở hữu** và cảnh báo nếu cấp/đồ thay đổi. Nếu chưa mở rơi nguyên liệu (`Map 5 Thường` / `Hardcore Map 3+`), hệ thống hiện cảnh báo xác nhận nhẹ trước khi trừ Xu.
  - **Kho Trang Bị & Bán Đồ Trực Tiếp (`ArmoryOverlay.tsx`, `progressionEconomyService.ts`):** Hỗ trợ chế độ **Bán Đồ** (nút thùng rác ngay trong kho, thay cho tab Phân Giải ở Cửa Hàng) hoàn `30%` Xu Vàng, tự động khóa mọi bản sao đang lắp/khảm trên 30 tướng. Hiển thị trực quan **Trần chỉ số chống lạm phát** (`40% CDR`, `80% CRIT`, `280% ST CRIT`, `1.65× Tốc đánh`, `25% Hút máu`, `50% Xuyên giáp/GP`, v.v.) kèm mức chạm trần và phần chỉ số bị dư (`computeHeroStatCapAudit`).
  - **Thích Ứng** giảm 10% sát thương thiên tai tự nhiên và hiểm họa bản đồ 6–8, giảm thêm 15% dưới 40% HP và giảm 30% hao năng lượng hoặc mana nếu gắn đủ nút. Sét Tháp Hư Không vẫn giữ nguyên.
  - **Phản Kích** thưởng 3 năng lượng và giảm 0,3 giây hồi E khi né chuẩn, mỗi lượt né tối đa một lần. Đỡ chuẩn được cộng 12% sát thương thế.
  - **Chinh Phạt** nhận 2 năng lượng khi hạ quái, tăng sát thương thế 12% lên tinh anh hoặc 8% lên Boss. Không thay đổi luật khống chế Boss. PvP và đấu tay đôi chỉ dùng nền tảng.
- **Độ Khó AI +20%, Cổng Bước Vào Màn, AI Phối Hợp & Co-op LAN Router (`pveBalance.ts`, `stageEntryPortal.ts`, `squadAiDirector.ts`, `coopLanClient.ts`, `CoopLanLobbyModal.tsx`):**
  - Toàn bộ AI địch PvE (`hp = 1.344`, `damage = 1.50`, `reactionRate = 1.48`, `predictionSeconds = 0.24`, giảm thêm `10%` tỷ lệ khựng `stageFlinchScale = 0.30`) và Bot Đấu Đơn (`hp = 1.20`, `damage = 1.344`, `cooldownRate = 1.24`, `moveSpeed = 1.14`) tăng sức mạnh & phản xạ; riêng **Boss giảm `5%` sức mạnh tổng thể** (`bossOverallPowerMult = 0.95` áp cho HP, giáp, kháng phép và sát thương). Toàn bộ các mode ngoài PvP được tăng **`+30%` Xu Vàng** (`nonPvpSoulsMult = 1.30`); không áp dụng cho PvP 1v1.
  - Ở mọi mode PvE, người chơi **bước ra từ cửa đền / cổng năng lượng / cổng không gian bên trái** kèm `1.35s` định hình đội hình trước khi địch lao vào.
  - **AI Phối Hợp & Quái Tinh Anh:** Khiên hộ vệ Pháp Sư/Cung Thủ, Sát Thủ tăng tốc bọc hậu khi người chơi dính bất lợi map; Quái Tinh Anh không phải Boss mang 1 trong 3 biến thể (*Thiết Vệ / Lôi Bộ / Huyết Trảm*) có chiêu cảnh báo Vàng/Đỏ và thưởng `+25%` Xu Vàng khi hạ.
  - **Router Co-op LAN ngoài Lobby (`/ws/coop`):** Danh sách người chơi online, gửi/nhận lời mời lập đội 2 người, chọn map/độ khó (tự reset Ready khi đổi cấu hình) và phát lệnh `coop_launch` chung seed khi 2/2 sẵn sàng.
- **Chế Độ Online P2P (WebRTC) & Bạn Bè Đa Mạng (`webrtcP2pTransport.ts`, `onlineSocialClient.ts`, `FriendsModal.tsx`):** Kiến trúc **0 đồng hạ tầng** dùng STUN công khai (`stun.l.google.com:19302`, `stun.cloudflare.com:3478`), trao đổi SDP/ICE qua Supabase Realtime Broadcast và **ngắt kênh signaling ngay khi DataChannel mở** (0 tốn quota trong trận).
  - **Bạn bè & Presence:** Bảng `public.friendships` + RLS + RPC tìm kiếm theo `#UID` / tên trên Supabase; cập nhật trạng thái `Online / Đang PvP / Đang Co-op / Trong trận / Offline` tức thì và gửi lời mời trực tiếp.
  - **Co-op Online P2P:** Dual DataChannel (`unreliable` cho snapshot vị trí `25Hz`, `reliable` cho đòn đánh Guest/kết thúc trận) kèm lọc gói cũ theo `seq` và gom hit không mất đòn.
  - **PvP Online P2P:** Chọn ẩn công bằng **Commit–Reveal SHA-256** (`pvpCommitHash.ts`) và bộ đệm jitter `2` tick trên máy khách P2 khi chạy qua Internet Wi-Fi.
- **Đồng Bộ Combat Co-op LAN 2 Người (`coopCombatSync.ts`, `coopLanClient.ts`, `server/pvpRelayPlugin.mjs`):** Chạy **Host-Authoritative** trực tiếp trên `/ws/coop` (cùng dự phòng `BroadcastChannel` 2 tab; tách biệt hoàn toàn `/ws/pvp`).
  - **Cân bằng & Thưởng Co-op:** Quái thường **`×1.65` HP**, Boss **`×1.85` HP**, sát thương địch **`×1.12`**. Cộng thêm **`+20%` Xu Vàng** (chồng với `+30%` ngoài PvP → `×1.56`) và có tỷ lệ **rớt thêm Ngọc Lục Bảo kèm thông báo** (quái thường `8%` +1 ◆, Boss `35%` +2–3 ◆, vượt ải `45%` +2–4 ◆ đồng bộ cho cả 2 người). AI chia mục tiêu động **không khựng** giữa Host và Guest (`resolveCoopTargetSlot`, giữ mục tiêu `1.8–2.6s`, đổi mượt khi phản đòn mạnh, áp sát gần hơn `≥ 180px`, hoặc gục ngã).
  - **Gục Ngã & Hồi Sinh:** Khi 1 người về 0 HP (người kia còn sống) sẽ vào trạng thái **Gục Ngã (`18s` chờ cứu)** thay vì thua ngay; đồng đội đứng trong vòng **`95px`** (giữ **`[F]`** tăng tốc `×1.4`) để hồi sinh sau **`2.2s`** ở `45%` HP + `1.6s` bất tử. Chỉ Game Over khi **cả 2 cùng gục ngã**.
  - **HUD & Minimap:** Hiển thị thẻ đồng đội góc trên trái, thanh tiến trình hồi sinh, bảng tên nổi `[ĐỒNG ĐỘI]` và chấm xanh ngọc trên Minimap.
- **Địa Hình Mở Rộng Gồ Ghề, Chi Tiết & Hiệu Ứng Thời Tiết (`arenaEnvironment.ts`, `arena.ts`):** Kéo rộng sàn đấu PvE để tạo không gian giao tranh và khắc họa chi tiết (Map 1–4: **`6200px / 124m`**; Map 6–8: **`6600 / 7200 / 7800px`** — `132m / 144m / 156m`; giữ `5000px` cho Lobby/Training/Duel/PvP/Map 5). Mặt sàn gồ ghề liên tục (`-30..+20px`), đổ lớp đá/đất & vật trang trí không va chạm (cột đèn, kiếm gãy, tinh thể băng, ống hơi lò rèn, cổ ngữ) cùng **4 hiệu ứng mới tuân thủ luật miễn khống chế cứng của Boss**:
  - *Bùn Lầy / Bùn Băng (Map 1, Map 6):* 3 hố bùn/tuyết nhão giảm **`-32%` tốc chạy** mặt đất (nhảy/lướt để vượt).
  - *Lốc Xoáy Di Động (Map 2, Map 8):* Cuốn hút & hất tung `vy = -460` quái/người chơi (**Boss miễn hút & miễn hất, chỉ nhận sát thương + chậm `1.6s`**; quái không bỏ chạy khi thấy lốc). Map 5 bỏ lốc xoáy, tăng mật độ đá bay và giảm `10%` sức mạnh địch (`map5PowerMult = 0.9`).
  - *Động Đất Sạt Lở (Map 4, Map 7):* Chu kỳ **`14s`**, cảnh báo rung `1.5s` — trúng đòn nếu đứng trên đất (nhảy/né để tránh hoàn toàn; **Boss miễn hất/choáng**).
  - *Mưa Bão / Bão Tuyết / Khói Giảm Tầm Nhìn (Map 1, 3, 4, 6, 7):* Lớp sương/mưa/khói viền màn hình giữ vùng giữa trong suốt để đảm bảo đọc đòn cảnh báo Vàng/Đỏ rõ ràng ở 60 FPS.
- **Vật Lý Chiến Đấu & Cơ Chế Map 1–8 (`mapPhysics.ts`, `terrainGenerator.ts`, `naturalHazards.ts`):** Loại bỏ/tối giản bệ vướng (Map 1 & Map 4: `0` bệ; Map 2: `2` bệ tre đàn hồi; Map 3: `2` bệ biên thu lôi; Map 5 giữ nguyên `VoidFloatingRockField`; Map 6–8 sàn mở rộng không bệ chồng lấp). Vật lý chung: **Domino/Bowling Knockback**, **Dội Tường** (Boss miễn khống chế cứng), và **thiên tai hai chiều**. Cơ chế đặc trưng:
  - *Map 1 (`crimson_moon`):* **Trăng Đỏ Cuồng Nộ** mỗi `22s` (`8s`: cả quái thường lẫn Boss `+28% ST`, `+20%` tốc chạy, `+22%` tốc đánh; người chơi `-15%` hồi máu; Phản Đòn Vàng hồi `+6% HP`, `×1.5` phá giáp thế). `3` đèn dầu treo trần chặt rơi tạo vũng lửa áp chế quái thường.
  - *Map 2 (`sakura_ruins`):* **Gió Mùa** đổi chiều mỗi `12s` đẩy lực ngang + `2` bệ tre đàn hồi.
  - *Map 3 (`thunder_citadel`):* **Vũng mưa dẫn sét** gây **Quá Tải** (`+25%` ST nhận vào, `-14 NL`); bấm Đỡ đúng lúc để **Phản Sét** (`+18 NL`, giật ngược kẻ địch).
  - *Map 4 (`obsidian_foundry`):* **2 hố dung nham** có cầu thép sập sau `1.8s` + `4` băng chuyền kéo vào hố lửa.
  - *Map 6 (`map6`):* **Sàn băng trơn thật** + **Hàn Khí Tích Tụ** (đứng yên `≥ 2.2s` bị `-28%` tốc chạy, `-15%` tốc đánh).
  - *Map 7 (`map7`):* **Khe Tro Phun** mỗi `8.5s` gây **Thiêu Rụi** (`-35%` hồi máu + đốt).
  - *Map 8 (`map8`):* **Trọng Lực Hư Vô** đảo chu kỳ `16s` (**Nặng `×1.45`** / **Nhẹ `×0.68`**) + **Xoáy Hư Vô** kéo nhẹ trước lúc đổi pha.
- **Gacha Ngọc Lục Bảo (`200` ×1 / `1,800` ×10 — đã tăng ×2 lượng Ngọc):** Rơi `2 / 6 / 8 / 18 / 34 / 80 ◆`, Pity `≥ 18 ◆` ở lượt `20`.
- **Đúc Cổ Vật (`220` ×1 / `1,980` ×10) & Cửa Hàng:** Pity Sử Thi `10`, Huyền Thoại/Thần Thoại `30`; mỗi lượt thử Cầu Vồng `0.01%` (`0.0001`). Đổi kệ Shop tốn **`135 Xu Vàng`**, Phân giải hoàn **`30%` Xu Vàng**. **Rơi đồ chiến đấu:** chỉ **đánh Boss** mới rớt trang bị (ả/đợt thường không rớt đồ); **Hardcore** tăng **`×1.75` tài nguyên** (Xu Vàng & nguyên liệu) và tỉ lệ rớt đồ xịn cao hơn (`Epic/Legendary/Mythic`).
- **Đột Kích Roguelite Biến Dị & Đa Hiệu Ứng Map (`expeditionMutations.ts`, `MapPhysicsController.setupDual`):**
  - Mỗi lượt Đột Kích (`3×10`) mở khóa **8 Biến Dị Kỹ Năng** chạy riêng trong lượt (*Phản Chấn Sóng Nổ, Tàn Ảnh Nổ Tung, Cú Đẩy Chiến Thần, Lưỡi Kiếm Lôi Điện, Băng Ấn Vỡ Vụn, Hỏa Ấn Chặt Xác, Không Chiến Bất Tận, Xúc Tác Nghịch Cảnh*), chọn 1/3 sau phòng Tinh Anh, Boss, Ấn Nguyền hoặc phòng Đa Hiệu Ứng.
  - **6 Tổ Hợp Đa Hiệu Ứng Map** (*Huyết Nguyệt Băng Hà, Bão Tố Lôi Vũ, Lò Trọng Lực Nặng, Tro Tàn Huyết Nguyệt, Băng Lôi Quá Tải, Phong Hỏa Hủy Diệt*) chạy song song 2 cơ chế bản đồ cùng lúc, gắn nhãn rõ trên từng cửa phòng và thưởng thêm **Thạch Anh, Hồng Ngọc & `+35%..45%` Xu Vàng**.
- **Sảnh và chọn chế độ.** Trên nền Đêm Trăng Đỏ, tướng đứng giữa khi nghỉ. Khi thử đòn thường, E hoặc Q, camera mở rộng để thấy Hình Nhân. Chọn **Chiến Đấu** để vào Chiến Dịch, Đột Kích, Đối Kháng hoặc Phòng Tập. Chiến Dịch có một danh sách 8 map: Map 1–5 có 15 ải/map, Map 6–8 có 20 ải/map và nút vào các ải đã mở. Mở mục địa hình để đọc cơ chế riêng. Trong trận, cảnh báo nằm bên trái thanh kỹ năng và bản đồ nhỏ ở bên phải; HUD Map 6–8 ghi đúng số map và ải trên tổng 20.
- **Cửa Hàng và Chiêu Mộ.** Danh mục bên trái chuyển giữa bảy mục. Kệ mua trực tiếp tách Tướng, Trang Bị và Ngọc. Chiêu Mộ Tướng cho phép duyệt chân dung và xem tỉ lệ cơ bản của từng tướng. Duyệt chân dung không thay đổi kết quả quay hoặc mốc bảo đảm.
- **Armory (`ArmoryOverlay.tsx`) & Soi Đồ (`MatchGearInspector.tsx`):** Sân khấu solo 52% bên trái, thẻ Chọn Tướng hiển thị **30 tướng** với tướng đã sở hữu xếp trước và biểu tượng khóa cho tướng chưa có. Thẻ Nâng Cấp & Chỉ Số cho xem trước chỉ số `trước → sau (+/-)` bên phải 48% và nâng cấp Lv.1→Lv.5 trực tiếp. **Hiển thị đủ toàn bộ đồ/ngọc đang sở hữu**; món đã lắp hết ở tướng khác hiện khóa (`Đã lắp: <Tên Tướng>`) kèm nút **Đi tới `<Tên Tướng> →`** (`getEquippedHoldersForItem`) thay vì ẩn khỏi kho.
- **Lưu Trữ & Tài Khoản LAN (`relicsAndSave.ts`, `server/playerAccountsPlugin.mjs`):** Khách lưu tại `localStorage` khóa **`stickman_battle_save_v1`** (`version: 2`); tài khoản LAN lưu trong SQLite trên máy chủ (`scrypt` + mã khôi phục 1 lần + phiên 30 ngày).
- **Âm Thanh Hybrid (`src/game/audio.ts`, `public/audio/README.md`):** Ưu tiên file `.mp3`/`.wav`/`.ogg` trong `public/audio/` (có `pitchJitter`) và tự dự phòng sang Web Audio API synth.


---

## Cốt Truyện Kiệm Lời, SFX Thoại/Elite, Elite Battle và giao diện tiếng Việt

- **Cốt truyện kiệm lời (2 Hồi — gắn thẳng vào Chiến Dịch 8 Map):**
  - Mỗi cảnh chỉ **2 lượt thoại ngắn**, dùng chính tướng người chơi đang chọn (chân dung + tên thật, lời thề mở đầu thích ứng theo **5 phe phái Lore**), tự phát **1 lần duy nhất lần đầu** ở: Mở đầu game (Prologue), Ải 1 mỗi Map, Ải giữa/Miniboss (Ải 5 Map 1–5 · Ải 10 Map 6–8), Trước & Sau Boss cuối Map (Ải 15 / Ải 20).
  - Trong trận: 1 dòng callout **không chặn gameplay (`3.2s`)** khi Boss hoặc Tướng Lĩnh Tinh Anh xuống **50% HP**.
  - **Biên Niên Sử (`StoryChronicleModal`):** Mở từ Sảnh Chính và Bản Đồ Chiến Dịch để xem lại mọi cảnh đã mở. Save cũ tự mở sẵn cảnh tương ứng với các ải đã vượt.
- **SFX Hybrid (`src/game/audio/storyEliteSfx.ts`):** Tổng hợp Web Audio + hỗ trợ ghi đè `.mp3` (`story/blip_*`, `story/advance`, `story/skip`, `story/scene_open`, `elite/horn`, `elite/guard_break`, `elite/phase_callout`, `elite/victory`) kèm tự động hạ nhẹ BGM khi đang thoại (`setDialogueDucking`). **Không dùng Web Speech API / TTS.**
- **Elite Battle (`Truy Nã Tinh Anh`, `mode: 'elite_battle'`):**
  - **8 Hợp Đồng Tinh Anh** theo 8 vùng đất (**#1 `crimson_vanguard` mở sẵn từ đầu**, #2–#8 mở theo Map tương ứng), **3 Bậc Độ Khó (I / II / III)**, có thoại trước/sau trận.
  - Đội hình Tướng Lĩnh mang **2–3 Trait cố định** (Bậc III thêm Trait thứ 3) và **Arena Modifier** ở Bậc II–III.
  - **Phá Giáp Tinh Anh (`3.5s`):** Tướng Lĩnh mang cờ `isEliteCommander: true`, `isBoss: false` (giữ nguyên luật miễn khống chế cứng của Boss). Phá thanh Giáp gây Choáng Phá Giáp **`3.5s`** (`+35% ST`) kèm SFX/VFX.
  - **Thưởng:** Lần đầu mỗi bậc thưởng **Xu Vàng (`souls`) + Ngọc Lục Bảo (`emeralds`) + Mảnh Tướng (`heroShards` của tướng đang chọn)**; đánh lại chỉ thưởng **Xu Vàng** vừa phải.
- Giao diện và lời thoại dùng tiếng Việt có dấu. Bản lưu cũ được giữ nguyên tiến độ khi chuyển về tiếng Việt.
