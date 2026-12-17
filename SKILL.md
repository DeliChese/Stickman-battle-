# SKILL.md — Bộ Skills Chuyên Dụng Của Stickman Battle

File này là **chỉ mục trung tâm** cho toàn bộ bộ skills phát triển của dự án **Stickman Battle (WebGL / PixiJS + React + TypeScript + Vite)**. Mỗi skill là một quy trình chuẩn hóa, đảm bảo các thay đổi lớn được thực hiện nhất quán, đầy đủ và luôn khớp với tài liệu đặc tả.

> Vị trí các skill: [`.agents/skills/`](.agents/skills) — mỗi skill nằm trong một thư mục riêng và có file [`SKILL.md`](.agents/skills/add-hero/SKILL.md:1) mô tả quy trình chi tiết.

## 1. Nguyên tắc chung khi dùng skill

1. **Chọn đúng skill** cho tác vụ trước khi viết code. Luôn ưu tiên skill cụ thể nhất khớp với yêu cầu.
2. **Đọc toàn bộ `SKILL.md` của skill** trước khi bắt đầu; tuân thủ đúng trình tự trong skill.
3. **Chỉ đọc các file được liên kết** từ skill khi thực sự cần (progressive disclosure), không đọc tràn lan.
4. **Kiểm chứng trước khi hoàn tất:** luôn chạy `npm run build` (`tsc -b && vite build`) để chắc chắn không lỗi TypeScript hay bundle.
5. **Đồng bộ tài liệu:** cập nhật [`GAME_DESIGN_DOC.md`](GAME_DESIGN_DOC.md) và bộ tài liệu trong [`docs/`](docs) khi thay đổi cơ chế lõi hoặc thêm nội dung.

## 2. Danh sách skills

| Skill | Vị trí | Áp dụng khi |
|---|---|---|
| `add-hero` | [`.agents/skills/add-hero/SKILL.md`](.agents/skills/add-hero/SKILL.md:1) | Thiết kế, cài đặt hoặc tích hợp **tướng mới** (types, chỉ số, chiêu thức, rig/renderer, VFX/audio, HUD, GDD sync). |
| `add-enemy-boss` | [`.agents/skills/add-enemy-boss/SKILL.md`](.agents/skills/add-enemy-boss/SKILL.md:1) | Thêm **chủng kẻ địch hoặc Boss mới** (Bestiary, AttackSpec, Rig, PixiJS silhouette, AI, Spawner). |
| `add-feature` | [`.agents/skills/add-feature/SKILL.md`](.agents/skills/add-feature/SKILL.md:1) | Phát triển **tính năng mới** (game mode, progression, gear/relics, Boss AI, UI overlay) hoặc **refactor kiến trúc**. |
| `balance-and-audit` | [`.agents/skills/balance-and-audit/SKILL.md`](.agents/skills/balance-and-audit/SKILL.md:1) | **Cân bằng chỉ số**, tuning DPS/cooldown/Boss scaling, đối chiếu code-vs-GDD, chấm lại độ khó 1–7★. |
| `vfx-audio-rig` | [`.agents/skills/vfx-audio-rig/SKILL.md`](.agents/skills/vfx-audio-rig/SKILL.md:1) | Làm **silhouette, rig/pose xương, VFX PixiJS WebGL** và **Hybrid SFX/BGM audio**. |
| `lore-and-docs` | [`.agents/skills/lore-and-docs/SKILL.md`](.agents/skills/lore-and-docs/SKILL.md:1) | Đồng bộ **tài liệu đặc tả game, cốt truyện, bảng chỉ số & bestiary** trong [`docs/`](docs) + [`GAME_DESIGN_DOC.md`](GAME_DESIGN_DOC.md) + [`AGENTS.md`](AGENTS.md) khớp 100% mã nguồn. |

## 3. Quy ước kỹ thuật cốt lõi (tóm tắt)

- **Đơn vị:** `1 mét = 50 px` (sàn đấu 100m = 5000px); `maxEnergy = 100`.
- **Tốc đánh:** `attackSpeedMult > 1` nghĩa là đánh nhanh hơn (`stateDuration = spec.duration / attackSpeedMult`).
- **Cooldown mặc định:** `baseSkillECooldown = 4.5s`, `baseSkillQCooldown = 8.0s`, `baseDodgeCooldown = 0.78s` (có thể ghi đè theo tướng).
- **Định hướng PvE trước, PvP sau;** điều khiển 1 nhân vật; không thêm role thuần `tank`/`support`.
- **Zero-Reskin Roster:** mỗi tướng, quái, Boss phải có silhouette riêng, hoạt ảnh riêng, cơ chế chiêu thức riêng biệt.
- **Boss:** miễn choáng cứng/trói cứng/kéo hút (thay bằng làm chậm 25% hoặc sát thương phụ); sát thương bùng nổ từ dấu ấn/cộng dồn áp `bossMarkScale = 0.7`.
- **Sổ Tay Kẻ Địch** khóa tuyệt đối mọi thực thể chưa từng chạm trán trong trận thực tế (Training Dummy không mở khóa).

> Chi tiết đầy đủ xem tại [`AGENTS.md`](AGENTS.md) và [`docs/GAME_ARCHITECTURE_SPEC.md`](docs/GAME_ARCHITECTURE_SPEC.md).
