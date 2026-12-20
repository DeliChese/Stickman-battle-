import test from 'node:test';
import assert from 'node:assert/strict';

import { runDocsSyncChecks } from '../scripts/checkDocsSync.mjs';

test('documentation and studio skill index stay synchronized with live runtime data', () => {
  const result = runDocsSyncChecks();
  assert.ok(result.totalChecks > 100, `Expected >100 doc-sync checks, got ${result.totalChecks}`);
  assert.equal(
    result.failures.length,
    0,
    `Documentation drift detected:\n${result.failures
      .map((f) => `- [${f.name}] ${f.detail}`)
      .join('\n')}`,
  );
});
