# STICKMAN BATTLE — Bách Khoa Kẻ Địch & Boss (Enemy & Boss Codex)

> Nguồn chân lý về toàn bộ **20 chủng kẻ địch (`4` Quái Thường + `16` Tinh Nhuệ)** và **6 Boss độc quyền** (tổng **26 thực thể** trong Sổ Tay Kẻ Địch). Dữ liệu đồng bộ trực tiếp với `src/data/enemies/*.json`, `src/game/features/bestiaryCatalog.ts`, `src/game/attacks/enemyAttacks.ts`, `src/game/rig/enemyPoses.ts`, `src/game/render/enemyVisuals.ts`, `src/game/features/enemiesAndBosses.ts`, `src/game/features/enemyAiController.ts` và `src/game/features/enemyTraits.ts`.

Checkpoint Map 6–12 chơi đơn khôi phục quái còn sống bằng chỉ số cuối đã chụp, không nhân hệ số PvE lần nữa. `restoreSummonedMinion` nối lại chủ sở hữu sau khi actor nhận ID mới, nên hạ Summoner vẫn dọn hết tay sai. Thử lại không nhân thưởng hạ quái hoặc số lần hạ trong Bestiary; quái giữ chìa có biểu tượng vàng và luôn thả chìa khi chết. Giữ nguyên miễn khống chế cứng của Boss.

---

## 1. Bảng Chỉ Số Gốc & Phân Loại (26 Thực Thể)

