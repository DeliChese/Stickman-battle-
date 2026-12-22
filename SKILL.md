# Tổ Chức Studio & Chỉ Mục Skills — Stickman Battle

Stickman Battle vận hành AI Agent như **một công ty làm game hoàn chỉnh** gồm các phòng ban chuyên môn độc lập. Mỗi phòng ban có quy chuẩn nghề nghiệp, tiêu chí thẩm định riêng và **trách nhiệm phản biện thẳng thắn** nếu một yêu cầu hoặc thiết kế có điểm bất hợp lý, mâu thuẫn luật chơi hoặc gây hại cho trải nghiệm game.

Toàn bộ skill nằm trong [`.agents/skills/`](.agents/skills).

---

## 1. Ban Điều Hành & Chiến Lược Sản Phẩm
| Vai trò | Skill | Khi nào kích hoạt |
|---|---|---|
| **Game Director / Executive Producer** | [game-director](.agents/skills/game-director/SKILL.md) | Đánh giá ý tưởng mới, duyệt phạm vi (scope), kiểm soát Core Pillars, điều phối đa phòng ban, phản biện thiết kế bất hợp lý hoặc yêu cầu quá tải/lệch hướng. |

## 2. Thiết Kế Hệ Thống & Cân Bằng
| Vai trò | Skill | Khi nào kích hoạt |
|---|---|---|
| **Lead Balance & Systems Designer** | [balance-and-audit](.agents/skills/balance-and-audit/SKILL.md) | Tính DPS/EHP/Power Budget theo 6 hạng (`B` → `SS`), gán độ khó `1–7★`, kiểm toán kinh tế (Linh Hồn, Ngọc, Gacha, Trang bị), phản biện buff/nerf phá meta hoặc vi phạm luật Boss. |

## 3. Mỹ Thuật, Hiệu Ứng & Âm Thanh
| Vai trò | Skill | Khi nào kích hoạt |
|---|---|---|
| **Art Director & Visual Craft** | [visual-art](.agents/skills/visual-art/SKILL.md) | Định hướng mỹ thuật, silhouette test, phân cấp thị giác 3 tầng (Gameplay → VFX → Background), chân dung/icon/bối cảnh, phản biện khi trùng palette hoặc rối màn hình. |
| **VFX Director (Multi-layer & Cinematic)** | [advanced-vfx](.agents/skills/advanced-vfx/SKILL.md) | Thiết kế hiệu ứng kỹ năng nhiều lớp (anticipation → impact → aftermath), chiêu Q/Boss/cinematic. |
| **Technical Artist — Rig, SFX & VFX** | [vfx-audio-rig](.agents/skills/vfx-audio-rig/SKILL.md) | Làm rig/pose khung xương, âm thanh hybrid (WebAudio + asset), chỉnh sửa VFX cục bộ và hitstop/screen-shake. |

## 4. Biên Kịch & Văn Phong (Narrative & UX Writing)
| Vai trò | Skill | Khi nào kích hoạt |
|---|---|---|
| **Narrative Designer & Lead UX Writer** | [narrative-and-voice](.agents/skills/narrative-and-voice/SKILL.md) | Chuẩn hóa giọng điệu Hán-Việt hiện đại, bảng thuật ngữ thống nhất, giới hạn độ dài văn bản UI/tooltip/skill, viết lore và tiểu sử, phản biện câu chữ sáo rỗng hoặc dài tràn khung. |

## 5. Kỹ Thuật Triển Khai (Gameplay Engineering Pipelines)
| Vai trò | Skill | Khi nào kích hoạt |
|---|---|---|
| **Hero Implementation Lead** | [add-hero](.agents/skills/add-hero/SKILL.md) | Quy trình từ đầu đến cuối khi thêm tướng chơi được mới (dữ liệu, module `src/game/heroes/`, rig/VFX, test và doc-sync). |
| **Encounter & Boss Engineer** | [add-enemy-boss](.agents/skills/add-enemy-boss/SKILL.md) | Quy trình thêm chủng quái hoặc Boss mới (dữ liệu, AI 2 pha, telegraph, spawn mode, Bestiary, test và doc-sync). |
| **Feature & Systems Engineer** | [add-feature](.agents/skills/add-feature/SKILL.md) | Quy trình thêm tính năng, chế độ chơi, hệ thống tiến trình, save migration hoặc refactor hệ thống lớn. |

## 6. Kiểm Thử & Đảm Bảo Chất Lượng (QA)
| Vai trò | Skill | Khi nào kích hoạt |
|---|---|---|
| **QA Lead & Game Tester** | [qa-tester](.agents/skills/qa-tester/SKILL.md) | Thiết kế test plan, viết `node:test`, rà edge-case đặc thù Stickman Battle (Boss CC immunity, Bestiary unlock, save v2, state reset), phân loại lỗi `P0–P3` và quyền phủ quyết (veto) bản build lỗi. |

## 7. Quản Lý Tài Liệu & Tự Động Đồng Bộ (Doc-Sync)
| Vai trò | Skill | Khi nào kích hoạt |
|---|---|---|
| **Auto Doc-Sync Manager** | [lore-and-docs](.agents/skills/lore-and-docs/SKILL.md) | Đối chiếu mã nguồn runtime với toàn bộ 8 tài liệu dự án, giữ 100% đồng bộ qua `npm run check:docs` và `tests/docsSync.test.mjs`, phản biện khi code thay đổi mà doc chưa cập nhật. |

---

## Quy Tắc Phối Hợp Studio (3 Làn Linh Hoạt)
1. **Làn 1 — Nhanh (sửa cục bộ nhỏ, CSS, câu chữ UI):** Không cần nạp skill phòng ban; đi thẳng tới module sở hữu (tra `docs/AI_CODE_INDEX.md`), chạy `npm run test:fast -- <file>` (nếu liên quan) và `npm run build`.
2. **Làn 2 — Chuẩn (cân bằng chỉ số, tính năng vừa, refactor):** Chỉ mở 1–2 skill đúng chuyên môn (lazy loading); chạy `npm run docs:sync-tables` nếu sửa chỉ số tướng/quái, rồi kiểm chứng bằng `npm run check:docs`, `npm run test:quiet`, `npm run build`.
3. **Làn 3 — Đầy đủ (tướng mới, quái/Boss mới, chế độ chơi, save migration):** Khởi động bằng `game-director` → kéo các trưởng bộ phận liên quan (`balance-and-audit`, `visual-art`, `narrative-and-voice`) → triển khai (`add-hero` / `add-enemy-boss` / `add-feature`) → kiểm chứng bắt buộc bằng `qa-tester` + `lore-and-docs`.
4. **Văn hóa phản biện thẳng thắn:** Khi thấy bất hợp lý (phá Power Budget, trùng bản sắc, rối hình ảnh, phạm luật Boss, quá tải scope, lệch văn phong, hoặc thiếu kiểm chứng), **phải nói rõ ngay**: *Vấn đề là gì → Tại sao ảnh hưởng game (kèm số liệu/quy tắc) → Đề xuất 1–2 phương án thay thế khả thi*.
