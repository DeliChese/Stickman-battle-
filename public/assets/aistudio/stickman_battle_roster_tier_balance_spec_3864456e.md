# STICKMAN BATTLE — ROSTER TIER, DIFFICULTY & BALANCE UPDATE SPEC

> **Scope:** Roster-wide standardization of Tiers, Difficulty ratings, Power/Mobility ratings, outlier base stats (`ronin`, `alkone`), tier-shift progression alignment, and custom Lv.2–Lv.5 passives for the 4 remaining template heroes (`futugo`, `aodawa`, `moutte`, `achiko`).
> **Note:** `kohano` and `enader` reworks are already completed and are excluded from kit/art changes below (only listed in the summary table for full-roster reference).

---

## 1. Architecture Constraints & Target Files

Keep `src/game/engine.ts` strictly as an orchestrator and confine all edits to data, tier, and progression modules:

* **Hero Data JSONs:** `src/data/heroes/*.json` (update `tier`, `difficulty`, `difficultyLabel`, `powerRating`, `mobilityRating`, and base stats for `ronin` / `alkone`).
* **Tier & Economy Registry:** `src/game/heroTierSystem.ts` (update tier lists, direct-buy Souls eligibility, and cinematic unlock flags for `S+/SS`).
* **Progression Registry:** `src/game/heroProgression.ts` (re-align Lv.5 target power curves for tier-shifted heroes + `ronin`/`alkone`, and replace generic template passives for `futugo`, `aodawa`, `moutte`, `achiko`).
* **Reference Sync:** Regenerate `HERO_AND_GEAR_FULL_REFERENCE.md` after applying updates so runtime and docs stay in sync.

---

## 2. Roster-Wide Tier, Difficulty & Rating Table (24 Heroes)

**New Tier Distribution:** `4 SS` · `6 S+` · `6 S` · `3 A+` · `2 A` · `3 B` (10 Gacha/Shard-only heroes, 14 direct-buy Souls heroes).
**Difficulty Scale (`1★–7★`):** Strictly measures mechanical execution and cognitive load — completely decoupled from Tier strength.

| ID | Role | Tier (Old→New) | Diff (Old→New) | Diff Label (VN) | Power / Mob (`/9`) | Action / Notes |
|---|---|---|---|---|---|---|
| `enader` | `marksman` | SS → **SS** | 6★ → **4★** | Đột Kích | 9 / **4** | *Rework done* — align rating/diff only if not yet set. |
| `zhiming` | `mage` | SS → **SS** | 7★ → **7★** | Cực Hạn | 9 / 6 | Unchanged. |
| `chind` | `assassin` | SS → **SS** | 7★ → **7★** | Cực Hạn | **9** / **8** | Rating bump to match SS ceiling & 34-petal mobility. |
| `mujinkafu` | `assassin` | SS → **SS** | 7★ → **7★** | Cực Hạn | **9** / **9** | Rating bump to match no-auto-aim / 9-slash SS ceiling. |
| `chronos` | `mage` | S → **S+** | 5★ → **5★** | Chiến Thuật | **8** / 6 | Promoted to S+ (70% HP rewind + global 1.5s time-stop); Gacha/Shard-only + Cinematic. |
| `kohano` | `assassin` | S+ → **S+** | 6★ → **5★** | Săn Lẻ | 8 / **9** | *Rework done* — align rating/diff only if not yet set. |
| `kensei` | `fighter` | S+ → **S+** | 6★ → **6★** | Siêu Khó | 8 / 6 | Unchanged. |
| `moutte` | `mage` | S+ → **S+** | 6★ → **4★** | Đột Kích | 9 / **8** | Lower diff (Q lock-on bypasses dodge), raise mobility (`24m` blink on `4.5s` CD). |
| `juraen` | `hybrid` | S+ → **S+** | 6★ → **6★** | Siêu Khó | 8 / 6 | Unchanged. |
| `alkone` | `assassin` | SS → **S+** | 5★ → **6★** | Siêu Khó | **8** / **7** | Demoted to S+; higher diff for strict `[E]`/`[R]` dagger routing; gets speed buff below. |
| `achiko` | `hybrid` | SS → **S** | 6★ → **4★** | Tâm Ngắm | **8** / **6** | Demoted to S (`12,750` Souls buyable, no Cinematic); clean, straightforward marksman kit. |
| `tfuneon` | `hybrid` | A+ → **S** | 5★ → **5★** | Kỹ Năng Cao | **8** / 5 | Promoted to S (`12,750` Souls); overloaded defensive/stance kit outweighs A+. |
| `ronin` | `fighter` | S+ → **S** | 3★ → **3★** | Cân Bằng | 8 / 5 | Demoted to S (`12,750` Souls, no Cinematic); gets Lv.1 base stat nerf below. |
| `nagozae` | `assassin` | S → **S** | 5★ → **5★** | Tốc Biến | 7 / 9 | Unchanged. |
| `denrai` | `marksman` | S → **S** | 5★ → **5★** | Căn Nhịp | **8** / **7** | Rating bump to reflect coin-shot burst & `[E]` stealth `+50%` speed kiting. |
| `gnyx` | `summoner` | S → **S** | 4★ → **6★** | Kỹ Thuật | 7 / 5 | Diff raised (dual-position micro, `[R]` toggle, string-pinch stun, 3s CD-free pull). |
| `takayo` | `fighter` | S → **A+** | 4★ → **3★** | Chiến Thuật | 8 / 4 | Demoted to A+ (`7,200` Souls); straightforward juggernaut gameplay. |
| `aodawa` | `fighter` | S → **A+** | 7★ → **3★** | Chiến Thuật | 8 / 4 | Demoted to A+ (`7,200` Souls); major diff correction from 7★ → 3★. |
| `oceanor` | `summoner` | A+ → **A+** | 4★ → **3★** | Kỹ Thuật | **7** / 5 | Lower diff; linear, beginner-friendly summoner kit. |
| `veldris` | `marksman` | A → **A** | 5★ → **4★** | Tâm Ngắm | **7** / 7 | Slight diff & power calibration for mid-tier marksman. |
| `huyiyang` | `marksman` | A → **A** | 4★ → **3★** | Bùng Nổ | 7 / 6 | Slight diff reduction (forgiving AoE firecrackers). |
| `aether` | `mage` | A → **B** | 3★ → **2★** | Nhập Môn | **6** / 5 | Demoted to B (`1,800` Souls); accessible starter-tier mage alongside `futugo`. |
| `futugo` | `mage` | B → **B** | 3★ → **2★** | Nhập Môn | 6 / 4 | Lower diff to match starter-tier simplicity. |
| `kazetsu` | `assassin` | B → **B** | 2★ → **2★** | Nhập Môn | 6 / 8 | Unchanged default starter hero. |