| Mã | Archetype | Tên Hiển Thị | Phân Loại | Sao Nguy Hiểm | HP Gốc | ATK Gốc | Giáp / GP | Speed | Né / Đỡ | Guard HP | Xuất Hiện Lần Đầu (`firstSeenHint`) |
| :-: | :--- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :--- |
| `E-01` | `striker` | Chiến Binh Bóng Đêm | Quái Thường | 1★ | 130 | 14 | 8 / 10 | 255 | 20% / 42% | 95 | Map 1 · Đêm Trăng Đỏ / Wave 1 |
| `E-02` | `shield` | Thiết Khiên Vệ Binh | Quái Thường | 2★ | 170 | 16 | 24 / 10 | 215 | 8% / 68% | 145 | Map 1 Stage 3 · Wave 2 |
| `E-03` | `ranger` | Pháp Sư Tinh Thể | Quái Thường | 2★ | 115 | 15 | 6 / 22 | 245 | 32% / 16% | 65 | Map 1 Stage 2 · Wave 3 |
| `E-04` | `assassin` | Sát Thủ Vực Thẳm | Quái Thường | 3★ | 122 | 17 | 5 / 10 | 330 | 46% / 18% | 70 | Map 1 Stage 3 · Wave 1 |
| `E-05` | `berserker` | Cuồng Chiến Đao Phủ | Tinh Nhuệ | 3★ | 220 | 24 | 16 / 8 | 248 | 10% / 22% | 110 | Map 2+ · Wave 4+ · Đột Kích Tinh Anh |
| `E-06` | `cryomancer` | Băng Sư Cực Hàn | Tinh Nhuệ | 4★ | 155 | 19 | 10 / 26 | 235 | 26% / 20% | 85 | Map 2 Stage 6+ · Wave 5+ · Chương II |
| `E-07` | `chrono_warden` | Thủ Vệ Trọng Lực | Tinh Nhuệ | 4★ | 190 | 21 | 18 / 24 | 250 | 30% / 38% | 120 | Map 3+ · Wave 7+ · Chương II–III |
| `E-08` | `necro_summoner` | Tử Linh Dẫn Hồn | Tinh Nhuệ | 4★ | 165 | 18 | 10 / 28 | 228 | 24% / 16% | 80 | Map 4+ · Wave 8+ · Chương III |
| `E-09` | `sky_stalker` | Dạ Ưng Hư Không | Tinh Nhuệ | 4★ | 150 | 22 | 9 / 18 | 310 | 22% / 10% | 75 | Map 2+ · Tháp Hư Không · Wave 3+ |
| `E-10` | `slag_guard` | Vệ Binh Xỉ Lửa | Tinh Nhuệ | 4★ | 260 | 31 | 28 / 16 | 209 | 19% / 27% | 150 | Map 4 · Ải 11 và 14 |
| `E-11` | `void_archer` | Ảnh Tiễn Hư Không | Tinh Nhuệ | 4★ | 180 | 22 | 8 / 20 | 238 | 23% / 14% | 120 | Map 5 · Ải 9 và 12 |
| `E-12` | `armor_breaker` | Đao Phủ Phá Giáp | Tinh Nhuệ | 4★ | 245 | 34 | 22 / 12 | 218 | 14% / 24% | 145 | Map 3 · Ải 8 & 11 · Map 6–7 |
| `E-13` | `pressure_sniper` | Xạ Thủ Điểm Huyệt | Tinh Nhuệ | 4★ | 168 | 24 | 8 / 18 | 232 | 24% / 12% | 105 | Map 3 · Ải 9 & 13 · Map 7–8 |
| `E-14` | `frost_hunter` | Thợ Săn Băng | Tinh Nhuệ | 4★ | 185 | 20 | 12 / 20 | 278 | 26% / 18% | 110 | Map 2 · Ải 9 & 12 · Map 6 |
| `E-15` | `trap_setter` | Kẻ Gài Bẫy | Tinh Nhuệ | 3★ | 176 | 19 | 13 / 16 | 244 | 22% / 20% | 115 | Map 2 · Ải 8 & 13 · Map 6–7 |
| `E-16` | `mutant_cocoon` | Kén Dị Thể | Tinh Nhuệ | 4★ | 265 | 27 | 34 / 26 | 168 | 8% / 38% | 120 | Map 4 · Ải 9 & 13 · Map 7–8 |
| `E-17` | `void_lancer` | Kỵ Thương Hư Vô | Tinh Nhuệ | 4★ | 255 | 32 | 22 / 18 | 292 | 28% / 30% | 165 | Map 8–12 · Giải Cứu Huyền Thoại |
| `E-18` | `aegis_tactician` | Quân Sư Kết Giới | Tinh Nhuệ | 4★ | 240 | 25 | 26 / 28 | 236 | 20% / 58% | 195 | Map 8–12 · Giải Cứu Huyền Thoại |
| `E-19` | `mirage_weaver` | Ảo Ảnh Pháp Sư | Tinh Nhuệ | 4★ | 215 | 30 | 12 / 30 | 258 | 36% / 22% | 130 | Map 8–12 · Giải Cứu Huyền Thoại |
| `E-20` | `rift_stalker` | Dị Dực Săn Không | Tinh Nhuệ | 4★ | 225 | 31 | 15 / 22 | 336 | 34% / 18% | 125 | Map 8–12 · Giải Cứu Huyền Thoại |
| `B-01` | `boss_kurogane` | **SHOGUN KUROGANE** | Boss | 4★ | 560 | 26 | 22 / 10 | 275 | 14% / 48% | 180 | Map 1 Stage 15 · Survival Wave 3 · Boss Rush 1 |
| `B-02` | `boss_vexa` | **VEXA** | Boss | 4★ | 520 | 25 | 8 / 24 | 280 | 28% / 25% | 155 | Map 2 Stage 15 · Survival Wave 6 · Boss Rush 2 |
| `B-03` | `boss_raiden` | **RAIDEN-X** | Boss | 5★ | 580 | 27 | 14 / 18 | 305 | 36% / 34% | 170 | Map 3 Stage 15 · Survival Wave 9 · Boss Rush 3 |
| `B-04` | `boss_ignis` | **IGNIS TITAN** | Boss | 5★ | 680 | 31 | 26 / 14 | 242 | 12% / 50% | 210 | Map 4 Stage 15 · Survival Wave 12 · Boss Rush 4 |
| `B-05` | `boss_eclipse` | **ECLIPSE SOVEREIGN** | Boss Tối Thượng | 5★ | 760 | 32 | 22 / 24 | 300 | 34% / 44% | 220 | Map 5 Stage 15 · Đột Kích Chương III · Boss Rush 5 |
| `B-06` | `boss_daritod` | **DARITOD** | Boss Tối Thượng Đen Tuyệt Đối | 5★ | 1480 | 44 | 36 / 36 | 340 | 42% / 68% | 460 | Map 8 Stage 20 · Giải Cứu Huyền Thoại |

