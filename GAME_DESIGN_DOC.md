# STICKMAN BATTLE — Master Game Design Document (GDD)

> Tài liệu thống nhất tầm nhìn, bản sắc gameplay, dàn nhân vật, hệ thống trang bị/nâng cấp, ngôn ngữ hình ảnh (VFX) và âm thanh (SFX) cho dự án **Stickman Battle (WebGL)**.

---

## 1. Bản Sắc Cốt Lõi (Core Pillars)
1. **Stylish Skill-Based 2D Action:** Không phải game spam chuột vô não — mỗi tướng có nhịp đánh, khoảng cách, cơ chế căn thời điểm (timing) và cách phá giải đối thủ riêng.
2. **High-Contrast Neon Silhouette Aesthetic:** Nhân vật stickman lõi tối viền phát sáng rực (có phụ kiện đặc trưng nhận diện ngay từ bóng dáng: song kiếm, khăn quàng mùa đông, mũ cao bồi + poncho) trên nền đấu trường đêm có chiều sâu parallax.
3. **Zero-Reskin Roster:** Mỗi tướng là một **Kit độc lập** về vũ khí, dáng đứng Idle (biểu cảm cá tính), cơ chế nội tại, chiêu E và chiêu Q điện ảnh.
4. **Responsive Controls (Ưu tiên Chuột + WASD):**
   - Di chuyển: `A / D` • Nhảy: `W / Space`
   - Đánh thường: **Click Trái (`LMB`)** hoặc `J`
   - Né (i-frame): **`Shift`**, **Click Phải (`RMB`)** hoặc `K`
   - Chiêu thức: `E` (Kỹ năng đặc trưng) • `Q` (Tuyệt chiêu) • `R` (Chiêu phụ tướng) • `U` (Armory / Build Đồ ở Lobby • Soi Đồ trong trận) • `Tab` (Soi Đồ 2 bên dạng MOBA) • `T` (Bật/tắt Rig) • `Esc` (Tạm dừng)

---

## 2. Hệ Thống Combat & Trạng Thái (Universal Mechanics)
| Cơ chế | Mô tả | Cách khắc chế / Tận dụng |
| :--- | :--- | :--- |
| **Block & Guard Break** | Kẻ địch đỡ đòn trực diện (giảm 80% sát thương, hiện thanh giáp & vòng khiên). | Đánh đòn nặng (Hit 5, E, Q) hoặc ép liên tiếp vỡ giáp (**GUARD BREAK**), hoặc vòng ra sau lưng / `Lùi + Click` để **xuyên đỡ hoàn toàn**. |
| **Dodge & Perfect Dodge** | Né đòn có i-frame; địch (Assassin/Boss) cũng biết né (`EVADE!`). | Né đúng thời điểm địch chém trúng kích **Slow-Mo + 25% Năng lượng**. |
| **Stun (Choáng)** | Khóa hành động & hiện sao quay trên đầu (Ronin Q: 0.48s/kiếm & 2s đáp đất; Alkone E: 1s). | Cửa sổ vàng để xả full combo hoặc nhặt phi đao. |
| **Escalating Venom (Độc Leo Thang)** | Độc 5 giây từ Denrai: giảm hồi máu (-60%) và đốt HP tăng dần **10% → 12% → 14% → 17% → 20%/s**. | Cực mạnh trước Boss máu dày hoặc kẻ địch hồi máu. |
| **Stealth (Tàng Hình)** | Ẩn thân khỏi tầm ngắm AI địch (Denrai E). | Tạo góc bắn an toàn hoặc đổi vị trí căn góc đồng xu. |
| **Physical Immunity / Damage Resist** | Miễn ST vật lý (Alkone Q: 5s → tối đa 10s) / Kháng 20% ST (Ronin Q: 3s). | Đổi chiêu chủ động khi bị bao vây. |

---

## 3. Phân Loại Chất Tướng (Hero Roles) & Kiến Trúc Kho Nhân Vật (Roster)

Khi dàn tướng mở rộng, **Sảnh Chờ (Lobby)** sẽ tách gọn khỏi **Kho Nhân Vật (Hero Vault)** có thanh **Tìm Kiếm theo tên** + **Bộ Lọc Chất Tướng (Role Filter)** + **Bộ Lọc Độ Khó**:

| Chất Tướng (Role) | Vai Trò & Phong Cách | Tướng Đại Diện |
| :--- | :--- | :--- |
| **Đấu Sĩ (Fighter)** | Cân bằng công thủ, combo cận chiến đầm tay, có khống chế & giảm sát thương. | **RONIN**, **TAKAYO** |
| **Sát Thủ (Assassin)** | Cơ động / tốc biến cực cao, giáp mỏng, trần kỹ năng & sốc sát thương mạnh. | **KAZETSU**, **ALKONE**, **CHIND**, **MUJINKAFU** |
| **Xạ Thủ (Marksman)** | Tầm xa, quản lý tài nguyên (đạn/pháo), căn góc / căn nhịp, giữ khoảng cách. | **DENRAI**, **HUYIYANG** |
| **Pháp Sư (Mage)** | Kiểm soát nguyên tố diện rộng, dồn chiêu & combo hiệu ứng phép thuật tầm trung-xa. | **AETHER** |
| **Triệu Hồi (Summoner)** | Điều phối thực thể phụ (hình nhân, cá mập đại dương) phối hợp khống chế & dồn sát thương trong PvE. | **G-NYX**, **OCEANOR** |
| **Đa Năng (Hybrid)** | Chuyển đổi linh hoạt cận chiến ↔ tầm xa, quản lý song song hai nhịp tài nguyên. | **JURAEN** |

> **Định hướng Roster:** Do game điều khiển **1 nhân vật** và ưu tiên **PvE (Survival Waves / Boss Rush) trước, PvP sau**, hệ thống loại bỏ vai trò thuần `Tank` và `Support`, tập trung mở rộng chiều sâu bằng `Summoner` và `Hybrid`.

### Quy Ước Chung & Thang Độ Khó 7 Sao ★
* **Tiêu chí độ khó:** `1–2★` Nhập môn (trực quan, ít phạt) • `3★` Chiến thuật (có điểm yếu rõ / cần giữ nhịp) • `4★` Kỹ thuật (điều phối thực thể phụ / quỹ đạo) • `5★` Kỹ năng cao (đa nhiệm tài nguyên / đổi dạng / phạt nặng khi hụt) • `6★` Siêu khó (không auto-aim / dễ mất thế trận khi dính đòn) • `7★` Cực hạn (timing khung hình / vẽ tự do tạo giao điểm / sai nhịp trả giá ngay).
* **Quy tắc PvE với Boss:** Boss miễn choáng/trói/kéo hút cứng (chuyển thành làm chậm 25% hoặc sát thương phụ); sát thương bùng nổ theo dấu/cộng dồn áp hệ số `bossMarkScale = 0.7` để giữ cân bằng Boss Rush.
* **Quy ước Engine:** `1m = 50px` • `maxEnergy = 100` • `attackSpeedMult > 1` là đánh **nhanh hơn** (`stateDuration = spec.duration / attackSpeedMult`).

### Nâng cấp độ khó Denrai — Thanh Đo Góc Đồng Xu (Hardcore Coin Gauge)
* Thay vì chỉ báo sáng đơn giản, khi Denrai tung xu (`E`), một **Thanh Đo Góc / Cung Góc** đồng bộ trực tiếp với góc nghiêng mặt đồng xu đang quay:
  * **Vùng Chuẩn (Xanh Ngọc):** Bắn trúng góc phản xạ chuẩn vào kẻ địch mục tiêu → **Đạn Độc `+25% ATK` + Độc 5s (`5% → 6% → 7% → 8% → 10%/s`) + Giảm hồi máu**.
  * **Vùng Lệch (Vàng/Xám):** Đạn bị phản xạ lệch theo góc thực của đồng xu — có thể **vô tình trúng kẻ địch đứng góc khác** hoặc **bắn hụt vào đất/không trung**!
  * **Vùng Nguy Hiểm (Đỏ — Mặt xu nghiêng ngược về Denrai):** Đạn **TỰ PHẢN NGƯỢC VÀO CHÍNH DENRAI (`SELF RICOCHET!`)** gây sát thương ngược cho bản thân nếu bấm quá vội!

---

## 4. Danh Sách Nhân Vật (Hero Roster — Thang Độ Khó 7 Sao ★)

### 1. RONIN — *Lãng Khách Trường Kiếm* (Đấu Sĩ • Độ khó 3/7 ★ • Sức mạnh 4/5 • Cơ động 2/5)
* **Nhận diện:** Lõi tối viền cam-vàng, mặc **giáp nhẹ (+20 Giáp)** (giáp ngực, giáp vai, giáp cẳng tay) và cầm **1 thanh Trường Kiếm (Longsword)** dài uy lực; tốc độ chạy -20%, tầm đánh +10%, sát thương +5%.
* **Nội tại & Buff:** **Kiếm Ý** — tích 5 đòn trúng phóng **Sóng Hỏa Kiếm tầm trung xuyên đích + hồi 8 HP**; **Perfect Dodge** tự động tung **Phản Chém Iaido chữ X**; kết thúc Hit 5 vẩy tàn lửa *Chiburi*.
* **Đánh thường (`Click/J`):** Combo 5 đòn Trường Kiếm tầm xa (`Lùi+Click` xoay sau xuyên đỡ, `Chạy+Click` lướt đâm, Hit 3 xoay 360°, Hit 5 X-Cross, 1 Air Plunge).
* **E (*Blazing Pierce / Meteor Dive*):** Lướt xuyên trên mặt đất hoặc lao chéo nổ cột lửa từ trên không.
* **Q (*Vạn Kiếm Quy Tông* — CD 9.6s):** Nhảy cao hơn (+22% lực nhảy) triệu hồi **vòng tròn 15 thanh kiếm bay**, hất tay chỉ thẳng về hướng kẻ địch phóng liên hoàn gây choáng nhẹ → đáp đất tạo sóng chấn động **choáng 5m trong 2s** + **20% kháng sát thương trong 3s**.

