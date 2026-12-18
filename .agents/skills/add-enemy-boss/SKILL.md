---
name: add-enemy-boss
description: Tích hợp chủng quái hoặc Boss mới trong Stickman Battle, từ combat đến Bestiary.
---

# Thêm quái hoặc Boss

1. Thêm `EnemyArchetype` và các `FighterState` cần thiết trong `src/game/types.ts`. Thêm hồ sơ, palette và chỉ số vào nhóm tương ứng trong `src/data/enemies/`. Đăng ký ID trong `bestiaryOrder` ở `meta.json` và thêm khung hình đòn trong `src/data/attacks/enemyAttacks.json`.
2. Tạo kỹ năng, dáng đứng/di chuyển và silhouette riêng. Đặt pose trong `src/game/rig/enemyPoses.ts`, phụ kiện trong `src/game/render/enemyVisuals.ts` và hình nhận diện trong `src/components/BestiaryOverlay.tsx`. Hồ sơ cần có gợi ý nơi gặp, chiêu, mẹo đối phó và lore.
3. Thêm hành vi vào `src/game/features/enemyAiController.ts` (tìm `tryRunEnemySpecialBehavior`, `selectEnemyMeleeAttack`). Boss dùng profile và hai pha theo thiết kế trong `enemiesAndBosses.ts`. Dùng manager hiện có cho đạn và hazard. Hiển thị telegraph trước đòn nguy hiểm và giữ quy tắc Boss ở `AGENTS.md`.
4. Kiểm tra nơi spawn theo mode trong `campaignMode.ts`, `waveSpawner.ts` và điểm gọi Expedition. Với Boss, kiểm tra vòng xoay `getBossProfileForWave` và loadout trong `gearEngine.ts`.
5. Chạy `npm run build`. Kiểm tra spawn, telegraph, kỹ năng, hai pha nếu có và Bestiary trước/sau chạm trán thật. Training Dummy không mở khóa. Cập nhật GDD, Enemy & Boss Codex và mục lore tương ứng.