> **Cân bằng PvE toàn cục (`src/game/features/pveBalance.ts`):** Khi vào trận PvE (Campaign, Survival, Boss Rush, Expedition — không áp lên Dummy/Duelist), quái và Boss nhận thêm hệ số `×1.25 HP`, `×1.38 ST`, `×1.12 tốc chạy/bay`, `×1.265 tốc đánh/nhịp đặc chiêu`, `+5% né`, `25% kháng CC` và phản ứng đỡ/né `×1.30`. Riêng Stage Campaign giảm `60%` tỷ lệ khựng (`stageFlinchScale = 0.4`), tăng `20%` nhịp hồi đòn thường và `+10%` thưởng Souls.

---

## 2. Đặc Tả Bộ Kỹ Năng, Rig Animation & Hình Ảnh Silhouette

### A. 4 Quái Thường (Đã Nâng Cấp Rig & Chiêu Thức)
- **`striker` (E-01):**
  - *Visual:* Băng đầu đỏ phát sáng, kiếm hắc ảnh.
  - *Rig & Skill:* Thế đứng kiếm sĩ gập gối. Ở tầm trung (`125–285px`) dùng **`enemyStrikerDash`** (*Nguyệt Lướt Xung Kích*) thu kiếm rồi lướt chém nhanh phá vị trí.
- **`shield` (E-02):**
  - *Visual:* Mũ trụ visor lam + Đại Khiên Thép (`Tower Shield`) cầm tay trái.
  - *Rig & Skill:* Bước đi nặng nề thủ khiên. Có chiêu **`enemyShieldBash`** (*Khiên Xung Kích*, báo Đỏ ⚠ Không Thể Chặn) húc mạnh kèm sóng đẩy lùi & phá nhịp.
- **`ranger` (E-03):**
  - *Visual:* Áo choàng vai tinh thể + Trượng Lục Bảo có tinh thể xoay.
  - *Rig & Skill:* **Lơ lửng bay khỏi sàn**, di chuyển lùi giữ cự ly. Dùng animation **`enemyCastSpell`**: Wave sớm bắn cầu phép đơn, từ Wave/Map giữa bắn **Quạt 3 Tia Tinh Thể** phủ cả trên không.
- **`assassin` (E-04):**
  - *Visual:* Mũ trùm bóng tím + 2 dải ruy-băng bay + Song Đoản Kiếm Hư Vô.
  - *Rig & Skill:* Tư thế sát thủ cúi thấp cực linh hoạt. Chiêu **`enemyAssassinBlink`** (*Ảnh Bộ Ám Sát*) tan vào khói tím dịch chuyển sau lưng người chơi và chém X-Cross.

### B. 12 Quái Tinh Nhuệ Màn Sau
- **`berserker` (E-05):**
  - *Visual:* Sừng bò lửa + giáp vai gai + Đại Cưa Hỏa Đao khổng lồ. Dưới 50% HP bùng phát **Hào Quang Huyết Cuồng** (`enemyFrenzyActive`).
  - *Rig & Skill:* Dáng khom nặng vác đại đao. Chiêu **`enemyBerserkerSlam`** (*Nộ Trảm Vỡ Đất*, báo Đỏ ⚠) nhảy bổ đại đao tạo sóng lửa lăn dọc sàn đấu; dưới 50% HP tăng `+28%` tốc độ chạy và spam đòn áp sát.
- **`cryomancer` (E-06):**
  - *Visual:* Vương miện băng + Trường Kích Hàn Băng + 3 mảnh tinh thể băng bay quỹ đạo quanh thân.
  - *Rig & Skill:* Lơ lửng lạnh lùng, giơ kích thi triển **`enemyCastSpell`**:
    1. *Liên Hoàn Băng Trụ (`iceSpike`):* 3 gai băng nối tiếp mọc dưới chân người chơi kèm **Làm Chậm 40% (1.8s)**.
    2. *Vòng Băng Đẩy Lùi (`frostNova`):* Khi bị áp sát `<130px`, kích nổ vòng sương lạnh đẩy văng + làm chậm.
