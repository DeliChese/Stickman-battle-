import {
  CoopCombatEndPacket,
  CoopGuestStatePacket,
  CoopHostSnapshotPacket,
  CoopInviteView,
  CoopLaunchPayload,
  CoopNetworkInfo,
  CoopOnlinePlayer,
  CoopPartyConfig,
  CoopPartyView,
  CoopPlayerProfile,
} from './coopLanTypes';

export interface CoopLanClientListeners {
  onWelcome?: (clientId: string, transport: 'ws' | 'bc') => void;
  onPresenceChange?: (players: CoopOnlinePlayer[]) => void;
  onPartyChange?: (party: CoopPartyView | null) => void;
  onInviteReceived?: (invite: CoopInviteView) => void;
  onNotice?: (message: string, tone: 'info' | 'err' | 'ok') => void;
  onLaunch?: (payload: CoopLaunchPayload) => void;
  onConnectionChange?: (connected: boolean, transport: 'ws' | 'bc' | 'offline') => void;
}

export interface CoopCombatListeners {
  onGuestState?: (pkt: CoopGuestStatePacket) => void;
  onHostSnapshot?: (pkt: CoopHostSnapshotPacket) => void;
  onCombatEnd?: (pkt: CoopCombatEndPacket) => void;
  onPeerReturned?: (fromName: string) => void;
}

const COOP_BC_NAME = 'stickman-battle-coop-lan-v1';