### 2. ALKONE — *Huyết Đao Hành Giả* (Sát Thủ • Độ khó 5/7 ★ • Sức mạnh 4/5 • Cơ động 5/5)
* **Nhận diện:** Lõi tối viền đỏ hồng, **khăn quàng mùa đông vật lý dây**, dáng đứng **Contrapposto** khoanh tay trái, tay phải **tung hứng 1 con dao xoay cao trên đầu**. Chỉ số: **+10 Giáp**, **-10% HP** (`135 HP`), tốc độ đánh thường chậm hơn nhẹ và có **thời gian hồi 3 giây sau mỗi 5 đòn đánh thường**.
* **Nội tại & `[R]` Tốc Biến Phi Đao:** Bấm **`R`** để tốc biến ngay đến vị trí phi đao đang lơ lửng! Hạ gục kẻ địch trong lúc bật `Q` Huyết Nộ lập tức **RESET hồi chiêu E**.
* **E (*Tam Giác Ngược ▽*):** Vung tay ném 1 phi đao; trúng địch **choáng 1s**, tốc biến châm 1 nhát và bung **3 phi đao lơ lửng hình tam giác ngược cao (5s)** kèm tăng độ cao nhảy. Nhảy chạm dao hoặc bấm `R` tốc biến tới dao rồi `Click/J` chích cực thốn; nhặt đủ 3 dao nổ X-Cross + **giảm 15% hồi chiêu E**.
* **Q (*Huyết Nộ — Giới Hạn 5s*):** Cú lao tầm ngắn (xịt mất chiêu!). Trúng kích **đúng 5 giây miễn ST vật lý** (đồng thời **giảm 15% tốc chạy**), **hút 5–10% máu**, chạm **10 đòn kích Chí Mạng +100%**.

### 3. DENRAI — *Xạ Thủ Cao Bồi* (Xạ Thủ • Độ khó 5/7 ★ • Sức mạnh 5/5 • Cơ động 3/5)
* **Nhận diện:** Viền vàng hổ phách, **mũ cao bồi rộng vành** (lóe sao vàng mép mũ mỗi khi nạp xong đạn), áo **poncho bay**, súng lục ổ quay xoay quanh ngón tay khi đứng nghỉ.
* **Nội tại & Buff (*Ổ Đạn 6 Viên*):** Viên thứ 6 chí mạng nổ sét phá giáp; lộn né (`Shift/RMB`) lập tức nạp đầy 6 viên. Bắn trúng **Vùng Xanh Đồng Xu** còn **hồi ngay +2 viên đạn** và **giảm 20% hồi chiêu Q High Noon**!
* **Đánh thường (`Click/J` — Bắn Tự Do 360° Theo Chuột):** Bắn đạn theo đúng vector hướng vị trí chuột click tới hết tầm tối đa (~27.5m xuyên địa hình đa tầng), cánh tay & súng xoay mượt theo góc ngắm bằng **2-Bone IK**; khi có **Đồng Xu (E)** đang bay vẫn ưu tiên tự bắn trúng xu để giữ nhịp Ricochet.
* **E (*Đồng Xu Độc Tiễn + Tàng Hình*):** Hất đồng xu xoay lên không trung & ẩn thân kèm **Thanh Đo Góc 0°–180°**. Vùng Xanh (`72°–108°`) bắn Đạn Độc (`+25% ATK` + Độc 5s `10→12→14→17→20%/s` & giảm hồi máu); Vùng Vàng nảy lệch; Vùng Đỏ (`<28°` / `>152°`) **TỰ PHẢN NGƯỢC VÀO CHÍNH MÌNH**!
* **Q (*DUAL HIGH NOON* — CD 9.6s):** Hoàng hôn buông xuống + **xoay chéo màn hình** → Denrai **nhảy bật lùi xa hơn** rút **2 tay 2 súng** xả liên thanh **12 phát sấm sét chí mạng**, sau đó **lộn ngược về sau (backflip) cất gọn 1 khẩu súng**!

### 4. CHIND — *Xích Ảnh Dị Sát* (Sát Thủ • Độ khó 6/7 ★ • Sức mạnh 5/5 • Cơ động 5/5)
* **Nhận diện:** Dáng đứng bình tĩnh lịch lãm, **áo choàng đen bay**, **mặt nạ đen đơn giản với 2 mắt hình chữ nhật phát sáng TRẮNG**, bao kiếm vắt chéo hông trái (tay trái luôn tựa lên bao kiếm), tay phải đút túi chứa dây xích.
* **Nội tại (*Dị Thể <20% HP*):** Khi HP tụt dưới 20%, ChinD tự hóa **Dị Thể** — đội thêm **nón Kasa đen của Nhật Bản**, 2 mắt mặt nạ chuyển **XANH DƯƠNG rực sáng**, nhận **+15% sát thương vật lý**, **-10% hồi chiêu** và **+5% thời gian chiêu**.
* **Đánh thường (`Click/J`):** Tầm trung dùng **chuỗi mắt xích đầu giáo uốn lượn** nhịp quăng chậm đầm lực (lia ngang / tung chéo / quật dọc).
* **E (*Xích Giáo Lửa 10m — Radar Không Hỗ Trợ*):** Bước lùi, hơi cúi đầu mắt ngẩng lên và vòng chuỗi xích sau lưng; **làm chậm thời gian 3s** kèm **Radar hình nón quét lên xuống liên tục KHÔNG tự ngắm**. Bấm dừng (`E` / `Click`) ở góc nào, chuỗi xích mũi giáo lửa đâm xuyên **10m (`500px` trên bản đồ 100m)** theo đúng góc đó, gây **+120% sát thương bộc phát** & ép toàn bộ địch trúng vào hoạt ảnh **bị đâm xuyên (`impaled`)**!
* **Q (*Anh Đào Thế Thân Khắp 100m + `[F]` Gọi Hoa Bay Về + Click Biến Chém*):** Đòn đánh đầu tiên sắp trúng ChinD làm vỡ thành **56 cánh hoa anh đào rơi thưa khắp bản đồ 100m** (chạm đất biến mất), ChinD rút **kiếm thẳng**. Người chơi **click chuột vào vị trí bất kỳ (đất/không trong phạm vi đánh địch)** để biến đến chém rồi rút về cánh hoa an toàn gần địch (**đánh xịt -2 lá**, **trúng đòn mất hết hoa ngay!**). Khi sắp hết hoa gần địch, bấm **`F`** để gọi hoa từ xa bay về vùng đánh tiếp tục combat — bấm **`F` lần nữa** để hủy gọi khi cần an toàn! Kết hợp bấm **`R`** bê kẻ địch ném ngang ngã dồn đội địch (`stunned`).

### 5. AETHER — *Lôi Tinh Pháp Sư* (Pháp Sư • Độ khó 3/7 ★ *(dễ tiếp cận hơn Ronin trong PvE)* • Sức mạnh 5/5 • Cơ động 2/5)
* **Nhận diện:** Áo choàng pháp sư lam đen, mũ trùm phép, **Túi Phép phát sáng** bên hông và **Trượng Lôi Tinh (Astral Thunder Staff)** phát quang đỉnh tinh thể. Chỉ số: **+5 Giáp / +25 Giáp Phép** (cùng hệ thống Giáp Phép mới cho cả 4 tướng cũ: Ronin +15, Alkone +12, ChinD +10, Denrai +8).
* **Đánh thường (`Click/J`):** Ném **Túi Phép** tầm trung-xa phát nổ diện rộng gây **Sát Thương Phép** (có biến thể ném chéo trên không).
* **E (*Lôi Quang 360°* — CD 12s, duy trì 5.8s):** Giữ chuột trái xoay trọn **vòng tròn 360°** quanh Aether: duy trì ST phép cao + bùng nổ 110%, **xuyên +15% Giáp Phép**, **Làm chậm 40% trong 2s**!
* **Q (*Bão Sét Trượng Thiên* — 7s • CD 20.4s):** Cắm mạnh trượng xuống đất, **bay lên không trung (dùng `W` / `S` điều khiển bay lên xuống suốt 7 giây bão!)**, mở rộng tầm nhìn & dựng khiên bất khả xâm phạm; mây đen giáng sét liên tục gây **Choáng `1.2s`** & Tê `0.3s`/tia!

---

## 4B. Kế Hoạch Dàn Nhân Vật Mở Rộng — Đợt 1 (Sẵn Sàng Triển Khai)

> Chi tiết bảng đòn `AttackSpec`, công thức và danh sách combo nằm trong đặc tả Đợt 1; dưới đây là chuẩn thiết kế chính thức để triển khai vào `types.ts`, `classes.ts`, `attacks.ts` và module riêng `src/game/heroes/<id>.ts`.

### 6. KAZETSU — *Phong Lưu Kiếm Khách* (Sát Thủ • Hạng B • Miễn phí • Độ khó 2/7 ★ • Sức mạnh 3/5 • Cơ động 4/5 • ✅ Đã Triển Khai)
* **Nhận diện:** Viền lục gió nhạt (`#bef264`), băng đô dài bay theo hướng chạy (dựng ngược khi đầy Gió), katana mảnh (`wind_katana`) + vỏ tre.
* **Chỉ số chuẩn:** `150 HP` • `2 Giáp / 6 Giáp Phép` *(giáp mỏng đúng chất Sát Thủ)* • `moveSpeed 405` • `damageMult 1.00` • `attackSpeedMult 1.10` • `dodgeSpeedMult 1.12` • `energyGainMult 1.10`.
* **Nội tại (*Phong Lực* — 0..100 Gió):** Chạy (+10/s), trên không (+14/s), Né (+15), đánh trúng (+6), dùng E (+25); đứng yên >1.5s tụt -12/s. Từ `≥50 Gió`: +8% tốc chạy. Đạt `100 Gió` (*Phong Khai*, giữ tối đa 6s): đòn đánh thường kế tiếp bắn thêm **Lốc Xoáy** xuyên địch (`26 ST`, tầm `300px`, hất tung `0.4s`).
* **Đánh thường (`Click/J`):** Combo 4 đòn kiếm gió (`14 → 16 → 18 [đánh 2 phía] → 30 [nặng, phá giáp]`), có `Chạy+Click` (*Phong Tiến*) và 2 đòn trên không (*Phi Yến* → *Lạc Phong Đạp*) — **không có chiêu chém sau như Ronin**.
* **E (*Ngự Phong Bộ* — Hồi 5.0s):** Lướt `220px` (ngang trên đất hoặc chéo lên 45° trên không, 1 lần/nhảy), `0.18s` đầu miễn nhiễm, cuối đường nổ sóng đẩy `18 ST`. Lướt xuyên đòn/đạn địch (*Thuận Phong*) hoàn **40% CD E + 20 Gió**.
* **Q (*Cuồng Phong Cửu Thiên* — Hồi 12s):** Bật bão lớn (`285px`, tiêu Gió mở rộng tối đa `+30%`) **tại đúng vị trí trỏ chuột không giới hạn tầm đánh** — **bất kỳ kẻ địch nào trúng lập tức bị cuốn xoay tròn lên không trung & bất động chóng mặt**, sau đó Kazetsu bay đảo chém liên hoàn `6 × 22 ST` (giảm 30% ST nhận), nhát cuối hất văng + choáng `1.0s` và nhận **+15% tốc chạy trong 5s**!

