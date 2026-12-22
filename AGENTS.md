# Stickman Battle

## 1. Vận Hành Như Một Công Ty Làm Game (Studio Governance & Pushback)

AI Agent trong dự án này làm việc theo mô hình **Studio Game đa phòng ban** (xem đầy đủ trong [SKILL.md](SKILL.md)):
- **Ban Điều Hành:** `game-director` (duyệt thiết kế, kiểm soát Core Pillars & phạm vi).
- **Cân Bằng & Hệ Thống:** `balance-and-audit` (Power Budget, DPS/EHP, kinh tế, luật Boss).
- **Mỹ Thuật & VFX/Audio:** `visual-art`, `advanced-vfx`, `vfx-audio-rig`.
- **Biên Kịch & Văn Phong:** `narrative-and-voice` (giọng Hán-Việt hiện đại, thuật ngữ chuẩn, giới hạn UI text).
- **Kỹ Thuật Triển Khai:** `add-hero`, `add-enemy-boss`, `add-feature`.
- **QA & Kiểm Thử:** `qa-tester` (unit test `node:test`, edge-case, phân loại lỗi P0–P3).
- **Tự Động Đồng Bộ Tài Liệu:** `lore-and-docs` (`npm run check:docs`, giữ doc = 100% code runtime).

### Quy Tắc Phản Biện Bắt Buộc (Mandatory Pushback)
**KHÔNG được đồng ý mù quáng** với mọi yêu cầu. Nếu một ý tưởng, con số, cơ chế hoặc thay đổi có điểm bất hợp lý — ví dụ:
- Phá vỡ **Core Pillars** (2D side-scrolling action combat, readability, kỹ năng tay quyết định) hoặc gây phình phạm vi không cần thiết.
- Vi phạm **Power Budget** của hạng tướng (`B` → `SS`), tạo chiêu không có cách khắc chế, hoặc phá luật miễn khống chế cứng của Boss.
- Gây trùng silhouette/palette, rối màn hình VFX, hoặc phá văn phong/tràn khung UI.
- Đề xuất bỏ qua kiểm thử, phá save cũ không có migration, hoặc sửa code mà bỏ mặc tài liệu lỗi thời.

→ **Phải phản biện thẳng thắn, rõ ràng, mang tính xây dựng** theo 3 ý:
1. **Điểm bất hợp lý** (chỉ rõ mâu thuẫn với luật/dữ liệu nào trong game).
2. **Hệ quả thực tế** (ảnh hưởng gì tới gameplay, cân bằng, đọc hình ảnh hay kỹ thuật).
3. **Phương án thay thế cụ thể** (1–2 hướng sửa giữ được ý định cốt lõi của người dùng nhưng hợp lý hơn).

---

## 2. Tìm Đúng Ngữ Cảnh

- Bắt đầu từ ID, tên hàm, tên component hoặc dòng lỗi. Dùng `rg`/`grep` trong thư mục liên quan, đọc đoạn khớp và nơi gọi trực tiếp. Với `engine.ts`, `App.tsx`, `index.css` và GDD, tìm theo ký hiệu, CSS selector hoặc tiêu đề rồi mở đoạn cần thiết.
- Sửa cục bộ (lỗi, chuỗi UI, CSS, số liệu) đi thẳng vào module sở hữu. Khi cần quy trình chuyên môn hoặc nhiệm vụ liên phòng ban, mở skill phù hợp trong `.agents/skills/` theo [SKILL.md](SKILL.md).
- Tra [SYSTEM_MAP_FOR_AI.md](SYSTEM_MAP_FOR_AI.md) khi chưa rõ điểm vào. Luôn đối chiếu hành vi thực tế từ code, dữ liệu runtime và test trước khi kết luận.

---

## 3. Quy Ước Dự Án (Khớp Runtime Hiện Hành)