---

## 3. Outlier Base Stat & Tier-Shift Progression Adjustments

### 3.1. `ronin` (`src/data/heroes/ronin.json` + `heroProgression.ts`)
Ronin's Lv.1 base stats (`280 HP`, `38 ATK`, `32 Armor`, `20 MR`, `1.32 DMG×`) currently outperform SS heroes in Lv.1 trial/PvP matches before being artificially choked by low growth scaling (`+30% HP / +28% ATK`).
* **Base Stats Rebalance:**
  * `HP`: `280` → **`255`**
  * `ATK`: `38` → **`31`**
  * `Armor`: `32` → **`22`**
  * `Magic Res`: `20` → **`15`**
  * `DMG×`: `1.32` → **`1.12`**
  * *(Keep `Crit: 22%`, `Crit DMG: 172%`, `Move Speed: 364`, `Attack Speed×: 1.04`, `CD E: 5.4s`, `CD Q: 9.6s`, `Range×: 1.1`, `Dodge×: 0.94`, `Energy×: 1.0`.)*
* **Growth Curve:** Re-open Lv.1 → Lv.5 growth to standard S-tier scaling (approx. `+45% HP`, `+46% ATK`, `+18 Armor`, `+12 MR`) so Lv.5 lands cleanly on the S-tier power target (`~980`).

### 3.2. `alkone` (`src/data/heroes/alkone.json` + `heroProgression.ts`)
Alkone's walking speed (`315`) is currently the slowest in the entire game — slower than heavy bruisers `aodawa` (`340`) and `takayo` (`348`), making neutral movement feel sluggish when `[E]` is on cooldown.
* **Base Stats Rebalance:** `Move Speed`: `315` → **`370`** (`+55` base speed).
* **Growth Curve:** Recalibrate Lv.5 power curve from SS (`1105`) down to S+ target (`~1005`) and Emerald costs from SS (`895` total) to S+ (`668` total).

### 3.3. Tier-Shift Progression Alignment (`heroProgression.ts`)
Recalculate Lv.5 growth curves and Emerald upgrade tables for all 8 tier-changed heroes so every hero matches its new tier target (`B ~840`, `A ~900`, `A+ ~935`, `S ~980`, `S+ ~1005`, `SS ~1100`):
* **Upgraded:** `chronos` (`S → S+`), `tfuneon` (`A+ → S`).
* **Downgraded:** `alkone` (`SS → S+`), `achiko` (`SS → S`), `ronin` (`S+ → S`), `takayo` (`S → A+`), `aodawa` (`S → A+`), `aether` (`A → B`).

---

## 4. Custom Lv.2–Lv.5 Progression Passives (`src/game/heroProgression.ts`)

Replace the generic placeholder template (*Cường Hóa Kỹ Năng I / Phá Giáp Thế / Nhịp Giao Tranh / Thức Tỉnh Cấp 5*) on the remaining 4 heroes so all 24 heroes have bespoke progression kits.

