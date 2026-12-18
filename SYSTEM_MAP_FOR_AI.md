# Bản đồ mã nguồn Stickman Battle

Tra dòng liên quan khi chưa biết điểm bắt đầu. [AGENTS.md](AGENTS.md) chứa quy ước chung. Mã nguồn, dữ liệu và nơi gọi trực tiếp cho biết game đang chạy thế nào. GDD và `docs/` ghi thiết kế và đặc tả.

## Điểm vào theo công việc

| Công việc | Tìm trước | Lần tiếp khi cần |
|---|---|---|
| Chỉ số, màu, mô tả, thứ tự tướng | `src/data/heroes/` theo ID, `src/data/heroes/meta.json` | `src/data/dataRegistry.ts` → `src/game/classes.ts` |
| Sát thương, tầm, timing của đòn | Tìm ID/state trong `src/data/attacks/` và `src/game/heroes/` | `src/game/attacks.ts` để kiểm tra phần ghép bảng và ghi đè |
| Hành vi kỹ năng riêng | `src/game/heroes/` theo ID | Tìm nơi gọi controller trong `src/game/engine.ts` hoặc logic của tướng đời đầu theo tên kỹ năng |
| HUD và nút kỹ năng | `heroStatusPills.ts`, `heroSkillHints.ts` trong `src/game/features/` | `HudSnapshot` trong `src/game/types.ts`, `hudDefaults.ts`, UI desktop/mobile tương ứng |
| Quái/Boss và Bestiary | `src/data/enemies/`, `src/data/attacks/enemyAttacks.json` | `enemyAiController.ts`, `enemiesAndBosses.ts`, `bestiaryCatalog.ts` trong `src/game/features/` |
| Spawn và chế độ PvE | `campaignMode.ts`, `expeditionMode.ts`, `waveSpawner.ts` trong `src/game/features/` | Nơi gọi trong `src/game/engine.ts`, UI trong `src/components/` |
| Arena, địa hình, Style Rank | `src/game/arena.ts` cùng `stageTerrain.ts`, `terrainGenerator.ts`, `styleAndFinisher.ts` trong `src/game/features/` | `StageTerrainManager`, `StyleAndFinisherManager` |
| Trang bị, Ngọc, gacha, save | `gearCatalog.ts`, `heroTierSystem.ts`, `heroProgression.ts`, `relicsAndSave.ts` trong `src/game/features/` | `gearEngine.ts`, `ShopGachaOverlay.tsx`, `ArmoryOverlay.tsx` |
| Giao diện và điều khiển | `src/components/` theo tên, nhãn hoặc CSS selector | `src/App.tsx`, `src/index.css`, `src/hooks/useGsapOverlayEntrance.ts` |
| Rig, VFX, audio, Spine | `src/game/rig/`, `src/game/render/`, `src/game/vfx.ts`, `src/game/audio.ts` | `rig.ts`, `fighterRenderer.ts`, `heroRenderOptions.ts`, `src/data/spineManifest.json` và `public/audio/README.md` theo phần việc |
| Hiệu năng và LAN PvP | `frameTiming.ts`, `localPvpClient.ts`, `localPvpSync.ts` trong `src/game/features/` | `pvpHeroBridge.ts`, `localPvpVfx.ts`, `server/pvpRelayPlugin.mjs` |

## Tài liệu theo chủ đề

- Thiết kế, bộ kỹ năng, luật chơi → [GDD](GAME_DESIGN_DOC.md).
- Chỉ số tướng, cơ chế riêng → [Hero Roster](docs/HERO_ROSTER_REFERENCE.md).
- Quái, Boss, Bestiary → [Enemy & Boss Codex](docs/ENEMY_AND_BOSS_CODEX.md).
- Combat, địa hình, tiến trình, save → [Architecture Spec](docs/GAME_ARCHITECTURE_SPEC.md).
- Thế giới, phe phái, tiểu sử → [Lore](docs/LORE_AND_WORLD.md).

## Tìm theo từ khóa

```powershell
rg -n -i -m 5 'kensei' src/data/heroes src/game/heroes
rg -n -m 5 'virtualSkillR' src/App.tsx src/components src/game/engine.ts
rg -n -C 3 -m 2 'attackSpeedMult' src/game/engine.ts
rg -n '^#{2,4} .*KENSEI' GAME_DESIGN_DOC.md
```

Dùng kết quả để mở đúng mục dữ liệu hoặc thân hàm. Khi sửa kiểu, điểm lưu hoặc API dùng chung, tìm thêm nơi đọc và nơi ghi để kiểm tra ảnh hưởng.

## Chat với AI ngoài repo

Gửi mục tiêu, ID/triệu chứng và đoạn hiện tại của file liên quan. Với lỗi build, gửi lệnh đã chạy cùng mã lỗi, dòng và thông báo. Có thể đính kèm một dòng trong bảng nếu cần chỉ đường.

> Trong Stickman Battle (React, TypeScript, PixiJS v8), hãy sửa [mục tiêu] theo [tiêu chí]. Mình gửi [đường dẫn] và đoạn hiện tại. Trả bản vá có đoạn cũ làm mốc hoặc unified diff. Nếu thiếu hợp đồng, yêu cầu đúng kiểu dữ liệu, hàm hoặc đoạn gọi cần xem.

Áp dụng bản vá rồi chạy `npm run build`. Với thay đổi gameplay, kiểm tra thêm kịch bản bị ảnh hưởng trong game.
