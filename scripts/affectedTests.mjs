import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const MANIFEST_VERSION = 1;

const FULL_SUITE_TRIGGER_FILES = new Set([
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'tests/registerTypeScript.mjs',
  'src/game/types.ts',
  'src/game/classes.ts',
  'src/data/dataRegistry.ts',
]);

const DOC_SYNC_FILES = new Set([
  'AGENTS.md',
  'SKILL.md',
  'SYSTEM_MAP_FOR_AI.md',
  'GAME_DESIGN_DOC.md',
  'HERO_AND_GEAR_FULL_REFERENCE.md',
  'docs/HERO_ROSTER_REFERENCE.md',
  'docs/ENEMY_AND_BOSS_CODEX.md',
  'docs/GAME_ARCHITECTURE_SPEC.md',
  'docs/LORE_AND_WORLD.md',
  'docs/AI_CODE_INDEX.md',
  'scripts/checkDocsSync.mjs',
  'scripts/syncDocTables.mjs',
  'scripts/generateAiIndex.mjs',
]);

const TRACKED_ROOT_FILES = [
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'AGENTS.md',
  'SKILL.md',
  'SYSTEM_MAP_FOR_AI.md',
  'GAME_DESIGN_DOC.md',
  'HERO_AND_GEAR_FULL_REFERENCE.md',
];

const IMPORT_RE = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

export function getTestManifestPath(rootDir = ROOT) {
  return path.join(rootDir, 'node_modules', '.cache', 'stickman-test-manifest.json');
}

export function listAllTestFiles(rootDir = ROOT) {
  const testsDir = path.join(rootDir, 'tests');
  return fs
    .readdirSync(testsDir)
    .filter((f) => f.endsWith('.test.mjs'))
    .sort()
    .map((f) => path.join(testsDir, f));
}

function normalizeRel(rootDir, filePath) {
  return path.relative(rootDir, filePath).replace(/\\/g, '/');
}

function resolveRelativeImport(fromFile, specifier) {
  if (!specifier.startsWith('.')) return null;
  const base = path.resolve(path.dirname(fromFile), specifier);
  const candidates = path.extname(base)
    ? [base]
    : [base + '.ts', base + '.tsx', base + '.mjs', base + '.js', base + '.json', path.join(base, 'index.ts')];
  for (const cand of candidates) {
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
      return cand;
    }
  }
  return null;
}

function extractDirectImports(filePath) {
  if (!/\.(?:ts|tsx|mjs|js)$/.test(filePath)) return [];
  let text = '';
  try {
    text = fs.readFileSync(filePath, 'utf8');
  } catch {
    return [];
  }
  const deps = [];
  IMPORT_RE.lastIndex = 0;
  let match;
  while ((match = IMPORT_RE.exec(text)) !== null) {
    const spec = match[1] || match[2];
    if (!spec) continue;
    const resolved = resolveRelativeImport(filePath, spec);
    if (resolved) deps.push(resolved);
  }
  return deps;
}

function collectProjectSourceFiles(rootDir, includeDocs = false) {
  const roots = includeDocs ? ['src', 'tests', 'scripts', 'server', 'docs', '.agents/skills'] : ['src', 'tests', 'scripts', 'server'];
  const out = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(?:ts|tsx|mjs|js|json|css|md)$/.test(entry.name)) out.push(full);
    }
  };
  for (const rel of roots) walk(path.join(rootDir, rel));
  if (includeDocs) {
    for (const rel of TRACKED_ROOT_FILES) {
      const full = path.join(rootDir, rel);
      if (fs.existsSync(full)) out.push(full);
    }
  }
  return out;
}

/**
 * Captures a fast (mtimeMs:size) fingerprint of all tracked workspace files so
 * change detection works identically with or without a `.git` repository.
 */
export function captureWorkspaceFingerprint(rootDir = ROOT) {
  const files = {};
  for (const abs of collectProjectSourceFiles(rootDir, true)) {
    try {
      const st = fs.statSync(abs);
      files[normalizeRel(rootDir, abs)] = `${Math.trunc(st.mtimeMs)}:${st.size}`;
    } catch {
      // Skip vanished transient files
    }
  }
  return { version: MANIFEST_VERSION, files };
}

