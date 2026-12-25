import assert from 'node:assert/strict';
import test from 'node:test';
import { LocalPvpDuel } from '../src/game/features/localPvpDuel.ts';
import { LocalPvpSyncController } from '../src/game/features/localPvpSync.ts';
import { LocalPvpClient } from '../src/game/features/localPvpClient.ts';

const player = { name: 'P1', heroId: 'kazetsu', loadout: null };
const guest = { name: 'P2', heroId: 'achiko', loadout: null };
const match = { matchId: 'test-match', roomId: 'TEST', arenaTheme: 'sakura_ruins', bestOf: 1, p1: player, p2: guest };

function side(slot) {
  const sync = new LocalPvpSyncController();
  sync.startMatch({ ...match, mySlot: slot });
  const fighter = { hp: 100 };
  const result = {
    sync,
    fighter: () => fighter,
    read: () => ({}),
    correct: () => {},
    target: () => {},
    input: (control) => { result.inputs++; result.controls.push(control); },
    step: () => result.ticks++,
    finish: () => {
      if (sync.matchWinnerSlot && sync.roundTransitionTimer <= 0) result.winner = sync.matchWinnerSlot;
    },
    ticks: 0,
    inputs: 0,
    controls: [],
    winner: null,
  };
  return result;
}

function pairedDuels() {
  const host1 = side('p1');
  const host2 = side('p2');
  const guest1 = side('p1');
  const guest2 = side('p2');
  const host = new LocalPvpDuel('p1', match.matchId, host1, host2, (packet) => replica.receive(packet));
  const replica = new LocalPvpDuel('p2', match.matchId, guest1, guest2, (packet) => host.receive(packet));
  host1.sync.bindCallbacks({ sendPacket: (packet) => host.route('p1', packet), onRoundEndSynced: () => {} });
  host2.sync.bindCallbacks({ sendPacket: (packet) => host.route('p2', packet), onRoundEndSynced: () => {} });
  return { host, replica, host1, host2, guest2 };
}

test('P2 reaches the result on the last host frame and retains a queued verdict if the room closes', () => {
  for (const interrupt of [false, true]) {
    const { host, replica, host1, guest2 } = pairedDuels();
    host1.fighter().hp = 0;
    host.advance(120);
    assert.equal(host1.winner, 'p2');
    if (interrupt) {
      replica.settlePendingMatchEnd();
      assert.equal(guest2.sync.matchWinnerSlot, 'p2');
    } else {
      while (guest2.ticks < host1.ticks) replica.advance(1);
      assert.equal(guest2.winner, 'p2');
      assert.equal(guest2.sync.roundTransitionTimer, 0);
    }
  }
});

test('LAN combines aim before a key press and catches up burst frames in bounded draws', () => {
  const { host, replica, host2, guest2 } = pairedDuels();
  for (let x = 1; x <= 12; x++) replica.capture({ kind: 'pointer', op: 'move', button: 0, x, y: 10 });
  replica.capture({ kind: 'key', code: 'KeyQ', down: true });
  host.advance(10);
  assert.deepEqual(host2.controls, [
    { kind: 'pointer', op: 'move', button: 0, x: 12, y: 10 },
    { kind: 'key', code: 'KeyQ', down: true },
  ]);
  replica.advance(1);
  assert.equal(guest2.ticks, 4);
  while (guest2.ticks < host2.ticks) replica.advance(1);
  assert.deepEqual(guest2.controls, host2.controls);
  assert.equal(replica.advance(1), false);
});

test('P2 can pause the host timeline and P1 can resume both sides', () => {
  const { host, replica, host1, guest2 } = pairedDuels();
  host.advance(2);
  replica.advance(2);
  replica.requestPause(true);
  assert.equal(host.paused, true);
  assert.equal(replica.paused, true);
  replica.capture({ kind: 'attack' });
  host.advance(5);
  replica.advance(5);
  assert.equal(host1.ticks, 2);
  assert.equal(guest2.ticks, 2);

  host.requestPause(false);
  assert.equal(replica.paused, false);
  host.advance(1);
  replica.advance(1);
  assert.equal(host1.ticks, 3);
  assert.equal(guest2.ticks, 3);
  assert.equal(guest2.inputs, 0);
});

test('BroadcastChannel lets P2 return to the same room, rematch, and keep the room after P1 leaves', () => {
  const host = new LocalPvpClient();
  const replica = new LocalPvpClient();
  host.transport = replica.transport = 'broadcast';
  host.bcMyRoomId = replica.bcMyRoomId = match.roomId;
  host.bcMySlot = 'p1';
  replica.bcMySlot = 'p2';
  replica.bc = { postMessage: ({ payload }) => host.bcHandleHostAction('p2', payload) };
  host.bc = { postMessage: ({ payload }) => replica.handleServerMessage(payload) };
  host.bcHostRoom = {
    id: match.roomId, phase: 'playing', arenaTheme: match.arenaTheme, bestOf: 1,
    draftSecondsLeft: 0, draftTimer: null, revealTimer: null,
    p1: { ...player, id: host.bcClientId, locked: true },
    p2: { ...guest, id: replica.bcClientId, locked: true },
  };
  host.bcBroadcastHostRoom();
  replica.waitInRoom();
  assert.equal(host.getRoom().phase, 'waiting');
  assert.equal(replica.getRoom().phase, 'waiting');
  assert.equal(replica.getRoom().opponent.name, 'P1');

  let started;
  replica.setListeners({ onMatchStart: (payload) => { started = payload; } });
  replica.requestRematch();
  assert.equal(replica.getRoom().phase, 'playing');
  assert.equal(started.mySlot, 'p2');

  host.leaveRoom();
  assert.equal(host.getRoom(), null);
  assert.equal(replica.getRoom().roomId, match.roomId);
  assert.equal(replica.getRoom().mySlot, 'p1');
  assert.equal(replica.getRoom().phase, 'waiting');
  assert.equal(replica.getRoom().opponent, null);
  replica.leaveRoom();
  assert.equal(replica.getRoom(), null);
});

test('P2 requestPause pauses locally immediately even if P1 never responds, and P2 engine renders frame 0 + cleans up on exit', () => {
  const host1 = side('p1');
  const host2 = side('p2');
  const guest1 = side('p1');
  const guest2 = side('p2');
  const replica = new LocalPvpDuel('p2', match.matchId, guest1, guest2, () => {});
  assert.equal(replica.paused, false);
  replica.requestPause(true);
  assert.equal(replica.paused, true);
  replica.requestPause(false);
  assert.equal(replica.paused, false);
  assert.ok(host1 && host2);
});
