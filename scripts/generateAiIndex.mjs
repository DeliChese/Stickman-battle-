import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

function extractEngineRegions(engineContent) {
  const lines = engineContent.split('\n');
  const markers = [];
  const keyMethods = [
    { re: /^\s*(?:private|\/\*\* @internal \*\/)\s+get economyState\(/, label: 'EconomyState facade & Progression methods' },
    { re: /^\s*(?:private|\/\*\* @internal \*\/)\s+clearProjectiles\(/, label: 'clearProjectiles & Wave-0 legacy reset' },
    { re: /^\s*(?:private|\/\*\* @internal \*\/)\s+resetRun\(/, label: 'resetRun (match lifecycle reset)' },
    { re: /^\s*(?:private|\/\*\* @internal \*\/)\s+step\(/, label: 'step() fixed-timestep simulation loop' },
    { re: /^\s*(?:private|\/\*\* @internal \*\/)\s+applyHit\(/, label: 'applyHit() combat damage pipeline' },
    { re: /^\s*(?:private|\/\*\* @internal \*\/)\s+emitHud\(/, label: 'emitHud() lazy 27-hero HUD snapshot' },
  ];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const sectionMatch = line.match(/^  \/\/ --- (.+) ---\s*$/);
    if (sectionMatch) {
      markers.push({ line: i + 1, label: sectionMatch[1].trim() });
      continue;
    }
    for (const km of keyMethods) {
      if (km.re.test(line)) {
        markers.push({ line: i + 1, label: km.label });
        break;
      }
    }
  }
  return { totalLines: lines.length, markers };
}

function listStyleModules(rootDir) {
  const stylesDir = path.join(rootDir, 'src', 'styles');
  if (!fs.existsSync(stylesDir)) return [];
  return fs
    .readdirSync(stylesDir)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((file) => {
      const content = fs.readFileSync(path.join(stylesDir, file), 'utf8');
      const lines = content.split(/\r?\n/).length;
      const firstHeader = content
        .split(/\r?\n/)
        .find((l) => l.trim().startsWith('/*'))
        ?.trim()
        .replace(/^\/\*+|\*+\/$/g, '')
        .replace(/=+/g, '')
        .trim();
      return { file: `src/styles/${file}`, lines, summary: firstHeader || file };
    });
}

function listLargestSrcFiles(rootDir, topN = 8) {
  const results = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx|css|json)$/.test(entry.name)) {
        const content = fs.readFileSync(full, 'utf8');
        results.push({
          file: path.relative(rootDir, full).replace(/\\/g, '/'),
          lines: content.split('\n').length,
          kb: Math.round((Buffer.byteLength(content, 'utf8') / 1024) * 10) / 10,
        });
      }
    }
  };
  walk(path.join(rootDir, 'src'));
  return results.sort((a, b) => b.lines - a.lines).slice(0, topN);
}

const DIRECT_MODULE_MAP = [
  { domain: 'HUD & Training', paths: 'engineHudEmitter, hudDefaults, trainingTelemetry, CombatHudOverlay, TrainingTelemetryCard' },
  { domain: 'Shell & Armory', paths: 'useGameEngineShell, ArmoryOverlay, components/armory/*' },
  { domain: 'Step Loop (4 pha)', paths: 'stepTimeAndWorldPhase, stepHeroControllersPhase, stepTerrainAndVfxRenderPhase, stepPostSimAndPvpSyncPhase' },
  { domain: 'Combat & AI Quái', paths: 'combatHitExecutor, combatDefenseAndDirectDamage, enemyAiRuntime' },
  { domain: 'PvP / Co-op / Duel', paths: 'localPvpSessionRuntime, localPvpHitAndVisuals, coopLanRuntime, duelAi, duelOpponentUpdater' },
  { domain: 'Vòng đời & Map', paths: 'matchLifecycleRuntime, fighterSpawner, expansionAndExpeditionRuntime' },
  { domain: 'Input / Physics / Frame', paths: 'playerCommandDispatch, playerMovementAndAttackStart, fighterPhysicsRuntime, fighterFrameRenderer' },
  { domain: 'Chiêu tướng', paths: 'heroes/actions/{heroActionRegistry, heroBasicActions, heroSkillEActions, heroSkillQActions}' },
  { domain: 'Audio & Rig', paths: 'src/game/audio.ts + audio/*, src/game/rig.ts + rig/*' },
];

export function buildAiCodeIndex(rootDir = DEFAULT_ROOT) {
  const enginePath = path.join(rootDir, 'src', 'game', 'engine.ts');
  const engineContent = fs.readFileSync(enginePath, 'utf8');
  const { totalLines, markers } = extractEngineRegions(engineContent);
  const styleModules = listStyleModules(rootDir);
  const largestFiles = listLargestSrcFiles(rootDir, 6);

  const out = [
    '# AI Code Index — Tọa Độ Nhanh Vùng Mã Nóng',
    '',
    '> Tự sinh bởi `npm run ai:index`. Nhảy thẳng vào file đích (mục 1) hoặc đúng dòng (mục 2).',
    '',
    '## 1. Nhảy thẳng theo miền (bỏ qua `engine.ts`)',
    '',
    '| Miền | Tệp đích (`src/game/features/*` trừ khi ghi rõ) |',
    '| :--- | :--- |',
    ...DIRECT_MODULE_MAP.map((row) => `| ${row.domain} | \`${row.paths}\` |`),
    '',
    `## 2. \`src/game/engine.ts\` (${totalLines} dòng — đọc theo khoảng dòng)`,
    '',
    '| Dòng | Vùng / Hàm mốc |',
    '| ---: | :--- |',
    ...markers.map((m) => `| L${m.line} | ${m.label} |`),
    '',
  ];

  if (styleModules.length > 0) {
    out.push('## 3. CSS (`src/index.css` theo thứ tự)', '');
    out.push('| Tệp | Dòng | Phạm vi |');
    out.push('| :--- | ---: | :--- |');
    for (const mod of styleModules) {
      const shortSummary = mod.summary.length > 42 ? `${mod.summary.slice(0, 39)}...` : mod.summary;
      out.push(`| \`${mod.file}\` | ${mod.lines} | ${shortSummary} |`);
    }
    out.push('');
  }

  out.push('## 4. Top tệp lớn (tránh đọc nguyên file)', '');
  out.push('| Tệp | Dòng | KB |');
  out.push('| :--- | ---: | ---: |');
  for (const f of largestFiles) {
    out.push(`| \`${f.file}\` | ${f.lines} | ${f.kb} |`);
  }
  out.push('');

  return out.join('\n');
}

export function writeAiCodeIndex(rootDir = DEFAULT_ROOT) {
  const md = buildAiCodeIndex(rootDir);
  const target = path.join(rootDir, 'docs', 'AI_CODE_INDEX.md');
  fs.writeFileSync(target, md, 'utf8');
  return { target, bytes: Buffer.byteLength(md, 'utf8') };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const { target, bytes } = writeAiCodeIndex(DEFAULT_ROOT);
  console.log(`[ai:index] GENERATED — ${path.relative(DEFAULT_ROOT, target)} (${bytes} bytes)`);
}
