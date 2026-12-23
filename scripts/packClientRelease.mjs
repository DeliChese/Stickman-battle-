import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildLauncherBat } from './buildLauncherBat.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const releaseDir = path.join(rootDir, 'release');
const stageDir = path.join(releaseDir, 'stage');
const launcherSrcDir = path.join(rootDir, 'launcher');
const distDir = path.join(rootDir, 'dist');

const DEFAULT_REPO_SLUG = 'DeliChese/Stickman-battle-';
const DEFAULT_RELEASE_TAG = 'client-latest';

function getPkgVersion() {
  const pkg = JSON.parse(readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  return String(pkg.version || '0.1.0');
}

function getCommitSha() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.trim();
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: rootDir, encoding: 'utf8' }).trim();
  } catch {
    return 'local';
  }
}

function sha256File(filePath) {
  const hash = createHash('sha256');
  hash.update(readFileSync(filePath));
  return hash.digest('hex');
}

function createZipFromDir(sourceDir, outZipPath) {
  if (existsSync(outZipPath)) rmSync(outZipPath, { force: true });
  if (process.platform === 'win32') {
    const srcPattern = `${path.resolve(sourceDir)}\\*`;
    const dstZip = path.resolve(outZipPath);
    const esc = (s) => s.replace(/'/g, "''");
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        `$ProgressPreference = 'SilentlyContinue'; $ErrorActionPreference = 'Stop'; Compress-Archive -Path '${esc(srcPattern)}' -DestinationPath '${esc(dstZip)}' -Force`,
      ],
      { stdio: 'inherit' }
    );
  } else {
    execFileSync('zip', ['-rq', path.resolve(outZipPath), '.'], {
      cwd: path.resolve(sourceDir),
      stdio: 'inherit',
    });
  }
}

function shouldCopyDistEntry(srcPath) {
  const rel = path.relative(distDir, srcPath).replace(/\\/g, '/');
  if (rel.startsWith('assets/aistudio/') && rel.toLowerCase().endsWith('.md')) return false;
  return true;
}

function main() {
  const args = new Set(process.argv.slice(2));
  const shouldBuild = args.has('--build') || !existsSync(path.join(distDir, 'index.html'));
  if (shouldBuild) {
    console.log('[release:pack] Running npm run build...');
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    execFileSync(npmCmd, ['run', 'build'], { cwd: rootDir, stdio: 'inherit', shell: process.platform === 'win32' });
  }

  if (!existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('Missing dist/index.html after build.');
  }

  const version = getPkgVersion();
  const commit = getCommitSha();
  const shortSha = commit.slice(0, 7);
  const repoSlug = process.env.STICKMAN_RELEASE_REPO || DEFAULT_REPO_SLUG;
  const releaseTag = process.env.STICKMAN_RELEASE_TAG || DEFAULT_RELEASE_TAG;
  const builtAt = new Date().toISOString();

  // Prepare clean stage directory
  rmSync(stageDir, { recursive: true, force: true });
  mkdirSync(path.join(stageDir, 'server'), { recursive: true });

  // 1. Copy built frontend (excluding internal dev markdown notes)
  cpSync(distDir, path.join(stageDir, 'dist'), {
    recursive: true,
    filter: shouldCopyDistEntry,
  });

  // 2. Copy standalone Node server & plugins (zero node_modules dependencies)
  for (const serverFile of ['standaloneServer.mjs', 'playerAccountsPlugin.mjs', 'pvpRelayPlugin.mjs']) {
    cpSync(path.join(rootDir, 'server', serverFile), path.join(stageDir, 'server', serverFile));
  }

  // 3. Copy icon for Desktop shortcut
  const faviconIco = path.join(rootDir, 'public', 'favicon.ico');
  if (existsSync(faviconIco)) {
    cpSync(faviconIco, path.join(stageDir, 'icon.ico'));
  }

  // 4. Write release metadata
  const releaseMeta = {
    app: 'stickman-battle',
    version,
    commit,
    shortSha,
    builtAt,
  };
  writeFileSync(path.join(stageDir, 'release-meta.json'), JSON.stringify(releaseMeta, null, 2) + '\n', 'utf8');

  // 5. Pack game bundle zip
  const bundleFile = 'stickman-battle-bundle.zip';
  const bundlePath = path.join(releaseDir, bundleFile);
  createZipFromDir(stageDir, bundlePath);
  const bundleSha256 = sha256File(bundlePath);
  const bundleSize = statSync(bundlePath).size;

  // 6. Write release-manifest.json
  const manifest = {
    app: 'stickman-battle',
    version,
    commit,
    shortSha,
    builtAt,
    port: 47200,
    url: 'http://stickman.localhost:47200',
    bundleFile,
    bundleUrl: `https://github.com/${repoSlug}/releases/download/${releaseTag}/${bundleFile}`,
    sha256: bundleSha256,
    sizeBytes: bundleSize,
  };
  const manifestPath = path.join(releaseDir, 'release-manifest.json');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  // 7. Build self-contained StickmanBattle.bat and pack tiny launcher zip to share with friends
  buildLauncherBat();
  const launcherStage = path.join(releaseDir, 'launcher-stage');
  rmSync(launcherStage, { recursive: true, force: true });
  mkdirSync(launcherStage, { recursive: true });
  for (const name of ['StickmanBattle.bat', 'HUONG_DAN_CHOI.txt']) {
    cpSync(path.join(launcherSrcDir, name), path.join(launcherStage, name));
  }
  const launcherZipPath = path.join(releaseDir, 'StickmanBattle-Launcher.zip');
  createZipFromDir(launcherStage, launcherZipPath);
  rmSync(launcherStage, { recursive: true, force: true });
  const launcherSize = statSync(launcherZipPath).size;

  console.log('[release:pack] Done:');
  console.log(`  - ${bundleFile}: ${(bundleSize / (1024 * 1024)).toFixed(2)} MB (sha256: ${bundleSha256})`);
  console.log(`  - release-manifest.json: ${manifestPath}`);
  console.log(`  - StickmanBattle-Launcher.zip: ${(launcherSize / 1024).toFixed(1)} KB`);
}

main();
