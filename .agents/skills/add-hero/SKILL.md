---
name: add-hero
description: Quy trình liên phòng ban để thiết kế, cân bằng, dựng hình và tích hợp tướng chơi được mới trong Stickman Battle.
---

# Quy Trình Thêm Tướng Mới (Studio Pipeline)

Mỗi tướng mới đi qua đầy đủ các phòng ban của studio để không vỡ cân bằng, không trùng silhouette, đúng văn phong và không bao giờ trôi tài liệu.

## Bước 1 — Duyệt Concept & Khóa Thiết Kế (Game Director + Balance)
1. Tra mục thiết kế của tướng trong `GAME_DESIGN_DOC.md` nếu đã có.
2. Áp dụng [game-director](../game-director/SKILL.md) để kiểm tra **Core Pillars** và **Phản biện sớm** (tránh tướng trùng vai trò/identity, quá phức tạp hoặc phá luật Boss).
3. Áp dụng [balance-and-audit](../balance-and-audit/SKILL.md) để chốt:
   - Role (`fighter`, `assassin`, `marksman`, `mage`, `summoner`, `hybrid`), Tier (`B`, `A`, `A+`, `S`, `S+`, `SS`), độ khó `1–7★`.
   - Chỉ số Lv.1 nằm trong **Power Budget** của Tier (HP, ATK, ARM, MR, `attackSpeedMult`, cooldown E/Q/Dodge).
   - Nội tại, bộ đòn, tài nguyên riêng, phản ứng với Boss (`bossMarkScale = 0.7`, miễn choáng/trói/kéo cứng → slow 25% hoặc sát thương phụ) và **tối đa 1 phím phụ** `R` hoặc `F` ngoài bộ phím desktop chuẩn.

## Bước 2 — Dữ Liệu & Kiến Trúc Tướng (Gameplay Engineering)
1. Thêm ID, `WeaponStyle` và các state có tiền tố riêng trong `src/game/types.ts`.
2. Thêm hồ sơ theo role vào `src/data/heroes/<role>.json` và đăng ký ID vào `rosterOrder` trong `src/data/meta.json`.
3. Đặt `AttackSpec` ở `src/data/attacks/` hoặc module đòn riêng phù hợp. Kiểm tra đủ combo mặt đất, chạy/lùi + đánh, đòn trên không, `E` và `Q`.
4. Tách state, nội tại và kỹ năng vào `src/game/heroes/<id>.ts`. Dùng tướng có cơ chế gần nhất làm mẫu cho vòng đời, điểm nối input, trúng đòn, reset và HUD trong `src/game/engine.ts` (giữ điểm nối trong `engine.ts` thật gọn).
5. Cập nhật `src/game/features/heroTierSystem.ts` (Tier, giá mua/tỉ lệ gacha nếu cần), `src/game/features/heroStatusPills.ts` và `heroSkillHints.ts` cho tài nguyên, trạng thái và gợi ý phím desktop.
6. Với kỹ năng dùng trong 1v1/LAN, kiểm tra các điểm nối `duelAi*`, `pvpHeroBridge.ts` và đồng bộ hiệu ứng liên quan.

## Bước 3 — Mỹ Thuật, Rig, VFX & Văn Phong (Art + Narrative)
1. Áp dụng [visual-art](../visual-art/SKILL.md), [vfx-audio-rig](../vfx-audio-rig/SKILL.md) và [advanced-vfx](../advanced-vfx/SKILL.md):
   - Tạo dáng nghỉ, hoạt ảnh, silhouette vũ khí dễ nhận ra ở tỉ lệ 50%, không trùng palette với tướng cùng role.
   - Kiểm tra `src/game/render/heroRenderOptions.ts` cho lobby và preview.
   - Thêm SFX hybrid cho các đòn chữ ký (E, Q, nội tại bùng nổ).
2. Áp dụng [narrative-and-voice](../narrative-and-voice/SKILL.md) để đặt tên chiêu, mô tả kỹ năng (ngắn gọn, rõ số liệu, không tràn UI) và tiểu sử theo văn phong Hán-Việt hiện đại.

## Bước 4 — Kiểm Thử & Tự Động Đồng Bộ Tài Liệu (QA + Doc-Sync)
1. Áp dụng [qa-tester](../qa-tester/SKILL.md): kiểm tra Training (đòn thường, thủ/parry, E/Q, reset không rò state), tương tác Boss (miễn hard CC, `bossMarkScale = 0.7`), và bổ sung unit test trong `tests/` cho cơ chế riêng của tướng.
2. Áp dụng [lore-and-docs](../lore-and-docs/SKILL.md): cập nhật đồng loạt `GAME_DESIGN_DOC.md`, `docs/HERO_ROSTER_REFERENCE.md`, `HERO_AND_GEAR_FULL_REFERENCE.md`, `docs/LORE_AND_WORLD.md` và `SYSTEM_MAP_FOR_AI.md`.
3. **Cổng hoàn tất bắt buộc:** chạy `npm run check:docs`, `npm test` và `npm run build` — cả 3 phải xanh trước khi báo xong.
