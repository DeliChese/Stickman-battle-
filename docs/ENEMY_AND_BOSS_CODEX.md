# STICKMAN BATTLE — Bách Khoa Kẻ Địch & Boss (Enemy & Boss Codex)

> Nguồn chân lý về toàn bộ **8 chủng kẻ địch thường/tinh nhuệ** và **5 Boss độc quyền** (tổng **13 thực thể** trong Sổ Tay Kẻ Địch). Dữ liệu đồng bộ trực tiếp với `src/game/features/bestiaryCatalog.ts`, `src/game/attacks/enemyAttacks.ts`, `src/game/rig/enemyPoses.ts`, `src/game/render/enemyVisuals.ts`, `src/game/features/enemiesAndBosses.ts` và `src/game/features/enemyAiController.ts`.

---

## 1. Bảng Chỉ Số Gốc & Phân Loại (13 Thực Thể)

| Mã | Archetype | Tên Hiển Thị | Phân Loại | Sao Nguy Hiểm | HP Gốc | ATK Gốc | Giáp / GP | Speed | Né / Đỡ | Guard HP | Xuất Hiện Lần Đầu |
| :-: | :--- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :--- |
| `E-01` | `striker` | Chiến Binh Bóng Đêm | Quái Thường | 1★ | 130 | 14 | 8 / 10 | 255 | 20% / 42% | 95 | Map 1 · Wave 1 |
| `E-02` | `shield` | Thiết Khiên Vệ Binh | Quái Thường | 2★ | 170 | 16 | 24 / 10 | 215 | 8% / 68% | 145 | Map 1 Stage 3 · Wave 2 |
| `E-03` | `ranger` | Pháp Sư Tinh Thể | Quái Thường | 2★ | 115 | 15 | 6 / 22 | 245 | 32% / 16% | 65 | Map 1 Stage 2 · Wave 3 |
| `E-04` | `assassin` | Sát Thủ Vực Thẳm | Quái Thường | 3★ | 122 | 17 | 5 / 10 | 330 | 46% / 18% | 70 | Map 1 Stage 3 · Wave 1 |
| `E-05` | `berserker` | Cuồng Chiến Đao Phủ | Tinh Nhuệ | 3★ | 220 | 24 | 16 / 8 | 248 | 10% / 22% | 110 | Map 2+ · Wave 4+ |
| `E-06` | `cryomancer` | Băng Sư Cực Hàn | Tinh Nhuệ | 4★ | 155 | 19 | 10 / 26 | 235 | 26% / 20% | 85 | Map 2 Stage 6+ · Wave 5+ |
| `E-07` | `chrono_warden` | Thủ Vệ Trọng Lực | Tinh Nhuệ | 4★ | 190 | 21 | 18 / 24 | 250 | 30% / 38% | 120 | Map 3+ · Wave 7+ |
| `E-08` | `necro_summoner` | Tử Linh Dẫn Hồn | Tinh Nhuệ | 4★ | 165 | 18 | 10 / 28 | 228 | 24% / 16% | 80 | Map 4+ · Wave 8+ |
| `B-01` | `boss_kurogane` | **SHOGUN KUROGANE** | Boss | 4★ | 560 | 26 | 22 / 10 | 275 | 14% / 48% | 180 | Map 1 St.10 · Wave 3 · BR 1 |
| `B-02` | `boss_vexa` | **VEXA** | Boss | 4★ | 520 | 25 | 8 / 24 | 280 | 28% / 25% | 155 | Map 2 St.10 · Wave 6 · BR 2 |
| `B-03` | `boss_raiden` | **RAIDEN-X** | Boss | 5★ | 580 | 27 | 14 / 18 | 305 | 36% / 34% | 170 | Map 3 St.10 · Wave 9 · BR 3 |
| `B-04` | `boss_ignis` | **IGNIS TITAN** | Boss | 5★ | 680 | 31 | 26 / 14 | 242 | 12% / 50% | 210 | Map 4 St.10 · Wave 12 · BR 4 |
| `B-05` | `boss_eclipse` | **ECLIPSE SOVEREIGN** | Boss Tối Thượng | 5★ | 760 | 32 | 22 / 24 | 300 | 34% / 44% | 220 | Map 5 St.10 · Act 3 · BR 5 |

