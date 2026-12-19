import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const API_PATH = '/api/player-account/';
const COOKIE = 'stickman_profile';
const SESSION_SECONDS = 30 * 24 * 60 * 60;
const BODY_LIMIT = 1024 * 1024;
const AUTH_WINDOW = 5 * 60 * 1000;
const USERNAME = /^[a-z0-9_-]{3,24}$/i;
const hex = (bytes) => randomBytes(bytes).toString('hex');
const digest = (value) => createHash('sha256').update(value).digest('hex');
const derive = promisify(scrypt);
const dummySalt = hex(16);

class AccountError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function openAccounts(directory) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path.join(directory, 'stickman-accounts.sqlite'));
  db.exec(`
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS players (
      name_key TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      recovery_hash TEXT NOT NULL,
      session_hash TEXT,
      session_expiry INTEGER NOT NULL,
      progress TEXT,
      revision INTEGER NOT NULL DEFAULT 0,
      last_write_id TEXT
    ) STRICT;
  `);
  return db;
}

async function readBody(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new AccountError(415, 'Yêu cầu phải dùng JSON.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > BODY_LIMIT) {
      req.resume();
      throw new AccountError(413, 'Dữ liệu tiến trình quá lớn.');
    }
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {
    // Return the same client error for all malformed bodies.
  }
  throw new AccountError(400, 'Dữ liệu gửi lên không hợp lệ.');
}