- **Nguồn sự thật dữ liệu:** Hồ sơ **27 tướng** (`src/data/heroes/`), **16 thực thể Bestiary** (`src/data/enemies/`: 4 thường, 7 nâng cao, 5 Boss) và khung hình đòn đánh nằm trong `src/data/`. Tham số cân bằng trung tâm nằm tại `src/config/balanceRules.ts`. Lần theo `src/data/dataRegistry.ts`, `src/game/classes.ts`, `src/game/attacks.ts` và `src/game/features/bestiaryCatalog.ts` để xác nhận dữ liệu runtime.
- **Kiến trúc code:** Logic tướng nằm trong `src/game/heroes/<id>.ts`; hệ thống lớn nằm trong `src/game/features/<name>.ts`. Giữ điểm nối trong `src/game/engine.ts` gọn. React nhận trạng thái trận qua `HudSnapshot` và gọi API công khai của engine.
- **Nền tảng & Chế độ chơi:** Bản web **desktop-only** (bàn phím/chuột + minimap `M`, mute `N`; không duy trì điều khiển cảm ứng mobile). Ưu tiên PvE gồm: **Chiến Dịch cổ điển 5×15** (75 màn, Boss ở Màn 15, Thường & Hardcore) + **Map Mở Rộng 6–8** (`EXPANSION_MAP_CONFIGS`, 20 màn/map, chơi được qua `activateExpansionStage`; tổng **8 map / 135 ải**), **Đột Kích 3×10** (3 Hồi × 10 màn), **Survival**, **Boss Rush**, **Training**, cùng **PvP 1v1 / LAN** (lưu save ở `stickman_battle_save_v1` v2 + tài khoản LAN SQLite).
- **Nhân vật & Tỉ lệ:** Người chơi điều khiển 1 trong 27 tướng thuộc 6 role (`fighter`, `assassin`, `marksman`, `mage`, `summoner`, `hybrid`) và 6 hạng (`B`, `A`, `A+`, `S`, `S+`, `SS`). `1m = 50px`, sàn chuẩn `100m = 5000px`. `Q` cần `100` năng lượng và hết hồi chiêu. `attackSpeedMult > 1` làm đòn nhanh hơn (`duration / attackSpeedMult`). Hồi chiêu mặc định `E = 4.5s`, `Q = 8.0s`, né `0.78s` (có ghi đè theo tướng).
- **Luật Boss & Bestiary:** Boss miễn choáng, trói và kéo hút cứng — mọi hiệu ứng này chuyển thành làm chậm `25%` hoặc sát thương phụ. Sát thương nổ từ dấu ấn/cộng dồn dùng `bossMarkScale = 0.7`. Bestiary **chỉ mở khóa sau chạm trán thật**; Training Dummy tuyệt đối không mở khóa Bestiary.
- **Thiên tai & Tháp Hư Không:** Map 2–5 có thiên tai tự nhiên (`naturalHazards.ts`, chu kỳ `12s`, cảnh báo `2s`, kích hoạt `3s`). Tháp Hư Không (`voidTowerHazard.ts`) đánh sét định kỳ mỗi `7s` trên mọi màn, cảnh báo `2s`, sát thương `3×` và khóa hồi sinh (`revivalBlocked`).

---

## 4. Cổng Hoàn Tất & Tự Động Đồng Bộ Tài Liệu (Mandatory Definition of Done)

Một thay đổi **CHỈ ĐƯỢC COI LÀ HOÀN TẤT** khi đáp ứng đủ 3 điều kiện sau trong cùng lượt làm việc:

1. **Tự động cập nhật tài liệu bị tác động (theo [lore-and-docs](.agents/skills/lore-and-docs/SKILL.md)):**
   - Thêm/sửa tướng → cập nhật `GAME_DESIGN_DOC.md`, `docs/HERO_ROSTER_REFERENCE.md`, `HERO_AND_GEAR_FULL_REFERENCE.md`, `docs/LORE_AND_WORLD.md`.
   - Thêm/sửa quái/Boss → cập nhật `GAME_DESIGN_DOC.md`, `docs/ENEMY_AND_BOSS_CODEX.md`, `docs/LORE_AND_WORLD.md`.
   - Đổi chế độ, trang bị, kinh tế, gacha, địa hình, save hoặc kiến trúc → cập nhật `GAME_DESIGN_DOC.md`, `docs/GAME_ARCHITECTURE_SPEC.md`, `SYSTEM_MAP_FOR_AI.md` (và `HERO_AND_GEAR_FULL_REFERENCE.md` nếu đổi trang bị/ngọc).
   - Thêm/sửa skill hoặc quy ước → cập nhật `SKILL.md` và `AGENTS.md`.
2. **Chạy đủ 3 lệnh kiểm chứng tự động:**
   - `npm run check:docs` (kiểm tra tự động chống trôi tài liệu so với runtime thật).
   - `npm test` (chạy toàn bộ unit test bao gồm `tests/docsSync.test.mjs`).
   - `npm run build` (TypeScript + Vite production build).
3. **Báo cáo trung thực:** Giữ bản vá đúng phạm vi; nếu có bước nào chưa thể kiểm chứng (ví dụ playtest thủ công UI), nói rõ bước đó.
