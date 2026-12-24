import { ArenaThemeId, CharacterId } from '../types';
import type { DuelWire } from './localPvpDuel';
import {
  PvpLoadout,
  PvpMatchStartPayload,
  PvpNetworkInfo,
  PvpRoomView,
  PvpSlot,
  PvpTeamMode,
  PvpTransportKind,
} from './localPvpTypes';

export interface LocalPvpClientListeners {
  onConnectionChange?: (transport: PvpTransportKind, pingMs: number) => void;
  onRoomUpdate?: (room: PvpRoomView | null) => void;
  onRoomError?: (message: string) => void;
  onPeerLeft?: (message: string) => void;
  onMatchStart?: (payload: PvpMatchStartPayload) => void;
  onCombatPacket?: (packet: DuelWire) => void;
}

const BC_CHANNEL_NAME = 'stickman-battle-pvp-local-v1';
const DRAFT_SECONDS = 25;

/**
 * Dual-transport Local Realtime PvP Client:
 * 1. Primary: Ultra-low-latency LAN WebSocket (/ws/pvp on Vite dev/preview server)
 *    - Works across Phone + PC, 2 Phones, 2 PCs on the same Wi-Fi, or 2 browser tabs!
 * 2. Fallback: BroadcastChannel for same-browser 2-tab static builds when /ws/pvp is unavailable.
 */
interface BroadcastRoomPlayer {
  id: string;
  name: string;
  heroId: CharacterId;
  partnerHeroId?: CharacterId | null;
  loadout: PvpLoadout | null;
  locked: boolean;
}

export class LocalPvpClient {
  private ws: WebSocket | null = null;
  private bc: BroadcastChannel | null = null;
  private transport: PvpTransportKind = 'disconnected';
  private pingMs = 0;
  private pingInterval: number | null = null;
  private reconnectTimer: number | null = null;
  private closedByUser = false;
  private listeners: LocalPvpClientListeners = {};
  private room: PvpRoomView | null = null;

  // BroadcastChannel local fallback host state (only used when WS server is unavailable)
  private bcClientId = Math.random().toString(36).slice(2, 10);
  private bcHostRoom: {
    id: string;
    phase: 'waiting' | 'draft' | 'reveal' | 'playing';
    arenaTheme: ArenaThemeId;
    bestOf: 1 | 3 | 5;
    teamMode: PvpTeamMode;
    draftSecondsLeft: number;
    draftTimer: number | null;
    revealTimer: number | null;
    p1: BroadcastRoomPlayer | null;
    p2: BroadcastRoomPlayer | null;
  } | null = null;
  private bcMyRoomId: string | null = null;
  private bcMySlot: PvpSlot | null = null;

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

