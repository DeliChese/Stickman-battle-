---
name: vfx-audio-rig
description: Rig poses, stickman animations, local PixiJS v8 VFX, and hybrid Web Audio/asset SFX tuning in Stickman Battle.
---

# Rig, Local VFX & Audio

For key art/silhouettes use `visual-art`; for multi-layer Q/Boss VFX use `advanced-vfx`.

- **Rig & Weapons:** Check `src/game/rig/` and `src/game/render/` before touching `rig.ts` or `fighterRenderer.ts`. Preserve crisp neon silhouettes and unique idle/weapon motion.
- **Combat Timing:** Sync wind-up, active, and recovery frames to `AttackSpec`. Tune `hitstop` (`0.025–0.09s`) and `shake` (`4–26`) by attack weight; place key mechanic cues directly on the fighter or arena.
- **Local VFX:** Use PixiJS v8 `Graphics` (`fill`, `stroke`) with bright core + clean edge; honor `stats.vfxScale` and release graphics/particles on expiry or reset.
- **Hybrid Audio:** Look up cues in `src/game/audio.ts` + `src/game/audio/*`; use real audio assets when present with Web Audio fallback for new cues, slight `pitchJitter` on repeats, and document paths in `public/audio/README.md`.
- **Verify:** Run `npm run build:quiet`, check rig toggle (`T`) if poses changed, and verify fallback SFX.
