import { ArenaThemeId, CharacterId } from '../types';
import type { DuelWire } from './localPvpDuel';
import {
  PvpBanMode,
  PvpDraftStage,
  PvpLoadout,
  PvpMapSelection,
  PvpMatchStartPayload,
  PvpNetworkInfo,
  PvpRoomView,
  PvpSlot,
  PvpTeamMode,
  PvpTransportKind,
} from './localPvpTypes';
import { resolvePvpMapId } from './pvpMaps';
import { computeDraftCommitHash, generateDraftSalt } from './pvpCommitHash';
import {
  WebRtcP2pPeer,
  generateOnlineRoomCode,
  type WebRtcP2pPeerOptions,
} from './webrtcP2pTransport';

export interface LocalPvpClientListeners {
  onConnectionChange?: (transport: PvpTransportKind, pingMs: number) => void;
  onRoomUpdate?: (room: PvpRoomView | null) => void;
  onRoomError?: (message: string) => void;
  onPeerLeft?: (message: string) => void;
  onMatchStart?: (payload: PvpMatchStartPayload) => void;
  onCombatPacket?: (packet: DuelWire) => void;
}

const BC_CHANNEL_NAME = 'stickman-battle-pvp-local-v1';
const BAN_SECONDS = 20;
const DRAFT_SECONDS = 25;

interface BroadcastRoomPlayer {
  id: string;
  name: string;
  heroId: CharacterId;
  partnerHeroId?: CharacterId | null;
  bannedHeroId?: CharacterId | null;
  banLocked?: boolean;
  loadout: PvpLoadout | null;
  locked: boolean;
}

interface RtcRoomPlayer {
  id: string;
  name: string;
  heroId: CharacterId;
  partnerHeroId?: CharacterId | null;
  bannedHeroId?: CharacterId | null;
  banLocked: boolean;
  loadout: PvpLoadout | null;
  locked: boolean;
  commit: string | null;
  salt: string | null;
  revealed: boolean;
}

interface RtcHostRoom {
  id: string;
  phase: 'waiting' | 'draft' | 'reveal' | 'playing';
  arenaTheme: PvpMapSelection;
  bestOf: 1 | 3 | 5;
  teamMode: PvpTeamMode;
  maxBans: PvpBanMode;
  draftStage: PvpDraftStage;
  bannedHeroes: CharacterId[];
  draftSecondsLeft: number;
  draftTimer: ReturnType<typeof setInterval> | null;
  revealTimer: ReturnType<typeof setTimeout> | null;
  revealSyncSent: boolean;
  p1: RtcRoomPlayer;
  p2: RtcRoomPlayer | null;
}

function collectBannedHeroes(p1Ban?: CharacterId | null, p2Ban?: CharacterId | null): CharacterId[] {
  const out: CharacterId[] = [];
  if (p1Ban && !out.includes(p1Ban)) out.push(p1Ban);
  if (p2Ban && !out.includes(p2Ban)) out.push(p2Ban);
  return out.slice(0, 2);
}

const FALLBACK_HERO_POOL: readonly CharacterId[] = ['kazetsu', 'ronin', 'denrai', 'alkone', 'chind', 'aether'];

function resolveUnbannedFallbackHero(current: CharacterId, bans: readonly CharacterId[]): CharacterId {
  if (!bans.includes(current)) return current;
  return FALLBACK_HERO_POOL.find((id) => !bans.includes(id)) ?? 'kazetsu';
}

/**
 * Tri-transport Realtime PvP Client:
 * 1. LAN: /ws/pvp WebSocket (Vite dev/preview or standalone LAN server)
 * 2. Online P2P: Pure WebRTC DataChannels (STUN-only Wi-Fi + Supabase Realtime signaling)
 *    with Ban Phase (up to 2 heroes) + SHA-256 Commit–Reveal Blind Pick
 * 3. Fallback: BroadcastChannel for same-browser 2-tab static builds.
 */
export class LocalPvpClient {
  private ws: WebSocket | null = null;
  private bc: BroadcastChannel | null = null;
  private rtcPeer: WebRtcP2pPeer | null = null;
  private rtcRole: PvpSlot | null = null;
  private rtcRoomId: string | null = null;
  private rtcHostRoom: RtcHostRoom | null = null;
  private rtcGuestProfile: {
    name: string;
    heroId: CharacterId;
    partnerHeroId: CharacterId | null;
    bannedHeroId: CharacterId | null;
    banLocked: boolean;
    loadout: PvpLoadout | null;
    locked: boolean;
    salt: string | null;
    commit: string | null;
  } | null = null;
  private rtcGuestLastView: PvpRoomView | null = null;
  private readonly createRtcPeer: (opts: WebRtcP2pPeerOptions) => WebRtcP2pPeer;

  private transport: PvpTransportKind = 'disconnected';
  private pingMs = 0;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private closedByUser = false;
  private listeners: LocalPvpClientListeners = {};
  private room: PvpRoomView | null = null;

  // BroadcastChannel local fallback host state (only used when WS server is unavailable)
  private bcClientId = Math.random().toString(36).slice(2, 10);
  private bcHostRoom: {
    id: string;
    phase: 'waiting' | 'draft' | 'reveal' | 'playing';
    arenaTheme: PvpMapSelection;
    bestOf: 1 | 3 | 5;
    teamMode: PvpTeamMode;
    maxBans: PvpBanMode;
    draftStage: PvpDraftStage;
    bannedHeroes: CharacterId[];
    draftSecondsLeft: number;
    draftTimer: number | null;
    revealTimer: number | null;
    p1: BroadcastRoomPlayer | null;
    p2: BroadcastRoomPlayer | null;
  } | null = null;
  private bcMyRoomId: string | null = null;
  private bcMySlot: PvpSlot | null = null;
  private bcJoinTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(createRtcPeer?: (opts: WebRtcP2pPeerOptions) => WebRtcP2pPeer) {
    this.createRtcPeer = createRtcPeer ?? ((opts) => new WebRtcP2pPeer(opts));
  }

  public setListeners(listeners: LocalPvpClientListeners): void {
    this.listeners = listeners;
  }

  public getTransport(): PvpTransportKind {
    return this.transport;
  }

  public getPingMs(): number {
    return this.pingMs;
  }

  public getRoom(): PvpRoomView | null {
    return this.room;
  }

  public getOnlineRoomId(): string | null {
    return this.rtcRoomId;
  }