export async function fetchCoopNetworkInfo(): Promise<CoopNetworkInfo | null> {
  try {
    const res = await fetch('/api/coop-network', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as CoopNetworkInfo;
  } catch {
    return null;
  }
}

/**
 * Dual-transport LAN Co-op Lobby & Real-Time Combat Client:
 * 1. Primary: /ws/coop WebSocket served by server/pvpRelayPlugin.mjs
 * 2. Fallback: BroadcastChannel for 2 browser tabs when running without the WS relay.
 */
export class CoopLanClient {
  private ws: WebSocket | null = null;
  private bc: BroadcastChannel | null = null;
  private transport: 'ws' | 'bc' | 'offline' = 'offline';
  private clientId = '';
  private closedByUser = false;
  private reconnectTimer: number | null = null;
  private profile: CoopPlayerProfile | null = null;
  private listeners: CoopLanClientListeners = {};
  private combatListeners: CoopCombatListeners = {};
  private bcPeers = new Map<string, CoopOnlinePlayer>();

  public setListeners(listeners: CoopLanClientListeners): void {
    this.listeners = listeners;
  }

  public setCombatListeners(listeners: CoopCombatListeners): void {
    this.combatListeners = listeners;
  }

  public clearCombatListeners(): void {
    this.combatListeners = {};
  }

  public getClientId(): string {
    return this.clientId;
  }

  public getTransport(): 'ws' | 'bc' | 'offline' {
    return this.transport;
  }

  public connect(profile: CoopPlayerProfile): void {
    this.closedByUser = false;
    this.profile = profile;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      this.updateProfile(profile);
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws/coop`;
    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      let opened = false;
      const fallbackTimer = window.setTimeout(() => {
        if (!opened && this.transport !== 'ws') {
          try {
            ws.close();
          } catch {
            // ignore
          }
          this.activateBroadcastFallback();
        }
      }, 1500);

      ws.onopen = () => {
        opened = true;
        window.clearTimeout(fallbackTimer);
        this.teardownBroadcastFallback();
        this.transport = 'ws';
        this.listeners.onConnectionChange?.(true, 'ws');
        if (this.profile) this.send({ type: 'coop_register', profile: this.profile });
      };

      ws.onmessage = (ev) => {
        try {
          this.handleMessage(JSON.parse(String(ev.data)));
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        window.clearTimeout(fallbackTimer);
        if (this.ws === ws) this.ws = null;
        if (!opened) {
          this.activateBroadcastFallback();
          return;
        }
        this.transport = 'offline';
        this.listeners.onConnectionChange?.(false, 'offline');
        if (!this.closedByUser) {
          this.reconnectTimer = window.setTimeout(() => {
            if (this.profile) this.connect(this.profile);
          }, 2000);
        }
      };

      ws.onerror = () => {
        // handled on close
      };
    } catch {
      this.activateBroadcastFallback();
    }
  }

  public disconnect(): void {
    this.closedByUser = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.teardownBroadcastFallback();
    this.transport = 'offline';
    this.listeners.onConnectionChange?.(false, 'offline');
  }

  public updateProfile(profile: CoopPlayerProfile): void {
    this.profile = profile;
    if (this.transport === 'ws') {
      this.send({ type: 'coop_update_profile', profile });
    } else if (this.transport === 'bc' && this.bc) {
      this.bc.postMessage({ type: 'bc_presence', clientId: this.clientId, profile });
    }
  }

  public sendInvite(targetClientId: string): void {
    this.send({ type: 'coop_invite', targetClientId });
  }

  public respondInvite(inviteId: string, accept: boolean): void {
    this.send({ type: 'coop_invite_response', inviteId, accept });
  }

  public updatePartyConfig(config: CoopPartyConfig): void {
    this.send({ type: 'coop_set_config', config });
  }

  public setReady(ready: boolean): void {
    this.send({ type: 'coop_toggle_ready', ready });
  }

  public requestLaunch(): void {
    this.send({ type: 'coop_launch_request' });
  }

  public leaveParty(): void {
    this.send({ type: 'coop_leave_party' });
  }

  public sendGuestState(pkt: CoopGuestStatePacket): void {
    this.sendCombat({ type: 'coop_guest_state', ...pkt });
  }

  public sendHostSnapshot(pkt: CoopHostSnapshotPacket): void {
    this.sendCombat({ type: 'coop_host_snapshot', ...pkt });
  }

  public sendCombatEnd(pkt: CoopCombatEndPacket): void {
    this.sendCombat({ type: 'coop_combat_end', ...pkt });
  }

  public returnToParty(): void {
    this.send({ type: 'coop_return_party' });
  }

  private sendCombat(obj: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    } else if (this.bc && this.transport === 'bc') {
      this.bc.postMessage({ ...obj, bcSender: this.clientId });
    }
  }

  private send(obj: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    } else if (this.bc && this.transport === 'bc') {
      this.listeners.onNotice?.('Chế độ dự phòng BroadcastChannel chỉ hỗ trợ hiện diện 2 tab; chạy server Vite để lập đội LAN đầy đủ.', 'info');
    }
  }

  private handleMessage(msg: Record<string, unknown>): void {
    switch (msg.type) {
      case 'coop_welcome':
        this.clientId = String(msg.clientId ?? '');
        this.listeners.onWelcome?.(this.clientId, 'ws');
        return;
      case 'coop_presence_list':
        this.listeners.onPresenceChange?.(Array.isArray(msg.players) ? (msg.players as CoopOnlinePlayer[]) : []);
        return;
      case 'coop_party_update':
        this.listeners.onPartyChange?.((msg.party as CoopPartyView | null) ?? null);
        return;
      case 'coop_invite_received':
        if (msg.invite) this.listeners.onInviteReceived?.(msg.invite as CoopInviteView);
        return;
      case 'coop_invite_sent':
        this.listeners.onNotice?.(`Đã gửi lời mời tới ${String(msg.targetName ?? 'đồng đội')}.`, 'info');
        return;
      case 'coop_invite_declined':
        this.listeners.onNotice?.(`${String(msg.name ?? 'Người chơi')} đã từ chối lời mời.`, 'info');
        return;
      case 'coop_peer_left':
        this.listeners.onNotice?.(String(msg.message ?? 'Đồng đội đã rời đội.'), 'info');
        return;
      case 'coop_error':
        this.listeners.onNotice?.(String(msg.message ?? 'Không thể thực hiện thao tác tổ đội.'), 'err');
        return;
      case 'coop_launch':
        if (msg.payload) {
          this.listeners.onLaunch?.(msg.payload as CoopLaunchPayload);
          this.listeners.onNotice?.('Cả 2 đã sẵn sàng — xuất trận Co-op LAN 2 người!', 'ok');
        }
        return;
      case 'coop_guest_state':
        this.combatListeners.onGuestState?.(msg as unknown as CoopGuestStatePacket);
        return;
      case 'coop_host_snapshot':
        this.combatListeners.onHostSnapshot?.(msg as unknown as CoopHostSnapshotPacket);
        return;
      case 'coop_combat_end':
        this.combatListeners.onCombatEnd?.(msg as unknown as CoopCombatEndPacket);
        return;
      case 'coop_peer_returned':
        this.combatListeners.onPeerReturned?.(String(msg.fromName ?? 'Đồng đội'));
        this.listeners.onNotice?.(`${String(msg.fromName ?? 'Đồng đội')} đã quay lại tổ đội.`, 'info');
        return;
    }
  }

  private activateBroadcastFallback(): void {
    if (typeof BroadcastChannel === 'undefined' || this.bc) return;
    if (!this.clientId) this.clientId = `tab_${Math.random().toString(36).slice(2, 8)}`;
    this.bc = new BroadcastChannel(COOP_BC_NAME);
    this.transport = 'bc';
    this.listeners.onConnectionChange?.(true, 'bc');
    this.listeners.onWelcome?.(this.clientId, 'bc');
    this.bc.onmessage = (ev) => {
      const data = ev.data as Record<string, unknown> & {
        type?: string;
        clientId?: string;
        bcSender?: string;
        profile?: CoopPlayerProfile;
      };
      if (!data) return;
      if (data.bcSender && data.bcSender === this.clientId) return;
      if (data.type === 'bc_presence' && data.clientId && data.profile) {
        this.bcPeers.set(data.clientId, {
          clientId: data.clientId,
          name: data.profile.name,
          heroId: data.profile.heroId,
          heroLevel: data.profile.heroLevel,
          circuitPoints: data.profile.circuitPoints,
          status: 'idle',
          partyId: null,
        });
        this.listeners.onPresenceChange?.(Array.from(this.bcPeers.values()));
      } else if (data.type === 'coop_guest_state') {
        this.combatListeners.onGuestState?.(data as unknown as CoopGuestStatePacket);
      } else if (data.type === 'coop_host_snapshot') {
        this.combatListeners.onHostSnapshot?.(data as unknown as CoopHostSnapshotPacket);
      } else if (data.type === 'coop_combat_end') {
        this.combatListeners.onCombatEnd?.(data as unknown as CoopCombatEndPacket);
      }
    };
    if (this.profile) {
      this.bc.postMessage({ type: 'bc_presence', clientId: this.clientId, profile: this.profile });
    }
  }

  private teardownBroadcastFallback(): void {
    if (this.bc) {
      this.bc.close();
      this.bc = null;
    }
    this.bcPeers.clear();
  }
}