### 7. G-NYX — *Chủ Nhân Con Rối* (Triệu Hồi • Độ khó 4/7 ★ • Sức mạnh 3/5 • Cơ động 3/5 • ✅ Đã Triển Khai)
* **Nhận diện:** Viền hồng cánh sen (`#d946ef`), 10 sợi chỉ phát sáng (`puppet_strings`) nối từ tay tới **Hình Nhân** lơ lửng độc lập (`80 HP`, `6 Giáp`, ST bằng `60%` G-Nyx, vỡ hồi sau `6s` và +2s CD E).
* **Chỉ số chuẩn:** `140 HP` • `4 Giáp / 14 Giáp Phép` • `moveSpeed 350` • `damageMult 1.00` • `attackSpeedMult 0.98` • `cooldownMult 0.95` • `energyGainMult 1.08`.
* **Nội tại (*Đồng Bộ Dây Rối & Kẹp Chỉ* + `[R]` Đổi Chế Độ):** Mọi đòn đánh của G-Nyx kích hoạt đòn tương ứng tại vị trí Hình Nhân. Địch nằm trong dải `60px` quanh sợi chỉ nối giữa hai bên khi trúng đòn chịu **Kẹp Chỉ (+40% ST + Choáng 0.6s, CD 1.5s/địch)**. Bấm **`R`** chuyển Hình Nhân giữa *Theo Chân* và *Giữ Chỗ* (hồi 0.5s).
* **Đánh thường (`Click/J`):** Combo 3 đòn roi chỉ (`14 → 16 → 22` + Hình Nhân đánh đồng bộ `8 → 10 → 13`), đòn 3 kéo địch vào sợi chỉ kích Kẹp Chỉ.
* **E (*Giật Chỉ* — Hồi 6.0s):** Chạm nhanh = **Kéo** Hình Nhân về G-Nyx quét mọi địch trên chỉ (`28 ST`, choáng `0.4s`); Giữ ≥0.3s = **Ném** Hình Nhân tới điểm chuột (tối đa `600px`, nổ `24 ST`, tự chuyển sang *Giữ Chỗ*). Kéo trong vòng `3s` sau khi Ném (*Chuyền Chỉ*) **miễn CD thêm & +30% ST**.
* **Q (*Sân Khấu Rối Ma* — Hồi 16.8s):** Trói chỉ tối đa 10 địch trong `640px` suốt `4s` (quái thường bất động, Boss vẫn nối chỉ nhưng không bị trói); **52% ST** gây lên 1 mục tiêu lan sang toàn bộ địch nối chỉ; **nếu chỉ trói duy nhất 1 mục tiêu (Solo Boss / 1v1 Duel) chuyển thành +25% ST trực tiếp (`ĐỘC DIỄN +25%!`)**; Hình Nhân hóa *Diễn Viên Chính* (`100% ST`, miễn vỡ); kết thúc nổ `36 ST` + choáng `0.8s`.

### 8. JURAEN — *Hiệp Sĩ Xích Thương* (Đa Năng / Hybrid • Độ khó 6/7 ★ • Sức mạnh 5/5 • Cơ động 4/5 • ✅ Đã Triển Khai)
* **Nhận diện:** Viền xanh ngọc đậm (`#14b8a6`) pha vàng đồng (`#facc15`), choàng vai lệch, cầm **Thương-Pháo Biến Hình (`gun_lance`)** — khi phi mất giáo sẽ rút **Dao Găm** cận chiến hoặc bấm `[R]` sang Pháo cho tới khi chạy tới nhặt lại giáo.
* **Chỉ số chuẩn:** `160 HP` • `25 ATK Lai` • `12 Giáp / 8 Giáp Phép` • `20% CRIT / 160% ST CRIT` • `moveSpeed 360` • `damageMult 1.02` • `reachMult 1.05` • `attackSpeedMult 1.00`.
* **Nội tại (*Song Tài Nguyên Cận–Xa, Mất Giáo & `[R]` Đổi Dạng*):** Quản lý song song **Đạn Áp Suất (0–4)**, **Nhiệt Lưỡi (0–100)** và **trạng thái cầm Giáo**. Đánh Thương gắn **Dấu Mục Tiêu (3s)**, +12 Nhiệt/đòn, cứ 3 đòn nạp `+1 Đạn`. Bắn Pháo tốn 1 Đạn, xả `-18 Nhiệt`, kích nổ Dấu **+60% ST**. Khi phi mất giáo ở chiêu Q, dạng cận chiến tự đổi sang **Dao Găm** tầm gần cho tới khi chạy lại gần cây giáo đang cắm dưới đất để tự nhặt lại (hoặc bấm `[R]` bắn Pháo).
* **Đánh thường (`Click/J`):** *Có Giáo:* combo 3 đòn thương (`18 → 22 → 34 [xuyên 40% giáp]`) + Air Plunge *Thiên Giáng Thương* (`40 ST`). *Mất Giáo:* combo **Dao Găm** 2 đòn nhanh tầm gần (`12 → 16 ST`). *Dạng Pháo:* bắn tia áp suất `700px` (`24 ST`, xuyên 1 địch).
* **E (*Bổ Nhào Ghim Vị Trí / Móc Xích* — Hồi 5.5s):**
  * *Dạng Thương (chưa đổi Pháo, đang cầm giáo):* Bấm `E` vào trạng thái ngắm ghim vị trí, **Click chuột bất kỳ đâu trên sàn đấu** để bật nhảy **đường vòng cung** lao thẳng tới bổ xuống gây **150 ST + Choáng 1.0s + hất văng địch rất xa**!
  * *Dạng Pháo:* Phóng dây móc kéo Juraen lao vào địch (`450px`), đâm xuyên 50% giáp & hoàn `+1 Đạn`.
* **Q (*Phi Giáo Đoạt Mệnh* — Hồi 10s):** Yêu cầu đang cầm giáo. Mở **Radar xoay tốc độ cao (nhanh hơn ChinD)** tầm siêu xa **`1180px` (~23.6m)**, bấm `Q`/`Click` để phi giáo theo góc khóa:
  * **Trúng Thân:** Sát thương chỉ tăng **+15% so với ATK gốc** (`~29 ST × dmgMult`).
  * **TRÚNG ĐẦU (HEADSHOT):** **Kết liễu ngay lập tức dù địch nhiều HP!**
  * **Mất Giáo:** Giáo bay xong sẽ cắm xuống sàn với cột sáng định vị; chạy lại gần trong `82px` để tự động nhặt lại (+1 Đạn). Trong lúc chưa nhặt chỉ có thể đánh bằng **Dao Găm** hoặc bấm `[R]` sang **Pháo**.

### 9. MUJINKAFU — *Vô Ảnh Kiếm Tôn* (Sát Thủ • Độ khó 7/7 ★ • Sức mạnh 5/5 • Cơ động 5/5 • ✅ Đã Triển Khai)
* **Nhận diện:** Lõi đen tro, viền trắng tinh (`#f8fafc`), ruy-băng trán dài, chỉ thấy **vỏ kiếm rỗng (`invisible_blade`)** — lưỡi kiếm ẩn hoàn toàn, chỉ lóe vệt sáng `0.08s` lúc chém.
* **Chỉ số chuẩn:** `128 HP` • `0 Giáp / 6 Giáp Phép` • `moveSpeed 420` • `damageMult 1.00` • `attackSpeedMult 1.18` • `cooldownMult 0.95` • `dodgeSpeedMult 1.30`.
* **Nội tại (*Vô Kiếm Ý & Kiếm Khí Mana* + `[R]` Tra Kiếm):** Đòn đánh không tự ngắm (chém theo hướng chuột) và **tiêu tốn Mana Kiếm Khí (`14` mỗi đòn thường, `18` đòn lướt; hết mana không thể đánh thường liên tiếp, phải chờ hồi `16/s` hoặc dùng `[R]` hồi `+6/vết` + `+18` khi Nhất Thiểm!)**. Đánh trúng đặt **Vết Trảm Ẩn** (`3.5s`, tối đa `6` vết/địch). Bấm **`R`** kích nổ đồng loạt (`14 ST/vết`, từ 4 vết xuyên 50% giáp; `0.5s` cuối kích *Nhất Thiểm* `+25% ST & +15 NL`). Vết hết hạn hoặc đánh hụt trọn chuỗi 3 đòn trừ `10 NL`.
* **Đánh thường (`Click/J`):** Chuỗi 3 đòn siêu nhanh (`6 → 7 → 10 ST` trực tiếp + `1 vết/đòn`, tốn `14 Mana/đòn`), `Chạy+Click` (*Xuyên Ảnh* lướt `460px` tốn `18 Mana`), trên không *Lạc Ảnh → Vô Ảnh Trụy* (Air Plunge bổ xuống đất `32 ST` + gắn 1 Vết Trảm Ẩn).
* **E (*Hư Không Bộ* — Hồi 7.0s):** Lướt `300px` về hướng chuột (`0.2s` miễn nhiễm, đặt `1 vết` lên địch lướt qua) và để lại **Ảnh Kiếm** (`2.5s`). Bấm `E` lần 2 dịch chuyển về Ảnh Kiếm cắt đường thẳng (`12 ST + 2 vết` lên mọi địch trên đường). Không bấm lần 2 tăng `+1s` CD E.
* **Q (*VÔ HÌNH TRẢM* — Hồi 14s):** Màn hình chuyển trắng-đen, làm chậm thế giới còn `5%` trong **3.7 giây** (Mujinkafu miễn ST khi vẽ). Người chơi **vẽ tự do bằng chuột (`LMB` kéo tự do, tối đa 7 nét hoặc tự cắt nhau, tổng dài tối đa `2400px`; bấm `R`/`RMB` kết thúc sớm)**. Hết giờ Mujinkafu tra kiếm cái *tách*, **phát hiệu ứng kiếm chém quét liên hoàn theo đúng các hướng vừa vẽ**:
  * **Có ít nhất 1 giao điểm trúng hitbox địch (`k ≥ 1`):** Kích hoạt **SÁT THƯƠNG BÙNG NỔ!** Địch nhận Vết Q (`22 ST/vết`, tối đa 12 vết), nhân thêm `+20%` mỗi giao điểm (tối đa `+60%`), đồng thời kích nổ gộp toàn bộ Vết thường đang có (Boss áp `bossMarkScale = 0.7`).
  * **Chỉ trúng vệt vẽ thường, không có giao điểm nào trúng địch (`k = 0`):** **Không gây sát thương bùng nổ** — địch **chỉ bị Choáng 1.0 giây** (Boss giảm còn làm chậm 25% trong `1.0s`).

