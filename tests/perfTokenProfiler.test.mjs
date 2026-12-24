import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  auditTokenBudget,
  benchmarkRenderLoop,
  computeFrameStats,
  estimateTokens,
  formatComparisonTable,
} from '../scripts/perfTokenProfiler.mjs';

const ROOT = process.cwd();

test('estimateTokens and auditTokenBudget accurately track token footprint and enforce pass/fail budgets', () => {
  assert.equal(estimateTokens(''), 0);
  const compactPass = '[test:quiet] PASS — 283 tests across 47 file(s) (36.1s)';
  const compactTokens = estimateTokens(compactPass);
  assert.ok(compactTokens >= 10 && compactTokens <= 30, `Expected compact summary ~15 tokens, got ${compactTokens}`);

  const passAudit = auditTokenBudget(compactPass, { ok: true, maxPassTokens: 120 });
  assert.equal(passAudit.withinBudget, true);
  assert.equal(passAudit.lines, 1);
  assert.equal(passAudit.overageTokens, 0);

  const noisyOutput = Array.from({ length: 120 }, (_, i) => `ok ${i + 1} - verbose TAP test output line number ${i + 1}`).join('\n');
  const noisyAudit = auditTokenBudget(noisyOutput, { ok: true, maxPassTokens: 120 });
  assert.equal(noisyAudit.withinBudget, false);
  assert.ok(noisyAudit.tokens > 500, `Expected verbose TAP output to exceed 500 tokens, got ${noisyAudit.tokens}`);
  assert.ok(noisyAudit.overageTokens > 380);
});

test('computeFrameStats computes avg, p50, p95, p99, max, FPS, and 60fps frame-budget status', () => {
  const empty = computeFrameStats([]);
  assert.equal(empty.frames, 0);
  assert.equal(empty.within60FpsBudget, true);

  const fastSamples = Array.from({ length: 100 }, (_, i) => 1 + (i % 5) * 0.25); // 1.0..2.0ms
  const fastStats = computeFrameStats(fastSamples);
  assert.equal(fastStats.frames, 100);
  assert.ok(fastStats.avgMs >= 1.4 && fastStats.avgMs <= 1.6);
  assert.ok(fastStats.p95Ms <= 2.0);
  assert.ok(fastStats.fps >= 600);
  assert.equal(fastStats.within60FpsBudget, true);

  const jankySamples = [...Array(90).fill(4), ...Array(10).fill(22)];
  const jankyStats = computeFrameStats(jankySamples);
  assert.equal(jankyStats.p95Ms, 22);
  assert.equal(jankyStats.within60FpsBudget, false);
});

test('benchmarkRenderLoop measures headless StickmanGameEngine simulation and draw frames cleanly under 60fps budget', async () => {
  const sim = await benchmarkRenderLoop({
    scenario: 'unit-sim',
    leader: 'kazetsu',
    reserve: null,
    draw: false,
    frames: 30,
    warmupFrames: 5,
  });
  assert.equal(sim.frames, 30);
  assert.equal(sim.draw, false);
  assert.ok(sim.avgMs >= 0 && sim.p95Ms < 16.67, `Sim loop exceeded 60fps budget: p95=${sim.p95Ms}ms`);
  assert.equal(sim.within60FpsBudget, true);

  const renderDuo = await benchmarkRenderLoop({
    scenario: 'unit-render-duo',
    leader: 'kazetsu',
    reserve: 'pilera',
    draw: true,
    frames: 30,
    warmupFrames: 5,
  });
  assert.equal(renderDuo.frames, 30);
  assert.equal(renderDuo.draw, true);
  assert.ok(renderDuo.avgMs >= 0 && renderDuo.p95Ms < 16.67, `Render loop exceeded 60fps budget: p95=${renderDuo.p95Ms}ms`);
  assert.equal(renderDuo.within60FpsBudget, true);
});

test('formatComparisonTable produces compact AI-token-safe markdown and package.json wires profile commands', () => {
  const table = formatComparisonTable(
    [
      {
        name: 'Targeted Tests (3 files)',
        beforeSec: 12.4,
        afterSec: 2.1,
        beforeTokens: 980,
        afterTokens: 20,
      },
      {
        name: 'TypeScript Typecheck',
        beforeSec: 28.5,
        afterSec: 0.2,
        beforeTokens: 25,
        afterTokens: 12,
      },
    ],
    [
      {
        scenario: 'render-duo',
        frames: 180,
        avgMs: 0.42,
        p50Ms: 0.38,
        p95Ms: 0.71,
        p99Ms: 1.05,
        fps: 2380,
        heapDeltaMb: 0.8,
        within60FpsBudget: true,
      },
    ]
  );

  assert.ok(table.includes('5.9x'));
  assert.ok(table.includes('98%'));
  assert.ok(table.includes('render-duo'));
  assert.ok(table.includes('PASS'));
  assert.ok(estimateTokens(table) < 400, 'Formatted comparison report should stay under 400 tokens');

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.ok(pkg.scripts['profile:bench'], 'package.json should expose profile:bench');
  assert.ok(pkg.scripts['profile:render'], 'package.json should expose profile:render');
});
