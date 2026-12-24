import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const REPORT_CACHE_PATH = path.join(ROOT, 'node_modules', '.cache', 'stickman-perf-report.json');
const FRAME_BUDGET_60FPS_MS = 1000 / 60;

/**
 * Lightweight, zero-dependency token estimator calibrated for CLI logs and code.
 * Uses a hybrid byte/whitespace-punctuation heuristic (~3.8 chars/token for logs).
 */
export function estimateTokens(text) {
  if (!text) return 0;
  const clean = String(text);
  if (clean.length === 0) return 0;
  const bytes = Buffer.byteLength(clean, 'utf8');
  const wordChunks = clean.trim().split(/\s+/).filter(Boolean).length;
  const charEstimate = Math.ceil(bytes / 3.8);
  const wordEstimate = Math.ceil(wordChunks * 1.35);
  return Math.max(1, Math.round((charEstimate + wordEstimate) / 2));
}

/**
 * Computes frame-time percentiles and 60fps budget headroom from an array of ms samples.
 */
export function computeFrameStats(samplesMs) {
  if (!Array.isArray(samplesMs) || samplesMs.length === 0) {
    return {
      frames: 0,
      avgMs: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      maxMs: 0,
      fps: 0,
      within60FpsBudget: true,
    };
  }
  const sorted = [...samplesMs].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avgMs = sum / sorted.length;
  const pick = (pct) => {
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(pct * sorted.length) - 1));
    return sorted[idx];
  };
  const p50Ms = pick(0.5);
  const p95Ms = pick(0.95);
  const p99Ms = pick(0.99);
  const maxMs = sorted[sorted.length - 1];
  const fps = avgMs > 0 ? 1000 / avgMs : 0;
  return {
    frames: sorted.length,
    avgMs: Number(avgMs.toFixed(3)),
    p50Ms: Number(p50Ms.toFixed(3)),
    p95Ms: Number(p95Ms.toFixed(3)),
    p99Ms: Number(p99Ms.toFixed(3)),
    maxMs: Number(maxMs.toFixed(3)),
    fps: Math.round(fps),
    within60FpsBudget: p95Ms < FRAME_BUDGET_60FPS_MS,
  };
}

/**
 * Evaluates a command's captured output against strict AI token waste budgets.
 */
export function auditTokenBudget(output, { ok = true, maxPassTokens = 120, maxFailTokens = 900 } = {}) {
  const text = String(output || '');
  const lines = text.length === 0 ? 0 : text.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
  const bytes = Buffer.byteLength(text, 'utf8');
  const tokens = estimateTokens(text);
  const limit = ok ? maxPassTokens : maxFailTokens;
  return {
    ok,
    lines,
    bytes,
    tokens,
    limit,
    withinBudget: tokens <= limit,
    overageTokens: Math.max(0, tokens - limit),
  };
}

/**
 * Runs a command synchronously and measures wall-clock duration + exact output token footprint.
 */
export function profileCommand(label, command, args, options = {}) {
  const start = performance.now();
  const res = spawnSync(command, args, {
    cwd: options.cwd || ROOT,
    env: { ...process.env, ...(options.env || {}) },
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    shell: Boolean(options.shell),
  });
  const elapsedMs = performance.now() - start;
  const combined = `${res.stdout || ''}\n${res.stderr || ''}`.trim();
  const ok = res.status === 0;
  const audit = auditTokenBudget(combined, {
    ok,
    maxPassTokens: options.maxPassTokens ?? 120,
    maxFailTokens: options.maxFailTokens ?? 900,
  });

  return {
    label,
    ok,
    exitCode: res.status ?? -1,
    elapsedMs: Math.round(elapsedMs),
    elapsedSec: Number((elapsedMs / 1000).toFixed(2)),
    ...audit,
  };
}

/**
 * Benchmarks StickmanGameEngine's real headless simulation & rendering loop (`step(dt, draw)`).
 * Dynamically imports engine modules so pure token/unit consumers incur zero startup cost.
 */
