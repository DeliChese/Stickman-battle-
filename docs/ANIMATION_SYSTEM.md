# Layered movement and variants

## Ownership
Gameplay owns state, motion, authoritative joints and hit tests. Compose visual offsets on a separate pose or temporary draw coordinates. Never write cosmetic recoil back into fighter.joints.

| Layer | Mask and timing |
|---|---|
| Base | Authored state pose, normalized action time |
| Balance | Feet and hips, velocity and landing |
| Aim | Active hand and forearm, current aim or shot path |
| Recoil | Firing hand only, impulse on each emitted shot |
| Secondary | Cloth, hat and ornaments, bounded lag |
| Response | Hit, stun and death supersede decorative movement |

## Variants
Use a deterministic cycle for idle and an action counter for preview. Blend with smooth envelopes that return to zero at both ends. Denrai rests, spins a revolver, then tips his hat. Suppress flourishes when aiming, reloading, attacking or down. Portraits use a fixed sample. Reuse the same attachment geometry on both facings.

## Verify
Inspect transition frames at normal speed and frame by frame. Test left and right, high and low aim, hitstop, skipped draws and immediate interruption. Stop drawing stale hands, trails and accessories after a state change. Check that variants leave the same range, hit results and simulation clock.
