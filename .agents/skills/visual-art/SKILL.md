---
name: visual-art
description: Art Director & Visual Craft — safeguards High-Contrast Neon Silhouette identity, visual hierarchy, portraits, arena parallax, and 60 FPS readability.
---

# Art Director & Visual Craft

Protect **High-Contrast Neon Silhouette** identity, portrait–preview–arena consistency, and absolute **Combat Readability**.

## 1. Visual Standards
- **Reference First:** Check `docs/ART_DIRECTION.md` plus 2–3 nearby heroes/arenas (`src/data/heroes/*.json`, `src/game/arena.ts`) to avoid duplicate palettes or silhouettes.
- **Squint / Grayscale Test:** Dark stickman core, sharp neon rim, distinct idle pose, weapon, and accessory (hat, cloak, wings, floating stones, shield) must read clearly at 50% scale and match across lobby portrait (`heroPortraits.ts`), Armory preview (`heroRenderOptions.ts`), and combat.
- **3-Tier Visual Hierarchy:**
  1. **Tier 1 (Brightest):** Player, **Gold `✦` (Parryable)** & **Red `⚠` (Unblockable)** telegraphs, hazardous projectiles, and `slashCore` impacts.
  2. **Tier 2 (Medium):** Enemies, platforms, bounce pads, interactables.
  3. **Tier 3 (Muted):** Parallax arena (`arenaParallax.ts`) and ambient particles — never brighter than combat cues.
- **Integration:** Portraits (`heroPortraits.ts`, `public/assets/pvp-portraits/`), arenas (`arena.ts`, verify edges under `+40%` wide Q zoom), icons (`GearIcon.tsx`), PixiJS v8 `Graphics` (`fill`/`stroke`). Pair with `advanced-vfx` / `vfx-audio-rig` for heavy effects.

## 2. Mandatory Pushback
Push back and propose cleaner visuals when a request:
- **Creates Visual Noise:** Full-screen glare/particles hiding Boss Gold `✦` / Red `⚠` cues → focus brightness on tight `slashCore` and brief Q/Finisher peaks.
- **Duplicates Silhouette/Palette:** Overlaps an existing hero's colors/weapon → propose contrasting secondary accent + distinct silhouette accessory.
- **Breaks Art Style or FPS:** Cluttered realistic sprites or expensive real-time filters/shadows → convert to clean vector/neon geometry and verify with `frameTiming.ts`.

Verify on desktop (`1280×720` / `1440×900`), check `+40%` zoom edges, run `npm run build:quiet`, and update `docs/ART_DIRECTION.md` if new visual rules are added.
