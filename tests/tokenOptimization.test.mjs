import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { runWorkflowBenchmark } from '../scripts/benchmarkWorkflow.mjs';
import { syncDocTables } from '../scripts/syncDocTables.mjs';
import { buildAiCodeIndex } from '../scripts/generateAiIndex.mjs';
import { resolveAffectedTests } from '../scripts/affectedTests.mjs';
import { compactFailuresForAi } from '../scripts/runTestsQuiet.mjs';
import {
  clampCameraForExpandedVision,
  computeWorldToScreenPoint,
  resolveCameraFocus,
  resolveCameraTargetZoom,
} from '../src/game/features/cameraAndFlash.ts';

const ROOT = process.cwd();

test('routed context stays within estimated task budgets including visual guides', () => {
  const { scaleComparison, visualComparison } = runWorkflowBenchmark();
  const limits = { Micro: 1058, Small: 2500, Medium: 3500, Large: 4800 };
  for (const { scale, newTokens } of scaleComparison) {
    assert.ok(newTokens <= limits[scale], `${scale}: ${newTokens} > ${limits[scale]}`);
  }
  for (const { task, tokens } of visualComparison) {
    assert.ok(tokens <= 4500, `${task}: ${tokens} > 4500`);
  }
});

test('AGENTS.md stays ultra-lean (<=2.8 KB) while preserving 4-Scale workflow, pushback policy, and core invariants', () => {
  const agents = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8');
  const bytes = Buffer.byteLength(agents, 'utf8');
  assert.ok(bytes <= 2800, `AGENTS.md grew too large (${bytes} bytes > 2800 bytes v0.2.0 budget)`);
  for (const token of ['Micro', 'Small', 'Medium', 'Large', '30 heroes', '21', '5×15', '3×10', '7s', 'stickman_battle_save_v1']) {
    assert.ok(agents.includes(token), `AGENTS.md must retain "${token}"`);
  }
});