### 4.1. `futugo` (B — Mage)
| Lv | Passive Name (VN) | Gameplay Effect |
|---|---|---|
| Lv.2 | **Mầm Nảy Rễ Sâu** | Seed detonations deal `+12%` bonus damage and Seed mark duration extends from `5.0s` → `6.0s`. |
| Lv.3 | **Bụi Gai Cứng Cáp** | `[E]` Bramble Shield durability increases from `80` → `105` and reflects light magic damage to melee attackers hitting the bush. |
| Lv.4 | **Sinh Lực Rừng Xanh** | `-5%` Cooldown Reduction and `+1.5` bonus Energy on each Basic seed hit. |
| Lv.5 | **Thức Tỉnh · Cổ Thụ Bừng Nở** | `[Q]` Ancient Roots gains `+18%` damage and deals `+18%` bonus Posture Break against targets with `3` Seed stacks. |

### 4.2. `aodawa` (A+ — Fighter)
| Lv | Passive Name (VN) | Gameplay Effect |
|---|---|---|
| Lv.2 | **Đại Đao Trầm Trọng** | Basic attack true-damage proc chance increases from `25%` → `32%` and the final thrust deals `+18%` Posture Break. |
| Lv.3 | **Dư Chấn Thạch Trấn** | `[E]` Stone Slam burst damage increases by `+16%` and slow duration extends by `+1.0s` (`3.0s` → `4.0s`). |
| Lv.4 | **Thế Núi Vững Chắc** | `-6%` Cooldown Reduction; each active Mountain Stance stack grants `+4` Armor and `+4` Magic Res (up to `3` stacks). |
| Lv.5 | **Thức Tỉnh · Địa Mạch Sụp Đổ** | `[Q]` Earth Vein Pillar gains `+20%` bonus damage when consuming Mountain Stance stacks, plus `+4%` Lifesteal on heavy hits. |

### 4.3. `moutte` (S+ — Mage)
| Lv | Passive Name (VN) | Gameplay Effect |
|---|---|---|
| Lv.2 | **Tia Sét Liên Hoàn** | Basic Lightning Bolts gain `+14%` magic damage and restore `+1.8` bonus Energy per hit. |
| Lv.3 | **Vệt Điện Quá Tải** | `[E]` Thunderstep trail ticks deal `+20%` bonus damage and `[E]` shield scales from `10%` → `13%` Max HP. |
| Lv.4 | **Đôi Cánh Lôi Quang** | `-6%` Cooldown Reduction across all skills and `+18%` Posture Break on `[E]` direct dash impact. |
| Lv.5 | **Thức Tỉnh · Thiên Lôi Phán Quyết** | `[Q]` Thunder Griffin gains `+22%` damage and deals `+15%` bonus Crit DMG against slowed targets. |

### 4.4. `achiko` (S — Hybrid Marksman / Summoner)
| Lv | Passive Name (VN) | Gameplay Effect |
|---|---|---|
| Lv.2 | **Mắt Ưng Truy Dấu** | Targets afflicted with Hunt Mark take `+12%` bonus damage from arrows and `[E]` Hawk Pursuit. |
| Lv.3 | **Móng Vuốt Rách Giáp** | `[E]` Hawk Pursuit bleed damage increases by `+20%` and adds `+18%` Posture Break. |
| Lv.4 | **Cung Thủ Vân Lâm** | `-6%` Cooldown Reduction and extends `[Q]` post-shot attack speed / lifesteal buff from `5.0s` → `6.5s`. |
| Lv.5 | **Thức Tỉnh · Đại Tiễn Xuyên Mây** | `[Q]` Sky Hunt great-arrow gains `+22%` damage and refunds `15%` Energy when hitting a Hunt-Marked target. |

---

## 5. Verification & Save-Compatibility Checklist

1. **Save Migration Safety:** Verify existing player saves (`relicsAndSave.ts`) retain owned heroes, levels, copies, and shards cleanly when a hero changes tier (e.g., an already-owned `ronin` or `achiko` keeps its current Lv without crashing Emerald cost lookups).
2. **Gacha & Shop Integrity:** Confirm `heroTierSystem.ts` gacha probabilities still sum to `100%`, `chronos` moves to Gacha/Shard-only with Cinematic enabled, and `achiko`/`ronin`/`takayo`/`aodawa`/`aether` appear in direct-buy shop at their updated tier Souls prices.
3. **Power Target Audit:** Verify Lv.5 total power in `heroProgression.ts` stays within `±15` points of each tier target across all 24 heroes.
4. **Test Suite & Reference Doc:** Run `npm test` (including `tests/minimap.test.mjs` and `tests/frameTiming.test.mjs`) and regenerate `HERO_AND_GEAR_FULL_REFERENCE.md`.