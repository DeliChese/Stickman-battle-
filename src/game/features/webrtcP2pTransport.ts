import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseClient } from './supabaseAccount';

export const DEFAULT_WEBRTC_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export function resolveConfiguredIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [...DEFAULT_WEBRTC_ICE_SERVERS];
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  const turnUrlRaw = env?.VITE_WEBRTC_TURN_URL?.trim();
  if (!turnUrlRaw) return servers;
  const urls = turnUrlRaw
    .split(',')
    .map((s: string) => s.trim())
    .filter(Boolean);
  if (urls.length === 0) return servers;
  const username = env?.VITE_WEBRTC_TURN_USERNAME?.trim();
  const credential = env?.VITE_WEBRTC_TURN_CREDENTIAL?.trim();
  servers.push({
    urls,
    ...(username ? { username } : {}),
    ...(credential ? { credential } : {}),
  });
  return servers;
}

export const WEBRTC_CONNECT_TIMEOUT_MS = 20_000;
const ONLINE_ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const GUEST_JOIN_FAST_RETRY_MS = 450;
const GUEST_JOIN_SLOW_RETRY_MS = 950;
const GUEST_JOIN_FAST_COUNT = 3;
const GUEST_JOIN_MAX_RETRIES = 16;
const SIGNALING_GRACE_MS = 1_500;
const PING_INTERVAL_MS = 1_500;
const DISCONNECT_GRACE_MS = 3_000;
const UNRELIABLE_MAX_BUFFERED_BYTES = 65_536;

export function generateOnlineRoomCode(length = 6): string {
  const out: string[] = [];
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(length);
    crypto.getRandomValues(buf);
    for (let i = 0; i < length; i++) {
      out.push(ONLINE_ROOM_ALPHABET[buf[i] % ONLINE_ROOM_ALPHABET.length]);
    }
    return out.join('');
  }
  for (let i = 0; i < length; i++) {
    out.push(ONLINE_ROOM_ALPHABET[Math.floor(Math.random() * ONLINE_ROOM_ALPHABET.length)]);
  }
  return out.join('');
}

export type RtcNamespace = 'pvp' | 'coop';
export type RtcRole = 'host' | 'guest';

export type RtcSignalMessage =
  | { type: 'sig_join'; from: string }
  | { type: 'sig_offer'; from: string; to: string; sdp: RTCSessionDescriptionInit }
  | { type: 'sig_answer'; from: string; to: string; sdp: RTCSessionDescriptionInit }
  | { type: 'sig_ice'; from: string; to: string; candidate: RTCIceCandidateInit };

export interface RtcSignalingAdapter {
  subscribe(
    onMessage: (msg: RtcSignalMessage) => void,
    onSubscribed?: () => void,
    onError?: (reason: string) => void
  ): void;
  send(msg: RtcSignalMessage): Promise<void> | void;
  close(): void;
}

export function createSupabaseSignalingAdapter(
  namespace: RtcNamespace,
  roomId: string
): RtcSignalingAdapter {
  const topic = `sb_rtc:${namespace}:${roomId.toUpperCase()}`;
  let channel: RealtimeChannel | null = null;
  let closed = false;

  return {
    subscribe(onMessage, onSubscribed, onError) {
      if (closed) return;
      const supabase = getSupabaseClient();
      const ch = supabase.channel(topic, {
        config: {
          broadcast: { self: false, ack: false },
        },
      });
      channel = ch;
      ch.on('broadcast', { event: 'rtc_signal' }, ({ payload }) => {
        if (closed || !payload || typeof payload !== 'object') return;
        onMessage(payload as RtcSignalMessage);
      });
      ch.subscribe((status) => {
        if (closed) return;
        if (status === 'SUBSCRIBED') {
          onSubscribed?.();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          onError?.('Không thể kết nối kênh signaling P2P. Kiểm tra mạng Internet rồi thử lại.');
        }
      });
    },
    async send(msg) {
      if (closed || !channel) return;
      try {
        await channel.send({
          type: 'broadcast',
          event: 'rtc_signal',
          payload: msg,
        });
      } catch {
        // Ignore transient signaling send errors; join retry covers initial packet loss.
      }
    },
    close() {
      if (closed) return;
      closed = true;
      const ch = channel;
      channel = null;
      if (ch) {
        try {
          void getSupabaseClient().removeChannel(ch);
        } catch {
          // Ignore teardown errors when client is uninitialized/offline.
        }
      }
    },
  };
}