---

## 2. Đặc Tả Bộ Kỹ Năng, Rig Animation & Hình Ảnh Silhouette

### A. 4 Quái Thường (Đã Nâng Cấp Rig & Chiêu Thức)
- **`striker` (E-01):**
  - *Visual:* Băng đầu đỏ phát sáng, kiếm hắc ảnh.
  - *Rig & Skill:* Thế đứng kiếm sĩ gập gối. Ở tầm trung (`125–285px`) dùng **`enemyStrikerDash`** (*Nguyệt Lướt Xung Kích*) thu kiếm rồi lướt chém nhanh phá vị trí.
- **`shield` (E-02):**
  - *Visual:* Mũ trụ visor lam + Đại Khiên Thép (`Tower Shield`) cầm tay trái.
  - *Rig & Skill:* Bước đi nặng nề thủ khiên. Có chiêu **`enemyShieldBash`** (*Khiên Xung Kích*) húc mạnh kèm sóng đẩy lùi & phá nhịp.
- **`ranger` (E-03):**
  - *Visual:* Áo choàng vai tinh thể + Trượng Lục Bảo có tinh thể xoay.
  - *Rig & Skill:* **Lơ lửng bay khỏi sàn**, di chuyển lùi giữ cự ly. Dùng animation **`enemyCastSpell`**: Wave sớm bắn cầu phép đơn, từ Wave/Map giữa bắn **Quạt 3 Tia Tinh Thể** phủ cả trên không.
- **`assassin` (E-04):**
  - *Visual:* Mũ trùm bóng tím + 2 dải ruy-băng bay + Song Đoản Kiếm Hư Vô.
  - *Rig & Skill:* Tư thế sát thủ cúi thấp cực linh hoạt. Chiêu **`enemyAssassinBlink`** (*Ảnh Bộ Ám Sát*) tan vào khói tím dịch chuyển sau lưng người chơi và chém X-Cross.

### B. 4 Quái Tinh Nhuệ Màn Sau (Mới)
- **`berserker` (E-05):**
  - *Visual:* Sừng bò lửa + giáp vai gai + Đại Cưa Hỏa Đao khổng lồ. Dưới 50% HP bùng phát **Hào Quang Huyết Cuồng** (`enemyFrenzyActive`).
  - *Rig & Skill:* Dáng khom nặng vác đại đao. Chiêu **`enemyBerserkerSlam`** (*Nộ Trảm Vỡ Đất*) nhảy bổ đại đao tạo sóng lửa lăn dọc sàn đấu; dưới 50% HP tăng `+28%` tốc độ chạy và spam đòn áp sát.
- **`cryomancer` (E-06):**
  - *Visual:* Vương miện băng + Trường Kích Hàn Băng + 3 mảnh tinh thể băng bay quỹ đạo quanh thân.
  - *Rig & Skill:* Lơ lửng lạnh lùng, giơ kích thi triển **`enemyCastSpell`**:
    1. *Liên Hoàn Băng Trụ (`iceSpike`):* 3 gai băng nối tiếp mọc dưới chân người chơi kèm **Làm Chậm 40% (1.8s)**.
    2. *Vòng Băng Đẩy Lùi (`frostNova`):* Khi bị áp sát `<130px`, kích nổ vòng sương lạnh đẩy văng + làm chậm.
- **`chrono_warden` (E-07):**
  - *Visual:* 2 vòng trọng lực hư không xoay chéo sau lưng + cầu năng lượng hai tay.
  - *Rig & Skill:* Lơ lửng cân bằng, dùng **`enemyCastSpell`**:
    1. *Giếng Trọng Lực (`gravityWell`):* Mở hố đen hút mạnh người chơi vào tâm trong `1.1s` rồi phát nổ diện rộng.
    2. *Sóng Đảo Chiều (`voidWave`):* Bắn sóng hư không tốc độ cao xuyên phòng thủ nhẹ.
