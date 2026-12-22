# Stickman Battle — GitHub Copilot & Codex Instructions

- Canonical rules & flexible 3-Lane workflow (Làn 1 Nhanh / Làn 2 Chuẩn / Làn 3 Đầy đủ): follow `AGENTS.md`.
- Fast entrypoints & exact line ranges (read before opening large files): `SYSTEM_MAP_FOR_AI.md` and `docs/AI_CODE_INDEX.md`.
- Load specialist skills from `.agents/skills/<name>/SKILL.md` (indexed in `SKILL.md`) strictly on demand — never preload unrelated skills.
- Token-saving verification commands:
  - Lane 1 (local fix/CSS): `npm run test:fast -- <test-file>` + `npm run build`
  - Lane 2/3 (balance/feature/major): `npm run docs:sync-tables` (if hero/enemy stats changed) + `npm run check:docs` + `npm run test:quiet` + `npm run build`
- Never read full `src/game/engine.ts` at once; jump to line ranges via `docs/AI_CODE_INDEX.md` or `grep -n`.
