# Character and environment craft

## Character
Start with a thumbnail at combat scale. Assign one dominant shape, a counterweight and a small moving accent. A hat and low holster should identify Denrai without a label. Leave negative space between arms and torso. Compare two neighbors in the roster.

Build back to front with shared joints. Draw the far accessory, silhouette, material planes, near hand and weapon, then a localized highlight. Short specular cuts read as steel. Broad matte planes with a stitched edge read as leather. A translucent edge around an opaque center reads as crystal. Drop details that merge at half size. Preserve flash, concealment and invulnerability.

Reuse FighterRenderer for portraits, previews and combat. Frame a stable pose in heroPortraits.ts. Regenerate any static fallback from the same rig. Check a mirrored pose and an extreme aim angle.

## Environment
Give each arena a landmark, horizon and atmosphere. Separate sky, distant silhouette, playable platforms and sparse foreground. Set the slowest parallax on the far layer. Keep platform lips sharp and fog behind threats. Anchor hazards to world coordinates. Never use an ambient cue that mimics a collectible or attack.

Use arenaParallax.ts and expansionBackdrop.ts. Seed decoration at construction, cache static geometry, bound moving elements and inspect both camera limits at the widest supported zoom. Check entry, arena center, corners and a crowded Boss lane. Reduce contrast behind combat first.

## Editing
Put optional materials next to the hero palette. Keep geometry in a focused render helper, motion in rig and state in gameplay. Remove an optional layer by removing its input. Avoid global filters, per-frame textures and copies of the hero catalog.