- **`chrono_warden` (E-07):**
  - *Visual:* 2 vòng trọng lực hư không xoay chéo sau lưng + cầu năng lượng hai tay. Trong Stage, nội tại **Neo Trọng Lực** cho miễn choáng, trói và hất tung (vẫn có thể phá thế hoặc làm chậm).
  - *Rig & Skill:* Lơ lửng cân bằng, dùng **`enemyCastSpell`**:
    1. *Giếng Trọng Lực (`gravityWell`):* Mở hố đen hút mạnh người chơi vào tâm trong `1.1s` rồi phát nổ diện rộng.
    2. *Sóng Đảo Chiều (`voidWave`):* Bắn sóng hư không tốc độ cao xuyên phòng thủ nhẹ.
- **`necro_summoner` (E-08):**
  - *Visual:* Mũ trùm lục + Trượng Đèn Lồng U Hồn + đốm linh hồn xanh bay xung quanh.
  - *Rig & Skill:* Lơ lửng tà dị, dùng **`enemyCastSpell`**:
    1. *Bầy Oan Hồn (`homingWraith`):* Thả 2–3 oan hồn xanh tự bẻ lái đuổi theo người chơi.
    2. *Ấn Tế Hút Hồn (`cursedSigil`):* Khắc trận pháp dưới sàn gây sát thương lên người chơi và **hồi 12% Max HP cho mọi kẻ địch đứng gần**!
- **`sky_stalker` (E-09 — Dạ Ưng Hư Không):**
  - *Visual:* Đôi cánh lưỡi liềm xanh-tím (`#38bdf8` / `#7c3aed`) + móng vuốt săn mồi, mắt hồng phát sáng.
  - *Rig & Skill:* Điều khiển bởi `src/game/features/flyingEnemyAi.ts` — **bay lơ lửng tự do**, miễn rơi vực, tạt sườn trên không và dùng *Ưng Kích Lao Xiên* khóa mục tiêu bằng tia ngắm đỏ `0.68s` trước khi bổ nhào tốc độ cao.
- **`slag_guard` (E-10 — Vệ Binh Xỉ Lửa):**
  - *Visual:* Giáp ngực lõi xỉ rực cam (`#fb923c`), cầm Chùy Quai Lò nặng.
  - *Rig & Skill:* Nội tại **Lõi Neo Lò** miễn choáng, trói và hất tung (có thể phá thế hoặc làm chậm). Chiêu **`enemySlagSweep`** báo đỏ rồi quét chùy tầm thấp diện rộng.
- **`void_archer` (E-11 — Ảnh Tiễn Hư Không):**
  - *Visual:* Mũ chóp tím (`#b28eff`), cầm Cung Lưỡi Liềm.
  - *Rig & Skill:* Chiêu **`enemyVoidArrow`** giương cung báo đỏ rồi bắn mũi tên bay thẳng xuyên khe đảo đá (không tự bẻ lái sau khi rời dây).
- **`armor_breaker` (E-12 — Đao Phủ Phá Giáp):**
  - *Visual:* Giáp vai gai sắt đỏ sẫm, mặt nạ khe mắt, Đại Phủ hai đầu.
  - *Rig & Skill:* Chiêu **`enemyArmorBreakChop`** báo đỏ `0.64s`, không thể đỡ, xuyên giáp gây sốc sát thương; hồi thế chậm `0.95s` để phản công.
- **`pressure_sniper` (E-13 — Xạ Thủ Điểm Huyệt):**
  - *Visual:* Nỏ dài vàng đồng, ống ngắm đơn sắc rực sáng cùng đường tia laser báo hướng.
  - *Rig & Skill:* Chiêu **`enemySniperCritShot`** chiếu tia ngắm `0.95s` (khóa hướng ở `0.30s` cuối) rồi bắn đòn chí mạng `1.85×` báo trước rõ ràng; ngắt được khi đánh khựng.
