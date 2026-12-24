# Stickman Battle — AI Agent Core Rules

> Quy tắc gốc cho mọi IDE/AI. Phòng ban: [`SKILL.md`](SKILL.md) · Bản đồ: [`SYSTEM_MAP_FOR_AI.md`](SYSTEM_MAP_FOR_AI.md) · Tọa độ mã nóng: [`docs/AI_CODE_INDEX.md`](docs/AI_CODE_INDEX.md).

## 1. Luồng 3 Làn Linh Hoạt (Adaptive 3-Lane Workflow)

AI tự chọn Làn, báo 1 dòng (`[Làn 1/2/3]`), linh hoạt nâng/hạ theo yêu cầu người dùng hoặc phạm vi thực tế:

- **Làn 1 — Nhanh** *(CSS, chữ UI, lỗi cục bộ 1–2 file, VFX/audio nhỏ không đổi cân bằng/schema)*:
  - Tra `docs/AI_CODE_INDEX.md`, mở đúng vùng cần sửa (không nạp thừa skill/file lớn).
  - Chạy `npm run test:fast -- <test>` (nếu có) + `npm run build`. Không sửa doc nếu không đổi luật/số liệu.
- **Làn 2 — Chuẩn** *(cân bằng tướng/quái, tính năng vừa, UI panel mới, refactor module)*:
  - Chỉ mở 1–2 skill đúng chuyên môn trong `.agents/skills/`.
  - Đổi chỉ số tướng/quái → chạy `npm run docs:sync-tables` (tự đồng bộ bảng số liệu).
  - Chạy `npm run check:docs` + `npm run test:quiet` + `npm run build`.
- **Làn 3 — Đầy đủ** *(tướng mới, quái/Boss mới, chế độ chơi, save migration, kiến trúc lớn)*:
  - Phối hợp Studio theo `SKILL.md` (`game-director` → chuyên môn → `qa-tester` → `lore-and-docs`).
  - Viết test mới, chạy `npm run docs:sync-tables` + `npm run ai:index` + `npm run check:docs` + `npm run test:quiet` + `npm run build`.

## 2. Phản Biện Bắt Buộc (Mandatory Pushback)

Không đồng ý mù quáng. Nếu yêu cầu phá Core Pillars (2D side-scrolling, đọc chiêu rõ, kỹ năng tay), vượt Power Budget `B→SS`, phá luật Boss, rối VFX/UI, hỏng save cũ hay bỏ test → phản biện theo 3 ý: **(1) Điểm bất hợp lý**, **(2) Hệ quả**, **(3) 1–2 phương án thay thế**.

## 3. Bất Biến Runtime

- **Dữ liệu:** **30 tướng** (`src/data/heroes/`), **21 thực thể** Bestiary (`src/data/enemies/`: 4 thường, 12 nâng cao, 5 Boss), cân bằng tại `src/config/balanceRules.ts`.
- **Kiến trúc:** Tướng ở `src/game/heroes/<id>.ts`; hệ thống ở `src/game/features/<name>.ts`; CSS ở `src/styles/*.css`; giữ `engine.ts` gọn.
- **Chế độ & Save:** Web **desktop-only** (`M` minimap, `N` mute). Chiến Dịch **8 map / 135 ải** (**5×15** + Map 6–8, 20 ải/map), Đột Kích **3×10**, Survival, Boss Rush, Training, PvP 1v1/2v2/LAN. Xu Vàng dùng số dư `souls` theo tỷ lệ 1:1; Save v2 khóa `stickman_battle_save_v1` (+ LAN SQLite).
- **Combat & Boss:** `1m = 50px`; `attackSpeedMult > 1` nhanh hơn; `Q` cần `100` NL. Boss miễn choáng/trói/kéo cứng (→ chậm `25%`), nổ dấu ấn `bossMarkScale = 0.7`. Training Dummy không mở Bestiary. Tháp Hư Không đánh sét mỗi **`7s`** (`revivalBlocked`).
- **Checkpoint solo Map 6–8:** Trong lượt; `≤80% +20%`, `>80% giữ nguyên`; không hồi sinh. Retry snapshot, không hồi/thưởng lặp. Chi tiết: `campaignJourney.ts`.

## 4. Tiết Kiệm Token & Báo Cáo Trung Thực

- Ưu tiên `npm run verify:fast`, `npm run test:changed` / `test:fast -- <file>`, `test:quiet`; tra `docs/AI_CODE_INDEX.md` trước khi mở vùng nhỏ của `engine.ts` hay `src/styles/`.
- Báo cáo rõ bước đã kiểm chứng tự động và bước chưa thể playtest thủ công.
