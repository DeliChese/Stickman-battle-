# Stickman Battle — Gemini Bridge
- Canonical rules, 4-Scale workflow (Micro/Small/Medium/Large), pushback, and invariants: `AGENTS.md`.
- Jump to exact files/lines before reading large modules: `docs/AI_CODE_INDEX.md` and `SYSTEM_MAP_FOR_AI.md`.
- Load `.agents/skills/<name>/SKILL.md` lazily via `SKILL.md` (0 skills for Micro, ≤2 for Medium).
- Low-token gates: `npm run verify:fast`, `verify:full`, `test:changed`, `test:quiet`, `build:quiet`, `docs:sync-tables`, `check:docs`, `ai:index`, `bench:workflow`.