### 10. TAKAYO — *Chiến Giáp Titan* (Đấu Sĩ • Độ khó 4/7 ★ • Sức mạnh 5/5 • Cơ động 3/5 • ✅ Đã Triển Khai)
* **Nhận diện:** Lõi xanh đen cơ giáp, viền chàm-lam (`#6366f1`), găng tay thủy lực nặng, vai giáp vuông và lò phản ứng ngực. Khi bật `Q` phóng to `1.48x` thành **Robot Đại Cỡ** có ăng-ten chữ V & cửa ngực mở xả tên lửa!
* **Chỉ số chuẩn:** `192 HP` • `31 ATK Vật Lý` • `26 Giáp / 16 Giáp Phép` • `moveSpeed 348` • `CD E 7.8s (4.2s trong Q) / CD Q 16.8s`.
* **Đánh thường (`Click/J`):** Combo 4 đòn **Đấm Bốc Thủy Lực** — **Hit 3 KNOCKOUT UPPERCUT hất tung địch lên không trung** để nhảy lên đánh Air combo; Hit 4 phá giáp; Chạy húc vai; Air Plunge.
* **E thường (*Vật Ngã Phá Giáp* — CD 7.8s):** Lao tới — **phải tóm trúng địch** mới kích hoạt hiệu ứng: vật ngã địch ra sau lưng 1 đoạn (Boss miễn ném → đập chấn động + làm chậm 25%), **giảm 20% mọi ATK đối phương trong 10s**, **gây thêm +5% ST vật lý trong 10s**, và **mở rộng tầm nhìn +20% trong 10s**!
* **Q (*BIẾN HÌNH ROBOT ĐẠI CỠ* — 10s • CD 16.8s):** Lúc biến hình **bật văng kẻ địch gần ra tầm xa kèm Choáng `1.0s`**! Tăng **+60 Giáp / +30 Giáp Phép**, **+55% Sát thương bùng nổ**, **-28% tốc đánh**, **+20% tầm nhìn** và mở khóa **E Tên Lửa Ngực**!
* **E trong Q (*Mở Ngực Bắn Tên Lửa Liên Hoàn* — CD 4.2s):** Mở cửa ngực bắn **10 tên lửa plasma liên hoàn theo hướng con trỏ chuột**, đồng thời **giảm 45% tốc độ di chuyển** trong lúc xả đạn.

### 11. OCEANOR — *Hải Vương Đinh Ba* (Triệu Hồi • Độ khó 4/7 ★ • Sức mạnh 5/5 • Cơ động 3/5 • ✅ Đã Triển Khai)
* **Nhận diện:** Tông xanh đại dương (`#06b6d4`), vương miện vây cá phát sáng, áo choàng sóng và **Đinh Ba Lôi Hải (`trident`)**.
* **Chỉ số chuẩn:** `162 HP` • `30 baseAtk (Lai)` • `10 Giáp / 18 Giáp Phép` • `moveSpeed 374` • `CD E 7.2s / CD Q 14.4s`.
* **Nội tại (*Thủy Ấn & Xoáy Triều*):** Đòn đánh làm ướt địch (*Thủy Ấn 5s*); đòn 3 gọi **Xoáy Nước** gây sát thương phụ & hồi năng lượng; địch dính *Thủy Ấn* trúng `E` chịu thêm **+15% ST**.
* **E (*Đinh Ba Lôi Hải* — CD 7.2s):** Giơ Đinh Ba bắn **Tia Sét Đại Dương** cực mạnh xuyên xa, gây **Choáng 1.2s** (Boss: làm chậm 25%) & **Đẩy lùi cực mạnh**.
* **Q (*CÁ MẬP TRẮNG & ĐINH BA KHỔNG LỒ* — CD 14.4s):** Lượt đi Cá Mập Trắng lao cắn gây **ST Chí Mạng `250% baseAtk`**; lượt về cắn **`150% baseAtk`** đồng thời **kéo `1–3` kẻ địch** về trước mặt Oceanor → **phóng đại Đinh Ba đâm xiên qua (`100 ATK` + `+15%` tỷ lệ CRIT)** rồi **gỡ ra ném vào đám địch gây ngã & sét giật nhẹ diện rộng** (trên Boss miễn kéo/ném: kích hoạt thêm **Sóng Thủy Lôi Xung Kích** nổ sét diện rộng ngay tại vị trí Boss!).

### 12. HUYIYANG — *Bạo Pháo Hoa Đăng* (Xạ Thủ • Độ khó 4/7 ★ • Sức mạnh 5/5 • Cơ động 4/5 • ✅ Đã Triển Khai)
* **Nhận diện:** Tông đỏ chu sa + vàng đèn lồng (`#ef4444` / `#facc15`), nón chóp truyền thống, bọc pháo đỏ bên hông và quả pháo đang cháy ngòi trên tay.
* **Chỉ số chuẩn:** `148 HP` • `28 ATK (Lai)` • `5 Giáp / 10 Giáp Phép` • `moveSpeed 394` • `CD E 6.6s / CD Q 13.2s`.
* **Nội tại (*Hỏa Dược Dây Chuyền & Tam Liên Pháo*):** Ném pháo đỏ parabol nổ lan AoE; mỗi quả thứ 3 ném **Tam Liên Pháo (3 quả quạt)**; tích đủ **4 tầng Ngòi Nổ** kích hoạt **Nổ Dây Chuyền** AoE & **-0.8s CD E**.
* **E (*Tràng Pháo Bát Quái* — CD 6.6s):** Quăng dây pháo đỏ lăn dọc sàn nổ **6 tiếng liên tiếp** đẩy lùi địch; phát cuối nổ lớn **Choáng 0.75s + Vỡ Giáp (`Guard Break`)**.
* **Q (*LONG PHÁO KHAI XUÂN* — `+15%` tầm đánh • CD 13.2s • 2 Chế Độ Nhắm + Chỉ Báo UX):** Khi Q sẵn sàng, hiện chỉ báo trực quan trên sàn/con trỏ (`MƯA PHÁO HOA (TRỜI)` vs `KHÓA TẬP TRUNG 100%`):
  * **Chĩa chuột lên trời (`mouseWorld.y < playerY - 165`):** Phóng Pháo Rồng nổ **8 chùm Pháo Hoa Trung Hoa diện rộng**, mọi kẻ địch trúng pháo hoa bị **Choáng `2.0s`** vừa nhận ST vừa dính **tia pháo hoa rơi đốt cháy kéo dài `6.5s`**!
  * **Chĩa thẳng vào kẻ địch:** Phóng Long Pháo bắn thẳng mục tiêu — **dồn 100% toàn bộ 6 đợt nổ pháo hoa + Choáng `2.0s` + đốt cháy kéo dài `8.0s` vào đúng kẻ địch đó (không tách lẻ)!**

### 13. KENSEI — *Vô Kiếm Phản Đao* (Đấu Sĩ • Độ khó 6/7 ★ • Hạng S • ✅ Đã Triển Khai)
* **Nhận diện (`nodachi_parry`):** Tông Bạch Kim & Đỏ Son (`#e2e8f0` / `#dc2626`), nón rơm rách, áo haori không tay, cầm Trường Đao Nodachi đặt thế Iaido.
* **Chỉ số chuẩn:** `164 HP` • `29 ATK Vật Lý` • `14 Giáp / 10 Giáp Phép` • `22% CRIT / 172% ST CRIT` • `moveSpeed 374` • `CD E 5.4s / CD Q 15.6s`.
* **Nội tại (*Kiếm Tâm & Tụ Khí*):** Đỡ chuẩn (`Parry`) tích **Kiếm Khí** (tối đa 3 tầng) cường hóa **+35% ST & +6 NL** cho đòn đánh kế tiếp.
* **Đánh thường (`Click/J`):** Combo 3 đòn Trường Đao đầm lực chuẩn xác (Hit 3 chém dọc phá giáp + Air Slash).
* **E (*Tuyệt Phản — Parry 0.24s* • CD 5.4s):** Vào thế đỡ kiếm `0.24s` (`0.40s` trong Q). Chặn **100% sát thương** đòn/đạn/skill địch, kích slow-mo nhẹ, lập tức chém phản **Sóng Chân Không** cực đau (Choáng `0.9s` / Boss chậm 25%), hồi **+22 Năng Lượng** & **RESET hồi chiêu E ngay lập tức**! (Parry hụt bị hở `0.2s`).
* **Q (*Nhất Kiếm Đoạt Thời* • 4.5s • CD 15.6s):** Mở **Kiếm Vực ánh trăng** `4.5s` — mọi đòn thường tự phóng thêm **Ảo Ảnh Phản Kiếm**, nới cửa sổ Parry E lên `0.40s`, kết thúc bằng **Chém Đứt Không Gian** diện rộng!

