---
name: advanced-vfx
description: Multi-layer VFX engineering for hero ultimates, Boss hazards, finishers, and cinematics in PixiJS v8 without hurting combat readability or 60 FPS.
---

# Advanced Multi-Layer VFX

1. **Concept & Sync:** Check `docs/ART_DIRECTION.md` and confirm state, origin, hitbox radius, and `AttackSpec` keyframes before drawing.
2. **3-Beat Rhythm (`Telegraph → Impact → Decay`):** Telegraph clearly marks direction/danger zone; impact puts max luminance on a tight `slashCore` + brief hit flash; trails/particles/shake stay restrained. Hazard & Unblockable (`⚠`) cues must remain readable by shape/rhythm even under reduced VFX.
3. **Architecture:** Put shared effects in `src/game/vfx.ts`, hero-specific renders in `src/game/render/`, finishers in `styleAndFinisher.ts`, and LAN-visible effects in `localPvpVfx.ts`. Keep damage/timing authoritative in gameplay, never in VFX.
4. **PixiJS v8 & Perf Discipline:** Use v8 `Graphics` (`fill`/`stroke`), honor `stats.vfxScale`, cap live particle counts, pool/cleanup on expiry or match reset, and provide clean fallback when WebGL filters are unavailable.
5. **Verification:** Run `npm run build:quiet`; check hit, whiff, rapid recast, hazard overlap, and FPS/P95 via `frameTiming.ts` for heavy effects.
