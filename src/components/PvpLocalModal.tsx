import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { TierBadge } from './TierBadge';
import { publicUrl } from '../utils/publicUrl';
import { buildOnlineShareUrl, stripInviteParamsFromUrl } from '../utils/publicShareUrl';
import {
  Ban,
  Check,
  Copy,
  Globe,
  HelpCircle,
  Lock,
  Radio,
  RefreshCw,
  Shield,
  Shuffle,
  Star,
  Swords,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  CHARACTER_DEFINITIONS,
  CHARACTER_LIST,
  HERO_ROLE_FILTERS,
  MAX_DIFFICULTY_STARS,
} from '../game/classes';
import { computeHeroStatsWithLoadout } from '../game/features/gearEngine';
import type { PvpBanMode, PvpLoadout, PvpMapSelection } from '../game/features/localPvpTypes';
import { PVP_MAP_OPTIONS } from '../game/features/pvpMaps';
import { localPvpClient } from '../game/features/localPvpClient';
import {
  PvpNetworkInfo,
  PvpRoomView,
  PvpTransportKind,
} from '../game/features/localPvpTypes';
import { ArenaThemeId, CharacterId, HeroRole } from '../game/types';
import { HudGearStrip } from './MatchGearInspector';
import { useHeroPortraits } from '../hooks/useHeroPortraits';

interface PvpLocalModalProps {
  open: boolean;
  room: PvpRoomView | null;
  transport: PvpTransportKind;
  pingMs: number;
  errorMsg: string | null;
  defaultHeroId: CharacterId;
  defaultArenaTheme: ArenaThemeId;
  initialJoinRoomId?: string;
  initialOnlineRoomId?: string;
  defaultOnlineMode?: boolean;
  onlineFriends?: Array<{ userId: string; username: string; playerUid: number; status: string }>;
  onInviteFriend?: (userId: string) => void;
  ownedHeroIds?: CharacterId[];
  getLoadoutForHero: (heroId: CharacterId) => PvpLoadout | null;
  onClearError: () => void;
  onClose: () => void;
}

const NAME_STORAGE_KEY = 'stickman_pvp_player_name_v1';

function RevealPortrait({ heroId, portrait }: { heroId: CharacterId; portrait?: string }) {
  const hero = CHARACTER_DEFINITIONS[heroId];
  const noStaticPortrait =
    heroId === 'centone' || heroId === 'boeshoko' ||
    heroId === 'moutte' || heroId === 'kohano' || heroId === 'enader' || heroId === 'takiiro' ||
    heroId === 'pilera' || heroId === 'mscapetank' || heroId === 'lortencha' ||
    heroId === 'ruanguang' || heroId === 'onukatome' || heroId === 'shurunji' || heroId === 'mogolle';
  const src = portrait ?? (noStaticPortrait ? undefined : publicUrl(`assets/pvp-portraits/${heroId}.png`));
  return (
    <div className="pvp-portrait" style={{ color: hero.accentHex }}>
      {src ? <img src={src} alt={hero.name} /> : <User size={48} aria-hidden="true" />}
    </div>
  );
}

