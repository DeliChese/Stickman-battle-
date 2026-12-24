---
name: balance-and-audit
description: Lead Balance & Economy Designer — audits DPS/TTK/EHP, B-to-SS Power Budgets, Boss scaling, Gacha/Gold/Emerald economy, and pushes back on power creep.
---

# Balance & Systems Audit

Maintain skill-rewarding combat, long-term progression, and zero power creep across PvE and LAN PvP.

## 1. Live Audit Sources & Formulas
- **Runtime Sources:** `src/data/heroes/*.json`, `src/data/attacks/*.json`, `src/game/heroes/<id>.ts`, `heroProgression.ts`, `heroTierSystem.ts`, `gearCatalog.ts`, `gearEngine.ts`, `pveBalance.ts`, `src/config/balanceRules.ts`.
- **True DPS:** `Total Chain Damage (with damageMult + avg crit) / Total Duration (duration / attackSpeedMult + recovery/reload)`.
- **Effective HP (EHP):** `HP / (1 - armor / (armor + K))` (`K = 100` classic; `K = 200` Map 6–8; same for `magicArmor`).
- **PvE Boss Audit:** Always verify both normal targets and Bosses (hard CC → `25%` slow, mark detonation × `bossMarkScale = 0.7`, `stageFlinchScale = 0.4`).

## 2. 6-Tier Power Budget (`HERO_PROGRESSION_REGISTRY`, Lv.5 Tolerance `±15`)
Verified by `tests/rosterTierBalance.test.mjs` (no `C` tier):
- `B ~840` (`1,800` Gold · `182` Emeralds Lv.1→5) | `A ~900` (`3,900` · `261`) | `A+ ~935` (`7,200` · `357`)
- `S ~980` (`12,750` · `493`) | `S+ ~1005` (Recruit/40 Shards · `668`) | `SS ~1100` (Recruit/40 Shards · `895`)
- **Difficulty (`1–7★`):** Score on aim/execution, timing, resource/entity tracking, and mistake penalty (`2★` starter → `7★` extreme).

## 3. Mandatory Pushback Triggers
Push back with comparative numbers before coding when a request:
1. **Creates an Overloaded Kit:** Fighter durability (`≥255 HP`, `≥20 ARM`) + Assassin speed (`≥405 SPD`) + range + long stun/invulnerability. → Require trade-offs (HP/CD cut, temporary shield, or Gold `✦` counterplay window).
2. **Breaks Boss Laws or Tier Ceilings:** Hard-stunning Bosses, removing `bossMarkScale = 0.7`, or exceeding Lv.5 Power Rating (`>±15`). → Reward Parry/Perfect Dodge/stacks instead of raw stat inflation.
3. **Enables Stunlock / Unfair LAN PvP:** Zero-telegraph hits or CC duration ≥ cooldown. → Require `≥0.24s` Gold `✦` or `≥0.45s` Red `⚠` telegraph, ICD, and escape counterplay.
4. **Corrupts Gacha/Economy:** Drop rates ≠ `100.00%`, non-monotonic tier rates (`SS < S+ < S < A+ < A < B`), or direct-buying `S+`/`SS`.

## 4. Proposal Format & Gate
Document: **Current → Proposed → Math (DPS/EHP/TTK) → PvE/Boss/LAN Impact → Counterplay**.
Finish with: `npm run docs:sync-tables`, `npm run check:docs`, `npm run test:fast -- tests/rosterTierBalance.test.mjs`, and `npm run verify:fast`.