### 14. CHRONOS — *Thời Không Thuật Sư* (Pháp Sư • Độ khó 5/7 ★ • Hạng S • ✅ Đã Triển Khai)
* **Nhận diện (`chrono_clock`):** Tông Vàng Cổ Điển & Lam Thời Không (`#fbbf24` / `#38bdf8`), vòng bánh răng đồng hồ quay chậm sau lưng, trượng cát/kim đồng hồ.
* **Chỉ số chuẩn:** `138 HP` • `28 ATK Phép` • `6 Giáp / 22 Giáp Phép` • `18% CRIT / 160% ST CRIT` • `moveSpeed 364` • `CD E 9.6s / CD Q 19.2s`.
* **Nội tại (*Bóng Thời Gian 3.5s*):** Liên tục lưu vị trí & HP `3.5s` trước và hiển thị **Bóng Đồng Hồ mờ** tại vị trí quá khứ.
* **Đánh thường (`Click/J`):** Bắn **Tia Cát Thời Gian** tầm trung-xa gây ST phép + Làm chậm `15%` (`1.5s`).
* **E (*Đảo Ngược Thời Gian* • CD 9.6s):** Tua tức thì về vị trí `3.5s` trước, **hồi 70% lượng HP đã mất trong 3.5s đó**, đồng thời nổ xung nhịp phép tại cả điểm đi lẫn điểm đến!
* **Q (*ĐÓNG BĂNG THỜI GIAN* • 3.5s • CD 19.2s):** Dừng hoàn toàn quái thường & đạn trên sàn (`Boss chậm 85%`), nền chuyển tông vàng-lam tĩnh lặng. Mọi ST Chronos gây ra trong `3.5s` tích thành **Dấu Thời Gian**, khi thời gian chạy lại **NỔ DỒN 1 LẦN DUY NHẤT (+25% ST bùng nổ, Boss áp `bossMarkScale = 0.7`)**!

### 15. NAGOZAE — *Ảnh Độn Phân Thân* (Sát Thủ • Độ khó 5/7 ★ • Hạng S • ✅ Đã Triển Khai)
* **Nhận diện (`shadow_kunai`):** Tông Tím Đen Bóng Đêm & Neon Lam (`#7c3aed` / `#38bdf8`), khăn bịt mặt shinobi + dải khăn bóng đen bay, đoản kiếm tanto & kunai.
* **Chỉ số chuẩn:** `132 HP` • `26 ATK Vật Lý` • `4 Giáp / 8 Giáp Phép` • `27% CRIT / 178% ST CRIT` • `moveSpeed 422` • `CD E 6.6s / CD Q 15.6s`.
* **Nội tại (*Ảnh Độn Phân Thân — Tối đa 3 Bóng*):** Mỗi lần **Né (`Shift/RMB`)** hoặc **`E`** để lại **1 Bóng Đen** (`6s`, tối đa 3 bóng). Khi Nagozae đánh thường hoặc ném kunai, **toàn bộ Bóng Đen lặp lại đòn đó sau `0.25s`** hướng về địch gần nhất (`45%` ST/bóng).
* **Đánh thường (`Click/J`):** Combo 4 đòn Đoản Kiếm & Kunai siêu nhanh (Hit 4 ném Kunai Bóng + Air Slash + Air Plunge).
* **E (*Ảnh Bộ Hoán Vị* • CD 6.6s):** Lướt bóng `280px` xuyên địch để lại 1 Bóng Đen & ném chùm 3 Kunai Bóng. Nếu trỏ chuột vào 1 Bóng Đen đã có → **HOÁN ĐỔI vị trí** với Bóng đó và gây nổ bóng!
* **Q (*BÁCH ẢNH LOẠN TRẢM* • CD 15.6s):** Triệu hồi đủ 3 Bóng Đen bao vây mục tiêu/vùng chuột, đồng loạt tốc biến chém hợp kích **6 nhát chữ X liên hoàn**, kết thúc bằng vụ nổ bóng gây Choáng `1.0s` (Boss chậm `25%`)!

### 16. ZHIMING — *Thần Long Kiếm Pháp Sư* (Pháp Sư Triệu Hồi • Độ khó 7/7 ★ • Hạng S • ✅ Đã Triển Khai)
* **Nhận diện (`dragon_alcohol_sword`):** Kiếm khách thần long cổ trang — tông Đỏ Chu Sa + Vàng Long Kim + Xanh Độc Rượu (`#f97316` / `#facc15` / `#10b981`), áo bào cổ trang, bầu rượu buộc hông, **Kiếm Cổ vắt chéo bên hông (lúc đánh mới rút ra đánh)** và **1 Tiểu Long lửa uốn lượn liên tục quanh người**.
* **Chỉ số chuẩn:** `142 HP` • `29 baseAtk (hybrid)` • `6 Giáp / 16 Giáp Phép` • `24% CRIT / 175% ST CRIT` • `moveSpeed 382` • `CD E 7.2s (Air E 1.2s) / CD Q 15.6s`.
* **Đánh thường (`Click/J` — *Kiếm Cổ Tẩm Rượu Độc*):** Rút kiếm vắt hông đánh combo 4 đòn kiếm cổ uyển chuyển (Hit 3 chém xoay hất rượu 2 phía + Air Slash), mỗi đòn gắn **Rượu Độc (`Tửu Độc` — 5s, tối đa 4 tầng)** đốt độc nhẹ & dễ bắt lửa.
* **Nội tại (*Hỏa Độc Cộng Hưởng & Tiểu Long Hộ Thể*):** Mỗi tầng **Lửa Đạo (`Hỏa Đạo` — tối đa 6 tầng, 6s)** tăng **`+12%` ST** của ZhiMing lên địch đó (tối đa **`+72%`**, Boss áp `bossMarkScale = 0.7`). Khi Lửa Đạo trúng địch dính Rượu Độc lập tức kích nổ **TỬU HỎA BỘC PHÁ** (`+1` tầng Hỏa Đạo thưởng + nổ lan phép + `+6` NL). **Tiểu Long** tự cắn phụ ở Hit 4 và khi kích hoạt Tửu Hỏa!
* **E Mặt Đất (*Tiểu Long Đậu Vai Phun Lửa* • CD 7.2s) & Air E (*Uống Rượu Túy Kiếm* • CD 1.2s):**
  * **Trên đất (`E`):** **Tiểu Long dừng lại đậu trên vai ZhiMing** và phun luồng Lửa Đạo `1.1s` theo con trỏ chuột (chồng Hỏa Đạo & kích nổ Rượu Độc).
  * **Trên không (`Nhảy + E`):** ZhiMing nâng bầu **uống rượu trên không** rồi đáp xuống vào trạng thái **Túy Kiếm (`5.5s`)**: chém hăng hơn (`+28%` tốc đánh, `+22%` ST kiếm).
  * **Combo Kết Hợp (`Nhảy + E` → `E` trên đất lúc đang say):** ZhiMing phun rượu thẳng vào ngọn lửa của Tiểu Long trên vai → **TỬU HỎA BÙNG CHÁY** (`1.38s`, lửa cực đại `+45%` tầm, rộng `1.7x`, `+65%` ST, `+2` Hỏa Đạo/nhịp) và xóa nguy cơ say chậm!
  * **Phạt Ngấm Rượu:** Nếu hết `5.5s` Túy Kiếm mà không kịp dùng E mặt đất thổi bùng lửa, ZhiMing bị **Ngấm Rượu (`-30%` tốc độ di chuyển trong `3.2s`)**.
* **Q (*LONG ĐẠO CỬU THIÊN* • CD 15.6s):**
  * **Pha 1 — Múa Đường Rồng (`2.0s` slow-mo nhẹ):** Kéo chuột vẽ 1 đường rồng uốn lượn tự do trên sàn đấu (tối đa `1800px`, bấm `R`/RMB hoặc hết giờ để phóng; uốn mượt qua nhiều địch tăng tới `+35%` uy lực).
  * **Pha 2 — Triệu Hồi Cự Long Lửa:** Màn hình tối nhẹ & rung chấn mạnh (`shake 28`), **Cự Long Lửa khổng lồ** gầm vang lao dọc theo **đúng đường rồng vừa múa** — **đầu rồng lướt tới đâu gây sát thương nhiều lần chạm tới đó (`0.16s`/nhịp khi cuộn/vòng lại)** lên **mọi mục tiêu đi qua**, áp tối đa **6 tầng Hỏa Đạo**, gây **Choáng `1.4s`** (Boss chậm 25% + cháy nặng) và kích nổ toàn bộ Rượu Độc!

### 17. TFUNEON — *Đặc Nhiệm Lá Chắn SWAT* (Đa Năng / Hybrid • Độ khó 5/7 ★ • Sức mạnh 7/9 • Cơ động 5/9 • ✅ Đã Triển Khai)
* **Nhận diện (`swat_shield`):** Tông Xanh Lam Chiến Thuật & Bạc Thép (`#3b82f6` / `#60a5fa`), mũ bảo hộ chiến thuật có kính chắn visor, **Khiên Chống Đạn SWAT** có khe nhìn, mang 2 dùi cui (**Dùi Cui Thép** & **Dùi Cui Điện**), **Súng Trường Tác Chiến** và **Tiểu Liên (SMG)** nòng rực nhiệt. Âm thanh **100% Web Audio Synth** (không cần file ngoài).
* **Chỉ số chuẩn:** `255 HP` • `31 baseAtk (Vật Lý)` • `30 Giáp / 18 Giáp Phép` • `20% CRIT / 172% ST CRIT` • `moveSpeed 368` • `CD E 6.4s / CD Q 14.4s`.
* **Nội tại (*Tự Đổi Cự Ly & Thanh Ức Chế `0–100`*):**
  * **Tự động chuyển vũ khí theo khoảng cách:** Trong phạm vi **`<= 1.5m` (`75px`)** tự cầm **Dùi Cui Thép + Khiên SWAT** (giảm **`22%`** ST nhận vào); ngoài **`> 1.5m`** tự rút **Súng Trường Tác Chiến** bắn sát thương cao (6 viên, hồi chiêu ngắn, nạp đạn `1.45s` — lộn né `Shift/RMB` nạp nhanh!).
  * **Thanh Ức Chế (`0–100`):** Khi trúng đòn lúc cầm khiên hoặc Thủ Sâu tích đầy `100` → **CƯỜNG HÓA CẢ E VÀ Q trong `5.0s`** (`+30%` ST). **Cơ chế hồi phục bảo hiểm:** Nếu hết `5.0s` mà không dùng cường hóa, TFuneon **tự hồi `15%` HP tối đa và nhận `+25%` Giáp trong `6.0s`**!
