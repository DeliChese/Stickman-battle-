import assert from 'node:assert/strict';
import { mkdtemp, rmdir, unlink } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { playerAccountsPlugin } from '../server/playerAccountsPlugin.mjs';
import { AccountProgress } from '../src/game/features/playerAccounts.ts';
import { normalizeSaveData } from '../src/game/features/relicsAndSave.ts';

async function startService() {
  let handler;
  const httpServer = createServer((req, res) => handler(req, res, () => { res.writeHead(404).end(); }));
  const install = playerAccountsPlugin().configureServer({
    config: { root: process.cwd() },
    httpServer,
    middlewares: { use: (middleware) => { handler = middleware; } },
  });
  install();
  await new Promise((resolve, reject) => httpServer.listen(0, '127.0.0.1', resolve).once('error', reject));
  const origin = `http://127.0.0.1:${httpServer.address().port}`;
  return {
    async request(endpoint, body, cookie) {
      const response = await fetch(`${origin}/api/player-account/${endpoint}`, {
        method: body ? 'POST' : 'GET',
        headers: { Accept: 'application/json', Origin: origin, ...(cookie && { Cookie: cookie }),
          ...(body && { 'Content-Type': 'application/json' }) },
        body: body && JSON.stringify(body),
      });
      return {
        status: response.status,
        cookie: response.headers.get('set-cookie')?.split(';')[0],
        data: await response.json(),
      };
    },
    close: () => new Promise((resolve, reject) => httpServer.close((error) => error ? reject(error) : resolve())),
  };
}

test('LAN accounts retain independent progress across restart and password recovery', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'stickman-account-test-'));
  const oldDirectory = process.env.STICKMAN_ACCOUNTS_DIR;
  process.env.STICKMAN_ACCOUNTS_DIR = directory;
  let server;
  t.after(async () => {
    if (oldDirectory === undefined) delete process.env.STICKMAN_ACCOUNTS_DIR;
    else process.env.STICKMAN_ACCOUNTS_DIR = oldDirectory;
    await server?.close();
    await unlink(join(directory, 'stickman-accounts.sqlite')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rmdir(directory);
  });

  server = await startService();
  const firstLogin = { username: 'Forest_01', password: 'Forest-01 pass' };
  const secondLogin = { username: 'Moon-02', password: 'Moon-02 pass' };
  const oldGuestSave = normalizeSaveData({ version: 1, souls: 2800, upgrades: { blade: 2 } });
  oldGuestSave.heroLevels.denrai = 1;
  oldGuestSave.partyReserve = 'denrai';
  oldGuestSave.expansionProgress.map6_normal_stage = 20;
  oldGuestSave.expansionProgress.map7_normal_stage = 8;
  oldGuestSave.expansionProgress.map6_hardcore_stage = 11;
  const first = await server.request('register', { ...firstLogin, progress: oldGuestSave });
  const second = await server.request('register', secondLogin);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.match(first.data.recoveryCode, /^[A-F0-9]{4}(?:-[A-F0-9]{4}){7}$/);
  assert.equal(first.data.profile.progress.souls, 3020);
  assert.equal(second.data.profile.progress, null);

  const write = { id: first.data.profile.id, revision: 0, writeId: 'a'.repeat(32), progress: { ...oldGuestSave, souls: 3150 } };
  assert.equal((await server.request('save', write, second.cookie)).status, 401);
  assert.deepEqual((await server.request('save', write, first.cookie)).data, { revision: 1 });
  assert.deepEqual((await server.request('save', write, first.cookie)).data, { revision: 1 });
  assert.equal((await server.request('save', { ...write, writeId: 'b'.repeat(32) }, first.cookie)).status, 409);

  await server.close();
  server = await startService();
  const restored = await server.request('session', undefined, first.cookie);
  assert.equal(restored.data.profile.progress.souls, 3150);
  const loaded = normalizeSaveData(restored.data.profile.progress);
  assert.equal(loaded.souls, 3150); // Xu Vàng reads the same balance after LAN SQLite reload.
  assert.equal(loaded.partyReserve, 'denrai');
  assert.deepEqual(loaded.expansionProgress, oldGuestSave.expansionProgress);
  assert.deepEqual(loaded.inventory, oldGuestSave.inventory);
  assert.deepEqual(loaded.heroLoadouts, oldGuestSave.heroLoadouts);
  assert.equal((await server.request('session', undefined, second.cookie)).data.profile.progress, null);

  const recovery = { username: firstLogin.username.toLowerCase(), password: 'new Forest password', recoveryCode: first.data.recoveryCode };
  const recovered = await server.request('recover', recovery);
  assert.equal(recovered.status, 200);
  assert.equal(recovered.data.profile.progress.souls, 3150);
  assert.notEqual(recovered.data.recoveryCode, first.data.recoveryCode);
  assert.equal((await server.request('session', undefined, first.cookie)).data.profile, null);
  assert.equal((await server.request('recover', recovery)).status, 401);
  assert.equal((await server.request('login', firstLogin)).status, 401);

  const loggedIn = await server.request('login', { username: firstLogin.username, password: recovery.password });
  assert.equal(loggedIn.status, 200);
  assert.equal(loggedIn.data.recoveryCode, undefined);
  const rotated = await server.request('recovery-code', { id: write.id, password: recovery.password }, loggedIn.cookie);
  assert.equal(rotated.status, 200);
  assert.notEqual(rotated.data.recoveryCode, recovered.data.recoveryCode);
  assert.equal((await server.request('logout', { id: write.id }, loggedIn.cookie)).status, 200);
  assert.equal((await server.request('session', undefined, loggedIn.cookie)).data.profile, null);
});

test('reloading a tab retries an unacknowledged save before sending newer progress', async (t) => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const storage = new Map();
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    clearTimeout: () => {},
    setTimeout: () => 1,
    sessionStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  } });
  t.after(() => {
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
    else delete globalThis.window;
  });

  const initial = normalizeSaveData(null);
  const profile = { id: 'reload', username: 'Reload', progress: initial, revision: 0, lastWriteId: null };
  const writes = [];
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const write = JSON.parse(init.body);
    writes.push(write);
    if (writes.length === 1) throw new TypeError('Connection lost after commit');
    return Response.json({ revision: write.revision + 1 });
  });

  const playing = new AccountProgress(profile);
  playing.save({ ...initial, souls: 3100 });
  playing.save({ ...initial, souls: 3200 });
  assert.equal(await playing.flush(), false);
  assert.equal(playing.getStatus(), 'retrying');
  assert.equal(writes.length, 1);

  const reopened = new AccountProgress({ ...profile, revision: 1, lastWriteId: writes[0].writeId });
  assert.equal(reopened.load().souls, 3200);
  assert.equal(await reopened.flush(), true);
  assert.equal(writes.length, 3);
  assert.deepEqual(writes[1], writes[0]);
  assert.equal(writes[2].revision, 1);
  assert.equal(writes[2].progress.souls, 3200);
  assert.equal(storage.size, 0);
});
