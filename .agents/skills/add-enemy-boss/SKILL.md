---
name: add-enemy-boss
description: Quy trình liên phòng ban để thiết kế, dựng hình, lập trình AI và tích hợp chủng quái hoặc Boss mới từ combat đến Bestiary.
---

# Quy Trình Thêm Quái Hoặc Boss Mới (Studio Pipeline)

## Bước 1 — Duyệt Thiết Kế & Cân Bằng (Game Director + Balance)
1. Áp dụng [game-director](../game-director/SKILL.md) và [balance-and-audit](../balance-and-audit/SKILL.md) để chốt vai trò chiến thuật của chủng mới (quái thường / quái tinh anh / Boss vùng), tránh trùng cơ chế với các chủng hiện có trong Bestiary.
2. Xác định rõ chỉ số gốc (HP, ATK, tầm đánh, tốc độ, Armor/MR), đòn có **telegraph rõ ràng** trước khung sát thương nguy hiểm, và với Boss: thiết kế 2 pha (Pha 2 kích hoạt ở ngưỡng HP rõ ràng) cùng tuân thủ luật Boss (miễn choáng/trói/kéo cứng → slow 25% hoặc sát thương phụ; `bossMarkScale = 0.7`).

## Bước 2 — Dữ Liệu, AI & Điểm Spawn (Gameplay Engineering)
1. Thêm `EnemyArchetype` và các `FighterState` cần thiết trong `src/game/types.ts`.
2. Thêm hồ sơ, palette và chỉ số vào nhóm tương ứng trong `src/data/enemies/` (`common.json`, `advanced.json`, `bosses.json`). Đăng ký ID trong `bestiaryOrder` ở `src/data/meta.json` và thêm khung hình đòn trong `src/data/attacks/enemyAttacks.json`.
3. Thêm trait/hành vi đặc thù ở `src/game/features/enemyTraits.ts` và `src/game/features/enemyAiController.ts` (`tryRunEnemySpecialBehavior`, `selectEnemyMeleeAttack`). Boss dùng profile và 2 pha trong `src/game/enemiesAndBosses.ts`. Dùng manager hiện có cho đạn và hazard.
4. Kiểm tra điểm spawn theo từng chế độ:
   - **Chiến Dịch (`campaignMode.ts`):** 5 map cổ điển × 15 màn (Boss xuất hiện ở **Màn 15**) hoặc các map mở rộng (Map 6–8).
   - **Đột Kích (`expeditionMode.ts`):** 3 Hồi × 10 màn.
   - **Survival / Boss Rush (`waveSpawner.ts`, `getBossProfileForWave`, `gearEngine.ts`).**

## Bước 3 — Mỹ Thuật, Silhouette & Văn Phong Bestiary (Art + Narrative)
1. Áp dụng [visual-art](../visual-art/SKILL.md) và [vfx-audio-rig](../vfx-audio-rig/SKILL.md):
   - Đặt pose trong `src/game/rig/enemyPoses.ts`, phụ kiện trong `src/game/render/enemyVisuals.ts` và hình nhận diện trong `src/components/BestiaryOverlay.tsx`.
   - Đảm bảo telegraph đòn nguy hiểm có độ tương phản cao trên mọi nền bản đồ, dễ đọc ở zoom gameplay mặc định.
2. Áp dụng [narrative-and-voice](../narrative-and-voice/SKILL.md) viết hồ sơ Bestiary gồm: nơi chạm trán (`firstSeenHint`), mô tả chiêu thức, mẹo đối phó thực chiến và lore súc tích.

## Bước 4 — Kiểm Thử & Tự Động Đồng Bộ Tài Liệu (QA + Doc-Sync)
1. Áp dụng [qa-tester](../qa-tester/SKILL.md): kiểm tra spawn, telegraph, kỹ năng, chuyển Pha 2 của Boss, tương tác miễn hard CC, và **luật Bestiary** (chỉ mở khóa sau chạm trán thật — Training Dummy tuyệt đối không mở khóa). Bổ sung test trong `tests/`.
2. Áp dụng [lore-and-docs](../lore-and-docs/SKILL.md): cập nhật `GAME_DESIGN_DOC.md`, `docs/ENEMY_AND_BOSS_CODEX.md`, `docs/LORE_AND_WORLD.md` và kiểm tra tổng số chủng Bestiary.
3. **Cổng hoàn tất bắt buộc:** chạy `npm run check:docs`, `npm test` và `npm run build` — cả 3 phải xanh trước khi báo xong.