* **E (*3 Chế Độ SWAT* — CD 6.4s):**
  * **Chạm E trên đất:** Dùng Khiên SWAT **đẩy lùi địch `5m` (`250px`)** đồng thời rút **Dùi Cui Điện** chích điện gây choáng ngắn (Boss: làm chậm 25%).
  * **Giữ E (`>= 0.25s`) hoặc bấm `[R]` (*Thủ Sâu SWAT*):** Đặt khiên thủ sâu giảm **`55%`** ST nhận vào, **phản `15%` mọi sát thương bất kỳ của kẻ địch** và tích nhanh thanh Ức Chế.
  * **Trên không (`Nhảy + E` — *Đập Đầu Áp Chế*):** Lao từ trên cao bổ thẳng vào đầu địch — nếu địch không đỡ khiên lập tức gây **Choáng `2.0s` và quật ngã xuống đất** (nếu địch đang chắn sẽ phá giáp `Guard Break`).
* **Q (*Tách Tầm Chiến Thuật — Phương Án B* — CD 14.4s):**
  * **Cận chiến (`<= 2.2m` / `110px`):** Đập mạnh bằng **Khiên SWAT** rồi gồng cơ tay quất **Dùi Cui Áp Chế** gây **Choáng `1.6s`** và **ST Chí Mạng chắc chắn = `baseAtk + 90% * baseAtk` (`190% baseAtk`)**!
  * **Tầm xa (`> 2.2m`):** Rút **Tiểu Liên (SMG)** xả liên thanh theo hướng chuột tới khi **nóng nòng (`0 → 100%`)**, nhận **`+20%` Xuyên Giáp Vật Lý**, **`+50` sát thương cộng thêm**, tốc độ di chuyển giảm nhẹ (`0.84x`).

> **Cân bằng & UX bản cập nhật 17 Tướng (TFuneon + Rework 5 Tướng Cũ):**
> * **RONIN (`Sức mạnh 6→8/9`, `Cơ động 4→5/9`):** Tăng `baseAtk 35`, `dmgMult 1.24`, `Giáp 28`, `moveSpeed 364`; Nội tại 5 đòn phóng **Song Sóng Hỏa Kiếm + hồi 12 HP + `+15%` Tốc chạy (`3s`)**. **Rework Q:** Mở rộng tầm nhìn bản đồ **`+40%`**, lơ lửng tối đa **`7.0s`** với vòng **15 thanh kiếm không tự tìm địch** — người chơi đứng trên không tự chỉ chuột và bấm `Click/Q` để phóng thẳng 15 kiếm tới điểm chỉ; nếu **hết `7s` không bắn kiếm**, Ronin đáp đất bùng nổ 5m như cũ và **hoàn lại `90%` hồi chiêu Q**!
> * **ALKONE (`Sức mạnh 6→7/9`):** Tăng `baseAtk 31`, `dmgMult 1.18`, `ST CRIT 192%`; nổ 3 phi đao (▽) gắn thêm **Huyết Ấn đốt cháy (`18/s` trong `3s`)** + tăng **`+20%` ST Vật Lý (`4s`)**; **Q Huyết Nộ** đạt **100% CRIT ngay ở 6 tầng Nộ** (giảm từ 8) & hút máu **`8–14%`**.
> * **G-NYX (`Sức mạnh 5→7/9`):** Tăng `baseAtk 29`, `dmgMult 1.16`; **HP Hình Nhân `80 → 120`**, sát thương đồng bộ `60% → 78%`; **Kẹp Chỉ** tăng `+40% → +55%` ST & Choáng `0.6s → 0.8s`; **Q Sân Khấu** lan ST `52% → 62%` (Độc Diễn Boss `+25% → +38%`), Hạ Màn `36 → 54 ST`.
> * **DENRAI:** Khi **lùi lại** (đi lùi khỏi địch hoặc lộn né lùi) kích hoạt **Tiêu Điểm Xạ Thủ (`11s`)**: mở rộng **`+30%` tầm nhìn** và **đòn bắn thường xuyên qua mọi khiên chắn** trong suốt `11s`!
> * **TAKAYO:** Trong dạng **Robot Đại Cỡ (`Q`)**, mỗi lần **nhảy lên đáp đất** tạo **Địa Chấn Robot** làm rung chuyển mọi thứ xung quanh, bật tung địch lên & **Choáng `0.3s`** (Boss chậm 25%); đòn đánh thường thứ 3 (*KNOCKOUT Uppercut*) gây **`115% BaseAtk`**!
> * Thời gian hồi chiêu `E` và `Q` toàn game áp dụng chuẩn **+20%** (đọc từ `CHARACTER_DEFINITIONS[id].stats.baseCdE / baseCdQ`).
> * **5 tinh chỉnh dàn tướng cũ:** G-Nyx Q solo 1 mục tiêu chuyển thành **+38% ST trực tiếp (`ĐỘC DIỄN +38%!`)**; Alkone Q trượt hoàn **+30% NL** & nhặt/blink `[R]` dao reset ngay `alkoneBasicStrikes = 0`; Huyiyang thêm **chỉ báo 2 chế độ Q** trực quan; Oceanor Pha 3 trên Boss kích nổ **Sóng Thủy Lôi Xung Kích**; Aether bay `[W/S]` có thước độ cao + Boss **Raiden-X Phase 2** có sét trời đánh tới độ cao bay để tương tác né `[W/S]`.
> * **Cập nhật 7★ ChinD (Hoa Anh Đào Thủ Công + 7 Vết Cắt Sát):** Nâng ChinD lên **7/7 ★** (`Sức mạnh 8/9 • Cơ động 7/9`). Khi mở Q Hoa Anh Đào (không trừ hoa): **Chuột Trái (`LMB`)** tiến đánh (trúng trực tiếp tăng vọt ST Chí Mạng; hụt nhưng đường lướt đi ngang qua địch & bấm LMB đúng lúc chạm địch sẽ tính 1 lần để lại **Vết Cắt Sát `10% ATK`** bền lâu rồi **dịch chuyển thẳng đến điểm bấm ban đầu** — tích đủ **7 vết** tự siết chặt **nổ máu cao + gây sốc + giảm 30% khả năng chiến đấu trong 24s**); **Chuột Phải (`RMB`)** chủ động tốc biến sang bông hoa khác để né (không bấm RMB sẽ không tự rút về hoa!).
> * **Tăng lượng HP toàn dàn tướng & PvP 1v1 Duel:** Tăng HP gốc toàn bộ 17 tướng (~`190–280 HP`) và tăng hệ số HP trong **1v1 Hero Duel** (`3.2x` cho người chơi, `3.6x` cho AI đối thủ) để giao tranh PvP bền bỉ, không bị kết thúc quá nhanh sau vài đòn.

### Tướng Dự Kiến Đợt Tiếp Theo (Backlog Thiết Kế)
* **IGNIS** (*Hỏa Ngục Pháo Thủ* • Pháp Sư • 4★): Cầu lửa parabol + Rocket Jump phản lực + kích nổ lõi dung nham.
* **ORION** (*Tinh Tú Thuật Sư* • Pháp Sư • 5★): Cắm Điểm Sao, đạn khúc xạ, E nối lưới laser chòm sao.

---

## 4. Hệ Thống Chế Độ Chơi, Kẻ Địch & Boss (Modes & PvE Roster)
1. **Survival Waves:** Đánh theo đợt tăng tiến, Boss mỗi 3 Wave, nhận Souls & chọn Cổ Vật (Relic Draft) sau các mốc Wave.
2. **Boss Rush:** Solo chuỗi 3 Boss có tên riêng & Phase 2, chọn Cổ Vật sau mỗi Boss hạ gục.
3. **1v1 Hero Duel (VS AI Duelist — BO3) (`src/game/features/duelAi.ts`, `duelAiNewHeroes.ts`, `duelAiWave2Heroes.ts`):** Đấu 1v1 (Thắng 2/3 hiệp) với **AI của toàn bộ 17 tướng** (chọn tướng đối thủ, Mirror Match hoặc Ngẫu nhiên ngay tại Lobby). AI giữ khoảng cách theo chất tướng, biết **né `i-frame` (`EVADE!`)**, phản đòn bằng chiêu E/Q đặc trưng của từng tướng, hỗ trợ **Va Chiêu (`CLASH!`)**, **Giảm Dần Choáng PvP (Anti-Stunlock)** và **Domain Slow 42% cho Mujinkafu/ZhiMing Q** để hai bên outplay nhịp độ cao.
4. **Training Room:** Phòng tập chỉnh AI hình nộm (**Đứng yên / Đỡ đòn / Đánh thật**), năng lượng hồi nhanh.
5. **8 Chủng Kẻ Địch PvE có Rig, Silhouette & Bộ Kỹ Năng Riêng (`bestiaryCatalog.ts`, `enemyAiController.ts`, `enemyPoses.ts`, `enemyVisuals.ts`):**
   * **4 Quái Thường (Đã nâng cấp Rig & Chiêu):**
     * **Shadow Striker (`E-01`):** Kiếm sĩ bóng đêm — thêm chiêu **Nguyệt Lướt Xung Kích** lướt chém tầm trung.
     * **Iron Shieldbearer (`E-02`):** Đại Khiên Thép — thêm chiêu **Khiên Xung Kích** húc phá nhịp & đẩy lùi.
     * **Arcane Ranger (`E-03`):** Pháp Sư Tinh Thể lơ lửng — giữ khoảng cách, màn giữa trở đi bắn **Quạt 3 Tia Tinh Thể**.
     * **Abyss Assassin (`E-04`):** Sát Thủ Vực Thẳm đội mũ trùm — thêm chiêu **Ảnh Bộ Ám Sát** dịch chuyển sau lưng chém chữ X.
   * **4 Quái Tinh Nhuệ Màn Sau (Map 2–5 & Wave 4+):**
     * **Crimson Berserker (`E-05`):** Đại Cưa Hỏa Đao — nhảy bổ **Nộ Trảm Vỡ Đất** tạo sóng lửa; dưới 50% HP hóa **Huyết Cuồng** (`+28%` tốc độ).
     * **Frost Cryomancer (`E-06`):** Băng Sư Cực Hàn — gọi **Liên Hoàn 3 Băng Trụ** làm chậm 40% + **Vòng Băng Đẩy Lùi** khi bị áp sát.
     * **Gravity Warden (`E-07`):** Thủ Vệ Trọng Lực — mở **Giếng Trọng Lực** hút vào tâm rồi phát nổ + phóng **Sóng Đảo Chiều**.
     * **Soul Necromancer (`E-08`):** Tử Linh Dẫn Hồn — thả **Bầy Oan Hồn Truy Đuổi** + khắc **Ấn Tế Hút Hồn** vừa đốt người chơi vừa hồi `12% HP` cho đồng minh quanh nó!
