import assert from 'node:assert/strict';
import test from 'node:test';
import { CoopPartyHub } from '../server/pvpRelayPlugin.mjs';

function makeFakeClient(id) {
  const sent = [];
  const client = {
    id,
    open: true,
    onMessage: null,
    onClose: null,
    sent,
    send(msg) {
      if (this.open) sent.push(msg);
    },
    emit(msg) {
      this.onMessage?.(msg);
    },
    disconnect() {
      this.open = false;
      this.onClose?.();
    },
    lastOfType(type) {
      for (let i = sent.length - 1; i >= 0; i--) {
        if (sent[i].type === type) return sent[i];
      }
      return null;
    },
  };
  return client;
}

test('CoopPartyHub routes LAN presence, invite/accept, config ready reset, launch handshake, and disconnect cleanup', () => {
  const hub = new CoopPartyHub();
  const p1 = makeFakeClient('cli_p1');
  const p2 = makeFakeClient('cli_p2');

  hub.attachClient(p1);
  hub.attachClient(p2);

  p1.emit({ type: 'coop_register', profile: { name: 'Minh', heroId: 'kazetsu', heroLevel: 2, circuitPoints: 4 } });
  p2.emit({ type: 'coop_register', profile: { name: 'Lan', heroId: 'alkone', heroLevel: 3, circuitPoints: 7 } });

  assert.equal(hub.getOnlineCount(), 2);
  assert.equal(p1.lastOfType('coop_presence_list').players.length, 2);

  // Invite flow
  p1.emit({ type: 'coop_invite', targetClientId: 'cli_p2' });
  const inviteMsg = p2.lastOfType('coop_invite_received');
  assert.ok(inviteMsg?.invite?.inviteId);
  assert.equal(inviteMsg.invite.fromName, 'Minh');

  // Accept invite -> creates 2-player party
  p2.emit({ type: 'coop_invite_response', inviteId: inviteMsg.invite.inviteId, accept: true });
  const p1Party = p1.lastOfType('coop_party_update').party;
  const p2Party = p2.lastOfType('coop_party_update').party;
  assert.ok(p1Party && p2Party);
  assert.equal(p1Party.id, p2Party.id);
  assert.equal(p1Party.host.clientId, 'cli_p1');
  assert.equal(p1Party.guest.clientId, 'cli_p2');

  // Launch blocked before both ready
  p1.emit({ type: 'coop_launch_request' });
  assert.ok(p1.lastOfType('coop_error'));

  // Both ready
  p1.emit({ type: 'coop_toggle_ready', ready: true });
  p2.emit({ type: 'coop_toggle_ready', ready: true });
  assert.equal(p1.lastOfType('coop_party_update').party.phase, 'ready');

  // Host changes map config -> resets both ready flags!
  p1.emit({
    type: 'coop_set_config',
    config: { mode: 'expansion', mapId: 'map6', stage: 3, difficulty: 'HARDCORE' },
  });
  const afterCfg = p2.lastOfType('coop_party_update').party;
  assert.equal(afterCfg.config.mapId, 'map6');
  assert.equal(afterCfg.config.difficulty, 'HARDCORE');
  assert.equal(afterCfg.host.ready, false);
  assert.equal(afterCfg.guest.ready, false);

  // Re-ready both -> launch succeeds with identical shared seed!
  p1.emit({ type: 'coop_toggle_ready', ready: true });
  p2.emit({ type: 'coop_toggle_ready', ready: true });
  p1.emit({ type: 'coop_launch_request' });
  const l1 = p1.lastOfType('coop_launch')?.payload;
  const l2 = p2.lastOfType('coop_launch')?.payload;
  assert.ok(l1 && l2);
  assert.equal(l1.sessionId, l2.sessionId);
  assert.equal(l1.seed, l2.seed);
  assert.equal(l1.config.mapId, 'map6');

  // Disconnect cleans up remaining peer back to idle
  p2.disconnect();
  assert.equal(hub.getOnlineCount(), 1);
  assert.equal(p1.lastOfType('coop_party_update').party, null);
  assert.ok(p1.lastOfType('coop_peer_left'));
});
