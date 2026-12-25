import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import {
  DEFAULT_WEBRTC_ICE_SERVERS,
  WebRtcP2pPeer,
  generateOnlineRoomCode,
} from '../src/game/features/webrtcP2pTransport.ts';
import { computeDraftCommitHash } from '../src/game/features/pvpCommitHash.ts';
import { LocalPvpClient } from '../src/game/features/localPvpClient.ts';
import { PVP_CONCRETE_MAP_IDS, resolvePvpMapId } from '../src/game/features/pvpMaps.ts';
import { PVP_START_HALF_SPACING_PX } from '../src/game/features/localPvpTypes.ts';
import { CoopLanClient } from '../src/game/features/coopLanClient.ts';
import { CoopCombatController } from '../src/game/features/coopCombatSync.ts';
import { LocalPvpDuel } from '../src/game/features/localPvpDuel.ts';
import { LocalPvpSyncController } from '../src/game/features/localPvpSync.ts';

class MockDataChannel {
  constructor(label, opts, peerDc) {
    this.label = label;
    this.opts = opts;
    this.readyState = 'connecting';
    this.onopen = null;
    this.onmessage = null;
    this.onclose = null;
    this.sent = [];
    this.pending = [];
    this.peer = peerDc ?? null;
  }
  openNow() {
    if (this.readyState === 'open') return;
    this.readyState = 'open';
    this.onopen?.();
    const queued = this.pending;
    this.pending = [];
    for (const data of queued) {
      this.onmessage?.({ data });
    }
  }
  send(data) {
    this.sent.push(data);
    const peer = this.peer;
    if (!peer) return;
    queueMicrotask(() => {
      if (peer.readyState === 'open') {
        peer.onmessage?.({ data });
      } else if (peer.readyState === 'connecting') {
        peer.pending.push(data);
      }
    });
  }
  close() {
    if (this.readyState === 'closed') return;
    this.readyState = 'closed';
    this.onclose?.();
  }
}

class MockPeerConnection {
  constructor(config) {
    this.config = config;
    this.remoteDescription = null;
    this.localDescription = null;
    this.iceConnectionState = 'new';
    this.connectionState = 'new';
    this.onicecandidate = null;
    this.oniceconnectionstatechange = null;
    this.onconnectionstatechange = null;
    this.ondatachannel = null;
    this.channels = [];
    this.iceCandidatesAdded = [];
    this.remotePc = null;
  }
  createDataChannel(label, opts) {
    const dc = new MockDataChannel(label, opts);
    this.channels.push(dc);
    return dc;
  }
  async createOffer() {
    return { type: 'offer', sdp: 'mock-offer-sdp' };
  }
  async createAnswer() {
    return { type: 'answer', sdp: 'mock-answer-sdp' };
  }
  async setLocalDescription(desc) {
    this.localDescription = desc;
  }
  async setRemoteDescription(desc) {
    this.remoteDescription = desc;
    if (desc.type === 'answer' && this.remotePc) {
      // Simulate ICE completion and paired DataChannel opening
      for (const hostDc of this.channels) {
        const guestDc = new MockDataChannel(hostDc.label, hostDc.opts, hostDc);
        hostDc.peer = guestDc;
        this.remotePc.ondatachannel?.({ channel: guestDc });
        queueMicrotask(() => {
          hostDc.openNow();
          guestDc.openNow();
        });
      }
      this.iceConnectionState = 'connected';
      this.connectionState = 'connected';
      this.onconnectionstatechange?.();
      this.remotePc.iceConnectionState = 'connected';
      this.remotePc.connectionState = 'connected';
      this.remotePc.onconnectionstatechange?.();
    }
  }
  async addIceCandidate(c) {
    this.iceCandidatesAdded.push(c);
  }
  close() {
    this.iceConnectionState = 'closed';
    this.connectionState = 'closed';
  }
}