- **`frost_hunter` (E-14 — Thợ Săn Băng):**
  - *Visual:* Mào băng nhọn, Hàn Thương pha lê, mảnh băng xoay quanh thân.
  - *Rig & Skill:* Chiêu **`enemyFrostSpear`** và mảnh băng tích **Dấu Hàn** (tan sau `4s`); đủ `3` dấu đóng băng `1.1s`, sau đó cấp `5s` kháng đóng băng.
- **`trap_setter` (E-15 — Kẻ Gài Bẫy):**
  - *Visual:* Liềm móc xanh vàng, cuộn dây bẫy sau lưng và đèn lồng bẫy bên hông.
  - *Rig & Skill:* Đặt tối đa `2` **Bẫy Lưới Giam** thấy rõ trên sàn sau `0.55s` báo trước, tồn tại `9s`, làm chậm và rỉa máu; có thể nhảy né hoặc đánh phá bẫy.
- **`mutant_cocoon` (E-16 — Kén Dị Thể):**
  - *Visual:* Hai dạng nhận diện rõ — *Dạng 1 (Vỏ Kén Giáp)* bọc mai tím dày với vết nứt sáng; *Dạng 2 (Săn Mồi)* song vuốt lưỡi hái dài và gai lưng.
  - *Rig & Skill:* Dạng 1 chậm nhưng giáp dày (`-25%` đòn nhẹ, `+15%` đòn nặng/phá thế). Khi vỡ thế hoặc `≤55% HP` sẽ hóa Dạng 2 (tốc độ `335`, giảm mạnh giáp, **không hồi máu hay nhân thưởng**, mở chiêu vồ **`enemyPredatorPounce`** báo đỏ `0.50s`).

### C. 5 Boss Độc Quyền (Multi-Skill + Phase 2 `<50% HP`)
1. **SHOGUN KUROGANE (`boss_kurogane` — Map 1 Stage 15):**
   - *Visual:* Mũ giáp Kabuto sừng vàng, giáp vai đại tướng, Đại Odachi Thiết Hỏa.
   - *Chiêu:* Sóng Lửa Chấn Địa (`shockwave` — Phase 2 bắn 2 chiều), **Nhảy Bổ Thiên Thạch (`bossMeteorSlam`, báo Đỏ ⚠)**, **Hỏa Trụ Liên Hoàn (`firePillar` Phase 2)**.
2. **VEXA (`boss_vexa` — Map 2 Stage 15):**
   - *Visual:* Vòng hào quang Huyết Nguyệt sau đầu, áo choàng ma sư, Huyết Trượng Lưỡi Hái.
   - *Chiêu:* Mưa Huyết Cầu (`bloodOrb` 3–5 tia quạt), **Tia Huyết Laser Quét Sàn (`laserBeam`)**, **Huyết Ấn Hấp Huyết (`cursedSigil` + dịch chuyển lùi ở Phase 2)**.
3. **RAIDEN-X (`boss_raiden` — Map 3 Stage 15):**
   - *Visual:* Vòng Trống Sấm Raijin sau lưng với các hạt sét xoay, Song Lôi Kiếm.
   - *Chiêu:* Thiên Lôi Trận (`lightningStrike` 3–5 cột), **Tốc Biến Lôi Ảnh (`enemyAssassinBlink` + `bossSpinCleave`)**, **Sét Trời Xuyên Không (`skyLightning` ở Phase 2 đánh cả tướng đang bay như Aether!)**.
4. **IGNIS TITAN (`boss_ignis` — Map 4 Stage 15):**
   - *Visual:* Sừng lò rèn, lõi lò phản ứng dung nham cháy giữa ngực, Cự Chùy Dung Nham khổng lồ.
   - *Chiêu:* **Đập Búa Dung Nham (`bossMagmaSlam`, báo Đỏ ⚠ + `lavaPool` tồn tại 4.5s đốt sàn)**, Mưa Xỉ Lửa (`firePillar` + `shockwave`), **Quá Nhiệt Lò Hạch (Phase 2: sóng lửa 2 chiều + `gravityWell` nhiệt hút về phía chùy)**.