  public connect(): void {
    this.closedByUser = false;
    if (this.transport === 'webrtc') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws/pvp`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      let opened = false;

      const fallbackTimeout = setTimeout(() => {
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
        clearTimeout(fallbackTimeout);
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
        this.listeners.onConnectionChange?.('ws', this.pingMs);
        this.startPingLoop();
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data));
          this.handleServerMessage(msg);
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        clearTimeout(fallbackTimeout);
        this.stopPingLoop();
        if (this.ws === ws) this.ws = null;
        if (this.transport === 'webrtc') return;
        if (!opened) {
          this.activateBroadcastFallback();
          return;
        }
        this.transport = 'disconnected';
        this.listeners.onConnectionChange?.('disconnected', this.pingMs);
        if (this.room && !this.closedByUser) {
          this.listeners.onPeerLeft?.('Đã mất kết nối với phòng PvP.');
          this.room = null;
          this.listeners.onRoomUpdate?.(null);
        }
        if (!this.closedByUser) {
          this.reconnectTimer = setTimeout(() => this.connect(), 1500);
        }
      };

      ws.onerror = () => {
        // handled by onclose
      };
    } catch {
      this.activateBroadcastFallback();
    }
  }

  public disconnect(): void {
    this.closedByUser = true;
    this.stopPingLoop();
    this.teardownRtc(false);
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
    if (this.bc && this.bcMyRoomId) this.bcLeaveRoom();
    this.teardownBroadcastFallback();
    this.room = null;
    this.transport = 'disconnected';
    this.listeners.onConnectionChange?.('disconnected', 0);
  }

  public async fetchNetworkInfo(): Promise<PvpNetworkInfo | null> {
    try {
      const res = await fetch('/api/pvp-network', { cache: 'no-store' });
      if (!res.ok) return null;
      return (await res.json()) as PvpNetworkInfo;
    } catch {
      return null;
    }
  }

  // ==================== Online P2P WebRTC Mode (Ban + Commit–Reveal Blind Pick) ====================

  private closeLanTransports(): void {
    this.stopPingLoop();
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.bcJoinTimeout !== null) {
      clearTimeout(this.bcJoinTimeout);
      this.bcJoinTimeout = null;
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

  public isConnectingOnline(): boolean {
    return this.transport === 'webrtc' && this.rtcRole === 'p2' && !this.room;
  }

  public createOnlineRoom(
    playerName: string,
    heroId: CharacterId,
    arenaTheme: PvpMapSelection,
    bestOf: 1 | 3 | 5,
    loadout: PvpLoadout | null,
    _teamMode: PvpTeamMode = '1v1',
    _partnerHeroId: CharacterId | null = null,
    customRoomId?: string,
    maxBans: PvpBanMode = 2
  ): string {
    this.teardownRtc(false);
    this.closeLanTransports();
    const roomId = (customRoomId?.trim().toUpperCase() || generateOnlineRoomCode(6)).slice(0, 8);
    this.rtcRoomId = roomId;
    this.rtcRole = 'p1';
    this.transport = 'webrtc';
    this.pingMs = 0;

    this.rtcHostRoom = {
      id: roomId,
      phase: 'waiting',
      arenaTheme,
      bestOf,
      teamMode: '1v1',
      maxBans,
      draftStage: maxBans > 0 ? 'ban' : 'pick',
      bannedHeroes: [],
      draftSecondsLeft: maxBans > 0 ? BAN_SECONDS : DRAFT_SECONDS,
      draftTimer: null,
      revealTimer: null,
      revealSyncSent: false,
      p1: {
        id: this.bcClientId,
        name: playerName.trim().slice(0, 16) || 'Player 1',
        heroId,
        partnerHeroId: null,
        bannedHeroId: null,
        banLocked: false,
        loadout,
        locked: false,
        commit: null,
        salt: null,
        revealed: false,
      },
      p2: null,
    };

    this.listeners.onConnectionChange?.('webrtc', 0);
    this.rtcBroadcastHostRoom();
    this.startRtcPeer('host', roomId);
    return roomId;
  }

  public joinOnlineRoom(
    roomId: string,
    playerName: string,
    heroId: CharacterId,
    loadout: PvpLoadout | null,
    _partnerHeroId: CharacterId | null = null
  ): void {
    const cleanId = roomId.trim().toUpperCase();
    if (!cleanId) {
      this.listeners.onRoomError?.('Hãy nhập mã Phòng ID!');
      return;
    }
    if (this.transport === 'webrtc' && this.rtcRole === 'p2' && this.rtcRoomId === cleanId && this.rtcPeer) {
      return;
    }
    this.teardownRtc(false);
    this.closeLanTransports();
    this.rtcRoomId = cleanId;
    this.rtcRole = 'p2';
    this.transport = 'webrtc';
    this.pingMs = 0;
    this.rtcGuestProfile = {
      name: playerName.trim().slice(0, 16) || 'Player 2',
      heroId,
      partnerHeroId: null,
      bannedHeroId: null,
      banLocked: false,
      loadout,
      locked: false,
      salt: null,
      commit: null,
    };
    this.listeners.onConnectionChange?.('webrtc', 0);
    this.startRtcPeer('guest', cleanId);
  }

  public leaveOnlineRoom(reconnectLan = true): void {
    if (this.rtcPeer?.isOpen()) {
      this.rtcPeer.sendReliable({ kind: 'room', payload: { type: 'leave_room' } });
    }
    this.teardownRtc(true);
    this.room = null;
    this.listeners.onRoomUpdate?.(null);
    if (reconnectLan && !this.closedByUser && typeof window !== 'undefined') {
      this.transport = 'disconnected';
      this.listeners.onConnectionChange?.('disconnected', 0);
      this.connect();
    } else if (!reconnectLan) {
      this.transport = 'disconnected';
      this.listeners.onConnectionChange?.('disconnected', 0);
    }
  }

  private startRtcPeer(role: 'host' | 'guest', roomId: string): void {
    const peer = this.createRtcPeer({
      namespace: 'pvp',
      roomId,
      role,
      localPeerId: `${role}_${this.bcClientId}`,
      onOpen: () => {
        if (this.rtcPeer !== peer) return;
        this.transport = 'webrtc';
        this.listeners.onConnectionChange?.('webrtc', this.pingMs);
        if (role === 'guest' && this.rtcGuestProfile) {
          peer.sendReliable({
            kind: 'room',
            payload: {
              type: 'rtc_join',
              playerName: this.rtcGuestProfile.name,
              heroId: this.rtcGuestProfile.heroId,
            },
          });
        }
      },
      onPing: (pingMs) => {
        if (this.rtcPeer !== peer) return;
        this.pingMs = pingMs;
        this.listeners.onConnectionChange?.('webrtc', pingMs);
      },
      onMessage: (data) => {
        if (this.rtcPeer !== peer || !data || typeof data !== 'object') return;
        const msg = data as { kind?: string; packet?: DuelWire; payload?: Record<string, unknown> };
        if (msg.kind === 'combat' && msg.packet) {
          this.listeners.onCombatPacket?.(msg.packet);
          return;
        }
        if (msg.kind === 'room' && msg.payload) {
          void this.handleRtcRoomMessage(msg.payload);
        }
      },
      onDisconnect: (reason) => {
        if (this.rtcPeer !== peer) return;
        this.handleRtcDisconnected(reason);
      },
      onError: (reason) => {
        if (this.rtcPeer !== peer) return;
        this.listeners.onRoomError?.(reason);
        if (this.rtcRole === 'p2') {
          this.teardownRtc(true);
          this.room = null;
          this.listeners.onRoomUpdate?.(null);
          if (!this.closedByUser && typeof window !== 'undefined') {
            this.transport = 'disconnected';
            this.listeners.onConnectionChange?.('disconnected', 0);
            this.connect();
          }
        }
      },
    });
    this.rtcPeer = peer;
    peer.start();
  }

  private teardownRtc(clearHostRoom: boolean): void {
    if (this.rtcHostRoom) {
      if (this.rtcHostRoom.draftTimer) clearInterval(this.rtcHostRoom.draftTimer);
      if (this.rtcHostRoom.revealTimer) clearTimeout(this.rtcHostRoom.revealTimer);
      this.rtcHostRoom.draftTimer = null;
      this.rtcHostRoom.revealTimer = null;
      if (clearHostRoom) this.rtcHostRoom = null;
    }
    if (this.rtcPeer) {
      const p = this.rtcPeer;
      this.rtcPeer = null;
      p.close();
    }
    this.rtcRole = null;
    this.rtcRoomId = null;
    this.rtcGuestProfile = null;
    this.rtcGuestLastView = null;
    this.pingMs = 0;
  }

  private handleRtcDisconnected(reason: string): void {
    if (this.rtcRole === 'p1' && this.rtcHostRoom) {
      const room = this.rtcHostRoom;
      if (room.draftTimer) clearInterval(room.draftTimer);
      if (room.revealTimer) clearTimeout(room.revealTimer);
      room.draftTimer = null;
      room.revealTimer = null;
      room.p2 = null;
      room.phase = 'waiting';
      room.draftStage = room.maxBans > 0 ? 'ban' : 'pick';
      room.bannedHeroes = [];
      room.revealSyncSent = false;
      room.p1.locked = false;
      room.p1.banLocked = false;
      room.p1.bannedHeroId = null;
      room.p1.commit = null;
      room.p1.salt = null;
      room.p1.revealed = false;
      this.listeners.onPeerLeft?.(reason || 'Đối thủ đã rời phòng Online.');
      this.rtcBroadcastHostRoom();
      const roomId = room.id;
      this.teardownRtc(false);
      this.rtcRoomId = roomId;
      this.rtcRole = 'p1';
      this.rtcHostRoom = room;
      this.transport = 'webrtc';
      this.startRtcPeer('host', roomId);
      return;
    }
    this.teardownRtc(true);
    this.listeners.onPeerLeft?.(reason || 'Chủ phòng đã thoát.');
    this.room = null;
    this.listeners.onRoomUpdate?.(null);
    if (!this.closedByUser && typeof window !== 'undefined') {
      this.transport = 'disconnected';
      this.listeners.onConnectionChange?.('disconnected', 0);
      this.connect();
    }
  }

  private rtcBuildView(slot: PvpSlot): PvpRoomView | null {
    const r = this.rtcHostRoom;
    if (!r) return null;
    const me = slot === 'p1' ? r.p1 : r.p2;
    const opp = slot === 'p1' ? r.p2 : r.p1;
    const reveal = r.phase === 'reveal' || r.phase === 'playing';
    return {
      roomId: r.id,
      phase: r.phase,
      arenaTheme: r.arenaTheme,
      bestOf: r.bestOf,
      teamMode: r.teamMode,
      maxBans: r.maxBans ?? 2,
      draftStage: r.draftStage ?? 'pick',
      bannedHeroes: [...(r.bannedHeroes ?? [])],
      draftSecondsLeft: r.draftSecondsLeft,
      mySlot: slot,
      me: me
        ? {
            name: me.name,
            heroId: me.heroId,
            partnerHeroId: me.partnerHeroId ?? null,
            bannedHeroId: me.bannedHeroId ?? null,
            banLocked: me.banLocked,
            locked: me.locked,
            connected: true,
          }
        : null,
      opponent: opp
        ? {
            name: opp.name,
            heroId: reveal ? opp.heroId : null,
            partnerHeroId: reveal ? opp.partnerHeroId ?? null : null,
            bannedHeroId: opp.banLocked ? opp.bannedHeroId ?? null : null,
            banLocked: opp.banLocked,
            hasPicked: Boolean(opp.commit || reveal),
            locked: opp.locked,
            connected: true,
          }
        : null,
    };
  }

  private rtcBroadcastHostRoom(): void {
    const r = this.rtcHostRoom;
    if (!r) return;
    const v1 = this.rtcBuildView('p1');
    if (v1) {
      this.room = v1;
      this.listeners.onRoomUpdate?.(v1);
    }
    if (r.p2 && this.rtcPeer?.isOpen()) {
      const v2 = this.rtcBuildView('p2');
      if (v2) {
        this.rtcPeer.sendReliable({ kind: 'room', payload: { type: 'room_update', room: v2 } });
      }
    }
  }

  private rtcCheckAdvanceFromBan(): void {
    const r = this.rtcHostRoom;
    if (!r || !r.p2 || r.phase !== 'draft' || r.draftStage !== 'ban') return;
    r.bannedHeroes = collectBannedHeroes(
      r.p1.banLocked ? r.p1.bannedHeroId : null,
      r.p2.banLocked ? r.p2.bannedHeroId : null
    );
    if (r.p1.banLocked && r.p2.banLocked) {
      r.draftStage = 'pick';
      r.draftSecondsLeft = DRAFT_SECONDS;
    }
    this.rtcBroadcastHostRoom();
  }

  private rtcStartDraft(): void {
    const r = this.rtcHostRoom;
    if (!r || !r.p2) return;
    if (r.draftTimer) clearInterval(r.draftTimer);
    if (r.revealTimer) clearTimeout(r.revealTimer);
    r.phase = 'draft';
    r.draftStage = r.maxBans > 0 ? 'ban' : 'pick';
    r.bannedHeroes = [];
    r.draftSecondsLeft = r.draftStage === 'ban' ? BAN_SECONDS : DRAFT_SECONDS;
    r.revealSyncSent = false;
    r.p1.locked = false;
    r.p1.banLocked = false;
    r.p1.bannedHeroId = null;
    r.p1.commit = null;
    r.p1.salt = null;
    r.p1.revealed = false;
    r.p2.locked = false;
    r.p2.banLocked = false;
    r.p2.bannedHeroId = null;
    r.p2.commit = null;
    r.p2.salt = null;
    r.p2.revealed = false;
    this.rtcBroadcastHostRoom();

    r.draftTimer = setInterval(() => {
      if (!this.rtcHostRoom || this.rtcHostRoom.phase !== 'draft') return;
      this.rtcHostRoom.draftSecondsLeft = Math.max(0, this.rtcHostRoom.draftSecondsLeft - 1);
      if (this.rtcHostRoom.draftSecondsLeft <= 0) {
        if (this.rtcHostRoom.draftStage === 'ban') {
          this.rtcHostRoom.p1.banLocked = true;
          if (this.rtcHostRoom.p2) this.rtcHostRoom.p2.banLocked = true;
          this.rtcCheckAdvanceFromBan();
          return;
        }
        if (!this.rtcHostRoom.p1.locked) {
          const safeHero = resolveUnbannedFallbackHero(
            this.rtcHostRoom.p1.heroId,
            this.rtcHostRoom.bannedHeroes
          );
          this.rtcHostRoom.p1.heroId = safeHero;
          void this.rtcLockLocal(safeHero, this.rtcHostRoom.p1.loadout, null);
        }
        if (this.rtcHostRoom.p2 && !this.rtcHostRoom.p2.locked) {
          this.rtcPeer?.sendReliable({ kind: 'room', payload: { type: 'draft_force_lock' } });
        }
      } else {
        this.rtcBroadcastHostRoom();
      }
    }, 1000);
  }

  private async rtcLockLocal(
    heroId: CharacterId,
    loadout: PvpLoadout | null,
    _partnerHeroId: CharacterId | null
  ): Promise<void> {
    if (!this.rtcRoomId || !this.rtcRole) return;
    const activeBans = this.room?.bannedHeroes ?? this.rtcHostRoom?.bannedHeroes ?? [];
    if (activeBans.includes(heroId)) {
      this.listeners.onRoomError?.('Tướng này đang bị cấm (khóa)! Hãy chọn tướng khác.');
      return;
    }
    const salt = generateDraftSalt();
    const commit = await computeDraftCommitHash(
      this.rtcRoomId,
      this.rtcRole,
      heroId,
      null,
      salt
    );

    if (this.rtcRole === 'p1' && this.rtcHostRoom) {
      const p1 = this.rtcHostRoom.p1;
      p1.heroId = heroId;
      p1.partnerHeroId = null;
      p1.loadout = loadout;
      p1.salt = salt;
      p1.commit = commit;
      p1.locked = true;
      p1.revealed = false;
      this.rtcMaybeBeginRevealSync();
      return;
    }

    if (this.rtcRole === 'p2' && this.rtcGuestProfile) {
      const g = this.rtcGuestProfile;
      g.heroId = heroId;
      g.partnerHeroId = null;
      g.loadout = loadout;
      g.salt = salt;
      g.commit = commit;
      g.locked = true;
      if (this.rtcGuestLastView?.me) {
        this.room = {
          ...this.rtcGuestLastView,
          me: {
            ...this.rtcGuestLastView.me,
            heroId,
            partnerHeroId: null,
            locked: true,
          },
        };
        this.rtcGuestLastView = this.room;
        this.listeners.onRoomUpdate?.(this.room);
      }
      this.rtcPeer?.sendReliable({ kind: 'room', payload: { type: 'draft_commit', commit } });
    }
  }

  private rtcMaybeBeginRevealSync(): void {
    const r = this.rtcHostRoom;
    if (!r || !r.p2 || r.phase !== 'draft' || r.draftStage !== 'pick') return;
    if (!r.p1.commit || !r.p2.commit) {
      this.rtcBroadcastHostRoom();
      return;
    }
    if (r.revealSyncSent) return;
    r.revealSyncSent = true;
    if (r.draftTimer) {
      clearInterval(r.draftTimer);
      r.draftTimer = null;
    }
    r.p1.revealed = true;
    this.rtcPeer?.sendReliable({
      kind: 'room',
      payload: {
        type: 'draft_reveal_sync',
        p1Commit: r.p1.commit,
        p1Reveal: {
          heroId: r.p1.heroId,
          partnerHeroId: r.p1.partnerHeroId ?? null,
          loadout: r.p1.loadout,
          salt: r.p1.salt,
        },
      },
    });
  }

  private rtcEmitMatchStart(): void {
    const r = this.rtcHostRoom;
    if (!r || !r.p2) return;
    r.phase = 'playing';
    this.rtcBroadcastHostRoom();
    const resolvedArena = resolvePvpMapId(r.arenaTheme);
    const base = {
      type: 'match_start',
      matchId: `rtc-${r.id}-${Date.now().toString(36)}`,
      roomId: r.id,
      arenaTheme: resolvedArena,
      bestOf: r.bestOf,
      teamMode: '1v1' as PvpTeamMode,
      bannedHeroes: [...r.bannedHeroes],
      p1: {
        name: r.p1.name,
        heroId: r.p1.heroId,
        partnerHeroId: null,
        loadout: r.p1.loadout,
      },
      p2: {
        name: r.p2.name,
        heroId: r.p2.heroId,
        partnerHeroId: null,
        loadout: r.p2.loadout,
      },
    };
    this.rtcPeer?.sendReliable({
      kind: 'room',
      payload: { ...base, mySlot: 'p2' },
    });
    this.handleServerMessage({ ...base, mySlot: 'p1' });
  }

  private async handleRtcRoomMessage(payload: Record<string, unknown>): Promise<void> {
    const type = String(payload.type ?? '');

    if (this.rtcRole === 'p1' && this.rtcHostRoom) {
      const r = this.rtcHostRoom;
      if (type === 'rtc_join') {
        if (r.p2) {
          this.rtcPeer?.sendReliable({
            kind: 'room',
            payload: { type: 'room_error', message: `Phòng ${r.id} đã đủ 2 người!` },
          });
          return;
        }
        r.p2 = {
          id: 'p2',
          name: String(payload.playerName || 'Player 2').slice(0, 16),
          heroId: typeof payload.heroId === 'string' && payload.heroId ? (payload.heroId as CharacterId) : 'kazetsu',
          partnerHeroId: null,
          bannedHeroId: null,
          banLocked: false,
          loadout: null,
          locked: false,
          commit: null,
          salt: null,
          revealed: false,
        };
        this.rtcStartDraft();
        return;
      }
      if (type === 'draft_ban' && r.p2 && r.phase === 'draft' && r.draftStage === 'ban' && !r.p2.banLocked) {
        const heroId = typeof payload.heroId === 'string' && payload.heroId ? (payload.heroId as CharacterId) : null;
        r.p2.bannedHeroId = heroId;
        r.p2.banLocked = true;
        this.rtcCheckAdvanceFromBan();
        return;
      }
      if (type === 'draft_commit' && r.p2 && r.phase === 'draft' && r.draftStage === 'pick' && typeof payload.commit === 'string') {
        r.p2.commit = payload.commit;
        r.p2.locked = true;
        this.rtcMaybeBeginRevealSync();
        return;
      }
      if (type === 'draft_reveal' && r.p2 && r.phase === 'draft' && r.p2.commit && r.revealSyncSent) {
        const heroId = String(payload.heroId ?? '') as CharacterId;
        const partnerHeroId =
          typeof payload.partnerHeroId === 'string'
            ? (payload.partnerHeroId as CharacterId)
            : null;
        const salt = String(payload.salt ?? '');
        const expected = await computeDraftCommitHash(r.id, 'p2', heroId, partnerHeroId, salt);
        if (expected !== r.p2.commit) {
          this.listeners.onRoomError?.('Phát hiện lựa chọn tướng không khớp mã cam kết (Commit–Reveal)!');
          this.rtcPeer?.sendReliable({
            kind: 'room',
            payload: {
              type: 'room_error',
              message: 'Phát hiện lựa chọn tướng không khớp mã cam kết! Chọn lại tướng.',
            },
          });
          this.rtcStartDraft();
          return;
        }
        if (r.bannedHeroes.includes(heroId)) {
          this.listeners.onRoomError?.('Đối thủ chọn tướng đang bị cấm — bắt đầu lại chọn tướng!');
          this.rtcPeer?.sendReliable({
            kind: 'room',
            payload: {
              type: 'room_error',
              message: 'Không thể chọn tướng đang bị cấm (khóa)! Chọn lại tướng.',
            },
          });
          this.rtcStartDraft();
          return;
        }
        r.p2.heroId = heroId;
        r.p2.partnerHeroId = null;
        r.p2.loadout = (payload.loadout as PvpLoadout | null) ?? null;
        r.p2.salt = salt;
        r.p2.revealed = true;
        r.phase = 'reveal';
        this.rtcBroadcastHostRoom();
        r.revealTimer = setTimeout(() => {
          this.rtcEmitMatchStart();
        }, 2300);
        return;
      }
      if (type === 'request_redraft' && r.p2) {
        this.rtcStartDraft();
        return;
      }
      if (type === 'wait_in_room' && r.phase === 'playing') {
        r.phase = 'waiting';
        this.rtcBroadcastHostRoom();
        return;
      }
      if (type === 'request_rematch' && r.p2 && (r.phase === 'playing' || r.phase === 'waiting')) {
        this.rtcEmitMatchStart();
        return;
      }
      if (type === 'leave_room') {
        this.handleRtcDisconnected('Đối thủ đã rời phòng Online.');
        return;
      }
      return;
    }

    // Guest handles room messages from Host
    if (this.rtcRole === 'p2') {
      if (type === 'room_update' && payload.room) {
        const incoming = payload.room as PvpRoomView;
        const enteredFreshDraft =
          incoming.phase === 'draft' &&
          (this.rtcGuestLastView?.phase !== 'draft' ||
            (incoming.draftStage === 'ban' && this.rtcGuestLastView?.draftStage === 'pick'));
        if (enteredFreshDraft && this.rtcGuestProfile) {
          this.rtcGuestProfile.locked = false;
          this.rtcGuestProfile.banLocked = false;
          this.rtcGuestProfile.bannedHeroId = null;
          this.rtcGuestProfile.commit = null;
          this.rtcGuestProfile.salt = null;
        }
        const merged: PvpRoomView =
          incoming.phase === 'draft' && incoming.me && this.rtcGuestProfile
            ? {
                ...incoming,
                me: {
                  ...incoming.me,
                  heroId: this.rtcGuestProfile.heroId,
                  partnerHeroId: null,
                  bannedHeroId: incoming.me.bannedHeroId ?? this.rtcGuestProfile.bannedHeroId,
                  banLocked: Boolean(incoming.me.banLocked || this.rtcGuestProfile.banLocked),
                  locked: Boolean(incoming.me.locked || this.rtcGuestProfile.locked),
                },
              }
            : incoming;
        this.rtcGuestLastView = merged;
        this.room = merged;
        this.listeners.onRoomUpdate?.(merged);
        return;
      }
      if (type === 'draft_force_lock' && this.rtcGuestProfile && !this.rtcGuestProfile.locked) {
        const activeBans = this.rtcGuestLastView?.bannedHeroes ?? [];
        const safeHero = resolveUnbannedFallbackHero(this.rtcGuestProfile.heroId, activeBans);
        this.rtcGuestProfile.heroId = safeHero;
        await this.rtcLockLocal(safeHero, this.rtcGuestProfile.loadout, null);
        return;
      }
      if (type === 'draft_reveal_sync' && this.rtcGuestProfile && this.rtcRoomId) {
        const p1Commit = String(payload.p1Commit ?? '');
        const p1Reveal = payload.p1Reveal as {
          heroId?: string;
          partnerHeroId?: string | null;
          salt?: string;
        } | undefined;
        if (p1Commit && p1Reveal?.heroId && p1Reveal.salt) {
          const check = await computeDraftCommitHash(
            this.rtcRoomId,
            'p1',
            p1Reveal.heroId,
            p1Reveal.partnerHeroId ?? null,
            p1Reveal.salt
          );
          if (check !== p1Commit) {
            this.listeners.onRoomError?.('Chủ phòng gửi dữ liệu lộ diện không khớp mã cam kết!');
            return;
          }
        }
        this.rtcPeer?.sendReliable({
          kind: 'room',
          payload: {
            type: 'draft_reveal',
            heroId: this.rtcGuestProfile.heroId,
            partnerHeroId: this.rtcGuestProfile.partnerHeroId,
            loadout: this.rtcGuestProfile.loadout,
            salt: this.rtcGuestProfile.salt,
          },
        });
        return;
      }
      if (type === 'leave_room') {
        this.handleRtcDisconnected('Chủ phòng đã rời phòng Online.');
        return;
      }
      this.handleServerMessage(payload);
    }
  }

  // ==================== Unified Room & Combat API ====================

  public createRoom(
    playerName: string,
    heroId: CharacterId,
    arenaTheme: PvpMapSelection,
    bestOf: 1 | 3 | 5,
    loadout: PvpLoadout | null,
    _teamMode: PvpTeamMode = '1v1',
    _partnerHeroId: CharacterId | null = null,
    maxBans: PvpBanMode = 2
  ): void {
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({ type: 'create_room', playerName, heroId, arenaTheme, bestOf, loadout, teamMode: '1v1', partnerHeroId: null, maxBans })
      );
      return;
    }
    if (this.transport === 'broadcast') {
      this.bcCreateRoom(playerName, heroId, arenaTheme, bestOf, loadout, '1v1', null, maxBans);
    }
  }

  public joinRoom(
    roomId: string,
    playerName: string,
    heroId: CharacterId,
    loadout: PvpLoadout | null,
    _partnerHeroId: CharacterId | null = null
  ): void {
    const cleanId = roomId.trim().toUpperCase();
    if (!cleanId) {
      this.listeners.onRoomError?.('Hãy nhập mã Phòng ID!');
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'join_room', roomId: cleanId, playerName, heroId, loadout, partnerHeroId: null }));
      return;
    }
    if (this.transport === 'broadcast') {
      this.bcJoinRoom(cleanId, playerName, heroId, loadout, null);
    }
  }

  public leaveRoom(): void {
    if (this.transport === 'webrtc') {
      this.leaveOnlineRoom(true);
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'leave_room' }));
    } else if (this.transport === 'broadcast') {
      this.bcLeaveRoom();
    }
    this.room = null;
    this.listeners.onRoomUpdate?.(null);
  }

  public updateRoomConfig(
    arenaTheme: PvpMapSelection,
    bestOf: 1 | 3 | 5,
    teamMode?: PvpTeamMode,
    maxBans?: PvpBanMode
  ): void {
    if (this.transport === 'webrtc' && this.rtcRole === 'p1' && this.rtcHostRoom) {
      this.rtcHostRoom.arenaTheme = arenaTheme;
      this.rtcHostRoom.bestOf = bestOf;
      if (teamMode) this.rtcHostRoom.teamMode = teamMode;
      if (maxBans !== undefined) this.rtcHostRoom.maxBans = maxBans;
      this.rtcBroadcastHostRoom();
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'update_room_config', arenaTheme, bestOf, teamMode, maxBans }));
    } else if (this.transport === 'broadcast' && this.bcHostRoom) {
      this.bcHostRoom.arenaTheme = arenaTheme;
      this.bcHostRoom.bestOf = bestOf;
      if (teamMode) this.bcHostRoom.teamMode = teamMode;
      if (maxBans !== undefined) this.bcHostRoom.maxBans = maxBans;
      this.bcBroadcastHostRoom();
    }
  }

  public lockBanHero(heroId: CharacterId | null): void {
    if (this.transport === 'webrtc') {
      if (this.rtcRole === 'p1' && this.rtcHostRoom && this.rtcHostRoom.phase === 'draft' && this.rtcHostRoom.draftStage === 'ban' && !this.rtcHostRoom.p1.banLocked) {
        this.rtcHostRoom.p1.bannedHeroId = heroId;
        this.rtcHostRoom.p1.banLocked = true;
        this.rtcCheckAdvanceFromBan();
      } else if (this.rtcRole === 'p2' && this.rtcGuestProfile && !this.rtcGuestProfile.banLocked) {
        this.rtcGuestProfile.bannedHeroId = heroId;
        this.rtcGuestProfile.banLocked = true;
        if (this.rtcGuestLastView?.me) {
          this.room = {
            ...this.rtcGuestLastView,
            me: { ...this.rtcGuestLastView.me, bannedHeroId: heroId, banLocked: true },
          };
          this.rtcGuestLastView = this.room;
          this.listeners.onRoomUpdate?.(this.room);
        }
        this.rtcPeer?.sendReliable({ kind: 'room', payload: { type: 'draft_ban', heroId } });
      }
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'draft_ban', heroId }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'draft_ban', heroId });
    }
  }

  public selectDraftHero(
    heroId: CharacterId,
    loadout: PvpLoadout | null,
    _partnerHeroId?: CharacterId | null
  ): void {
    if (this.transport === 'webrtc') {
      if (this.rtcRole === 'p1' && this.rtcHostRoom && !this.rtcHostRoom.p1.locked) {
        this.rtcHostRoom.p1.heroId = heroId;
        this.rtcHostRoom.p1.loadout = loadout;
        this.rtcHostRoom.p1.partnerHeroId = null;
        this.rtcBroadcastHostRoom();
      } else if (this.rtcRole === 'p2' && this.rtcGuestProfile && !this.rtcGuestProfile.locked) {
        this.rtcGuestProfile.heroId = heroId;
        this.rtcGuestProfile.loadout = loadout;
        this.rtcGuestProfile.partnerHeroId = null;
        if (this.rtcGuestLastView?.me) {
          this.room = {
            ...this.rtcGuestLastView,
            me: { ...this.rtcGuestLastView.me, heroId, partnerHeroId: null },
          };
          this.rtcGuestLastView = this.room;
          this.listeners.onRoomUpdate?.(this.room);
        }
      }
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'draft_select', heroId, loadout, partnerHeroId: null }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'draft_select', heroId, loadout, partnerHeroId: null });
    }
  }

  public lockDraftHero(
    heroId: CharacterId,
    loadout: PvpLoadout | null,
    _partnerHeroId?: CharacterId | null
  ): void {
    const bans = this.room?.bannedHeroes ?? [];
    if (bans.includes(heroId)) {
      this.listeners.onRoomError?.('Tướng này đang bị cấm (khóa)! Hãy chọn tướng khác.');
      return;
    }
    if (this.transport === 'webrtc') {
      void this.rtcLockLocal(heroId, loadout, null);
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'draft_lock', heroId, loadout, partnerHeroId: null }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'draft_lock', heroId, loadout, partnerHeroId: null });
    }
  }

  public requestRedraft(): void {
    if (this.transport === 'webrtc') {
      if (this.rtcRole === 'p1' && this.rtcHostRoom?.p2) this.rtcStartDraft();
      else this.rtcPeer?.sendReliable({ kind: 'room', payload: { type: 'request_redraft' } });
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'request_redraft' }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'request_redraft' });
    }
  }

  public requestRematch(): void {
    if (this.transport === 'webrtc') {
      if (
        this.rtcRole === 'p1' &&
        this.rtcHostRoom?.p2 &&
        (this.rtcHostRoom.phase === 'playing' || this.rtcHostRoom.phase === 'waiting')
      ) {
        this.rtcEmitMatchStart();
      } else {
        this.rtcPeer?.sendReliable({ kind: 'room', payload: { type: 'request_rematch' } });
      }
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'request_rematch' }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'request_rematch' });
    }
  }

  public waitInRoom(): void {
    if (this.transport === 'webrtc') {
      if (this.rtcRole === 'p1' && this.rtcHostRoom?.phase === 'playing') {
        this.rtcHostRoom.phase = 'waiting';
        this.rtcBroadcastHostRoom();
      } else {
        this.rtcPeer?.sendReliable({ kind: 'room', payload: { type: 'wait_in_room' } });
      }
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'wait_in_room' }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'wait_in_room' });
    }
  }

  public sendCombatPacket(packet: DuelWire): void {
    if (this.transport === 'webrtc' && this.rtcPeer) {
      this.rtcPeer.sendReliable({ kind: 'combat', packet });
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(packet));
    } else if (this.transport === 'broadcast' && this.bc && this.bcMyRoomId) {
      this.bc.postMessage({
        roomId: this.bcMyRoomId,
        from: this.bcClientId,
        kind: 'combat',
        packet,
      });
    }
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    const sendPing = () => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping', t: performance.now() }));
      }
    };
    sendPing();
    this.pingInterval = setInterval(sendPing, 1400);
  }

  private stopPingLoop(): void {
    if (this.pingInterval !== null) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private handleServerMessage(msg: Record<string, unknown>): void {
    const type = msg.type;
    if (type === 'pong') {
      const sent = Number(msg.t ?? 0);
      if (sent > 0) {
        this.pingMs = Math.max(1, Math.round(performance.now() - sent));
        this.listeners.onConnectionChange?.(this.transport, this.pingMs);
      }
      return;
    }
    if (type === 'room_update') {
      if (this.bcJoinTimeout !== null) {
        clearTimeout(this.bcJoinTimeout);
        this.bcJoinTimeout = null;
      }
      this.room = (msg.room as PvpRoomView) ?? null;
      this.listeners.onRoomUpdate?.(this.room);
      return;
    }
    if (type === 'room_error') {
      if (this.bcJoinTimeout !== null) {
        clearTimeout(this.bcJoinTimeout);
        this.bcJoinTimeout = null;
      }
      this.listeners.onRoomError?.(String(msg.message ?? 'Lỗi phòng PvP'));
      return;
    }
    if (type === 'left_room') {
      this.room = null;
      this.listeners.onRoomUpdate?.(null);
      return;
    }
    if (type === 'peer_left') {
      this.listeners.onPeerLeft?.(String(msg.message ?? 'Đối thủ đã rời phòng.'));
      return;
    }
    const broadcastRoomId = this.bcMyRoomId;
    if (type === 'room_promoted' && this.bcMySlot === 'p2' && broadcastRoomId && msg.roomId === broadcastRoomId) {
      this.bcHostRoom = {
        id: broadcastRoomId,
        phase: 'waiting',
        arenaTheme: msg.arenaTheme as ArenaThemeId,
        bestOf: msg.bestOf as 1 | 3 | 5,
        teamMode: (msg.teamMode as PvpTeamMode) ?? '1v1',
        maxBans: (msg.maxBans as PvpBanMode) ?? 2,
        draftStage: 'pick',
        bannedHeroes: [],
        draftSecondsLeft: DRAFT_SECONDS,
        draftTimer: null,
        revealTimer: null,
        p1: msg.player as BroadcastRoomPlayer,
        p2: null,
      };
      this.bcMySlot = 'p1';
      this.listeners.onPeerLeft?.('Chủ phòng đã rời. Bạn đang giữ phòng và chờ người chơi mới.');
      this.bcBroadcastHostRoom();
      return;
    }
    if (type === 'match_start') {
      if (
        msg.roomId !== this.room?.roomId &&
        msg.roomId !== this.rtcRoomId &&
        msg.roomId !== this.bcMyRoomId
      ) {
        return;
      }
      this.listeners.onMatchStart?.(msg as unknown as PvpMatchStartPayload);
      return;
    }
    if (type === 'pvp_input' || type === 'pvp_frame' || type === 'pvp_pause') {
      this.listeners.onCombatPacket?.(msg as unknown as DuelWire);
    }
  }

  // ==================== BroadcastChannel Fallback (2-Tab Static Local Mode) ====================

  private activateBroadcastFallback(): void {
    if (this.bc) return;
    if (typeof BroadcastChannel === 'undefined') {
      this.transport = 'disconnected';
      this.listeners.onConnectionChange?.('disconnected', 0);
      return;
    }
    this.bc = new BroadcastChannel(BC_CHANNEL_NAME);
    this.transport = 'broadcast';
    this.pingMs = 1;
    this.listeners.onConnectionChange?.('broadcast', 1);

    this.bc.onmessage = (ev) => {
      const data = ev.data;
      if (!data || data.from === this.bcClientId) return;

      if (data.kind === 'combat' && data.roomId === this.bcMyRoomId) {
        if (this.bcMySlot === 'p1' && this.bcHostRoom?.p2?.id !== data.from) return;
        this.listeners.onCombatPacket?.(data.packet as DuelWire);
        return;
      }

      if (data.kind === 'to_guest' && data.targetId === this.bcClientId) {
        this.handleServerMessage(data.payload);
        return;
      }

      if (data.kind === 'join_req' && this.bcHostRoom && this.bcHostRoom.id === data.roomId) {
        if (this.bcHostRoom.p2) {
          this.bc?.postMessage({
            from: this.bcClientId,
            kind: 'to_guest',
            targetId: data.from,
            payload: { type: 'room_error', message: `Phòng ${data.roomId} đã đủ 2 người!` },
          });
          return;
        }
        this.bcHostRoom.p2 = {
          id: data.from,
          name: String(data.playerName || 'Player 2').slice(0, 16),
          heroId: data.heroId || 'denrai',
          partnerHeroId: data.partnerHeroId ?? null,
          bannedHeroId: null,
          banLocked: false,
          loadout: data.loadout ?? null,
          locked: false,
        };
        this.bcStartDraft();
        return;
      }

      if (data.kind === 'to_host' && this.bcHostRoom && data.roomId === this.bcHostRoom.id &&
        data.from === this.bcHostRoom.p2?.id) {
        this.bcHandleHostAction('p2', data.payload);
      }
    };
  }

  private teardownBroadcastFallback(): void {
    if (this.bcHostRoom) {
      if (this.bcHostRoom.draftTimer) window.clearInterval(this.bcHostRoom.draftTimer);
      if (this.bcHostRoom.revealTimer) window.clearTimeout(this.bcHostRoom.revealTimer);
      this.bcHostRoom = null;
    }
    if (this.bc) {
      this.bc.close();
      this.bc = null;
    }
  }

  private bcCreateRoom(
    playerName: string,
    heroId: CharacterId,
    arenaTheme: PvpMapSelection,
    bestOf: 1 | 3 | 5,
    loadout: PvpLoadout | null,
    teamMode: PvpTeamMode = '1v1',
    partnerHeroId: CharacterId | null = 'pilera',
    maxBans: PvpBanMode = 2
  ): void {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    this.bcHostRoom = {
      id: code,
      phase: 'waiting',
      arenaTheme,
      bestOf,
      teamMode,
      maxBans,
      draftStage: maxBans > 0 ? 'ban' : 'pick',
      bannedHeroes: [],
      draftSecondsLeft: maxBans > 0 ? BAN_SECONDS : DRAFT_SECONDS,
      draftTimer: null,
      revealTimer: null,
      p1: {
        id: this.bcClientId,
        name: playerName.trim().slice(0, 16) || 'Player 1',
        heroId,
        partnerHeroId,
        bannedHeroId: null,
        banLocked: false,
        loadout,
        locked: false,
      },
      p2: null,
    };
    this.bcMyRoomId = code;
    this.bcMySlot = 'p1';
    this.bcBroadcastHostRoom();
  }

  private bcJoinRoom(
    roomId: string,
    playerName: string,
    heroId: CharacterId,
    loadout: PvpLoadout | null,
    partnerHeroId: CharacterId | null = 'lortencha'
  ): void {
    this.bcMyRoomId = roomId;
    this.bcMySlot = 'p2';
    if (this.bcJoinTimeout !== null) clearTimeout(this.bcJoinTimeout);
    this.bcJoinTimeout = setTimeout(() => {
      this.bcJoinTimeout = null;
      if (!this.room && this.bcMyRoomId === roomId && this.bcMySlot === 'p2') {
        this.bcMyRoomId = null;
        this.bcMySlot = null;
        this.listeners.onRoomError?.(`Không tìm thấy phòng Local #${roomId} trên trình duyệt này.`);
      }
    }, 2500);
    this.bc?.postMessage({
      from: this.bcClientId,
      kind: 'join_req',
      roomId,
      playerName,
      heroId,
      partnerHeroId,
      loadout,
    });
  }

  private bcLeaveRoom(): void {
    if (this.bcHostRoom) {
      if (this.bcHostRoom.draftTimer) window.clearInterval(this.bcHostRoom.draftTimer);
      if (this.bcHostRoom.revealTimer) window.clearTimeout(this.bcHostRoom.revealTimer);
      if (this.bcHostRoom.p2) {
        this.bc?.postMessage({
          from: this.bcClientId,
          kind: 'to_guest',
          targetId: this.bcHostRoom.p2.id,
          payload: {
            type: 'room_promoted',
            roomId: this.bcHostRoom.id,
            arenaTheme: this.bcHostRoom.arenaTheme,
            bestOf: this.bcHostRoom.bestOf,
            teamMode: this.bcHostRoom.teamMode,
            maxBans: this.bcHostRoom.maxBans,
            player: { ...this.bcHostRoom.p2, locked: false, bannedHeroId: null, banLocked: false },
          },
        });
      }
      this.bcHostRoom = null;
    } else if (this.bcMyRoomId) {
      this.bcSendToHost({ type: 'leave_room' });
    }
    this.bcMyRoomId = null;
    this.bcMySlot = null;
  }

  private bcSendToHost(payload: Record<string, unknown>): void {
    if (this.bcHostRoom && this.bcMySlot === 'p1') {
      this.bcHandleHostAction('p1', payload);
      return;
    }
    if (this.bc && this.bcMyRoomId) {
      this.bc.postMessage({
        from: this.bcClientId,
        kind: 'to_host',
        roomId: this.bcMyRoomId,
        payload,
      });
    }
  }

  private bcBuildView(slot: PvpSlot): PvpRoomView | null {
    const r = this.bcHostRoom;
    if (!r) return null;
    const me = slot === 'p1' ? r.p1 : r.p2;
    const opp = slot === 'p1' ? r.p2 : r.p1;
    const reveal = r.phase === 'reveal' || r.phase === 'playing';
    return {
      roomId: r.id,
      phase: r.phase,
      arenaTheme: r.arenaTheme,
      bestOf: r.bestOf,
      teamMode: r.teamMode,
      maxBans: r.maxBans ?? 2,
      draftStage: r.draftStage ?? 'pick',
      bannedHeroes: [...(r.bannedHeroes ?? [])],
      draftSecondsLeft: r.draftSecondsLeft,
      mySlot: slot,
      me: me
        ? {
            name: me.name,
            heroId: me.heroId,
            partnerHeroId: me.partnerHeroId ?? null,
            bannedHeroId: me.bannedHeroId ?? null,
            banLocked: Boolean(me.banLocked),
            locked: me.locked,
            connected: true,
          }
        : null,
      opponent: opp
        ? {
            name: opp.name,
            heroId: reveal ? opp.heroId : null,
            partnerHeroId: reveal ? opp.partnerHeroId ?? null : null,
            bannedHeroId: opp.banLocked ? opp.bannedHeroId ?? null : null,
            banLocked: Boolean(opp.banLocked),
            hasPicked: Boolean(opp.heroId),
            locked: opp.locked,
            connected: true,
          }
        : null,
    };
  }

  private bcBroadcastHostRoom(): void {
    if (!this.bcHostRoom) return;
    const v1 = this.bcBuildView('p1');
    if (v1) {
      this.room = v1;
      this.listeners.onRoomUpdate?.(v1);
    }
    if (this.bcHostRoom.p2) {
      const v2 = this.bcBuildView('p2');
      this.bc?.postMessage({
        from: this.bcClientId,
        kind: 'to_guest',
        targetId: this.bcHostRoom.p2.id,
        payload: { type: 'room_update', room: v2 },
      });
    }
  }

  private bcStartDraft(): void {
    const r = this.bcHostRoom;
    if (!r) return;
    if (r.draftTimer) window.clearInterval(r.draftTimer);
    if (r.revealTimer) window.clearTimeout(r.revealTimer);
    r.phase = 'draft';
    r.draftStage = r.maxBans > 0 ? 'ban' : 'pick';
    r.bannedHeroes = [];
    r.draftSecondsLeft = r.draftStage === 'ban' ? BAN_SECONDS : DRAFT_SECONDS;
    if (r.p1) {
      r.p1.locked = false;
      r.p1.banLocked = false;
      r.p1.bannedHeroId = null;
    }
    if (r.p2) {
      r.p2.locked = false;
      r.p2.banLocked = false;
      r.p2.bannedHeroId = null;
    }
    this.bcBroadcastHostRoom();

    r.draftTimer = window.setInterval(() => {
      if (!this.bcHostRoom || this.bcHostRoom.phase !== 'draft') return;
      this.bcHostRoom.draftSecondsLeft = Math.max(0, this.bcHostRoom.draftSecondsLeft - 1);
      if (this.bcHostRoom.draftSecondsLeft <= 0) {
        if (this.bcHostRoom.draftStage === 'ban') {
          if (this.bcHostRoom.p1) this.bcHostRoom.p1.banLocked = true;
          if (this.bcHostRoom.p2) this.bcHostRoom.p2.banLocked = true;
          this.bcHostRoom.bannedHeroes = collectBannedHeroes(
            this.bcHostRoom.p1?.bannedHeroId,
            this.bcHostRoom.p2?.bannedHeroId
          );
          this.bcHostRoom.draftStage = 'pick';
          this.bcHostRoom.draftSecondsLeft = DRAFT_SECONDS;
          this.bcBroadcastHostRoom();
          return;
        }
        if (this.bcHostRoom.p1) {
          this.bcHostRoom.p1.heroId = resolveUnbannedFallbackHero(
            this.bcHostRoom.p1.heroId,
            this.bcHostRoom.bannedHeroes
          );
          this.bcHostRoom.p1.locked = true;
        }
        if (this.bcHostRoom.p2) {
          this.bcHostRoom.p2.heroId = resolveUnbannedFallbackHero(
            this.bcHostRoom.p2.heroId,
            this.bcHostRoom.bannedHeroes
          );
          this.bcHostRoom.p2.locked = true;
        }
        this.bcCheckReveal();
      } else {
        this.bcBroadcastHostRoom();
      }
    }, 1000);
  }

  private bcCheckReveal(): void {
    const r = this.bcHostRoom;
    if (!r || !r.p1 || !r.p2) return;
    if (!r.p1.locked || !r.p2.locked) {
      this.bcBroadcastHostRoom();
      return;
    }
    if (r.draftTimer) {
      window.clearInterval(r.draftTimer);
      r.draftTimer = null;
    }
    r.phase = 'reveal';
    this.bcBroadcastHostRoom();
    r.revealTimer = window.setTimeout(() => {
      if (!this.bcHostRoom || !this.bcHostRoom.p1 || !this.bcHostRoom.p2) return;
      this.bcHostRoom.phase = 'playing';
      this.bcBroadcastHostRoom();
      const resolvedArena = resolvePvpMapId(this.bcHostRoom.arenaTheme);
      const base = {
        type: 'match_start',
        matchId: this.bcClientId + '-' + performance.now(),
        roomId: this.bcHostRoom.id,
        arenaTheme: resolvedArena,
        bestOf: this.bcHostRoom.bestOf,
        teamMode: '1v1' as PvpTeamMode,
        bannedHeroes: [...(this.bcHostRoom.bannedHeroes ?? [])],
        p1: {
          name: this.bcHostRoom.p1.name,
          heroId: this.bcHostRoom.p1.heroId,
          partnerHeroId: null,
          loadout: this.bcHostRoom.p1.loadout,
        },
        p2: {
          name: this.bcHostRoom.p2.name,
          heroId: this.bcHostRoom.p2.heroId,
          partnerHeroId: null,
          loadout: this.bcHostRoom.p2.loadout,
        },
      };
      this.handleServerMessage({ ...base, mySlot: 'p1' });
      this.bc?.postMessage({
        from: this.bcClientId,
        kind: 'to_guest',
        targetId: this.bcHostRoom.p2.id,
        payload: { ...base, mySlot: 'p2' },
      });
    }, 2300);
  }

  private bcHandleHostAction(slot: PvpSlot, payload: Record<string, unknown>): void {
    const r = this.bcHostRoom;
    if (!r) return;
    const player = slot === 'p1' ? r.p1 : r.p2;
    if (payload.type === 'draft_ban' && player && r.phase === 'draft' && r.draftStage === 'ban' && !player.banLocked) {
      player.bannedHeroId =
        typeof payload.heroId === 'string' && payload.heroId ? (payload.heroId as CharacterId) : null;
      player.banLocked = true;
      r.bannedHeroes = collectBannedHeroes(
        r.p1?.banLocked ? r.p1.bannedHeroId : null,
        r.p2?.banLocked ? r.p2.bannedHeroId : null
      );
      if (r.p1?.banLocked && r.p2?.banLocked) {
        r.draftStage = 'pick';
        r.draftSecondsLeft = DRAFT_SECONDS;
      }
      this.bcBroadcastHostRoom();
    } else if (payload.type === 'draft_select' && player && !player.locked) {
      const bans = r.bannedHeroes ?? [];
      if (typeof payload.heroId === 'string' && !bans.includes(payload.heroId as CharacterId)) {
        player.heroId = payload.heroId as CharacterId;
      }
      if (typeof payload.partnerHeroId === 'string' || payload.partnerHeroId === null) {
        if (!payload.partnerHeroId || !bans.includes(payload.partnerHeroId as CharacterId)) {
          player.partnerHeroId = payload.partnerHeroId as CharacterId | null;
        }
      }
      if (payload.loadout !== undefined) player.loadout = payload.loadout as PvpLoadout | null;
      this.bcBroadcastHostRoom();
    } else if (payload.type === 'draft_lock' && player) {
      const bans = r.bannedHeroes ?? [];
      if (typeof payload.heroId === 'string' && !bans.includes(payload.heroId as CharacterId)) {
        player.heroId = payload.heroId as CharacterId;
      }
      if (typeof payload.partnerHeroId === 'string' || payload.partnerHeroId === null) {
        if (!payload.partnerHeroId || !bans.includes(payload.partnerHeroId as CharacterId)) {
          player.partnerHeroId = payload.partnerHeroId as CharacterId | null;
        }
      }
      if (payload.loadout !== undefined) player.loadout = payload.loadout as PvpLoadout | null;
      player.locked = true;
      this.bcCheckReveal();
    } else if (payload.type === 'request_redraft' && r.p1 && r.p2) {
      this.bcStartDraft();
    } else if (payload.type === 'wait_in_room' && r.phase === 'playing') {
      r.phase = 'waiting';
      this.bcBroadcastHostRoom();
    } else if (payload.type === 'request_rematch' && r.p1 && r.p2 && (r.phase === 'playing' || r.phase === 'waiting')) {
      r.phase = 'playing';
      this.bcBroadcastHostRoom();
      const resolvedArena = resolvePvpMapId(r.arenaTheme);
      const base = {
        type: 'match_start',
        matchId: this.bcClientId + '-' + performance.now(),
        roomId: r.id,
        arenaTheme: resolvedArena,
        bestOf: r.bestOf,
        teamMode: '1v1' as PvpTeamMode,
        bannedHeroes: [...(r.bannedHeroes ?? [])],
        p1: {
          name: r.p1.name,
          heroId: r.p1.heroId,
          partnerHeroId: null,
          loadout: r.p1.loadout,
        },
        p2: {
          name: r.p2.name,
          heroId: r.p2.heroId,
          partnerHeroId: null,
          loadout: r.p2.loadout,
        },
      };
      this.handleServerMessage({ ...base, mySlot: 'p1' });
      this.bc?.postMessage({
        from: this.bcClientId,
        kind: 'to_guest',
        targetId: r.p2.id,
        payload: { ...base, mySlot: 'p2' },
      });
    } else if (payload.type === 'leave_room' && slot === 'p2') {
      r.p2 = null;
      r.phase = 'waiting';
      r.draftStage = r.maxBans > 0 ? 'ban' : 'pick';
      r.bannedHeroes = [];
      if (r.draftTimer) window.clearInterval(r.draftTimer);
      if (r.revealTimer) window.clearTimeout(r.revealTimer);
      this.listeners.onPeerLeft?.('Đối thủ đã rời phòng.');
      this.bcBroadcastHostRoom();
    }
  }
}

export const localPvpClient = new LocalPvpClient();
