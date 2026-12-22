import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from 'node:test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function resolveTargetFiles(args) {
  const cleaned = args.filter((a) => a && a !== '--');
  if (cleaned.length > 0) {
    return cleaned.map((arg) => {
      if (fs.existsSync(arg)) return path.resolve(arg);
      const inTests = path.join(ROOT, 'tests', arg.endsWith('.test.mjs') ? arg : `${arg}.test.mjs`);
      if (fs.existsSync(inTests)) return inTests;
      return path.resolve(ROOT, arg);
    });
  }
  const testsDir = path.join(ROOT, 'tests');
  return fs
    .readdirSync(testsDir)
    .filter((f) => f.endsWith('.test.mjs'))
    .sort()
    .map((f) => path.join(testsDir, f));
}

export async function runQuietTests(args = process.argv.slice(2)) {
  const files = resolveTargetFiles(args);
  const startMs = Date.now();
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

  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
  return { filesCount: files.length, passed, failed, skipped, elapsedSec, failures };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const res = await runQuietTests(process.argv.slice(2));
  if (res.failed === 0) {
    const skipNote = res.skipped > 0 ? `, ${res.skipped} skipped` : '';
    console.log(
      `[test:quiet] PASS — ${res.passed} tests across ${res.filesCount} file(s)${skipNote} (${res.elapsedSec}s)`
    );
    process.exit(0);
  } else {
    console.error(
      `[test:quiet] FAIL — ${res.failed} failed, ${res.passed} passed across ${res.filesCount} file(s) (${res.elapsedSec}s):`
    );
    for (const f of res.failures) {
      const loc = f.file ? ` (${f.file}:${f.line})` : '';
      console.error(`  ✗ ${f.name}${loc}`);
      console.error(`    ${f.message}`);
      if (f.stack) {
        for (const line of f.stack.split('\n').slice(1, 5)) {
          console.error(`    ${line}`);
        }
      }
    }
    process.exit(1);
  }
}