5. **ECLIPSE SOVEREIGN (`boss_eclipse` — Map 5 Stage 15 & Đột Kích Chương III):**
   - *Visual:* Vòng hào quang Nhật Thực kép (vàng + tím đứt đoạn), tinh tú quay quanh, Song Kiếm Nhật Thực.
   - *Chiêu:* **Nhật Thực Lôi Chấn (`shockwave` 2 chiều + `lightningStrike`)**, **Hố Đen Nhật Thực (`gravityWell` + `laserBeam`)**, **Tinh Tú Trừng Phạt (Phase 2: 5 cột sét sao băng + `bossSpinCleave` + tốc biến liên hoàn)**.

---

## 3. Quy Tắc Sổ Tay Kẻ Địch (Bestiary Discovery Rules)
- Lưu bền vững trong `localStorage` khóa **`stickman_battle_save_v1`** (`version: 2`, trường `bestiaryProgress`) và đồng bộ lên bản lưu tài khoản SQLite LAN nếu đã đăng nhập.
- **Tự động mở khóa (`recordBestiaryEncounter`)** khi thực thể đó xuất hiện trong **Chiến Dịch, Đột Kích, Survival Waves, Boss Rush** (KHÔNG tính Phòng Tập Training Dummy hay Lobby Dummy).
- Thông báo banner vàng/tím ngay khi mở khóa thực thể mới: `MỞ KHÓA SỔ TAY: <Tên Tiếng Việt>!`.
- Thực thể chưa gặp bị che hoàn toàn tên (`???`), silhouette bí ẩn chung, khóa ổ khóa, chỉ hiển thị mã (`E-05`, `B-04`) và gợi ý khu vực xuất hiện (`firstSeenHint`).

---

## 4. Hệ Thống Đặc Tính Tổ Hợp (`EnemyTraitSystem` — 12 Traits)

> Triển khai tại `src/game/features/enemyTraits.ts` (PixiJS v8 + GSAP, tách biệt hoàn toàn khỏi class `Fighter` và không gọi React `setState` trong ticker). Tự động gắn vào **Survival Waves**, **Boss Rush**, và **Map 6–8 Expansion**; giữ nguyên hành vi gốc của **Chiến Dịch Map 1–5**.

### A. Nhóm Chỉ Số, Hiệu Ứng & Khóa Chiêu Hardcore
1. **`LIFESTEAL`**: Hồi `25%` sát thương thực tế gây ra (bỏ qua nếu người chơi đang i-frame hoặc đỡ thành công). Sinh hạt máu đỏ qua PixiJS.
2. **`SELF_HEAL`**: Khi dưới `50% HP`, lùi lại và vận công hồi `5% maxHP/giây` trong `4s` (vòng aura xanh lá). **Có thể ngắt** bằng đòn nặng / choáng / hất tung. Hồi chiêu `15s`.
3. **`ROOT_BIND`**: Báo trước vòng xanh lá `0.5s` dưới chân người chơi, sau đó trói chân (`canMove = false`, `canJump = false`) trong `1.8s` nhưng **vẫn cho phép đánh thường và đỡ đòn tại chỗ**.
4. **`COUNTER_SHIELD`**: Bật khiên năng lượng xanh lam `1.8s`; đòn đánh vào khiên bị phản lại `40%` sát thương + đẩy lùi.
5. **`LINK_TETHER`**: Kẻ địch nối tia năng lượng (`Pixi Graphics`) tới 1 đồng minh gần nhất, giảm `50%` sát thương nhận vào cho đồng minh đó cho đến khi 1 trong 2 bị hạ.
6. **`FAST_TEMPO`**: Tăng tốc độ hoạt ảnh đòn đánh (`1.3x`) với chuỗi combo 2–3 đòn kèm bóng mờ (afterimage) và cửa sổ hồi phục `1.0s` sau chuỗi.
7. **`HARDCORE_SKILL_LOCK` (Chỉ chế độ `HARDCORE`)**:
   - Đòn đặc biệt của quái Tinh Nhuệ (`15%`) và Boss (`22%`) khóa ngẫu nhiên `1–2` chiêu chủ động (`E` / `Q`) trong `3.5s`.
   - **Bất biến**: KHÔNG BAO GIỜ khóa Đánh thường (`LMB / J`) hoặc Né/Dash (`SHIFT`).
   - Áp dụng **ICD `14s`** trên người chơi sau mỗi lần kích hoạt.
   - Hiển thị nhãn `"Bị khóa chiêu"` + đồng hồ đếm ngược trên HUD React.

