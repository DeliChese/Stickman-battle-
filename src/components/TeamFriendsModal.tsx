import { memo, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Crown,
  Globe,
  Link2,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Swords,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ARENA_THEMES } from '../game/arena';
import { EXPANSION_MAP_CONFIGS } from '../config/balanceRules';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { CIRCUIT_MAX_POINTS } from '../game/features/heroCircuitGrid';
import type {
  CoopModeId,
  CoopPartyConfig,
  CoopPartyView,
  CoopTransportKind,
} from '../game/features/coopLanTypes';
import type { PvpBanMode, PvpMapSelection, PvpTeamMode } from '../game/features/localPvpTypes';
import { PVP_MAP_OPTIONS } from '../game/features/pvpMaps';
import {
  onlineSocialClient,
  type FriendRecord,
  type OnlineActivityStatus,
  type OnlinePresenceEntry,
  type PlayerSearchResult,
} from '../game/features/onlineSocialClient';
import type { CharacterId } from '../game/types';
import { useI18n } from '../i18n/I18nProvider';
import { buildOnlineShareUrl } from '../utils/publicShareUrl';
import { TierBadge } from './TierBadge';

export type TeamQuickMode = CoopModeId | 'pvp_1v1';

interface TeamFriendsModalProps {
  open: boolean;
  isCloudSignedIn: boolean;
  myPlayerUid?: number;
  myUsername: string;
  myHeroId: CharacterId;
  myHeroLevel: number;
  myCircuitPoints: number;
  myClientId: string;
  socialConnected: boolean;
  coopTransport: CoopTransportKind;
  coopPingMs: number;
  coopParty: CoopPartyView | null;
  coopNotice?: { text: string; tone: 'info' | 'err' | 'ok' } | null;
  coopOnlineRoomId: string | null;
  friends: FriendRecord[];
  presenceMap: Record<string, OnlinePresenceEntry>;
  onRefreshFriends: () => Promise<void> | void;
  onCreateOnlineTeam: () => void;
  onJoinOnlineTeam: (roomId: string) => void;
  onInviteFriendToTeam: (friendUserId: string) => void;
  onInviteFriendToPvp: (
    friendUserId: string,
    opts?: { teamMode?: PvpTeamMode; bestOf?: 1 | 3 | 5; arenaTheme?: PvpMapSelection; maxBans?: PvpBanMode }
  ) => void;
  onUpdateCoopConfig: (config: CoopPartyConfig) => void;
  onToggleCoopReady: (ready: boolean) => void;
  onLaunchCoop: () => void;
  onLaunchPvpWithSettings: (opts: {
    teamMode: PvpTeamMode;
    bestOf: 1 | 3 | 5;
    arenaTheme: PvpMapSelection;
    maxBans: PvpBanMode;
    targetFriendUserId?: string | null;
  }) => void;
  onLeaveTeam: () => void;
  onOpenBattleHub: () => void;
  onOpenProfile: () => void;
  onOpenLanCoopModal: () => void;
  onCloseKeepTeam: () => void;
}

const STATUS_ORDER: Record<OnlineActivityStatus | 'offline', number> = {
  online: 0,
  in_pvp: 1,
  in_coop: 2,
  in_battle: 3,
  offline: 4,
};

const COOP_MODE_OPTIONS: { id: CoopModeId; label: string }[] = [
  { id: 'campaign', label: 'Chiến Dịch (1–5)' },
  { id: 'expansion', label: 'Mở Rộng (6–12)' },
  { id: 'expedition', label: 'Đột Kích (3×10)' },
  { id: 'survival', label: 'Sinh Tồn' },
  { id: 'boss_rush', label: 'Săn Boss' },
];

const INVITE_COOLDOWN_MS = 8000;

interface FriendRowProps {
  friend: FriendRecord;
  presence?: OnlinePresenceEntry;
  statusLabel: string;
  teamFull: boolean;
  teamInvited: boolean;
  pvpInvited: boolean;
  busy: boolean;
  invitedLabel: string;
  inviteTeamTitle: string;
  invitePvpTitle: string;
  removeLabel: string;
  offlineMeta: string;
  onInviteTeam: (userId: string) => void;
  onInvitePvp: (userId: string) => void;
  onRemove: (friendshipId: number, userId: string) => void;
}

