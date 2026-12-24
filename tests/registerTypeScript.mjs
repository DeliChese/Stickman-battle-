import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CACHE_VERSION = 'v1-es2022-reactjsx';
const CACHE_DIR = resolve(process.cwd(), 'node_modules', '.cache', 'stickman-ts-cache');
const DISABLE_DISK_CACHE =
  process.env.STICKMAN_TS_CACHE === '0' || process.env.STICKMAN_TS_LOADER_NO_CACHE === '1';
const DISABLE_ESBUILD = process.env.STICKMAN_TS_LOADER_NO_ESBUILD === '1';

let cacheDirReady = false;
let esbuildMod = undefined; // undefined = not attempted yet, null = unavailable
let tsMod = null;
const require = createRequire(import.meta.url);

// Warm in-process map avoids repeated disk reads if the same file is reloaded.
const memoryCache = new Map();

function ensureCacheDir() {
  if (cacheDirReady || DISABLE_DISK_CACHE) return;
  try {
    mkdirSync(CACHE_DIR, { recursive: true });
    cacheDirReady = true;
  } catch {
    // Non-fatal: continue with in-memory transpilation.
  }
}

function getEsbuild() {
  if (DISABLE_ESBUILD) return null;
  if (esbuildMod !== undefined) return esbuildMod;
  try {
    esbuildMod = require('esbuild');
  } catch {
    esbuildMod = null;
  }
  return esbuildMod;
}

function getTypeScript() {
  if (!tsMod) {
    tsMod = require('typescript');
  }
  return tsMod;
}

function transpileTypeScript(source, filePath) {
  const isTsx = filePath.endsWith('.tsx');
  const hash = createHash('sha1')
    .update(CACHE_VERSION)
    .update('\0')
    .update(isTsx ? 'tsx' : 'ts')
    .update('\0')
    .update(source)
    .digest('hex');

  const memHit = memoryCache.get(hash);
  if (memHit !== undefined) return memHit;

  const cacheFile = join(CACHE_DIR, `${hash}.mjs`);
  if (!DISABLE_DISK_CACHE && existsSync(cacheFile)) {
    try {
      const cached = readFileSync(cacheFile, 'utf8');
      memoryCache.set(hash, cached);
      return cached;
    } catch {
      // Fall through and regenerate cleanly.
    }
  }

  let outputText;
  const esbuild = getEsbuild();
  if (esbuild) {
    outputText = esbuild.transformSync(source, {
      loader: isTsx ? 'tsx' : 'ts',
      format: 'esm',
      target: 'es2022',
      jsx: 'automatic',
      sourcefile: filePath,
      keepNames: true,
    }).code;
  } else {
    const ts = getTypeScript();
    outputText = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
      fileName: filePath,
    }).outputText;
  }

  memoryCache.set(hash, outputText);
  if (!DISABLE_DISK_CACHE) {
    ensureCacheDir();
    if (cacheDirReady) {
      const tmpFile = `${cacheFile}.${process.pid}.${Math.random().toString(36).slice(2, 7)}.tmp`;
      try {
        writeFileSync(tmpFile, outputText, 'utf8');
        renameSync(tmpFile, cacheFile);
      } catch {
        try {
          unlinkSync(tmpFile);
        } catch {
          // Ignore race cleanup errors from parallel test workers.
        }
      }
    }
  }
  return outputText;
}

// Match the app's bundler resolution while running its actual modules in Node.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'virtual:public-sfx') {
      return { url: 'data:text/javascript,export default []', shortCircuit: true };
    }
    if (specifier.startsWith('.') && context.parentURL) {
      const url = new URL(specifier, context.parentURL);
      const targetPath = fileURLToPath(url);
      if (!extname(targetPath)) {
        for (const suffix of ['.ts', '.tsx', '.json']) {
          if (existsSync(targetPath + suffix)) return next(url.href + suffix, context);
        }
      }
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith('file:') && /\.(png|jpg|webp|svg|css)$/.test(url)) {
      return { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(url)};` };
    }
    if (url.startsWith('file:') && /\.tsx?$/.test(url)) {
      const filePath = fileURLToPath(url);
      const source = readFileSync(filePath, 'utf8');
      return {
        format: 'module',
        shortCircuit: true,
        source: transpileTypeScript(source, filePath),
      };
    }
    if (url.startsWith('file:') && url.endsWith('.json')) {
      return {
        format: 'module',
        shortCircuit: true,
        source: `export default ${readFileSync(fileURLToPath(url), 'utf8')};`,
      };
    }
    return next(url, context);
  },
});
