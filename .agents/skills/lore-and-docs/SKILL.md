---
name: lore-and-docs
description: Quy trình duy trì tài liệu đặc tả game, bảng chỉ số tướng, bách khoa kẻ địch và cốt truyện (docs/ + GAME_DESIGN_DOC.md + AGENTS.md) luôn khớp 100% với mã nguồn.
---

# Skill: Đồng Bộ Tài Liệu, Chỉ Số & Cốt Truyện (`lore-and-docs`)

Dùng skill này sau mỗi đợt cập nhật lớn (thêm tướng, thêm quái/Boss, rework chỉ số, thêm chế độ chơi hoặc thay đổi kiến trúc) để các phiên làm việc sau luôn có ngữ cảnh chính xác tuyệt đối.

## Bản Đồ Bộ Tài Liệu Chuẩn Của Dự Án

| File | Vai Trò & Nguồn Sự Thật Đối Chiếu |
| :--- | :--- |
| `AGENTS.md` | Quy ước kỹ thuật, bản đồ file nóng và danh mục Skills của repo. |
| `GAME_DESIGN_DOC.md` | Tổng quan GDD, tầm nhìn thiết kế và lịch sử cập nhật gameplay. |
| `docs/LORE_AND_WORLD.md` | Cốt truyện *Kỷ Nguyên Nhật Thực*, 5 vùng đất, phe phái anh hùng & quân đoàn địch. |
| `docs/HERO_ROSTER_REFERENCE.md` | Bảng chỉ số gốc + cơ chế 17+ tướng (đối chiếu trực tiếp `src/game/classes.ts`). |
| `docs/ENEMY_AND_BOSS_CODEX.md` | Bảng chỉ số + chiêu thức + Rig/VFX của toàn bộ quái & Boss (đối chiếu `bestiaryCatalog.ts` & `enemiesAndBosses.ts`). |
| `docs/GAME_ARCHITECTURE_SPEC.md` | Đặc tả kiến trúc engine, công thức combat, địa hình, Style Rank, chế độ chơi & Save Schema. |

## Quy Trình Cập Nhật Nhanh (4 Bước)
1. **Đọc mã nguồn nguồn chân lý trước khi sửa doc:** Luôn đối chiếu trực tiếp từ `classes.ts`, `bestiaryCatalog.ts`, `campaignMode.ts` hoặc `relicsAndSave.ts` — tuyệt đối không ghi con số phỏng đoán.
2. **Cập nhật đúng file chuyên trách:**
   - Sửa/thêm Tướng → `docs/HERO_ROSTER_REFERENCE.md` + `docs/LORE_AND_WORLD.md` + `GAME_DESIGN_DOC.md`.
   - Sửa/thêm Quái/Boss → `docs/ENEMY_AND_BOSS_CODEX.md` + `docs/LORE_AND_WORLD.md` + `GAME_DESIGN_DOC.md`.
   - Sửa cơ chế lõi / UI / Save → `docs/GAME_ARCHITECTURE_SPEC.md` + `AGENTS.md`.
3. **Giữ văn phong tiếng Việt sắc nét:** Hán-Việt hiện đại, dùng bảng Markdown dễ quét mắt, luôn ghi rõ đơn vị (`px`, `m`, `s`, `%`).
4. **Kiểm tra chéo số lượng:** Đảm bảo tổng số Tướng, số Quái, số Boss, số Map và danh sách Skills khớp nhau ở tất cả các file.
