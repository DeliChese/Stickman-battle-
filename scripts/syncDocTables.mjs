import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CHARACTER_LIST } from '../src/game/classes.ts';
import { BESTIARY_LIST } from '../src/game/features/bestiaryCatalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

function splitMarkdownRow(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
  return trimmed.slice(1, -1).split('|').map((cell) => cell.trim());
}

function joinMarkdownRow(cells) {
  return `| ${cells.join(' | ')} |`;
}

/**
 * Deterministically updates live Lv.1 Hero & Bestiary stat cells in reference markdown tables
 * directly from runtime JSON/TS registries — eliminating manual AI token spend on table edits.
 */
export function syncDocTables(rootDir = DEFAULT_ROOT, options = {}) {
  const dryRun = Boolean(options.dryRun);
  const heroById = new Map(CHARACTER_LIST.map((h) => [h.id, h]));
  const bestiaryById = new Map(BESTIARY_LIST.map((e) => [e.id, e]));
  const changes = [];

  const updateFile = (relPath, transformLine) => {
    const fullPath = path.join(rootDir, relPath);
    if (!fs.existsSync(fullPath)) return;
    const original = fs.readFileSync(fullPath, 'utf8');
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    let rowsUpdated = 0;
    const nextLines = original.split(/\r?\n/).map((line) => {
      const updated = transformLine(line);
      if (updated !== line) rowsUpdated += 1;
      return updated;
    });
    const next = nextLines.join(eol);
    if (next !== original) {
      changes.push({ file: relPath, rowsUpdated });
      if (!dryRun) {
        fs.writeFileSync(fullPath, next, 'utf8');
      }
    }
  };

  // 1. docs/HERO_ROSTER_REFERENCE.md
  // | # | ID | Tên | Danh Hiệu | Role · Hạng | Sao ★ | HP | Base ATK | Loại ST | Giáp / GP | Tốc Chạy | ...
  updateFile('docs/HERO_ROSTER_REFERENCE.md', (line) => {
    const cells = splitMarkdownRow(line);
    if (!cells || cells.length < 11) return line;
    const idMatch = cells[1].match(/^`([a-z0-9_]+)`$/);
    if (!idMatch) return line;
    const hero = heroById.get(idMatch[1]);
    if (!hero) return line;

    // Preserve Vietnamese role prefix & optional parenthetical note (e.g. "(`0.25×` Gacha)")
    cells[4] = cells[4].replace(/·\s*(?:SS|S\+|S|A\+|A|B)(?=\s|$)/, `· ${hero.tier}`);
    cells[5] = `${hero.difficultyStars}★`;
    cells[6] = String(hero.stats.maxHp);
    cells[7] = String(hero.stats.baseAtk);
    cells[9] = `${hero.stats.armor} / ${hero.stats.magicArmor}`;
    cells[10] = String(hero.stats.moveSpeed);
    return joinMarkdownRow(cells);
  });

  // 2. HERO_AND_GEAR_FULL_REFERENCE.md
  // | Hero | ID | Tier | Role | Diff ★ | Label | Power/Mob | HP | ATK | ARM/MR | SPD | ...
  updateFile('HERO_AND_GEAR_FULL_REFERENCE.md', (line) => {
    const cells = splitMarkdownRow(line);
    if (!cells || cells.length < 11) return line;
    const idMatch = cells[1].match(/^`([a-z0-9_]+)`$/);
    if (!idMatch) return line;
    const hero = heroById.get(idMatch[1]);
    if (!hero) return line;

    cells[2] = `**${hero.tier}**`;
    cells[3] = hero.role;
    cells[4] = `${hero.difficultyStars}★`;
    cells[7] = String(hero.stats.maxHp);
    cells[8] = String(hero.stats.baseAtk);
    cells[9] = `${hero.stats.armor}/${hero.stats.magicArmor}`;
    cells[10] = String(hero.stats.moveSpeed);
    return joinMarkdownRow(cells);
  });

  // 3. docs/ENEMY_AND_BOSS_CODEX.md
  // | Mã | Archetype | Tên Hiển Thị | Phân Loại | Sao Nguy Hiểm | HP Gốc | ATK Gốc | Giáp / GP | Speed | ... | Guard HP |
  updateFile('docs/ENEMY_AND_BOSS_CODEX.md', (line) => {
    const cells = splitMarkdownRow(line);
    if (!cells || cells.length < 11) return line;
    const idMatch = cells[1].match(/^`([a-z0-9_]+)`$/);
    if (!idMatch) return line;
    const entry = bestiaryById.get(idMatch[1]);
    if (!entry) return line;

    cells[5] = String(entry.baseStats.hp);
    cells[6] = String(entry.baseStats.atk);
    cells[7] = `${entry.baseStats.armor} / ${entry.baseStats.magicArmor}`;
    cells[8] = String(entry.baseStats.speed);
    if (entry.baseStats.guardHp != null) {
      cells[10] = String(entry.baseStats.guardHp);
    }
    return joinMarkdownRow(cells);
  });

  return {
    dryRun,
    changedFiles: changes.length,
    totalRowsUpdated: changes.reduce((sum, c) => sum + c.rowsUpdated, 0),
    changes,
  };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const dryRun = process.argv.includes('--check');
  const res = syncDocTables(DEFAULT_ROOT, { dryRun });
  if (res.changedFiles === 0) {
    console.log('[docs:sync-tables] OK — All Hero & Bestiary tables already match live runtime data.');
    process.exit(0);
  }
  const summary = res.changes.map((c) => `${c.file} (${c.rowsUpdated} rows)`).join(', ');
  if (dryRun) {
    console.error(`[docs:sync-tables] DRIFT — Run \`npm run docs:sync-tables\` to sync: ${summary}`);
    process.exit(1);
  }
  console.log(`[docs:sync-tables] SYNCED — Updated ${res.totalRowsUpdated} row(s) in: ${summary}`);
}
