# STICKMAN BATTLE — NEW HERO SPECIFICATION: TAKII-RO (`takiiro`)

> **Target Stack:** PixiJS v8 (WebGPU preferred / WebGL fallback), Spine 2D, GSAP (`gsapMotion.ts` for VFX/Camera/UI only), JSON Data Registry, React Shell, `advance-vfx` pipeline.
> **Scope:** Full technical, combat, progression, PvP LAN, and multi-color `advance-vfx` art specification for the 25th playable hero, **TAKII-RO** (Tier `SS`).

---

## 1. Architecture Constraints & File Scope

Keep `src/game/engine.ts` strictly as an orchestrator; implement Takii-ro cleanly across dedicated modules:

* **Hero & Attack Data:** `src/data/heroes/takiiro.json`, `src/data/attacks/takiiro.json` (or matching attack registry entries).
* **Hero Logic:** `src/game/heroes/takiiro.ts` (beam stacking, `[E]` pin/pull, `[R]` spatial buff & 6s Stone Sphere internal CD, `[Q]` zero-g zone & meteor).
* **Tier & Progression:** `src/game/heroTierSystem.ts` (register `takiiro` in `SS` pool with Cinematic enabled, Gacha / 40 Shards only) and `src/game/heroProgression.ts` (Lv.1–Lv.5 curve targeting `~1100` power + custom passives).
* **HUD & Minimap:** `src/game/features/heroStatusPills.ts` (pills for `[R]` buff timer, `6s` Stone Sphere ICD, `[E]` pin warning, Passive armor shred), `src/game/features/heroSkillHints.ts`, `src/game/features/minimap.ts`, `src/components/Minimap.tsx` — strictly use polymorphic `statusPills[]`; do **not** add flat per-hero fields to `HudSnapshot`.
* **Rig, Art & VFX:** `src/game/rig.ts` (Portrait, Armory Preview, Combat Rig consistency) and `advance-vfx` modules.
* **Multiplayer & PvE Compliance:** Sync all beam marks, `[E]` pulls, `[R]` buff states, Stone Sphere sequences, `[Q]` zero-g zones, and meteor impacts over PvP LAN (`localPvpDuel.ts` / `localPvpClient.ts`), and strictly enforce Boss PvE CC rules.

---

## 2. Hero Identity, Tier & Base Stats (`src/data/heroes/takiiro.json`)

| Field | Value |
|---|---|
| **ID / Name** | `takiiro` / **TAKII-RO** |
| **Title (VN)** | *Chúa Tể Trọng Lực* |
| **Voice Line (VN)** | *“Trọng lực ở đây do ta quyết định.”* |
| **Tier** | **SS** (Gacha / 40 Shards only · Cinematic enabled · Lv.5 target power `~1100` · Upgrade cost: `90 / 160 / 255 / 390` = `895` Emerald) |
| **Role** | **Đa Năng (`hybrid`)** |
| **Damage Type** | `hybrid` (ranged beams & meteor lean magic; pull slam & stone sphere lean physical) |
| **Difficulty** | **★★★★★★☆ (`6★` — Siêu Khó)** |
| **Ratings** | Power **`9/9`** · Mobility **`6/9`** |
| **Weapon** | Ấn Chú Trọng Lực & Mảnh Hắc Diện Thạch (`gravity_sigil`) |
| **Primary Color** | `#22c55e` (Luminous Emerald Green) |
| **Description (VN)** | *"Pháp sư kiêm đấu sĩ trọng lực lơ lửng trong áo choàng mũ trùm, cấu rỉa tia xanh 15m, kéo ghim chí mạng, hóa đòn đánh không gian đập thạch cầu và thả thiên thạch vùng không trọng lực."* |

### Base Stats (Lv.1, Ungeared)

| HP | ATK | Armor | Magic Res | Crit | Crit DMG | Move Speed | DMG× | Atk Spd× | CD× | CD E | CD R | CD Q | Range× | Dodge× | Energy× |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `225` | `30` | `11` | `17` | `22%` | `175%` | `376` | `1.08` | `1.04` | `1.0` | `11s` | `18s`* | `22s` | `1.08` | `1.10` | `1.06` |

*\*Note: `[R]` cooldown (`18s`) begins **after** its `12s` active buff duration expires.*

---

## 3. Combat Kit & Mechanics (`src/game/heroes/takiiro.ts`)