### B. Nhóm Không Gian, Vật Lý & GSAP (An Toàn Bộ Nhớ)
8. **`SUMMONER`**: Báo trước vòng tròn tím `1.2s`, triệu hồi `2–3` tay sai mỗi `11s` (giới hạn `maxActiveSummons = 4`). Khi Summoner chết, toàn bộ tay sai do nó triệu hồi bị tiêu diệt ngay để chống kẹt màn.
9. **`STEALTH`**: Hạ alpha về `0.08` và ẩn thanh máu khi tiếp cận (để lại bụi chân). Nháy mắt đỏ `0.35s` trước khi tấn công; lộ diện cưỡng bức `3.0s` sau khi đánh hoặc trúng AoE.
10. **`GROUND_AMBUSH`**: Độn thổ (bất tử), khóa tọa độ X mục tiêu ở `0.5s` (ngừng bám đuổi để người chơi né), hiện vòng cảnh báo đỏ `0.7s`, rồi trồi lên bằng GSAP.
11. **`AERIAL_GRAB`**: Lơ lửng kẻ đường lao vàng `0.6s`, lao xuống bắt người chơi nâng lên độ cao cố định rồi thả rơi gây sát thương. Giới hạn `maxGrabDuration = 2.0s`, khóa X thả trong biên map, thả ngay nếu bị ngắt hoặc bị hạ.
12. **`VOLATILE_DEATH`**: Khi về `0 HP`, nhấp nháy đỏ `1.0s` (GSAP) rồi phát nổ AoE với `hitMask: ['player', 'enemy']` (gây sát thương lên cả người chơi lẫn quái khác).

### C. Chống Stunlock (Diminishing Returns)
- Áp dụng cho **`ROOT_BIND`** và **`AERIAL_GRAB`** trong cửa sổ `10s`:
  - Lần 1: `100%` thời lượng.
  - Lần 2: `50%` thời lượng.
  - Lần 3: Miễn nhiễm trong `6s`.

### D. Phân Bổ Mặc Định Theo Archetype (Đủ 21 Thực Thể)
| Archetype | Traits Mặc Định (`+ HARDCORE_SKILL_LOCK` ở Hardcore cho Boss & 5 Tinh Nhuệ `berserker..sky_stalker`) |
| :--- | :--- |
| `striker` | `FAST_TEMPO` |
| `shield` | `COUNTER_SHIELD`, `LINK_TETHER` |
| `ranger` | `ROOT_BIND` |
| `assassin` | `STEALTH`, `FAST_TEMPO` |
| `berserker` | `LIFESTEAL`, `VOLATILE_DEATH` |
| `cryomancer` | `ROOT_BIND`, `SELF_HEAL` |
| `chrono_warden` | `LINK_TETHER`, `GROUND_AMBUSH` |
| `necro_summoner` | `SUMMONER`, `SELF_HEAL` |
| `sky_stalker` | `AERIAL_GRAB`, `STEALTH` |
| `slag_guard` | `FAST_TEMPO` *(mặc định fallback)* |
| `void_archer` | `FAST_TEMPO` *(mặc định fallback)* |
| `armor_breaker` | `LIFESTEAL` |
| `pressure_sniper` | `FAST_TEMPO` |
| `frost_hunter` | `FAST_TEMPO` |
| `trap_setter` | `ROOT_BIND` |
| `mutant_cocoon` | `VOLATILE_DEATH` |
| `boss_kurogane` | `COUNTER_SHIELD`, `FAST_TEMPO`, `LIFESTEAL` |
| `boss_vexa` | `LIFESTEAL`, `ROOT_BIND`, `SUMMONER` |
| `boss_raiden` | `FAST_TEMPO`, `AERIAL_GRAB`, `COUNTER_SHIELD` |
| `boss_ignis` | `SELF_HEAL`, `GROUND_AMBUSH`, `VOLATILE_DEATH` |
| `boss_eclipse` | `STEALTH`, `LINK_TETHER`, `ROOT_BIND`, `LIFESTEAL` |