function currentSession(req, db) {
  const value = req.headers.cookie?.split(';').map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [key, token] = value?.split('.') ?? [];
  if (!key || !USERNAME.test(key) || !token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return db.prepare('SELECT * FROM players WHERE name_key = ? AND session_hash = ? AND session_expiry > ?')
    .get(key, digest(token), Date.now()) ?? null;
}

function requestProtocol(req) {
  const forwarded = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim().toLowerCase();
  if (forwarded === 'https' || forwarded === 'http') return forwarded;
  return req.socket.encrypted ? 'https' : 'http';
}

function requestOrigin(req) {
  const protocol = requestProtocol(req);
  const forwardedHost = String(req.headers['x-forwarded-host'] ?? '').split(',')[0].trim();
  const host = forwardedHost || req.headers.host;
  return `${protocol}://${host}`;
}

function setCookie(req, res, value, maxAge) {
  const isSecure = requestProtocol(req) === 'https';
  const cookieAttrs = isSecure ? '; SameSite=None; Secure; Partitioned' : '; SameSite=Strict';
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=${API_PATH}; Max-Age=${maxAge}; HttpOnly${cookieAttrs}`);
}

function issueSession() {
  const token = hex(32);
  return { token, hash: digest(token), expires: Date.now() + SESSION_SECONDS * 1000 };
}

function recoveryCode() {
  return hex(16).toUpperCase().match(/.{4}/g).join('-');
}

function recoveryHash(code) {
  const normalized = typeof code === 'string' ? code.replace(/[\s-]/g, '').toLowerCase() : '';
  return /^[a-f0-9]{32}$/.test(normalized) ? digest(normalized) : '';
}

function matches(expected, actual) {
  return Boolean(expected && expected.length === actual.length &&
    timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(actual, 'hex')));
}

async function passwordHash(password, salt) {
  const key = await derive(password, Buffer.from(salt, 'hex'), 32, { N: 2 ** 17, r: 8, p: 1, maxmem: 160 * 1024 * 1024 });
  return key.toString('hex');
}

function readPassword(password, creating = false) {
  if (typeof password !== 'string' || password.length > 128 || password.length < (creating ? 8 : 1)) {
    throw new AccountError(400, 'Mật khẩu cần từ 8 đến 128 ký tự.');
  }
  return password;
}

function serializeProgress(progress) {
  if (!progress || typeof progress !== 'object' || Array.isArray(progress) || progress.version !== 2) {
    throw new AccountError(400, 'Phiên bản tiến trình không hợp lệ.');
  }
  return JSON.stringify(progress);
}

function profile(row) {
  return {
    id: row.name_key,
    username: row.username,
    progress: row.progress === null ? null : JSON.parse(row.progress),
    revision: row.revision,
    lastWriteId: row.last_write_id,
  };
}

function send(res, data) {
  res.end(JSON.stringify(data));
}

export function playerAccountsPlugin() {
  const directory = path.resolve(process.env.STICKMAN_ACCOUNTS_DIR || path.join(homedir(), '.stickman-battle-accounts'));
  const attempts = new Map();
  let activeChecks = 0;

  async function authenticate(req, res, db, endpoint, body) {
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    if (!USERNAME.test(username)) throw new AccountError(400, 'Tên đăng nhập cần 3–24 ký tự gồm chữ không dấu, số, _ hoặc -.');
    const key = username.toLowerCase();
    const password = readPassword(body.password, endpoint !== 'login');
    const account = db.prepare('SELECT * FROM players WHERE name_key = ?').get(key);
    const session = issueSession();
    let code;

    if (endpoint === 'login') {
      const hash = await passwordHash(password, account?.salt ?? dummySalt);
      if (!matches(account?.password_hash, hash)) throw new AccountError(401, 'Tên đăng nhập hoặc mật khẩu không đúng.');
      const result = db.prepare(`UPDATE players SET session_hash = ?, session_expiry = ?
        WHERE name_key = ? AND password_hash = ?`).run(session.hash, session.expires, key, hash);
      if (!result.changes) throw new AccountError(409, 'Mật khẩu vừa thay đổi. Hãy đăng nhập lại.');
    } else {
      const oldRecovery = endpoint === 'recover' ? recoveryHash(body.recoveryCode) : null;
      if (endpoint === 'recover' && !matches(account?.recovery_hash, oldRecovery)) {
        throw new AccountError(401, 'Tên đăng nhập hoặc mã khôi phục không đúng.');
      }
      const salt = hex(16);
      const hash = await passwordHash(password, salt);
      code = recoveryCode();
      const nextRecovery = recoveryHash(code);
      if (endpoint === 'register') {
        const progress = body.progress == null ? null : serializeProgress(body.progress);
        const result = db.prepare(`INSERT INTO players
          (name_key, username, salt, password_hash, recovery_hash, session_hash, session_expiry, progress)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(name_key) DO NOTHING`)
          .run(key, username, salt, hash, nextRecovery, session.hash, session.expires, progress);
        if (!result.changes) throw new AccountError(409, 'Tên đăng nhập đã được sử dụng.');
      } else {
        const result = db.prepare(`UPDATE players SET salt = ?, password_hash = ?, recovery_hash = ?,
          session_hash = ?, session_expiry = ? WHERE name_key = ? AND recovery_hash = ?`)
          .run(salt, hash, nextRecovery, session.hash, session.expires, key, oldRecovery);
        if (!result.changes) throw new AccountError(409, 'Mã khôi phục vừa được thay đổi.');
      }
    }
    const updated = db.prepare('SELECT * FROM players WHERE name_key = ?').get(key);
    setCookie(req, res, `${key}.${session.token}`, SESSION_SECONDS);
    send(res, { profile: profile(updated), recoveryCode: code });
  }

  async function limitAuth(req, run) {
    const now = Date.now();
    const address = req.socket.remoteAddress;
    for (const [key, attempt] of attempts) if (attempt.until <= now) attempts.delete(key);
    const attempt = attempts.get(address) ?? { count: 0, until: now + AUTH_WINDOW };
    if (attempt.count >= 15 || activeChecks >= 2) {
      throw new AccountError(429, 'Có quá nhiều yêu cầu. Hãy thử lại sau ít phút.');
    }
    attempts.set(address, attempt);
    attempt.count += 1;
    activeChecks += 1;
    try {
      await run();
      attempt.count -= 1;
    } finally {
      activeChecks -= 1;
    }
  }

  function install(server) {
    const fromRoot = path.relative(server.config.root, directory);
    if (!fromRoot || (!path.isAbsolute(fromRoot) && fromRoot !== '..' && !fromRoot.startsWith(`..${path.sep}`))) {
      throw new Error('STICKMAN_ACCOUNTS_DIR must point outside the game source directory.');
    }
    let db;
    server.httpServer?.once('close', () => db?.close());
    // After Vite's host check. API callers use Accept: application/json to bypass HTML fallback.
    return () => server.middlewares.use(async (req, res, next) => {
      const url = req.url?.split('?')[0];
      if (!url?.startsWith(API_PATH)) return next();
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');

      try {
        const endpoint = url.slice(API_PATH.length);
        if (req.method === 'GET' && endpoint === 'session') {
          db ??= openAccounts(directory);
          const row = currentSession(req, db);
          return send(res, { profile: row ? profile(row) : null });
        }
        if (req.method !== 'POST') throw new AccountError(405, 'Phương thức không được hỗ trợ.');
        if (req.headers.origin !== requestOrigin(req)) {
          throw new AccountError(403, 'Yêu cầu phải đến từ trang của máy chủ game.');
        }
        const body = await readBody(req);
        db ??= openAccounts(directory);

        if (['register', 'login', 'recover'].includes(endpoint)) {
          return await limitAuth(req, () => authenticate(req, res, db, endpoint, body));
        }
        const row = currentSession(req, db);
        if (!row || row.name_key !== body.id) throw new AccountError(401, 'Phiên đã kết thúc. Hãy đăng nhập lại.');

        switch (endpoint) {
          case 'save': {
            if (!Number.isSafeInteger(body.revision) || body.revision < 0 ||
              typeof body.writeId !== 'string' || !/^[a-f0-9]{32}$/.test(body.writeId)) {
              throw new AccountError(400, 'Yêu cầu lưu không hợp lệ.');
            }
            if (row.last_write_id === body.writeId) return send(res, { revision: row.revision });
            const result = db.prepare(`UPDATE players SET progress = ?, revision = revision + 1, last_write_id = ?
              WHERE name_key = ? AND session_hash = ? AND revision = ?`)
              .run(serializeProgress(body.progress), body.writeId, row.name_key, row.session_hash, body.revision);
            if (!result.changes) {
              const current = currentSession(req, db);
              if (!current) throw new AccountError(401, 'Phiên đã kết thúc. Hãy đăng nhập lại.');
              if (current.last_write_id === body.writeId) return send(res, { revision: current.revision });
              throw new AccountError(409, 'Tiến trình đã thay đổi ở phiên chơi khác.');
            }
            return send(res, { revision: body.revision + 1 });
          }
          case 'logout':
            db.prepare('UPDATE players SET session_hash = NULL, session_expiry = 0 WHERE name_key = ? AND session_hash = ?')
              .run(row.name_key, row.session_hash);
            setCookie(req, res, '', 0);
            return send(res, {});
          case 'recovery-code':
            return await limitAuth(req, async () => {
              const password = readPassword(body.password);
              if (!matches(row.password_hash, await passwordHash(password, row.salt))) {
                throw new AccountError(401, 'Mật khẩu không đúng.');
              }
              const code = recoveryCode();
              const result = db.prepare('UPDATE players SET recovery_hash = ? WHERE name_key = ? AND session_hash = ? AND recovery_hash = ?')
                .run(recoveryHash(code), row.name_key, row.session_hash, row.recovery_hash);
              if (!result.changes) throw new AccountError(409, 'Phiên hoặc mã khôi phục vừa thay đổi.');
              send(res, { recoveryCode: code });
            });
          default:
            throw new AccountError(404, 'Thao tác tài khoản không tồn tại.');
        }
      } catch (error) {
        if (res.destroyed) return;
        res.statusCode = error instanceof AccountError ? error.status : 500;
        if (res.statusCode === 500) console.error('Player account service:', error.code ?? error.name);
        send(res, { error: res.statusCode === 500 ? 'Máy chủ chưa thể đọc hoặc lưu hồ sơ.' : error.message });
      }
    });
  }

  return {
    name: 'stickman-player-accounts',
    configureServer: install,
    configurePreviewServer: install,
  };
}
