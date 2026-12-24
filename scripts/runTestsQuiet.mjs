import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from 'node:test';

import {
  detectChangedRelFiles,
  listAllTestFiles,
  resolveAffectedTests,
  saveWorkspaceTestManifest,
} from './affectedTests.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const COMPILE_CACHE_DIR = path.join(ROOT, 'node_modules', '.cache', 'node-compile-cache');
const MAX_DISPLAYED_FAILURES = 12;

function enableCompileCacheEnv() {
  try {
    fs.mkdirSync(COMPILE_CACHE_DIR, { recursive: true });
    if (!process.env.NODE_COMPILE_CACHE) {
      process.env.NODE_COMPILE_CACHE = COMPILE_CACHE_DIR;
    }
  } catch {
    // Non-fatal: tests still run cleanly without compile cache.
  }
}

function resolveTargetFiles(args) {
  const cleaned = args.filter((a) => a && a !== '--');
  if (cleaned.includes('--changed')) {
    const explicit = cleaned.filter((a) => a !== '--changed');
    if (explicit.length > 0) {
      const affected = resolveAffectedTests(explicit, ROOT);
      return { files: affected.files, scopeNote: `${affected.mode}:${affected.reason}`, updateManifest: false };
    }
    const detected = detectChangedRelFiles(ROOT);
    const affected = resolveAffectedTests(detected.files, ROOT, {
      allowEmptyCached: detected.source === 'manifest',
    });
    return {
      files: affected.files,
      scopeNote: `${affected.mode}:${affected.reason}`,
      updateManifest: true,
    };
  }
  if (cleaned.length > 0) {
    const resolved = cleaned.map((arg) => {
      if (fs.existsSync(arg)) return path.resolve(arg);
      const inTests = path.join(ROOT, 'tests', arg.endsWith('.test.mjs') ? arg : `${arg}.test.mjs`);
      if (fs.existsSync(inTests)) return inTests;
      return path.resolve(ROOT, arg);
    });
    return { files: resolved, scopeNote: 'explicit', updateManifest: false };
  }
  return { files: listAllTestFiles(ROOT), scopeNote: 'all', updateManifest: true };
}

/**
 * Deduplicates identical failure messages (e.g. a broken shared module import)
 * so AI context stays compact while preserving exact root cause & stack trace.
 */
export function compactFailuresForAi(failures, maxUnique = MAX_DISPLAYED_FAILURES) {
  const groups = [];
  const byKey = new Map();
  for (const item of failures) {
    const firstLine = String(item.message || '').split('\n')[0].trim().slice(0, 180);
    const key = firstLine || item.name;
    const existing = byKey.get(key);
    if (existing) {
      existing.count += 1;
      if (existing.extraFiles.length < 4 && item.file) {
        existing.extraFiles.push(item.file);
      }
    } else {
      const entry = { primary: item, count: 1, extraFiles: [] };
      byKey.set(key, entry);
      groups.push(entry);
    }
  }
  return {
    displayed: groups.slice(0, maxUnique),
    omittedGroups: Math.max(0, groups.length - maxUnique),
  };
}

export async function runQuietTests(args = process.argv.slice(2)) {
  enableCompileCacheEnv();
  const { files, scopeNote, updateManifest } = resolveTargetFiles(args);
  const startMs = Date.now();

  if (files.length === 0 && scopeNote.startsWith('cached:')) {
    return {
      filesCount: 0,
      scopeNote,
      passed: 0,
      failed: 0,
      skipped: 0,
      elapsedSec: '0.0',
      failures: [],
    };
  }

  let passed = 0;
  let failed = 0;
  let skipped = 0;
  const failures = [];

  const stream = run({
    files,
    concurrency: true,
  });

  for await (const event of stream) {
    if (event.type === 'test:pass') {
      if (event.data.details?.type !== 'suite') {
        passed += 1;
      }
    } else if (event.type === 'test:fail') {
      const err = event.data.details?.error;
      if (event.data.details?.type !== 'suite' && err?.failureType !== 'subtestsFailed') {
        failed += 1;
        const msg = err?.cause?.message || err?.message || String(err ?? 'Unknown failure');
        const stack = err?.cause?.stack || err?.stack || '';
        failures.push({
          name: event.data.name,
          file: event.data.file ? path.relative(ROOT, event.data.file) : '',
          line: event.data.line ?? '',
          message: msg,
          stack: stack.split('\n').slice(0, 6).join('\n'),
        });
      }
    } else if (event.type === 'test:skip') {
      if (event.data.details?.type !== 'suite') {
        skipped += 1;
      }
    }
  }

  if (failed === 0 && updateManifest) {
    saveWorkspaceTestManifest(ROOT);
  }

  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
  return { filesCount: files.length, scopeNote, passed, failed, skipped, elapsedSec, failures };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const res = await runQuietTests(process.argv.slice(2));
  const scopeTag = res.scopeNote && res.scopeNote !== 'all' ? ` [${res.scopeNote}]` : '';
  if (res.failed === 0) {
    if (res.filesCount === 0 && res.scopeNote.startsWith('cached:')) {
      console.log(`[test:quiet] PASS — 0 files changed since last green run${scopeTag} (${res.elapsedSec}s)`);
      process.exit(0);
    }
    const skipNote = res.skipped > 0 ? `, ${res.skipped} skipped` : '';
    console.log(
      `[test:quiet] PASS — ${res.passed} tests across ${res.filesCount} file(s)${scopeTag}${skipNote} (${res.elapsedSec}s)`
    );
    process.exit(0);
  } else {
    console.error(
      `[test:quiet] FAIL — ${res.failed} failed, ${res.passed} passed across ${res.filesCount} file(s)${scopeTag} (${res.elapsedSec}s):`
    );
    const { displayed, omittedGroups } = compactFailuresForAi(res.failures);
    for (const group of displayed) {
      const f = group.primary;
      const loc = f.file ? ` (${f.file}:${f.line})` : '';
      const dupNote =
        group.count > 1
          ? ` [×${group.count} occurrences${group.extraFiles.length ? `, e.g. ${group.extraFiles.join(', ')}` : ''}]`
          : '';
      console.error(`  ✗ ${f.name}${loc}${dupNote}`);
      console.error(`    ${String(f.message).split('\n').slice(0, 4).join('\n    ')}`);
      if (f.stack) {
        for (const line of f.stack.split('\n').slice(1, 4)) {
          console.error(`    ${line}`);
        }
      }
    }
    if (omittedGroups > 0) {
      console.error(`  ... (${omittedGroups} additional unique failure(s) omitted; run \`npm run test:fast -- <file>\`)`);
    }
    process.exit(1);
  }
}