test('Multi-IDE thin bridges and AI ignore files exist, stay ultra-compact (<=600 B), and point to AGENTS.md', () => {
  const bridges = [
    '.github/copilot-instructions.md',
    '.clinerules',
    '.windsurfrules',
    'GEMINI.md',
  ];
  for (const rel of bridges) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing IDE bridge: ${rel}`);
    const content = fs.readFileSync(full, 'utf8');
    const bytes = Buffer.byteLength(content, 'utf8');
    assert.ok(bytes <= 600, `IDE bridge ${rel} should stay thin (${bytes} bytes > 600)`);
    assert.ok(content.includes('AGENTS.md'), `IDE bridge ${rel} must reference AGENTS.md`);
  }

  for (const ignoreRel of ['.aiignore', '.clineignore', '.codeiumignore']) {
    const full = path.join(ROOT, ignoreRel);
    assert.ok(fs.existsSync(full), `Missing AI ignore file: ${ignoreRel}`);
    const content = fs.readFileSync(full, 'utf8');
    assert.ok(content.includes('dist/'), `${ignoreRel} should ignore dist/`);
    assert.ok(content.includes('bun.lock'), `${ignoreRel} should ignore bun.lock`);
  }
});

test('src/index.css cleanly imports all 9 ordered domain stylesheets under src/styles/', () => {
  const manifest = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  assert.ok(Buffer.byteLength(manifest, 'utf8') < 1500, 'src/index.css should remain a thin ordered manifest');
  const imports = [...manifest.matchAll(/@import\s+["'](\.\/styles\/[^"']+)["'];/g)].map((m) => m[1]);
  assert.equal(imports.length, 9);
  const idx06 = imports.indexOf('./styles/06-campaign-and-radial-armory.css');
  const idx06b = imports.indexOf('./styles/06b-radial-armory.css');
  assert.ok(idx06 >= 0 && idx06b === idx06 + 1, '06b-radial-armory.css must be imported directly after 06-campaign-and-radial-armory.css');
  for (const rel of imports) {
    const target = path.join(ROOT, 'src', rel);
    assert.ok(fs.existsSync(target), `Missing stylesheet imported by src/index.css: ${rel}`);
    const css = fs.readFileSync(target, 'utf8');
    assert.ok(css.trim().length > 100, `Stylesheet ${rel} should not be empty`);
  }
});

test('syncDocTables dry-run reports zero drift against live runtime hero & bestiary registries', () => {
  const res = syncDocTables(ROOT, { dryRun: true });
  assert.equal(
    res.changedFiles,
    0,
    `Reference stat tables drifted; run npm run docs:sync-tables (${JSON.stringify(res.changes)})`
  );
});

test('docs/AI_CODE_INDEX.md stays compact (<=3.5 KB) and matches live index generator', () => {
  const indexPath = path.join(ROOT, 'docs/AI_CODE_INDEX.md');
  assert.ok(fs.existsSync(indexPath), 'docs/AI_CODE_INDEX.md must exist');
  const onDisk = fs.readFileSync(indexPath, 'utf8');
  const fresh = buildAiCodeIndex(ROOT);
  assert.ok(Buffer.byteLength(onDisk, 'utf8') <= 3584, 'docs/AI_CODE_INDEX.md should stay under 3.5 KB');
  assert.ok(onDisk.includes('Direct Domain Jump Map'), 'docs/AI_CODE_INDEX.md should include direct module jump map');
  assert.equal(onDisk.replace(/\r\n/g, '\n'), fresh.replace(/\r\n/g, '\n'), 'docs/AI_CODE_INDEX.md is stale; run npm run ai:index');
});

test('package.json exposes quiet build, lint, typecheck, changed-test, verify, and workflow benchmark gates', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['build:quiet'], 'node scripts/runQuietCommand.mjs build');
  assert.equal(pkg.scripts['lint:quiet'], 'node scripts/runQuietCommand.mjs lint');
  assert.equal(pkg.scripts['typecheck:quiet'], 'node scripts/runQuietCommand.mjs typecheck');
  assert.equal(pkg.scripts['test:changed'], 'node --import ./tests/registerTypeScript.mjs scripts/runTestsQuiet.mjs --changed');
  assert.equal(pkg.scripts['verify:fast'], 'node scripts/verifyGate.mjs fast');
  assert.equal(pkg.scripts['verify:full'], 'node scripts/verifyGate.mjs full');
  assert.equal(pkg.scripts['bench:workflow'], 'node --import ./tests/registerTypeScript.mjs scripts/benchmarkWorkflow.mjs');
  assert.ok(pkg.scripts.lint.includes('--cache'), 'lint script should enable ESLint caching');
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts/runQuietCommand.mjs')));
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts/affectedTests.mjs')));
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts/verifyGate.mjs')));
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts/benchmarkWorkflow.mjs')));

  const tsconfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'tsconfig.json'), 'utf8'));
  assert.equal(tsconfig.compilerOptions.incremental, true);
  assert.ok(
    String(tsconfig.compilerOptions.tsBuildInfoFile || '').includes('node_modules/.cache'),
    'tsBuildInfoFile should stay inside node_modules/.cache'
  );
});

test('affectedTests maps localized edits to targeted tests, escalates core edits safely, and compactFailuresForAi deduplicates noise', () => {
  // Localized hero module edit -> targeted subset including its dedicated test
  const pileraImpact = resolveAffectedTests(['src/game/heroes/pilera.ts'], ROOT);
  assert.equal(pileraImpact.mode, 'targeted');
  assert.ok(pileraImpact.files.length > 0 && pileraImpact.files.length < 40);
  assert.ok(
    pileraImpact.files.some((f) => f.endsWith('supportHeroesAndTeamAi.test.mjs')),
    'pilera.ts edit must select supportHeroesAndTeamAi.test.mjs'
  );

  // Core shared file edit -> safely escalates to full suite
  const coreImpact = resolveAffectedTests(['src/game/types.ts'], ROOT);
  assert.equal(coreImpact.mode, 'full');
  assert.equal(coreImpact.reason, 'core-file:src/game/types.ts');

  // Manifest 0-change fast path -> cached skip
  const cachedSkip = resolveAffectedTests([], ROOT, { allowEmptyCached: true });
  assert.equal(cachedSkip.mode, 'cached');
  assert.equal(cachedSkip.files.length, 0);

  // Repeated identical failures collapse to a single group for AI token safety
  const deduped = compactFailuresForAi(
    Array.from({ length: 15 }, (_, idx) => ({
      name: `test-${idx}`,
      file: `tests/sample${idx}.test.mjs`,
      line: 1,
      message: 'ReferenceError: sharedSymbol is not defined',
      stack: '',
    })),
    5
  );
  assert.equal(deduped.displayed.length, 1);
  assert.equal(deduped.displayed[0].count, 15);
  assert.equal(deduped.omittedGroups, 0);
});

test('cameraAndFlash pure helpers preserve lobby/combat focus, zoom multipliers, arena clamp, and world-to-screen projection', () => {
  const lobbySolo = resolveCameraFocus({
    phase: 'lobby',
    soloLobby: true,
    lobbyCamX: 2500,
    groundY: 500,
    playerX: 2300,
    playerY: 500,
    playerFacing: 1,
    finisherActive: false,
    finisherTargetX: 0,
    finisherTargetY: 0,
    nearestEnemyX: 2450,
    cinematicFocusWeight: 0,
  });
  assert.deepEqual(lobbySolo, { focusX: 2300, focusY: 406 });

  const combatTracked = resolveCameraFocus({
    phase: 'playing',
    soloLobby: false,
    lobbyCamX: 2500,
    groundY: 500,
    playerX: 1000,
    playerY: 400,
    playerFacing: 1,
    finisherActive: false,
    finisherTargetX: 0,
    finisherTargetY: 0,
    nearestEnemyX: 1200,
    cinematicFocusWeight: 0,
  });
  assert.equal(combatTracked.focusX, 1000 * 0.68 + 1200 * 0.32);
  assert.equal(combatTracked.focusY, 500 - 125 - 100 * 0.34);

  const roninQZoom = resolveCameraTargetZoom({
    phase: 'playing',
    soloLobby: false,
    showcaseMode: false,
    screenWidth: 1280,
    screenHeight: 720,
    baseScale: 0.9,
    targetZoom: 1,
    characterId: 'ronin',
    playerState: 'skillQ',
    finisherActive: false,
    aodawaLeaping: false,
    juraenWideE: false,
    achikoWideQ: false,
    roninWideQ: true,
    huyiyangWideView: false,
    denraiFocusActive: false,
    denraiStealthActive: false,
    takayoVisionBoost: false,
    aetherStormActive: false,
    takiiroUltVisionActive: false,
  });
  assert.ok(roninQZoom < 0.71, 'Ronin Q zoom should apply +40% wide vision plus default gameplay zoom');

  // Expanded vision viewport stays strictly inside arena bounds
  assert.equal(clampCameraForExpandedVision(50, 1280, 1, 0, 5000), 640);
  assert.equal(clampCameraForExpandedVision(4950, 1280, 1, 0, 5000), 4360);
  assert.equal(clampCameraForExpandedVision(2500, 1280, 0.2, 0, 5000), 2500);

  // World-to-screen projection with zero rotation
  const pt = computeWorldToScreenPoint(1100, 400, {
    x: 640,
    y: 360,
    pivotX: 1000,
    pivotY: 450,
    scaleX: 0.5,
    rotation: 0,
  });
  assert.deepEqual(pt, { x: 690, y: 335 });
});