### 🌀 Passive — Xiềng Trọng Lực (*Gravity Shackles*)
* **Ranged Beam Stacking:** In base form, Basic Attacks fire a fast luminous green beam up to **`15m` (`750px`)** toward the cursor.
* **6-Stack Detonation:** Landing **`6` beams** on the same target triggers **Root (`1.5s`)** and shreds **`-12%` Armor & Magic Res for `4.0s`** (scales to **`-18%`** at Lv.2).
* **Boss PvE Rule:** Converts hard Root into a **`25%` Slow (`1.5s`)**, while still applying the full `-12%` / `-18%` Armor & Magic Res shred.

### 🗡️ Basic Attack (`LMB`)
* **Base Form (Mage):** Rapid `15m` green energy beam aimed at cursor (`screenToWorld`), building Passive stacks and Energy.
* **`[R]` Buff Active (Fighter):** Switches to a fast **3-hit Spatial Fist melee combo** (`+12%` Attack Speed, enhanced Posture Break).

### ✨ Skill 2 (`[E]`) — Ấn Kéo Vô Hình (*Invisible Gravity Pull*, CD `11s`)
* **Targeting & Telegraph:** Takii-ro raises one hand, manifesting a glowing green sigil ring. The pinned target (enemy nearest the cursor within `14m`, prioritizing targets with Passive stacks) displays a crisp green warning ring for **`0.28s`**.
* **Execution:** Telekinetically pulls the target directly in front of Takii-ro and slams them into the ground. The slam is a **Guaranteed Crit (`100%` Crit Rate)** with **`+25%` bonus Crit DMG**.
* **Boss PvE Rule:** Bosses are immune to forced displacement; instead, Takii-ro triggers an instant localized gravity crush directly on the Boss (or pulls Takii-ro to the Boss), still dealing the full **`100%` Crit + `25%` Crit DMG** burst and a `25%` Slow.

### ⚡ Skill 3 (`[R]`) — Không Gian Lực Trường (*Spatial Strike Field*, Buff `12s` · CD `18s` post-buff)
* **Buff Activation:** Activates **Spatial Strike** mode for **`12.0s`**, converting `LMB` into Spatial Fist melee combos and unlocking the **Stone Sphere Slam** passive trigger (**`6.0s` internal cooldown**, max `2` triggers per `12s` buff).
* **Stone Sphere Slam (Shortened `~1.25s` Sequence):**
  1. **Starter Punch (`Yellow ✦` Parryable):** Can be Active-Deflected within the standard `0.24s` parry window.
  2. **Zero-G Float (`0.45s`):** On hit, launches the enemy into weightless suspension.
  3. **Spin & Toss (`0.40s`):** Takii-ro grabs the target's leg, spins once, and hurls them upward.
  4. **Obsidian Sphere Slam (`0.40s`):** Uses both hands to condense floating obsidian-green spatial rock shards around the target into a stone sphere, slamming it into the ground for AoE damage and a **`1.0s` Stun**.
* **Terrain & Boss PvE Rules:**
  * Because the sphere condenses from spatial rock shards rather than requiring solid ground geometry, it functions seamlessly on breakable Void Tower floating rocks.
  * Against Bosses, skips the grab/spin cutscene and immediately crushes the Boss with a detonating Stone Sphere dealing heavy damage, high Posture Break, and `25%` Slow (`2.0s`).

### ☄️ Ultimate (`[Q]`) — Thiên Thạch Vô Trọng (*Zero-G Meteor*, `100` Energy · CD `22s`)
* **Zero-G Zone:** Places a Zero-Gravity Zone at the cursor (max cast range **`10m` / `500px`**, zone radius **`4m` / `200px`**), suspending enemies inside and disrupting movement for **`2.2s`**. *(PvP counterplay: affected enemies can still use dash/blink escapes such as Kohano `[F]`, Nagozae `[E]`, etc. to exit the impact center).*
* **Airborne Cast & Vulnerable Shield:**
  * Takii-ro levitates upward and expands camera view range by **`+40%`** (smooth GSAP easing over `defaultGameplayZoom`, clamped strictly inside the `5000px` arena bounds and reflected in `Minimap.tsx`).
  * **No Invulnerability:** Takii-ro can still be hit and interrupted/damaged normally while airborne, gaining **only a temporary shield equal to `15%` of current HP** (scales to `22%` at Lv.5; expires immediately upon landing).
* **Meteor Impact (`Red ⚠` Unblockable):** Summons a massive obsidian-green meteor crashing into the Zero-G Zone, dealing devastating AoE damage and heavy Posture Break.

---

## 4. Custom Lv.2–Lv.5 Progression Passives (`src/game/heroProgression.ts`)