  public connect(): void {
    this.closedByUser = false;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws/pvp`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      let opened = false;

      const fallbackTimeout = window.setTimeout(() => {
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
        window.clearTimeout(fallbackTimeout);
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
        window.clearTimeout(fallbackTimeout);
        this.stopPingLoop();
        if (this.ws === ws) this.ws = null;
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
          this.reconnectTimer = window.setTimeout(() => this.connect(), 1500);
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

  public createRoom(
    playerName: string,
    heroId: CharacterId,
    arenaTheme: ArenaThemeId,
    bestOf: 1 | 3 | 5,
    loadout: PvpLoadout | null,
    teamMode: PvpTeamMode = '1v1',
    partnerHeroId: CharacterId | null = 'pilera'
  ): void {
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({ type: 'create_room', playerName, heroId, arenaTheme, bestOf, loadout, teamMode, partnerHeroId })
      );
      return;
    }
    if (this.transport === 'broadcast') {
      this.bcCreateRoom(playerName, heroId, arenaTheme, bestOf, loadout, teamMode, partnerHeroId);
    }
  }

  public joinRoom(
    roomId: string,
    playerName: string,
    heroId: CharacterId,
    loadout: PvpLoadout | null,
    partnerHeroId: CharacterId | null = 'lortencha'
  ): void {
    const cleanId = roomId.trim().toUpperCase();
    if (!cleanId) {
      this.listeners.onRoomError?.('Hãy nhập mã Phòng ID!');
      return;
    }
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'join_room', roomId: cleanId, playerName, heroId, loadout, partnerHeroId }));
      return;
    }
    if (this.transport === 'broadcast') {
      this.bcJoinRoom(cleanId, playerName, heroId, loadout, partnerHeroId);
    }
  }

  public leaveRoom(): void {
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'leave_room' }));
    } else if (this.transport === 'broadcast') {
      this.bcLeaveRoom();
    }
    this.room = null;
    this.listeners.onRoomUpdate?.(null);
  }

  public updateRoomConfig(arenaTheme: ArenaThemeId, bestOf: 1 | 3 | 5, teamMode?: PvpTeamMode): void {
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'update_room_config', arenaTheme, bestOf, teamMode }));
    } else if (this.transport === 'broadcast' && this.bcHostRoom) {
      this.bcHostRoom.arenaTheme = arenaTheme;
      this.bcHostRoom.bestOf = bestOf;
      if (teamMode) this.bcHostRoom.teamMode = teamMode;
      this.bcBroadcastHostRoom();
    }
  }

  public selectDraftHero(
    heroId: CharacterId,
    loadout: PvpLoadout | null,
    partnerHeroId?: CharacterId | null
  ): void {
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'draft_select', heroId, loadout, partnerHeroId }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'draft_select', heroId, loadout, partnerHeroId });
    }
  }

  public lockDraftHero(
    heroId: CharacterId,
    loadout: PvpLoadout | null,
    partnerHeroId?: CharacterId | null
  ): void {
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'draft_lock', heroId, loadout, partnerHeroId }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'draft_lock', heroId, loadout, partnerHeroId });
    }
  }

  public requestRedraft(): void {
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'request_redraft' }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'request_redraft' });
    }
  }

  public requestRematch(): void {
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'request_rematch' }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'request_rematch' });
    }
  }

  public waitInRoom(): void {
    if (this.transport === 'ws' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'wait_in_room' }));
    } else if (this.transport === 'broadcast') {
      this.bcSendToHost({ type: 'wait_in_room' });
    }
  }

  public sendCombatPacket(packet: DuelWire): void {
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
    this.pingInterval = window.setInterval(sendPing, 1400);
  }

  private stopPingLoop(): void {
    if (this.pingInterval !== null) {
      window.clearInterval(this.pingInterval);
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
      this.room = (msg.room as PvpRoomView) ?? null;
      this.listeners.onRoomUpdate?.(this.room);
      return;
    }
    if (type === 'room_error') {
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
      if (msg.roomId !== this.room?.roomId) return;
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
          partnerHeroId: data.partnerHeroId ?? 'lortencha',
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
    arenaTheme: ArenaThemeId,
    bestOf: 1 | 3 | 5,
    loadout: PvpLoadout | null,
    teamMode: PvpTeamMode = '1v1',
    partnerHeroId: CharacterId | null = 'pilera'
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
      draftSecondsLeft: DRAFT_SECONDS,
      draftTimer: null,
      revealTimer: null,
      p1: {
        id: this.bcClientId,
        name: playerName.trim().slice(0, 16) || 'Player 1',
        heroId,
        partnerHeroId,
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
            player: { ...this.bcHostRoom.p2, locked: false },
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
      draftSecondsLeft: r.draftSecondsLeft,
      mySlot: slot,
      me: me
        ? { name: me.name, heroId: me.heroId, partnerHeroId: me.partnerHeroId ?? null, locked: me.locked, connected: true }
        : null,
      opponent: opp
        ? {
            name: opp.name,
            heroId: reveal ? opp.heroId : null,
            partnerHeroId: reveal ? opp.partnerHeroId ?? null : null,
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
    r.draftSecondsLeft = DRAFT_SECONDS;
    if (r.p1) r.p1.locked = false;
    if (r.p2) r.p2.locked = false;
    this.bcBroadcastHostRoom();

    r.draftTimer = window.setInterval(() => {
      if (!this.bcHostRoom || this.bcHostRoom.phase !== 'draft') return;
      this.bcHostRoom.draftSecondsLeft = Math.max(0, this.bcHostRoom.draftSecondsLeft - 1);
      if (this.bcHostRoom.draftSecondsLeft <= 0) {
        if (this.bcHostRoom.p1) this.bcHostRoom.p1.locked = true;
        if (this.bcHostRoom.p2) this.bcHostRoom.p2.locked = true;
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
      const base = {
        type: 'match_start',
        matchId: this.bcClientId + '-' + performance.now(),
        roomId: this.bcHostRoom.id,
        arenaTheme: this.bcHostRoom.arenaTheme,
        bestOf: this.bcHostRoom.bestOf,
        teamMode: this.bcHostRoom.teamMode,
        p1: {
          name: this.bcHostRoom.p1.name,
          heroId: this.bcHostRoom.p1.heroId,
          partnerHeroId: this.bcHostRoom.teamMode === '2v2' ? this.bcHostRoom.p1.partnerHeroId ?? 'pilera' : null,
          loadout: this.bcHostRoom.p1.loadout,
        },
        p2: {
          name: this.bcHostRoom.p2.name,
          heroId: this.bcHostRoom.p2.heroId,
          partnerHeroId: this.bcHostRoom.teamMode === '2v2' ? this.bcHostRoom.p2.partnerHeroId ?? 'lortencha' : null,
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
    if (payload.type === 'draft_select' && player && !player.locked) {
      if (typeof payload.heroId === 'string') player.heroId = payload.heroId as CharacterId;
      if (typeof payload.partnerHeroId === 'string' || payload.partnerHeroId === null) {
        player.partnerHeroId = payload.partnerHeroId as CharacterId | null;
      }
      if (payload.loadout !== undefined) player.loadout = payload.loadout as PvpLoadout | null;
      this.bcBroadcastHostRoom();
    } else if (payload.type === 'draft_lock' && player) {
      if (typeof payload.heroId === 'string') player.heroId = payload.heroId as CharacterId;
      if (typeof payload.partnerHeroId === 'string' || payload.partnerHeroId === null) {
        player.partnerHeroId = payload.partnerHeroId as CharacterId | null;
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
      const base = {
        type: 'match_start',
        matchId: this.bcClientId + '-' + performance.now(),
        roomId: r.id,
        arenaTheme: r.arenaTheme,
        bestOf: r.bestOf,
        teamMode: r.teamMode,
        p1: {
          name: r.p1.name,
          heroId: r.p1.heroId,
          partnerHeroId: r.teamMode === '2v2' ? r.p1.partnerHeroId ?? 'pilera' : null,
          loadout: r.p1.loadout,
        },
        p2: {
          name: r.p2.name,
          heroId: r.p2.heroId,
          partnerHeroId: r.teamMode === '2v2' ? r.p2.partnerHeroId ?? 'lortencha' : null,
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
      if (r.draftTimer) window.clearInterval(r.draftTimer);
      if (r.revealTimer) window.clearTimeout(r.revealTimer);
      this.listeners.onPeerLeft?.('Đối thủ đã rời phòng.');
      this.bcBroadcastHostRoom();
    }
  }
}

export const localPvpClient = new LocalPvpClient();
