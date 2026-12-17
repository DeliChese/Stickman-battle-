# STICKMAN BATTLE (V2) — BẢN ĐỒ HỆ THỐNG & CẨM NANG CODE TỪNG FILE LẺ VỚI AI NGOÀI

> **Phiên bản kiến trúc:** **V2 (JSON Data-Driven + PixiJS v8 WebGPU/WebGL + Spine 2D + 2-Bone IK + GSAP + React 19)**
> **Quy mô hiện tại:** 17 Anh Hùng (Hạng `C → SS`; khởi đầu mở khóa `Kazetsu (C)`, mua trực tiếp `B → S` và quay Gacha tỷ lệ chuẩn cho `S+`/`SS`), 13 Thực thể Sổ Tay Kẻ Địch (8 Quái + 5 Boss), 5 Bản Đồ đa tầng tương tác, 6 Chế Độ Chơi (Campaign 5×10, Expedition Roguelike 3×10, Survival, Boss Rush, LAN PvP Realtime, Training), Style Rank `D → SSS` & Kết Liễu Điện Ảnh, Kho Đồ/Ngọc/Gacha & Chiêu Mộ Tướng.
>
> **Cách dùng cho bạn (Non-Tech Builder) ở MỌI cuộc "chat lẻ" với AI ngoài (ChatGPT, Claude, Gemini, DeepSeek, Grok...):**
> 1. **Kéo thả file `SYSTEM_MAP_FOR_AI.md` này** vào đầu cuộc chat mới.
> 2. Kéo thả thêm **1–2 file nhỏ cần sửa** (tra ở **Phần F — Thực đơn 10 kịch bản**).
> 3. Copy đúng **Mẫu Prompt Khóa Chặt AI** ở **Phần G** dán vào chat.
> 4. Dán code kết quả vào VS Code và gõ `npm run build` trong Terminal để kiểm chứng 100% khớp nối.

---

## PHẦN A — 8 LUẬT BẤT KHẢ XÂM PHẠM DÀNH CHO AI NGOÀI (EXTERNAL AI MUST READ)

*(AI ngoài khi đọc file này BẮT BUỘC tuân thủ tuyệt đối 8 luật dưới đây. Vi phạm 1 điều sẽ làm lỗi biên dịch TypeScript hoặc hỏng kiến trúc dự án)*

### 1. Kiến trúc 3 tầng tách biệt (JSON Data → PixiJS Game Core → React Shell)
1. **Tầng Dữ Liệu Tĩnh JSON (`src/data/**/*.json` + `src/data/dataRegistry.ts`):**
   - Toàn bộ chỉ số/mô tả của **17 Tướng**, khung hình **Đòn Đánh (`AttackSpec`)**, và **13 Quái/Boss (`BestiaryEntry`)** được nạp từ các file `.json` nhỏ gọn qua `src/data/dataRegistry.ts`.
   - Trong file `.json`, màu sắc viết dưới dạng chuỗi hex (`"#38bdf8"` hoặc `"0x38bdf8"`), hàm `parseHexColor` trong `dataRegistry.ts` sẽ tự động đổi sang số nguyên `0x38bdf8` cho PixiJS.
   - Các file `src/game/classes.ts`, `src/game/attacks.ts`, `src/game/features/bestiaryCatalog.ts` chỉ là lớp vỏ mỏng re-export từ `dataRegistry.ts` — **KHÔNG nhồi dữ liệu cứng vào các file `.ts` vỏ bọc này!**
2. **Tầng Game Core (`src/game/**`):**
   - Chạy vòng lặp 60 FPS bằng **PixiJS v8** (ưu tiên WebGPU, tự fallback WebGL qua `pixiBootstrap.ts`), hỗ trợ cả **Procedural Vector Stickman + 2-Bone IK (`ikSolver.ts`)** lẫn **Spine 2D (`@esotericsoftware/spine-pixi-v8` qua `spineAdapter.ts`)**.
   - **KHÔNG** chứa JSX/React. Phát trạng thái ra UI duy nhất qua `HudSnapshot` (`onHudUpdate(snapshot)`).
3. **Tầng Giao Diện React (`src/App.tsx`, `src/components/**`, `src/hooks/**`):**
   - CHỈ đọc dữ liệu từ `hud: HudSnapshot` và gọi các hàm `public` của `engineRef.current` (`StickmanGameEngine`). **CẤM** truy cập biến `private` bên trong `engine.ts`.

### 2. Luật Phân Vùng File Đỏ / Vàng / Xanh (Quy định cách AI xuất code)
- 🔴 **VÙNG ĐỎ — TUYỆT ĐỐI CẤM XUẤT LẠI CẢ FILE (File cực lớn, xuất full sẽ bị cắt cụt và làm mất tính năng cũ):**
  - `src/game/engine.ts` (~534 KB, ~13.300 dòng — Trạm điều phối trung tâm)
  - `src/index.css` (~177 KB — Toàn bộ CSS)
  - `src/App.tsx` (~111 KB, ~2.600 dòng — Khung giao diện tổng & Router)
  - `src/game/audio.ts` (~84 KB — Hybrid Audio Engine)
  - `src/game/rig.ts` (~80 KB — Khung xương cốt lõi)
  - `src/game/features/duelAi.ts` (~73 KB — AI đấu tướng đời đầu)
  - 👉 **Với file Vùng Đỏ:** AI CHỈ ĐƯỢC xuất **Bản Vá Tìm & Thay Thế** (`🔍 TÌM ĐOẠN CODE CŨ CHÍNH XÁC` → `✅ THAY BẰNG ĐOẠN CODE MỚI`), có 3–5 dòng neo trên/dưới để bấm `Ctrl + F` trong VS Code chỉ ra đúng 1 vị trí duy nhất.
- 🟡 **VÙNG VÀNG — File Trung Bình (40–61 KB — Cũng ưu tiên Bản Vá Tìm & Thay Thế):**
  - `src/game/fighterRenderer.ts` (~61 KB), `src/components/ArmoryOverlay.tsx` (~60 KB), `GAME_DESIGN_DOC.md` (~61 KB), `src/game/vfx.ts` (~58 KB), `src/data/attacks/coreHeroes.json` (~48 KB), `src/game/features/stageTerrain.ts` (~43 KB), `src/components/ShopGachaOverlay.tsx` (~42 KB), `src/game/heroes/zhiming.ts` (~40 KB).
- 🟢 **VÙNG XANH — File Nhỏ & Độc Lập (< 40 KB — Sửa/tạo thoải mái từng file lẻ):**
  - Toàn bộ `src/data/heroes/*.json`, `src/data/enemies/*.json`, `src/data/attacks/{wave1Heroes,wave2Heroes,enemyAttacks}.json`, `src/data/dataRegistry.ts`, `src/game/types.ts`, `src/game/engineTypes.ts`, `src/game/heroes/*` (trừ `zhiming.ts` sát ngưỡng 40KB vẫn xuất full được nếu đủ token), `src/game/features/*` (trừ `duelAi.ts`, `stageTerrain.ts`), `src/game/rig/*`, `src/game/render/*`, `src/components/*` (trừ `ArmoryOverlay`, `ShopGachaOverlay`).
  - 👉 **Với file Vùng Xanh:** Khi tạo mới hoặc cập nhật, xuất **FULL 100% NỘI DUNG FILE**. **CẤM TUYỆT ĐỐI** viết tắt `// ... giữ nguyên code cũ ...` hay `// ... existing code ...`.