export function saveWorkspaceTestManifest(rootDir = ROOT) {
  const manifestPath = getTestManifestPath(rootDir);
  try {
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    const snapshot = captureWorkspaceFingerprint(rootDir);
    fs.writeFileSync(manifestPath, JSON.stringify(snapshot), 'utf8');
  } catch {
    // Non-fatal
  }
}

export function diffWorkspaceAgainstManifest(rootDir = ROOT) {
  const manifestPath = getTestManifestPath(rootDir);
  if (!fs.existsSync(manifestPath)) return null;
  let prev;
  try {
    prev = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    return null;
  }
  if (!prev || prev.version !== MANIFEST_VERSION || !prev.files) return null;

  const curr = captureWorkspaceFingerprint(rootDir).files;
  const changed = [];
  for (const [rel, sig] of Object.entries(curr)) {
    if (prev.files[rel] !== sig) changed.push(rel);
  }
  for (const rel of Object.keys(prev.files)) {
    if (!(rel in curr)) changed.push(rel);
  }
  return changed.sort();
}

/**
 * Builds reverse dependency map: targetAbsPath -> Set<importerAbsPath>.
 */
export function buildReverseImportGraph(rootDir = ROOT) {
  const files = collectProjectSourceFiles(rootDir, false);
  const reverse = new Map();
  for (const file of files) {
    for (const dep of extractDirectImports(file)) {
      let set = reverse.get(dep);
      if (!set) {
        set = new Set();
        reverse.set(dep, set);
      }
      set.add(file);
    }
  }
  return reverse;
}

