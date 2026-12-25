import {
  CoopCombatEndPacket,
  CoopGuestStatePacket,
  CoopHostSnapshotPacket,
  CoopInviteView,
  CoopLaunchPayload,
  CoopNetworkInfo,
  CoopOnlinePlayer,
  CoopPartyConfig,
  CoopPartyMember,
  CoopPartyView,
  CoopPlayerProfile,
  CoopTransportKind,
} from './coopLanTypes';
import {
  WebRtcP2pPeer,
  generateOnlineRoomCode,
  type WebRtcP2pPeerOptions,
} from './webrtcP2pTransport';

export interface CoopLanClientListeners {
  onWelcome?: (clientId: string, transport: 'ws' | 'bc' | 'webrtc') => void;
  onPresenceChange?: (players: CoopOnlinePlayer[]) => void;
  onPartyChange?: (party: CoopPartyView | null) => void;
  onInviteReceived?: (invite: CoopInviteView) => void;
  onNotice?: (message: string, tone: 'info' | 'err' | 'ok') => void;
  onLaunch?: (payload: CoopLaunchPayload) => void;
  onConnectionChange?: (connected: boolean, transport: CoopTransportKind) => void;
  onPingChange?: (pingMs: number) => void;
}

export interface CoopCombatListeners {
  onGuestState?: (pkt: CoopGuestStatePacket) => void;
  onHostSnapshot?: (pkt: CoopHostSnapshotPacket) => void;
  onCombatEnd?: (pkt: CoopCombatEndPacket) => void;
  onPeerReturned?: (fromName: string) => void;
}

const COOP_BC_NAME = 'stickman-battle-coop-lan-v1';

const DEFAULT_PARTY_CONFIG: CoopPartyConfig = {
  mode: 'campaign',
  mapId: 'crimson_moon',
  stage: 1,
  difficulty: 'NORMAL',
};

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
 * Tri-transport Co-op Lobby & Real-Time Combat Client:
 * 1. LAN: /ws/coop WebSocket served by server/pvpRelayPlugin.mjs
 * 2. Online P2P: Pure WebRTC DataChannels (STUN-only Wi-Fi + Supabase Realtime signaling)
 * 3. Fallback: BroadcastChannel for 2 browser tabs when running without the WS relay.
 */
export class CoopLanClient {
  private ws: WebSocket | null = null;
  private bc: BroadcastChannel | null = null;
  private rtcPeer: WebRtcP2pPeer | null = null;
  private rtcRole: 'host' | 'guest' | null = null;
  private rtcRoomId: string | null = null;
  private rtcPingMs = 0;
  private onlineParty: CoopPartyView | null = null;
  private readonly createRtcPeer: (opts: WebRtcP2pPeerOptions) => WebRtcP2pPeer;

  private transport: CoopTransportKind = 'offline';
  private clientId = '';
  private closedByUser = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private profile: CoopPlayerProfile | null = null;
  private listeners: CoopLanClientListeners = {};
  private combatListeners: CoopCombatListeners = {};
  private bcPeers = new Map<string, CoopOnlinePlayer>();

  constructor(createRtcPeer?: (opts: WebRtcP2pPeerOptions) => WebRtcP2pPeer) {
    this.createRtcPeer = createRtcPeer ?? ((opts) => new WebRtcP2pPeer(opts));
  }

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

  public getTransport(): CoopTransportKind {
    return this.transport;
  }

  public getPingMs(): number {
    return this.rtcPingMs;
  }

  public getOnlineRoomId(): string | null {
    return this.rtcRoomId;
  }