| Level | Passive Name (VN) | Gameplay Effect |
|---|---|---|
| **Lv.2** | **Áp Suất Xuyên Giáp** | Passive Armor & Magic Res shred increases from **`12%` → `18%`** for `4.0s`; each Basic beam hit restores `+1.5` bonus Energy. |
| **Lv.3** | **Trọng Lực Trùng Phạt** | `[E]` slam gains `+20%` Posture Break; hitting a target currently afflicted by Passive armor shred reduces `[E]` cooldown by `1.5s`. |
| **Lv.4** | **Lõi Đá Không Gian** | While `[R]` buff is active, gain `+5%` Lifesteal and `-6%` Cooldown Reduction on all skills; Stone Sphere Slam deals `+18%` bonus damage. |
| **Lv.5** | **Thức Tỉnh · Thiên Thể Hủy Diệt** | `[Q]` Zero-G Meteor gains `+24%` damage; airborne shield scales from `15%` → **`22%` of current HP**; targets hit by the meteor core immediately receive the full **`18%`** armor shred for `4.0s`. |

---

## 5. Multi-Color Core Artwork & `advance-vfx` Direction

Apply consistently across **Portrait, Armory Preview, and Combat Rig**, preserving grayscale readability per `ART_DIRECTION.md`:

* **Distinct Silhouette:**
  * **Long tattered hooded cloak** flowing weightlessly as Takii-ro levitates slightly off the ground (clearly distinct from Kohano's short street hoodie and Moutte's electric wings).
  * **3–4 small orbiting obsidian rock shards** rotating gently around Takii-ro's shoulders/back — instant silhouette identifier even in grayscale.
* **Multi-Color Core Palette:**
  * **Cloak Core:** Deep midnight indigo (`#0f172a` / `#1e1b4b`) layered with dark emerald inner panels (`#064e3b`) so the body has rich multi-tone depth rather than flat black.
  * **Luminous Accents:** Bright emerald-neon cloak trims, floating aura wisps, and eye-glow beneath the hood (`#22c55e` / `#4ade80`), distinct from Futugo's sprout-lime (`#c0f46f`) and Kazetsu's wind-chartreuse (`#bef264`).
  * **Cosmic Contrast:** Obsidian-gray rock shards (`#1f2937`) veined with luminous green (`#4ade80`) and **cosmic violet fracture lines** (`#a855f7`) — separating Takii-ro's gravity stones from Aodawa's earthy brown rock (`#e9ab79`).
* **`advance-vfx` Three-Layer Passes (60 FPS LAN-Safe):**
  * **Basic Beam & Passive:** Crisp `slashCore` mint-white (`#dcfce7`), `slashMid` emerald gradient (`#22c55e` → `#10b981`), `slashOuter` soft forest glow; 6-stack root snaps interlocking green gravity rings around the target's feet.
  * **`[E]` Pull & Slam:** Rotating arcane green ring at Takii-ro's palm linked by a subtle distortion tether to the `0.28s` target ring, culminating in a high-contrast emerald/violet radial shockwave on the guaranteed-crit slam.
  * **`[R]` Spatial Buff & Stone Sphere:** Orbiting shards ignite and accelerate around Takii-ro's fists; Stone Sphere Slam uses fast chromatic motion smears during the `1.25s` sequence and shatters into glowing obsidian-green fragments on ground impact.
  * **`[Q]` Zero-G Meteor Climax:** Rising emerald anti-gravity dust particles inside the `4m` zone, translucent emerald-violet shield shell around airborne Takii-ro (`15%` current HP), `Red ⚠` ground target reticle, and a multi-ring ionized meteor crash with brief GSAP screen shake.

---

## 6. Verification & Acceptance Checklist

1. **Power & Economy:** Confirm `takiiro` registers as `SS` (Gacha / 40 Shards, Cinematic enabled, `895` total Emerald) and reaches `~1100` power at Lv.5 in `heroProgression.ts`.
2. **Combat & Boss Parity:** Verify `6`-stack root + `-12%` (`-18%` at Lv.2) shred, `[E]` `100%` Crit + `25%` Crit DMG, `[R]` `12s` buff / `18s` post-buff CD / `6s` Stone Sphere ICD (`~1.25s` animation, parryable starter), and all Boss PvE fallback behaviors.
3. **Airborne `[Q]` & Camera:** Verify `+40%` camera zoom during `[Q]` stays clamped to `5000px`, updates `Minimap.tsx` cleanly, grants **no** invulnerability (only `15%`/`22%` current HP shield), and restores zoom on landing/death/reset.
4. **LAN Sync & Tests:** Confirm PvP LAN syncs all beams, pulls, stone spheres, and meteor zones at `60 FPS` without adaptive-res drops; run `npm test` and regenerate `HERO_AND_GEAR_FULL_REFERENCE.md`.