function loadSavedPlayerName(): string {
  try {
    const saved = localStorage.getItem(NAME_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim().slice(0, 16);
  } catch {
    // ignore
  }
  return `ChiếnBinh${Math.floor(10 + Math.random() * 89)}`;
}

export function PvpLocalModal({
  open,
  room,
  transport,
  pingMs,
  errorMsg,
  defaultHeroId,
  defaultArenaTheme,
  initialJoinRoomId,
  initialOnlineRoomId,
  defaultOnlineMode = false,
  onlineFriends = [],
  onInviteFriend,
  ownedHeroIds,
  getLoadoutForHero,
  onClearError,
  onClose,
}: PvpLocalModalProps) {
  const { t } = useI18n();
  const ownedSet = useMemo(() => new Set<CharacterId>(ownedHeroIds ?? []), [ownedHeroIds]);
  const enforceOwnership = ownedHeroIds !== undefined && ownedHeroIds.length > 0;
  const [playerName, setPlayerName] = useState<string>(() => loadSavedPlayerName());
  const [netMode, setNetMode] = useState<'online' | 'lan'>(() =>
    initialOnlineRoomId || defaultOnlineMode || !initialJoinRoomId ? 'online' : 'lan'
  );
  const autoJoinedCodeRef = useRef<string>('');
  const [joinCode, setJoinCode] = useState<string>(initialOnlineRoomId || initialJoinRoomId || '');
  const [selectedArena, setSelectedArena] = useState<PvpMapSelection>(defaultArenaTheme);
  const [bestOf, setBestOf] = useState<1 | 3 | 5>(3);
  const [maxBans, setMaxBans] = useState<PvpBanMode>(2);
  const [networkInfo, setNetworkInfo] = useState<PvpNetworkInfo | null>(null);
  const [joiningOnlineCode, setJoiningOnlineCode] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Mini-LoL Draft local state
  const [roleFilter, setRoleFilter] = useState<'all' | HeroRole>('all');
  const [draftHeroId, setDraftHeroId] = useState<CharacterId>(defaultHeroId);
  const [banCandidateId, setBanCandidateId] = useState<CharacterId | null>(null);

  const bannedHeroes = useMemo(
    () => new Set<CharacterId>(room?.bannedHeroes ?? []),
    [room?.bannedHeroes]
  );

  // Safe pickable pool: owned playable unbanned heroes; if all owned heroes were banned,
  // unlock a free-trial fallback pool so the player is never softlocked.
  const trialFallbackIds = useMemo(
    () => new Set<CharacterId>(['kazetsu', 'ronin', 'denrai', 'alkone']),
    []
  );
  const ownedPlayableUnbanned = useMemo(
    () =>
      CHARACTER_LIST.filter(
        (c) => c.playable && !bannedHeroes.has(c.id) && (!enforceOwnership || ownedSet.has(c.id))
      ),
    [bannedHeroes, enforceOwnership, ownedSet]
  );
  const usingTrialFallback = enforceOwnership && ownedPlayableUnbanned.length === 0;
  const safePickPool = useMemo(() => {
    if (!usingTrialFallback) return ownedPlayableUnbanned;
    const trial = CHARACTER_LIST.filter(
      (c) => c.playable && !bannedHeroes.has(c.id) && trialFallbackIds.has(c.id)
    );
    return trial.length > 0
      ? trial
      : CHARACTER_LIST.filter((c) => c.playable && !bannedHeroes.has(c.id));
  }, [usingTrialFallback, ownedPlayableUnbanned, bannedHeroes, trialFallbackIds]);

  const safePickSet = useMemo(
    () => new Set<CharacterId>(safePickPool.map((c) => c.id)),
    [safePickPool]
  );

  const roomId = room?.roomId;
  const roomPhase = room?.phase;
  const roomDraftStage = room?.draftStage;
  const roomMeLocked = Boolean(room?.me?.locked);

  // Reset ban candidate whenever entering a new draft or switching into ban stage
  useEffect(() => {
    if (!roomId || roomPhase !== 'draft' || roomDraftStage === 'ban') {
      setBanCandidateId(null);
    }
  }, [roomId, roomPhase, roomDraftStage]);

  // Auto-fallback invalid (unowned or banned) picks when entering pick stage and sync to client
  useEffect(() => {
    if (!roomId || roomPhase !== 'draft' || roomDraftStage === 'ban' || roomMeLocked) return;
    if (safePickPool.length === 0) return;
    if (!safePickSet.has(draftHeroId)) {
      const fallbackHero = safePickPool[0].id;
      setDraftHeroId(fallbackHero);
      localPvpClient.selectDraftHero(fallbackHero, getLoadoutForHero(fallbackHero), null);
    }
  }, [roomId, roomPhase, roomDraftStage, roomMeLocked, safePickPool, safePickSet, draftHeroId, getLoadoutForHero]);

  useEffect(() => {
    if (initialOnlineRoomId) {
      setNetMode('online');
      setJoinCode(initialOnlineRoomId.toUpperCase());
    } else if (initialJoinRoomId) {
      setNetMode('lan');
      setJoinCode(initialJoinRoomId.toUpperCase());
    }
  }, [initialJoinRoomId, initialOnlineRoomId]);

  // Auto-join once when opened from a shared cross-network PvP link (?pvp_online=CODE).
  useEffect(() => {
    const cleanCode = (initialOnlineRoomId ?? '').trim().toUpperCase();
    if (!open || !cleanCode || room || autoJoinedCodeRef.current === cleanCode) return;
    autoJoinedCodeRef.current = cleanCode;
    stripInviteParamsFromUrl();
    const cleanName = playerName.trim() || 'Player 2';
    localPvpClient.joinOnlineRoom(
      cleanCode,
      cleanName,
      defaultHeroId,
      getLoadoutForHero(defaultHeroId),
      null
    );
  }, [open, initialOnlineRoomId, room, playerName, defaultHeroId, getLoadoutForHero]);

  useEffect(() => {
    if (transport === 'webrtc') setNetMode('online');
  }, [transport]);

  useEffect(() => {
    const incomingHero = room?.me?.heroId;
    if (!incomingHero) return;
    if (room?.phase === 'draft' && room.draftStage !== 'ban' && !safePickSet.has(incomingHero)) {
      return;
    }
    setDraftHeroId(incomingHero);
  }, [room?.me?.heroId, room?.phase, room?.draftStage, safePickSet]);

  useEffect(() => {
    if (room || errorMsg) {
      setJoiningOnlineCode(null);
    }
  }, [room, errorMsg]);

  useEffect(() => {
    if (!open || netMode !== 'lan') return;
    let alive = true;
    let misses = 0;
    let timer: number | undefined;
    const poll = async () => {
      const info = await localPvpClient.fetchNetworkInfo();
      if (!alive) return;
      if (info) {
        misses = 0;
        setNetworkInfo(info);
      } else {
        misses++;
        if (misses >= 2 && timer !== undefined) {
          window.clearInterval(timer);
          timer = undefined;
        }
      }
    };
    void poll();
    timer = window.setInterval(poll, 3200);
    return () => {
      alive = false;
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [open, netMode, room?.roomId]);

  const playableHeroes = useMemo(
    () =>
      CHARACTER_LIST.filter(
        (c) => c.playable && (roleFilter === 'all' || c.role === roleFilter || c.secondaryRoles?.includes(roleFilter))
      ),
    [roleFilter]
  );

  const selectedDef = CHARACTER_DEFINITIONS[draftHeroId];
  const portraitIds = useMemo(() => {
    if (!open || (room?.phase !== 'draft' && room?.phase !== 'reveal')) return [];
    // Prepare portraits during draft even when the opposing pick is still hidden.
    return ['moutte', 'kohano', 'enader', 'takiiro', 'centone', 'boeshoko', 'pilera', 'mscapetank', 'lortencha', 'ruanguang', 'onukatome', 'shurunji', 'mogolle'] as const;
  }, [open, room?.phase]);
  const portraits = useHeroPortraits(portraitIds);

  const lanUrl = useMemo(() => {
    if (!room?.roomId) return '';
    if (transport === 'webrtc') {
      return buildOnlineShareUrl('pvp_online', room.roomId);
    }
    const ip = networkInfo?.lanIps?.[0];
    const port = networkInfo?.port || Number(window.location.port) || 47200;
    return buildOnlineShareUrl('room', room.roomId, { lanIp: ip, lanPort: port });
  }, [networkInfo, room?.roomId, transport]);

  if (!open) return null;

  const saveName = (next: string) => {
    const trimmed = next.slice(0, 16);
    setPlayerName(trimmed);
    try {
      localStorage.setItem(NAME_STORAGE_KEY, trimmed);
    } catch {
      // ignore
    }
  };

  const copyText = (text: string, kind: 'id' | 'link') => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    if (kind === 'id') {
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1600);
    } else {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1600);
    }
  };

  const isBanStage = room?.phase === 'draft' && room.draftStage === 'ban';
  const myBanLocked = Boolean(room?.me?.banLocked);
  const activeMaxBans: PvpBanMode = room?.maxBans ?? maxBans;
  const previewHeroId = isBanStage && banCandidateId ? banCandidateId : draftHeroId;
  const previewDef = CHARACTER_DEFINITIONS[previewHeroId] ?? selectedDef;
  const previewLoadout = getLoadoutForHero(previewHeroId);
  const previewStats = computeHeroStatsWithLoadout(previewHeroId, previewLoadout, previewLoadout?.heroLevel);

  const isHeroSelectableForPick = (heroId: CharacterId) => safePickSet.has(heroId);

  const handleCreateRoom = () => {
    onClearError();
    const cleanName = playerName.trim() || 'Player 1';
    if (netMode === 'online') {
      localPvpClient.createOnlineRoom(
        cleanName,
        defaultHeroId,
        selectedArena,
        bestOf,
        getLoadoutForHero(defaultHeroId),
        '1v1',
        null,
        undefined,
        maxBans
      );
      return;
    }
    localPvpClient.createRoom(
      cleanName,
      defaultHeroId,
      selectedArena,
      bestOf,
      getLoadoutForHero(defaultHeroId),
      '1v1',
      null,
      maxBans
    );
  };

  const handleJoinRoom = (overrideCode?: string) => {
    onClearError();
    const target = (overrideCode ?? joinCode).trim().toUpperCase();
    const cleanName = playerName.trim() || 'Player 2';
    if (netMode === 'online' && !overrideCode) {
      if (!target || joiningOnlineCode === target) return;
      setJoiningOnlineCode(target);
      localPvpClient.joinOnlineRoom(
        target,
        cleanName,
        defaultHeroId,
        getLoadoutForHero(defaultHeroId),
        null
      );
      return;
    }
    localPvpClient.joinRoom(
      target,
      cleanName,
      defaultHeroId,
      getLoadoutForHero(defaultHeroId),
      null
    );
  };

  const handlePickHero = (heroId: CharacterId) => {
    if (isBanStage) {
      if (myBanLocked) return;
      setBanCandidateId(heroId);
      return;
    }
    if (room?.me?.locked) return;
    if (!isHeroSelectableForPick(heroId)) return;
    setDraftHeroId(heroId);
    localPvpClient.selectDraftHero(heroId, getLoadoutForHero(heroId), null);
  };

  const handleRandomHero = () => {
    if (isBanStage) {
      if (myBanLocked) return;
      const pool = CHARACTER_LIST.filter((c) => c.playable);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) setBanCandidateId(pick.id);
      return;
    }
    if (room?.me?.locked) return;
    const pick = safePickPool[Math.floor(Math.random() * safePickPool.length)];
    if (pick) handlePickHero(pick.id);
  };

  const handleLockBan = (heroId: CharacterId | null) => {
    if (!room || !isBanStage || myBanLocked) return;
    localPvpClient.lockBanHero(heroId);
  };

  const handleLockIn = () => {
    if (!room || room.me?.locked) return;
    if (isBanStage) {
      handleLockBan(banCandidateId);
      return;
    }
    if (!isHeroSelectableForPick(draftHeroId)) return;
    localPvpClient.lockDraftHero(draftHeroId, getLoadoutForHero(draftHeroId), null);
  };

  const handleLeaveOrClose = () => {
    if (room) {
      localPvpClient.leaveRoom();
    }
    onClose();
  };

  const transportBadge =
    transport === 'webrtc' ? (
      <span className="pvp-net-badge webrtc font-display">
        <Globe size={12} /> {t('online.badge')}{pingMs > 0 ? ` • ${pingMs}ms` : ''}
      </span>
    ) : transport === 'ws' ? (
      <span className="pvp-net-badge ok font-display">
        <Wifi size={12} /> LAN REALTIME • {pingMs}ms
      </span>
    ) : transport === 'broadcast' ? (
      <span className="pvp-net-badge local font-display">
        <Radio size={12} /> LOCAL 2-TAB • 1ms
      </span>
    ) : (
      <span className="pvp-net-badge off font-display">
        <WifiOff size={12} /> ĐANG KẾT NỐI...
      </span>
    );

  // ==================== STAGE 3: DRAMATIC VS REVEAL ====================
  if (room && room.phase === 'reveal' && room.me && room.opponent && room.opponent.heroId) {
    const myHero = CHARACTER_DEFINITIONS[room.me.heroId];
    const oppHero = CHARACTER_DEFINITIONS[room.opponent.heroId];
    return (
      <div className="pvp-overlay">
        <div className="pvp-reveal-stage">
          <div className="pvp-reveal-top font-display">
            PHÒNG {room.roomId} · PVP 1V1 · LỘ DIỆN ĐỐI THỦ
          </div>
          <div className="pvp-reveal-cards">
            <div
              className="pvp-reveal-card blue"
              style={{
                borderColor: myHero.accentHex,
                boxShadow: `0 0 40px ${myHero.accentHex}55`,
              }}
            >
              <div className="pvp-reveal-side font-display">BẠN • {room.mySlot.toUpperCase()}</div>
              <div className="pvp-reveal-player font-display">{room.me.name}</div>
              <RevealPortrait heroId={myHero.id} portrait={portraits.get(myHero.id)} />
              <div className="pvp-reveal-hero font-display" style={{ color: myHero.accentHex }}>
                {myHero.name} <TierBadge tier={myHero.tier} size="xs" />
              </div>
              <div className="pvp-reveal-sub">{myHero.titleVi} • {myHero.roleLabelVi}</div>
            </div>

            <div className="pvp-reveal-vs font-display">VS</div>

            <div
              className="pvp-reveal-card red"
              style={{
                borderColor: oppHero.accentHex,
                boxShadow: `0 0 40px ${oppHero.accentHex}55`,
              }}
            >
              <div className="pvp-reveal-side font-display">
                ĐỐI THỦ • {room.mySlot === 'p1' ? 'P2' : 'P1'}
              </div>
              <div className="pvp-reveal-player font-display">{room.opponent.name}</div>
              <RevealPortrait heroId={oppHero.id} portrait={portraits.get(oppHero.id)} />
              <div className="pvp-reveal-hero font-display" style={{ color: oppHero.accentHex }}>
                {oppHero.name} <TierBadge tier={oppHero.tier} size="xs" />
              </div>
              <div className="pvp-reveal-sub">{oppHero.titleVi} • {oppHero.roleLabelVi}</div>
            </div>
          </div>
          <div className="pvp-reveal-loader">
            <div className="pvp-reveal-loader-bar" />
          </div>
        </div>
      </div>
    );
  }

  // ==================== STAGE 2: MINI-LOL FAST BLIND PICK DRAFT ====================
  if (room && room.phase === 'draft' && room.me) {
    const myLocked = room.me.locked;
    const oppLocked = Boolean(room.opponent?.locked);
    const urgentTimer = room.draftSecondsLeft <= 7;

    return (
      <div className="pvp-overlay">
        <div className="pvp-draft-shell">
          {/* Mini-LoL Top Bar with Dedicated Ban Zone + Slanted Countdown Timer */}
          <div className="pvp-draft-topbar">
            <div className="pvp-draft-meta">
              <span className="pvp-room-chip font-display">PHÒNG #{room.roomId}</span>
              <span className="pvp-bo-chip font-display">
                1V1 • BO{room.bestOf} • {isBanStage ? 'CẤM TƯỚNG' : 'CHỌN ẨN'}
              </span>
              {transportBadge}
            </div>

            {activeMaxBans > 0 && (
              <div className="pvp-ban-zone" aria-label={t('pvp.banZoneTitle')}>
                <span className="pvp-ban-zone-label font-display">
                  <Ban size={12} /> {t('pvp.banZoneShort', { count: room.bannedHeroes?.length ?? 0, max: activeMaxBans })}
                </span>
                {[0, 1].map((slotIdx) => {
                  const bannedId = room.bannedHeroes?.[slotIdx];
                  const def = bannedId ? CHARACTER_DEFINITIONS[bannedId] : null;
                  return (
                    <div key={slotIdx} className={`pvp-ban-slot ${def ? 'filled' : 'empty'}`}>
                      {def ? (
                        <>
                          <span className="pvp-ban-dot" style={{ background: def.accentHex }} />
                          <span className="pvp-ban-name font-display">{def.name}</span>
                          <Lock size={11} className="pvp-ban-lock-icon" />
                        </>
                      ) : (
                        <>
                          <Lock size={11} />
                          <span className="pvp-ban-empty-txt">{t('pvp.banEmpty')}</span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className={`pvp-draft-timer font-display ${urgentTimer ? 'urgent' : ''} ${isBanStage ? 'ban-phase' : ''}`}>
              <span className="pvp-draft-timer-label">
                {isBanStage ? 'KHÓA / CẤM TƯỚNG' : 'CHỌN TƯỚNG NHANH'}
              </span>
              <span className="pvp-draft-timer-num">{room.draftSecondsLeft}s</span>
            </div>

            <button className="util-btn" onClick={handleLeaveOrClose}>
              <X size={14} /> Rời Phòng
            </button>
          </div>

          {errorMsg && (
            <div className="pvp-error-banner font-display">
              <span>⚠ {errorMsg}</span>
              <button onClick={onClearError}>✕</button>
            </div>
          )}

          {/* 3-Column Mini-LoL Body */}
          <div className="pvp-draft-body">
            {/* LEFT: BLUE SIDE (YOU) */}
            <div
              className={`pvp-side-panel blue ${myLocked ? 'locked' : ''}`}
              style={{ borderColor: `${isBanStage && banCandidateId ? '#ef4444' : previewDef.accentHex}88` }}
            >
              <div className="pvp-side-header font-display">
                <span className="pvp-side-tag blue">BẠN ({room.mySlot.toUpperCase()})</span>
                <span className={`pvp-lock-pill ${isBanStage ? (myBanLocked ? 'done-red' : '') : (myLocked ? 'done' : '')}`}>
                  {isBanStage ? (myBanLocked ? '⊘ ĐÃ KHÓA CẤM' : 'ĐANG CẤM') : (myLocked ? '✓ ĐÃ KHÓA' : 'ĐANG CHỌN')}
                </span>
              </div>
              <div className="pvp-player-banner font-display">
                <User size={14} /> {room.me.name}
              </div>

              <div
                className="pvp-hero-splash"
                style={{
                  background: `radial-gradient(circle at 50% 25%, ${(isBanStage && banCandidateId ? '#ef4444' : previewDef.accentHex)}38, rgba(9, 11, 22, 0.94) 72%)`,
                  borderColor: `${isBanStage && banCandidateId ? '#ef4444' : previewDef.accentHex}66`,
                }}
              >
                <div className="pvp-hero-role font-display" style={{ color: isBanStage && banCandidateId ? '#f87171' : previewDef.accentHex }}>
                  {isBanStage && banCandidateId ? 'MỤC TIÊU CẤM · ' : ''}{previewDef.roleLabelVi} <TierBadge tier={previewDef.tier} size="xs" />
                </div>
                <div className="pvp-hero-big-name font-display" style={{ color: isBanStage && banCandidateId ? '#fca5a5' : previewDef.accentHex }}>
                  {previewDef.name}
                </div>
                <div className="pvp-hero-sub">
                  {previewDef.titleVi} • Cấp {previewStats.heroLevel}{!previewLoadout && ' • Dùng thử'}
                </div>
                <div className="pvp-hero-stars">
                  {Array.from({ length: MAX_DIFFICULTY_STARS }).map((_, idx) => (
                    <Star
                      key={idx}
                      size={11}
                      className={`diff-star ${idx < previewDef.difficultyStars ? 'filled' : ''} ${
                        previewDef.difficultyStars >= 6 ? 'extreme' : ''
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pvp-mini-stats font-display">
                <div><span>HP</span><strong style={{ color: '#4ade80' }}>{previewStats.maxHp}</strong></div>
                <div><span>ATK</span><strong style={{ color: '#fb923c' }}>{previewStats.effectiveAtk}</strong></div>
                <div><span>DEF</span><strong>{previewStats.armor}</strong></div>
                <div><span>SPD</span><strong style={{ color: '#38bdf8' }}>{previewStats.moveSpeed}</strong></div>
              </div>

              {previewLoadout && (
                <HudGearStrip
                  key={previewHeroId}
                  ownerLabel={previewDef.name}
                  gearIds={Object.values(previewLoadout.slots).filter(Boolean)}
                  runeIds={Object.values(previewLoadout.runes).filter(Boolean)}
                  align="center"
                />
              )}

              <div className="pvp-mini-kit">
                <div><strong>E:</strong> {previewDef.skills.skillE}</div>
                <div><strong>Q:</strong> {previewDef.skills.skillQ}</div>
              </div>
            </div>

            {/* CENTER: MINI CHAMPION SELECT GRID */}
            <div className="pvp-draft-center">
              <div style={{ fontSize: 11.5, color: isBanStage ? '#fca5a5' : '#93c5fd', fontWeight: 700, padding: '2px 4px' }}>
                {isBanStage
                  ? 'Chọn 1 tướng để CẤM (khóa) rồi bấm nút đỏ, hoặc bấm Bỏ qua lượt cấm'
                  : usingTrialFallback
                  ? 'Tất cả tướng sở hữu đều bị cấm — đã mở nhóm tướng dùng thử!'
                  : 'Chọn tướng của bạn (ẩn với đối thủ) rồi bấm KHÓA TƯỚNG'}
              </div>
              <div className="pvp-filter-row">
                {HERO_ROLE_FILTERS.map((rf) => (
                  <button
                    key={rf.id}
                    className={`pvp-filter-btn font-display ${roleFilter === rf.id ? 'active' : ''}`}
                    style={
                      roleFilter === rf.id
                        ? { borderColor: rf.color, color: rf.color, background: `${rf.color}20` }
                        : undefined
                    }
                    onClick={() => setRoleFilter(rf.id)}
                  >
                    {rf.label}
                  </button>
                ))}
                <button
                  className="pvp-filter-btn font-display"
                  disabled={isBanStage ? myBanLocked : myLocked}
                  onClick={handleRandomHero}
                  title="Chọn ngẫu nhiên"
                >
                  <Shuffle size={12} /> Random
                </button>
              </div>

              <div className="pvp-champ-grid">
                {playableHeroes.map((hero) => {
                  const isBanned = bannedHeroes.has(hero.id);
                  const isOwned = !enforceOwnership || ownedSet.has(hero.id) || (usingTrialFallback && safePickSet.has(hero.id));
                  const isLockedOut = isBanStage ? myBanLocked : myLocked || isBanned || !safePickSet.has(hero.id);
                  const isSel = isBanStage ? banCandidateId === hero.id : draftHeroId === hero.id;
                  return (
                    <button
                      key={hero.id}
                      disabled={isLockedOut}
                      className={`pvp-champ-tile ${isSel ? 'selected' : ''} ${isBanned ? 'is-banned' : ''} ${!isBanStage && !isOwned ? 'is-unowned' : ''}`}
                      style={{
                        borderColor: isBanned
                          ? '#ef4444'
                          : isSel
                          ? isBanStage
                            ? '#f87171'
                            : hero.accentHex
                          : `${hero.accentHex}38`,
                        boxShadow: isSel
                          ? `0 0 18px ${isBanStage ? '#ef444488' : `${hero.accentHex}55`}`
                          : undefined,
                      }}
                      onClick={() => handlePickHero(hero.id)}
                      onDoubleClick={() => {
                        if (isBanStage && !myBanLocked) {
                          setBanCandidateId(hero.id);
                          localPvpClient.lockBanHero(hero.id);
                          return;
                        }
                        if (!myLocked && isHeroSelectableForPick(hero.id)) {
                          handlePickHero(hero.id);
                          localPvpClient.lockDraftHero(hero.id, getLoadoutForHero(hero.id), null);
                        }
                      }}
                    >
                      <span
                        className="pvp-champ-dot"
                        style={{ background: isBanned ? '#ef4444' : hero.accentHex, boxShadow: `0 0 8px ${isBanned ? '#ef4444' : hero.accentHex}` }}
                      />
                      <span className="pvp-champ-name font-display" style={{ color: isBanned ? '#fca5a5' : isSel ? hero.accentHex : '#f8fafc' }}>
                        {hero.name} <TierBadge tier={hero.tier} size="xs" />
                      </span>
                      <span className="pvp-champ-role">
                        {isBanned ? (
                          <span className="pvp-tile-lock-tag ban"><Ban size={10} /> BỊ CẤM</span>
                        ) : !isBanStage && !isOwned ? (
                          <span className="pvp-tile-lock-tag unowned"><Lock size={10} /> CHƯA SỞ HỮU</span>
                        ) : (
                          `${hero.roleLabelVi} • ${hero.difficultyStars}★`
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pvp-lock-bar">
                {isBanStage ? (
                  <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                    <button
                      type="button"
                      className={`pvp-lock-cta font-display ${myBanLocked ? 'locked' : 'is-ban'}`}
                      disabled={myBanLocked}
                      style={{ flex: 1 }}
                      onClick={() => handleLockBan(banCandidateId)}
                    >
                      {myBanLocked ? (
                        <>
                          <Check size={18} /> ĐÃ KHÓA CẤM — CHỜ ĐỐI THỦ...
                        </>
                      ) : banCandidateId ? (
                        <>
                          <Ban size={17} /> CẤM TƯỚNG — {CHARACTER_DEFINITIONS[banCandidateId].name}
                        </>
                      ) : (
                        <>
                          <Check size={17} /> BỎ QUA LƯỢT CẤM
                        </>
                      )}
                    </button>
                    {!myBanLocked && banCandidateId && (
                      <button
                        type="button"
                        className="util-btn font-display"
                        onClick={() => setBanCandidateId(null)}
                      >
                        Bỏ chọn
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    className={`pvp-lock-cta font-display ${myLocked ? 'locked' : ''}`}
                    disabled={myLocked || !isHeroSelectableForPick(draftHeroId)}
                    style={
                      !myLocked
                        ? {
                            background: `linear-gradient(135deg, ${selectedDef.accentHex}, #ea580c)`,
                            boxShadow: `0 8px 28px ${selectedDef.accentHex}66`,
                          }
                        : undefined
                    }
                    onClick={handleLockIn}
                  >
                    {myLocked ? (
                      <>
                        <Check size={18} /> ĐÃ KHÓA {selectedDef.name} — CHỜ ĐỐI THỦ...
                      </>
                    ) : (
                      <>
                        <Lock size={17} /> KHÓA TƯỚNG — {selectedDef.name}
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* RIGHT: RED SIDE (OPPONENT — STRICTLY BLIND!) */}
            <div className={`pvp-side-panel red ${oppLocked ? 'locked' : ''}`}>
              <div className="pvp-side-header font-display">
                <span className="pvp-side-tag red">
                  ĐỐI THỦ ({room.mySlot === 'p1' ? 'P2' : 'P1'})
                </span>
                <span className={`pvp-lock-pill ${oppLocked ? 'done-red' : ''}`}>
                  {oppLocked ? '🔒 ĐÃ CHỌN!' : 'ĐANG CHỌN...'}
                </span>
              </div>
              <div className="pvp-player-banner red font-display">
                <User size={14} /> {room.opponent?.name ?? 'Đang chờ...'}
              </div>

              <div className={`pvp-blind-card ${oppLocked ? 'ready' : ''}`}>
                <div className="pvp-blind-emblem">
                  {oppLocked ? <Lock size={42} color="#fbbf24" /> : <HelpCircle size={44} color="#fb7185" />}
                </div>
                <div className="pvp-blind-title font-display">
                  {oppLocked ? 'ĐỐI THỦ ĐÃ KHÓA' : 'TƯỚNG BÍ MẬT'}
                </div>
                <div className="pvp-blind-desc">
                  {oppLocked
                    ? 'Khóa tướng của bạn để lộ diện và vào trận.'
                    : 'Chọn ẩn: chỉ lộ diện khi cả 2 cùng khóa.'}
                </div>
              </div>

              <div className="pvp-blind-checklist font-display">
                <div className={`pvp-check-row ${myLocked ? 'ok' : ''}`}>
                  <span>{room.me.name}</span>
                  <span>{myLocked ? '✓ ĐÃ KHÓA' : '○ CHƯA KHÓA'}</span>
                </div>
                <div className={`pvp-check-row ${oppLocked ? 'ok' : ''}`}>
                  <span>{room.opponent?.name ?? 'Đối thủ'}</span>
                  <span>{oppLocked ? '🔒 ĐÃ CHỌN' : '○ ĐANG CHỌN'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== STAGE 1: ROOM HUB (CREATE / WAITING / JOIN BY ROOM ID) ====================
  return (
    <div className="pvp-overlay">
      <div className="pvp-hub-card">
        <div className="pvp-hub-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Swords size={22} color="#38bdf8" />
            <div>
              <div className="font-display" style={{ fontSize: 20, fontWeight: 700, letterSpacing: '0.06em' }}>
                ĐỐI KHÁNG 1V1
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                Đấu tay đôi 1v1 thời gian thực trên đầy đủ 12 bản đồ địa hình Chiến Dịch!
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {transportBadge}
            <button className="util-btn" onClick={handleLeaveOrClose}>
              <X size={15} /> {room ? t('common.back') : t('common.close')}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="pvp-error-banner font-display">
            <span>⚠ {errorMsg}</span>
            <button onClick={onClearError}>✕</button>
          </div>
        )}

        {room && room.phase === 'waiting' ? (
          <div className="pvp-waiting-box">
            <div className="pvp-waiting-code-block">
              <div className="font-display" style={{ fontSize: 11, color: '#94a3b8', letterSpacing: '0.16em' }}>
                {transport === 'webrtc'
                  ? 'MÃ PHÒNG ONLINE P2P (CHIA SẺ QUA MẠNG WI-FI KHÁC NHAU)'
                  : 'MÃ PHÒNG ID (CHIA SẺ CÙNG WI-FI / TAB KHÁC)'}
              </div>
              <div className="pvp-big-room-id font-display">
                <span>{room.roomId}</span>
                <button className="util-btn active" onClick={() => copyText(room.roomId, 'id')}>
                  {copiedId ? <Check size={14} /> : <Copy size={14} />}
                  {copiedId ? 'Đã chép ID' : 'Chép ID'}
                </button>
              </div>
              {lanUrl && (
                <>
                  <div className="pvp-lan-link-row">
                    <span className="pvp-lan-url" title={lanUrl}>{lanUrl}</span>
                    <button className="util-btn" onClick={() => copyText(lanUrl, 'link')}>
                      {copiedLink ? <Check size={13} /> : <Copy size={13} />}
                      {copiedLink ? t('online.shareLinkCopied') : transport === 'webrtc' ? t('online.shareLink') : 'Chép Link Mobile LAN'}
                    </button>
                  </div>
                  {transport === 'webrtc' && (
                    <div style={{ marginTop: 6, fontSize: 11, color: '#a7f3d0', opacity: 0.9 }}>
                      {t('online.shareHint')}
                    </div>
                  )}
                </>
              )}
              {transport === 'webrtc' && !room.opponent && onlineFriends.length > 0 && onInviteFriend && (
                <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
                  {onlineFriends.map((fr) => (
                    <button
                      key={fr.userId}
                      type="button"
                      className="friends-action-btn pvp"
                      onClick={() => onInviteFriend(fr.userId)}
                    >
                      <Swords size={12} /> Mời {fr.username} (#{fr.playerUid})
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pvp-waiting-slots">
              <div className="pvp-slot-card ready">
                <div className="pvp-slot-badge font-display">{room.mySlot.toUpperCase()} • BẠN</div>
                <div className="pvp-slot-name font-display">{room.me?.name ?? playerName}</div>
                <div className="pvp-slot-sub">Đang ở phòng chờ</div>
              </div>
              <div className="pvp-slot-vs font-display">VS</div>
              <div className={`pvp-slot-card ${room.opponent ? 'ready' : 'waiting'}`}>
                <div className="pvp-slot-badge font-display">{room.mySlot === 'p1' ? 'P2' : 'P1'} • ĐỐI THỦ</div>
                <div className="pvp-slot-name font-display">{room.opponent?.name ?? 'Đang chờ vào phòng...'}</div>
                <div className="pvp-slot-sub">
                  {room.opponent ? 'Đã kết nối' : <>Nhập mã <strong>{room.roomId}</strong> để ghép ngay</>}
                </div>
              </div>
            </div>

            {room.mySlot === 'p1' && <div className="pvp-host-settings">
              <div>
                <div className="pvp-field-label font-display">THỂ THỨC</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {([1, 3, 5] as const).map((bo) => (
                    <button
                      key={bo}
                      className={`util-btn ${room.bestOf === bo ? 'active' : ''}`}
                      onClick={() => {
                        setBestOf(bo);
                        localPvpClient.updateRoomConfig(room.arenaTheme, bo, '1v1');
                      }}
                    >
                      BO{bo}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="pvp-field-label font-display">CẤM / KHÓA TƯỚNG</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {([2, 0] as const).map((bm) => (
                    <button
                      key={bm}
                      className={`util-btn ${(room.maxBans ?? 2) === bm ? 'active' : ''}`}
                      onClick={() => {
                        setMaxBans(bm);
                        localPvpClient.updateRoomConfig(room.arenaTheme, room.bestOf, '1v1', bm);
                      }}
                    >
                      {bm === 2 ? 'Cấm 2 tướng' : 'Không cấm'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="pvp-field-label font-display">ĐẤU TRƯỜNG (12 MAP CHIẾN DỊCH / RANDOM)</div>
                <div className="pvp-map-grid-scroll">
                  {PVP_MAP_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      className={`util-btn ${room.arenaTheme === m.id ? 'active' : ''}`}
                      style={{
                        borderColor: room.arenaTheme === m.id ? m.accentHex : undefined,
                        color: room.arenaTheme === m.id ? m.accentHex : undefined,
                        fontSize: 10.5,
                        padding: '5px 8px',
                      }}
                      onClick={() => {
                        setSelectedArena(m.id);
                        localPvpClient.updateRoomConfig(m.id, room.bestOf, '1v1', room.maxBans ?? 2);
                      }}
                    >
                      {m.isRandom ? '🎲 Random' : `${m.label}: ${m.name}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>}

            {room.opponent && (
              <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 8 }}>
                <button className="util-btn active" onClick={() => localPvpClient.requestRematch()}>
                  <RefreshCw size={15} /> Tái đấu
                </button>
                <button className="util-btn" onClick={() => localPvpClient.requestRedraft()}>
                  <Swords size={15} /> Chọn lại tướng
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Entry Hub: Network Mode + Custom Name + Create Room / Join Room by ID */
          <div className="pvp-hub-body">
            <div className="online-mode-switch">
              <button
                type="button"
                className={`online-mode-tab font-display ${netMode === 'online' ? 'active' : ''}`}
                onClick={() => setNetMode('online')}
              >
                <Globe size={14} /> {t('online.modeP2p')}
              </button>
              <button
                type="button"
                className={`online-mode-tab font-display ${netMode === 'lan' ? 'active' : ''}`}
                onClick={() => setNetMode('lan')}
              >
                <Wifi size={14} /> {t('online.modeLan')}
              </button>
            </div>
            {/* Custom Player Name Bar */}
            <div className="pvp-name-bar">
              <label className="pvp-field-label font-display" htmlFor="pvp-player-name-input">
                <User size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                TÊN NGƯỜI CHƠI CỦA BẠN (TÙY Ý)
              </label>
              <input
                id="pvp-player-name-input"
                type="text"
                maxLength={16}
                className="pvp-input font-display"
                placeholder="Nhập tên hiển thị trong trận..."
                value={playerName}
                onChange={(e) => saveName(e.target.value)}
              />
            </div>

            <div className="pvp-two-cols">
              {/* Left Column: Create Room */}
              <div className="pvp-action-box">
                <div className="pvp-box-title font-display" style={{ color: '#38bdf8' }}>
                  <Shield size={16} /> TẠO PHÒNG MỚI (HOST)
                </div>
                <div className="pvp-field-label font-display">ĐẤU TRƯỜNG (12 MAP CHIẾN DỊCH / RANDOM)</div>
                <div className="pvp-map-grid-scroll">
                  {PVP_MAP_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      className={`util-btn ${selectedArena === m.id ? 'active' : ''}`}
                      style={{
                        justifyContent: 'center',
                        fontSize: 10.5,
                        padding: '5px 6px',
                        borderColor: selectedArena === m.id ? m.accentHex : undefined,
                        color: selectedArena === m.id ? m.accentHex : undefined,
                      }}
                      onClick={() => setSelectedArena(m.id)}
                    >
                      {m.isRandom ? '🎲 Ngẫu nhiên' : `${m.label} · ${m.name}`}
                    </button>
                  ))}
                </div>

                <div className="pvp-field-label font-display" style={{ marginTop: 10 }}>
                  CHẾ ĐỘ KHÓA / CẤM TƯỚNG
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className={`util-btn ${maxBans === 2 ? 'active' : ''}`}
                    style={{ flex: 1, justifyContent: 'center', borderColor: maxBans === 2 ? '#ef4444' : undefined }}
                    onClick={() => setMaxBans(2)}
                  >
                    Cấm 2 tướng (1/bên)
                  </button>
                  <button
                    className={`util-btn ${maxBans === 0 ? 'active' : ''}`}
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setMaxBans(0)}
                  >
                    Không cấm
                  </button>
                </div>

                <div className="pvp-field-label font-display" style={{ marginTop: 10 }}>
                  THỂ THỨC THI ĐẤU
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {([1, 3, 5] as const).map((bo) => (
                    <button
                      key={bo}
                      className={`util-btn ${bestOf === bo ? 'active' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setBestOf(bo)}
                    >
                      BO{bo} {bo === 1 ? '(Nhanh)' : bo === 3 ? '(Chuẩn)' : '(Căng)'}
                    </button>
                  ))}
                </div>

                <button
                  className="pvp-primary-btn font-display"
                  style={{ marginTop: 'auto' }}
                  disabled={netMode === 'lan' && transport === 'disconnected'}
                  onClick={handleCreateRoom}
                >
                  {netMode === 'online' ? '🌐 TẠO PHÒNG ONLINE P2P' : '⚡ TẠO PHÒNG & NHẬN MÃ ID'}
                </button>
              </div>

              {/* Right Column: Join Room by ID + Open LAN Rooms */}
              <div className="pvp-action-box">
                <div className="pvp-box-title font-display" style={{ color: '#fb923c' }}>
                  <Swords size={16} /> VÀO PHÒNG BẰNG ID
                </div>
                <div className="pvp-field-label font-display">
                  {netMode === 'online' ? 'NHẬP MÃ PHÒNG ONLINE (6 KÝ TỰ)' : 'NHẬP MÃ PHÒNG (4 KÝ TỰ)'}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    maxLength={8}
                    className="pvp-input pvp-code-input font-display"
                    placeholder={netMode === 'online' ? 'VD: A7K9P2' : 'VD: K7X4'}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && joinCode.trim()) handleJoinRoom();
                    }}
                  />
                  <button
                    className="pvp-join-btn font-display"
                    disabled={
                      (netMode === 'lan' && transport === 'disconnected') ||
                      !joinCode.trim() ||
                      Boolean(netMode === 'online' && joiningOnlineCode)
                    }
                    onClick={() => handleJoinRoom()}
                  >
                    {netMode === 'online' && joiningOnlineCode ? 'ĐANG NỐI...' : 'VÀO NGAY'}
                  </button>
                </div>
                {netMode === 'online' && joiningOnlineCode && (
                  <div
                    role="status"
                    style={{
                      marginTop: 6,
                      fontSize: 11.5,
                      color: '#7dd3fc',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span>Đang kết nối P2P tới phòng #{joiningOnlineCode}...</span>
                  </div>
                )}

                {/* Live Open LAN Rooms */}
                <div className="pvp-open-rooms">
                  <div className="pvp-open-rooms-head font-display">
                    <span>PHÒNG ĐANG MỞ TRÊN MẠNG LAN ({networkInfo?.openRooms.length ?? 0})</span>
                    <button
                      className="pvp-mini-refresh"
                      onClick={async () => {
                        const info = await localPvpClient.fetchNetworkInfo();
                        if (info) setNetworkInfo(info);
                      }}
                    >
                      <RefreshCw size={11} />
                    </button>
                  </div>
                  {networkInfo && networkInfo.openRooms.length > 0 ? (
                    <div className="pvp-open-rooms-list">
                      {networkInfo.openRooms.map((r) => (
                        <button
                          key={r.roomId}
                          className="pvp-open-room-item font-display"
                          onClick={() => handleJoinRoom(r.roomId)}
                        >
                          <span style={{ color: '#fde047', fontWeight: 700 }}>#{r.roomId}</span>
                          <span>{r.hostName}</span>
                          <span style={{ color: '#94a3b8', fontSize: 10 }}>
                            1v1 · BO{r.bestOf}
                          </span>
                          <span className="pvp-quick-join-tag">VÀO →</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: 11.5, color: '#64748b', padding: '8px 2px' }}>
                      Chưa có phòng mở. Tạo phòng bên trái hoặc mở thêm tab / thiết bị cùng Wi-Fi.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