- **`necro_summoner` (E-08):**
  - *Visual:* Mũ trùm lục + Trượng Đèn Lồng U Hồn + đốm linh hồn xanh bay xung quanh.
  - *Rig & Skill:* Lơ lửng tà dị, dùng **`enemyCastSpell`**:
    1. *Bầy Oan Hồn (`homingWraith`):* Thả 2–3 oan hồn xanh tự bẻ lái đuổi theo người chơi.
    2. *Ấn Tế Hút Hồn (`cursedSigil`):* Khắc trận pháp dưới sàn gây sát thương lên người chơi và **hồi 12% Max HP cho mọi kẻ địch đứng gần**!

### C. 5 Boss Độc Quyền (Multi-Skill + Phase 2 `<50% HP`)
1. **SHOGUN KUROGANE (`boss_kurogane`):**
   - *Visual:* Mũ giáp Kabuto sừng vàng, giáp vai đại tướng, Đại Odachi Thiết Hỏa.
   - *Chiêu:* Sóng Lửa Chấn Địa (`shockwave` — Phase 2 bắn 2 chiều), **Nhảy Bổ Thiên Thạch (`bossMeteorSlam`)**, **Hỏa Trụ Liên Hoàn (`firePillar` Phase 2)**.
2. **VEXA (`boss_vexa`):**
   - *Visual:* Vòng hào quang Huyết Nguyệt sau đầu, áo choàng ma sư, Huyết Trượng Lưỡi Hái.
   - *Chiêu:* Mưa Huyết Cầu (`bloodOrb` 3–5 tia quạt), **Tia Huyết Laser Quét Sàn (`laserBeam`)**, **Huyết Ấn Hấp Huyết (`cursedSigil` + dịch chuyển lùi ở Phase 2)**.
3. **RAIDEN-X (`boss_raiden`):**
   - *Visual:* Vòng Trống Sấm Raijin sau lưng với các hạt sét xoay, Song Lôi Kiếm.
   - *Chiêu:* Thiên Lôi Trận (`lightningStrike` 3–5 cột), **Tốc Biến Lôi Ảnh (`enemyAssassinBlink` + `bossSpinCleave`)**, **Sét Trời Xuyên Không (`skyLightning` ở Phase 2 đánh cả tướng đang bay như Aether!)**.
4. **IGNIS TITAN (`boss_ignis` — Boss Map 4 Mới):**
   - *Visual:* Sừng lò rèn, lõi lò phản ứng dung nham cháy giữa ngực, Cự Chùy Dung Nham khổng lồ.
   - *Chiêu:* **Đập Búa Dung Nham (`bossMagmaSlam` + `lavaPool` tồn tại 4.5s đốt sàn)**, Mưa Xỉ Lửa (`firePillar` + `shockwave`), **Quá Nhiệt Lò Hạch (Phase 2: sóng lửa 2 chiều + `gravityWell` nhiệt hút về phía chùy)**.
5. **ECLIPSE SOVEREIGN (`boss_eclipse` — Boss Tối Thượng Map 5 & Act 3):**
   - *Visual:* Vòng hào quang Nhật Thực kép (vàng + tím đứt đoạn), tinh tú quay quanh, Song Kiếm Nhật Thực.
   - *Chiêu:* **Nhật Thực Lôi Chấn (`shockwave` 2 chiều + `lightningStrike`)**, **Hố Đen Nhật Thực (`gravityWell` + `laserBeam`)**, **Tinh Tú Trừng Phạt (Phase 2: 5 cột sét sao băng + `bossSpinCleave` + tốc biến liên hoàn)**.

---

## 3. Quy Tắc Sổ Tay Kẻ Địch (Bestiary Discovery Rules)
- Lưu bền vững trong `localStorage` (`stickman_battle_save_v2.bestiaryProgress`).
- **Tự động mở khóa (`recordBestiaryEncounter`)** khi thực thể đó xuất hiện trong **Chiến Dịch, Đột Kích, Survival Waves, Boss Rush** (KHÔNG tính Phòng Tập Training Dummy hay Lobby Dummy).
- Thông báo banner vàng/tím ngay khi mở khóa thực thể mới: `MỞ KHÓA SỔ TAY: <Tên Tiếng Việt>!`.
- Thực thể chưa gặp bị che hoàn toàn tên (`???`), silhouette bí ẩn chung, khóa ổ khóa, chỉ hiển thị mã (`E-05`, `B-04`) và gợi ý khu vực xuất hiện (`firstSeenHint`).
