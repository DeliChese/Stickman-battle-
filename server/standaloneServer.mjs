import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { playerAccountsPlugin } from './playerAccountsPlugin.mjs';
import { pvpLocalRelayPlugin } from './pvpRelayPlugin.mjs';

const DEFAULT_PORT = 47200;
const DEFAULT_HOST = '0.0.0.0';
const DEFAULT_APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_MANIFEST_URL =
  'https://github.com/DeliChese/Stickman-battle-/releases/download/client-latest/release-manifest.json';
export const UPDATE_RESTART_EXIT_CODE = 42;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.atlas': 'text/plain; charset=utf-8',
  '.skel': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
};

function readAppMetadata(appDir) {
  const meta = { version: '0.1.0', commit: '', shortSha: '', builtAt: '' };
  for (const file of ['release-meta.json', 'package.json']) {
    const full = path.join(appDir, file);
    if (!existsSync(full)) continue;
    try {
      const parsed = JSON.parse(readFileSync(full, 'utf8'));
      if (parsed?.version) meta.version = String(parsed.version);
      if (parsed?.commit) meta.commit = String(parsed.commit);
      if (parsed?.shortSha) meta.shortSha = String(parsed.shortSha);
      else if (meta.commit) meta.shortSha = meta.commit.slice(0, 7);
      if (parsed?.builtAt) meta.builtAt = String(parsed.builtAt);
      if (file === 'release-meta.json') break;
    } catch {
      // ignore invalid metadata
    }
  }
  return meta;
}

function readLocalVersionFile(versionFile) {
  if (!versionFile || !existsSync(versionFile)) return null;
  try {
    return JSON.parse(readFileSync(versionFile, 'utf8'));
  } catch {
    return null;
  }
}

function getRequestOrigin(req) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim().toLowerCase();
  const proto = forwardedProto === 'https' || forwardedProto === 'http' ? forwardedProto : req.socket?.encrypted ? 'https' : 'http';
  const forwardedHost = String(req.headers['x-forwarded-host'] ?? '').split(',')[0].trim();
  const host = forwardedHost || req.headers.host;
  return `${proto}://${host}`;
}

function sendJson(res, statusCode, payload, headOnly = false) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(headOnly ? undefined : JSON.stringify(payload));
}

