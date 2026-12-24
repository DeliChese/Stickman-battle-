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
    { re: /^\s*(?:private|\/\*\* @internal \*\/)\s+emitHud\(/, label: 'emitHud() lazy 30-hero HUD snapshot' },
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
  { domain: 'HUD & Training', paths: 'engineHudEmitter, hudDefaults, heroSkillHints, trainingTelemetry, CombatHudOverlay' },
  { domain: 'i18n (vi/en)', paths: 'src/i18n/{i18n, I18nProvider, catalogLocalizer}, locales/{vi, en, uiExtra*}' },
  { domain: 'Shell & Armory', paths: 'useGameEngineShell, ArmoryOverlay, components/armory/*' },
  { domain: 'Step Loop (4p)', paths: 'stepTimeAndWorldPhase, stepHeroControllersPhase, stepTerrainAndVfxRenderPhase, stepPostSimAndPvpSyncPhase' },
  { domain: 'Combat & AI', paths: 'combatHitExecutor, combatDefenseAndDirectDamage, enemySmartAi, enemyAiRuntime, enemyAiController, squadAiDirector' },
  { domain: 'PvP / Co-op', paths: 'localPvpSessionRuntime, localPvpHitAndVisuals, coopLanRuntime, duelAi' },
  { domain: 'Modes & Input', paths: 'matchLifecycleRuntime, fighterSpawner, expansionAndExpeditionRuntime, playerCommandDispatch, fighterPhysicsRuntime' },
  { domain: 'Heroes & Render', paths: 'heroes/actions/*, src/game/{audio.ts, rig.ts, vfx.ts}' },
];

export function buildAiCodeIndex(rootDir = DEFAULT_ROOT) {
  const enginePath = path.join(rootDir, 'src', 'game', 'engine.ts');
  const engineContent = fs.readFileSync(enginePath, 'utf8');
  const { totalLines, markers } = extractEngineRegions(engineContent);
  const styleModules = listStyleModules(rootDir);
  const largestFiles = listLargestSrcFiles(rootDir, 5);

  const out = [
    '# AI Code Index (v0.2.0)',
    '',
    '> Auto-generated (`npm run ai:index`). Jump to §1 domain files or §2 `engine.ts` lines.',
    '',
    '## 1. Direct Domain Jump Map',
    '| Domain | Target (`src/game/features/*` unless prefixed) |',
    '|---|---|',
    ...DIRECT_MODULE_MAP.map((row) => `| ${row.domain} | \`${row.paths}\` |`),
    '',
    `## 2. \`src/game/engine.ts\` (${totalLines}L — read ranges only)`,
    markers.map((m) => `L${m.line} ${m.label}`).join(' · '),
    '',
  ];

  if (styleModules.length > 0) {
    out.push('## 3. CSS (`src/styles/` load order)');
    out.push(styleModules.map((m) => `\`${m.file.replace('src/styles/', '')}\` (${m.lines}L)`).join(' · '), '');
  }

  out.push('## 4. Largest Files (Skip Full Reads)');
  out.push(largestFiles.map((f) => `\`${f.file}\` (${f.lines}L/${f.kb}KB)`).join(' · '), '');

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
