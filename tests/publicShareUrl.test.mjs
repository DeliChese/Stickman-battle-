import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  DEFAULT_PUBLIC_WEB_URL,
  buildOnlineShareUrl,
  isLocalOrPrivateHost,
  parseInviteFromSearch,
  resolvePublicWebBaseUrl,
} from '../src/utils/publicShareUrl.ts';
import {
  DEFAULT_WEBRTC_ICE_SERVERS,
  WEBRTC_CONNECT_TIMEOUT_MS,
  resolveConfiguredIceServers,
} from '../src/game/features/webrtcP2pTransport.ts';

test('isLocalOrPrivateHost identifies desktop/LAN hosts vs public domains', () => {
  assert.equal(isLocalOrPrivateHost('localhost'), true);
  assert.equal(isLocalOrPrivateHost('stickman.localhost'), true);
  assert.equal(isLocalOrPrivateHost('127.0.0.1'), true);
  assert.equal(isLocalOrPrivateHost('192.168.1.42'), true);
  assert.equal(isLocalOrPrivateHost('10.0.0.5'), true);
  assert.equal(isLocalOrPrivateHost('172.16.4.9'), true);
  assert.equal(isLocalOrPrivateHost('172.31.255.1'), true);
  assert.equal(isLocalOrPrivateHost('delichese.github.io'), false);
  assert.equal(isLocalOrPrivateHost('172.32.0.1'), false);
  assert.equal(isLocalOrPrivateHost('play.stickman.example'), false);
});

test('resolvePublicWebBaseUrl falls back to GitHub Pages from desktop/LAN and preserves subpath on web', () => {
  assert.equal(
    resolvePublicWebBaseUrl({
      origin: 'http://stickman.localhost:47200',
      hostname: 'stickman.localhost',
      protocol: 'http:',
      basePath: '/',
    }),
    DEFAULT_PUBLIC_WEB_URL
  );
  assert.equal(
    resolvePublicWebBaseUrl({
      origin: 'http://192.168.1.25:47200',
      hostname: '192.168.1.25',
      protocol: 'http:',
      basePath: '/',
    }),
    DEFAULT_PUBLIC_WEB_URL
  );
  assert.equal(
    resolvePublicWebBaseUrl({
      origin: 'https://delichese.github.io',
      hostname: 'delichese.github.io',
      protocol: 'https:',
      basePath: '/Stickman-battle-/',
    }),
    'https://delichese.github.io/Stickman-battle-/'
  );
  assert.equal(
    resolvePublicWebBaseUrl({
      origin: 'https://custom.example.com',
      hostname: 'custom.example.com',
      protocol: 'https:',
      basePath: '/',
    }),
    'https://custom.example.com/'
  );
});

test('buildOnlineShareUrl generates cross-network HTTPS links for PvP/Co-op and LAN links for room', () => {
  assert.equal(
    buildOnlineShareUrl('pvp_online', 'ab-12cd', {
      origin: 'http://stickman.localhost:47200',
      hostname: 'stickman.localhost',
      protocol: 'http:',
    }),
    `${DEFAULT_PUBLIC_WEB_URL}?pvp_online=AB12CD`
  );
  assert.equal(
    buildOnlineShareUrl('coop_online', 'xyz789', {
      origin: 'https://delichese.github.io',
      hostname: 'delichese.github.io',
      protocol: 'https:',
      basePath: '/Stickman-battle-/',
    }),
    'https://delichese.github.io/Stickman-battle-/?coop_online=XYZ789'
  );
  assert.equal(
    buildOnlineShareUrl('room', 'k9m2', { lanIp: '192.168.1.8', lanPort: 47200 }),
    'http://192.168.1.8:47200/?room=K9M2'
  );
});

test('parseInviteFromSearch extracts sanitized invite room codes', () => {
  assert.deepEqual(parseInviteFromSearch('?pvp_online=ab12cd'), { kind: 'pvp_online', roomId: 'AB12CD' });
  assert.deepEqual(parseInviteFromSearch('?coop_online=x9y8z7'), { kind: 'coop_online', roomId: 'X9Y8Z7' });
  assert.deepEqual(parseInviteFromSearch('?room=abcd'), { kind: 'room', roomId: 'ABCD' });
  assert.equal(parseInviteFromSearch('?foo=bar'), null);
});

test('webrtcP2pTransport keeps STUN defaults and generous timeout for cross-network links', () => {
  const servers = resolveConfiguredIceServers();
  assert.ok(servers.length >= DEFAULT_WEBRTC_ICE_SERVERS.length);
  assert.ok(WEBRTC_CONNECT_TIMEOUT_MS >= 18_000);
});

test('zero-install web/install UI, cross-network share buttons, and safe SW invariants are wired', () => {
  const gateSrc = fs.readFileSync(new URL('../src/components/PlayerAccountGate.tsx', import.meta.url), 'utf8');
  assert.match(gateSrc, /Chơi trên Web/);
  assert.match(gateSrc, /Cài về máy/);
  assert.match(gateSrc, /account-invite-banner/);
  assert.match(gateSrc, /parseInviteFromSearch/);

  const pvpSrc = fs.readFileSync(new URL('../src/components/PvpLocalModal.tsx', import.meta.url), 'utf8');
  assert.match(pvpSrc, /buildOnlineShareUrl\('pvp_online'/);

  const coopSrc = fs.readFileSync(new URL('../src/components/CoopLanLobbyModal.tsx', import.meta.url), 'utf8');
  assert.match(coopSrc, /buildOnlineShareUrl\('coop_online'/);

  const teamSrc = fs.readFileSync(new URL('../src/components/TeamFriendsModal.tsx', import.meta.url), 'utf8');
  assert.match(teamSrc, /buildOnlineShareUrl\('coop_online'/);

  const swSrc = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.match(swSrc, /\/api\//);
  assert.match(swSrc, /\/ws\//);
  assert.match(swSrc, /req\.mode === 'navigate'/);
});