6. **5 Boss Độc Quyền + Phase 2 (`<50% HP`) & Chiến Dịch 5 Map × 10 Stage:**
   * **SHOGUN KUROGANE (`B-01` — Map 1):** Sóng Lửa Chấn Địa (Phase 2 2 chiều), **Nhảy Bổ Thiên Thạch**, Hỏa Trụ Liên Hoàn.
   * **VEXA (`B-02` — Map 2):** Mưa Huyết Cầu, **Tia Huyết Laser Quét Sàn**, Huyết Ấn Hấp Huyết + dịch chuyển lùi.
   * **RAIDEN-X (`B-03` — Map 3):** Thiên Lôi Trận, Tốc Biến Lôi Ảnh + Chém Xoay, **Sét Trời Xuyên Không** khắc chế tướng bay ở Phase 2.
   * **IGNIS TITAN (`B-04` — Map 4 Mới):** Cự Chùy Dung Nham — **Đập Búa tạo Bể Dung Nham 4.5s**, Mưa Xỉ Lửa, Phase 2 Quá Nhiệt Lò Hạch kết hợp Giếng Trọng Lực nhiệt.
   * **ECLIPSE SOVEREIGN (`B-05` — Map 5 & Đột Kích Chương III):** Boss tối thượng kết hợp Nhật Thực Lôi Chấn, **Hố Đen Nhật Thực + Laser**, Phase 2 Tinh Tú Trừng Phạt 5 cột sét + tốc biến liên hoàn.
7. **Sổ Tay Kẻ Địch (`BestiaryOverlay.tsx` — Phím `[B]` tại Lobby):**
   * Chỉ giải mã tên, chỉ số gốc, bộ kỹ năng, mẹo khắc chế và cốt truyện sau khi chạm trán thực tế (Training Dummy không mở khóa). Toàn bộ kẻ địch chưa gặp được niêm phong khóa (`???`) và chỉ hiện khu vực gợi ý.
   * Xem chi tiết hệ thống tài liệu chuyên sâu tại thư mục `docs/` (`LORE_AND_WORLD.md`, `HERO_ROSTER_REFERENCE.md`, `ENEMY_AND_BOSS_CODEX.md`, `GAME_ARCHITECTURE_SPEC.md`).
7. **1v1 PvP Local Realtime Instance + Bàn Phím Mobile Kiểu AOV (Đã Triển Khai):**
   * **Server Relay WebSocket LAN tích hợp** (`server/pvpRelayPlugin.mjs`, `vite.config.ts`) chạy cùng `npm run dev` và `npm run preview` tại `/ws/pvp` với `TCP_NODELAY`. Đường dẫn `/api/pvp-network` cung cấp IP LAN và danh sách phòng đang mở. Hai tab cùng máy có thể dùng `BroadcastChannel` dự phòng.
   * **Phòng ID, Tên Player Tùy Ý & Màn Hình Chọn Tướng Ẩn Kiểu LOL Mini (`src/components/PvpLocalModal.tsx`):** Tạo phòng nhận mã 4 ký tự + link LAN mobile (`?room=XXXX`), tùy chỉnh tên người chơi & thể thức `BO1 / BO3 / BO5`. Trong màn hình chọn nhanh 25s kiểu LOL Mini, server **ẩn tuyệt đối `heroId` đối thủ** (chỉ hiện trạng thái `ĐÃ CHỌN` khi khóa) và chỉ lộ diện đồng thời khi cả 2 cùng khóa tướng!
   * **Nhịp trận đấu** dùng bước mô phỏng cố định 1/60 giây trên mọi màn hình. Khi máy chậm, game có thể tính nhiều bước trước khi vẽ một khung hình và tự hạ độ phân giải canvas trong trận LAN. Bấm vào FPS để xem thời gian khung hình, bộ nhớ JS nếu trình duyệt hỗ trợ và độ trễ khứ hồi tới relay.
   * **Truyền trạng thái** (`src/game/features/localPvpSync.ts`, `localPvpClient.ts`) theo nhịp mục tiêu 30 Hz hoặc khi đổi trạng thái. Game gộp các bản tin vị trí trong cùng một lần vẽ. Sự kiện ra chiêu, trúng đòn và hiệu ứng vẫn gửi riêng. Giữ nguyên dự đoán vận tốc, Perfect Dodge, Kensei Parry, TFuneon Phản Khiên và thể thức BO1/BO3/BO5.
   * **Bàn Phím Mobile Kiểu AOV / Liên Quân Mobile (`src/components/MobileAovControls.tsx`):** Hỗ trợ đa chạm mượt mà: Joystick analog trái (tự hỗ trợ bay lên/xuống cho Aether Q), quạt chiêu phải (Đánh lớn nhấn giữ combo, Chiêu E/Q kéo thả nhắm hướng + vùng Hủy chiêu, Né/Tốc Biến, Nhảy, nút phụ `[R]`/`[F]` theo tướng), cùng cảm ứng vẽ trực tiếp lên màn hình cho Mujinkafu Q / ZhiMing Q và nút bật/tắt nhanh `Phím AOV` + `Toàn Màn Hình`.
8. *(Tương lai)* **Story / Stage Map** & **Online Ranked Server**.

---

## 5. Hệ Thống Build Đồ (4 Slot + 3 Vòng Ngọc), Shop/Gacha Pity, Tiến Trình & VFX (Đã Triển Khai)
* **Hệ Thống Build Đồ & Vòng Ngọc — Thay Thế Hoàn Toàn Nâng Cấp Tuyến Tính (`src/game/features/gearTypes.ts`, `gearCatalog.ts`, `gearEngine.ts`):**
  * Loại bỏ hoàn toàn bảng nâng cấp chỉ số tuyến tính bằng Souls cũ (`UPGRADE_CATALOG`). Sức mạnh nhân vật đến từ chất tướng, kỹ năng phản xạ, **4 Slot Trang Bị** (`weapon`, `armor`, `mobility`, `core`) và **3 Ô Vòng Ngọc** (`crimson` Đỏ — Công/Xuyên/CRIT, `azure` Xanh — HP/Giáp/Hồi, `amber` Vàng — Tốc Đánh/CD/Năng Lượng).
  * **5 Bậc Hiếm:** Thường (`#94a3b8`) → Hiếm (`#38bdf8`) → Sử Thi (`#c084fc`) → Huyền Thoại (`#facc15`) → Thần Thoại (`#f43f5e`, viền ánh quang — **tối đa 1 món Thần Thoại** trên mỗi bộ đồ).
  * **30 Trang Bị & 15 Vòng Ngọc** chia rõ 2 nhóm song hành: **Đồ Bảo Đảm (Safe Core)** chỉ số sạch và **Đồ Trade-off (Đánh Đổi)** bùng nổ vượt trội kèm nhược điểm rõ rệt (VD: `+35% ATK, +12% Hút Máu / -22% Max HP`; `+55 Giáp, +35 GP / -16% Tốc Chạy`; `-28% CD E & Q / dùng chiêu tốn 4% HP hiện tại`; `+35% CRIT & +35% ST CRIT / -18 Giáp & GP`; `+30% Xuyên Giáp & GP / -12% Tốc Đánh`).
  * **Kinh Tế Souls — Cửa Hàng, Gacha Bảo Đảm (Pity) & Phân Giải (`src/components/ShopGachaOverlay.tsx`):**
    * **Mở thẻ Gacha.** Game lưu phần thưởng ngay khi quay. Một thẻ lớn bay từ dưới lên giữa màn hình, còn lượt ×10 chia bài từ giữa cạnh dưới ra các ô trên nền sảnh làm mờ. Người chơi có thể lật từng thẻ, mở tất hoặc xem ngay kết quả bằng nút **Bỏ qua**. Mảnh tướng hiện trong thẻ nhỏ có chân dung tĩnh. Thẻ tướng SS có hiệu ứng riêng và tư thế chờ như ở sảnh.
    * Tài khoản mới nhận sẵn **400 Souls + bộ đồ Thường cơ bản** (save cũ tự động migrate an toàn & hoàn Souls).
    * **Cửa Hàng Cố Định** (Đồ Bảo Đảm Thường → Sử Thi) + **Kệ Hiếm Xoay Vòng** (4 món, làm mới tốn `90 Souls`).
    * **Gacha Đúc Cổ Vật:** Rút `x1` (`120 Souls`) / `x10` (`1080 Souls`, giảm 10%) kèm thanh **Pity bảo đảm**: đạt `10` lần chắc chắn ≥ Sử Thi, đạt `30` lần chắc chắn Huyền Thoại hoặc Thần Thoại.
    * **Phân Giải (Salvage):** Hoàn `45%` Souls cho đồ/ngọc thừa (tự động bảo vệ đồ đang mặc trên tướng).
  * **UI Solo Hero Showcase 52% + Sơ Đồ Lắp Đồ Quanh Nhân Vật & Kho Đồ Grid (`src/components/ArmoryOverlay.tsx`):**
    * **Cột Trái 52% (`engine.setShowcaseMode(true)`):** Mở rộng sân khấu nhân vật sống (ẩn hoàn toàn Hình Nhân Lobby) với **đèn chiếu Spotlight đổi màu theo tướng (`accentHex`)**, **Sơ Đồ Đường Line `[+]` (4 ô Trang Bị + 3 ô Ngọc) bố trí trực tiếp bao quanh nhân vật**, mũi tên `<` `>` chuyển tướng, nút vuông **`⊞`** góc trên trái mở bộ lọc Vai Trò & chọn nhanh 17 tướng, cùng dãy Test chiêu (`Đánh · E · Q`).
    * **Kho Đồ Grid Gọn Thay Thế Bên Trái & Chi Tiết Mở Ngay Tại Ô:** Bấm bất kỳ ô `[+]` / ô đồ nào quanh nhân vật hoặc bấm **[Mở Kho Đồ]** sẽ chuyển cột Trái 52% sang **Kho Đồ Grid nhỏ gọn** (bấm **`ⓘ`** mở rộng thông số & nội tại ngay tại ô trang bị đó thay vì tab riêng chiếm diện tích), giữ **Cột Phải 48% (Thông Tin Chiến Đấu + Chỉ Số Thực Chiến `trước → sau (+/-)` + Bộ Kỹ Năng)** luôn hiển thị cố định để thấy ngay tăng/giảm khi thử đồ.
  * **Soi Đồ Trong Trận (`src/components/MatchGearInspector.tsx`):** Hiển thị dãy icon đồ của **bản thân** và **đối thủ 1v1 Duel AI / Boss** ngay dưới thanh HP; bấm từng món hiện thẻ Tooltip ngắn không đóng băng trận đấu; bấm **`Tab`** mở bảng so sánh đồ 2 bên dạng MOBA.
