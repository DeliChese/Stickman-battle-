import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CACHE_ROOT = path.join(ROOT, 'node_modules', '.cache');
const NODE_COMPILE_CACHE_DIR = path.join(CACHE_ROOT, 'node-compile-cache');
const ESLINT_CACHE_FILE = path.join(CACHE_ROOT, 'eslintcache');

function buildChildEnv() {
  try {
    fs.mkdirSync(NODE_COMPILE_CACHE_DIR, { recursive: true });
  } catch {
    // Non-fatal: proceed without V8 compile cache dir.
  }
  return {
    ...process.env,
    NODE_COMPILE_CACHE: process.env.NODE_COMPILE_CACHE || NODE_COMPILE_CACHE_DIR,
  };
}

export function formatTail(text, maxLines = 45) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);
  if (lines.length <= maxLines) return lines.join('\n');
  return [`... (${lines.length - maxLines} earlier line(s) omitted)`, ...lines.slice(-maxLines)].join('\n');
}

function runNodeBinSync(binRelPath, args) {
  const binPath = path.join(ROOT, binRelPath);
  const res = spawnSync(process.execPath, [binPath, ...args], {
    cwd: ROOT,
    env: buildChildEnv(),
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  return {
    status: res.status ?? (res.error ? 1 : 0),
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? (res.error ? String(res.error) : ''),
  };
}

function runNodeBinAsync(binRelPath, args) {
  const binPath = path.join(ROOT, binRelPath);
  return new Promise((resolvePromise) => {
    const child = spawn(process.execPath, [binPath, ...args], {
      cwd: ROOT,
      env: buildChildEnv(),
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (err) => {
      resolvePromise({ status: 1, stdout, stderr: `${stderr}\n${String(err)}` });
    });
    child.on('close', (code) => {
      resolvePromise({ status: code ?? 1, stdout, stderr });
    });
  });
}

export function runTypecheckQuiet() {
  const startMs = Date.now();
  const tsc = runNodeBinSync('node_modules/typescript/bin/tsc', ['-b']);
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
  if (tsc.status !== 0) {
    return {
      ok: false,
      summary: `[typecheck:quiet] FAIL — tsc -b failed (${elapsedSec}s)`,
      details: formatTail(`${tsc.stdout}\n${tsc.stderr}`, 40),
    };
  }
  return {
    ok: true,
    summary: `[typecheck:quiet] PASS — incremental tsc -b (${elapsedSec}s)`,
    details: '',
  };
}

export async function runBuildQuietAsync() {
  const startMs = Date.now();
  // tsconfig.json uses noEmit: true, so tsc -b and vite build are independent and safe to run in parallel.
  const [tsc, vite] = await Promise.all([
    runNodeBinAsync('node_modules/typescript/bin/tsc', ['-b']),
    runNodeBinAsync('node_modules/vite/bin/vite.js', ['build', '--logLevel', 'warn']),
  ]);
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);

  if (tsc.status !== 0) {
    return {
      ok: false,
      summary: `[build:quiet] FAIL — tsc -b failed (${elapsedSec}s)`,
      details: formatTail(`${tsc.stdout}\n${tsc.stderr}`, 45),
    };
  }
  if (vite.status !== 0) {
    return {
      ok: false,
      summary: `[build:quiet] FAIL — vite build failed (${elapsedSec}s)`,
      details: formatTail(`${vite.stdout}\n${vite.stderr}`, 45),
    };
  }

  const combined = `${vite.stdout}\n${vite.stderr}`;
  const modulesMatch = combined.match(/(\d+)\s+modules transformed/);
  const modulesNote = modulesMatch ? `, ${modulesMatch[1]} modules` : '';
  return {
    ok: true,
    summary: `[build:quiet] PASS — parallel tsc + vite build${modulesNote} (${elapsedSec}s)`,
    details: '',
  };
}

export function runBuildQuiet() {
  const startMs = Date.now();
  const tsc = runNodeBinSync('node_modules/typescript/bin/tsc', ['-b']);
  if (tsc.status !== 0) {
    const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
    return {
      ok: false,
      summary: `[build:quiet] FAIL — tsc -b failed (${elapsedSec}s)`,
      details: formatTail(`${tsc.stdout}\n${tsc.stderr}`, 45),
    };
  }

  const vite = runNodeBinSync('node_modules/vite/bin/vite.js', ['build', '--logLevel', 'warn']);
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
  if (vite.status !== 0) {
    return {
      ok: false,
      summary: `[build:quiet] FAIL — vite build failed (${elapsedSec}s)`,
      details: formatTail(`${vite.stdout}\n${vite.stderr}`, 45),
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

export function runLintQuiet(targetPaths = []) {
  const startMs = Date.now();
  const targets = targetPaths.length > 0 ? targetPaths : ['src'];
  const lint = runNodeBinSync('node_modules/eslint/bin/eslint.js', [
    ...targets,
    '--cache',
    '--cache-location',
    ESLINT_CACHE_FILE,
    '--cache-strategy',
    'content',
  ]);
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
  const combined = `${lint.stdout}\n${lint.stderr}`;

  if (lint.status !== 0) {
    return {
      ok: false,
      summary: `[lint:quiet] FAIL — eslint ${targets.join(' ')} (${elapsedSec}s)`,
      details: formatTail(combined, 45),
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

export async function runQuietCommand(mode, extraArgs = []) {
  if (mode === 'build') return runBuildQuietAsync();
  if (mode === 'lint') return runLintQuiet(extraArgs);
  if (mode === 'typecheck') return runTypecheckQuiet();
  throw new Error(`Unsupported mode "${mode}". Use "build", "lint", or "typecheck".`);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const mode = process.argv[2];
  const extraArgs = process.argv.slice(3).filter((a) => a && a !== '--');
  const result = await runQuietCommand(mode, extraArgs);
  if (result.ok) {
    console.log(result.summary);
    process.exit(0);
  }
  console.error(result.summary);
  if (result.details) console.error(result.details);
  process.exit(1);
}
