# Visual acceptance

## Required evidence
Capture before and after with matching seed, viewport, hero, state, camera and simulation tick. Use 1280×720, 1440×900 and 1920×1080 for a hero showcase. For local edits capture the affected surface at the smallest desktop size. Report file locations, measured results, untested cases and remaining risks.

## Review
- Character reads at 50% and in grayscale. Match portrait, static fallback, preview, lobby and battle.
- Inspect both facings, transitions, alternate idles, hit, whiff, interrupted action and reset.
- Keep gold ✦ and red ⚠ distinguishable under dense VFX. Check camera edges, crowded lanes and hazards.
- HUD covers empty, loading, locked and ready in vi/en. Check focus, overlap and reduced motion.
- Compare browser FPS and P95 frame intervals on the same device and resolution. Target 60 FPS and 16.67 ms. Report headless CPU work separately. Record adaptive scaling.
- Run the scale gate, check:docs and bench:workflow. Use profile:render for heavy changes.

## Decision
Block on hidden threats, misleading feedback, gameplay drift, broken localization, missing cleanup or failing tests. Investigate slower frames. Mark missing visual evidence as unverified. Automated checks alone cannot establish visual quality.