* **Hệ Thống Cổ Vật Roguelike (10 Relics) & Lưu Tiến Trình Tự Động (`src/game/features/relicsAndSave.ts`):**
  * Sau Wave 1, 3, 5… (Survival) hoặc sau mỗi Boss (Boss Rush), game tạm dừng mở bảng **Chọn 1 trong 3 Cổ Vật** (*Huyết Ấn Cổ, Bóng Ma Đêm, Lôi Mạch Sấm, Lưỡi Đoạt Mệnh, Hàn Băng Hạch, Lò Phản Ứng, Thiết Bích Cổ, Nanh Chiến Thần, Bình Độc Dược, Cổ Văn Phá Giáp*).
  * Tự động lưu (`localStorage`) Souls, Hòm Đồ (`inventory`), Bộ Đồ theo từng tướng (`heroLoadouts`), Tiến Trình Chiến Dịch (`campaignProgress`), Pity Gacha, Kệ Shop, tướng đang chọn, đấu trường yêu thích, Best Wave và Best Boss Rush (kèm nút Reset Save ở Lobby).
* **Hệ Thống Chí Mạng Thực (Real CRIT) & Đòn Air Plunge Mở Rộng:**
  * Mỗi đòn đánh đều roll trực tiếp theo `critRate` và `critDamage` gốc của từng tướng + cộng dồn từ Cổ Vật, nổ flare ánh sáng vàng từ asset (`public/vfx/impact_flare.jpg`) và chữ `CRIT!`.
  * Bổ sung chiêu **Air Plunge** (đánh trên không nối đòn 2 bổ thẳng xuống đất gây sóng chấn động) cho **Alkone**, **Juraen** và **Mujinkafu** (cùng với Ronin & Kazetsu).
  * Điều chỉnh **Denrai Q**: xoay chéo khung hình (Dutch-angle) + nhảy giật lùi tầm thấp rồi xả liên thanh thay vì bay quá cao.
* **Cải Thiện Animation Người Que Tự Nhiên (`src/game/rig.ts`):**
  * Loại bỏ cảm giác chuyển động cứng ("robot") nhờ độ trễ quán tính tay/chân (*follow-through lag*), độ nghiêng thân theo vận tốc chạy/giảm tốc, kéo giãn nhẹ khi nhảy/rơi và nén đàn hồi (*landing squash & stretch*) khi tiếp đất.
* **5 Đấu Trường Đa Tầng Tương Tác Nâng Cấp & AI Biết Nhảy (`src/game/arena.ts`, `src/game/features/stageTerrain.ts`):**
  * Bao gồm **Đêm Trăng Đỏ** (`crimson_moon`), **Rừng Anh Đào Đêm** (`sakura_ruins`), **Đỉnh Lôi Đài Cổ** (`thunder_citadel`), **Hầm Lò Huyết Thiết** (`obsidian_foundry`) và **Tháp Hư Không** (`astral_void_spire`).
  * **3 Yếu Tố Địa Hình Nổi Bật Theo Map:**
    1. **Bệ Bật Nhảy (Jump Pads):** Hất tung người chơi lẫn địch lên tầng cao kèm hiệu ứng sóng đẩy.
    2. **Bệ Di Chuyển (Moving Platforms):** Bệ trượt ngang / nâng hạ dọc tự động cuốn nhân vật theo quỹ đạo mà không bị trượt rơi.
    3. **Vật Thể Nổ Theo Map (Explosive Props):** *Thùng Hỏa Dầu*, *Đèn Lồng Anh Đào*, *Trụ Tụ Sét Tesla*, *Lõi Dung Nham*, *Cầu Nổ Hư Không* — kích nổ bằng đòn đánh hoặc hất văng địch đụng vào để gây nổ lan + phá giáp/choáng (Boss miễn choáng cứng, nhận chậm 25% + phá giáp).
  * **Sửa Lỗi Đứng Hình Chiêu Trên Sàn & Nâng Cấp AI Leo Tầng:** Hợp nhất kiểm tra tiếp đất `isFighterGrounded(f)` cho cả mặt đất lẫn bệ tầng (sửa triệt để lỗi dùng chiêu trên bệ bị kẹt/đứng hình + watchdog chống kẹt trạng thái); AI kẻ địch biết chủ động nhảy lên bệ, chạy sang Bệ Bật Nhảy khi người chơi ở cao, và rơi xuyên sàn để đuổi xuống.
* **Chiến Dịch 5 Bản Đồ × 10 Stage Toàn Màn Hình & Mở Khóa Tuần Tự (`src/game/features/campaignMode.ts`, `src/components/CampaignMapPage.tsx`):**
  * Mặc định chỉ mở **Map 1 — Đêm Trăng Đỏ**; **4 bản đồ phía sau bị khóa** và chỉ mở khóa khi vượt **Stage 10 Boss** của bản đồ liền trước.
  * Màn chọn Bản Đồ là trang **toàn màn hình (`100vw × 100vh`)** (không phải overlay trong suốt), cho phép chọn riêng lẻ từng **Stage 1 → 10** (Stage 5 Tinh Anh, Stage 10 Boss Mở Map), lưu Hạng Style cao nhất từng Stage và hỗ trợ chuyển nhanh sang **Survival Waves** / **Boss Rush** của các Map đã mở.
* **Hardcore Style Rank (`D → SSS`), Sakuga Impact Frames & Kết Liễu Điện Ảnh (`[X]`) (`src/game/features/styleAndFinisher.ts`, `src/components/StyleRankHud.tsx`):**
  * Chấm điểm kỹ năng Hardcore với **Stale Move Queue 4 đòn** (spam cùng chiêu giảm điểm), tụt mạnh **2 bậc Style** khi trúng đòn trực tiếp, thưởng `+25% / +50% / +100% Souls` và `+12% / +18% / +25%` hồi Năng Lượng ở hạng `S / SS / SSS`.
  * Kích hoạt **Sakuga Ink Impact Frames** (đen trắng / đảo màu + speed-lines) khi Guard Break, Wall Crash, hạ Boss và **Kết Liễu Điện Ảnh `[X]`** (1.38s letterbox, zoom camera, 3 khung Impact Frame, hồi 30% HP + 35 NL + Souls thưởng).
* **Chế Độ Roguelike 3 Chương — Hành Trình Đột Kích (`expedition`) (`src/game/features/expeditionMode.ts`, `src/components/ExpeditionOverlay.tsx`):**
  * Bản đồ chọn nhánh **3 Chương × 5 Tầng**: Tầng 1–4 luôn có trận chiến thực thụ (`Chiến Đấu`, `Tinh Anh`, `Biến Cố + Đánh` kích hoạt phục kích ngay sau khi chọn biến cố, `Ấn Nguyền + Đánh` triệu hồi Vệ Binh Nguyền Rủa, và tối đa 1 nút `Đền Nghỉ` tùy chọn ở Tầng 3), **6 Biến Cố Đấu Trường**, **6 Ẩn Chú Hardcore** (sức mạnh đi kèm đánh đổi), và Boss tiến hóa Chương III **ECLIPSE SOVEREIGN** (`boss_eclipse`).
* **Giao Diện Sảnh Gọn Gàng & Battle Hub (`src/components/BattleHubOverlay.tsx`):**
  * Thống nhất bố cục Sảnh mở sân khấu kiểu Mobile cho cả PC và Mobile (loại bỏ nút trùng lặp trên thanh trên cùng), gom toàn bộ chế độ đấu vào 1 nút **`[BATTLE!]`** (`#/battle`) và dẫn sang trang Bản Đồ Chiến Dịch toàn màn hình (`#/battle/maps`).
* **Âm Thanh (SFX & BGM — Hybrid Engine):**
  * Đặt toàn bộ file `.mp3` / `.wav` / `.ogg` vào **`public/audio/`** (chi tiết đường dẫn từng tướng xem tại `public/audio/README.md`).
  * Engine `src/game/audio.ts` tự động ưu tiên phát file thật (có `pitchJitter`) và tự dự phòng sang bộ tổng hợp Web Audio (bao gồm hiệu ứng Wall Crash, Style Up và Finisher Cut).
  * Nhạc nền động (`public/audio/bgm/lobby.mp3`, `battle.mp3`, `boss.mp3`) chuyển mượt khi vào Boss Wave.


