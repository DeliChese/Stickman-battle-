# Synchronization

## Authority
| Surface | Input | Failure to prevent |
|---|---|---|
| Weapon and tracer | Emitted shot endpoints | Aim reconstructed from screen pixels |
| Impact | Resolved damage | Hit spark on dodge, block or whiff |
| Rig | State time, duration and fired count | Independent wall clock for firing |
| Camera | Existing gameplay camera and zoom | Second transform on world VFX |
| HUD | Engine HUD snapshot and skill hints | Local timer inventing readiness |
| Portrait and preview | Shared palette, rig and render options | Stale fallback or duplicated art |
| Remote fighter | Replicated state or simulated attack | Extra damage or duplicated effects |

## Sequence
Trace action dispatch, state tick, hit resolution, world draw and HUD. Inspect custom tick branches before relying on AttackSpec. Share phase boundaries and capture the exact path at emission. Keep simulation live on skipped draws. Render the latest valid pose after catch-up. Age effects once per simulation step.

Denrai's first shot starts at 16% and the firing window ends at 72%. The sight predicts geometry only. Emit one tracer per shot, including multiple shots processed in one tick. Holster the second gun during recovery. Hide dead and concealed targets.

## Failure cases
Check hitstop, slow motion, pause, cancellation, respawn, round reset, PvP and LAN. Use existing network paths. Missing remote aim must fall back to a stable pose. Never infer a hidden target or manufacture remote hits.

## Denrai reference
- Change surface colors in marksmen.json. Optional coreShadow and coreHighlight fall back to core. scarfPrimary carries leather and slashOuter carries brass.
- Edit the idle cycle, preview turn and recoil in rig/denraiMotion.ts. Attachment geometry lives in render/denraiVisuals.ts and the eye, hat and duster share one moving frame.
- Adjust sight and trace geometry in render/denraiEffects.ts. Keep phase timing in DENRAI_Q and the reload duration in DENRAI_REVOLVER. Reuse the beam expiry queue and cap visible shards without shifting duel randomness.
- HUD follows the independent reload timer even after locomotion resumes. Keep the cylinder and coin gauge scoped to Denrai in components/hud/denraiHud.css.
- Run tests/denrai.test.mjs and profile:render. In Training, overlap both warning types with the third shot and verify that the overhead symbols clear the sight and damage text.
