# Stickman Battle — Copilot & Codex Bridge
- Canonical rules & 4-Scale workflow (Micro/Small/Medium/Large): `AGENTS.md`.
- Fast lookups & hot line ranges: `docs/AI_CODE_INDEX.md` and `SYSTEM_MAP_FOR_AI.md`.
- Load specialist playbooks from `.agents/skills/<name>/SKILL.md` (see `SKILL.md`) strictly on demand.
- Never read full `src/game/engine.ts`; use quiet gates (`verify:fast`, `test:changed`, `docs:sync-tables`, `check:docs`, `verify:full`).