function createSignalingBus() {
  const subs = [];
  return {
    createAdapter() {
      const entry = { onMessage: null, closed: false };
      subs.push(entry);
      return {
        subscribe(onMessage, onSubscribed) {
          entry.onMessage = onMessage;
          queueMicrotask(() => {
            if (!entry.closed) onSubscribed?.();
          });
        },
        send(msg) {
          for (const other of subs) {
            if (other !== entry && !other.closed) {
              queueMicrotask(() => {
                if (!other.closed) other.onMessage?.(msg);
              });
            }
          }
        },
        close() {
          entry.closed = true;
        },
      };
    },
  };
}

async function flushMicrotasks(ticks = 12) {
  for (let i = 0; i < ticks; i++) {
    await new Promise((r) => setTimeout(r, 8));
  }
}

test('DEFAULT_WEBRTC_ICE_SERVERS uses valid STUN URLs and generateOnlineRoomCode avoids ambiguous chars', () => {
  assert.ok(DEFAULT_WEBRTC_ICE_SERVERS.some((s) => s.urls === 'stun:stun.l.google.com:19302'));
  assert.ok(DEFAULT_WEBRTC_ICE_SERVERS.some((s) => s.urls === 'stun:stun.cloudflare.com:3478'));
  for (let i = 0; i < 30; i++) {
    const code = generateOnlineRoomCode(6);
    assert.match(code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
  }
});

test('WebRtcP2pPeer negotiates dual DataChannels, buffers early ICE, measures RTT, and tears down signaling', async () => {
  const bus = createSignalingBus();
  let hostPc;
  let guestPc;
  let hostOpened = false;
  let guestOpened = false;
  let hostPing = 0;
  const guestMsgs = [];

  const host = new WebRtcP2pPeer({
    namespace: 'pvp',
    roomId: 'ABC234',
    role: 'host',
    localPeerId: 'host-1',
    signaling: bus.createAdapter(),
    createPeerConnection: (cfg) => {
      hostPc = new MockPeerConnection(cfg);
      if (guestPc) {
        hostPc.remotePc = guestPc;
        guestPc.remotePc = hostPc;
      }
      return hostPc;
    },
    onOpen: () => {
      hostOpened = true;
    },
    onPing: (ms) => {
      hostPing = ms;
    },
  });

  const guestSig = bus.createAdapter();
  const guest = new WebRtcP2pPeer({
    namespace: 'pvp',
    roomId: 'ABC234',
    role: 'guest',
    localPeerId: 'guest-1',
    signaling: guestSig,
    createPeerConnection: (cfg) => {
      guestPc = new MockPeerConnection(cfg);
      if (hostPc) {
        hostPc.remotePc = guestPc;
        guestPc.remotePc = hostPc;
      }
      return guestPc;
    },
    onOpen: () => {
      guestOpened = true;
    },
    onMessage: (data, ch) => {
      guestMsgs.push({ data, ch });
    },
  });

  try {
    host.start();
    guest.start();
    await flushMicrotasks(15);

    assert.equal(hostOpened, true);
    assert.equal(guestOpened, true);
    assert.equal(host.isOpen(), true);
    assert.equal(guest.isOpen(), true);
    // Signaling channel must be torn down immediately once both DataChannels open (zero Supabase quota during combat!)
    assert.equal(host.isSignalingActive(), false);
    assert.equal(guest.isSignalingActive(), false);
    assert.ok(hostPing >= 1, `Expected RTT ping >= 1ms, got ${hostPing}`);

    assert.equal(host.sendReliable({ kind: 'test_rel' }), true);
    assert.equal(host.sendUnreliable({ kind: 'test_unrel' }), true);
    await flushMicrotasks(5);

    assert.deepEqual(guestMsgs[0], { data: { kind: 'test_rel' }, ch: 'reliable' });
    assert.deepEqual(guestMsgs[1], { data: { kind: 'test_unrel' }, ch: 'unreliable' });
  } finally {
    host.close();
    guest.close();
  }
});

test('WebRtcP2pPeer fires onError on connect timeout', async () => {
  const errors = [];
  const guest = new WebRtcP2pPeer({
    namespace: 'coop',
    roomId: 'TMO999',
    role: 'guest',
    connectTimeoutMs: 40,
    signaling: {
      subscribe(_onMsg, onSub) {
        onSub?.();
      },
      send() {},
      close() {},
    },
    onError: (msg) => errors.push(msg),
  });
  guest.start();
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(errors.length, 1);
  assert.equal(guest.isSignalingActive(), false);
});

test('computeDraftCommitHash matches Node SHA-256 exactly', async () => {
  const actual = await computeDraftCommitHash('room7', 'p1', 'kazetsu', null, 'salt123');
  const expected = crypto
    .createHash('sha256')
    .update('ROOM7|p1|kazetsu||salt123')
    .digest('hex');
  assert.equal(actual, expected);
});

test('LocalPvpClient Online WebRTC enforces Blind Pick Commit–Reveal and relays combat packets', async () => {
  const bus = createSignalingBus();
  let hostPc;
  let guestPc;
  const makePeer = (opts) =>
    new WebRtcP2pPeer({
      ...opts,
      signaling: bus.createAdapter(),
      createPeerConnection: (cfg) => {
        const pc = new MockPeerConnection(cfg);
        if (opts.role === 'host') hostPc = pc;
        else guestPc = pc;
        if (hostPc && guestPc) {
          hostPc.remotePc = guestPc;
          guestPc.remotePc = hostPc;
        }
        return pc;
      },
    });

  const host = new LocalPvpClient(makePeer);
  const guest = new LocalPvpClient(makePeer);

  let hostView = null;
  let guestView = null;
  const guestCombat = [];

  host.setListeners({ onRoomUpdate: (v) => { hostView = v; } });
  guest.setListeners({
    onRoomUpdate: (v) => { guestView = v; },
    onCombatPacket: (p) => guestCombat.push(p),
  });

  const roomId = host.createOnlineRoom('HostP1', 'kazetsu', 'crimson_moon', 3, null, '1v1', null, 'PVP999', 0);
  assert.equal(roomId, 'PVP999');
  guest.joinOnlineRoom(roomId, 'GuestP2', 'denrai', null, null);
  await flushMicrotasks(15);

  assert.equal(hostView?.phase, 'draft');
  assert.equal(hostView?.draftStage, 'pick');
  assert.equal(guestView?.phase, 'draft');
  assert.equal(hostView?.opponent?.heroId, null);
  assert.equal(guestView?.opponent?.heroId, null);

  // Guest selects & locks first — host must STILL not see guest's heroId
  guest.selectDraftHero('aether', null, null);
  guest.lockDraftHero('aether', null, null);
  await flushMicrotasks(8);
  assert.equal(hostView?.phase, 'draft');
  assert.equal(hostView?.opponent?.locked, true);
  assert.equal(hostView?.opponent?.heroId, null);

  // Host locks — Commit–Reveal completes and reveals both heroes!
  host.lockDraftHero('kazetsu', null, null);
  await flushMicrotasks(12);
  assert.equal(hostView?.phase, 'reveal');
  assert.equal(guestView?.phase, 'reveal');
  assert.equal(hostView?.opponent?.heroId, 'aether');
  assert.equal(guestView?.opponent?.heroId, 'kazetsu');

  // Combat packet relay over reliable DataChannel
  host.sendCombatPacket({ type: 'pvp_pause', match: 'm1', paused: true });
  await flushMicrotasks(5);
  assert.deepEqual(guestCombat, [{ type: 'pvp_pause', match: 'm1', paused: true }]);

  host.leaveOnlineRoom(false);
  guest.leaveOnlineRoom(false);
});

test('CoopLanClient Online WebRTC routes snapshots on unreliable DC and guest hits on reliable DC', async () => {
  const bus = createSignalingBus();
  let hostPc;
  let guestPc;
  const hostSentChannels = [];
  const guestSentChannels = [];

  const makePeer = (opts) => {
    const peer = new WebRtcP2pPeer({
      ...opts,
      signaling: bus.createAdapter(),
      createPeerConnection: (cfg) => {
        const pc = new MockPeerConnection(cfg);
        if (opts.role === 'host') hostPc = pc;
        else guestPc = pc;
        if (hostPc && guestPc) {
          hostPc.remotePc = guestPc;
          guestPc.remotePc = hostPc;
        }
        return pc;
      },
    });
    const origRel = peer.sendReliable.bind(peer);
    const origUnrel = peer.sendUnreliable.bind(peer);
    peer.sendReliable = (data) => {
      if (data && typeof data === 'object' && data.type?.startsWith('coop_')) {
        (opts.role === 'host' ? hostSentChannels : guestSentChannels).push({ ch: 'reliable', type: data.type });
      }
      return origRel(data);
    };
    peer.sendUnreliable = (data) => {
      if (data && typeof data === 'object' && data.type?.startsWith('coop_')) {
        (opts.role === 'host' ? hostSentChannels : guestSentChannels).push({ ch: 'unreliable', type: data.type });
      }
      return origUnrel(data);
    };
    return peer;
  };

  const host = new CoopLanClient(makePeer);
  const guest = new CoopLanClient(makePeer);
  let launchedHost = null;
  let launchedGuest = null;

  host.setListeners({ onLaunch: (p) => { launchedHost = p; } });
  guest.setListeners({ onLaunch: (p) => { launchedGuest = p; } });

  host.updateProfile({ name: 'Leader', heroId: 'kazetsu', heroLevel: 5, circuitPoints: 10 });
  guest.updateProfile({ name: 'Mate', heroId: 'ronin', heroLevel: 4, circuitPoints: 8 });

  const code = host.createOnlineParty('COP777');
  guest.joinOnlineParty(code);
  await flushMicrotasks(15);

  host.setReady(true);
  guest.setReady(true);
  await flushMicrotasks(8);
  host.requestLaunch();
  await flushMicrotasks(8);

  assert.ok(launchedHost && launchedGuest);
  assert.equal(launchedHost.sessionId, launchedGuest.sessionId);

  hostSentChannels.length = 0;
  guestSentChannels.length = 0;

  host.sendHostSnapshot({ sessionId: launchedHost.sessionId, seq: 1, wave: 1, stageCleared: false, host: {}, guestDowned: false, guestBleedoutLeft: 0, reviveProgress: 0, beingRevived: false, enemies: [] });
  guest.sendGuestState({ sessionId: launchedGuest.sessionId, seq: 1, holdingReviveKey: false, actor: {}, hits: [] });
  guest.sendGuestState({
    sessionId: launchedGuest.sessionId,
    seq: 2,
    holdingReviveKey: false,
    actor: {},
    hits: [{ enemyId: 1, dmg: 40, guardDmg: 5, knockbackX: 10, knockbackY: 0 }],
  });

  assert.deepEqual(hostSentChannels, [{ ch: 'unreliable', type: 'coop_host_snapshot' }]);
  assert.deepEqual(guestSentChannels, [
    { ch: 'unreliable', type: 'coop_guest_state' },
    { ch: 'reliable', type: 'coop_guest_state' },
  ]);

  host.leaveOnlineSession(false);
  guest.leaveOnlineSession(false);
});

test('CoopCombatController drops stale out-of-order snapshots and never loses guest hits', () => {
  const hostCtrl = new CoopCombatController();
  const payload = {
    partyId: 'P1',
    sessionId: 'S1',
    seed: 1,
    config: { mode: 'campaign', mapId: 'crimson_moon', stage: 1, difficulty: 'NORMAL' },
    host: { clientId: 'h', role: 'host', name: 'H', heroId: 'kazetsu', heroLevel: 1, circuitPoints: 0, ready: true },
    guest: { clientId: 'g', role: 'guest', name: 'G', heroId: 'ronin', heroLevel: 1, circuitPoints: 0, ready: true },
  };
  hostCtrl.startSession(payload, 'h');

  const hit1 = { enemyId: 10, dmg: 25, guardDmg: 0, knockbackX: 0, knockbackY: 0 };
  const hit2 = { enemyId: 11, dmg: 35, guardDmg: 0, knockbackX: 0, knockbackY: 0 };
  hostCtrl.onReceiveGuestState({ sessionId: 'S1', seq: 2, holdingReviveKey: false, actor: { x: 200 }, hits: [hit1] });
  // Newer position-only packet arrives before host consumes
  hostCtrl.onReceiveGuestState({ sessionId: 'S1', seq: 3, holdingReviveKey: false, actor: { x: 240 }, hits: [] });
  // Out-of-order reliable hit packet arrives with older seq
  hostCtrl.onReceiveGuestState({ sessionId: 'S1', seq: 1, holdingReviveKey: false, actor: { x: 100 }, hits: [hit2] });

  const consumed = hostCtrl.consumeGuestState();
  assert.ok(consumed);
  assert.equal(consumed.actor.x, 240, 'Latest seq position must win');
  assert.deepEqual(consumed.hits, [hit1, hit2], 'All guest hits must be drained without loss');

  const guestCtrl = new CoopCombatController();
  guestCtrl.startSession(payload, 'g');
  guestCtrl.onReceiveHostSnapshot({ sessionId: 'S1', seq: 5, wave: 2 });
  guestCtrl.onReceiveHostSnapshot({ sessionId: 'S1', seq: 4, wave: 1 }); // stale
  const snap = guestCtrl.consumeHostSnapshot();
  assert.equal(snap.seq, 5);
});

test('LocalPvpDuel jitter buffer primes for 2 ticks on WebRTC while default LAN runs immediately', () => {
  const makeSide = () => {
    const sync = new LocalPvpSyncController();
    sync.roundNumber = 1;
    let steps = 0;
    const f = { x: 0, y: 0, hp: 100, maxHp: 100, state: 'idle' };
    return {
      get steps() { return steps; },
      side: {
        sync,
        fighter: () => f,
        read: () => ({ ...f, vx: 0, vy: 0, facing: 1, shield: 0, energy: 0, stateTime: 0, stateDuration: 0, stunTimer: 0, invincibleTimer: 0, slowTimer: 0, e: 0, q: 0, dodge: 0, attack: 0, denraiStealthed: false }),
        correct: () => {},
        target: () => {},
        input: () => {},
        step: () => { steps++; },
        finish: () => {},
      },
    };
  };

  const p1a = makeSide();
  const p2a = makeSide();
  const buffered = new LocalPvpDuel('p2', 'm-buf', p1a.side, p2a.side, () => {}, 2);
  buffered.receive({ type: 'pvp_frame', match: 'm-buf', ticks: [{ id: 1, controls: [], hits: [] }] });
  assert.equal(buffered.advance(1), false, 'Should wait for 2 ticks before priming');
  buffered.receive({ type: 'pvp_frame', match: 'm-buf', ticks: [{ id: 2, controls: [], hits: [] }] });
  assert.equal(buffered.advance(1), true, 'Should prime and advance once buffer has 2 ticks');
  assert.equal(p2a.steps, 1);

  const p1b = makeSide();
  const p2b = makeSide();
  const immediate = new LocalPvpDuel('p2', 'm-lan', p1b.side, p2b.side, () => {});
  immediate.receive({ type: 'pvp_frame', match: 'm-lan', ticks: [{ id: 1, controls: [], hits: [] }] });
  assert.equal(immediate.advance(1), true, 'Default jitterBufferTicks=0 must run immediately');
  assert.equal(p2b.steps, 1);
});

test('PvP 1v1 Ban Phase locks up to 2 any heroes, prevents Guest banLocked reset on timer ticks, and resolves random maps', async () => {
  const bus = createSignalingBus();
  let hostPc;
  let guestPc;
  const makePeer = (opts) =>
    new WebRtcP2pPeer({
      ...opts,
      signaling: bus.createAdapter(),
      createPeerConnection: (cfg) => {
        const pc = new MockPeerConnection(cfg);
        if (opts.role === 'host') hostPc = pc;
        else guestPc = pc;
        if (hostPc && guestPc) {
          hostPc.remotePc = guestPc;
          guestPc.remotePc = hostPc;
        }
        return pc;
      },
    });

  const host = new LocalPvpClient(makePeer);
  const guest = new LocalPvpClient(makePeer);
  let hostView = null;
  let guestView = null;
  const hostErrors = [];
  let hostStart = null;

  host.setListeners({
    onRoomUpdate: (v) => { hostView = v; },
    onRoomError: (m) => hostErrors.push(m),
    onMatchStart: (p) => { hostStart = p; },
  });
  guest.setListeners({ onRoomUpdate: (v) => { guestView = v; } });

  try {
    host.createOnlineRoom('Host', 'kazetsu', 'random', 3, null, '1v1', null, 'BAN222', 2);
    guest.joinOnlineRoom('BAN222', 'Guest', 'denrai', null, null);
    await flushMicrotasks(15);

    assert.equal(hostView?.draftStage, 'ban');
    assert.equal(guestView?.draftStage, 'ban');
    assert.equal(hostView?.teamMode, '1v1');
    assert.deepEqual(hostView?.bannedHeroes, []);

    // Guest bans first — subsequent host updates must NOT reset guest banLocked
    guest.lockBanHero('shurunji');
    await flushMicrotasks(10);
    assert.equal(guestView?.me?.banLocked, true);
    assert.equal(guestView?.draftStage, 'ban');

    host.lockBanHero('ruanguang');
    await flushMicrotasks(10);

    assert.equal(hostView?.draftStage, 'pick');
    assert.equal(guestView?.draftStage, 'pick');
    assert.deepEqual(hostView?.bannedHeroes, ['ruanguang', 'shurunji']);
    assert.deepEqual(guestView?.bannedHeroes, ['ruanguang', 'shurunji']);

    // Banned hero blocked for pick
    host.lockDraftHero('ruanguang', null, null);
    assert.equal(hostErrors.length, 1);

    // Valid Guest selection updates local room view immediately
    guest.selectDraftHero('aether', null, null);
    assert.equal(guestView?.me?.heroId, 'aether');

    // Valid owned unbanned 1v1 picks succeed and resolve 'random' to one of 12 concrete Campaign maps
    host.lockDraftHero('kazetsu', null, null);
    guest.lockDraftHero('aether', null, null);
    await flushMicrotasks(15);
    assert.equal(hostView?.phase, 'reveal');

    // Wait for automatic reveal -> match_start transition (2300ms)
    await new Promise((r) => setTimeout(r, 2450));
    assert.ok(hostStart, 'match_start should fire after reveal countdown');
    assert.equal(hostStart.teamMode, '1v1');
    assert.equal(hostStart.p1.partnerHeroId, null);
    assert.equal(hostStart.p2.partnerHeroId, null);
    assert.ok(PVP_CONCRETE_MAP_IDS.includes(hostStart.arenaTheme));
    assert.deepEqual(hostStart.bannedHeroes, ['ruanguang', 'shurunji']);
  } finally {
    host.leaveOnlineRoom(false);
    guest.leaveOnlineRoom(false);
  }

  // Verify 12 Campaign map pool + deterministic random resolution + wide spawn spacing (44m = 2200px apart)
  assert.equal(PVP_CONCRETE_MAP_IDS.length, 12);
  assert.equal(resolvePvpMapId('random', () => 0), 'crimson_moon');
  assert.equal(resolvePvpMapId('random', () => 0.99), 'map12');
  assert.equal(resolvePvpMapId('map8'), 'map8');
  assert.ok(PVP_START_HALF_SPACING_PX * 2 >= 2000, 'PvP fighters must spawn far apart (>=2000px)');
});

test('WebRTC host survives a failed guest handshake and accepts a subsequent retry', async () => {
  const bus = createSignalingBus();
  let peerCount = 0;
  let hostPc;
  let secondGuestPc;
  let opened = false;

  const hostPeer = new WebRtcP2pPeer({
    namespace: 'pvp',
    roomId: 'RETRY1',
    role: 'host',
    onOpen: () => { opened = true; },
    signaling: bus.createAdapter(),
    createPeerConnection: (cfg) => {
      const pc = new MockPeerConnection(cfg);
      hostPc = pc;
      peerCount++;
      if (secondGuestPc) {
        pc.remotePc = secondGuestPc;
        secondGuestPc.remotePc = pc;
      }
      return pc;
    },
  });
  hostPeer.start();

  // Guest 1 starts a handshake that stalls before DataChannel opens, then fails
  const guest1 = new WebRtcP2pPeer({
    namespace: 'pvp',
    roomId: 'RETRY1',
    role: 'guest',
    signaling: bus.createAdapter(),
    createPeerConnection: (cfg) => {
      const pc = new MockPeerConnection(cfg);
      pc.setRemoteDescription = async () => { /* stall before answer */ };
      return pc;
    },
  });
  guest1.start();
  await flushMicrotasks(5);
  assert.ok(hostPc, 'Host should have created a PeerConnection for guest1');
  hostPc.iceConnectionState = 'failed';
  hostPc.oniceconnectionstatechange?.();
  guest1.close();
  assert.equal(hostPeer.isSignalingActive(), true, 'Host must keep signaling open after pre-open failure');
  assert.equal(opened, false);

  // Guest 2 joins afterwards and connects cleanly to the surviving host room
  const guest2 = new WebRtcP2pPeer({
    namespace: 'pvp',
    roomId: 'RETRY1',
    role: 'guest',
    signaling: bus.createAdapter(),
    createPeerConnection: (cfg) => {
      secondGuestPc = new MockPeerConnection(cfg);
      if (hostPc) {
        secondGuestPc.remotePc = hostPc;
        hostPc.remotePc = secondGuestPc;
      }
      return secondGuestPc;
    },
  });
  guest2.start();
  await flushMicrotasks(15);
  assert.equal(opened, true, 'Host should accept retry guest cleanly');
  assert.ok(peerCount >= 2);
  hostPeer.close();
  guest2.close();
});

test('LocalPvpClient sends match_start to P2 before starting P1 ticks and accepts match_start before room sync', () => {
  const host = new LocalPvpClient();
  const events = [];
  host.rtcRole = 'p1';
  host.rtcRoomId = 'ORD123';
  host.rtcHostRoom = {
    id: 'ORD123',
    phase: 'reveal',
    arenaTheme: 'crimson_moon',
    bestOf: 3,
    teamMode: '1v1',
    maxBans: 2,
    draftStage: 'pick',
    bannedHeroes: [],
    draftSecondsLeft: 0,
    draftTimer: null,
    revealTimer: null,
    revealSyncSent: true,
    p1: { id: 'p1', name: 'P1', heroId: 'kazetsu', partnerHeroId: null, bannedHeroId: null, banLocked: true, loadout: null, locked: true, commit: 'c1', salt: 's1', revealed: true },
    p2: { id: 'p2', name: 'P2', heroId: 'denrai', partnerHeroId: null, bannedHeroId: null, banLocked: true, loadout: null, locked: true, commit: 'c2', salt: 's2', revealed: true },
  };
  host.rtcPeer = {
    isOpen: () => true,
    sendReliable: (msg) => {
      if (msg.kind === 'room' && msg.payload?.type === 'match_start') {
        events.push(`send:${msg.payload.mySlot}`);
      }
      return true;
    },
  };
  host.setListeners({
    onMatchStart: (p) => events.push(`local:${p.mySlot}`),
  });
  host.rtcEmitMatchStart();
  assert.deepEqual(events, ['send:p2', 'local:p1']);

  const guest = new LocalPvpClient();
  let guestStart = null;
  guest.rtcRoomId = 'ORD123';
  guest.setListeners({ onMatchStart: (p) => { guestStart = p; } });
  guest.handleServerMessage({ type: 'match_start', roomId: 'ORD123', mySlot: 'p2' });
  assert.equal(guestStart?.mySlot, 'p2', 'Guest must accept match_start matching rtcRoomId even before room view sync');
});