export interface WebRtcP2pPeerOptions {
  namespace: RtcNamespace;
  roomId: string;
  role: RtcRole;
  localPeerId?: string;
  iceServers?: RTCIceServer[];
  connectTimeoutMs?: number;
  signaling?: RtcSignalingAdapter;
  createPeerConnection?: (config: RTCConfiguration) => RTCPeerConnection;
  onOpen?: () => void;
  onMessage?: (data: unknown, channel: 'reliable' | 'unreliable') => void;
  onPing?: (pingMs: number) => void;
  onDisconnect?: (reason: string) => void;
  onError?: (reason: string) => void;
}

function randomPeerId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

/**
 * Pure WebRTC DataChannel P2P transport (Wi-Fi STUN-only, zero ongoing server cost).
 * Uses a temporary Supabase Realtime Broadcast channel strictly for SDP/ICE signaling
 * and tears it down immediately after the DataChannel opens.
 */
export class WebRtcP2pPeer {
  public readonly namespace: RtcNamespace;
  public readonly roomId: string;
  public readonly role: RtcRole;
  public readonly localPeerId: string;

  private readonly iceServers: RTCIceServer[];
  private readonly connectTimeoutMs: number;
  private readonly signaling: RtcSignalingAdapter;
  private readonly createPeerConnection: (config: RTCConfiguration) => RTCPeerConnection;
  private readonly opts: WebRtcP2pPeerOptions;

  private pc: RTCPeerConnection | null = null;
  private reliableDc: RTCDataChannel | null = null;
  private unreliableDc: RTCDataChannel | null = null;
  private remotePeerId: string | null = null;
  private pendingRemoteIce: RTCIceCandidateInit[] = [];
  private signalingActive = false;
  private hasOpened = false;
  private closed = false;
  private pingMs = 0;

  private joinRetryTimer: ReturnType<typeof setTimeout> | null = null;
  private joinRetries = 0;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private signalingGraceTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private disconnectGraceTimer: ReturnType<typeof setTimeout> | null = null;
  private offerReceived = false;

  constructor(opts: WebRtcP2pPeerOptions) {
    this.opts = opts;
    this.namespace = opts.namespace;
    this.roomId = opts.roomId.trim().toUpperCase();
    this.role = opts.role;
    this.localPeerId = opts.localPeerId ?? randomPeerId();
    this.iceServers = opts.iceServers ?? resolveConfiguredIceServers();
    this.connectTimeoutMs = opts.connectTimeoutMs ?? WEBRTC_CONNECT_TIMEOUT_MS;
    this.signaling = opts.signaling ?? createSupabaseSignalingAdapter(this.namespace, this.roomId);
    this.createPeerConnection =
      opts.createPeerConnection ?? ((config) => new RTCPeerConnection(config));
  }

  public start(): void {
    if (this.closed) return;
    this.signalingActive = true;

    this.signaling.subscribe(
      (msg) => {
        void this.handleSignal(msg);
      },
      () => {
        if (this.closed) return;
        if (this.role === 'guest') {
          this.sendGuestJoin();
          this.startGuestJoinRetry();
        }
      },
      (reason) => {
        if (this.closed || this.hasOpened) return;
        this.close();
        this.opts.onError?.(reason);
      }
    );

    if (this.role === 'guest') {
      this.startConnectTimeout();
    }
  }

  public isOpen(): boolean {
    return !this.closed && this.reliableDc?.readyState === 'open';
  }

  public isSignalingActive(): boolean {
    return this.signalingActive;
  }

  public getPingMs(): number {
    return this.pingMs;
  }

