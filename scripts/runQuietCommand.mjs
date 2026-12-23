import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function formatTail(text, maxLines = 80) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);
  if (lines.length <= maxLines) return lines.join('\n');
  return [`... (${lines.length - maxLines} earlier line(s) omitted)`, ...lines.slice(-maxLines)].join('\n');
}

function runNodeBin(binRelPath, args) {
  const binPath = path.join(ROOT, binRelPath);
  const res = spawnSync(process.execPath, [binPath, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  return {
    status: res.status ?? (res.error ? 1 : 0),
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? (res.error ? String(res.error) : ''),
  };
}

export function runBuildQuiet() {
  const startMs = Date.now();
  const tsc = runNodeBin('node_modules/typescript/bin/tsc', ['-b']);
  if (tsc.status !== 0) {
    const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
    return {
      ok: false,
      summary: `[build:quiet] FAIL — tsc -b failed (${elapsedSec}s)`,
      details: formatTail(`${tsc.stdout}\n${tsc.stderr}`),
    };
  }

  const vite = runNodeBin('node_modules/vite/bin/vite.js', ['build']);
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
  if (vite.status !== 0) {
    return {
      ok: false,
      summary: `[build:quiet] FAIL — vite build failed (${elapsedSec}s)`,
      details: formatTail(`${vite.stdout}\n${vite.stderr}`),
    };
  }

  const combined = `${vite.stdout}\n${vite.stderr}`;
  const modulesMatch = combined.match(/(\d+)\s+modules transformed/);
  const modulesNote = modulesMatch ? `, ${modulesMatch[1]} modules` : '';
  return {
    ok: true,
    summary: `[build:quiet] PASS — tsc + vite build${modulesNote} (${elapsedSec}s)`,
    details: '',
  };
}

export function runLintQuiet() {
  const startMs = Date.now();
  const lint = runNodeBin('node_modules/eslint/bin/eslint.js', ['src']);
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
  const combined = `${lint.stdout}\n${lint.stderr}`;

  if (lint.status !== 0) {
    return {
      ok: false,
      summary: `[lint:quiet] FAIL — eslint src (${elapsedSec}s)`,
      details: formatTail(combined),
    };
  }

  const probMatch = combined.match(/(\d+)\s+problems?\s+\((\d+)\s+errors?,\s+(\d+)\s+warnings?\)/);
  const detailNote = probMatch
    ? `${probMatch[2]} errors, ${probMatch[3]} warnings`
    : '0 errors, 0 warnings';
  return {
    ok: true,
    summary: `[lint:quiet] PASS — ${detailNote} (${elapsedSec}s)`,
    details: '',
  };
}

export function runQuietCommand(mode) {
  if (mode === 'build') return runBuildQuiet();
  if (mode === 'lint') return runLintQuiet();
  throw new Error(`Unsupported mode "${mode}". Use "build" or "lint".`);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const mode = process.argv[2];
  const result = runQuietCommand(mode);
  if (result.ok) {
    console.log(result.summary);
    process.exit(0);
  }
  console.error(result.summary);
  if (result.details) console.error(result.details);
  process.exit(1);
}
