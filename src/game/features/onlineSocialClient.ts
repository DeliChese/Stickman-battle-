import type { RealtimeChannel } from '@supabase/supabase-js';
import type { CharacterId } from '../types';
import type { PvpTeamMode } from './localPvpTypes';
import { getSupabaseClient } from './supabaseAccount';

export type OnlineActivityStatus = 'online' | 'in_pvp' | 'in_coop' | 'in_battle';

export interface FriendRecord {
  friendshipId: number;
  userId: string;
  playerUid: number;
  username: string;
  bestWave: number;
  ownedHeroesCount: number;
  status: 'pending' | 'accepted';
  direction: 'incoming' | 'outgoing';
  updatedAt: string;
}

export interface PlayerSearchResult {
  userId: string;
  playerUid: number;
  username: string;
  bestWave: number;
  ownedHeroesCount: number;
  relation: 'none' | 'accepted' | 'pending_out' | 'pending_in' | 'blocked';
}

export interface OnlinePresenceEntry {
  userId: string;
  playerUid: number;
  username: string;
  status: OnlineActivityStatus;
  heroId: CharacterId;
  heroLevel: number;
  circuitPoints: number;
  updatedAt: number;
}

export interface DirectGameInvite {
  inviteId: string;
  kind: 'pvp' | 'coop';
  roomId: string;
  fromUserId: string;
  fromPlayerUid: number;
  fromUsername: string;
  fromHeroId: CharacterId;
  fromHeroLevel: number;
  fromCircuitPoints: number;
  teamMode?: PvpTeamMode;
  bestOf?: 1 | 3 | 5;
  createdAt: number;
}

export interface OnlineSocialListeners {
  onFriendsChange?: (friends: FriendRecord[]) => void;
  onPresenceChange?: (presence: Record<string, OnlinePresenceEntry>) => void;
  onInviteReceived?: (invite: DirectGameInvite) => void;
  onConnectedChange?: (connected: boolean) => void;
  onError?: (message: string) => void;
}

export interface OnlineSocialSelfProfile {
  userId: string;
  playerUid: number;
  username: string;
  heroId: CharacterId;
  heroLevel: number;
  circuitPoints: number;
  status: OnlineActivityStatus;
}

const PRESENCE_TOPIC = 'sb_presence:global';
const INVITE_TTL_MS = 90_000;

export class OnlineSocialClient {
  private presenceChannel: RealtimeChannel | null = null;
  private inboxChannel: RealtimeChannel | null = null;
  private selfProfile: OnlineSocialSelfProfile | null = null;
  private listeners: OnlineSocialListeners = {};
  private friends: FriendRecord[] = [];
  private presenceMap: Record<string, OnlinePresenceEntry> = {};
  private presenceSubscribed = false;
  private lastTrackedSignature = '';
  private connected = false;
  private trackDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private presenceEmitTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshPromise: Promise<FriendRecord[]> | null = null;
  private lastRefreshAt = 0;