### 3. Cảnh báo Đường dẫn File Thật Trên Ổ Cứng (Tránh AI import sai tên!)
> ⚠️ Một số tài liệu thiết kế cũ gọi tắt tên hệ thống khác với tên file thật trên ổ cứng. Khi viết lệnh `import`, AI **BẮT BUỘC** dùng đúng tên file thật sau đây:
> - Địa hình đa tầng & cột trụ/thùng nổ: **`src/game/features/stageTerrain.ts`** (`StageTerrainManager`) — *KHÔNG PHẢI `arenaTerrain.ts`!*
> - Hạng Style D→SSS & Kết liễu điện ảnh: **`src/game/features/styleAndFinisher.ts`** (`StyleAndFinisherManager`) — *KHÔNG PHẢI `styleRank.ts`!*
> - Phẩm chất tướng C→SS & Gacha tướng: **`src/game/features/heroTierSystem.ts`**
> - Chuyển động Camera/Cinematic GSAP: **`src/game/features/gsapMotion.ts`** (`CinematicMotionController`)

### 4. Công thức Toán học, Vật lý & Combat bắt buộc
- **Đơn vị không gian:** `1 mét = 50 px` (`PIXELS_PER_METER = 50`). Sàn đấu chuẩn rộng `100m = 5000px` (`ARENA_CENTER_X = 2500`). Trục `Y` hướng xuống (`GRAVITY = 1720`, `JUMP_VELOCITY = -690`). Hướng mặt `facing: 1 | -1`.
- **Tốc độ đánh (`attackSpeedMult`):** Giá trị **`> 1` nghĩa là ĐÁNH NHANH HƠN** (`stateDuration = spec.duration / attackSpeedMult`). Cấm nhân ngược!
- **Giáp & Giảm sát thương:** `effectiveArmor = Math.max(0, armor * (1 - armorPenPct))`; `reduction = effectiveArmor / (effectiveArmor + 100)`.
- **Năng lượng & Chiêu Cuối (`Q`):** `maxEnergy = 100`. Dùng `Q` cần đủ `100` năng lượng và `skillQCooldown <= 0`. Mặc định `baseSkillECooldown = 4.5s`, `baseSkillQCooldown = 8.0s`, `baseDodgeCooldown = 0.78s`.
- **Giới hạn Trang bị:** 4 ô Đồ (`weapon`, `armor`, `mobility`, `core`) + 3 ô Ngọc (`crimson`, `azure`, `amber`). Tối đa **1 món Thần Thoại (`mythic`)** trong cùng một bộ `HeroLoadout`.

### 5. Quy tắc Roster, Boss PvE & Sổ Tay Kẻ Địch (`Bestiary`)
- **Zero-Reskin:** Điều khiển 1 nhân vật thuộc 6 role (`fighter`, `assassin`, `marksman`, `mage`, `summoner`, `hybrid` — không có thuần tank/support). Mỗi tướng, quái, Boss bắt buộc có silhouette riêng, hoạt ảnh rig riêng, kỹ năng riêng. Tối đa **1 phím phụ** (`R` hoặc `F`) ngoài bộ phím chuẩn, và phải nối với nút cảm ứng Mobile (`virtualSkillR` / `virtualSkillF`).
- **Quy tắc Boss PvE:** Boss (`isBoss === true`) **MIỄN** choáng cứng / trói cứng / kéo hút cưỡng bức (tự động chuyển thành **Làm chậm 25%** hoặc sát thương phụ). Sát thương nổ từ dấu ấn / cộng dồn trên Boss nhân `bossMarkScale = 0.7`.
- **Quy tắc Bestiary:** Mọi quái/Boss trong Sổ Tay (`BestiaryOverlay`) phải khóa tuyệt đối (`???`) nếu chưa từng chạm trán trong trận chiến thực tế (đánh Bù nhìn `Training Dummy` không được mở khóa).

### 6. Quy tắc Cú pháp PixiJS v8 (`^8.6.6`)
- **CHỈ DÙNG cú pháp `Graphics` mới của PixiJS v8:**
  - `gfx.circle(x, y, r).fill({ color: 0xff2a4b, alpha: 0.85 });`
  - `gfx.moveTo(x1, y1).lineTo(x2, y2).stroke({ width: 3, color: 0xffffff, alpha: 0.9, cap: 'round' });`
  - `gfx.poly(points).fill({ color: 0x0b0e14, alpha: 0.95 });`
- **CẤM DÙNG cú pháp PixiJS v7 cũ:** `beginFill`, `endFill`, `lineStyle`, `drawCircle`, `drawPolygon`.

---

## PHẦN B — SƠ ĐỒ LUỒNG DỮ LIỆU KIẾN TRÚC V2

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ 1. TẦNG DỮ LIỆU JSON & HỢP ĐỒNG TYPE (Nhỏ gọn, dễ sửa nhất cho Chat lẻ)         │
│  • src/data/heroes/{fighters,assassins,marksmen,mages,summoners,hybrids,meta}.json│
│  • src/data/attacks/{coreHeroes,wave1Heroes,wave2Heroes,enemyAttacks}.json      │
│  • src/data/enemies/{commonEnemies,advancedEnemies,bosses,meta}.json            │
│  • src/data/spineManifest.json  ──►  src/data/dataRegistry.ts (Hydrate & Export)│
│  • src/game/types.ts ◄─► gearTypes.ts / localPvpTypes.ts / engineTypes.ts       │
│         │                                                                       │
│         ▼                                                                       │
│  • src/game/features/hudDefaults.ts (INITIAL_HUD khớp 1:1 với HudSnapshot)      │
└─────────┬───────────────────────────────────────────────────────┬───────────────┘
          │                                                       │
          ▼                                                       ▼