  public connect(profile: CoopPlayerProfile): void {
    this.closedByUser = false;
    this.profile = profile;
    if (this.transport === 'webrtc') {
      this.updateProfile(profile);
      return;
    }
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
      const fallbackTimer = setTimeout(() => {
        if (!opened && this.transport !== 'ws' && this.transport !== 'webrtc') {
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
        clearTimeout(fallbackTimer);
        if (this.transport === 'webrtc') {
          try {
            ws.close();
          } catch {
            // ignore
          }
          return;
        }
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
        clearTimeout(fallbackTimer);
        if (this.ws === ws) this.ws = null;
        if (this.transport === 'webrtc') return;
        if (!opened) {
          this.activateBroadcastFallback();
          return;
        }
        this.transport = 'offline';
        this.listeners.onConnectionChange?.(false, 'offline');
        if (!this.closedByUser) {
          this.reconnectTimer = setTimeout(() => {
            if (this.profile && this.transport !== 'webrtc') this.connect(this.profile);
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
    this.teardownRtcPeer();
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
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

  // ==================== Online P2P WebRTC Mode ====================

  private closeLanTransports(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      const oldWs = this.ws;
      this.ws = null;
      try {
        oldWs.close();
      } catch {
        // ignore
      }
    }
    this.teardownBroadcastFallback();
  }

  public createOnlineParty(customRoomId?: string): string {
    this.teardownRtcPeer();
    this.closeLanTransports();
    const roomId = (customRoomId?.trim().toUpperCase() || generateOnlineRoomCode(6)).slice(0, 8);
    this.rtcRoomId = roomId;
    this.rtcRole = 'host';
    if (!this.clientId) this.clientId = `rtc_h_${Math.random().toString(36).slice(2, 8)}`;

    const hostMember = this.buildMember('host', this.clientId, this.profile);
    this.onlineParty = {
      id: roomId,
      host: hostMember,
      guest: null,
      config: { ...DEFAULT_PARTY_CONFIG },
      phase: 'forming',
      lastLaunchId: null,
    };

    this.transport = 'webrtc';
    this.listeners.onWelcome?.(this.clientId, 'webrtc');
    this.listeners.onConnectionChange?.(true, 'webrtc');
    this.listeners.onPartyChange?.(this.onlineParty);
    this.listeners.onNotice?.(`Đã tạo tổ đội Online P2P #${roomId} — mời bạn bè hoặc gửi mã phòng!`, 'info');

    this.startRtcPeer('host', roomId);
    return roomId;
  }

  public joinOnlineParty(roomId: string): void {
    const cleanId = roomId.trim().toUpperCase();
    if (!cleanId) {
      this.listeners.onNotice?.('Hãy nhập mã phòng Co-op Online!', 'err');
      return;
    }
    if (this.transport === 'webrtc' && this.rtcRole === 'guest' && this.rtcRoomId === cleanId && this.rtcPeer) {
      return;
    }
    this.teardownRtcPeer();
    this.closeLanTransports();
    this.rtcRoomId = cleanId;
    this.rtcRole = 'guest';
    if (!this.clientId) this.clientId = `rtc_g_${Math.random().toString(36).slice(2, 8)}`;

    this.transport = 'webrtc';
    this.listeners.onWelcome?.(this.clientId, 'webrtc');
    this.listeners.onConnectionChange?.(true, 'webrtc');
    this.listeners.onNotice?.(`Đang kết nối P2P tới tổ đội #${cleanId}...`, 'info');

    this.startRtcPeer('guest', cleanId);
  }

  public leaveOnlineSession(reconnectLan = true): void {
    if (this.rtcPeer && this.rtcPeer.isOpen()) {
      this.rtcPeer.sendReliable({ type: 'coop_leave_party' });
    }
    this.teardownRtcPeer();
    this.onlineParty = null;
    this.listeners.onPartyChange?.(null);
    if (reconnectLan && this.profile && !this.closedByUser && typeof window !== 'undefined') {
      this.transport = 'offline';
      this.connect(this.profile);
    } else if (!reconnectLan) {
      this.transport = 'offline';
      this.listeners.onConnectionChange?.(false, 'offline');
    }
  }

  private startRtcPeer(role: 'host' | 'guest', roomId: string): void {
    const peer = this.createRtcPeer({
      namespace: 'coop',
      roomId,
      role,
      localPeerId: this.clientId,
      onOpen: () => {
        if (this.rtcPeer !== peer) return;
        this.transport = 'webrtc';
        this.listeners.onConnectionChange?.(true, 'webrtc');
        if (role === 'guest' && this.profile) {
          peer.sendReliable({
            type: 'coop_rtc_join',
            clientId: this.clientId,
            profile: this.profile,
          });
          this.listeners.onNotice?.(`Đã kết nối P2P trực tiếp tới phòng #${roomId}!`, 'ok');
        } else {
          this.listeners.onNotice?.(`Đồng đội đã kết nối P2P vào phòng #${roomId}!`, 'ok');
        }
      },
      onPing: (pingMs) => {
        if (this.rtcPeer !== peer) return;
        this.rtcPingMs = pingMs;
        this.listeners.onPingChange?.(pingMs);
      },
      onMessage: (data) => {
        if (this.rtcPeer !== peer || !data || typeof data !== 'object') return;
        this.handleRtcMessage(data as Record<string, unknown>);
      },
      onDisconnect: (reason) => {
        if (this.rtcPeer !== peer) return;
        this.handleRtcPeerGone(reason);
      },
      onError: (reason) => {
        if (this.rtcPeer !== peer) return;
        this.listeners.onNotice?.(reason, 'err');
        if (this.rtcRole === 'guest') {
          this.teardownRtcPeer();
          this.onlineParty = null;
          this.listeners.onPartyChange?.(null);
          if (this.profile && !this.closedByUser && typeof window !== 'undefined') {
            this.transport = 'offline';
            this.connect(this.profile);
          }
        }
      },
    });
    this.rtcPeer = peer;
    peer.start();
  }

  private teardownRtcPeer(): void {
    if (this.rtcPeer) {
      const p = this.rtcPeer;
      this.rtcPeer = null;
      p.close();
    }
    this.rtcRole = null;
    this.rtcRoomId = null;
    this.rtcPingMs = 0;
  }

  private handleRtcPeerGone(reason: string): void {
    if (this.rtcRole === 'host' && this.onlineParty) {
      this.onlineParty = {
        ...this.onlineParty,
        guest: null,
        phase: 'forming',
        host: { ...this.onlineParty.host, ready: false },
      };
      this.listeners.onPartyChange?.(this.onlineParty);
      this.listeners.onNotice?.(reason || 'Đồng đội đã rời tổ đội Online.', 'info');
      // Re-open signaling as fresh host peer so another friend can join the same code
      const roomId = this.rtcRoomId;
      this.teardownRtcPeer();
      if (roomId) {
        this.rtcRoomId = roomId;
        this.rtcRole = 'host';
        this.startRtcPeer('host', roomId);
      }
      return;
    }
    this.teardownRtcPeer();
    this.onlineParty = null;
    this.listeners.onPartyChange?.(null);
    this.listeners.onNotice?.(reason || 'Đã mất kết nối với chủ đội.', 'err');
    if (this.profile && !this.closedByUser && typeof window !== 'undefined') {
      this.transport = 'offline';
      this.connect(this.profile);
    }
  }

  private buildMember(
    role: 'host' | 'guest',
    clientId: string,
    profile: CoopPlayerProfile | null
  ): CoopPartyMember {
    return {
      clientId,
      role,
      name: (profile?.name || (role === 'host' ? 'Chủ Đội' : 'Đồng Đội')).slice(0, 24),
      heroId: profile?.heroId ?? 'kazetsu',
      heroLevel: profile?.heroLevel ?? 1,
      circuitPoints: profile?.circuitPoints ?? 0,
      ready: false,
      loadoutSummary: profile?.loadoutSummary,
    };
  }

  private syncRtcParty(): void {
    if (!this.onlineParty) return;
    const bothReady = Boolean(
      this.onlineParty.guest && this.onlineParty.host.ready && this.onlineParty.guest.ready
    );
    if (this.onlineParty.phase !== 'launched') {
      this.onlineParty = {
        ...this.onlineParty,
        phase: bothReady ? 'ready' : 'forming',
      };
    }
    this.listeners.onPartyChange?.(this.onlineParty);
    this.rtcPeer?.sendReliable({ type: 'coop_party_update', party: this.onlineParty });
  }

  private handleRtcMessage(msg: Record<string, unknown>): void {
    const type = String(msg.type ?? '');
    if (type === 'coop_guest_state') {
      this.combatListeners.onGuestState?.(msg as unknown as CoopGuestStatePacket);
      return;
    }
    if (type === 'coop_host_snapshot') {
      this.combatListeners.onHostSnapshot?.(msg as unknown as CoopHostSnapshotPacket);
      return;
    }
    if (type === 'coop_combat_end') {
      this.combatListeners.onCombatEnd?.(msg as unknown as CoopCombatEndPacket);
      return;
    }

    if (this.rtcRole === 'host' && this.onlineParty) {
      if (type === 'coop_rtc_join' && msg.profile) {
        const guestId = String(msg.clientId ?? `rtc_g_${Math.random().toString(36).slice(2, 6)}`);
        this.onlineParty = {
          ...this.onlineParty,
          guest: this.buildMember('guest', guestId, msg.profile as CoopPlayerProfile),
          phase: 'forming',
        };
        this.syncRtcParty();
        return;
      }
      if (type === 'coop_update_profile' && msg.profile && this.onlineParty.guest) {
        const p = msg.profile as CoopPlayerProfile;
        this.onlineParty = {
          ...this.onlineParty,
          guest: {
            ...this.onlineParty.guest,
            name: (p.name || this.onlineParty.guest.name).slice(0, 24),
            heroId: p.heroId ?? this.onlineParty.guest.heroId,
            heroLevel: p.heroLevel ?? this.onlineParty.guest.heroLevel,
            circuitPoints: p.circuitPoints ?? this.onlineParty.guest.circuitPoints,
            loadoutSummary: p.loadoutSummary,
          },
        };
        this.syncRtcParty();
        return;
      }
      if (type === 'coop_toggle_ready' && this.onlineParty.guest) {
        this.onlineParty = {
          ...this.onlineParty,
          guest: { ...this.onlineParty.guest, ready: Boolean(msg.ready) },
        };
        this.syncRtcParty();
        return;
      }
      if (type === 'coop_leave_party') {
        this.handleRtcPeerGone('Đồng đội đã rời tổ đội.');
        return;
      }
      if (type === 'coop_return_party') {
        this.onlineParty = {
          ...this.onlineParty,
          phase: 'forming',
          host: { ...this.onlineParty.host, ready: false },
          guest: this.onlineParty.guest ? { ...this.onlineParty.guest, ready: false } : null,
        };
        this.syncRtcParty();
        this.combatListeners.onPeerReturned?.(this.onlineParty.guest?.name ?? 'Đồng đội');
        return;
      }
      return;
    }

    // Guest receives authoritative party messages from Host
    if (this.rtcRole === 'guest') {
      if (type === 'coop_party_update') {
        this.onlineParty = (msg.party as CoopPartyView | null) ?? null;
        this.listeners.onPartyChange?.(this.onlineParty);
      } else if (type === 'coop_launch' && msg.payload) {
        const payload = msg.payload as CoopLaunchPayload;
        if (this.onlineParty) {
          this.onlineParty = { ...this.onlineParty, phase: 'launched', lastLaunchId: payload.sessionId };
          this.listeners.onPartyChange?.(this.onlineParty);
        }
        this.listeners.onLaunch?.(payload);
        this.listeners.onNotice?.('Cả 2 đã sẵn sàng — xuất trận Co-op Online P2P!', 'ok');
      } else if (type === 'coop_leave_party') {
        this.handleRtcPeerGone('Chủ đội đã giải tán tổ đội.');
      } else if (type === 'coop_peer_returned') {
        const fromName = String(msg.fromName ?? 'Chủ đội');
        this.combatListeners.onPeerReturned?.(fromName);
        this.listeners.onNotice?.(`${fromName} đã quay lại tổ đội.`, 'info');
      }
    }
  }

  // ==================== Shared Lobby & Combat API ====================

  public updateProfile(profile: CoopPlayerProfile): void {
    this.profile = profile;
    if (this.transport === 'webrtc') {
      if (this.rtcRole === 'host' && this.onlineParty) {
        this.onlineParty = {
          ...this.onlineParty,
          host: {
            ...this.onlineParty.host,
            name: (profile.name || this.onlineParty.host.name).slice(0, 24),
            heroId: profile.heroId,
            heroLevel: profile.heroLevel,
            circuitPoints: profile.circuitPoints,
            loadoutSummary: profile.loadoutSummary,
          },
        };
        this.syncRtcParty();
      } else if (this.rtcRole === 'guest' && this.rtcPeer?.isOpen()) {
        this.rtcPeer.sendReliable({ type: 'coop_update_profile', profile });
      }
      return;
    }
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
    if (this.transport === 'webrtc' && this.rtcRole === 'host' && this.onlineParty) {
      this.onlineParty = { ...this.onlineParty, config: { ...config } };
      this.syncRtcParty();
      return;
    }
    this.send({ type: 'coop_set_config', config });
  }

  public setReady(ready: boolean): void {
    if (this.transport === 'webrtc') {
      if (this.rtcRole === 'host' && this.onlineParty) {
        this.onlineParty = {
          ...this.onlineParty,
          host: { ...this.onlineParty.host, ready },
        };
        this.syncRtcParty();
      } else if (this.rtcRole === 'guest') {
        this.rtcPeer?.sendReliable({ type: 'coop_toggle_ready', ready });
      }
      return;
    }
    this.send({ type: 'coop_toggle_ready', ready });
  }

  public requestLaunch(): void {
    if (this.transport === 'webrtc' && this.rtcRole === 'host' && this.onlineParty) {
      if (!this.onlineParty.guest || !this.onlineParty.host.ready || !this.onlineParty.guest.ready) {
        this.listeners.onNotice?.('Cả 2 người chơi phải xác nhận Sẵn sàng trước khi xuất trận.', 'err');
        return;
      }
      const sessionId = `coop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const seed = Math.floor(Math.random() * 2_000_000_000) + 1;
      const payload: CoopLaunchPayload = {
        partyId: this.onlineParty.id,
        sessionId,
        seed,
        config: { ...this.onlineParty.config },
        host: { ...this.onlineParty.host },
        guest: { ...this.onlineParty.guest },
      };
      this.onlineParty = {
        ...this.onlineParty,
        phase: 'launched',
        lastLaunchId: sessionId,
      };
      this.listeners.onPartyChange?.(this.onlineParty);
      this.rtcPeer?.sendReliable({ type: 'coop_launch', payload });
      this.listeners.onLaunch?.(payload);
      this.listeners.onNotice?.('Cả 2 đã sẵn sàng — xuất trận Co-op Online P2P!', 'ok');
      return;
    }
    this.send({ type: 'coop_launch_request' });
  }

  public leaveParty(): void {
    if (this.transport === 'webrtc') {
      this.leaveOnlineSession(true);
      return;
    }
    this.send({ type: 'coop_leave_party' });
  }

  public sendGuestState(pkt: CoopGuestStatePacket): void {
    const msg = { type: 'coop_guest_state', ...pkt };
    if (this.transport === 'webrtc' && this.rtcPeer) {
      if (Array.isArray(pkt.hits) && pkt.hits.length > 0) {
        this.rtcPeer.sendReliable(msg);
      } else {
        this.rtcPeer.sendUnreliable(msg);
      }
      return;
    }
    this.sendCombat(msg);
  }

  public sendHostSnapshot(pkt: CoopHostSnapshotPacket): void {
    const msg = { type: 'coop_host_snapshot', ...pkt };
    if (this.transport === 'webrtc' && this.rtcPeer) {
      this.rtcPeer.sendUnreliable(msg);
      return;
    }
    this.sendCombat(msg);
  }

  public sendCombatEnd(pkt: CoopCombatEndPacket): void {
    const msg = { type: 'coop_combat_end', ...pkt };
    if (this.transport === 'webrtc' && this.rtcPeer) {
      this.rtcPeer.sendReliable(msg);
      return;
    }
    this.sendCombat(msg);
  }

  public returnToParty(): void {
    if (this.transport === 'webrtc') {
      if (this.rtcRole === 'host' && this.onlineParty) {
        this.onlineParty = {
          ...this.onlineParty,
          phase: 'forming',
          host: { ...this.onlineParty.host, ready: false },
          guest: this.onlineParty.guest ? { ...this.onlineParty.guest, ready: false } : null,
        };
        this.syncRtcParty();
        this.rtcPeer?.sendReliable({ type: 'coop_peer_returned', fromName: this.onlineParty.host.name });
      } else if (this.rtcRole === 'guest') {
        this.rtcPeer?.sendReliable({ type: 'coop_return_party' });
      }
      return;
    }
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
      this.listeners.onNotice?.('Chế độ dự phòng BroadcastChannel chỉ hỗ trợ hiện diện 2 tab; hãy dùng Online P2P hoặc chạy server LAN để lập đội đầy đủ.', 'info');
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
