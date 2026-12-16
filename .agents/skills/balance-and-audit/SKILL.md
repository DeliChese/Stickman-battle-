---
name: balance-and-audit
description: >-
  Use this skill when balancing character stats, tuning damage/cooldowns/Boss
  scaling, auditing code-vs-GDD discrepancies, or re-evaluating 1-to-7 star
  difficulty ratings in Stickman Battle.
---

# Workflow: Cân Bằng Chỉ Số & Đánh Giá Độ Khó (Balance & Audit)

Quy trình kiểm toán dữ liệu thực tế trong code, cân bằng PvE (Survival Waves / Boss Rush) và chấm lại thang độ khó 1–7★.

## Bước 1 — Trích xuất số liệu thực tế từ code
Luôn đọc trực tiếp từ mã nguồn thay vì chỉ tin tài liệu cũ:
1. `src/game/classes.ts`: `maxHp`, `armor`, `magicArmor`, `moveSpeed`, `damageMult`, `attackSpeedMult`, `cooldownMult`, `dodgeSpeedMult`, `energyGainMult`.
2. `src/game/attacks.ts`: `damage`, `duration`, `activeStart/activeEnd`, `recoveryCooldown`, `rangeX`, `heavy`, `energyGain`.
3. `src/game/engine.ts`: các hằng số cooldown thực tế (`baseSkillECooldown`, `baseSkillQCooldown`, `baseDodgeCooldown`), ghi đè theo tướng, thời lượng hiệu ứng, và cơ chế phạt.

## Bước 2 — Kiểm tra sai lệch Code ↔ GDD
1. Đối chiếu các con số mô tả trong `classes.ts` (`description`, `skills`) và `GAME_DESIGN_DOC.md` với logic thật trong `engine.ts` / `attacks.ts`.
2. Đặc biệt chú ý:
   - `attackSpeedMult > 1` = đánh **nhanh hơn** (`duration / attackSpeedMult`).
   - Các ghi đè cooldown riêng (ví dụ Aether Q = 17s, E = 10s).
   - Cơ chế phạt thực tế (thời gian khóa đánh, mất năng lượng, tự sát thương, mất hoa/vết).

## Bước 3 — Tính chuẩn DPS & khả năng sống sót PvE
1. **DPS chuỗi cơ bản:** `Tổng ST chuỗi / (Tổng thời lượng chuỗi / attackSpeedMult) × damageMult`.
2. **EHP (Máu hiệu dụng):** so sánh `maxHp` kết hợp `armor`, `magicArmor`, tốc chạy, `dodgeSpeedMult` và kỹ năng miễn nhiễm/hồi máu.
3. **Kiểm tra Boss Rush:** đảm bảo không tướng nào 1-shot Boss quá dễ (áp `bossMarkScale = 0.7` cho sát thương cộng dồn dấu) và không tướng nào bị phế hoàn toàn khi Boss miễn choáng/kéo.

## Bước 4 — Chấm điểm độ khó theo thang 1–7★
Đánh giá mỗi tướng trên 4 trục (1–5 điểm mỗi trục):
1. **Thao tác & Ngắm (Execution/Aim):** có auto-aim hay phải tự vẽ/tự căn góc/tự quay mặt?
2. **Căn nhịp (Timing):** có cửa sổ khung hình chặt (Perfect Dodge, Nhất Thiểm, Vùng Xanh đồng xu)?
3. **Quản lý đa luồng (Resource/Multi-entity):** bao nhiêu tài nguyên/thực thể phải theo dõi đồng thời?
4. **Mức độ trừng phạt (Punishment):** đánh hụt / sai nhịp / dính 1 đòn bị phạt nặng tới đâu?

Ánh xạ sang thang sao:
- `2★`: Nhập môn, ít phạt, cơ chế trực quan.
- `3★`: Chiến thuật, có điểm yếu rõ hoặc cần combo/phản công.
- `4★`: Kỹ thuật, quản lý thêm thực thể phụ hoặc quỹ đạo.
- `5★`: Kỹ năng cao, đa nhiệm tài nguyên/đổi dạng, phạt nặng khi hụt.
- `6★`: Siêu khó, không auto-aim, dễ mất trạng thái khi dính đòn.
- `7★`: Cực hạn, yêu cầu phản xạ khung hình / vẽ giao điểm / sai là trả giá ngay.

## Bước 5 — Ghi nhận thay đổi
Cập nhật đồng thời `src/game/classes.ts`, `src/game/attacks.ts` và `GAME_DESIGN_DOC.md`, sau đó chạy `npm run build`.