  public sendReliable(data: unknown): boolean {
    if (this.closed || this.reliableDc?.readyState !== 'open') return false;
    try {
      this.reliableDc.send(JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  public sendUnreliable(data: unknown): boolean {
    if (this.closed) return false;
    const payload = JSON.stringify(data);
    try {
      if (this.unreliableDc?.readyState === 'open') {
        if (
          typeof this.unreliableDc.bufferedAmount === 'number' &&
          this.unreliableDc.bufferedAmount > UNRELIABLE_MAX_BUFFERED_BYTES
        ) {
          return false;
        }
        this.unreliableDc.send(payload);
        return true;
      }
      if (this.reliableDc?.readyState === 'open') {
        this.reliableDc.send(payload);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }

  public close(): void {
    if (this.closed) return;
    this.closed = true;
    this.clearTimers();
    this.teardownSignaling();
    try {
      this.reliableDc?.close();
    } catch {
      // ignore
    }
    try {
      this.unreliableDc?.close();
    } catch {
      // ignore
    }
    try {
      this.pc?.close();
    } catch {
      // ignore
    }
    this.reliableDc = null;
    this.unreliableDc = null;
    this.pc = null;
  }

  private resetPeerConnection(): void {
    if (this.connectTimer !== null) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    if (this.disconnectGraceTimer !== null) {
      clearTimeout(this.disconnectGraceTimer);
      this.disconnectGraceTimer = null;
    }
    const oldRel = this.reliableDc;
    const oldUnrel = this.unreliableDc;
    const oldPc = this.pc;
    this.reliableDc = null;
    this.unreliableDc = null;
    this.pc = null;
    this.remotePeerId = null;
    this.pendingRemoteIce = [];
    this.offerReceived = false;

    for (const dc of [oldRel, oldUnrel]) {
      if (!dc) continue;
      dc.onopen = null;
      dc.onmessage = null;
      dc.onclose = null;
      try {
        dc.close();
      } catch {
        // ignore
      }
    }
    if (oldPc) {
      oldPc.onicecandidate = null;
      oldPc.oniceconnectionstatechange = null;
      oldPc.onconnectionstatechange = null;
      oldPc.ondatachannel = null;
      try {
        oldPc.close();
      } catch {
        // ignore
      }
    }
  }

  private clearTimers(): void {
    if (this.joinRetryTimer !== null) {
      clearTimeout(this.joinRetryTimer);
      this.joinRetryTimer = null;
    }
    if (this.connectTimer !== null) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    if (this.signalingGraceTimer !== null) {
      clearTimeout(this.signalingGraceTimer);
      this.signalingGraceTimer = null;
    }
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.disconnectGraceTimer !== null) {
      clearTimeout(this.disconnectGraceTimer);
      this.disconnectGraceTimer = null;
    }
  }

  private teardownSignaling(): void {
    if (this.signalingGraceTimer !== null) {
      clearTimeout(this.signalingGraceTimer);
      this.signalingGraceTimer = null;
    }
    if (this.joinRetryTimer !== null) {
      clearTimeout(this.joinRetryTimer);
      this.joinRetryTimer = null;
    }
    if (!this.signalingActive) return;
    this.signalingActive = false;
    this.signaling.close();
  }

  private startConnectTimeout(): void {
    if (this.connectTimer !== null) clearTimeout(this.connectTimer);
    this.connectTimer = setTimeout(() => {
      if (this.closed || this.hasOpened) return;
      if (this.role === 'host') {
        this.resetPeerConnection();
        return;
      }
      this.close();
      this.opts.onError?.('Không thể thiết lập kết nối P2P (hết thời gian chờ).');
    }, this.connectTimeoutMs);
  }

  private sendGuestJoin(): void {
    if (this.closed || this.offerReceived) return;
    void this.signaling.send({
      type: 'sig_join',
      from: this.localPeerId,
    });
  }

  private startGuestJoinRetry(): void {
    if (this.joinRetryTimer !== null) return;
    this.joinRetries = 0;
    const scheduleNext = () => {
      if (this.closed || this.offerReceived || this.joinRetries >= GUEST_JOIN_MAX_RETRIES) {
        this.joinRetryTimer = null;
        return;
      }
      const delay = this.joinRetries < GUEST_JOIN_FAST_COUNT ? GUEST_JOIN_FAST_RETRY_MS : GUEST_JOIN_SLOW_RETRY_MS;
      this.joinRetryTimer = setTimeout(() => {
        this.joinRetryTimer = null;
        if (this.closed || this.offerReceived) return;
        this.joinRetries++;
        this.sendGuestJoin();
        scheduleNext();
      }, delay);
    };
    scheduleNext();
  }

  private ensurePeerConnection(): RTCPeerConnection {
    if (this.pc) return this.pc;
    const pc = this.createPeerConnection({ iceServers: this.iceServers });
    this.pc = pc;

    pc.onicecandidate = (ev) => {
      if (this.closed || !ev.candidate || !this.remotePeerId) return;
      const candInit =
        typeof ev.candidate.toJSON === 'function' ? ev.candidate.toJSON() : ev.candidate;
      void this.signaling.send({
        type: 'sig_ice',
        from: this.localPeerId,
        to: this.remotePeerId,
        candidate: candInit,
      });
    };

    const handleState = (state: string | undefined) => {
      if (this.closed || !state) return;
      if (state === 'connected' || state === 'completed') {
        if (this.disconnectGraceTimer !== null) {
          clearTimeout(this.disconnectGraceTimer);
          this.disconnectGraceTimer = null;
        }
        return;
      }
      if (state === 'disconnected') {
        if (this.disconnectGraceTimer === null && this.hasOpened) {
          this.disconnectGraceTimer = setTimeout(() => {
            if (!this.closed) {
              this.close();
              this.opts.onDisconnect?.('Đã mất kết nối P2P với đối phương.');
            }
          }, DISCONNECT_GRACE_MS);
        }
        return;
      }
      if (state === 'failed' || state === 'closed') {
        if (this.role === 'host' && !this.hasOpened) {
          this.resetPeerConnection();
          return;
        }
        this.close();
        if (this.hasOpened) {
          this.opts.onDisconnect?.('Kết nối P2P bị gián đoạn.');
        } else {
          this.opts.onError?.('Không thể kết nối P2P trực tiếp giữa hai mạng khác nhau (tường lửa/4G chặn NAT). Thử đổi mạng Wi-Fi hoặc bật TURN server.');
        }
      }
    };

    pc.oniceconnectionstatechange = () => handleState(pc.iceConnectionState);
    pc.onconnectionstatechange = () => handleState(pc.connectionState);

    if (this.role === 'guest') {
      pc.ondatachannel = (ev) => {
        if (this.closed) return;
        const dc = ev.channel;
        if (dc.label === 'unreliable') {
          this.bindDataChannel(dc, 'unreliable');
        } else {
          this.bindDataChannel(dc, 'reliable');
        }
      };
    }

    return pc;
  }

  private bindDataChannel(dc: RTCDataChannel, kind: 'reliable' | 'unreliable'): void {
    if (kind === 'reliable') this.reliableDc = dc;
    else this.unreliableDc = dc;

    dc.onopen = () => {
      if (this.closed) return;
      if (kind === 'reliable') {
        if (this.connectTimer !== null) {
          clearTimeout(this.connectTimer);
          this.connectTimer = null;
        }
        if (!this.hasOpened) {
          this.hasOpened = true;
          this.startPingLoop();
          this.opts.onOpen?.();
        }
        if (this.unreliableDc?.readyState === 'open') {
          this.teardownSignaling();
        } else if (this.signalingGraceTimer === null) {
          this.signalingGraceTimer = setTimeout(() => {
            this.teardownSignaling();
          }, SIGNALING_GRACE_MS);
        }
      } else if (this.reliableDc?.readyState === 'open') {
        this.teardownSignaling();
      }
    };

    dc.onmessage = (ev) => {
      if (this.closed) return;
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (parsed && typeof parsed === 'object') {
        const rec = parsed as Record<string, unknown>;
        if (typeof rec.__rtcPing === 'number') {
          this.sendReliable({ __rtcPong: rec.__rtcPing });
          return;
        }
        if (typeof rec.__rtcPong === 'number') {
          const rtt = Math.max(1, Math.round(performance.now() - rec.__rtcPong));
          this.pingMs = rtt;
          this.opts.onPing?.(rtt);
          return;
        }
      }
      this.opts.onMessage?.(parsed, kind);
    };

    dc.onclose = () => {
      if (this.closed || kind !== 'reliable') return;
      const wasOpen = this.hasOpened;
      this.close();
      if (wasOpen) {
        this.opts.onDisconnect?.('Kênh P2P đã đóng.');
      }
    };
  }

  private startPingLoop(): void {
    if (this.pingTimer !== null) clearInterval(this.pingTimer);
    const sendPing = () => {
      if (this.closed || this.reliableDc?.readyState !== 'open') return;
      this.sendReliable({ __rtcPing: performance.now() });
    };
    sendPing();
    this.pingTimer = setInterval(sendPing, PING_INTERVAL_MS);
  }

  private async flushPendingIce(): Promise<void> {
    if (!this.pc || !this.pc.remoteDescription) return;
    const queued = this.pendingRemoteIce;
    this.pendingRemoteIce = [];
    for (const candidate of queued) {
      if (this.closed) return;
      try {
        await this.pc.addIceCandidate(candidate);
      } catch {
        // Ignore stale ICE candidates
      }
    }
  }

  private async handleSignal(msg: RtcSignalMessage): Promise<void> {
    if (this.closed || !msg || msg.from === this.localPeerId) return;

    if (msg.type === 'sig_join' && this.role === 'host') {
      // Only accept one peer at a time; ignore redundant join retries from the same peer
      if (this.remotePeerId && this.remotePeerId !== msg.from) return;
      if (this.pc && this.remotePeerId === msg.from) return;

      this.remotePeerId = msg.from;
      this.startConnectTimeout();

      try {
        const pc = this.ensurePeerConnection();
        const rel = pc.createDataChannel('reliable', { ordered: true });
        const unrel = pc.createDataChannel('unreliable', { ordered: false, maxRetransmits: 0 });
        this.bindDataChannel(rel, 'reliable');
        this.bindDataChannel(unrel, 'unreliable');

        const offer = await pc.createOffer();
        if (this.closed) return;
        await pc.setLocalDescription(offer);
        await this.signaling.send({
          type: 'sig_offer',
          from: this.localPeerId,
          to: msg.from,
          sdp: offer,
        });
      } catch (err) {
        if (!this.closed) {
          this.close();
          this.opts.onError?.(err instanceof Error ? err.message : 'Lỗi khởi tạo WebRTC Offer.');
        }
      }
      return;
    }

    if (msg.type === 'sig_offer' && this.role === 'guest') {
      if (msg.to !== this.localPeerId) return;
      if (this.offerReceived) return;
      this.offerReceived = true;
      this.remotePeerId = msg.from;
      if (this.joinRetryTimer !== null) {
        clearTimeout(this.joinRetryTimer);
        this.joinRetryTimer = null;
      }

      try {
        const pc = this.ensurePeerConnection();
        await pc.setRemoteDescription(msg.sdp);
        await this.flushPendingIce();
        if (this.closed) return;
        const answer = await pc.createAnswer();
        if (this.closed) return;
        await pc.setLocalDescription(answer);
        await this.signaling.send({
          type: 'sig_answer',
          from: this.localPeerId,
          to: msg.from,
          sdp: answer,
        });
      } catch (err) {
        if (!this.closed) {
          this.close();
          this.opts.onError?.(err instanceof Error ? err.message : 'Lỗi khởi tạo WebRTC Answer.');
        }
      }
      return;
    }

    if (msg.type === 'sig_answer' && this.role === 'host') {
      if (msg.to !== this.localPeerId || msg.from !== this.remotePeerId || !this.pc) return;
      try {
        await this.pc.setRemoteDescription(msg.sdp);
        await this.flushPendingIce();
      } catch (err) {
        if (!this.closed) {
          this.close();
          this.opts.onError?.(err instanceof Error ? err.message : 'Lỗi áp dụng WebRTC Answer.');
        }
      }
      return;
    }

    if (msg.type === 'sig_ice') {
      if (msg.to !== this.localPeerId) return;
      if (this.remotePeerId && msg.from !== this.remotePeerId) return;
      if (!this.pc || !this.pc.remoteDescription) {
        this.pendingRemoteIce.push(msg.candidate);
        return;
      }
      try {
        await this.pc.addIceCandidate(msg.candidate);
      } catch {
        // Ignore stale ICE candidates
      }
    }
  }
}