┌────────────────────────────────────────┐    ┌───────────────────────────────────┐
│ 2. TẦNG GAME CORE (PixiJS v8 + Spine)  │    │ 3. TẦNG GIAO DIỆN REACT (UI/HUD)  │
│                                        │    │                                   │
│ src/game/engine.ts (NHẠC TRƯỞNG 60FPS) │───►│ src/App.tsx (Lobby, HUD, Router)  │
│  ├── render/pixiBootstrap & spineAdapter│Hud │  ├── BattleHubOverlay (#/battle)  │
│  ├── rig.ts + ikSolver + enemyPoses    │Snap│  ├── CampaignMapPage (#/battle/..)│
│  ├── fighterRenderer + enemyVisuals    │shot│  ├── ExpeditionOverlay (3×5 Node) │
│  ├── heroes/*.ts (14 module tướng)     │    │  ├── BestiaryOverlay (Sổ tay [B]) │
│  ├── features/stageTerrain (Đa tầng)   │◄───│  ├── StyleRankHud (Hạng D→SSS)    │
│  ├── features/styleAndFinisher (D→SSS) │Gọi │  ├── ArmoryOverlay (Kho đồ 2 cột) │
│  ├── features/campaignMode & expedition│hàm │  ├── ShopGachaOverlay + HeroReveal│
│  ├── features/enemiesAndBosses + Ai    │pub │  ├── ChindRevealCinematic2D       │
│  ├── features/heroTierSystem & gear*   │    │  ├── PvpLocalModal & MatchGear*   │
│  └── features/duelAi* & localPvp*      │    │  └── MobileAovControls & Lobby    │
└────────────────────────────────────────┘    └───────────────────────────────────┘
```

---

## PHẦN C — BẢN ĐỒ CHI TIẾT TOÀN BỘ MÃ NGUỒN (THEO TỪNG NHÓM CHỨC NĂNG)

### 1. Nhóm Dữ Liệu Tĩnh JSON & Bộ Nạp (`src/data/**` — Nơi chỉnh số liệu an toàn nhất!)
| Đường dẫn file | Vùng | Vai trò chính xác |
|---|---|---|
| `src/data/dataRegistry.ts` | 🟢 6 KB | Trung tâm nạp toàn bộ file JSON bên dưới, chuyển mã màu hex sang số nguyên PixiJS và xuất dữ liệu chuẩn kiểu TypeScript. |
| `src/data/heroes/fighters.json` | 🟢 6.5 KB | Chỉ số, mô tả chiêu, độ khó ★, Tier & bảng màu của các tướng **Đấu Sĩ (`fighter`)**. |
| `src/data/heroes/assassins.json` | 🟢 11 KB | Dữ liệu các tướng **Sát Thủ (`assassin`)**. |
| `src/data/heroes/marksmen.json` | 🟢 4.4 KB | Dữ liệu các tướng **Xạ Thủ (`marksman`)**. |
| `src/data/heroes/mages.json` | 🟢 6.5 KB | Dữ liệu các tướng **Pháp Sư (`mage`)**. |
| `src/data/heroes/summoners.json` | 🟢 4.3 KB | Dữ liệu các tướng **Triệu Hồi Sư (`summoner`)**. |
| `src/data/heroes/hybrids.json` | 🟢 4.5 KB | Dữ liệu các tướng **Song Hệ (`hybrid`)**. |
| `src/data/heroes/meta.json` | 🟢 2.5 KB | Thứ tự danh sách tướng (`rosterOrder`), bộ lọc hệ (`roleFilters`) và danh mục 6 chế độ chơi (`gameModes`, đã bỏ 1v1 Duel). |
| `src/data/attacks/coreHeroes.json` | 🟡 48 KB | Thông số khung hình đòn đánh (`AttackSpec`) của nhóm tướng gốc (Ronin, Alkone, Denrai, ChinD, Aether, Kazetsu, G-Nyx, Juraen, Mujinkafu). |
| `src/data/attacks/wave1Heroes.json` | 🟢 11.5 KB | `AttackSpec` của nhóm tướng Wave 1 (Takayo, Oceanor, Huyiyang). |
| `src/data/attacks/wave2Heroes.json` | 🟢 22 KB | `AttackSpec` của nhóm tướng Wave 2 (Kensei, Chronos, Nagozae, ZhiMing, TFuneon). |
| `src/data/attacks/enemyAttacks.json` | 🟢 6.6 KB | `AttackSpec` đòn thường (`base`) và kỹ năng riêng (`skills`) của toàn bộ Quái & Boss. |
| `src/data/enemies/commonEnemies.json` | 🟢 6 KB | Hồ sơ Bestiary, chỉ số, kỹ năng, mẹo khắc chế & cốt truyện 4 chủng quái thường (`striker`, `shield`, `ranger`, `assassin`). |
| `src/data/enemies/advancedEnemies.json` | 🟢 6 KB | Hồ sơ 4 chủng quái tinh anh (`berserker`, `cryomancer`, `chrono_warden`, `necro_summoner`). |
| `src/data/enemies/bosses.json` | 🟢 8.6 KB | Hồ sơ 5 Boss (`boss_kurogane`, `boss_vexa`, `boss_raiden`, `boss_ignis`, `boss_eclipse`). |
| `src/data/enemies/meta.json` | 🟢 0.3 KB | Thứ tự hiển thị 13 thực thể trong Sổ Tay Kẻ Địch (`bestiaryOrder`). |
| `src/data/spineManifest.json` | 🟢 0.1 KB | Khai báo đường dẫn file Spine 2D (`.json`/`.skel` + `.atlas`) cho nhân vật sử dụng hoạt ảnh Spine. |

### 2. Nhóm Hợp Đồng Kiểu Dữ Liệu & Lớp Vỏ Re-export (`src/game/*.ts`)
| Đường dẫn file | Vùng | Vai trò & Lưu ý khớp nối |
|---|---|---|
| `src/game/types.ts` | 🟢 17 KB | Toàn bộ kiểu dữ liệu lõi: `CharacterId`, `HeroRole`, `HeroTier`, `GameMode` (7 mode), `ArenaThemeId` (5 map), `StyleRankGrade`, `ArenaModifierId`, `ExpeditionNodeView`, `CampaignProgressData`, `EnemyArchetype` (14 loại), `RelicId`, `WeaponStyle`, `FighterState`, `CharacterDefinition`, `HeroStatusPill`, `SkillHintSnapshot`, `HudSnapshot` (sạch 100%, không còn field phẳng theo từng tướng). |
| `src/game/features/hudDefaults.ts` | 🟢 3.5 KB | Chứa `INITIAL_HUD: HudSnapshot` (gồm `statusPills: []` và `skillHint` mặc định). **Luật sắt:** Mọi field chung thêm vào `HudSnapshot` trong `types.ts` PHẢI có giá trị mặc định tại đây; dữ liệu HUD riêng của tướng chỉ thêm qua `statusPills` / `skillHint` chứ **KHÔNG** thêm field phẳng mới vào `HudSnapshot`! |
| `src/game/features/heroStatusPills.ts` | 🟢 16 KB | Bộ sinh `HeroStatusPill[]` đa hình cho toàn bộ 17 tướng (gọi từ `emitHud` trong `engine.ts`). Thêm pill trạng thái tướng mới chỉ cần bổ sung tại đây. |
| `src/game/features/heroSkillHints.ts` | 🟢 14 KB | Bộ sinh `SkillHintSnapshot` đa hình cho toàn bộ 17 tướng (nhãn/highlight nút LMB, SHIFT, E, Q, nút phụ R/F, widget đạn/đồng xu, và cấu hình Mobile AOV). |
| `src/game/engineTypes.ts` | 🟢 6.3 KB | Hằng số vật lý (`GRAVITY`, `JUMP_VELOCITY`, `ARENA_CENTER_X`), interface thực thể `Fighter` và các đạn cơ bản. |
| `src/game/features/gearTypes.ts` | 🟢 5.8 KB | Kiểu dữ liệu Trang bị, Ngọc, Độ hiếm (`common` → `mythic`), Kho đồ, Pity Gacha & Shop. |
| `src/game/features/localPvpTypes.ts` | 🟢 5.4 KB | Kiểu dữ liệu phòng đấu LAN/Local PvP, Blind Pick & gói tin đồng bộ trận đấu. |
| `src/game/classes.ts` | 🟢 0.9 KB | Lớp vỏ mỏng xuất `CHARACTER_DEFINITIONS`, `CHARACTER_LIST`, `HERO_ROLE_FILTERS`, `GAME_MODES` từ `dataRegistry.ts`. |
| `src/game/attacks.ts` (+ `attacks/*.ts`) | 🟢 1.4 KB | Định nghĩa interface `AttackSpec` và xuất `PLAYER_ATTACKS`, `ENEMY_ATTACKS` từ `dataRegistry.ts`. |

### 3. Nhóm Khung Xương (Rig / IK / Spine) & Đồ Họa Nhân Vật (`rig/` & `render/`)
| Đường dẫn file | Vùng | Vai trò chính xác |
|---|---|---|
| `src/game/render/pixiBootstrap.ts` | 🟢 1.6 KB | Khởi tạo PixiJS v8 ưu tiên **WebGPU** và tự chuyển về **WebGL** an toàn nếu thiết bị không hỗ trợ. |
| `src/game/render/spineAdapter.ts` | 🟢 7 KB | Bộ tích hợp `@esotericsoftware/spine-pixi-v8`: tự tải skeleton, pha chuyển động (`defaultMix`), lật hướng và điều khiển xương nhắm IK nếu có cấu hình trong `spineManifest.json`. |
| `src/game/rig.ts` | 🔴 80 KB | Tính toán tọa độ khớp xương `SkeletonJoints`, nội suy `lerpPose`, dáng đứng & đòn đánh tướng đời đầu; gọi mở rộng sang `rig/newHeroPoses.ts` và `rig/enemyPoses.ts`. |
| `src/game/rig/ikSolver.ts` | 🟢 5.4 KB | Bộ giải **2-Bone IK (`applyAimIKToPose`)** giúp tay cầm súng/cung/pháo hướng mượt theo tọa độ ngắm tự do 360°. |
| `src/game/rig/newHeroPoses.ts` | 🟢 15 KB | Tư thế `idle` & `action` của Takayo, Oceanor, Huyiyang (kèm tư thế nạp Q tự do `huyiyangChargeQ`); ủy quyền tiếp sang `wave2HeroPoses.ts`. |
| `src/game/rig/wave2HeroPoses.ts` | 🟢 22 KB | Tư thế `idle` & `action` của Kensei, Chronos, Nagozae, ZhiMing, TFuneon. |
| `src/game/rig/enemyPoses.ts` | 🟢 20 KB | Tư thế đứng, di chuyển và tung chiêu riêng biệt của toàn bộ **8 chủng quái & 5 Boss**. |
| `src/game/fighterRenderer.ts` | 🟡 61 KB | Vẽ stickman neon, bóng đổ, khăn choàng, vệt kiếm; gọi sang `render/newHeroVisuals.ts` và `render/enemyVisuals.ts`. |
| `src/game/render/heroRenderOptions.ts` | 🟢 5.2 KB | Tạo cấu hình vẽ chuẩn xác 100% của cả 17 tướng để dùng chung giữa Sảnh, Trận đấu, Preview Canvas và Cinematic mở tướng. |
| `src/game/render/newHeroVisuals.ts` | 🟢 12 KB | Vẽ giáp/vũ khí của Takayo, Oceanor, Huyiyang; gọi tiếp sang `wave2HeroVisuals.ts`. |
| `src/game/render/wave2HeroVisuals.ts` | 🟢 27 KB | Vẽ ngoại hình & vũ khí của Kensei, Chronos, Nagozae, ZhiMing, TFuneon. |
| `src/game/render/enemyVisuals.ts` | 🟢 17 KB | Vẽ vũ khí, sừng, mũ giáp, khiên, vòng cổ ngữ và hiệu ứng đặc trưng cho **8 quái & 5 Boss**. |

### 4. Nhóm Module Kỹ Năng Riêng Của Từng Tướng (`src/game/heroes/*.ts`)
*(Mỗi tướng là 1 Controller độc lập có `container: Container` riêng — sửa 1 tướng chỉ cần đưa đúng 1 file này cho AI!)*
- `kazetsu.ts` (🟢 17 KB) • `gnyx.ts` (🟢 28 KB) • `juraen.ts` (🟢 38 KB) • `mujinkafu.ts` (🟢 32 KB)
- `takayo.ts` (🟢 16 KB) • `oceanor.ts` (🟢 29 KB) • `huyiyang.ts` (🟢 32 KB) • `kensei.ts` (🟢 15 KB)
- `chronos.ts` (🟢 16 KB) • `nagozae.ts` (🟢 20 KB) • `zhiming.ts` (🟡 40 KB) • `tfuneon.ts` (🟢 24 KB)
- `chindMarks.ts` (🟢 11 KB — Dấu ấn Vết Cắt Sát 7★ của ChinD) • `sharedSkills.ts` (🟢 4 KB — Hằng số `PVP_TUNING` & chiêu dùng chung với AI).

### 5. Nhóm Hệ Thống Gameplay, Chế Độ Chơi, Địa Hình & Tiến Trình (`src/game/features/*.ts`)
| Đường dẫn file | Vùng | Vai trò chính xác |
|---|---|---|
| `src/game/features/stageTerrain.ts` | 🟡 43 KB | **Đấu trường đa tầng cho 5 Map:** bệ cao, bệ di chuyển, bệ bật nhảy (`bounce`), cột trụ tương tác & vật thể nổ (`ExplosiveProp`). |
| `src/game/features/styleAndFinisher.ts` | 🟢 14 KB | **Style Rank `D → SSS` & Kết liễu điện ảnh:** chấm điểm đa dạng đòn, cảnh báo lặp chiêu, thưởng năng lượng/Souls và kích hoạt đòn Kết Liễu (`Finisher`). |
| `src/game/features/campaignMode.ts` | 🟢 15 KB | **Chiến Dịch 5 Map × 10 Stage (50 màn):** cấu hình đội hình quái/Boss từng màn, mở khóa tuyến tính, tính thưởng qua màn. |
| `src/game/features/expeditionMode.ts` | 🟢 18 KB | **Đột Kích Roguelike 3 Chương × 10 Tầng:** sinh cây bản đồ nhánh 10 tầng/chương, Sự kiện, Biến cố Đấu trường (`ARENA_MODIFIERS`), Phước lành Nguyền rủa & Boss tạm thời Chương 2–3. |
| `src/game/features/bestiaryCatalog.ts` | 🟢 3 KB | Kiểu dữ liệu `BestiaryEntry`, bảng màu quái mới và hàm làm sạch dữ liệu mở khóa Sổ Tay Kẻ Địch (`sanitizeBestiaryProgress`). |
| `src/game/features/enemiesAndBosses.ts` | 🟢 33 KB | Hồ sơ 5 Boss (`BOSS_PROFILES`, Phase 1 & Phase 2), đạn đạo đặc biệt và vùng nguy hiểm địa hình (Băng, Trọng lực, Dung nham, Ấn tế...). |
| `src/game/features/combatFeel.ts` | 🟢 10 KB | **Game-Feel, Phản Đòn Chủ Động (`Deflect`), Input Buffer & Phá Thế (`Posture Break`):** khung cửa sổ Perfect Deflect 0.24s, phân loại đòn báo hiệu Vàng `✦` / Đỏ `⚠`, Phản Công 100% Crit và rung/giật camera theo hướng chém. |
| `src/game/features/simpleStats.ts` | 🟢 8 KB | **Tinh giản 4 chỉ số cốt lõi (`Máu`, `Sức Đánh`, `Phòng Thủ`, `Tốc Độ`)** + tối đa 2 dòng hiệu ứng dễ hiểu + 3 Bộ Gợi Ý 1 chạm (`Cân Bằng`, `Phá Thế`, `Phản Đòn`) tự chọn từ kho đồ hiện có. |
| `src/game/features/enemyAiController.ts` | 🟢 11 KB | Bộ não AI chiến đấu của 8 chủng quái & 5 Boss (`tryRunEnemySpecialBehavior`, `selectEnemyMeleeAttack`, `hasEnemyAttackToken` chống úp sọt đồng loạt, chống khựng/né đòn, nhịp đánh nhanh). |
| `src/game/features/waveSpawner.ts` | 🟢 5.9 KB | Quy luật sinh quái & xoay vòng 5 Boss theo từng Wave cho Survival và Boss Rush. |
| `src/game/features/heroTierSystem.ts` | 🟢 6.1 KB | Hệ thống hạng tướng (`C/B/A/A+/S/S+/SS`), quyền sở hữu (mặc định `Kazetsu`), giá mua trực tiếp `B → S`, tỷ lệ Gacha chuẩn tổng 100% + Pity (`rollHeroRecruitBatch`). |
| `src/game/features/gearCatalog.ts` | 🟢 24.5 KB | Danh mục toàn bộ Trang bị (Gear) & Ngọc (Runes) kèm chỉ số và giá trị. |
| `src/game/features/gearEngine.ts` | 🟢 26 KB | Tính tổng chỉ số Tướng + Đồ + Ngọc, quay Gacha đồ + Pity, xoay vòng Shop, phân rã đồ, sinh trang bị cho Boss & AI Duel. |
| `src/game/features/relicsAndSave.ts` | 🟢 11 KB | 10 Cổ vật Roguelike & Hệ thống lưu trữ `localStorage` (`stickman_battle_save_v2`: Souls, Campaign, Expedition, Đồ, Pity, Bestiary...). |
| `src/game/features/gsapMotion.ts` | 🟢 4.2 KB | Hiệu ứng chuyển động điện ảnh bằng GSAP cho Camera zoom/pan và VFX đặc biệt. |
| `src/game/features/duelAi.ts` (+ `duelAiNewHeroes.ts`, `duelAiWave2Heroes.ts`) | 🔴 73 KB (+ 🟢 11 KB, 15 KB) | AI điều khiển cả 17 tướng trong chế độ **1v1 Đấu Tướng (`duel`)**. Tướng mới luôn viết vào file mở rộng `duelAiWave2Heroes.ts` (hoặc tạo `duelAiWave3Heroes.ts`). |
| `src/game/features/localPvpClient.ts`, `localPvpSync.ts`, `localPvpVfx.ts`, `pvpHeroBridge.ts` + `server/pvpRelayPlugin.mjs` | 🟢 (13–20 KB) | Trọn bộ hệ thống đấu **LAN / 2-Tab Realtime PvP** (WebSocket Relay trên cổng Vite 5173, Blind Pick, đồng bộ vị trí/máu/VFX 17 tướng). |

### 6. Nhóm Sân Đấu, VFX, Âm Thanh & Trạm Điều Phối Lõi
- `src/game/engine.ts` (🔴 534 KB — Nhạc trưởng trung tâm `StickmanGameEngine`)
- `src/game/arena.ts` (🟢 13 KB — Nền parallax, ánh sáng và 5 chủ đề bản đồ `ARENA_THEMES`)
- `src/game/vfx.ts` (🟡 58 KB — Hạt, tia chém, sét, chữ sát thương, cắt màn hình)
- `src/game/audio.ts` (🔴 84 KB — Hybrid Audio: ưu tiên `.mp3` trong `public/audio/`, dự phòng Web Audio Synth)

### 7. Nhóm Giao Diện React (`src/App.tsx`, `src/components/*.tsx`, `src/hooks/*.ts`)
| Đường dẫn file | Vùng | Vai trò chính xác |
|---|---|---|
| `src/App.tsx` | 🔴 111 KB | Sảnh chờ tối giản kiểu Mobile, định tuyến `#/lobby` → `#/battle` → `#/battle/maps`, HUD máu/năng lượng/chiêu, và quản lý đóng/mở các Overlay. |
| `src/components/BattleHubOverlay.tsx` | 🟢 10 KB | Trung tâm chọn 6 chế độ chơi (đã bỏ 1v1 Duel) khi bấm nút **`BATTLE!`** ở góc phải dưới Sảnh. |
| `src/components/CampaignMapPage.tsx` | 🟢 23 KB | Trang bản đồ Chiến Dịch toàn màn hình (5 Vùng Đất × 10 Màn, xem tiến độ & vào trận). |
| `src/components/ExpeditionOverlay.tsx` | 🟢 10 KB | Bản đồ chọn nhánh 3 Chương × 10 Tầng và hộp thoại chọn Sự kiện/Nguyền rủa của chế độ Đột Kích. |
| `src/components/BestiaryOverlay.tsx` | 🟢 22 KB | Giao diện **Sổ Tay Kẻ Địch `[B]`**: hiển thị 13 hồ sơ Quái & Boss (tự khóa `???` nếu chưa gặp), chỉ số, chiêu thức, mẹo khắc chế & hình bóng SVG (`EnemySilhouetteSvg`). |
| `src/components/StyleRankHud.tsx` | 🟢 4.1 KB | Đồng hồ hiển thị hạng **Style `D → SSS`**, thanh tiến độ, cảnh báo spam chiêu và nhắc phím Kết Liễu Điện Ảnh. |
| `src/components/ArmoryOverlay.tsx` | 🟡 60 KB | Giao diện Đổi Tướng (chỉ hiển thị tướng đã sở hữu) & Kho Đồ 2 cột `[U]`. |
| `src/components/ShopGachaOverlay.tsx` | 🟡 42 KB | Cửa hàng xoay vòng, Gacha Trang bị/Ngọc & **Chiêu Mộ Tướng tỷ lệ chuẩn (`×1`/`×10` + Pity) + Mua trực tiếp `B → S`**. |
| `src/components/HeroRevealOverlay.tsx` | 🟢 11 KB | Màn hình lật thẻ / vinh danh khi quay trúng Tướng trong Gacha. |
| `src/components/HeroInGamePreviewCanvas.tsx` | 🟢 11 KB | Khung Canvas PixiJS mini dựng trực tiếp nhân vật in-game sống động ngay trong UI thẻ tướng / màn mở tướng. |
| `src/components/ChindRevealCinematic2D.tsx` | 🟢 31 KB | Phim cắt cảnh 2D điện ảnh độc quyền khi quay trúng tướng bậc Tối Thượng (`SS` — ChinD). Mẫu chuẩn để làm thêm Cinematic cho các tướng `SS`/`S+` khác! |
| `src/components/TierBadge.tsx` | 🟢 1 KB | Huy hiệu hiển thị bậc phẩm chất tướng (`SS`, `S+`, `S`, `A+`, `A`, `B`, `C`). |
| `src/components/NewHeroStatusPills.tsx` | 🟢 1.5 KB | Renderer đa hình dùng chung cho `hud.statusPills` (`HeroStatusPill[]`) của cả 17 tướng trên HUD chiến đấu. |
| `src/components/MatchGearInspector.tsx` | 🟢 16 KB | Thanh xem đồ nhanh trong trận & bảng đối chiếu trang bị 2 bên `[Tab]`. |
| `src/components/PvpLocalModal.tsx` | 🟢 30 KB | Phòng chờ, Mã phòng LAN & Cấm/Chọn ẩn (Blind Pick) cho PvP Thời gian thực. |
| `src/components/MobileAovControls.tsx` + `MobileLobbyOverlay.tsx` | 🟢 20 KB + 5 KB | Bộ điều khiển cảm ứng Joystick + kéo nhắm chiêu kiểu Liên Quân trên điện thoại. |
| `src/components/GearIcon.tsx` | 🟢 1.6 KB | Icon SVG cho từng ô Trang bị & Ngọc. |
| `src/hooks/useGsapOverlayEntrance.ts` | 🟢 0.8 KB | React Hook tạo hiệu ứng trượt/mờ mượt bằng GSAP khi mở các cửa sổ Overlay. |

### 8. Nhóm Tài Liệu Thiết Kế & Cốt Truyện (`GAME_DESIGN_DOC.md` & `docs/*.md`)
- `GAME_DESIGN_DOC.md` (🟡 61 KB — Tầm nhìn tổng thể & đặc tả kỹ năng)
- `docs/LORE_AND_WORLD.md` (🟢 7.6 KB — Cốt truyện *Kỷ Nguyên Nhật Thực*, 5 vùng đất & phe phái)
- `docs/HERO_ROSTER_REFERENCE.md` (🟢 9.5 KB — Bảng tra cứu nhanh 17 tướng)
- `docs/ENEMY_AND_BOSS_CODEX.md` (🟢 8.8 KB — Bách khoa 8 Quái & 5 Boss)
- `docs/GAME_ARCHITECTURE_SPEC.md` (🟢 7.7 KB — Tóm tắt công thức combat & Save v2)

---

## PHẦN D — DANH SÁCH HÀM `public` CỦA `StickmanGameEngine` (Hợp đồng gọi từ React UI vào Engine)

UI (`App.tsx` & `src/components/*.tsx`) chỉ tương tác với game qua các hàm `public` sau trên `engine`:
- **Vòng đời & Sảnh:** `init()`, `destroy()`, `setShowcaseMode(active)`, `startMatchWithMode(mode, arenaTheme?)`, `startGame()`, `returnToLobby()`, `restartGame()`, `setPaused(p)`
- **Chiến Dịch (Campaign 5×10) & Đột Kích (Expedition 3×10):** `startCampaignStage(mapId, stage)`, `dismissCampaignVictory()`, `selectExpeditionNode(nodeId)`, `chooseExpeditionEvent(optionId)`
- **Combat Đặc biệt & Phòng Tập:** `tryFinisher()`, `selectCharacter(id)`, `selectArenaTheme(themeId)`, `selectMode(mode)`, `setTrainingDummyMode(dm)`, `previewSkill('basic' | 'skillE' | 'skillQ')`
- **Trang bị, Ngọc, Gacha Đồ & Chiêu Mộ Tướng:** `getHeroLoadout(id?)`, `applyHeroLoadout(characterId, nextLoadout)`, `buyShopGear(itemId)`, `buyShopRune(runeId)`, `refreshShopRotation()`, `rollGacha(1 | 10)`, `recruitHero(1 | 10)`, `buyHeroDirect(heroId)`, `salvageGear(itemId, qty?)`, `salvageRune(runeId, qty?)`, `bulkSalvageExtras()`, `addTestSouls()`, `chooseRelic(relicId)`, `resetSavedProgress()`
- **LAN PvP Realtime:** `startLocalPvpMatch(payload)`, `stopLocalPvpMatch()`, `handleLocalPvpPacket(packet)`, `setLocalPvpPing(pingMs)`, `markLocalPvpDisconnected(message)`
- **Điều khiển Cảm ứng & Phím UI:** `setVirtualMove(x, y)`, `setVirtualAim(dx, dy, active)`, `virtualAttack(dx?, dy?)`, `virtualJump()`, `virtualDodge(dx?, dy?)`, `virtualDeflect()`, `virtualSkillEDown(dx?, dy?)`, `virtualSkillEUp(dx?, dy?)`, `virtualSkillQ(dx?, dy?)`, `virtualSkillR()`, `virtualSkillF()`, `triggerAttackFromUi()`, `triggerDodgeFromUi()`, `triggerDeflectFromUi()`, `triggerSkillEFromUi()`, `triggerSkillQFromUi()`, `triggerGrabThrowFromUi()`, `triggerPetalRecallFromUi()`
- **Hệ thống & Debug:** `toggleRig()`, `toggleMute()`, `toggleBgmMute()`, `nextBgmTrack()`, `refillEnergy()`, `toggleLowHpTest()`

---

## PHẦN E — QUY TRÌNH KIM CƯƠNG 3 BƯỚC CHO NGƯỜI NON-TECH KHI CODE "CHAT LẺ"

1. **BƯỚC 1 — Chốt Dữ liệu JSON & Hợp đồng Type (`src/data/**/*.json`, `types.ts`, `hudDefaults.ts`):**
   - Nhờ kiến trúc V2 mới, 70% công việc cân bằng/thêm hồ sơ nằm gọn trong các file `.json` nhỏ xíu (2–11 KB) và `types.ts` (23 KB). Làm bước này trước giúp khóa chặt tên ID và cấu trúc dữ liệu.
2. **BƯỚC 2 — Xây Module Độc Lập Vùng Xanh 🟢 (`heroes/*.ts`, `features/*.ts`, `rig/*.ts`, `render/*.ts`, `components/*.tsx`):**
   - Mỗi cuộc chat lẻ chỉ yêu cầu AI viết **1 file độc lập** (xuất Full 100% file). Vì tách rời hoàn toàn khỏi code cũ, rủi ro phá hỏng các tướng hay chế độ đang có là **0%**.
3. **BƯỚC 3 — Cắm Phích Mỏng vào Trạm Trung Tâm 🔴 (`engine.ts` hoặc `App.tsx`):**
   - Cuối cùng mới mở VS Code bấm `Ctrl + F` copy ~100 dòng quanh điểm cần nối, đưa cho AI xuất **Bản Vá Tìm & Thay Thế** vài dòng để kích hoạt module vừa xây ở Bước 2.

---

## PHẦN F — THỰC ĐƠN 10 KỊCH BẢN THỰC CHIẾN (TRA BẢNG NÀY ĐỂ BIẾT ĐƯA FILE NÀO CHO AI)

### 1. Cân bằng chỉ số Tướng / Sát thương chiêu / Quái & Boss (Siêu nhàn nhờ JSON!)
- **Sửa máu, ATK, Giáp, CRIT, Tốc chạy, Độ khó ★, Mô tả chiêu, Màu sắc tướng:** Chỉ cần đính kèm đúng **1 file JSON theo hệ** của tướng đó trong `src/data/heroes/` (ví dụ sửa Kensei → đính kèm `src/data/heroes/fighters.json`).
- **Sửa sát thương, tầm đánh, thời gian vung đòn (`AttackSpec`):** Đính kèm `src/data/attacks/wave2Heroes.json` (hoặc `wave1Heroes.json` / `coreHeroes.json`).
- **Sửa máu, ATK, mô tả, mẹo khắc chế của Quái/Boss:** Đính kèm `src/data/enemies/commonEnemies.json`, `advancedEnemies.json` hoặc `bosses.json` (+ `src/data/attacks/enemyAttacks.json` nếu sửa sát thương chiêu địch).
- **Sửa cơ chế code kỹ năng E / Q / Nội tại của 1 tướng:** Đính kèm đúng 1 file `src/game/heroes/<id>.ts`.

### 2. Thêm Trang bị (Gear) / Ngọc (Rune) / Cổ vật (Relic) mới
- **Thêm Đồ / Ngọc:** Đính kèm `src/game/features/gearTypes.ts` + `src/game/features/gearCatalog.ts` (và `gearEngine.ts` nếu món đồ có cơ chế nội tại mới).
- **Thêm Cổ vật qua màn:** Đính kèm `src/game/types.ts` (thêm vào `RelicId`) → sau đó đính kèm `src/game/features/relicsAndSave.ts`.

### 3. Chỉnh sửa Màn chơi Chiến Dịch (5×10) hoặc Đột Kích Roguelike (3×5)
- **Đổi đội hình quái, phần thưởng, độ khó từng màn Chiến Dịch:** Đính kèm `src/game/features/campaignMode.ts` (và `src/components/CampaignMapPage.tsx` nếu muốn đổi giao diện bản đồ).
- **Thêm Sự kiện mới, Biến cố Đấu trường (`ArenaModifier`) hoặc Phước lành Nguyền rủa (`CursedBoon`) trong Đột Kích:** Đính kèm `src/game/types.ts` → `src/game/features/expeditionMode.ts`.

### 4. Chỉnh sửa Địa hình Đa tầng, Bệ nhảy, Thùng nổ hoặc Style Rank & Finisher
- **Sửa bố cục bệ cao / bệ di chuyển / vật thể nổ của 5 Map:** Đính kèm `src/game/features/stageTerrain.ts` (dùng Prompt Bản Vá vì file 43 KB).
- **Sửa cách tính điểm Style `D → SSS` hoặc hiệu ứng Kết Liễu Điện Ảnh:** Đính kèm `src/game/features/styleAndFinisher.ts` (+ `src/components/StyleRankHud.tsx` nếu sửa giao diện đồng hồ Style).

### 5. Thêm Cinematic 2D Quay Trúng Tướng Bậc Cao (`SS` / `S+`) hoặc Gắn Spine 2D
- **Làm phim cắt cảnh mở tướng mới (như ChinD):** Đính kèm `src/components/ChindRevealCinematic2D.tsx` làm mẫu → yêu cầu AI tạo file mới `src/components/<Hero>RevealCinematic2D.tsx`, sau đó nối vào `src/components/HeroRevealOverlay.tsx` / `ShopGachaOverlay.tsx`.
- **Gắn file hoạt ảnh Spine 2D cho tướng/quái:** Bỏ file `.json/.skel` + `.atlas` + `.png` vào `public/spine/<id>/`, rồi chỉ cần đính kèm `src/data/spineManifest.json` + `src/game/render/spineAdapter.ts` để khai báo tên animation!

### 6. Thêm Chủng Quái Mới Hoặc Boss Mới (Đủ AI, Rig, Ngoại hình & Sổ Tay Bestiary)
Chia thành **6 chat lẻ** theo đúng dây chuyền:
1. **Chat 1 (`types.ts`):** Thêm ID vào `EnemyArchetype` và các state đòn mới vào `FighterState`.
2. **Chat 2 (Dữ liệu JSON):** Thêm hồ sơ vào `src/data/enemies/advancedEnemies.json` (hoặc `bosses.json`), thêm ID vào `src/data/enemies/meta.json`, và thêm thông số đòn vào `src/data/attacks/enemyAttacks.json`.
3. **Chat 3 (Khung xương & Ngoại hình):** Thêm tư thế vào `src/game/rig/enemyPoses.ts`, vẽ phụ kiện PixiJS vào `src/game/render/enemyVisuals.ts`, và thêm icon bóng SVG vào `src/components/BestiaryOverlay.tsx`.
4. **Chat 4 (Đạn, Hazard & Boss Profile):** Cập nhật `src/game/features/enemiesAndBosses.ts` (Phase 1 + Phase 2 `<50% HP`).
5. **Chat 5 (Bộ não AI & Xuất hiện):** Dạy AI cách đánh trong `src/game/features/enemyAiController.ts`; cho xuất hiện trong `campaignMode.ts`, `waveSpawner.ts` và thêm bộ đồ Boss trong `gearEngine.ts` (`generateBossLoadout`).
6. **Chat 6 (Kiểm tra):** Chạy `npm run build` để xác nhận khớp 100% (nếu `engine.ts` có `switch` theo `EnemyArchetype`, trình biên dịch sẽ chỉ đúng dòng cần vá 2–3 dòng!).

### 7. Thêm 1 Tướng Mới Hoàn Chỉnh (Playable Hero thứ 18+)
Chia thành **7 chat lẻ** sạch sẽ, không làm phình `engine.ts`:
1. **Chat 1 — Hợp đồng Type (`types.ts`):** Thêm ID vào `CharacterId`, vũ khí vào `WeaponStyle`, state vào `FighterState` (không cần thêm field phẳng vào `HudSnapshot` / `INITIAL_HUD` nữa!).
2. **Chat 2 — Hồ sơ JSON (`src/data/heroes/<role>.json` + `meta.json` + `src/data/attacks/wave2Heroes.json`):** Khai báo chỉ số, mô tả kỹ năng, màu sắc và khung hình đòn đánh bằng JSON (hoặc tạo `wave3Heroes.json` rồi nối 2 dòng vào `src/data/dataRegistry.ts`).
3. **Chat 3 — Module Kỹ năng (`src/game/heroes/<id>.ts`):** Đính kèm `types.ts` + `src/game/heroes/kensei.ts` làm mẫu → tạo `<Id>Controller` riêng hoàn chỉnh.
4. **Chat 4 — Rig & Ngoại hình (`rig/wave2HeroPoses.ts` + `render/wave2HeroVisuals.ts` + `render/heroRenderOptions.ts`):** Thêm dáng đứng/đòn đánh, vẽ phụ kiện vũ khí neon, và cập nhật `heroRenderOptions.ts` để tướng hiện đúng ở cả Sảnh lẫn khung Gacha Preview.
5. **Chat 5 — AI 1v1 & Đồng bộ PvP (`features/duelAiWave2Heroes.ts` + `features/pvpHeroBridge.ts`):** Để máy biết dùng tướng này khi đấu 1v1 và đồng bộ đủ hiệu ứng khi đấu LAN PvP.
6. **Chat 6 — HUD Đa Hình (`features/heroStatusPills.ts` + `features/heroSkillHints.ts`):** Khai báo pill trạng thái (`statusPills`) và nhãn/nút chiêu PC + Mobile (`skillHint`) — không cần sửa `App.tsx` hay `MobileAovControls.tsx`!
7. **Chat 7 — Cắm phích vào `engine.ts` (Bản Vá Tìm & Thay Thế):** Khởi tạo controller, nối phím đánh/E/Q/R, `update()`, `reset()` và truyền trạng thái vào `heroHudState` trong `emitHud()`.

### 8. Sửa hoặc Thêm Giao diện / Cửa sổ Tính năng mới (UI Overlay)
1. **Chat 1:** Tạo component riêng `src/components/<TenOverlayMoi>.tsx` (dùng hook `useGsapOverlayEntrance` có sẵn để mở mượt đồng bộ với cả game). Nếu cần CSS mới, tạo `src/components/<TenOverlayMoi>.css` rồi import thẳng vào file `.tsx` đó để khỏi phải sửa `src/index.css` (177 KB)!
2. **Chat 2:** Dùng Prompt Bản Vá gắn nút mở và thẻ `<TenOverlayMoi />` vào `src/App.tsx` (hoặc `BattleHubOverlay.tsx`).

### 9. Xóa / Bớt tính năng an toàn không để lại rác
- Gỡ điểm gọi ở `App.tsx` / `engine.ts` và xóa ID trong `types.ts` trước → chạy `npm run build` để TypeScript chỉ ra chính xác mọi dòng còn tham chiếu → đưa danh sách dòng đó cho AI dọn sạch → cuối cùng xóa file module.

### 10. Refactor tách nhỏ file lớn (`engine.ts`, `App.tsx`, `index.css`)
- Copy riêng cụm hàm cần tách → nhờ AI đóng gói thành file mới trong `src/game/features/` hoặc `src/components/` với kiểu đầu vào/đầu ra tường minh → dùng Prompt Bản Vá thay cụm code dài trong file gốc bằng 1 dòng gọi hàm mới → chạy `npm run build` xác nhận 0 lỗi.

---

## PHẦN G — BỘ 4 PROMPT KHÓA CHẶT AI NGOÀI (COPY & DÁN NGUYÊN VĂN)

### 📋 PROMPT 0 — Lập kế hoạch chia file lẻ trước khi làm tính năng lớn
```text
Tôi đính kèm file SYSTEM_MAP_FOR_AI.md (phiên bản kiến trúc V2 mới nhất của dự án Stickman Battle).
Tôi là người non-tech và muốn làm việc theo nguyên tắc MỖI CHAT LẺ CHỈ SỬA HOẶC TẠO 1 FILE để tuyệt đối không làm hỏng code cũ.

Tính năng tôi muốn xây dựng/cập nhật là: [MÔ TẢ Ý TƯỞNG CỦA BẠN].

YÊU CẦU BẮT BUỘC:
1. CHƯA VIẾT CODE NGAY. Hãy đọc kỹ SYSTEM_MAP_FOR_AI.md và chia công việc thành danh sách từng bước theo đúng thứ tự:
   - Bước 1: File JSON (`src/data/...`) hoặc Hợp đồng kiểu (`types.ts`, `hudDefaults.ts`) cần cập nhật.
   - Bước 2: Các file Module Vùng Xanh (< 40KB) cần tạo mới hoặc sửa độc lập.
   - Bước 3: Các file Vùng Vàng/Vùng Đỏ cần vá mỏng ở bước cuối.
2. Ở mỗi bước, ghi rõ chính xác đường dẫn file thật trên ổ cứng mà tôi cần đính kèm cho bạn.
3. Kiểm tra đảm bảo tuân thủ đúng tên file thật (`stageTerrain.ts`, `styleAndFinisher.ts`...), cú pháp PixiJS v8, quy tắc Boss miễn choáng, và quy ước `attackSpeedMult > 1` là đánh nhanh hơn.
```

---

### 📋 PROMPT 1 — Viết hoặc sửa 1 file VÙNG XANH 🟢 / File `.json` (Xuất FULL 100%, cấm cắt bớt)
```text
Tôi đính kèm SYSTEM_MAP_FOR_AI.md và các file liên quan làm ngữ cảnh chuẩn.
Trong phiên này, nhiệm vụ của bạn CHỈ LÀ XUẤT DUY NHẤT 1 FILE: `[ĐƯỜNG DẪN FILE, VÍ DỤ: src/game/heroes/abc.ts HOẶC src/data/heroes/fighters.json]`

YÊU CẦU CHI TIẾT:
[MÔ TẢ VIỆC CẦN LÀM CHO FILE NÀY]

KỶ LUẬT BẮT BUỘC (KHÔNG ĐƯỢC VI PHẠM):
1. Bám sát 100% kiểu dữ liệu và đường dẫn file trong SYSTEM_MAP_FOR_AI.md và file đính kèm. CẤM tự bịa tên hàm, tên biến, hay import file không tồn tại.
2. Nếu là file PixiJS: bắt buộc dùng cú pháp Graphics của PixiJS v8 (`.circle().fill()`, `.moveTo().lineTo().stroke()`, `.poly().fill()`), CẤM dùng `beginFill`/`lineStyle` của v7. Nếu là file JSON: đảm bảo JSON hợp lệ 100% (không có dấu phẩy thừa ở cuối, màu viết dạng chuỗi `"#rrggbb"`).
3. Tuân thủ quy tắc Boss PvE (Boss miễn choáng/trói/kéo cứng -> chuyển thành làm chậm 25%; dấu ấn nổ trên Boss nhân 0.7).
4. XUẤT TRỌN VẸN FULL 100% NỘI DUNG FILE từ dòng đầu tiên đến dòng cuối cùng để tôi copy đè toàn bộ vào VS Code.
5. TUYỆT ĐỐI CẤM viết tắt, cấm cắt bớt bằng `// ... giữ nguyên code cũ ...` hay `// ... tương tự ...`. Thiếu 1 dòng coi như sai hoàn toàn.
```

---

### 📋 PROMPT 2 — Vá mỏng vào file VÙNG ĐỎ 🔴 hoặc VÙNG VÀNG 🟡 (`engine.ts`, `App.tsx`, `index.css`...)
> 💡 **Mẹo dùng với `engine.ts` (534 KB):** Không bao giờ đính kèm cả file `engine.ts` vào chat! Hãy mở `engine.ts` trong VS Code, bấm `Ctrl + F` tìm từ khóa chỗ liên quan (ví dụ tìm `kensei` hoặc `startCampaignStage`), copy **80–150 dòng quanh vị trí đó** dán vào chat để AI tạo bản vá chuẩn từng dấu cách!

```text
Tôi đính kèm SYSTEM_MAP_FOR_AI.md và đoạn code thực tế trích từ file lớn `[TÊN FILE, VÍ DỤ: src/game/engine.ts]`.
Đây là file Vùng Đỏ/Vàng nên TUYỆT ĐỐI CẤM xuất lại toàn bộ file.

Nhiệm vụ cần móc nối / cập nhật: [MÔ TẢ NGẮN GỌN].

ĐỊNH DẠNG ĐẦU RA BẮT BUỘC (BẢN VÁ TÌM & THAY THẾ):
Trình bày từng vị trí cần sửa theo đúng mẫu sau để tôi bấm Ctrl+F và Paste trong VS Code:

---
### Vị trí [1]: [Mô tả ngắn chỗ này làm gì]
🔍 **TÌM ĐOẠN CODE CŨ CHÍNH XÁC (Copy nguyên văn từng ký tự từ đoạn tôi gửi, giữ 3 dòng neo trên/dưới để Ctrl+F chỉ khớp đúng 1 chỗ duy nhất):**
```ts
[Đoạn code cũ chính xác 100%]
```

✅ **THAY BẰNG ĐOẠN CODE MỚI ĐẦY ĐỦ (Tuyệt đối không có dấu `...` viết tắt bên trong!):**
```ts
[Đoạn code mới hoàn chỉnh thay thế trực tiếp cho khung trên]
```
---
```

---

### 📋 PROMPT 3 — Tự động dọn sạch lỗi khi `npm run build` báo đỏ
```text
Tôi vừa dán code vào dự án và chạy `npm run build` (`tsc -b && vite build`) thì Terminal báo lỗi sau:

```text
[COPY TOÀN BỘ CHỮ ĐỎ TRONG TERMINAL DÁN VÀO ĐÂY]
```

Đây là nội dung hiện tại của file bị báo lỗi:
[ĐÍNH KÈM FILE ĐÓ HOẶC DÁN 80 DÒNG QUANH DÒNG BỊ LỖI]

YÊU CẦU:
1. Chỉ rõ 1 câu nguyên nhân lỗi (lệch kiểu trong types.ts, thiếu field trong hudDefaults.ts, sai tên hàm/import...).
2. Xuất bản sửa dứt điểm 100% lỗi (nếu file < 40KB thì xuất FULL 100% file; nếu file lớn > 40KB thì xuất khung `TÌM ĐOẠN CODE CŨ CHÍNH XÁC` -> `THAY BẰNG ĐOẠN CODE MỚI`). Không làm ảnh hưởng bất kỳ tính năng nào khác.
```

---

## PHẦN H — 3 CHỐT CHẶN AN TOÀN TUYỆT ĐỐI CHO NGƯỜI NON-TECH

1. **Cổng kiểm duyệt `npm run build` sau mỗi file:**
   - Mở Terminal VS Code (`Ctrl + ~`), gõ `npm run build` rồi `Enter`.
   - Khi thấy dòng `✓ built in ...s` xanh mượt → 100% các file JSON, TypeScript, PixiJS v8, Spine 2D và React UI đã ăn khớp hoàn toàn! Nếu có chữ đỏ, ném thẳng vào **Prompt 3** là xong trong 30 giây.
2. **Tạo mốc quay lui 5 giây bằng Git trước khi làm tính năng mới:**
   - Khi game đang build xanh, gõ:
     ```powershell
     git add .
     git commit -m "Moc an toan truoc khi code tinh nang moi"
     ```
   - Lỡ tay dán nhầm vào bất kỳ file nào (kể cả `engine.ts`), chỉ cần gõ `git checkout -- duong/dan/file.ts` là file đó trở lại nguyên vẹn tức thì.
3. **Đồng bộ tài liệu sau khi hoàn thành tính năng lớn:**
   - Khi bạn thêm xong Tướng mới, Quái/Boss mới hoặc Module mới trong `src/game/features/`, chỉ cần thêm 1 dòng ghi tên file đó vào **Phần C** của `SYSTEM_MAP_FOR_AI.md` (và nhờ AI cập nhật bảng tương ứng trong `docs/`). Từ đó về sau mọi cuộc chat lẻ với bất kỳ AI nào cũng luôn hiểu phiên bản mới nhất của game bạn!