function createMiddlewareRunner() {
  const stack = [];
  return {
    use(pathOrFn, maybeFn) {
      if (typeof pathOrFn === 'function') {
        stack.push({ prefix: null, fn: pathOrFn });
      } else if (typeof pathOrFn === 'string' && typeof maybeFn === 'function') {
        stack.push({ prefix: pathOrFn, fn: maybeFn });
      }
    },
    run(req, res, done) {
      const originalUrl = req.url || '/';
      const pathname = originalUrl.split('?')[0];
      let index = 0;

      const next = (err) => {
        if (err) return done(err);
        if (res.writableEnded || res.destroyed) return;
        while (index < stack.length) {
          const entry = stack[index++];
          if (entry.prefix) {
            if (pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`)) {
              const prevUrl = req.url;
              const trimmed = originalUrl.slice(entry.prefix.length);
              req.url = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
              let called = false;
              const restoreAndNext = (nextErr) => {
                if (called) return;
                called = true;
                req.url = prevUrl;
                next(nextErr);
              };
              try {
                const maybePromise = entry.fn(req, res, restoreAndNext);
                if (maybePromise && typeof maybePromise.catch === 'function') {
                  maybePromise.catch(restoreAndNext);
                }
              } catch (syncErr) {
                restoreAndNext(syncErr);
              }
              return;
            }
            continue;
          }
          let called = false;
          const safeNext = (nextErr) => {
            if (called) return;
            called = true;
            next(nextErr);
          };
          try {
            const maybePromise = entry.fn(req, res, safeNext);
            if (maybePromise && typeof maybePromise.catch === 'function') {
              maybePromise.catch(safeNext);
            }
          } catch (syncErr) {
            safeNext(syncErr);
          }
          return;
        }
        done();
      };

      next();
    },
  };
}

function isDeniedSegment(relativePath) {
  const segments = relativePath.split(/[\\/]+/).filter(Boolean);
  for (const seg of segments) {
    if (seg === '..' || seg === '.') return true;
    if (seg.startsWith('.')) return true;
    const lower = seg.toLowerCase();
    if (lower.startsWith('stickman-accounts.sqlite')) return true;
    if (lower.endsWith('.crt') || lower.endsWith('.pem')) return true;
  }
  return false;
}

function resolveStaticFile(distDir, rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return { status: 400 };
  }
  if (decoded.includes('\0') || decoded.includes('\\')) {
    return { status: 403 };
  }
  const normalizedPosix = path.posix.normalize(decoded);
  if (normalizedPosix.startsWith('../') || normalizedPosix === '..') {
    return { status: 403 };
  }
  const relative = normalizedPosix.replace(/^\/+/, '');
  if (relative && isDeniedSegment(relative)) {
    return { status: 403 };
  }
  const resolved = path.resolve(distDir, relative);
  const relToDist = path.relative(distDir, resolved);
  if (relToDist.startsWith('..') || path.isAbsolute(relToDist)) {
    return { status: 403 };
  }
  return { status: 200, filePath: resolved, relative };
}

function getCacheControl(relativePath) {
  const norm = relativePath.replace(/\\/g, '/');
  if (norm === 'index.html' || norm === 'manifest.webmanifest' || norm === '') {
    return 'no-cache';
  }
  if (norm.startsWith('assets/')) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=3600';
}

function parseByteRange(rangeHeader, size) {
  if (!rangeHeader || !rangeHeader.startsWith('bytes=')) return null;
  const spec = rangeHeader.slice(6).split(',')[0].trim();
  const match = /^(\d*)-(\d*)$/.exec(spec);
  if (!match) return { invalid: true };
  let start = match[1] === '' ? NaN : Number(match[1]);
  let end = match[2] === '' ? NaN : Number(match[2]);
  if (Number.isNaN(start) && Number.isNaN(end)) return { invalid: true };
  if (Number.isNaN(start)) {
    const suffix = end;
    if (suffix <= 0) return { invalid: true };
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    if (Number.isNaN(end) || end >= size) end = size - 1;
  }
  if (start < 0 || start > end || start >= size) return { invalid: true };
  return { start, end };
}

function sendFile(req, res, filePath, relativePath, stat) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', getCacheControl(relativePath));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Accept-Ranges', 'bytes');

  const range = parseByteRange(req.headers.range, stat.size);
  if (range?.invalid) {
    res.statusCode = 416;
    res.setHeader('Content-Range', `bytes */${stat.size}`);
    res.end();
    return;
  }

  if (range) {
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${stat.size}`);
    res.setHeader('Content-Length', range.end - range.start + 1);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(filePath, { start: range.start, end: range.end }).pipe(res);
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', stat.size);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
}

export function createStandaloneServer(options = {}) {
  const appDir = path.resolve(options.appDir || process.env.STICKMAN_APP_DIR || DEFAULT_APP_DIR);
  const distDir = path.resolve(options.distDir || path.join(appDir, 'dist'));
  const port = Number(options.port ?? process.env.STICKMAN_PORT ?? DEFAULT_PORT);
  const host = String(options.host ?? process.env.STICKMAN_HOST ?? DEFAULT_HOST);
  const appMeta = readAppMetadata(appDir);
  const version = String(options.version || appMeta.version);
  const commit = String(options.commit ?? appMeta.commit ?? '');
  const shortSha = String(options.shortSha ?? (appMeta.shortSha || (commit ? commit.slice(0, 7) : '')));
  const builtAt = String(options.builtAt ?? appMeta.builtAt ?? '');
  const managed = Boolean(options.managed ?? process.env.STICKMAN_MANAGED_INSTALL === '1');
  const versionFile = String(options.versionFile ?? process.env.STICKMAN_VERSION_FILE ?? '');
  const manifestUrl = String(options.manifestUrl ?? process.env.STICKMAN_MANIFEST_URL ?? DEFAULT_MANIFEST_URL);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const onRequestUpdateRestart =
    typeof options.onRequestUpdateRestart === 'function'
      ? options.onRequestUpdateRestart
      : () => process.exit(UPDATE_RESTART_EXIT_CODE);
  const startedAt = Date.now();
  let updateRestartPending = false;

  const middlewares = createMiddlewareRunner();
  const server = createServer();
  const adapter = {
    config: { root: appDir },
    httpServer: server,
    middlewares,
  };

  // Mount health & update endpoints first so launcher and in-game buttons respond immediately.
  middlewares.use(async (req, res, next) => {
    const pathname = (req.url || '/').split('?')[0];
    if (pathname === '/api/health' && (req.method === 'GET' || req.method === 'HEAD')) {
      const address = server.address();
      const activePort = typeof address === 'object' && address ? address.port : port;
      sendJson(
        res,
        200,
        {
          ok: true,
          app: 'stickman-battle',
          version,
          commit,
          shortSha,
          builtAt,
          startedAt,
          managed,
          port: activePort,
          url: `http://stickman.localhost:${activePort}`,
        },
        req.method === 'HEAD'
      );
      return;
    }

    if (pathname === '/api/update-check' && req.method === 'GET') {
      const localVersion = readLocalVersionFile(versionFile);
      const localSha256 = typeof localVersion?.sha256 === 'string' ? localVersion.sha256.toLowerCase() : '';
      const localCommit = String(localVersion?.commit || commit || '');
      const localShort = localCommit ? localCommit.slice(0, 7) : shortSha;
      try {
        const remoteRes = await fetchImpl(manifestUrl, {
          signal: AbortSignal.timeout(8000),
          headers: { 'User-Agent': 'StickmanBattleServer/1.0' },
        });
        if (!remoteRes || !remoteRes.ok) {
          throw new Error(`HTTP ${remoteRes?.status ?? 'error'}`);
        }
        const remote = await remoteRes.json();
        const remoteSha256 = typeof remote?.sha256 === 'string' ? remote.sha256.toLowerCase() : '';
        const remoteCommit = typeof remote?.commit === 'string' ? remote.commit : '';
        const remoteVersion = typeof remote?.version === 'string' ? remote.version : version;
        let updateAvailable = false;
        if (localSha256 && remoteSha256) {
          updateAvailable = localSha256 !== remoteSha256;
        } else if (localCommit && remoteCommit) {
          updateAvailable = localCommit.toLowerCase() !== remoteCommit.toLowerCase();
        } else if (remoteSha256 || remoteCommit) {
          updateAvailable = remoteVersion !== version;
        }
        sendJson(res, 200, {
          ok: true,
          online: true,
          managed,
          updateAvailable,
          currentVersion: version,
          currentCommit: localShort,
          latestVersion: remoteVersion,
          latestCommit: remoteCommit ? remoteCommit.slice(0, 7) : '',
          sizeBytes: typeof remote?.sizeBytes === 'number' ? remote.sizeBytes : undefined,
          builtAt: typeof remote?.builtAt === 'string' ? remote.builtAt : undefined,
        });
      } catch {
        sendJson(res, 200, {
          ok: true,
          online: false,
          managed,
          updateAvailable: false,
          currentVersion: version,
          currentCommit: localShort,
          error: 'offline',
        });
      }
      return;
    }

    if (pathname === '/api/update-apply' && req.method === 'POST') {
      if (req.headers.origin !== getRequestOrigin(req)) {
        sendJson(res, 403, { error: 'Yêu cầu phải đến từ trang của máy chủ game.' });
        return;
      }
      if (!managed) {
        sendJson(res, 400, {
          error: 'Chỉ hỗ trợ tự cập nhật trực tiếp trong bản ứng dụng Windows cài qua Launcher.',
        });
        return;
      }
      if (updateRestartPending) {
        sendJson(res, 200, { ok: true, restarting: true, startedAt });
        return;
      }
      updateRestartPending = true;
      res.once('finish', () => {
        setTimeout(() => {
          server.close(() => {
            onRequestUpdateRestart();
          });
          setTimeout(() => {
            onRequestUpdateRestart();
          }, 2000).unref();
        }, 120);
      });
      sendJson(res, 200, { ok: true, restarting: true, startedAt });
      return;
    }

    next();
  });

  // Attach PvP/Co-op LAN relay (HTTP + WebSocket upgrade) and SQLite player accounts plugin.
  pvpLocalRelayPlugin().configureServer(adapter);
  const registerAccountsPost = playerAccountsPlugin().configureServer(adapter);
  if (typeof registerAccountsPost === 'function') registerAccountsPost();

  server.on('request', (req, res) => {
    middlewares.run(req, res, (err) => {
      if (res.writableEnded || res.destroyed) return;
      if (err) {
        console.error('Standalone server error:', err);
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Internal server error' }));
        return;
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end('Method Not Allowed');
        return;
      }

      const rawPathname = (req.url || '/').split('?')[0];
      if (rawPathname.startsWith('/api/') || rawPathname.startsWith('/ws/')) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Not Found' }));
        return;
      }

      const resolved = resolveStaticFile(distDir, rawPathname);
      if (resolved.status !== 200) {
        res.statusCode = resolved.status;
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(resolved.status === 403 ? 'Forbidden' : 'Bad Request');
        return;
      }

      let filePath = resolved.filePath;
      let relative = resolved.relative;
      if (existsSync(filePath)) {
        let st;
        try {
          st = statSync(filePath);
        } catch {
          res.statusCode = 404;
          res.end('Not Found');
          return;
        }
        if (st.isFile()) {
          sendFile(req, res, filePath, relative, st);
          return;
        }
        if (st.isDirectory()) {
          const dirIndex = path.join(filePath, 'index.html');
          if (existsSync(dirIndex)) {
            sendFile(req, res, dirIndex, path.posix.join(relative, 'index.html'), statSync(dirIndex));
            return;
          }
        }
      }

      // SPA fallback for extension-less routes only.
      if (!path.extname(rawPathname)) {
        const indexPath = path.join(distDir, 'index.html');
        if (existsSync(indexPath)) {
          sendFile(req, res, indexPath, 'index.html', statSync(indexPath));
          return;
        }
      }

      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Not Found');
    });
  });

  return { server, appDir, distDir, port, host, version };
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  return import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
}

if (isDirectExecution()) {
  const { server, distDir, port, host, version } = createStandaloneServer();
  if (!existsSync(path.join(distDir, 'index.html'))) {
    console.error(`[Stickman Battle] Khong tim thay dist/index.html tai: ${distDir}`);
    process.exit(1);
  }

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  server.listen(port, host, () => {
    console.log(`[Stickman Battle v${version}] Server san sang tai http://stickman.localhost:${port}`);
    console.log(`[Stickman Battle] Dang phuc vu: ${distDir}`);
  });
}