const FriendRow = memo(function FriendRow({
  friend,
  presence,
  statusLabel,
  teamFull,
  teamInvited,
  pvpInvited,
  busy,
  invitedLabel,
  inviteTeamTitle,
  invitePvpTitle,
  removeLabel,
  offlineMeta,
  onInviteTeam,
  onInvitePvp,
  onRemove,
}: FriendRowProps) {
  const status: OnlineActivityStatus | 'offline' = presence?.status ?? 'offline';
  const isOnline = Boolean(presence);
  const heroName = presence ? CHARACTER_DEFINITIONS[presence.heroId]?.name ?? presence.heroId : '';
  return (
    <div className={`friends-row ${isOnline ? 'is-online' : 'is-offline'}`} style={{ padding: '8px 10px' }}>
      <div className="friends-row-main">
        <div className="friends-row-name" style={{ fontSize: 12.5 }}>
          <span className={`friends-status-dot ${status}`} />
          {friend.username} <span className="friends-uid">#{friend.playerUid}</span>
          <span className={`friends-status-tag ${status}`}>{statusLabel}</span>
        </div>
        <div className="friends-row-meta">
          {isOnline && presence ? `${heroName} · Lv.${presence.heroLevel}` : offlineMeta}
        </div>
      </div>
      <div className="friends-row-actions">
        <button
          type="button"
          className={`friends-action-btn ok ${teamInvited ? 'is-cooldown' : ''}`}
          disabled={!isOnline || teamFull || teamInvited}
          onClick={() => onInviteTeam(friend.userId)}
          title={inviteTeamTitle}
        >
          {teamInvited ? <Check size={12} /> : <Plus size={12} />} {teamInvited ? invitedLabel : 'Đội'}
        </button>
        <button
          type="button"
          className={`friends-action-btn pvp ${pvpInvited ? 'is-cooldown' : ''}`}
          disabled={!isOnline || pvpInvited}
          onClick={() => onInvitePvp(friend.userId)}
          title={invitePvpTitle}
        >
          {pvpInvited ? <Check size={12} /> : <Swords size={12} />} {pvpInvited ? invitedLabel : 'PvP'}
        </button>
        <button
          type="button"
          className="friends-action-btn danger"
          disabled={busy}
          onClick={() => onRemove(friend.friendshipId, friend.userId)}
          aria-label={removeLabel}
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
});

export function TeamFriendsModal({
  open,
  isCloudSignedIn,
  myPlayerUid,
  myUsername,
  myHeroId,
  myHeroLevel,
  myCircuitPoints,
  myClientId,
  socialConnected,
  coopTransport,
  coopPingMs,
  coopParty,
  coopNotice = null,
  coopOnlineRoomId,
  friends,
  presenceMap,
  onRefreshFriends,
  onCreateOnlineTeam,
  onJoinOnlineTeam,
  onInviteFriendToTeam,
  onInviteFriendToPvp,
  onUpdateCoopConfig,
  onToggleCoopReady,
  onLaunchCoop,
  onLaunchPvpWithSettings,
  onLeaveTeam,
  onOpenBattleHub,
  onOpenProfile,
  onOpenLanCoopModal,
  onCloseKeepTeam,
}: TeamFriendsModalProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<'friends' | 'requests'>('friends');
  const [quickMode, setQuickMode] = useState<TeamQuickMode>('campaign');
  const [pvpArena, setPvpArena] = useState<PvpMapSelection>('random');
  const [pvpBestOf, setPvpBestOf] = useState<1 | 3 | 5>(3);
  const [pvpMaxBans, setPvpMaxBans] = useState<PvpBanMode>(2);
  const [joinCode, setJoinCode] = useState('');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<PlayerSearchResult[]>([]);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [friendFilter, setFriendFilter] = useState('');
  const [onlyOnline, setOnlyOnline] = useState(false);
  const [inviteCooldowns, setInviteCooldowns] = useState<Record<string, number>>({});
  const [cooldownTick, setCooldownTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseKeepTeam();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCloseKeepTeam]);

  useEffect(() => {
    const hasActive = Object.values(inviteCooldowns).some((until) => until > Date.now());
    if (!hasActive) return;
    const timer = window.setTimeout(() => setCooldownTick((c) => c + 1), 1000);
    return () => window.clearTimeout(timer);
  }, [inviteCooldowns, cooldownTick]);

  const markInvited = (key: string) => {
    setInviteCooldowns((prev) => ({ ...prev, [key]: Date.now() + INVITE_COOLDOWN_MS }));
  };

  const isInviteOnCooldown = (key: string) => (inviteCooldowns[key] ?? 0) > Date.now();

  const acceptedFriends = useMemo(() => {
    const list = friends.filter((f) => f.status === 'accepted');
    return list.sort((a, b) => {
      const sa = presenceMap[a.userId]?.status ?? 'offline';
      const sb = presenceMap[b.userId]?.status ?? 'offline';
      const diff = STATUS_ORDER[sa] - STATUS_ORDER[sb];
      if (diff !== 0) return diff;
      return a.username.localeCompare(b.username);
    });
  }, [friends, presenceMap]);

  const filteredFriends = useMemo(() => {
    const q = friendFilter.trim().toLowerCase().replace(/^#/, '');
    return acceptedFriends.filter((f) => {
      if (onlyOnline && !presenceMap[f.userId]) return false;
      if (!q) return true;
      return f.username.toLowerCase().includes(q) || String(f.playerUid).includes(q);
    });
  }, [acceptedFriends, friendFilter, onlyOnline, presenceMap]);

  const incomingRequests = useMemo(
    () => friends.filter((f) => f.status === 'pending' && f.direction === 'incoming'),
    [friends]
  );

  const outgoingRequests = useMemo(
    () => friends.filter((f) => f.status === 'pending' && f.direction === 'outgoing'),
    [friends]
  );

  const onlineCount = useMemo(
    () => acceptedFriends.filter((f) => Boolean(presenceMap[f.userId])).length,
    [acceptedFriends, presenceMap]
  );

  const teammateFriendUserId = useMemo(() => {
    if (!coopParty) return null;
    const isHost = coopParty.host.clientId === myClientId;
    const mate = isHost ? coopParty.guest : coopParty.host;
    if (!mate) return null;
    const matched = acceptedFriends.find(
      (f) => f.username.toLowerCase() === mate.name.toLowerCase()
    );
    return matched?.userId ?? null;
  }, [coopParty, myClientId, acceptedFriends]);

  if (!open) return null;

  const isHost = !coopParty || coopParty.host.clientId === myClientId;
  const meInParty = coopParty
    ? coopParty.host.clientId === myClientId
      ? coopParty.host
      : coopParty.guest?.clientId === myClientId
      ? coopParty.guest
      : null
    : null;
  const mateInParty = coopParty
    ? coopParty.host.clientId === myClientId
      ? coopParty.guest
      : coopParty.host
    : null;
  const bothReady = Boolean(coopParty?.guest && coopParty.host.ready && coopParty.guest.ready);
  const isPvpQuick = quickMode === 'pvp_1v1';
  const myHeroDef = CHARACTER_DEFINITIONS[myHeroId];
  const mateHeroDef = mateInParty ? CHARACTER_DEFINITIONS[mateInParty.heroId] : null;
  const mapOptions =
    coopParty?.config.mode === 'expansion'
      ? EXPANSION_MAP_CONFIGS.map((m) => ({ id: m.id, name: m.name }))
      : ARENA_THEMES.map((th) => ({ id: th.id, name: th.name }));

  const statusLabel = (status: OnlineActivityStatus | 'offline'): string => {
    if (status === 'in_pvp') return t('friends.statusPvp');
    if (status === 'in_coop') return t('friends.statusCoop');
    if (status === 'in_battle') return t('friends.statusBattle');
    if (status === 'online') return t('friends.statusOnline');
    return t('friends.statusOffline');
  };

  const handleCopyUid = () => {
    if (!myPlayerUid) return;
    navigator.clipboard?.writeText(`#${myPlayerUid}`).catch(() => {});
    setCopiedUid(true);
    window.setTimeout(() => setCopiedUid(false), 1600);
  };

  const handleCopyRoom = () => {
    const code = coopOnlineRoomId || coopParty?.id;
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedRoom(true);
    window.setTimeout(() => setCopiedRoom(false), 1600);
  };

  const handleCopyShareLink = () => {
    const code = coopOnlineRoomId || coopParty?.id;
    if (!code) return;
    const shareUrl = buildOnlineShareUrl('coop_online', code);
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedShareLink(true);
    window.setTimeout(() => setCopiedShareLink(false), 1800);
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (clean.length < 2) {
      setNotice({ text: t('friends.searchMinHint'), tone: 'err' });
      return;
    }
    setSearching(true);
    setNotice(null);
    try {
      const found = await onlineSocialClient.searchPlayers(clean);
      setResults(found);
      if (found.length === 0) setNotice({ text: t('friends.noResults'), tone: 'err' });
    } catch (err) {
      setNotice({
        text: err instanceof Error ? err.message : t('friends.searchFailed'),
        tone: 'err',
      });
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (targetQuery: string, keyId: string) => {
    setBusyId(keyId);
    setNotice(null);
    try {
      const res = await onlineSocialClient.sendFriendRequest(targetQuery);
      setNotice({
        text:
          res.status === 'accepted'
            ? t('friends.autoAccepted', { name: res.targetUsername })
            : t('friends.requestSent', { name: res.targetUsername }),
        tone: 'ok',
      });
      setResults((prev) =>
        prev.map((r) =>
          r.userId === res.targetUserId
            ? { ...r, relation: res.status === 'accepted' ? 'accepted' : 'pending_out' }
            : r
        )
      );
    } catch (err) {
      setNotice({
        text: err instanceof Error ? err.message : t('friends.requestFailed'),
        tone: 'err',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRespond = async (friendshipId: number, accept: boolean) => {
    setBusyId(friendshipId);
    setNotice(null);
    try {
      await onlineSocialClient.respondFriendRequest(friendshipId, accept);
      setNotice({
        text: accept ? t('friends.acceptedNotice') : t('friends.declinedNotice'),
        tone: 'ok',
      });
    } catch (err) {
      setNotice({
        text: err instanceof Error ? err.message : t('friends.actionFailed'),
        tone: 'err',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (friendshipId: number, userId: string) => {
    setBusyId(friendshipId);
    setNotice(null);
    try {
      await onlineSocialClient.removeFriend(friendshipId, userId);
      setNotice({ text: t('friends.removedNotice'), tone: 'ok' });
    } catch (err) {
      setNotice({
        text: err instanceof Error ? err.message : t('friends.actionFailed'),
        tone: 'err',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSelectQuickMode = (next: TeamQuickMode) => {
    setQuickMode(next);
    if (next !== 'pvp_1v1' && coopParty && isHost) {
      onUpdateCoopConfig({
        ...coopParty.config,
        mode: next,
        mapId: next === 'expansion' ? 'map6' : 'crimson_moon',
      });
    }
  };

  const handlePrimaryBattleClick = () => {
    if (isPvpQuick) {
      onLaunchPvpWithSettings({
        teamMode: '1v1',
        bestOf: pvpBestOf,
        arenaTheme: pvpArena,
        maxBans: pvpMaxBans,
        targetFriendUserId: teammateFriendUserId,
      });
      return;
    }
    if (coopParty && coopParty.guest) {
      if (isHost && bothReady) {
        onLaunchCoop();
      } else {
        onToggleCoopReady(!(meInParty?.ready ?? false));
      }
      return;
    }
    onCloseKeepTeam();
    onOpenBattleHub();
  };

  const primaryBattleLabel = isPvpQuick
    ? teammateFriendUserId
      ? 'MỜI PVP 1V1 & CHIẾN'
      : 'VÀO PVP 1V1'
    : coopParty?.guest
    ? isHost && bothReady
      ? 'CHIẾN ĐẤU (2/2)'
      : meInParty?.ready
      ? 'CHỜ ĐỒNG ĐỘI SẴN SÀNG...'
      : 'SẴN SÀNG CO-OP'
    : 'CHIẾN ĐẤU';

  return (
    <div className="moba-team-overlay" role="dialog" aria-label={t('team.title')}>
      <div className="moba-team-shell">
        {/* Top Bar */}
        <header className="moba-team-header">
          <div className="moba-team-title-group">
            <Users size={22} color="#34d399" />
            <div>
              <h2 className="font-display moba-team-title">{t('team.title')}</h2>
              <div className="moba-team-subtitle">
                <span className={`friends-status-dot ${socialConnected || coopTransport === 'webrtc' ? 'online' : 'offline'}`} />
                {coopParty ? t('team.persistHint') : t('team.emptyHint')}
                {coopTransport === 'webrtc' && (
                  <span className="moba-net-pill">
                    <Globe size={11} /> P2P{coopPingMs > 0 ? ` · ${coopPingMs}ms` : ''}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="moba-team-header-actions">
            {coopParty && (
              <>
                <button type="button" className="util-btn" onClick={handleCopyRoom}>
                  {copiedRoom ? <Check size={13} /> : <Copy size={13} />} #{coopOnlineRoomId || coopParty.id}
                </button>
                <button
                  type="button"
                  className="util-btn active"
                  title={t('online.shareHint')}
                  onClick={handleCopyShareLink}
                >
                  {copiedShareLink ? <Check size={13} /> : <Link2 size={13} />}
                  {copiedShareLink ? t('online.shareLinkCopied') : t('online.shareLink')}
                </button>
              </>
            )}
            <button type="button" className="util-btn" onClick={onOpenLanCoopModal}>
              LAN Co-op
            </button>
            <button type="button" className="moba-minimize-btn font-display" onClick={onCloseKeepTeam}>
              {t('team.backLobbyKeep')}
            </button>
          </div>
        </header>

        {/* Body: Left = MOBA Team Stage, Right = Friends Sidebar */}
        <div className="moba-team-body">
          {/* LEFT: TEAMMATES & MODE + BATTLE */}
          <section className="moba-team-stage">
            {coopNotice && (
              <div className={`moba-status-banner ${coopNotice.tone}`} role="status">
                <span>{coopNotice.text}</span>
              </div>
            )}
            <div className="moba-slots-grid">
              {/* Slot 1: Me */}
              <div
                className={`moba-member-card self ${meInParty?.ready ? 'is-ready' : ''}`}
                style={{ borderColor: `${myHeroDef.accentHex}88` }}
              >
                <div className="moba-member-top">
                  <span className="moba-role-badge leader">
                    <Crown size={11} /> {isHost ? t('team.leader') : t('team.member')}
                  </span>
                  {coopParty && (
                    <span className={`moba-ready-pill ${meInParty?.ready ? 'ok' : ''}`}>
                      {meInParty?.ready ? '✓ SẴN SÀNG' : 'ĐANG CHỜ'}
                    </span>
                  )}
                </div>
                <div
                  className="moba-member-banner"
                  style={{
                    background: `radial-gradient(circle at 50% 25%, ${myHeroDef.accentHex}44, rgba(9, 13, 24, 0.94) 72%)`,
                  }}
                >
                  <div className="moba-member-hero font-display" style={{ color: myHeroDef.accentHex }}>
                    {myHeroDef.name} <TierBadge tier={myHeroDef.tier} size="xs" />
                  </div>
                  <div className="moba-member-meta">
                    {myHeroDef.roleLabelVi} · Lv.{myHeroLevel} · {myCircuitPoints}/{CIRCUIT_MAX_POINTS}đ
                  </div>
                </div>
                <div className="moba-member-footer">
                  <span className="font-display moba-member-name">{myUsername}</span>
                  {myPlayerUid ? <span className="friends-uid">#{myPlayerUid}</span> : null}
                </div>
              </div>

              {/* Slot 2: Teammate or Empty Invite Slot */}
              {mateInParty && mateHeroDef ? (
                <div
                  className={`moba-member-card mate ${mateInParty.ready ? 'is-ready' : ''}`}
                  style={{ borderColor: `${mateHeroDef.accentHex}88` }}
                >
                  <div className="moba-member-top">
                    <span className="moba-role-badge mate">
                      <Users size={11} /> {t('team.teammate')}
                    </span>
                    <span className={`moba-ready-pill ${mateInParty.ready ? 'ok' : ''}`}>
                      {mateInParty.ready ? '✓ SẴN SÀNG' : 'ĐANG CHỜ'}
                    </span>
                  </div>
                  <div
                    className="moba-member-banner"
                    style={{
                      background: `radial-gradient(circle at 50% 25%, ${mateHeroDef.accentHex}44, rgba(9, 13, 24, 0.94) 72%)`,
                    }}
                  >
                    <div className="moba-member-hero font-display" style={{ color: mateHeroDef.accentHex }}>
                      {mateHeroDef.name} <TierBadge tier={mateHeroDef.tier} size="xs" />
                    </div>
                    <div className="moba-member-meta">
                      {mateHeroDef.roleLabelVi} · Lv.{mateInParty.heroLevel} · {mateInParty.circuitPoints}/{CIRCUIT_MAX_POINTS}đ
                    </div>
                  </div>
                  <div className="moba-member-footer">
                    <span className="font-display moba-member-name">{mateInParty.name}</span>
                    <span className="friends-status-dot online" />
                  </div>
                </div>
              ) : (
                <div className="moba-member-card empty">
                  <div className="moba-empty-plus">
                    <Plus size={28} />
                  </div>
                  <div className="font-display moba-empty-title">{t('team.emptySlotTitle')}</div>
                  <p className="moba-empty-desc">{t('team.emptySlotDesc')}</p>
                  <div className="moba-empty-code-row">
                    {!coopParty && (
                      <button type="button" className="friends-action-btn ok" onClick={onCreateOnlineTeam}>
                        <Globe size={12} /> {t('team.createTeamBtn')}
                      </button>
                    )}
                    <input
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && joinCode.trim()) {
                          onJoinOnlineTeam(joinCode.trim().toUpperCase());
                        }
                      }}
                      placeholder={t('online.roomPlaceholder')}
                      className="moba-code-input font-display"
                    />
                    <button
                      type="button"
                      disabled={!joinCode.trim()}
                      className="friends-action-btn primary"
                      onClick={() => onJoinOnlineTeam(joinCode.trim().toUpperCase())}
                    >
                      {t('coop.join')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mode Strip inside MOBA Team UI */}
            <div className="moba-mode-box">
              <div className="moba-mode-label font-display">{t('team.selectMode')}</div>
              <div className="moba-mode-pills">
                {COOP_MODE_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`moba-mode-pill ${quickMode === m.id ? 'active' : ''}`}
                    onClick={() => handleSelectQuickMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
                <button
                  type="button"
                  className={`moba-mode-pill pvp ${quickMode === 'pvp_1v1' ? 'active' : ''}`}
                  onClick={() => handleSelectQuickMode('pvp_1v1')}
                >
                  <Swords size={12} /> PvP 1v1 Solo
                </button>
              </div>

              {isPvpQuick ? (
                <div className="moba-subconfig">
                  <label>
                    Map
                    <select
                      value={pvpArena}
                      onChange={(e) => setPvpArena(e.target.value as PvpMapSelection)}
                    >
                      {PVP_MAP_OPTIONS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.isRandom ? '🎲 Ngẫu nhiên (12 Map)' : `${m.label} · ${m.name}`}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Thể thức
                    <select
                      value={pvpBestOf}
                      onChange={(e) => setPvpBestOf(Number(e.target.value) as 1 | 3 | 5)}
                    >
                      <option value={1}>BO1</option>
                      <option value={3}>BO3</option>
                      <option value={5}>BO5</option>
                    </select>
                  </label>
                  <label>
                    Cấm tướng
                    <select
                      value={pvpMaxBans}
                      onChange={(e) => setPvpMaxBans(Number(e.target.value) as PvpBanMode)}
                    >
                      <option value={2}>Cấm 2 tướng (1/bên)</option>
                      <option value={0}>Không cấm</option>
                    </select>
                  </label>
                </div>
              ) : coopParty ? (
                <div className="moba-subconfig">
                  <label>
                    Bản đồ
                    <select
                      disabled={!isHost}
                      value={coopParty.config.mapId}
                      onChange={(e) => onUpdateCoopConfig({ ...coopParty.config, mapId: e.target.value })}
                    >
                      {mapOptions.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Ải / Màn
                    <input
                      type="number"
                      min={1}
                      max={20}
                      disabled={!isHost}
                      value={coopParty.config.stage}
                      onChange={(e) =>
                        onUpdateCoopConfig({
                          ...coopParty.config,
                          stage: Math.max(1, Math.min(20, Math.floor(Number(e.target.value) || 1))),
                        })
                      }
                    />
                  </label>
                  <label>
                    Độ khó
                    <select
                      disabled={!isHost}
                      value={coopParty.config.difficulty}
                      onChange={(e) =>
                        onUpdateCoopConfig({
                          ...coopParty.config,
                          difficulty: e.target.value === 'HARDCORE' ? 'HARDCORE' : 'NORMAL',
                        })
                      }
                    >
                      <option value="NORMAL">Thường</option>
                      <option value="HARDCORE">HARDCORE</option>
                    </select>
                  </label>
                </div>
              ) : null}
            </div>

            {/* Bottom CTA Bar right inside Team UI */}
            <div className="moba-team-cta-bar">
              {coopParty && (
                <button type="button" className="moba-leave-btn" onClick={onLeaveTeam}>
                  <LogOut size={14} /> {t('team.leaveBtn')}
                </button>
              )}
              {!isPvpQuick && coopParty && (
                <button
                  type="button"
                  className={`moba-ready-btn ${meInParty?.ready ? 'is-ready' : ''}`}
                  onClick={() => onToggleCoopReady(!(meInParty?.ready ?? false))}
                >
                  <ShieldCheck size={15} /> {meInParty?.ready ? 'Hủy Sẵn sàng' : 'Sẵn sàng'}
                </button>
              )}
              <button
                type="button"
                className={`moba-battle-btn font-display ${isPvpQuick ? 'is-pvp' : ''}`}
                disabled={!isPvpQuick && Boolean(coopParty?.guest) && isHost && meInParty?.ready && !bothReady}
                onClick={handlePrimaryBattleClick}
              >
                <Play size={18} fill="currentColor" /> {primaryBattleLabel}
              </button>
            </div>
          </section>

          {/* RIGHT: FRIENDS LIST / REQUESTS / SEARCH */}
          <aside className="moba-friends-sidebar">
            <div className="moba-sidebar-head">
              <span className="font-display moba-sidebar-title">
                {t('friends.nav')} ({onlineCount}/{acceptedFriends.length})
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                {isCloudSignedIn && myPlayerUid && (
                  <button type="button" className="util-btn" onClick={handleCopyUid} title="Copy UID">
                    {copiedUid ? <Check size={12} /> : <Copy size={12} />} #{myPlayerUid}
                  </button>
                )}
                {isCloudSignedIn && (
                  <button
                    type="button"
                    className="util-btn"
                    onClick={() => void onRefreshFriends()}
                    title={t('friends.refresh')}
                  >
                    <RefreshCw size={12} />
                  </button>
                )}
              </div>
            </div>

            {!isCloudSignedIn ? (
              <div className="friends-cloud-gate">
                <Users size={34} color="#38bdf8" />
                <div className="font-display" style={{ fontSize: 15 }}>
                  {t('friends.cloudRequiredTitle')}
                </div>
                <p>{t('friends.cloudRequiredDesc')}</p>
                <button
                  type="button"
                  className="friends-primary-btn font-display"
                  onClick={() => {
                    onCloseKeepTeam();
                    onOpenProfile();
                  }}
                >
                  {t('friends.openProfileCta')}
                </button>
              </div>
            ) : (
              <>
                <form className="friends-search-bar" style={{ padding: '10px 12px' }} onSubmit={(e) => void handleSearch(e)}>
                  <div className="friends-search-input-wrap">
                    <Search size={14} color="#94a3b8" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('friends.searchPlaceholder')}
                      maxLength={32}
                    />
                  </div>
                  <button type="submit" className="friends-search-btn font-display" disabled={searching}>
                    <UserPlus size={13} />
                  </button>
                </form>

                {notice && (
                  <div className={`friends-notice ${notice.tone}`} style={{ margin: '0 12px 6px' }}>
                    <span>{notice.text}</span>
                    <button type="button" onClick={() => setNotice(null)}>
                      <X size={12} />
                    </button>
                  </div>
                )}

                {results.length > 0 && (
                  <div className="friends-search-results" style={{ margin: '0 12px 8px' }}>
                    <div className="friends-section-label">
                      <span>{t('friends.searchResults')}</span>
                      <button type="button" onClick={() => setResults([])}>
                        {t('common.close')}
                      </button>
                    </div>
                    {results.map((r) => (
                      <div key={r.userId} className="friends-row" style={{ padding: '7px 9px' }}>
                        <div className="friends-row-main">
                          <div className="friends-row-name" style={{ fontSize: 12 }}>
                            {r.username} <span className="friends-uid">#{r.playerUid}</span>
                          </div>
                        </div>
                        <div className="friends-row-actions">
                          {r.relation === 'accepted' ? (
                            <span className="friends-pill ok">{t('friends.alreadyFriends')}</span>
                          ) : r.relation === 'pending_out' ? (
                            <span className="friends-pill">{t('friends.pendingOut')}</span>
                          ) : (
                            <button
                              type="button"
                              className="friends-action-btn primary"
                              disabled={busyId === r.userId}
                              onClick={() => void handleSendRequest(`#${r.playerUid}`, r.userId)}
                            >
                              <UserPlus size={12} /> {r.relation === 'pending_in' ? t('friends.accept') : t('friends.addBtn')}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="friends-tabs" style={{ padding: '4px 12px 8px' }}>
                  <button
                    type="button"
                    className={tab === 'friends' ? 'active' : ''}
                    onClick={() => setTab('friends')}
                  >
                    {t('friends.tabFriends', { online: onlineCount, total: acceptedFriends.length })}
                  </button>
                  <button
                    type="button"
                    className={tab === 'requests' ? 'active' : ''}
                    onClick={() => setTab('requests')}
                  >
                    {t('friends.tabRequests', { count: incomingRequests.length + outgoingRequests.length })}
                    {incomingRequests.length > 0 && (
                      <span className="moba-req-pulse" aria-hidden="true">{incomingRequests.length}</span>
                    )}
                  </button>
                </div>

                {tab === 'friends' && acceptedFriends.length > 0 && (
                  <div className="moba-friend-filter-row">
                    <input
                      type="text"
                      className="moba-friend-filter-input"
                      value={friendFilter}
                      onChange={(e) => setFriendFilter(e.target.value)}
                      placeholder={t('team.filterFriendsPlaceholder')}
                      maxLength={24}
                    />
                    <button
                      type="button"
                      className={`moba-online-toggle ${onlyOnline ? 'active' : ''}`}
                      onClick={() => setOnlyOnline((prev) => !prev)}
                    >
                      <span className="friends-status-dot online" />
                      {t('team.onlyOnline')}
                    </button>
                  </div>
                )}

                <div className="friends-list-scroll" style={{ padding: '2px 12px 12px' }}>
                  {tab === 'friends' ? (
                    acceptedFriends.length === 0 ? (
                      <div className="friends-empty">{t('friends.emptyFriends')}</div>
                    ) : filteredFriends.length === 0 ? (
                      <div className="friends-empty">
                        {onlyOnline && !friendFilter.trim() ? t('team.noOnlineFriends') : t('team.noMatchFriends')}
                      </div>
                    ) : (
                      filteredFriends.map((f) => {
                        const pres = presenceMap[f.userId];
                        const status: OnlineActivityStatus | 'offline' = pres?.status ?? 'offline';
                        const teamKey = `team:${f.userId}`;
                        const pvpKey = `pvp:${f.userId}`;
                        return (
                          <FriendRow
                            key={f.friendshipId}
                            friend={f}
                            presence={pres}
                            statusLabel={statusLabel(status)}
                            teamFull={Boolean(coopParty?.guest)}
                            teamInvited={isInviteOnCooldown(teamKey)}
                            pvpInvited={isInviteOnCooldown(pvpKey)}
                            busy={busyId === f.friendshipId}
                            invitedLabel={t('team.invitedBtn')}
                            inviteTeamTitle={t('team.inviteTeam')}
                            invitePvpTitle={t('friends.invitePvp')}
                            removeLabel={t('friends.remove')}
                            offlineMeta={t('lobby.recordWave', { wave: f.bestWave })}
                            onInviteTeam={(uid) => {
                              markInvited(teamKey);
                              onInviteFriendToTeam(uid);
                            }}
                            onInvitePvp={(uid) => {
                              markInvited(pvpKey);
                              onInviteFriendToPvp(uid, {
                                teamMode: '1v1',
                                bestOf: pvpBestOf,
                                arenaTheme: pvpArena,
                                maxBans: pvpMaxBans,
                              });
                            }}
                            onRemove={(fid, uid) => void handleRemove(fid, uid)}
                          />
                        );
                      })
                    )
                  ) : incomingRequests.length === 0 && outgoingRequests.length === 0 ? (
                    <div className="friends-empty">{t('friends.emptyRequests')}</div>
                  ) : (
                    <>
                      {incomingRequests.length > 0 && (
                        <div className="friends-section-label">{t('friends.incoming')}</div>
                      )}
                      {incomingRequests.map((f) => (
                        <div key={f.friendshipId} className="friends-row" style={{ padding: '8px 10px' }}>
                          <div className="friends-row-main">
                            <div className="friends-row-name" style={{ fontSize: 12.5 }}>
                              {f.username} <span className="friends-uid">#{f.playerUid}</span>
                            </div>
                          </div>
                          <div className="friends-row-actions">
                            <button
                              type="button"
                              className="friends-action-btn ok"
                              disabled={busyId === f.friendshipId}
                              onClick={() => void handleRespond(f.friendshipId, true)}
                            >
                              <Check size={12} />
                            </button>
                            <button
                              type="button"
                              className="friends-action-btn danger"
                              disabled={busyId === f.friendshipId}
                              onClick={() => void handleRespond(f.friendshipId, false)}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                      {outgoingRequests.length > 0 && (
                        <div className="friends-section-label">{t('friends.outgoing')}</div>
                      )}
                      {outgoingRequests.map((f) => (
                        <div key={f.friendshipId} className="friends-row" style={{ padding: '8px 10px' }}>
                          <div className="friends-row-main">
                            <div className="friends-row-name" style={{ fontSize: 12.5 }}>
                              {f.username} <span className="friends-uid">#{f.playerUid}</span>
                            </div>
                            <div className="friends-row-meta">{t('friends.pendingOut')}</div>
                          </div>
                          <div className="friends-row-actions">
                            <button
                              type="button"
                              className="friends-action-btn"
                              disabled={busyId === f.friendshipId}
                              onClick={() => void handleRemove(f.friendshipId, f.userId)}
                            >
                              {t('common.cancel')}
                            </button>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