  public setListeners(listeners: OnlineSocialListeners): void {
    this.listeners = listeners;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getFriends(): FriendRecord[] {
    return this.friends;
  }

  public getPresenceMap(): Record<string, OnlinePresenceEntry> {
    return this.presenceMap;
  }

  public connect(me: OnlineSocialSelfProfile): void {
    const switchingUser = this.selfProfile?.userId !== me.userId;
    this.selfProfile = { ...me };
    if (!switchingUser && this.presenceChannel && this.inboxChannel) {
      this.updatePresence(me);
      return;
    }

    this.disconnect();
    this.selfProfile = { ...me };

    let supabase;
    try {
      supabase = getSupabaseClient();
    } catch {
      return;
    }

    // 1. Global Realtime Presence channel (Online/Offline/In-Match status)
    const pCh = supabase.channel(PRESENCE_TOPIC, {
      config: {
        presence: { key: me.userId, enabled: true },
      },
    });
    this.presenceChannel = pCh;

    const emitPresenceState = () => {
      if (this.presenceEmitTimer !== null) return;
      this.presenceEmitTimer = setTimeout(() => {
        this.presenceEmitTimer = null;
        if (this.presenceChannel !== pCh) return;
        const raw = pCh.presenceState<OnlinePresenceEntry>();
        const next: Record<string, OnlinePresenceEntry> = {};
        for (const [key, entries] of Object.entries(raw)) {
          if (!Array.isArray(entries) || entries.length === 0) continue;
          // Pick the most recent session for a user if multiple tabs are open
          const sorted = [...entries].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
          const latest = sorted[0];
          if (latest && latest.userId) {
            next[latest.userId] = latest;
          } else if (latest) {
            next[key] = { ...latest, userId: key };
          }
        }
        const prevKeys = Object.keys(this.presenceMap);
        const nextKeys = Object.keys(next);
        let changed = prevKeys.length !== nextKeys.length;
        if (!changed) {
          for (const k of nextKeys) {
            const p = this.presenceMap[k];
            const n = next[k];
            if (
              !p ||
              p.status !== n.status ||
              p.heroId !== n.heroId ||
              p.heroLevel !== n.heroLevel ||
              p.username !== n.username
            ) {
              changed = true;
              break;
            }
          }
        }
        if (!changed) return;
        this.presenceMap = next;
        this.listeners.onPresenceChange?.(next);
      }, 300);
    };

    pCh
      .on('presence', { event: 'sync' }, emitPresenceState)
      .on('presence', { event: 'join' }, emitPresenceState)
      .on('presence', { event: 'leave' }, emitPresenceState)
      .subscribe((status) => {
        if (this.presenceChannel !== pCh) return;
        if (status === 'SUBSCRIBED') {
          this.presenceSubscribed = true;
          this.connected = true;
          this.listeners.onConnectedChange?.(true);
          this.flushTrackPresence(true);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          this.presenceSubscribed = false;
          this.connected = false;
          this.listeners.onConnectedChange?.(false);
        }
      });

    // 2. Personal inbox channel (direct PvP/Co-op invites + friend list updates)
    const iCh = supabase.channel(`sb_inbox:${me.userId}`, {
      config: {
        broadcast: { self: false, ack: false },
      },
    });
    this.inboxChannel = iCh;
    iCh
      .on('broadcast', { event: 'game_invite' }, ({ payload }) => {
        if (!payload || typeof payload !== 'object') return;
        const invite = payload as DirectGameInvite;
        if (!invite.inviteId || !invite.roomId || !invite.fromUserId) return;
        if (Date.now() - Number(invite.createdAt || 0) > INVITE_TTL_MS) return;
        this.listeners.onInviteReceived?.(invite);
      })
      .on('broadcast', { event: 'friends_changed' }, () => {
        void this.refreshFriends(true);
      })
      .subscribe();

    void this.refreshFriends(true);
  }

  public disconnect(): void {
    if (this.trackDebounceTimer !== null) {
      clearTimeout(this.trackDebounceTimer);
      this.trackDebounceTimer = null;
    }
    if (this.presenceEmitTimer !== null) {
      clearTimeout(this.presenceEmitTimer);
      this.presenceEmitTimer = null;
    }
    this.refreshPromise = null;
    this.lastRefreshAt = 0;
    this.presenceSubscribed = false;
    this.connected = false;
    this.lastTrackedSignature = '';

    const pCh = this.presenceChannel;
    const iCh = this.inboxChannel;
    this.presenceChannel = null;
    this.inboxChannel = null;

    try {
      const supabase = getSupabaseClient();
      if (pCh) {
        void pCh.untrack().catch(() => {});
        void supabase.removeChannel(pCh);
      }
      if (iCh) {
        void supabase.removeChannel(iCh);
      }
    } catch {
      // Ignore disconnect errors when uninitialized
    }

    this.presenceMap = {};
    this.friends = [];
    this.listeners.onPresenceChange?.({});
    this.listeners.onFriendsChange?.([]);
    this.listeners.onConnectedChange?.(false);
  }

  public updatePresence(patch: Partial<Omit<OnlineSocialSelfProfile, 'userId'>>): void {
    if (!this.selfProfile) return;
    this.selfProfile = { ...this.selfProfile, ...patch };
    if (!this.presenceSubscribed || !this.presenceChannel) return;

    const sig = this.buildPresenceSignature(this.selfProfile);
    if (sig === this.lastTrackedSignature) return;

    if (this.trackDebounceTimer !== null) clearTimeout(this.trackDebounceTimer);
    this.trackDebounceTimer = setTimeout(() => {
      this.trackDebounceTimer = null;
      this.flushTrackPresence(false);
    }, 250);
  }

  private buildPresenceSignature(p: OnlineSocialSelfProfile): string {
    return `${p.username}|${p.playerUid}|${p.status}|${p.heroId}|${p.heroLevel}|${p.circuitPoints}`;
  }

  private flushTrackPresence(force: boolean): void {
    if (!this.selfProfile || !this.presenceChannel || !this.presenceSubscribed) return;
    const sig = this.buildPresenceSignature(this.selfProfile);
    if (!force && sig === this.lastTrackedSignature) return;
    this.lastTrackedSignature = sig;
    const payload: OnlinePresenceEntry = {
      userId: this.selfProfile.userId,
      playerUid: this.selfProfile.playerUid,
      username: this.selfProfile.username,
      status: this.selfProfile.status,
      heroId: this.selfProfile.heroId,
      heroLevel: this.selfProfile.heroLevel,
      circuitPoints: this.selfProfile.circuitPoints,
      updatedAt: Date.now(),
    };
    void this.presenceChannel.track(payload).catch(() => {});
  }

  private async sendInboxBroadcast(
    targetUserId: string,
    event: 'game_invite' | 'friends_changed',
    payload: unknown
  ): Promise<boolean> {
    if (!targetUserId) return false;
    const supabase = getSupabaseClient();
    const ch = supabase.channel(`sb_inbox:${targetUserId}`);
    try {
      const res = await ch.httpSend(event, payload);
      return Boolean(res?.success);
    } catch {
      return false;
    } finally {
      try {
        await supabase.removeChannel(ch);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  public async sendGameInvite(
    targetUserId: string,
    invite: Omit<
      DirectGameInvite,
      'inviteId' | 'fromUserId' | 'fromPlayerUid' | 'fromUsername' | 'fromHeroId' | 'fromHeroLevel' | 'fromCircuitPoints' | 'createdAt'
    >
  ): Promise<DirectGameInvite | null> {
    if (!this.selfProfile) return null;
    const full: DirectGameInvite = {
      ...invite,
      inviteId: `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      fromUserId: this.selfProfile.userId,
      fromPlayerUid: this.selfProfile.playerUid,
      fromUsername: this.selfProfile.username,
      fromHeroId: this.selfProfile.heroId,
      fromHeroLevel: this.selfProfile.heroLevel,
      fromCircuitPoints: this.selfProfile.circuitPoints,
      createdAt: Date.now(),
    };
    const ok = await this.sendInboxBroadcast(targetUserId, 'game_invite', full);
    if (!ok) {
      this.listeners.onError?.('Không gửi được lời mời trực tiếp. Hãy chia sẻ mã phòng!');
      return null;
    }
    return full;
  }

  public async notifyFriendsChanged(targetUserId: string): Promise<void> {
    await this.sendInboxBroadcast(targetUserId, 'friends_changed', { at: Date.now() });
  }

  public async refreshFriends(force = false): Promise<FriendRecord[]> {
    const now = Date.now();
    if (!force && this.refreshPromise) return this.refreshPromise;
    if (!force && now - this.lastRefreshAt < 1500) return this.friends;
    this.lastRefreshAt = now;
    let task: Promise<FriendRecord[]> | null = null;
    task = (async () => {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.rpc('friends_list_all');
        if (error) {
          this.listeners.onError?.(error.message);
          return this.friends;
        }
        const rows = Array.isArray(data) ? data : [];
        const mapped: FriendRecord[] = rows.map((r: Record<string, unknown>) => ({
          friendshipId: Number(r.friendship_id),
          userId: String(r.user_id),
          playerUid: Number(r.player_uid ?? 0),
          username: String(r.username ?? 'Chiến Binh'),
          bestWave: Number(r.best_wave ?? 1),
          ownedHeroesCount: Number(r.owned_heroes_count ?? 1),
          status: r.status === 'accepted' ? 'accepted' : 'pending',
          direction: r.direction === 'incoming' ? 'incoming' : 'outgoing',
          updatedAt: String(r.updated_at ?? ''),
        }));
        this.friends = mapped;
        this.listeners.onFriendsChange?.(mapped);
        return mapped;
      } catch {
        return this.friends;
      } finally {
        if (this.refreshPromise === task) this.refreshPromise = null;
      }
    })();
    this.refreshPromise = task;
    return task;
  }

  public async searchPlayers(query: string): Promise<PlayerSearchResult[]> {
    const clean = query.trim();
    if (clean.length < 2) return [];
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('friends_search_player', { p_query: clean });
    if (error) throw new Error(error.message);
    const rows = Array.isArray(data) ? data : [];
    return rows.map((r: Record<string, unknown>) => ({
      userId: String(r.user_id),
      playerUid: Number(r.player_uid ?? 0),
      username: String(r.username ?? 'Chiến Binh'),
      bestWave: Number(r.best_wave ?? 1),
      ownedHeroesCount: Number(r.owned_heroes_count ?? 1),
      relation: (r.relation as PlayerSearchResult['relation']) ?? 'none',
    }));
  }

  public async sendFriendRequest(targetQuery: string): Promise<{
    friendshipId: number;
    status: string;
    targetUserId: string;
    targetUsername: string;
    targetPlayerUid: number;
  }> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('friends_send_request', {
      p_target_query: targetQuery.trim(),
    });
    if (error) throw new Error(error.message);
    const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
    if (!row) throw new Error('Không thể gửi lời mời kết bạn.');
    const result = {
      friendshipId: Number(row.friendship_id),
      status: String(row.status),
      targetUserId: String(row.target_user_id),
      targetUsername: String(row.target_username ?? ''),
      targetPlayerUid: Number(row.target_player_uid ?? 0),
    };
    void this.notifyFriendsChanged(result.targetUserId);
    void this.refreshFriends(true);
    return result;
  }

  public async respondFriendRequest(friendshipId: number, accept: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('friends_respond_request', {
      p_friendship_id: friendshipId,
      p_accept: accept,
    });
    if (error) throw new Error(error.message);
    const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
    const otherUserId = row?.other_user_id ? String(row.other_user_id) : '';
    if (otherUserId) void this.notifyFriendsChanged(otherUserId);
    await this.refreshFriends(true);
  }

  public async removeFriend(friendshipId: number, otherUserId?: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc('friends_remove', {
      p_friendship_id: friendshipId,
    });
    if (error) throw new Error(error.message);
    if (otherUserId) void this.notifyFriendsChanged(otherUserId);
    await this.refreshFriends(true);
  }
}

export const onlineSocialClient = new OnlineSocialClient();
