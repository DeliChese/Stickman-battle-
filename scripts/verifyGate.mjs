import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { detectChangedRelFiles } from './affectedTests.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const COMPILE_CACHE_DIR = path.join(ROOT, 'node_modules', '.cache', 'node-compile-cache');

function childEnv() {
  try {
    fs.mkdirSync(COMPILE_CACHE_DIR, { recursive: true });
  } catch {
    // Non-fatal
  }
  return {
    ...process.env,
    NODE_COMPILE_CACHE: process.env.NODE_COMPILE_CACHE || COMPILE_CACHE_DIR,
  };
}

function runNodeScript(label, args) {
  const startMs = Date.now();
  return new Promise((resolvePromise) => {
    const child = spawn(process.execPath, args, {
      cwd: ROOT,
      env: childEnv(),
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (c) => {
      stdout += c;
    });
    child.stderr.on('data', (c) => {
      stderr += c;
    });
    child.on('error', (err) => {
      resolvePromise({
        label,
        ok: false,
        elapsedSec: ((Date.now() - startMs) / 1000).toFixed(1),
        output: String(err),
      });
    });
    child.on('close', (code) => {
      const output = `${stdout}\n${stderr}`.trim();
      resolvePromise({
        label,
        ok: code === 0,
        elapsedSec: ((Date.now() - startMs) / 1000).toFixed(1),
        output,
      });
    });
  });
}

function compactOutput(text, maxLines = 24) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);
  if (lines.length <= maxLines) return lines.join('\n');
  return [...lines.slice(0, maxLines), `... (${lines.length - maxLines} more line(s) omitted)`].join('\n');
}

export async function runVerifyGate(mode = 'fast') {
  const startMs = Date.now();
  const tasks = [];

  if (mode === 'fast') {
    const detected = detectChangedRelFiles(ROOT);
    const changed = detected.files ?? [];
    const changedSrcLintTargets = changed.filter(
      (f) => f.startsWith('src/') && /\.(?:ts|tsx)$/.test(f) && fs.existsSync(path.join(ROOT, f))
    );

    tasks.push(
      runNodeScript('typecheck', [path.join(ROOT, 'scripts', 'runQuietCommand.mjs'), 'typecheck']),
      runNodeScript('tests:changed', [
        '--import',
        './tests/registerTypeScript.mjs',
        path.join(ROOT, 'scripts', 'runTestsQuiet.mjs'),
        '--changed',
      ]),
      runNodeScript('docs', [
        '--import',
        './tests/registerTypeScript.mjs',
        path.join(ROOT, 'scripts', 'checkDocsSync.mjs'),
      ])
    );

    if (changedSrcLintTargets.length > 0) {
      tasks.push(
        runNodeScript('lint:changed', [
          path.join(ROOT, 'scripts', 'runQuietCommand.mjs'),
          'lint',
          ...changedSrcLintTargets,
        ])
      );
    }
  } else if (mode === 'full') {
    tasks.push(
      runNodeScript('docs', [
        '--import',
        './tests/registerTypeScript.mjs',
        path.join(ROOT, 'scripts', 'checkDocsSync.mjs'),
      ]),
      runNodeScript('tests:all', [
        '--import',
        './tests/registerTypeScript.mjs',
        path.join(ROOT, 'scripts', 'runTestsQuiet.mjs'),
      ]),
      runNodeScript('build', [path.join(ROOT, 'scripts', 'runQuietCommand.mjs'), 'build']),
      runNodeScript('lint', [path.join(ROOT, 'scripts', 'runQuietCommand.mjs'), 'lint'])
    );
  } else {
    throw new Error(`Unsupported verify mode "${mode}". Use "fast" or "full".`);
  }

  const results = await Promise.all(tasks);
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
  const failed = results.filter((r) => !r.ok);
  return {
    mode,
    ok: failed.length === 0,
    elapsedSec,
    results,
  };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const mode = process.argv[2] || 'fast';
  const summary = await runVerifyGate(mode);
  const header = `[verify:${summary.mode}] ${summary.ok ? 'PASS' : 'FAIL'} (${summary.elapsedSec}s wall-clock)`;
  console[summary.ok ? 'log' : 'error'](header);
  for (const r of summary.results) {
    const firstLine = r.output.split(/\r?\n/).find((l) => l.trim().length > 0) || `${r.label} (${r.elapsedSec}s)`;
    if (r.ok) {
      console.log(`  ✓ ${firstLine}`);
    } else {
      console.error(`  ✗ ${r.label} (${r.elapsedSec}s):`);
      console.error(`    ${compactOutput(r.output, 22).replace(/\n/g, '\n    ')}`);
    }
  }
  process.exit(summary.ok ? 0 : 1);
}
