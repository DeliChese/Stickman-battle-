import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import http from 'node:http';
import { createStandaloneServer } from '../server/standaloneServer.mjs';

function rawRequest(port, method, reqPath, headers = {}, body = undefined) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method,
        path: reqPath,
        headers,
        agent: false,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on('error', reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

test('standalone server serves health, static assets, range requests, denies traversal, and persists SQLite accounts', async (t) => {
  const baseDir = await mkdtemp(path.join(tmpdir(), 'stickman-standalone-test-'));
  const appDir = path.join(baseDir, 'app');
  const distDir = path.join(appDir, 'dist');
  const accountsDir = path.join(baseDir, 'accounts');
  await mkdir(path.join(distDir, 'assets'), { recursive: true });
  await mkdir(path.join(distDir, 'audio'), { recursive: true });
  await writeFile(path.join(appDir, '.env'), 'SECRET=top-secret-value\n', 'utf8');
  await writeFile(path.join(distDir, '.env'), 'SECRET=dist-secret-value\n', 'utf8');
  await writeFile(path.join(appDir, 'release-meta.json'), JSON.stringify({ version: '1.2.3-test' }), 'utf8');
  await writeFile(path.join(distDir, 'index.html'), '<!doctype html><title>Stickman</title>', 'utf8');
  await writeFile(path.join(distDir, 'favicon.svg'), '<svg></svg>', 'utf8');
  await writeFile(path.join(distDir, 'favicon.ico'), Buffer.from([0, 0, 1, 0, 1, 0]));
  await writeFile(path.join(distDir, 'manifest.webmanifest'), '{"name":"Stickman Battle"}', 'utf8');
  await writeFile(path.join(distDir, 'assets', 'app-abc123.js'), 'console.log("ok");', 'utf8');
  await writeFile(path.join(distDir, 'audio', 'tone.mp3'), Buffer.from('0123456789ABCDEF'), 'utf8');

  const oldAccountsDir = process.env.STICKMAN_ACCOUNTS_DIR;
  process.env.STICKMAN_ACCOUNTS_DIR = accountsDir;

  let instance;
  async function start() {
    instance = createStandaloneServer({ appDir, distDir, port: 0, host: '127.0.0.1' });
    await new Promise((resolve, reject) => {
      instance.server.listen(0, '127.0.0.1', resolve).once('error', reject);
    });
    return instance.server.address().port;
  }
  async function stop() {
    if (!instance) return;
    const srv = instance.server;
    instance = undefined;
    await new Promise((resolve, reject) => srv.close((err) => (err ? reject(err) : resolve())));
  }

  t.after(async () => {
    await stop();
    if (oldAccountsDir === undefined) delete process.env.STICKMAN_ACCOUNTS_DIR;
    else process.env.STICKMAN_ACCOUNTS_DIR = oldAccountsDir;
    await rm(baseDir, { recursive: true, force: true });
  });

  let port = await start();

  // 1. Health endpoint
  const health = await rawRequest(port, 'GET', '/api/health');
  assert.equal(health.status, 200);
  const healthJson = JSON.parse(health.body.toString('utf8'));
  assert.equal(healthJson.ok, true);
  assert.equal(healthJson.app, 'stickman-battle');
  assert.equal(healthJson.version, '1.2.3-test');
  assert.equal(healthJson.port, port);

  // 2. Static assets & cache headers
  const idx = await rawRequest(port, 'GET', '/');
  assert.equal(idx.status, 200);
  assert.match(idx.headers['content-type'], /text\/html/);
  assert.equal(idx.headers['cache-control'], 'no-cache');

  const svg = await rawRequest(port, 'GET', '/favicon.svg');
  assert.equal(svg.status, 200);
  assert.match(svg.headers['content-type'], /image\/svg\+xml/);

  const ico = await rawRequest(port, 'GET', '/favicon.ico');
  assert.equal(ico.status, 200);
  assert.match(ico.headers['content-type'], /image\/x-icon/);

  const manifest = await rawRequest(port, 'GET', '/manifest.webmanifest');
  assert.equal(manifest.status, 200);
  assert.match(manifest.headers['content-type'], /application\/manifest\+json/);

  const asset = await rawRequest(port, 'GET', '/assets/app-abc123.js');
  assert.equal(asset.status, 200);
  assert.match(asset.headers['cache-control'], /immutable/);

  // SPA fallback
  const spa = await rawRequest(port, 'GET', '/campaign/map6');
  assert.equal(spa.status, 200);
  assert.match(spa.body.toString('utf8'), /Stickman/);

  // Missing API returns 404 JSON (not HTML)
  const missingApi = await rawRequest(port, 'GET', '/api/does-not-exist');
  assert.equal(missingApi.status, 404);
  assert.match(missingApi.headers['content-type'], /application\/json/);

  // 3. Range request for audio/media
  const ranged = await rawRequest(port, 'GET', '/audio/tone.mp3', { Range: 'bytes=4-9' });
  assert.equal(ranged.status, 206);
  assert.equal(ranged.headers['content-range'], 'bytes 4-9/16');
  assert.equal(ranged.body.toString('utf8'), '456789');

  const invalidRange = await rawRequest(port, 'GET', '/audio/tone.mp3', { Range: 'bytes=99-120' });
  assert.equal(invalidRange.status, 416);

  // 4. Security: block traversal and dotfiles
  for (const badPath of ['/../.env', '/%2e%2e/.env', '/.env', '/.git/config', '/stickman-accounts.sqlite']) {
    const res = await rawRequest(port, 'GET', badPath);
    assert.ok(res.status === 403 || res.status === 404, `Expected 403/404 for ${badPath}, got ${res.status}`);
    assert.ok(!res.body.toString('utf8').includes('top-secret-value'));
    assert.ok(!res.body.toString('utf8').includes('dist-secret-value'));
  }

  // 5. PvP / Co-op network info honors Host: stickman.localhost:<port>
  const pvpNet = await rawRequest(port, 'GET', '/api/pvp-network', { Host: `stickman.localhost:${port}` });
  assert.equal(pvpNet.status, 200);
  assert.equal(JSON.parse(pvpNet.body.toString('utf8')).port, port);

  const coopNet = await rawRequest(port, 'GET', '/api/coop-network', { Host: `stickman.localhost:${port}` });
  assert.equal(coopNet.status, 200);
  assert.equal(JSON.parse(coopNet.body.toString('utf8')).port, port);

  // 6. SQLite accounts work with Origin: http://stickman.localhost:<port> and persist across restarts
  const origin = `http://stickman.localhost:${port}`;
  const regBody = JSON.stringify({
    username: 'EclipseHero',
    password: 'StrongPassword123',
    progress: { version: 2, souls: 4200 },
  });
  const reg = await rawRequest(
    port,
    'POST',
    '/api/player-account/register',
    {
      Host: `stickman.localhost:${port}`,
      Origin: origin,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    regBody
  );
  assert.equal(reg.status, 200, reg.body.toString('utf8'));
  const cookie = reg.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(cookie);
  const regJson = JSON.parse(reg.body.toString('utf8'));
  assert.equal(regJson.profile.progress.souls, 4200);

  // Restart standalone server on same port and verify account persisted
  await stop();
  instance = createStandaloneServer({ appDir, distDir, port, host: '127.0.0.1' });
  await new Promise((resolve, reject) => {
    instance.server.listen(port, '127.0.0.1', resolve).once('error', reject);
  });

  const sess = await rawRequest(port, 'GET', '/api/player-account/session', {
    Host: `stickman.localhost:${port}`,
    Accept: 'application/json',
    Cookie: cookie,
  });
  assert.equal(sess.status, 200);
  const sessJson = JSON.parse(sess.body.toString('utf8'));
  assert.equal(sessJson.profile.username, 'EclipseHero');
  assert.equal(sessJson.profile.progress.souls, 4200);
});