export function getGitChangedRelFiles(rootDir = ROOT) {
  const changed = new Set();
  try {
    const status = execFileSync('git', ['status', '--porcelain'], {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    for (const rawLine of status.split(/\r?\n/)) {
      if (!rawLine.trim()) continue;
      const body = rawLine.slice(3).trim();
      const target = body.includes(' -> ') ? body.split(' -> ').pop().trim() : body;
      const clean = target.replace(/^"(.*)"$/, '$1').replace(/\\/g, '/');
      if (clean) changed.add(clean);
    }
  } catch {
    return null;
  }

  return [...changed].sort();
}

/**
 * Detects changed files using Git working-tree diff first, then falling back
 * to the local mtime:size manifest snapshot (ideal for non-git workspaces).
 */
export function detectChangedRelFiles(rootDir = ROOT) {
  const gitChanged = getGitChangedRelFiles(rootDir);
  if (gitChanged && gitChanged.length > 0) {
    return { source: 'git', files: gitChanged };
  }
  const manifestDiff = diffWorkspaceAgainstManifest(rootDir);
  if (manifestDiff !== null) {
    return { source: 'manifest', files: manifestDiff };
  }
  return { source: 'none', files: null };
}

/**
 * Resolves the minimal, safe set of test files affected by `changedRelFiles`.
 * Guarantees safety by falling back to the full suite whenever core shared config changes.
 */
export function resolveAffectedTests(changedRelFiles, rootDir = ROOT, options = {}) {
  const allTests = listAllTestFiles(rootDir);
  if (changedRelFiles === null || changedRelFiles === undefined) {
    return { mode: 'full', reason: 'no-baseline', files: allTests, changedCount: 0 };
  }
  if (changedRelFiles.length === 0) {
    if (options.allowEmptyCached) {
      return { mode: 'cached', reason: '0-files-changed', files: [], changedCount: 0 };
    }
    return { mode: 'full', reason: 'no-diff', files: allTests, changedCount: 0 };
  }

  const normalized = changedRelFiles.map((f) => f.replace(/\\/g, '/'));
  for (const rel of normalized) {
    if (FULL_SUITE_TRIGGER_FILES.has(rel)) {
      return { mode: 'full', reason: `core-file:${rel}`, files: allTests, changedCount: normalized.length };
    }
  }

  const changedSet = new Set(normalized);
  const reverseGraph = buildReverseImportGraph(rootDir);
  const selected = new Set();
  const HUB_BARRIER_REL = new Set([
    'src/game/engine.ts',
    'src/game/features/soloParty.ts',
    'src/game/features/combatHitExecutor.ts',
    'src/game/features/combatResolve.ts',
    'src/game/features/stepHeroControllersPhase.ts',
    'src/game/features/matchLifecycleRuntime.ts',
    'src/game/features/engineHudEmitter.ts',
    'src/game/features/localPvpSessionRuntime.ts',
    'src/game/heroes/actions/heroActionRegistry.ts',
  ]);
  const ENGINE_SMOKE_TESTS = [
    path.join(rootDir, 'tests', 'architectureRefactor.test.mjs'),
    path.join(rootDir, 'tests', 'soloParty.test.mjs'),
  ];

  const isHubBarrier = (absPath, relPath) => {
    if (changedSet.has(relPath)) return false;
    if (HUB_BARRIER_REL.has(relPath)) return true;
    const imps = reverseGraph.get(absPath);
    if (!imps) return false;
    let nonTestCount = 0;
    for (const candidate of imps) {
      const candRel = normalizeRel(rootDir, candidate);
      if (!(candRel.startsWith('tests/') && candRel.endsWith('.test.mjs'))) {
        nonTestCount += 1;
        if (nonTestCount >= 12) return true;
      }
    }
    return false;
  };

  for (const rel of normalized) {
    if (rel.startsWith('tests/') && rel.endsWith('.test.mjs')) {
      const abs = path.join(rootDir, rel);
      if (fs.existsSync(abs)) selected.add(abs);
      continue;
    }

    if (DOC_SYNC_FILES.has(rel) || rel.startsWith('src/data/') || rel.startsWith('.agents/skills/') || rel.startsWith('docs/')) {
      selected.add(path.join(rootDir, 'tests', 'docsSync.test.mjs'));
      selected.add(path.join(rootDir, 'tests', 'tokenOptimization.test.mjs'));
    }

    if (rel.startsWith('src/styles/') || rel === 'src/index.css' || rel.startsWith('scripts/')) {
      selected.add(path.join(rootDir, 'tests', 'tokenOptimization.test.mjs'));
    }

    const startAbs = path.join(rootDir, rel);
    const queue = [{ file: startAbs, depth: 0 }];
    const visited = new Set([startAbs]);
    while (queue.length > 0) {
      const { file, depth } = queue.shift();
      if (depth > 5) continue;
      const importers = reverseGraph.get(file);
      if (!importers) continue;
      for (const imp of importers) {
        if (visited.has(imp)) continue;
        visited.add(imp);
        const impRel = normalizeRel(rootDir, imp);
        if (impRel.startsWith('tests/') && impRel.endsWith('.test.mjs')) {
          selected.add(imp);
        } else if (isHubBarrier(imp, impRel)) {
          // Stop hub fanout through shared runtime orchestrators for localized edits.
          // For feature hubs (e.g. soloParty.ts), include their direct test files;
          // for the global engine orchestrator, rely on ENGINE_SMOKE_TESTS unless engine.ts was edited.
          if (impRel !== 'src/game/engine.ts') {
            const hubImporters = reverseGraph.get(imp);
            if (hubImporters) {
              for (const hubImp of hubImporters) {
                const hubImpRel = normalizeRel(rootDir, hubImp);
                if (hubImpRel.startsWith('tests/') && hubImpRel.endsWith('.test.mjs')) {
                  selected.add(hubImp);
                }
              }
            }
          }
          for (const smoke of ENGINE_SMOKE_TESTS) {
            if (fs.existsSync(smoke)) selected.add(smoke);
          }
        } else {
          queue.push({ file: imp, depth: depth + 1 });
        }
      }
    }
  }

  if (selected.size === 0) {
    const fallback = path.join(rootDir, 'tests', 'tokenOptimization.test.mjs');
    return {
      mode: 'targeted',
      reason: 'non-test-assets-sanity',
      files: fs.existsSync(fallback) ? [fallback] : allTests.slice(0, 1),
      changedCount: normalized.length,
    };
  }

  const sorted = [...selected].filter((f) => fs.existsSync(f)).sort();
  if (sorted.length >= allTests.length) {
    return { mode: 'full', reason: 'all-tests-affected', files: allTests, changedCount: normalized.length };
  }
  return { mode: 'targeted', reason: 'import-graph', files: sorted, changedCount: normalized.length };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const detected = detectChangedRelFiles(ROOT);
  const res = resolveAffectedTests(detected.files, ROOT, { allowEmptyCached: detected.source === 'manifest' });
  console.log(
    `[affected-tests] ${res.mode} (${detected.source}:${res.reason}): ${res.files.length} test file(s) from ${res.changedCount} changed file(s)`
  );
  for (const f of res.files) {
    console.log(`  - ${normalizeRel(ROOT, f)}`);
  }
}
