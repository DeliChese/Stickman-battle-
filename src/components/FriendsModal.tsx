import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  Search,
  Swords,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import {
  onlineSocialClient,
  type FriendRecord,
  type OnlineActivityStatus,
  type OnlinePresenceEntry,
  type PlayerSearchResult,
} from '../game/features/onlineSocialClient';
import { useI18n } from '../i18n/I18nProvider';

interface FriendsModalProps {
  open: boolean;
  isCloudSignedIn: boolean;
  myPlayerUid?: number;
  myUsername: string;
  socialConnected: boolean;
  friends: FriendRecord[];
  presenceMap: Record<string, OnlinePresenceEntry>;
  onRefresh: () => Promise<void> | void;
  onInvitePvp: (friendUserId: string) => void;
  onInviteCoop: (friendUserId: string) => void;
  onOpenProfile: () => void;
  onClose: () => void;
}

const STATUS_ORDER: Record<OnlineActivityStatus | 'offline', number> = {
  online: 0,
  in_pvp: 1,
  in_coop: 2,
  in_battle: 3,
  offline: 4,
};

export function FriendsModal({
  open,
  isCloudSignedIn,
  myPlayerUid,
  myUsername,
  socialConnected,
  friends,
  presenceMap,
  onRefresh,
  onInvitePvp,
  onInviteCoop,
  onOpenProfile,
  onClose,
}: FriendsModalProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<'friends' | 'requests'>('friends');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<PlayerSearchResult[]>([]);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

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

  if (!open) return null;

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
      if (found.length === 0) {
        setNotice({ text: t('friends.noResults'), tone: 'err' });
      }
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

  return (
    <div className="friends-overlay" role="dialog" aria-label={t('friends.title')}>
      <div className="friends-card">
        <div className="friends-header">
          <div className="friends-title-wrap">
            <Users size={20} color="#34d399" />
            <div>
              <div className="font-display friends-title">{t('friends.title')}</div>
              <div className="friends-subtitle">
                {isCloudSignedIn ? (
                  <>
                    <span className={`friends-status-dot ${socialConnected ? 'online' : 'offline'}`} />
                    {socialConnected ? t('friends.statusOnline') : t('friends.statusOffline')} · {myUsername}
                    {myPlayerUid ? ` (#${myPlayerUid})` : ''}
                  </>
                ) : (
                  t('friends.cloudRequiredShort')
                )}
              </div>
            </div>
          </div>

          <div className="friends-header-actions">
            {isCloudSignedIn && myPlayerUid && (
              <button type="button" className="util-btn" onClick={handleCopyUid}>
                {copiedUid ? <Check size={13} /> : <Copy size={13} />} #{myPlayerUid}
              </button>
            )}
            {isCloudSignedIn && (
              <button
                type="button"
                className="util-btn"
                title={t('friends.refresh')}
                onClick={() => void onRefresh()}
              >
                <RefreshCw size={14} />
              </button>
            )}
            <button type="button" className="util-btn" onClick={onClose} aria-label={t('common.close')}>
              <X size={15} />
            </button>
          </div>
        </div>

        {!isCloudSignedIn ? (
          <div className="friends-cloud-gate">
            <Users size={38} color="#38bdf8" />
            <div className="font-display" style={{ fontSize: 16 }}>
              {t('friends.cloudRequiredTitle')}
            </div>
            <p>{t('friends.cloudRequiredDesc')}</p>
            <button
              type="button"
              className="friends-primary-btn font-display"
              onClick={() => {
                onClose();
                onOpenProfile();
              }}
            >
              {t('friends.openProfileCta')}
            </button>
          </div>
        ) : (
          <>
            <form className="friends-search-bar" onSubmit={(e) => void handleSearch(e)}>
              <div className="friends-search-input-wrap">
                <Search size={15} color="#94a3b8" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('friends.searchPlaceholder')}
                  maxLength={32}
                />
              </div>
              <button type="submit" className="friends-search-btn font-display" disabled={searching}>
                <UserPlus size={14} /> {t('friends.searchBtn')}
              </button>
            </form>

            {notice && (
              <div className={`friends-notice ${notice.tone}`}>
                <span>{notice.text}</span>
                <button type="button" onClick={() => setNotice(null)}>
                  <X size={12} />
                </button>
              </div>
            )}

            {results.length > 0 && (
              <div className="friends-search-results">
                <div className="friends-section-label">
                  <span>{t('friends.searchResults')}</span>
                  <button type="button" onClick={() => setResults([])}>
                    {t('common.close')}
                  </button>
                </div>
                {results.map((r) => (
                  <div key={r.userId} className="friends-row">
                    <div className="friends-row-main">
                      <div className="friends-row-name">
                        {r.username} <span className="friends-uid">#{r.playerUid}</span>
                      </div>
                      <div className="friends-row-meta">
                        {t('lobby.recordWave', { wave: r.bestWave })} · {r.ownedHeroesCount} tướng
                      </div>
                    </div>
                    <div className="friends-row-actions">
                      {r.relation === 'accepted' ? (
                        <span className="friends-pill ok">{t('friends.alreadyFriends')}</span>
                      ) : r.relation === 'pending_out' ? (
                        <span className="friends-pill">{t('friends.pendingOut')}</span>
                      ) : r.relation === 'pending_in' ? (
                        <button
                          type="button"
                          className="friends-action-btn ok"
                          disabled={busyId === r.userId}
                          onClick={() => void handleSendRequest(`#${r.playerUid}`, r.userId)}
                        >
                          {t('friends.accept')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="friends-action-btn primary"
                          disabled={busyId === r.userId}
                          onClick={() => void handleSendRequest(`#${r.playerUid}`, r.userId)}
                        >
                          <UserPlus size={13} /> {t('friends.addBtn')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="friends-tabs">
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
              </button>
            </div>

            <div className="friends-list-scroll">
              {tab === 'friends' ? (
                acceptedFriends.length === 0 ? (
                  <div className="friends-empty">{t('friends.emptyFriends')}</div>
                ) : (
                  acceptedFriends.map((f) => {
                    const pres = presenceMap[f.userId];
                    const status: OnlineActivityStatus | 'offline' = pres?.status ?? 'offline';
                    const isOnline = Boolean(pres);
                    const heroName = pres ? CHARACTER_DEFINITIONS[pres.heroId]?.name ?? pres.heroId : '';
                    return (
                      <div key={f.friendshipId} className={`friends-row ${isOnline ? 'is-online' : 'is-offline'}`}>
                        <div className="friends-row-main">
                          <div className="friends-row-name">
                            <span className={`friends-status-dot ${status}`} />
                            {f.username} <span className="friends-uid">#{f.playerUid}</span>
                            <span className={`friends-status-tag ${status}`}>{statusLabel(status)}</span>
                          </div>
                          <div className="friends-row-meta">
                            {isOnline && pres
                              ? `${heroName} · Lv.${pres.heroLevel} · ${pres.circuitPoints}đ`
                              : `${t('lobby.recordWave', { wave: f.bestWave })} · ${f.ownedHeroesCount} tướng`}
                          </div>
                        </div>
                        <div className="friends-row-actions">
                          <button
                            type="button"
                            className="friends-action-btn pvp"
                            disabled={!isOnline}
                            onClick={() => onInvitePvp(f.userId)}
                            title={t('friends.invitePvp')}
                          >
                            <Swords size={13} /> {t('friends.invitePvp')}
                          </button>
                          <button
                            type="button"
                            className="friends-action-btn coop"
                            disabled={!isOnline}
                            onClick={() => onInviteCoop(f.userId)}
                            title={t('friends.inviteCoop')}
                          >
                            <Users size={13} /> {t('friends.inviteCoop')}
                          </button>
                          <button
                            type="button"
                            className="friends-action-btn danger"
                            disabled={busyId === f.friendshipId}
                            onClick={() => void handleRemove(f.friendshipId, f.userId)}
                            title={t('friends.remove')}
                            aria-label={t('friends.remove')}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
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
                    <div key={f.friendshipId} className="friends-row">
                      <div className="friends-row-main">
                        <div className="friends-row-name">
                          {f.username} <span className="friends-uid">#{f.playerUid}</span>
                        </div>
                        <div className="friends-row-meta">
                          {t('lobby.recordWave', { wave: f.bestWave })} · {f.ownedHeroesCount} tướng
                        </div>
                      </div>
                      <div className="friends-row-actions">
                        <button
                          type="button"
                          className="friends-action-btn ok"
                          disabled={busyId === f.friendshipId}
                          onClick={() => void handleRespond(f.friendshipId, true)}
                        >
                          <Check size={13} /> {t('friends.accept')}
                        </button>
                        <button
                          type="button"
                          className="friends-action-btn danger"
                          disabled={busyId === f.friendshipId}
                          onClick={() => void handleRespond(f.friendshipId, false)}
                        >
                          <X size={13} /> {t('friends.decline')}
                        </button>
                      </div>
                    </div>
                  ))}
                  {outgoingRequests.length > 0 && (
                    <div className="friends-section-label">{t('friends.outgoing')}</div>
                  )}
                  {outgoingRequests.map((f) => (
                    <div key={f.friendshipId} className="friends-row">
                      <div className="friends-row-main">
                        <div className="friends-row-name">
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
      </div>
    </div>
  );
}