export async function benchmarkRenderLoop(options = {}) {
  const frames = Math.max(10, Number(options.frames) || 180);
  const warmupFrames = Math.max(2, Number(options.warmupFrames) || 20);
  const leader = options.leader || 'kazetsu';
  const reserve = options.reserve === undefined ? 'pilera' : options.reserve;
  const draw = options.draw !== false;
  const mode = options.mode || 'training';

  const [{ StickmanGameEngine }, { sound }, { createDefaultSave }] = await Promise.all([
    import('../src/game/engine.ts'),
    import('../src/game/audio.ts'),
    import('../src/game/features/relicsAndSave.ts'),
  ]);

  const prevMuted = sound.muted;
  const prevSetBgm = sound.setBgmScene;
  sound.muted = true;
  sound.setBgmScene = () => {};

  let hudEmits = 0;
  try {
    const save = createDefaultSave();
    save.selectedCharacter = leader;
    save.heroLevels[leader] = Math.max(1, save.heroLevels[leader] || 1);
    if (reserve) {
      save.heroLevels[reserve] = Math.max(1, save.heroLevels[reserve] || 1);
    }

    let currentSave = save;
    const game = new StickmanGameEngine(
      {},
      () => {
        hudEmits += 1;
      },
      false,
      {
        load: () => currentSave,
        save: (next) => {
          currentSave = next;
        },
      }
    );

    game.setupLobbyStage();
    if (reserve) game.setPartyReserve(reserve);
    game.startMatchWithMode(mode);
    if (game.entryPortal?.clear) game.entryPortal.clear();
    if (mode === 'training' && game.setTrainingDummyMode) {
      game.setTrainingDummyMode('stand');
    }

    for (let i = 0; i < warmupFrames; i += 1) {
      game.step(1 / 60, draw);
    }

    if (options.highNoon) {
      const dummy = game.enemies[0];
      game.startDenraiHighNoon(game.player, { x: dummy.x, y: dummy.y - 50 });
    }
    hudEmits = 0;
    const heapBefore = process.memoryUsage().heapUsed;
    const samples = new Array(frames);
    for (let i = 0; i < frames; i += 1) {
      const t0 = performance.now();
      game.step(1 / 60, draw);
      samples[i] = performance.now() - t0;
    }
    if (options.highNoon && game.player.denraiHighNoonShotsFired !== 12) {
      throw new Error('Benchmark missed High Noon shots');
    }
    const heapAfter = process.memoryUsage().heapUsed;
    const stats = computeFrameStats(samples);

    return {
      scenario: options.scenario || `${leader}${reserve ? `+${reserve}` : ''}:${draw ? 'render' : 'sim'}`,
      leader,
      reserve,
      mode,
      draw,
      ...stats,
      hudEmits,
      heapDeltaMb: Number(((heapAfter - heapBefore) / (1024 * 1024)).toFixed(2)),
    };
  } finally {
    sound.muted = prevMuted;
    sound.setBgmScene = prevSetBgm;
  }
}

/**
 * Formats a compact, AI-token-safe comparison table for before-vs-after pipeline benchmarks.
 */
export function formatComparisonTable(comparisons, renderResults = []) {
  const lines = [];
  if (comparisons.length > 0) {
    lines.push('Pipeline Benchmark (Before vs After Upgrade):');
    lines.push('| Metric | Before | After | Speedup | Tokens Before -> After | Token Saved |');
    lines.push('|---|---:|---:|---:|---:|---:|');
    for (const row of comparisons) {
      const speedup =
        row.afterSec > 0
          ? `${(row.beforeSec / row.afterSec).toFixed(1)}x`
          : row.beforeSec > 0
            ? 'instant'
            : '1.0x';
      const tokenSavedPct =
        row.beforeTokens > 0
          ? `${Math.max(0, Math.round((1 - row.afterTokens / row.beforeTokens) * 100))}%`
          : '0%';
      lines.push(
        `| ${row.name} | ${row.beforeSec.toFixed(2)}s | ${row.afterSec.toFixed(2)}s | ${speedup} | ${row.beforeTokens} -> ${row.afterTokens} | ${tokenSavedPct} |`
      );
    }
  }

  if (renderResults.length > 0) {
    if (lines.length > 0) lines.push('');
    lines.push('Headless Render/Simulation Loop Benchmark (60fps budget = 16.67ms):');
    lines.push('| Scenario | Frames | Avg | p50 | p95 | p99 | Est FPS | Heap | Budget |');
    lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---|');
    for (const r of renderResults) {
      lines.push(
        `| ${r.scenario} | ${r.frames} | ${r.avgMs}ms | ${r.p50Ms}ms | ${r.p95Ms}ms | ${r.p99Ms}ms | ${r.fps} | ${r.heapDeltaMb >= 0 ? '+' : ''}${r.heapDeltaMb}MB | ${r.within60FpsBudget ? 'PASS' : 'OVER'} |`
      );
    }
  }

  return lines.join('\n');
}

