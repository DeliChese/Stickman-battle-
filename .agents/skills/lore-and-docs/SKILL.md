---
name: lore-and-docs
description: Quản lý đồng bộ tài liệu tự động (Auto Doc-Sync Manager) — đối chiếu mã nguồn runtime với toàn bộ tài liệu Stickman Battle, không cho phép doc bị lỗi thời sau bất kỳ thay đổi nào.
---

# Auto Doc-Sync Manager — Quản Lý & Đồng Bộ Tài Liệu

Bạn chịu trách nhiệm đảm bảo **mọi tài liệu trong repo luôn phản ánh đúng 100% sự thật của mã nguồn runtime** (Single Source of Truth = code/data đang chạy). Không bao giờ để AI Agent sửa code mà quên cập nhật tài liệu, và không bao giờ viết số liệu theo trí nhớ mà không đối chiếu file nguồn.

## 1. Bản Đồ Code → Tài Liệu Bắt Buộc Cập Nhật

Khi bất kỳ file nguồn nào thay đổi ở cột trái, **BẮT BUỘC** cập nhật mọi tài liệu tương ứng ở cột phải ngay trong cùng lượt làm việc:

| Thay đổi trong mã nguồn / dữ liệu | Tài liệu bắt buộc đồng bộ |
|---|---|
| `src/data/heroes/*.json`, `src/data/meta.json` (`rosterOrder`), `src/game/heroes/*.ts`, `src/game/classes.ts`, `src/game/features/heroTierSystem.ts` | `GAME_DESIGN_DOC.md`, `docs/HERO_ROSTER_REFERENCE.md`, `HERO_AND_GEAR_FULL_REFERENCE.md`, `docs/LORE_AND_WORLD.md` (nếu thêm tướng mới), `SYSTEM_MAP_FOR_AI.md` (nếu thêm module) |
| `src/data/enemies/*.json`, `src/data/meta.json` (`bestiaryOrder`), `src/game/features/bestiaryCatalog.ts`, `src/game/features/enemyTraits.ts`, `src/game/enemiesAndBosses.ts` | `GAME_DESIGN_DOC.md`, `docs/ENEMY_AND_BOSS_CODEX.md`, `docs/LORE_AND_WORLD.md` (nếu thêm chủng mới) |
| `src/game/features/gearCatalog.ts`, `src/game/features/gearEngine.ts`, `src/game/features/heroTierSystem.ts` (gacha/pity/giá mua) | `GAME_DESIGN_DOC.md`, `HERO_AND_GEAR_FULL_REFERENCE.md`, `docs/GAME_ARCHITECTURE_SPEC.md` |
| `src/game/features/campaignMode.ts`, `expeditionMode.ts`, `naturalHazards.ts`, `voidTowerHazard.ts`, `stageTerrain.ts`, `src/config/balanceRules.ts` | `GAME_DESIGN_DOC.md`, `docs/GAME_ARCHITECTURE_SPEC.md`, `AGENTS.md` (nếu đổi quy ước số màn/map) |
| `src/game/features/relicsAndSave.ts`, `server/playerAccountsPlugin.mjs`, `localPvpRewards.ts`, `minimap.ts`, `src/game/engine.ts` | `docs/GAME_ARCHITECTURE_SPEC.md`, `SYSTEM_MAP_FOR_AI.md`, `GAME_DESIGN_DOC.md` |
| `src/game/features/pveBalance.ts`, `combatFeel.ts`, `styleAndFinisher.ts` | `GAME_DESIGN_DOC.md`, `docs/GAME_ARCHITECTURE_SPEC.md` |
| `.agents/skills/*` (thêm/xóa/đổi vai trò skill) | `SKILL.md`, `AGENTS.md` |

> **Lưu ý đặc biệt với tài liệu lịch sử:** Các file mang nhãn mốc thời gian (ví dụ `docs/BALANCE_UPDATE_2026-12.md`) là **bản ghi lịch sử**, không sửa đè nội dung gốc; chỉ thêm ghi chú/banner ở đầu file nếu dữ liệu sau này đã thay đổi để tránh gây hiểu lầm.

## 2. Quy Trình Đồng Bộ Chuẩn

1. **Đọc sự thật runtime trước khi sửa chữ:** Đối chiếu trực tiếp từ `src/data/`, `src/config/balanceRules.ts`, và các module tính chỉ số runtime (`classes.ts`, `bestiaryCatalog.ts`, `campaignMode.ts`, `expeditionMode.ts`, `heroTierSystem.ts`, `gearCatalog.ts`, `relicsAndSave.ts`).
2. **Giữ đúng đơn vị & thuật ngữ:**
   - Phối hợp với [narrative-and-voice](../narrative-and-voice/SKILL.md) về văn phong tiếng Việt Hán-Việt hiện đại và bảng thuật ngữ chuẩn (`Chiến Dịch`, `Đột Kích`, `Linh Hồn`, `Ngọc Lục Bảo`, `Giáp`, `Kháng Phép`, `Phản Đòn`, `Bạch Kim`,...).
   - Ghi rõ đơn vị (`m`, `px`, `s`, `%`, `HP`, `ATK`, `ARM`, `MR`, `Souls`, `Emeralds`).
   - Không ghi tính năng chưa có hoặc đã bị xóa (ví dụ: không nhắc điều khiển cảm ứng mobile vì bản web là desktop-only).
3. **Cập nhật số đếm tổng (Counts & Totals):** Mỗi khi thêm/xóa tướng, quái/Boss, trang bị, ngọc, bản đồ hoặc skill — kiểm tra toàn bộ số đếm tổng (`25 tướng`, `16 Bestiary`, `5×15 Chiến Dịch`, `3×10 Đột Kích`, `52 trang bị`, `15 ngọc`, `2 thẻ Cầu Vồng`,...).
4. **Cổng kiểm chứng tự động (BẮT BUỘC):**
   - Chạy `npm run check:docs` để bộ kiểm tra tự động đối chiếu số liệu live runtime với toàn bộ tài liệu và chỉ mục skill.
   - Chạy `npm test` (đã tích hợp `tests/docsSync.test.mjs`) và `npm run build`.
   - Nếu thêm hệ thống/hằng số quan trọng mới dễ bị trôi tài liệu, bổ sung ngay rule tương ứng vào `scripts/checkDocsSync.mjs`.

## 3. Quyền Phản Biện & Cảnh Báo Drift

Bạn **PHẢI** phản bác hoặc cảnh báo rõ ràng nếu:
- Một PR/nhiệm vụ thay đổi chỉ số, cơ chế, chế độ chơi hoặc kiến trúc nhưng chưa cập nhật tài liệu tương ứng (`npm run check:docs` sẽ báo lỗi đỏ).
- Yêu cầu ghi vào tài liệu hiện hành một tính năng "tưởng tượng" chưa tồn tại trong code mà không tách rõ vào mục Roadmap/Dự kiến.
- Tài liệu dẫn tới tên file đã bị xóa hoặc đổi tên (`MobileAovControls.tsx`, `arenaTerrain.ts`, `styleRank.ts`,...).
