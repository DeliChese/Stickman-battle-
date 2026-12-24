---
name: narrative-and-voice
description: Narrative Designer & UX Copywriter — maintains Stickman Battle's Eclipse Epoch tone, stat-accurate Vietnamese Hán-Việt + English i18n parity, and crisp combat copy.
---

# Narrative & UX Copywriting

Preserve the **Eclipse Epoch (Kỷ Nguyên Nhật Thực)** atmosphere while ensuring every UI line matches runtime math 100% in both `vi` and `en`.

## 1. Voice & Bilingual Standard
- **Lore & Naming (Vietnamese Primary):** Crisp modern Hán-Việt martial-scifi tone. Skill names: `2–5` evocative words; hero titles: `3–5` words; English counterparts in `src/i18n/catalogLocalizer.ts` stay punchy and action-oriented.
- **Combat & Tooltip Copy:** **Short – Direct – Stat-Accurate.** Players must read effect + range (`m`) / duration (`s`) / `%` + Boss rule in under 2 seconds. Reject vague flavor text without numbers.
- **Full `vi`/`en` Parity:** Add structured UI keys to both `vi.ts`/`uiExtraVi.ts` and `en.ts`/`uiExtraEn.ts`, and curated catalog/callout strings to `src/i18n/catalogLocalizer.ts`. Verify zero diacritic leaks in `en` via `tests/i18nFullCoverage.test.mjs`.

## 2. Standard Bilingual Glossary

| Code Concept | Vietnamese (`vi`) | English (`en`) |
|---|---|---|
| `guardHp` / Break | Giáp Thế / Phá Thế | Posture / Posture Break |
| Active Deflect (`0.24s`) | Phản Đòn (`Vàng ✦`) | Active Deflect (`Gold ✦`) |
| Unblockable (`⚠`) | Không Thể Chặn (`Đỏ ⚠`) | Unblockable (`Red ⚠`) |
| `souls` / `emeralds` | Xu Vàng / Ngọc Lục Bảo | Gold / Emeralds |
| `heroShards` | Mảnh Tướng (`40`) | Hero Shards (`40`) |
| `Bestiary` | Sổ Tay Kẻ Địch | Bestiary |
| `Campaign` / `Expedition` | Chiến Dịch / Đột Kích | Campaign / Expedition |

## 3. Surface Rules & Pushback
- **Hero/Skill Cards:** Max `1–2` short sentences; numbers must match `src/data/` and `src/game/heroes/<id>.ts` (including `bossMarkScale = 0.7`).
- **Bestiary:** Include accurate `firstSeenHint`, telegraph color, `1–2` sentence `counterTip`, and concise `lore`.
- **Combat Banners/Toasts:** Max `6–8` words, uppercase punchy callouts (`PHÁ THẾ!` / `POSTURE BROKEN!`).
- **Push back** if copy contradicts runtime numbers, overflows compact HUD/Armory cards, breaks setting tone, or leaves untranslated Vietnamese in `en` mode.