function saveReportCache(payload) {
  try {
    fs.mkdirSync(path.dirname(REPORT_CACHE_PATH), { recursive: true });
    fs.writeFileSync(REPORT_CACHE_PATH, JSON.stringify(payload, null, 2), 'utf8');
  } catch {
    // Non-fatal
  }
}

/**
 * Runs a real before-vs-after benchmark comparing legacy uncached/verbose flows
 * against the upgraded esbuild/incremental/quiet/cached verification pipeline.
 */
export async function runLiveBenchmarkSuite(options = {}) {
  const includeFullSuite = Boolean(options.full);
  const renderOnly = Boolean(options.renderOnly);

  const renderResults = [
    await benchmarkRenderLoop({ scenario: 'render (Denrai)', leader: 'denrai', reserve: null }),
    await benchmarkRenderLoop({ scenario: 'render (High Noon)', leader: 'denrai', reserve: null, highNoon: true, frames: 120 }),
    await benchmarkRenderLoop({
      scenario: 'sim-only (kazetsu solo)',
      leader: 'kazetsu',
      reserve: null,
      draw: false,
      frames: 180,
    }),
    await benchmarkRenderLoop({
      scenario: 'render-full (kazetsu solo)',
      leader: 'kazetsu',
      reserve: null,
      draw: true,
      frames: 180,
    }),
    await benchmarkRenderLoop({
      scenario: 'render-duo (kazetsu+pilera AI)',
      leader: 'kazetsu',
      reserve: 'pilera',
      draw: true,
      frames: 180,
    }),
  ];

  if (renderOnly) {
    const report = {
      timestamp: new Date().toISOString(),
      mode: 'render-only',
      comparisons: [],
      renderResults,
    };
    saveReportCache(report);
    return report;
  }

  const comparisons = [];

  // 1. Targeted unit test: legacy verbose node:test vs upgraded quiet + esbuild cache
  const sampleTests = ['tests/soloParty.test.mjs', 'tests/supportHeroesAndTeamAi.test.mjs', 'tests/tokenOptimization.test.mjs'];
  const legacySingle = profileCommand(
    'legacy-test-subset',
    process.execPath,
    ['--import', './tests/registerTypeScript.mjs', '--test', ...sampleTests],
    { env: { STICKMAN_TS_LOADER_NO_ESBUILD: '1', STICKMAN_TS_LOADER_NO_CACHE: '1' }, maxPassTokens: 5000 }
  );
  const upgradedSingle = profileCommand(
    'upgraded-test-subset',
    process.execPath,
    ['--import', './tests/registerTypeScript.mjs', 'scripts/runTestsQuiet.mjs', ...sampleTests]
  );
  comparisons.push({
    name: 'Targeted Tests (3 files)',
    beforeSec: legacySingle.elapsedSec,
    afterSec: upgradedSingle.elapsedSec,
    beforeTokens: legacySingle.tokens,
    afterTokens: upgradedSingle.tokens,
    ok: legacySingle.ok && upgradedSingle.ok,
  });

  // 2. Typecheck: legacy cold non-incremental tsc vs upgraded incremental typecheck:quiet
  const tscBin = path.join(ROOT, 'node_modules', '.bin', 'tsc');
  const legacyTsc = profileCommand('legacy-tsc', tscBin, ['--noEmit', '--incremental', 'false'], {
    maxPassTokens: 5000,
  });
  const upgradedTsc = profileCommand('upgraded-typecheck', process.execPath, ['scripts/runQuietCommand.mjs', 'typecheck']);
  comparisons.push({
    name: 'TypeScript Typecheck',
    beforeSec: legacyTsc.elapsedSec,
    afterSec: upgradedTsc.elapsedSec,
    beforeTokens: Math.max(legacyTsc.tokens, 1),
    afterTokens: upgradedTsc.tokens,
    ok: legacyTsc.ok && upgradedTsc.ok,
  });

  // 3. ESLint: legacy uncached vs upgraded content-cached lint:quiet
  const eslintBin = path.join(ROOT, 'node_modules', '.bin', 'eslint');
  const legacyLint = profileCommand('legacy-lint', eslintBin, ['src', '--no-cache'], { maxPassTokens: 5000 });
  const upgradedLint = profileCommand('upgraded-lint', process.execPath, ['scripts/runQuietCommand.mjs', 'lint']);
  comparisons.push({
    name: 'ESLint (src/)',
    beforeSec: legacyLint.elapsedSec,
    afterSec: upgradedLint.elapsedSec,
    beforeTokens: legacyLint.tokens,
    afterTokens: upgradedLint.tokens,
    ok: true, // Compare speed & token footprint even when pre-existing repo lint warnings exist
  });

  // 4. Full build & full 47-file test suite (when --full is passed)
  if (includeFullSuite) {
    const legacyBuild = profileCommand(
      'legacy-build',
      'sh',
      ['-c', './node_modules/.bin/tsc --noEmit --incremental false && ./node_modules/.bin/vite build'],
      { maxPassTokens: 5000 }
    );
    const upgradedBuild = profileCommand('upgraded-build', process.execPath, ['scripts/runQuietCommand.mjs', 'build']);
    comparisons.push({
      name: 'Production Build (tsc + vite)',
      beforeSec: legacyBuild.elapsedSec,
      afterSec: upgradedBuild.elapsedSec,
      beforeTokens: legacyBuild.tokens,
      afterTokens: upgradedBuild.tokens,
      ok: legacyBuild.ok && upgradedBuild.ok,
    });

    const legacyAllTests = profileCommand(
      'legacy-full-tests',
      process.execPath,
      ['--import', './tests/registerTypeScript.mjs', '--test', 'tests/*.test.mjs'],
      { env: { STICKMAN_TS_LOADER_NO_ESBUILD: '1', STICKMAN_TS_LOADER_NO_CACHE: '1' }, shell: true, maxPassTokens: 20000 }
    );
    const upgradedAllTests = profileCommand('upgraded-full-tests', process.execPath, [
      '--import',
      './tests/registerTypeScript.mjs',
      'scripts/runTestsQuiet.mjs',
    ]);
    comparisons.push({
      name: 'Full Test Suite (all files)',
      beforeSec: legacyAllTests.elapsedSec,
      afterSec: upgradedAllTests.elapsedSec,
      beforeTokens: legacyAllTests.tokens,
      afterTokens: upgradedAllTests.tokens,
      ok: legacyAllTests.ok && upgradedAllTests.ok,
    });
  }

  // 5. Warm verify:fast gate (parallel typecheck + manifest changed-tests + check:docs)
  const verifyFast = profileCommand('verify-fast', process.execPath, ['scripts/verifyGate.mjs', 'fast']);
  comparisons.push({
    name: 'Warm Verify Gate (verify:fast)',
    beforeSec: Number((legacySingle.elapsedSec + legacyTsc.elapsedSec).toFixed(2)),
    afterSec: verifyFast.elapsedSec,
    beforeTokens: legacySingle.tokens + Math.max(legacyTsc.tokens, 1),
    afterTokens: verifyFast.tokens,
    ok: verifyFast.ok,
  });

  const report = {
    timestamp: new Date().toISOString(),
    mode: includeFullSuite ? 'full' : 'standard',
    comparisons,
    renderResults,
    reportTokens: 0,
  };
  const formatted = formatComparisonTable(comparisons, renderResults);
  report.reportTokens = estimateTokens(formatted);
  saveReportCache(report);
  return report;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const args = new Set(process.argv.slice(2));
  const report = await runLiveBenchmarkSuite({
    full: args.has('--full'),
    renderOnly: args.has('--render-only'),
  });
  const text = formatComparisonTable(report.comparisons, report.renderResults);
  console.log(text);
  console.log(`\n[profile:bench] report tokens: ~${estimateTokens(text)} (saved to node_modules/.cache/stickman-perf-report.json)`);
  const anyRenderOver = report.renderResults.some((r) => !r.within60FpsBudget);
  process.exit(anyRenderOver ? 1 : 0);
}
