import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Crosshair,
  Eye,
  Flame,
  Gem,
  Hand,
  Heart,
  Home,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  ARENA_THEMES,
} from './game/arena';
import { EXPANSION_MAP_BY_ID } from './config/balanceRules';
import { CHARACTER_DEFINITIONS } from './game/classes';
import { StickmanGameEngine } from './game/engine';
import { RELIC_CATALOG } from './game/features/relicsAndSave';
import { INITIAL_HUD } from './game/features/hudDefaults';
import { GEAR_BY_ID } from './game/features/gearCatalog';
import { PostMatchSummaryChart } from './components/PostMatchSummaryChart';
import { computeHeroStatsWithLoadout, getInventoryForHero } from './game/features/gearEngine';
import { RARITY_META } from './game/features/gearTypes';
import {
  computeHeroPowerRating,
  getHeroLevel,
} from './game/features/heroProgression';
import { ArmoryOverlay } from './components/ArmoryOverlay';
import { ShopGachaOverlay } from './components/ShopGachaOverlay';
import { HudGearStrip, MatchGearCompareModal } from './components/MatchGearInspector';
import { NewHeroStatusPills } from './components/NewHeroStatusPills';
import { LobbyStageView } from './components/LobbyStageView';
import { PvpLocalModal } from './components/PvpLocalModal';
import { BattleHubOverlay, LobbyRoute } from './components/BattleHubOverlay';
import { CampaignMapPage } from './components/CampaignMapPage';
import { ExpeditionOverlay } from './components/ExpeditionOverlay';
import { StyleRankHud } from './components/StyleRankHud';
import { BestiaryOverlay } from './components/BestiaryOverlay';
import { localPvpClient } from './game/features/localPvpClient';
import { CoopLanClient } from './game/features/coopLanClient';
import type {
  CoopInviteView,
  CoopLaunchPayload,
  CoopOnlinePlayer,
  CoopPartyView,
} from './game/features/coopLanTypes';
import { CoopLanLobbyModal } from './components/CoopLanLobbyModal';
import { CIRCUIT_MAX_POINTS, SPECIALIZATION_MATERIAL_ASSETS, getCircuitSpentPoints } from './game/features/heroCircuitGrid';
import { PVP_SLOT_COLORS, type PvpRoomView, type PvpTransportKind } from './game/features/localPvpTypes';
import { STAGES_PER_MAP } from './game/features/campaignMode';
import { HudSnapshot, SkillExtraIcon } from './game/types';
import { Minimap } from './components/Minimap';
import { AccountSaveNotice, ProfileDialog, SettingsDialog } from './components/LobbyDialogs';
import type { AccountProgress } from './game/features/playerAccounts';

const EXTRA_SKILL_ICONS: Record<SkillExtraIcon, typeof Flame> = {
  shield: Shield,
  flame: Flame,
  sword: Swords,
  crosshair: Crosshair,
  users: Users,
  zap: Zap,
  sparkle: Sparkles,
  hand: Hand,
};

export default function App({ progress, onAccountExit }: {
  progress: AccountProgress | null;
  onAccountExit: () => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StickmanGameEngine | null>(null);
  const comboRef = useRef<HTMLDivElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const lastEventIdRef = useRef<number>(0);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [bannerText, setBannerText] = useState('');
  const [initError, setInitError] = useState<string | null>(null);

  // Armory, Shop/Gacha, In-Match Gear Inspector, Lobby Router (Battle Hub & Map Router), Local PvP
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [shopTab, setShopTab] = useState<'heroes' | 'fixed' | null>(null);
  const [lobbyDialog, setLobbyDialog] = useState<'profile' | 'settings' | null>(null);
  const shopOpen = shopTab !== null;
  const [bestiaryOpen, setBestiaryOpen] = useState(false);
  const [matchInspectorOpen, setMatchInspectorOpen] = useState(false);
  const coopClientRef = useRef<CoopLanClient | null>(null);
  const [coopModalOpen, setCoopModalOpen] = useState(false);
  const [coopClientId, setCoopClientId] = useState('');
  const [coopTransport, setCoopTransport] = useState<'ws' | 'bc' | 'offline'>('offline');
  const [coopOnlinePlayers, setCoopOnlinePlayers] = useState<CoopOnlinePlayer[]>([]);
  const [coopParty, setCoopParty] = useState<CoopPartyView | null>(null);
  const [coopPendingInvite, setCoopPendingInvite] = useState<CoopInviteView | null>(null);
  const [coopLaunchPayload, setCoopLaunchPayload] = useState<CoopLaunchPayload | null>(null);
  const [coopNotice, setCoopNotice] = useState<{ text: string; tone: 'info' | 'err' | 'ok' } | null>(null);
  const [lobbyRoute, setLobbyRoute] = useState<LobbyRoute>(() => {
    if (typeof window === 'undefined') return 'home';
    const hash = window.location.hash;
    if (hash === '#/battle/maps') return 'map_select';
    if (hash === '#/battle') return 'battle_modes';
    return 'home';
  });

  const navigateLobby = useCallback((next: LobbyRoute) => {
    setLobbyRoute(next);
    try {
      const nextHash =
        next === 'map_select' ? '#/battle/maps' : next === 'battle_modes' ? '#/battle' : '#/lobby';
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } catch {
      // Ignore history API restrictions inside sandboxed iframes
    }
  }, []);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash;
      if (h === '#/battle/maps') setLobbyRoute('map_select');
      else if (h === '#/battle') setLobbyRoute('battle_modes');
      else setLobbyRoute('home');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const [initialRoomCode] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('room') ?? '').trim().toUpperCase().slice(0, 6);
    } catch {
      return '';
    }
  });
  const [pvpModalOpen, setPvpModalOpen] = useState<boolean>(() => Boolean(initialRoomCode));
  const [pvpRoom, setPvpRoom] = useState<PvpRoomView | null>(null);
  const [pvpTransport, setPvpTransport] = useState<PvpTransportKind>('disconnected');
  const [pvpPingMs, setPvpPingMs] = useState(0);
  const [pvpError, setPvpError] = useState<string | null>(null);

  // Wire Co-op LAN Lobby Presence, Invite & 2-Player Party Router
  useEffect(() => {
    const client = new CoopLanClient();
    coopClientRef.current = client;
    client.setListeners({
      onWelcome: (id, transport) => {
        setCoopClientId(id);
        setCoopTransport(transport);
      },
      onConnectionChange: (connected, transport) => {
        setCoopTransport(connected ? transport : 'offline');
      },
      onPresenceChange: (players) => setCoopOnlinePlayers(players),
      onPartyChange: (party) => setCoopParty(party),
      onInviteReceived: (inv) => setCoopPendingInvite(inv),
      onNotice: (text, tone) => setCoopNotice({ text, tone }),
      onLaunch: (payload) => {
        setCoopLaunchPayload(payload);
        setCoopPendingInvite(null);
        setCoopModalOpen(false);
        const c = coopClientRef.current;
        if (c && engineRef.current) {
          engineRef.current.startCoopLanSession(payload, c.getClientId(), c);
        }
      },
    });
    const initName = progress?.profile.username || 'Chiến Binh';
    client.connect({
      name: initName,
      heroId: hud.characterId,
      heroLevel: getHeroLevel(hud.characterId, hud.heroLevels),
      circuitPoints: getCircuitSpentPoints(hud.heroCircuits[hud.characterId]),
    });
    return () => {
      client.disconnect();
      coopClientRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    coopClientRef.current?.updateProfile({
      name: progress?.profile.username || 'Chiến Binh',
      heroId: hud.characterId,
      heroLevel: getHeroLevel(hud.characterId, hud.heroLevels),
      circuitPoints: getCircuitSpentPoints(hud.heroCircuits[hud.characterId]),
    });
  }, [progress?.profile.username, hud.characterId, hud.heroLevels, hud.heroCircuits]);

  // Wire Local Realtime PvP WebSocket / BroadcastChannel client once on mount
  useEffect(() => {
    localPvpClient.setListeners({
      onConnectionChange: (transport, pingMs) => {
        setPvpTransport((prev) => (prev === transport ? prev : transport));
        engineRef.current?.setLocalPvpPing(pingMs);
        // Only trigger React ping state update when the PvP modal is visible (zero overhead during combat!)
        setPvpModalOpen((isOpen) => {
          if (isOpen) setPvpPingMs(pingMs);
          return isOpen;
        });
      },
      onRoomUpdate: (room) => {
        setPvpRoom(room);
        if (room?.phase === 'waiting' && room.opponent) {
          engineRef.current?.markLocalPvpReturnedToRoom();
        }
        if (room && (room.phase === 'draft' || room.phase === 'reveal')) {
          setArmoryOpen(false);
          setShopTab(null);
          setPvpModalOpen(true);
        }
      },
      onRoomError: (msg) => setPvpError(msg),
      onPeerLeft: (msg) => {
        setPvpError(msg);
        engineRef.current?.markLocalPvpDisconnected(msg);
      },
      onMatchStart: (payload) => {
        setPvpError(null);
        setPvpModalOpen(false);
        setArmoryOpen(false);
        setShopTab(null);
        engineRef.current?.startLocalPvpMatch(payload);
      },
      onCombatPacket: (packet) => {
        engineRef.current?.handleLocalPvpPacket(packet);
      },
    });
    localPvpClient.connect();
    const leaveOnPageHide = () => localPvpClient.leaveRoom();
    window.addEventListener('pagehide', leaveOnPageHide);
    return () => {
      window.removeEventListener('pagehide', leaveOnPageHide);
      localPvpClient.disconnect();
    };
  }, []);

  const waitInPvpRoom = () => {
    engineRef.current?.returnToLobby();
    localPvpClient.waitInRoom();
    setPvpModalOpen(true);
  };

  const leavePvpRoom = () => {
    localPvpClient.leaveRoom();
    engineRef.current?.returnToLobby();
    setPvpError(null);
    setPvpModalOpen(false);
  };

  useEffect(() => {
    if (hud.phase !== 'lobby') {
      setArmoryOpen(false);
      setShopTab(null);
      setBestiaryOpen(false);
      setLobbyDialog(null);
    }
    if (hud.phase !== 'playing') {
      setMatchInspectorOpen(false);
    }
  }, [hud.phase]);

  // Toggle Solo Hero Showcase mode (hides Lobby Dummy, frames Hero on Left 52% with Hero-Colored Spotlight)
  useEffect(() => {
    engineRef.current?.setShowcaseMode(hud.phase === 'lobby' && armoryOpen);
  }, [hud.phase, armoryOpen]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (lobbyDialog || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Tab' && hud.phase === 'playing') {
        e.preventDefault();
        setMatchInspectorOpen((prev) => !prev);
      } else if (e.code === 'KeyU') {
        if (hud.phase === 'lobby') {
          setShopTab(null);
          setBestiaryOpen(false);
          navigateLobby('home');
          setArmoryOpen((prev) => !prev);
        } else if (hud.phase === 'playing') {
          setMatchInspectorOpen((prev) => !prev);
        }
      } else if (e.code === 'KeyB' && hud.phase === 'lobby') {
        setArmoryOpen(false);
        setShopTab(null);
        navigateLobby('home');
        setBestiaryOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        if (bestiaryOpen) setBestiaryOpen(false);
        else if (shopOpen) setShopTab(null);
        else if (armoryOpen) setArmoryOpen(false);
        else if (matchInspectorOpen) setMatchInspectorOpen(false);
        else if (hud.phase === 'lobby' && lobbyRoute === 'map_select') navigateLobby('battle_modes');
        else if (hud.phase === 'lobby' && lobbyRoute === 'battle_modes') navigateLobby('home');
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [hud.phase, armoryOpen, shopOpen, bestiaryOpen, matchInspectorOpen, lobbyRoute, lobbyDialog, navigateLobby]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const engine = new StickmanGameEngine(el, (snap) => setHud(snap), false, progress ?? undefined);
    engineRef.current = engine;
    let active = true;
    setInitError(null);
    void engine.init().catch((err) => {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      const isStaleDynamicChunk =
        /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
          msg
        );
      if (isStaleDynamicChunk && typeof window !== 'undefined') {
        const key = 'stickman_stale_chunk_reload_ts';
        const last = Number(window.sessionStorage.getItem(key) ?? '0');
        const now = Date.now();
        if (!Number.isFinite(last) || now - last > 15_000) {
          window.sessionStorage.setItem(key, String(now));
          window.location.reload();
          return;
        }
      }
      console.error('StickmanGameEngine init failed:', err);
      if (active) {
        setInitError(err instanceof Error ? err.message : 'Không thể khởi tạo đồ họa trò chơi.');
      }
    });

    return () => {
      active = false;
      engine.destroy();
      engineRef.current = null;
    };
  }, [progress]);

  useEffect(() => {
    if (hud.combo > 0 && comboRef.current) {
      gsap.fromTo(
        comboRef.current,
        { scale: 1.42, x: 14, rotation: -3 },
        { scale: 1, x: 0, rotation: 0, duration: 0.28, ease: 'back.out(2.2)' }
      );
    }
  }, [hud.combo]);

  useEffect(() => {
    if (!hud.lastEvent || hud.lastEvent.id === lastEventIdRef.current) return;
    lastEventIdRef.current = hud.lastEvent.id;
    setBannerText(hud.lastEvent.label);

    if (bannerRef.current) {
      gsap.killTweensOf(bannerRef.current);
      const tl = gsap.timeline();
      tl.fromTo(
        bannerRef.current,
        { opacity: 0, scale: 1.55, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: 0.24, ease: 'power3.out' }
      ).to(bannerRef.current, {
        opacity: 0,
        y: -26,
        scale: 0.94,
        duration: 0.42,
        delay: 0.72,
        ease: 'power2.in',
      });
    }
  }, [hud.lastEvent]);

  const activeHeroLevel = getHeroLevel(hud.characterId, hud.heroLevels);
  const activeHeroPower = useMemo(
    () => computeHeroPowerRating(hud.characterId, activeHeroLevel),
    [hud.characterId, activeHeroLevel]
  );
  const computedLobbyStats = useMemo(
    () => computeHeroStatsWithLoadout(hud.characterId, hud.activeLoadout, activeHeroLevel),
    [hud.characterId, hud.activeLoadout, activeHeroLevel]
  );

  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const pvpReward = hud.pvpLocalMatchReward;
  const pvpRewardGear = pvpReward ? GEAR_BY_ID[pvpReward.gearId] : null;
  const isDenrai = hud.characterId === 'denrai' || hud.characterId === 'veldris';
  const isAether = hud.characterId === 'aether';
  const { skillHint } = hud;
  const isAberrantTheme = skillHint.hudThemeVariant === 'aberrant';
  const hpPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const ultReady = skillHint.ultReady;
  const handleOpenProfile = useCallback(() => setLobbyDialog('profile'), []);
  const handleOpenSettings = useCallback(() => setLobbyDialog('settings'), []);
  const handleOpenArmory = useCallback(() => setArmoryOpen(true), []);
  const handleOpenRecruit = useCallback(() => setShopTab('heroes'), []);
  const handleOpenShop = useCallback(() => setShopTab('fixed'), []);
  const handleOpenBestiary = useCallback(() => setBestiaryOpen(true), []);
  const handleOpenCoop = useCallback(() => setCoopModalOpen(true), []);
  const handlePreviewSkill = useCallback(
    (kind: 'basic' | 'skillE' | 'skillQ') => engineRef.current?.previewSkill(kind),
    []
  );
  const handleEnterBattleHub = useCallback(() => {
    navigateLobby('battle_modes');
  }, [navigateLobby]);
  const bestiaryDiscoveredCount = useMemo(
    () => Object.keys(hud.bestiaryProgress).length,
    [hud.bestiaryProgress]
  );
  const atkCdPct =
    hud.attackCooldown > 0 && hud.attackMaxCooldown > 0
      ? Math.min(100, (hud.attackCooldown / hud.attackMaxCooldown) * 100)
      : 0;

  return (
    <div className="game-shell">
      <div ref={hostRef} className="canvas-host" />
      {initError && (
        <main
          role="alert"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            display: 'grid',
            placeItems: 'center',
            padding: 24,
            background: '#070812',
            color: '#f8fafc',
          }}
        >
          <section
            style={{
              width: 'min(100%, 460px)',
              padding: 24,
              borderRadius: 16,
              border: '1px solid #41516c',
              background: '#0f172a',
            }}
          >
            <h1 style={{ fontSize: 20, marginBottom: 8, color: '#fde68a' }}>Không thể khởi tạo đồ họa</h1>
            <p style={{ fontSize: 13, lineHeight: 1.5, color: '#cbd5e1', marginBottom: 14 }}>
              {initError}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '9px 16px',
                borderRadius: 8,
                border: 'none',
                background: 'linear-gradient(110deg, #ffdf94, #ffb54a 65%, #ff8336)',
                color: '#090c15',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Tải lại trang
            </button>
          </section>
        </main>
      )}
      {hud.phase === 'playing' && !hud.campaignVictory && !hud.expansionVictory && (
        <Minimap map={hud.minimap} onToggle={() => engineRef.current?.toggleMinimap()} />
      )}
      {progress && <AccountSaveNotice progress={progress} />}

      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && !bestiaryOpen && lobbyRoute === 'home' && (
        <LobbyStageView
          activeChar={activeChar}
          activeHeroLevel={activeHeroLevel}
          activeHeroPowerCurrent={activeHeroPower.current}
          activeHeroPowerCap={activeHeroPower.maxCap}
          computedLobbyStats={computedLobbyStats}
          activeLoadout={hud.activeLoadout}
          bestWave={hud.bestWave}
          bestExpeditionAct={hud.bestExpeditionAct}
          highestStyleRank={hud.highestStyleRank}
          souls={hud.souls}
          emeralds={hud.emeralds}
          username={progress?.profile.username ?? 'Khách'}
          bestiaryDiscoveredCount={bestiaryDiscoveredCount}
          coopBadgeText={coopParty ? '2/2' : Math.max(0, coopOnlinePlayers.length - 1)}
          onOpenProfile={handleOpenProfile}
          onOpenSettings={handleOpenSettings}
          onOpenArmory={handleOpenArmory}
          onOpenRecruit={handleOpenRecruit}
          onOpenShop={handleOpenShop}
          onOpenBestiary={handleOpenBestiary}
          onOpenCoop={handleOpenCoop}
          onPreviewSkill={handlePreviewSkill}
          onEnterBattleHub={handleEnterBattleHub}
        />
      )}

      {lobbyDialog === 'profile' && <ProfileDialog progress={progress} onExit={onAccountExit} onClose={() => setLobbyDialog(null)} />}
      {lobbyDialog === 'settings' && <SettingsDialog muted={hud.muted} bgmMuted={hud.bgmMuted} bgmLabel={hud.bgmLabel}
        trackCount={hud.bgmTrackCount} onMute={() => engineRef.current?.toggleMute()}
        onBgm={() => engineRef.current?.toggleBgmMute()} onNext={() => engineRef.current?.nextBgmTrack()}
        onReset={() => engineRef.current?.resetSavedProgress()} onClose={() => setLobbyDialog(null)} />}

      {hud.phase === 'lobby' && !coopModalOpen && coopPendingInvite && (
        <div
          style={{
            position: 'fixed',
            top: '68px',
            right: '18px',
            zIndex: 115,
            padding: '10px 12px',
            borderRadius: '12px',
            background: 'rgba(15, 23, 42, 0.94)',
            border: '1px solid rgba(250, 204, 21, 0.65)',
            boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
            color: '#f8fafc',
            fontSize: '12px',
            minWidth: '240px',
          }}
        >
          <div style={{ fontWeight: 800, color: '#fef08a' }}>
            Lời mời Tổ Đội LAN từ {coopPendingInvite.fromName}
          </div>
          <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
            {CHARACTER_DEFINITIONS[coopPendingInvite.fromHeroId]?.name ?? coopPendingInvite.fromHeroId} · {coopPendingInvite.fromCircuitPoints}/{CIRCUIT_MAX_POINTS}đ
          </div>
          <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
            <button
              type="button"
              onClick={() => {
                coopClientRef.current?.respondInvite(coopPendingInvite.inviteId, true);
                setCoopPendingInvite(null);
                setCoopModalOpen(true);
              }}
              style={{ flex: 1, padding: '5px', borderRadius: '7px', border: 'none', background: '#10b981', color: '#052e16', fontWeight: 800, cursor: 'pointer' }}
            >
              Chấp nhận
            </button>
            <button
              type="button"
              onClick={() => {
                coopClientRef.current?.respondInvite(coopPendingInvite.inviteId, false);
                setCoopPendingInvite(null);
              }}
              style={{ padding: '5px 10px', borderRadius: '7px', border: '1px solid rgba(148,163,184,0.35)', background: 'rgba(30,41,59,0.8)', color: '#cbd5e1', fontWeight: 700, cursor: 'pointer' }}
            >
              Từ chối
            </button>
          </div>
        </div>
      )}

      {hud.phase === 'lobby' && coopModalOpen && (
        <CoopLanLobbyModal
          myClientId={coopClientId}
          transport={coopTransport}
          onlinePlayers={coopOnlinePlayers}
          party={coopParty}
          pendingInvite={coopPendingInvite}
          launchPayload={coopLaunchPayload}
          notice={coopNotice}
          onInvite={(targetId) => coopClientRef.current?.sendInvite(targetId)}
          onRespondInvite={(inviteId, accept) => {
            coopClientRef.current?.respondInvite(inviteId, accept);
            setCoopPendingInvite(null);
          }}
          onUpdateConfig={(cfg) => coopClientRef.current?.updatePartyConfig(cfg)}
          onToggleReady={(ready) => coopClientRef.current?.setReady(ready)}
          onLaunch={() => coopClientRef.current?.requestLaunch()}
          onLeaveParty={() => coopClientRef.current?.leaveParty()}
          onClearLaunch={() => setCoopLaunchPayload(null)}
          onClose={() => setCoopModalOpen(false)}
        />
      )}

      {/* ==================== BATTLE MODE HUB (battle_modes) ==================== */}
      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && lobbyRoute === 'battle_modes' && (
        <BattleHubOverlay
          hud={hud}
          onNavigate={navigateLobby}
          onLaunchMode={(mode, arenaTheme) => {
            navigateLobby('home');
            engineRef.current?.startMatchWithMode(mode, arenaTheme);
          }}
          onOpenPvpModal={() => {
            setArmoryOpen(false);
            setShopTab(null);
            setPvpModalOpen(true);
          }}
        />
      )}

      {/* ==================== FULLSCREEN CAMPAIGN MAP SELECTION PAGE (100vw × 100vh) ==================== */}
      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && lobbyRoute === 'map_select' && (
        <CampaignMapPage
          hud={hud}
          onBack={() => navigateLobby('battle_modes')}
          onSelectArena={(theme) => engineRef.current?.selectArenaTheme(theme)}
          onStartCampaignStage={(mapId, stage, customSeed) => {
            navigateLobby('home');
            engineRef.current?.startCampaignStage(mapId, stage, customSeed);
          }}
          onStartArenaMode={(mode, mapId) => {
            navigateLobby('home');
            engineRef.current?.startMatchWithMode(mode, mapId);
          }}
          onSetDifficultyMode={(mode) => engineRef.current?.setDifficultyMode(mode)}
        />
      )}

      {/* ==================== NEW 3-COLUMN ARMORY OVERLAY (LIVE STAGE + PREVIEW DIFF) ==================== */}
      {hud.phase === 'lobby' && armoryOpen && (
        <ArmoryOverlay
          key={hud.characterId}
          characterId={hud.characterId}
          souls={hud.souls}
          emeralds={hud.emeralds}
          activeLoadout={hud.activeLoadout}
          inventory={getInventoryForHero(hud.inventory, hud.heroLoadouts, hud.characterId)}
          fullInventory={hud.inventory}
          heroLoadouts={hud.heroLoadouts}
          ownedGear={hud.inventory.gear}
          heroLevels={hud.heroLevels}
          heroCopies={hud.heroCopies}
          heroShards={hud.heroShards}
          circuitCores={hud.circuitCores}
          crimsonRubies={hud.crimsonRubies}
          circuitForges={hud.circuitForges}
          specializationMaterialsUnlocked={hud.specializationMaterialsUnlocked}
          circuitLibrary={hud.circuitLibrary}
          heroCircuits={hud.heroCircuits}

          onSelectHero={(id) => engineRef.current?.selectCharacter(id)}
          onApplyLoadout={(id, loadout) => engineRef.current?.applyHeroLoadout(id, loadout)}
          onUpgradeHeroLevel={(id) => engineRef.current?.upgradeHeroLevel(id) ?? false}
          onFuseHeroShards={(id) => engineRef.current?.fuseHeroShards(id).ok ?? false}
          onUnlockCircuitNode={(id, nodeId) =>
            engineRef.current?.unlockHeroCircuitNode(id, nodeId) ?? { ok: false }
          }
          onEditCircuit={(id, action) => engineRef.current?.editCircuit(id, action) ?? { ok: false }}
          onForgeCircuitCore={() =>
            engineRef.current?.forgeCircuitCore() ?? { ok: false, cost: 0 }
          }
          onSellSelectedItems={(selections) =>
            engineRef.current?.sellSelectedItems(selections) ?? { soulsGained: 0, itemsSold: 0, skippedLocked: 0 }
          }
          onPreviewSkill={(kind) => engineRef.current?.previewSkill(kind)}
          onOpenShop={() => {
            setArmoryOpen(false);
            setShopTab('fixed');
          }}
          onClose={() => setArmoryOpen(false)}
        />
      )}

      {/* ==================== SHOP & GACHA PITY OVERLAY ==================== */}
      {hud.phase === 'lobby' && shopTab && (
        <ShopGachaOverlay
          initialTab={shopTab}
          souls={hud.souls}
          emeralds={hud.emeralds}
          muted={hud.muted}
          inventory={hud.inventory}
          heroLevels={hud.heroLevels}
          heroCopies={hud.heroCopies}
          heroShards={hud.heroShards}
          gachaPity={hud.gachaPity}
          heroGachaPity={hud.heroGachaPity}
          emeraldGachaPity={hud.emeraldGachaPity}
          shopRotation={hud.shopRotation}
          onBuyGear={(id) => engineRef.current?.buyShopGear(id) ?? false}
          onBuyRune={(id) => engineRef.current?.buyShopRune(id) ?? false}
          onRefreshShop={() => engineRef.current?.refreshShopRotation() ?? false}
          onRollGacha={(count) => engineRef.current?.rollGacha(count) ?? null}
          onRecruitHero={(count) => engineRef.current?.recruitHero(count) ?? null}
          onRollEmeraldGacha={(count) => engineRef.current?.rollEmeraldGacha(count) ?? null}
          onFuseHeroShards={(id) => engineRef.current?.fuseHeroShards(id) ?? { ok: false }}
          onBuyHeroDirect={(id) => engineRef.current?.buyHeroDirect(id) ?? false}
          onOpenArmory={() => {
            setShopTab(null);
            setArmoryOpen(true);
          }}
          onClose={() => setShopTab(null)}
        />
      )}

      {/* ==================== SỔ TAY KẺ ĐỊCH & BOSS (BESTIARY) ==================== */}
      {hud.phase === 'lobby' && bestiaryOpen && (
        <BestiaryOverlay
          progress={hud.bestiaryProgress}
          onClose={() => setBestiaryOpen(false)}
        />
      )}

      {/* ==================== LIVE PLAYING HUD ==================== */}
      {hud.phase === 'playing' && (
        <div className="hud-layer">
          <div className="hud-top">

            <div className="vitals-column">
              <div
                className="vitals-panel"
                style={{
                  borderColor: `${activeChar.accentHex}66`,
                  pointerEvents: 'auto',
                }}
              >
                <div className="vitals-header">
                  <span className="hero-name font-display" style={{ color: hud.pvpLocalSlot ? PVP_SLOT_COLORS[hud.pvpLocalSlot] : activeChar.accentHex }}>
                    {hud.mode === 'pvp_local' && hud.pvpLocalPlayerName
                      ? `${hud.pvpLocalSlot?.toUpperCase() ?? ''} ${hud.pvpLocalPlayerName} • ${activeChar.name}`
                      : `${activeChar.name} • ${activeChar.roleLabelVi}`}
                  </span>
                  <span className="wave-pill font-display">
                    {hud.mode === 'pvp_local'
                      ? `PHÒNG #${hud.pvpLocalRoomId ?? '---'} • ${hud.pvpLocalPingMs}ms`
                      : hud.mode === 'training'
                      ? 'TRAINING'
                      : hud.mode === 'campaign'
                      ? `STAGE ${hud.campaignStage}/${STAGES_PER_MAP}`
                      : hud.mode === 'boss_rush'
                      ? `BOSS ${hud.wave}`
                      : `W${hud.wave} • KO ${hud.defeated}`}
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill hp" style={{ width: `${hpPct}%` }} />
                </div>
                <div className="bar-track energy">
                  <div
                    className={`bar-fill energy ${ultReady ? 'ready' : ''}`}
                    style={{ width: `${energyPct}%` }}
                  />
                </div>
                <div className="vitals-meta font-display" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <span>
                    {hud.playerHp}/{hud.playerMaxHp}
                    {hud.playerShield > 0 ? ` +🛡${hud.playerShield}` : ''}
                  </span>
                  {<span className="souls-tag">✦ {hud.souls}</span>}
                  <span style={{ color: ultReady ? '#fde047' : '#7dd3fc' }}>
                    {ultReady ? 'Q READY!' : `${hud.energy}%`}
                  </span>
                </div>
                {hud.voidMaxLives > 0 && (
                  <div className="void-lives-row font-display" aria-label={`Còn ${hud.voidLives}/${hud.voidMaxLives} mạng rơi vực`}>
                    <span className="void-lives-label">MẠNG VỰC</span>
                    <div className="void-lives-pips">
                      {Array.from({ length: hud.voidMaxLives }).map((_, i) => (
                        <Heart
                          key={i}
                          size={13}
                          className={`void-life-heart ${i < hud.voidLives ? 'alive' : 'lost'}`}
                          fill={i < hud.voidLives ? 'currentColor' : 'none'}
                        />
                      ))}
                    </div>
                    <span className="void-lives-count">
                      {hud.voidLives}/{hud.voidMaxLives}
                    </span>
                  </div>
                )}
              </div>

              {/* Polymorphic Ammo Chamber Indicator (e.g. Denrai 6-Chamber Revolver) */}
              {skillHint.ammoChamber && (
                <div className="ammo-chamber font-display">
                  <span style={{ fontSize: 11, color: '#fde68a', marginRight: 4 }}>
                    {skillHint.ammoChamber.label}
                  </span>
                  {Array.from({ length: skillHint.ammoChamber.max }).map((_, i) => (
                    <div
                      key={i}
                      className={`bullet-pip ${i < skillHint.ammoChamber!.current ? 'loaded' : ''} ${
                        i === 0 && skillHint.ammoChamber!.highlightLastCrit ? 'last-crit' : ''
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* Polymorphic Coin Angle Gauge (0°..180° — Green Venom / Yellow Deflect / Red Self-Ricochet!) */}
              {skillHint.coinGauge && (
                <div
                  className={`coin-gauge-box font-display ${
                    skillHint.coinGauge.zone === 'perfect'
                      ? 'zone-perfect'
                      : skillHint.coinGauge.zone === 'danger'
                      ? 'zone-danger'
                      : ''
                  }`}
                >
                  <div className="coin-gauge-header">
                    <span
                      style={{
                        color:
                          skillHint.coinGauge.zone === 'perfect'
                            ? '#4ade80'
                            : skillHint.coinGauge.zone === 'danger'
                            ? '#fb7185'
                            : '#fbbf24',
                      }}
                    >
                      {skillHint.coinGauge.zone === 'perfect'
                        ? '★ GÓC CHUẨN · ĐẠN ĐỘC'
                        : skillHint.coinGauge.zone === 'danger'
                        ? '⚠ GÓC PHẢN · TỰ TRÚNG'
                        : '↗ LỆCH GÓC'}
                    </span>
                    <span style={{ color: '#e2e8f0' }}>{skillHint.coinGauge.angleDeg}°</span>
                  </div>
                  <div className="coin-gauge-track">
                    <div
                      className="coin-gauge-needle"
                      style={{ left: `${(skillHint.coinGauge.angleDeg / 180) * 100}%` }}
                    />
                  </div>
                  <div className="coin-gauge-legend">
                    <span style={{ color: '#fb7185' }}>Tự phản</span>
                    <span style={{ color: '#fbbf24' }}>Lệch</span>
                    <span style={{ color: '#4ade80' }}>★ Độc +25%</span>
                    <span style={{ color: '#fbbf24' }}>Lệch</span>
                    <span style={{ color: '#fb7185' }}>Tự phản</span>
                  </div>
                </div>
              )}

              {/* Dynamic Character Buff Indicators */}
              <div className="buff-strip font-display">
                {hud.counterCritTimer > 0 && (
                  <span
                    className="buff-pill font-display"
                    style={{
                      background: 'rgba(250, 204, 21, 0.22)',
                      borderColor: '#facc15',
                      color: '#fef08a',
                      boxShadow: '0 0 12px rgba(250, 204, 21, 0.45)',
                    }}
                  >
                    ✦ PHẢN CÔNG 100% CRIT ({hud.counterCritTimer.toFixed(1)}s)
                  </span>
                )}
                <NewHeroStatusPills hud={hud} />

                {hud.activeRelics.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 5,
                      marginTop: 2,
                    }}
                  >
                    {hud.activeRelics.map((rid) => {
                      const relic = RELIC_CATALOG[rid];
                      if (!relic) return null;
                      return (
                        <span
                          key={rid}
                          className="font-display"
                          title={`${relic.name}: ${relic.shortDesc}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 10.5,
                            fontWeight: 700,
                            background: 'rgba(15, 23, 42, 0.85)',
                            border: `1px solid ${relic.accentHex}88`,
                            color: relic.accentHex,
                            boxShadow: `0 0 8px ${relic.accentHex}30`,
                          }}
                        >
                          <Gem size={11} /> {relic.name}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Center: 1v1 Duel / Local Realtime PvP VS Bar OR Boss Bar OR Training Room Dummy Controls */}
            {(hud.mode === 'duel' || hud.mode === 'pvp_local') && hud.duelOpponentName ? (
              <div
                className="boss-panel"
                style={{
                  minWidth: 320,
                  borderColor: `${CHARACTER_DEFINITIONS[hud.duelOpponentId].accentHex}aa`,
                  boxShadow: `0 0 22px ${CHARACTER_DEFINITIONS[hud.duelOpponentId].accentHex}33`,
                  cursor: 'pointer',
                  pointerEvents: 'auto',
                }}
                onClick={() => setMatchInspectorOpen(true)}
                title="Bấm để xem bảng so sánh & trang bị 2 bên (LoL Scoreboard)"
              >
                <div
                  className="font-display"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 5,
                    fontSize: 11.5,
                  }}
                >
                  <span style={{ color: hud.pvpLocalSlot ? PVP_SLOT_COLORS[hud.pvpLocalSlot] : '#4ade80', fontWeight: 800 }}>
                    {hud.pvpLocalSlot ? hud.pvpLocalSlot.toUpperCase() : 'P1'}:{' '}
                    {'★'.repeat(hud.duelPlayerRounds)}
                    {'☆'.repeat(
                      Math.max(
                        0,
                        (hud.mode === 'pvp_local' ? Math.ceil(hud.pvpLocalBestOf / 2) : 2) - hud.duelPlayerRounds
                      )
                    )}
                  </span>
                  <span style={{ color: '#fde047', fontWeight: 800, letterSpacing: '0.08em' }}>
                    {hud.mode === 'pvp_local'
                      ? `HIỆP ${hud.duelRoundNumber} (BO${hud.pvpLocalBestOf})`
                      : `ROUND ${hud.duelRoundNumber} (BO3)`}
                  </span>
                  <span style={{ color: hud.pvpLocalSlot ? PVP_SLOT_COLORS[hud.pvpLocalSlot === 'p1' ? 'p2' : 'p1'] : '#fb7185', fontWeight: 800 }}>
                    {'★'.repeat(hud.duelAiRounds)}
                    {'☆'.repeat(
                      Math.max(
                        0,
                        (hud.mode === 'pvp_local' ? Math.ceil(hud.pvpLocalBestOf / 2) : 2) - hud.duelAiRounds
                      )
                    )}{' '}
                    :{hud.pvpLocalSlot === 'p1' ? 'P2' : hud.pvpLocalSlot === 'p2' ? 'P1' : 'AI'}
                  </span>
                </div>
                <div className="boss-title font-display">
                  <span style={{ color: CHARACTER_DEFINITIONS[hud.duelOpponentId].accentHex }}>
                    {hud.duelOpponentName}
                  </span>
                  <span>
                    {hud.duelOpponentHp} / {hud.duelOpponentMaxHp}
                    {hud.mode === 'pvp_local' && hud.pvpLocalOpponentShield > 0
                      ? ` (+🛡${hud.pvpLocalOpponentShield})`
                      : ''}
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill boss"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (hud.duelOpponentHp / Math.max(1, hud.duelOpponentMaxHp)) * 100)
                      )}%`,
                      background: `linear-gradient(90deg, ${CHARACTER_DEFINITIONS[hud.duelOpponentId].accentHex}, #f43f5e)`,
                    }}
                  />
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginTop: 5,
                  }}
                >
                  <div style={{ flex: 1, height: 5, borderRadius: 99, background: 'rgba(15,23,42,0.85)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.max(0, Math.min(100, hud.duelOpponentEnergy))}%`,
                        height: '100%',
                        background: hud.duelOpponentEnergy >= 100 ? '#facc15' : '#38bdf8',
                        transition: 'width 0.1s linear',
                      }}
                    />
                  </div>
                  <span className="font-display" style={{ fontSize: 10, color: '#cbd5e1' }}>
                    {hud.mode === 'pvp_local' ? 'NL' : 'AI NL'} {hud.duelOpponentEnergy}%
                    {hud.duelOpponentStatus ? ` • ${hud.duelOpponentStatus}` : ''}
                  </span>
                </div>
                {hud.opponentGear && hud.opponentGear.sourceKind === 'duel' && (
                  <div style={{ marginTop: 6, display: 'flex', justifyContent: 'center' }}>
                    <HudGearStrip
                      ownerLabel={hud.opponentGear.name}
                      gearIds={hud.opponentGear.gearIds}
                      runeIds={hud.opponentGear.runeIds}
                      align="center"
                    />
                  </div>
                )}
                {hud.duelRoundBanner && (
                  <div
                    className="font-display"
                    style={{
                      marginTop: 7,
                      textAlign: 'center',
                      fontSize: 13,
                      fontWeight: 800,
                      color: '#fef08a',
                      letterSpacing: '0.07em',
                      textShadow: '0 0 12px rgba(250,204,21,0.65)',
                    }}
                  >
                    {hud.duelRoundBanner}
                  </div>
                )}
              </div>
            ) : hud.bossName ? (
              <div
                className="boss-panel"
                style={
                  hud.bossPhase2
                    ? {
                        borderColor: 'rgba(249, 115, 22, 0.85)',
                        boxShadow: '0 0 22px rgba(239, 68, 68, 0.45)',
                      }
                    : undefined
                }
              >
                <div className="boss-title font-display">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    {hud.bossName}
                    {hud.bossPhase2 && (
                      <span
                        style={{
                          padding: '1px 7px',
                          borderRadius: 999,
                          fontSize: 10,
                          fontWeight: 800,
                          background: 'linear-gradient(135deg, #dc2626, #f97316)',
                          color: '#fff',
                          letterSpacing: '0.06em',
                        }}
                      >
                        ⚡ PHASE 2
                      </span>
                    )}
                  </span>
                  <span>
                    {hud.bossHp} / {hud.bossMaxHp}
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill boss"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%`,
                    }}
                  />
                </div>
                <div className="boss-posture-wrap">
                  <div className={`boss-posture-track ${hud.bossStaggered ? 'staggered' : ''}`}>
                    <div
                      className="boss-posture-fill"
                      style={{
                        width: hud.bossStaggered ? '100%' : `${Math.round(hud.bossGuardRatio * 100)}%`,
                      }}
                    />
                  </div>
                  <span
                    className="boss-posture-label font-display"
                    style={{ color: hud.bossStaggered ? '#fef08a' : '#f59e0b' }}
                  >
                    {hud.bossStaggered
                      ? '✦ PHÁ THẾ! +35% SÁT THƯƠNG'
                      : `GIÁP THẾ ${Math.round(hud.bossGuardRatio * 100)}%`}
                  </span>
                </div>
              </div>
            ) : hud.mode === 'training' ? (
              <div className="training-bar font-display">
                <span style={{ fontSize: 11, color: '#7dd3fc', marginRight: 4 }}>DUMMY AI:</span>
                {(['stand', 'guard', 'combat'] as const).map((dm) => (
                  <button
                    key={dm}
                    className={`util-btn ${hud.trainingDummyMode === dm ? 'active' : ''}`}
                    style={{ padding: '4px 9px', fontSize: 11 }}
                    onClick={() => engineRef.current?.setTrainingDummyMode(dm)}
                  >
                    {dm === 'stand' ? 'Đứng yên' : dm === 'guard' ? 'Đỡ đòn' : 'Đánh thật'}
                  </button>
                ))}
                <button
                  className={`util-btn ${hud.playerHp / hud.playerMaxHp < 0.2 ? 'active' : ''}`}
                  style={{
                    padding: '4px 9px',
                    fontSize: 11,
                    borderColor: isAberrantTheme ? '#38bdf8' : 'rgba(192,132,252,0.55)',
                    color: isAberrantTheme ? '#e0f2fe' : '#e9d5ff',
                  }}
                  onClick={() => engineRef.current?.toggleLowHpTest()}
                  title="Bật/tắt máu dưới 20% để test Dị Thể (Nón Kasa + Mắt Xanh của ChinD)"
                >
                  Test &lt;20% HP
                </button>
              </div>
            ) : null}


            <div className="utility-bar">
              <details className="frame-monitor">
                <summary className="fps-badge font-display" title="Thông số hiệu năng">
                  {hud.fps || '–'} FPS
                </summary>
                <div className="frame-stats">
                  <div>Khung hình <b>{hud.frameStats.meanMs.toFixed(1)} ms</b></div>
                  <div>P95 <b>{hud.frameStats.p95Ms.toFixed(1)} ms</b></div>
                  <div>JS heap <b>{hud.frameStats.heapMiB == null ? 'N/A' : `${hud.frameStats.heapMiB} MiB`}</b></div>
                  <div>Canvas <b>{hud.frameStats.resolution.toFixed(2)}×</b></div>
                  {hud.mode === 'pvp_local' && (
                    <div>RTT relay <b>{pvpTransport === 'ws' && hud.pvpLocalPingMs > 0
                      ? `${hud.pvpLocalPingMs} ms` : 'N/A'}</b></div>
                  )}
                </div>
              </details>
              {(
                <>
                  <button
                    className={`util-btn armory-highlight ${matchInspectorOpen ? 'active' : ''}`}
                    onClick={() => setMatchInspectorOpen((prev) => !prev)}
                    title="Soi trang bị của bạn & đối thủ / Boss (Phím Tab hoặc U)"
                  >
                    <Eye size={14} /> Soi Đồ [Tab]
                  </button>
                  <button
                    className={`util-btn ${hud.paused ? 'active' : ''}`}
                    onClick={() => engineRef.current?.setPaused(!hud.paused)}
                  >
                    <Pause size={14} /> Tạm Dừng [Esc]
                  </button>
                  {hud.mode !== 'pvp_local' && (
                    <button
                      className="util-btn"
                      onClick={() => engineRef.current?.refillEnergy()}
                    >
                      <Sparkles size={14} /> Full Energy
                    </button>
                  )}
                  <button
                    className={`util-btn ${!hud.bgmMuted && !hud.muted ? 'active' : ''}`}
                    title={
                      hud.bgmLabel
                        ? `Nhạc nền: ${hud.bgmLabel} (Bấm để bật/tắt nhạc nền)`
                        : 'Bật/tắt Nhạc Nền (BGM)'
                    }
                    onClick={() => engineRef.current?.toggleBgmMute()}
                  >
                    <Music size={14} /> {hud.bgmMuted ? 'BGM Off' : hud.bgmLabel ?? 'BGM'}
                  </button>
                  {hud.bgmTrackCount > 1 && (
                    <button
                      className="util-btn"
                      title={`Chuyển bài nhạc (${hud.bgmTrackCount} bài)`}
                      onClick={() => engineRef.current?.nextBgmTrack()}
                    >
                      <SkipForward size={14} />
                    </button>
                  )}
                  <button
                    className="util-btn"
                    title="Bật/tắt toàn bộ âm thanh [N]"
                    onClick={() => engineRef.current?.toggleMute()}
                  >
                    {hud.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                  <button
                    className="util-btn"
                    onClick={() => engineRef.current?.restartGame()}
                  >
                    <RotateCcw size={14} />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Combo Counter */}
          {hud.combo > 1 && (
            <div ref={comboRef} className="combo-box">
              <div className="combo-num font-display">{hud.combo}</div>
              <div className="combo-label font-display">HIT COMBO</div>
            </div>
          )}

          {/* Event Banner */}
          <div ref={bannerRef} className="event-banner font-display">
            {bannerText}
          </div>

          {/* Local PvP Synchronized 3-2-1 Round Countdown */}
          {hud.mode === 'pvp_local' && hud.pvpLocalCountdown > 0 && (
            <div className="pvp-countdown-overlay font-display">
              <div className="pvp-countdown-num">{hud.pvpLocalCountdown}</div>
              <div className="pvp-countdown-sub">CHUẨN BỊ CHIẾN ĐẤU!</div>
            </div>
          )}

          {/* Hardcore Style Rank D-SSS Meter + Active Arena Modifier + [X] Finisher Prompt */}
          <StyleRankHud
            hud={hud}

            onTriggerFinisher={() => engineRef.current?.tryFinisher()}
          />




          {/* Bottom Skill Dock (Clean — no cluttered keybind legend) */}
          <div className="hud-bottom">
            {hud.coop?.active && (
              <div className={`coop-hud-card${hud.coop.partnerDowned ? ' downed' : ''}`}>
                <div className="coop-hud-top">
                  <span className="coop-hud-role">
                    CO-OP LAN · {hud.coop.role === 'host' ? 'CHỦ ĐỘI' : 'ĐỒNG ĐỘI'}
                  </span>
                  <span className="coop-hud-scale">{hud.coop.scaleLabel}</span>
                </div>
                <div className="coop-hud-partner">
                  <strong>{hud.coop.partnerName}</strong>
                  <span>{CHARACTER_DEFINITIONS[hud.coop.partnerHeroId]?.name ?? hud.coop.partnerHeroId}</span>
                  <span className="coop-hud-hp-num">
                    {hud.coop.partnerDowned
                      ? `GỤC NGÃ (${hud.coop.partnerBleedoutLeft}s)`
                      : `${hud.coop.partnerHp}/${hud.coop.partnerMaxHp}`}
                  </span>
                </div>
                <div className="coop-hud-hp-bar">
                  <div
                    className="coop-hud-hp-fill"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.coop.partnerHp / Math.max(1, hud.coop.partnerMaxHp)) * 100))}%`,
                      background: hud.coop.partnerDowned ? '#f59e0b' : '#34d399',
                    }}
                  />
                </div>
                {hud.coop.partnerDowned && (
                  <div className="coop-hud-alert">
                    LẠI GẦN / GIỮ [F] HỒI SINH ĐỒNG ĐỘI!
                    {hud.coop.reviveProgress > 0 && (
                      <div className="coop-revive-bar">
                        <div style={{ width: `${Math.round(hud.coop.reviveProgress * 100)}%` }} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {hud.coop?.active && hud.coop.selfDowned && (
              <div className="coop-downed-banner">
                <div>
                  BẠN ĐÃ GỤC NGÃ (còn {hud.coop.selfBleedoutLeft}s) — CHỜ ĐỒNG ĐỘI LẠI GẦN HỒI SINH!
                </div>
                {hud.coop.beingRevived && (
                  <div className="coop-revive-bar">
                    <div style={{ width: `${Math.round(hud.coop.reviveProgress * 100)}%` }} />
                  </div>
                )}
              </div>
            )}
            <div className="hud-alerts">
              {hud.mapPhysicsAlert && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: 'rgba(15, 23, 42, 0.86)',
                    border: `1px solid ${hud.mapPhysicsAlert.color}`,
                    color: hud.mapPhysicsAlert.color,
                    fontSize: '11px',
                    fontWeight: 800,
                    letterSpacing: '0.03em',
                    marginBottom: '4px',
                    boxShadow: `0 0 12px ${hud.mapPhysicsAlert.color}33`,
                  }}
                >
                  <span>{hud.mapPhysicsAlert.label}</span>
                  {typeof hud.mapPhysicsAlert.countdownSec === 'number' && (
                    <span style={{ color: '#f8fafc' }}>{hud.mapPhysicsAlert.countdownSec.toFixed(1)}s</span>
                  )}
                </div>
              )}
              {hud.hazardAlert.active && (
                <div className="hazard-alert-banner font-display" role="alert" aria-live="assertive">
                  <span>⚠ {hud.hazardAlert.label ?? 'Cảnh báo công trình sắp sập!'}</span>
                  <span className="hazard-alert-timer">{hud.hazardAlert.countdownSec.toFixed(1)}s</span>
                </div>
              )}
              {hud.activeMapDebuffs.length > 0 && (
                <div className="map-debuff-hud-strip font-display" aria-label="Hiệu ứng sân đang kích hoạt">
                  {hud.activeMapDebuffs.map((d) => (
                    <span
                      key={d.id}
                      className={`map-debuff-chip ${d.source === 'HARDCORE' ? 'hc' : d.source === 'HAZARD' ? 'hazard' : ''}`}
                      title={`${d.labelVi}: ${d.valueText}`}
                    >
                      {d.labelVi} <strong>{d.valueText}</strong>
                    </span>
                  ))}
                </div>
              )}
              {hud.skillLockActive && (
                <div className="skill-lock-banner font-display" role="status" aria-live="polite">
                  <span>{hud.skillLockLabel ?? 'Bị khóa chiêu'}</span>
                  <span className="skill-lock-timer">{hud.skillLockRemaining.toFixed(1)}s</span>
                </div>
              )}
            </div>
            <div className="skill-dock">
              <button
                className={`skill-card ${skillHint.basicHighlight}`}
                onClick={() => engineRef.current?.triggerAttackFromUi()}
              >
                <span className="skill-key font-display">LMB / J</span>
                {hud.isAirborne && <span className="air-tag font-display">AIR</span>}
                {isDenrai ? (
                  <Crosshair size={22} color={activeChar.accentHex} />
                ) : isAether ? (
                  <Sparkles size={22} color={activeChar.accentHex} />
                ) : (
                  <Swords size={22} color={activeChar.accentHex} />
                )}
                <span className="skill-name font-display">{skillHint.basicLabel}</span>
                {atkCdPct > 0 && !skillHint.basicHideCooldown && (
                  <>
                    <div className="skill-cd-bar" style={{ height: `${atkCdPct}%` }} />
                    <div className="skill-cd-overlay font-display">
                      {hud.attackCooldown.toFixed(1)}
                    </div>
                  </>
                )}
              </button>

              <button
                className={`skill-card ${
                  hud.deflectActive || hud.counterCritTimer > 0 ? 'ready-ult' : ''
                }`}
                style={{
                  borderColor:
                    hud.deflectActive || hud.counterCritTimer > 0
                      ? '#facc15'
                      : 'rgba(250, 204, 21, 0.36)',
                }}
                title="Phản đòn (K / C / Chuột Phải) — Gạt đòn vàng ✦ để Phá Thế & 100% Crit đòn kế!"
                onClick={() => engineRef.current?.triggerDeflectFromUi()}
              >
                <span className="skill-key font-display">K / RMB</span>
                <Shield
                  size={22}
                  color={hud.deflectActive || hud.counterCritTimer > 0 ? '#fef08a' : '#facc15'}
                />
                <span className="skill-name font-display">
                  {hud.counterCritTimer > 0 ? 'CRIT!' : 'PHẢN'}
                </span>
                {hud.deflectCooldown > 0 && !hud.deflectActive && (
                  <div className="skill-cd-overlay font-display">{hud.deflectCooldown.toFixed(1)}</div>
                )}
              </button>

              <button
                className="skill-card"
                onClick={() => engineRef.current?.triggerDodgeFromUi()}
              >
                <span className="skill-key font-display">SHIFT</span>
                <Shield size={22} color="#38bdf8" />
                <span className="skill-name font-display">{skillHint.dodgeLabel}</span>
                {hud.dodgeCooldown > 0 && (
                  <div className="skill-cd-overlay font-display">{hud.dodgeCooldown}</div>
                )}
              </button>

              <button
                className={`skill-card ${skillHint.skillEHighlight} ${
                  hud.skillLockActive && hud.lockedSkills.includes('E') ? 'skill-locked' : ''
                }`}
                onClick={() => engineRef.current?.triggerSkillEFromUi()}
              >
                <span className="skill-key font-display">E</span>
                {skillHint.skillEShowAirTag && <span className="air-tag font-display">AIR</span>}
                <Zap size={22} color={activeChar.accentHex} />
                <span className="skill-name font-display">{skillHint.skillELabel}</span>
                {hud.skillLockActive && hud.lockedSkills.includes('E') ? (
                  <div className="skill-lock-overlay font-display">
                    <span>KHÓA</span>
                    <small>{hud.skillLockRemaining.toFixed(1)}s</small>
                  </div>
                ) : hud.skillECooldown > 0 && !skillHint.skillEHideCooldown ? (
                  <div className="skill-cd-overlay font-display">{hud.skillECooldown}</div>
                ) : null}
              </button>

              <button
                className={`skill-card ${skillHint.ultHighlight ? 'ready-ult' : ''} ${
                  hud.skillLockActive && hud.lockedSkills.includes('Q') ? 'skill-locked' : ''
                }`}
                onClick={() => engineRef.current?.triggerSkillQFromUi()}
              >
                <span className="skill-key font-display">Q</span>
                <Flame
                  size={24}
                  color={skillHint.skillQIconActive ? '#fde047' : '#fb7185'}
                />
                <span className="skill-name font-display">{skillHint.skillQLabel}</span>
                {hud.skillLockActive && hud.lockedSkills.includes('Q') ? (
                  <div className="skill-lock-overlay font-display">
                    <span>KHÓA</span>
                    <small>{hud.skillLockRemaining.toFixed(1)}s</small>
                  </div>
                ) : !skillHint.skillQHideOverlay ? (
                  <div className="skill-cd-overlay font-display">
                    {hud.skillQCooldown > 0 ? hud.skillQCooldown : `${hud.energy}%`}
                  </div>
                ) : null}
              </button>

              {skillHint.extraButtons.map((btn) => {
                const Icon = EXTRA_SKILL_ICONS[btn.icon];
                return (
                  <button
                    key={btn.id}
                    className={`skill-card ${btn.highlight}`}
                    onClick={() =>
                      btn.action === 'skillF'
                        ? engineRef.current?.virtualSkillF()
                        : engineRef.current?.triggerGrabThrowFromUi()
                    }
                    title={btn.title}
                  >
                    <span className="skill-key font-display">{btn.keyLabel}</span>
                    <Icon size={22} color={btn.iconColor} />
                    <span className="skill-name font-display">{btn.label}</span>
                    {btn.overlayText && (
                      <div
                        className="skill-cd-overlay font-display"
                        style={btn.overlaySmall ? { fontSize: 11 } : undefined}
                      >
                        {btn.overlayText}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3-ACT ROGUELIKE EXPEDITION MAP / EVENT / VICTORY ==================== */}
      {hud.phase === 'playing' &&
        hud.expedition?.active &&
        hud.expedition.screen !== 'combat' &&
        !(hud.pendingRelicChoices && hud.pendingRelicChoices.length > 0) &&
        !(hud.pendingMutationChoices && hud.pendingMutationChoices.length > 0) && (
          <ExpeditionOverlay
            hud={hud}
            onSelectNode={(nodeId) => engineRef.current?.selectExpeditionNode(nodeId)}
            onChooseEvent={(optId) => engineRef.current?.chooseExpeditionEvent(optId)}
            onRestartExpedition={() => engineRef.current?.restartGame()}
            onReturnLobby={() => engineRef.current?.returnToLobby()}
          />
        )}

      {/* ==================== EXPEDITION MUTATION DRAFT MODAL (1 OF 3) ==================== */}
      {hud.phase === 'playing' &&
        !(hud.pendingRelicChoices && hud.pendingRelicChoices.length > 0) &&
        hud.pendingMutationChoices &&
        hud.pendingMutationChoices.length > 0 && (
          <div className="center-overlay">
            <div className="armory-modal" style={{ maxWidth: 840 }}>
              <div className="armory-header">
                <div>
                  <div
                    className="armory-title font-display"
                    style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#38bdf8' }}
                  >
                    <Sparkles size={22} /> CHỌN BIẾN DỊ KỸ NĂNG (ĐỘT KÍCH)
                  </div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 2 }}>
                    Thay đổi cơ chế chiến đấu riêng cho lượt Đột Kích này
                  </div>
                </div>
                <span className="souls-pill font-display" style={{ borderColor: '#38bdf8', color: '#7dd3fc' }}>
                  ĐÃ CHỌN: {hud.expedition?.activeMutations?.length ?? 0}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 14,
                  marginTop: 14,
                }}
              >
                {hud.pendingMutationChoices.map((mut) => (
                  <button
                    key={mut.id}
                    type="button"
                    onClick={() => engineRef.current?.pickExpeditionMutation(mut.id)}
                    className="upgrade-card"
                    style={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: `${mut.accentHex}99`,
                      background: 'rgba(15, 23, 42, 0.92)',
                      padding: '14px',
                      borderRadius: '12px',
                    }}
                  >
                    <div style={{ fontSize: '10px', fontWeight: 800, color: mut.accentHex, letterSpacing: '0.08em' }}>
                      {mut.tag.toUpperCase()}
                    </div>
                    <div className="font-display" style={{ fontSize: '15px', color: '#f8fafc', marginTop: '4px' }}>
                      {mut.name}
                    </div>
                    <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '6px', lineHeight: 1.45 }}>
                      {mut.shortDesc}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

      {/* ==================== ROGUELIKE RELIC DRAFT MODAL (1 OF 3) ==================== */}
      {hud.phase === 'playing' &&
        hud.pendingRelicChoices &&
        hud.pendingRelicChoices.length > 0 && (
          <div className="center-overlay">
            <div className="armory-modal" style={{ maxWidth: 820 }}>
              <div className="armory-header">
                <div>
                  <div
                    className="armory-title font-display"
                    style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fde047' }}
                  >
                    <Gem size={22} /> CHỌN CỔ VẬT
                  </div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 2 }}>
                    Chọn 1 trong 3 Cổ Vật cho lượt chơi này
                  </div>
                </div>
                <span className="souls-pill font-display">
                  ĐANG CÓ: {hud.activeRelics.length}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 14,
                  marginTop: 14,
                }}
              >
                {hud.pendingRelicChoices.map((relic) => {
                  const rarityLabel =
                    relic.rarity === 'epic'
                      ? 'SỬ THI'
                      : relic.rarity === 'rare'
                      ? 'HIẾM'
                      : 'THƯỜNG';
                  return (
                    <button
                      key={relic.id}
                      onClick={() => engineRef.current?.chooseRelic(relic.id)}
                      className="upgrade-card"
                      style={{
                        textAlign: 'left',
                        cursor: 'pointer',
                        borderColor: `${relic.accentHex}88`,
                        boxShadow: `0 0 18px ${relic.accentHex}24`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 12,
                        transition: 'transform 0.14s ease, box-shadow 0.14s ease',
                      }}
                    >
                      <div>
                        <div
                          className="font-display"
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            letterSpacing: '0.08em',
                            color: relic.accentHex,
                            marginBottom: 6,
                          }}
                        >
                          ✦ {rarityLabel}
                        </div>
                        <div
                          className="font-display"
                          style={{
                            fontSize: 18,
                            fontWeight: 700,
                            color: '#f8fafc',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 7,
                          }}
                        >
                          <Gem size={17} color={relic.accentHex} /> {relic.name}
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            color: '#cbd5e1',
                            marginTop: 8,
                            lineHeight: 1.45,
                          }}
                        >
                          {relic.shortDesc}
                        </div>
                      </div>
                      <div
                        className="upgrade-btn font-display"
                        style={{
                          textAlign: 'center',
                          background: `linear-gradient(135deg, ${relic.accentHex}dd, ${relic.accentHex}99)`,
                          color: '#090d16',
                          fontWeight: 800,
                        }}
                      >
                        CHỌN
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      {/* ==================== MOBA-STYLE IN-MATCH GEAR INSPECTOR [TAB] ==================== */}
      {hud.phase === 'playing' && matchInspectorOpen && (
        <MatchGearCompareModal
          characterId={hud.characterId}
          playerLoadout={hud.activeLoadout}
          playerLevel={hud.mode === 'pvp_local' ? hud.playerHeroLevel : undefined}
          opponentGear={hud.opponentGear}
          onClose={() => setMatchInspectorOpen(false)}
        />
      )}

      {/* ==================== CAMPAIGN STAGE VICTORY / MAP UNLOCKED ==================== */}
      {hud.phase === 'playing' && hud.campaignVictory && (() => {
        const cv = hud.campaignVictory;
        const clearedArena = ARENA_THEMES.find((t) => t.id === cv.mapId) ?? ARENA_THEMES[0];
        const unlockedArena = cv.unlockedNextMapId
          ? ARENA_THEMES.find((t) => t.id === cv.unlockedNextMapId) ?? null
          : null;
        return (
          <div className="center-overlay post-match-overlay">
            <div className="cmp-victory-card cmp-victory-card--summary" style={{ borderColor: `${clearedArena.accentHex}88` }}>
              <div className="cmp-victory-kicker font-display" style={{ color: clearedArena.accentHex }}>
                {clearedArena.name} · {cv.difficulty === 'HARDCORE' ? 'HARDCORE' : 'THƯỜNG'} · STAGE {cv.stage}/{STAGES_PER_MAP} HOÀN THÀNH
                {hud.terrainSeed > 0 ? ` · SEED #${hud.terrainSeed}` : ''}
              </div>
              <h2 className="cmp-victory-title font-display">VƯỢT ẢI THÀNH CÔNG!</h2>

              {unlockedArena && cv.difficulty === 'NORMAL' && (
                <div className="cmp-unlock-banner font-display">
                  <Sparkles size={16} color="#fde047" />
                  <span>ĐÃ MỞ KHÓA BẢN ĐỒ MỚI: {unlockedArena.name.toUpperCase()}!</span>
                </div>
              )}

              <div className="cmp-victory-stats font-display">
                <div>
                  <span>HẠNG STYLE</span>
                  <strong style={{ color: '#facc15' }}>{cv.peakStyle}</strong>
                </div>
                <div>
                  <span>SOULS THƯỞNG</span>
                  <strong style={{ color: '#4ade80' }}>+{cv.soulsEarned}</strong>
                </div>
                <div>
                  <span>TRẠNG THÁI</span>
                  <strong>{cv.isFirstClear ? 'LẦN ĐẦU' : 'VƯỢT LẠI'}</strong>
                </div>
              </div>

              {cv.materialDrop && (cv.materialDrop.cores > 0 || cv.materialDrop.rubies > 0) && (
                <div className="mat-drop-banner font-display" aria-label="Nguyên liệu Chuyên Môn nhận được">
                  <span className="mat-drop-label">NGUYÊN LIỆU CHUYÊN MÔN</span>
                  <div className="mat-drop-items">
                    {cv.materialDrop.cores > 0 && (
                      <div className="mat-drop-chip cores">
                        <img src={SPECIALIZATION_MATERIAL_ASSETS.cores} alt="Thạch Anh Hư Không" />
                        <strong>+{cv.materialDrop.cores}</strong>
                        <span>Thạch Anh Hư Không</span>
                      </div>
                    )}
                    {cv.materialDrop.rubies > 0 && (
                      <div className="mat-drop-chip rubies">
                        <img src={SPECIALIZATION_MATERIAL_ASSETS.rubies} alt="Hồng Ngọc Chiến Trận" />
                        <strong>+{cv.materialDrop.rubies}</strong>
                        <span>Hồng Ngọc Chiến Trận</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <PostMatchSummaryChart
                summary={hud.matchSummary}
                heroName={CHARACTER_DEFINITIONS[hud.characterId].name}
              />

              <div className="cmp-victory-actions">
                {cv.difficulty === 'HARDCORE' && cv.unlockedNextStage === null && !unlockedArena &&
                  (cv.stage < STAGES_PER_MAP || cv.mapId !== 'astral_void_spire') && (
                  <button type="button" className="util-btn font-display" disabled>
                    <Lock size={15} /> Vượt ải Thường để mở đường
                  </button>
                )}
                {cv.unlockedNextStage !== null && (
                  <button
                    type="button"
                    className="cta-btn font-display"
                    onClick={() => engineRef.current?.startCampaignStage(cv.mapId, cv.unlockedNextStage!, undefined, cv.difficulty)}
                  >
                    <Play size={17} fill="currentColor" /> STAGE {cv.unlockedNextStage} TIẾP THEO
                  </button>
                )}
                {cv.unlockedNextStage === null && unlockedArena && (
                  <button
                    type="button"
                    className="cta-btn font-display"
                    onClick={() => engineRef.current?.startCampaignStage(unlockedArena.id, 1, undefined, cv.difficulty)}
                  >
                    <Play size={17} fill="currentColor" /> SANG {unlockedArena.name.toUpperCase()} — STAGE 1
                  </button>
                )}
                <button
                  type="button"
                  className="util-btn active font-display"
                  style={{ padding: '11px 18px' }}
                  onClick={() => {
                    engineRef.current?.dismissCampaignVictory();
                    engineRef.current?.returnToLobby();
                    navigateLobby('map_select');
                  }}
                >
                  <Trophy size={15} /> Về Bản Đồ Chiến Dịch
                </button>
                <button
                  type="button"
                  className="util-btn font-display"
                  style={{ padding: '11px 16px' }}
                  onClick={() => engineRef.current?.startCampaignStage(cv.mapId, cv.stage, undefined, cv.difficulty)}
                >
                  <RotateCcw size={14} /> Đánh Lại
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== EXPANSION MAPS 6–8 VICTORY POPUP (PHASE 5) ==================== */}
      {hud.phase === 'playing' && hud.expansionVictory && (() => {
        const ev = hud.expansionVictory;
        const mapCfg = EXPANSION_MAP_BY_ID[ev.mapId];
        const mr = ev.milestoneReward;
        const gearRarityMeta = ev.gearDrop
          ? RARITY_META[ev.gearDrop.rarity as keyof typeof RARITY_META]
          : null;
        return (
          <div className="center-overlay post-match-overlay">
            <div
              className="cmp-victory-card cmp-victory-card--summary"
              style={{ borderColor: ev.mode === 'HARDCORE' ? 'rgba(244, 63, 94, 0.72)' : `${mapCfg.accentHex}88` }}
            >
              <div className="cmp-victory-kicker font-display" style={{ color: ev.mode === 'HARDCORE' ? '#fb7185' : mapCfg.accentHex }}>
                {mapCfg.name} · STAGE {ev.stage}/{mapCfg.stageCount} · {ev.mode === 'HARDCORE' ? 'HARDCORE' : 'THƯỜNG'}
              </div>
              <h2 className="cmp-victory-title font-display">
                {mr ? 'PHẦN THƯỞNG MỐC HARDCORE!' : 'VƯỢT ẢI THÀNH CÔNG!'}
              </h2>

              {ev.duplicateMessageVi && (
                <div
                  className="cmp-unlock-banner font-display"
                  style={{
                    borderColor: 'rgba(250, 204, 21, 0.65)',
                    background: 'rgba(113, 63, 18, 0.35)',
                    color: '#fef08a',
                  }}
                >
                  <Sparkles size={16} color="#fde047" />
                  <span>{ev.duplicateMessageVi}</span>
                </div>
              )}

              {mr && !ev.duplicateMessageVi && mr.kind === 'FULL_HERO' && mr.heroName && (
                <div className="cmp-unlock-banner font-display">
                  <Sparkles size={16} color="#fde047" />
                  <span>
                    NHẬN TƯỚNG MỚI [{mr.heroTier}]: {mr.heroName.toUpperCase()}!
                  </span>
                </div>
              )}

              <div className="cmp-victory-stats font-display">
                {mr ? (
                  <>
                    <div>
                      <span>LOẠI THƯỞNG MỐC</span>
                      <strong style={{ color: '#fde047' }}>
                        {mr.kind === 'SOULS'
                          ? 'SOULS LỚN'
                          : mr.kind === 'SHARDS'
                          ? `MẢNH [${mr.heroTier}]`
                          : mr.kind === 'EMERALDS'
                          ? 'NGỌC LỤC BẢO'
                          : mr.isDuplicate
                          ? `QUY ĐỔI [${mr.heroTier}]`
                          : `TƯỚNG [${mr.heroTier}]`}
                      </strong>
                    </div>
                    <div>
                      <span>PHẦN THƯỞNG</span>
                      <strong style={{ color: mr.kind === 'EMERALDS' ? '#34d399' : '#4ade80' }}>
                        {mr.kind === 'SOULS' && `+${mr.soulsEarned} Souls`}
                        {mr.kind === 'SHARDS' && `+${mr.shardAmount} mảnh ${mr.heroName ?? ''}`}
                        {mr.kind === 'EMERALDS' && `+${mr.emeraldsEarned} Ngọc`}
                        {mr.kind === 'FULL_HERO' &&
                          (mr.isDuplicate
                            ? `+${mr.conversionShards} mảnh & +${mr.conversionSouls} Souls`
                            : mr.heroName ?? 'Tướng mới')}
                      </strong>
                    </div>
                    <div>
                      <span>HẠNG STYLE</span>
                      <strong style={{ color: '#facc15' }}>{ev.peakStyle}</strong>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <span>SOULS THƯỞNG</span>
                      <strong style={{ color: '#4ade80' }}>+{ev.soulsEarned}</strong>
                    </div>
                    <div>
                      <span>TRANG BỊ RƠI</span>
                      <strong style={{ color: gearRarityMeta?.color ?? '#38bdf8' }}>
                        {ev.gearDrop ? ev.gearDrop.gearName : '—'}
                      </strong>
                    </div>
                    <div>
                      <span>NGỌC LỤC BẢO</span>
                      <strong style={{ color: '#94a3b8' }}>0 (Chỉ mốc HC)</strong>
                    </div>
                  </>
                )}
              </div>

              {ev.materialDrop && (ev.materialDrop.cores > 0 || ev.materialDrop.rubies > 0) && (
                <div className="mat-drop-banner font-display" aria-label="Nguyên liệu Chuyên Môn nhận được">
                  <span className="mat-drop-label">NGUYÊN LIỆU CHUYÊN MÔN</span>
                  <div className="mat-drop-items">
                    {ev.materialDrop.cores > 0 && (
                      <div className="mat-drop-chip cores">
                        <img src={SPECIALIZATION_MATERIAL_ASSETS.cores} alt="Thạch Anh Hư Không" />
                        <strong>+{ev.materialDrop.cores}</strong>
                        <span>Thạch Anh Hư Không</span>
                      </div>
                    )}
                    {ev.materialDrop.rubies > 0 && (
                      <div className="mat-drop-chip rubies">
                        <img src={SPECIALIZATION_MATERIAL_ASSETS.rubies} alt="Hồng Ngọc Chiến Trận" />
                        <strong>+{ev.materialDrop.rubies}</strong>
                        <span>Hồng Ngọc Chiến Trận</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <PostMatchSummaryChart
                summary={hud.matchSummary}
                heroName={CHARACTER_DEFINITIONS[hud.characterId].name}
              />

              <div className="cmp-victory-actions">
                {ev.mode === 'HARDCORE' && ev.unlockedNextStage === null && ev.stage < 20 && (
                  <button type="button" className="util-btn font-display" disabled>
                    <Lock size={15} /> Vượt ải Thường để mở đường
                  </button>
                )}
                {ev.unlockedNextStage !== null && (
                  <button
                    type="button"
                    className="cta-btn font-display"
                    onClick={() => engineRef.current?.activateExpansionStage(ev.mapId, ev.unlockedNextStage!, ev.mode)}
                  >
                    <Play size={17} fill="currentColor" /> STAGE {ev.unlockedNextStage} TIẾP THEO
                  </button>
                )}
                <button
                  type="button"
                  className="util-btn active font-display"
                  style={{ padding: '11px 18px' }}
                  onClick={() => {
                    engineRef.current?.dismissExpansionVictory();
                    navigateLobby('map_select');
                  }}
                >
                  <Trophy size={15} /> Về Bản Đồ Chiến Dịch
                </button>
                <button
                  type="button"
                  className="util-btn font-display"
                  style={{ padding: '11px 16px' }}
                  onClick={() => engineRef.current?.activateExpansionStage(ev.mapId, ev.stage, ev.mode)}
                >
                  <RotateCcw size={14} /> Đánh Lại
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== PAUSE MODAL (ESC) ==================== */}
      {hud.phase === 'playing' && hud.mode === 'pvp_local' && hud.paused && (
        <div className="center-overlay">
          <div className="armory-modal" style={{ maxWidth: 460 }}>
            <div className="armory-title font-display">PVP TẠM DỪNG</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
              <button className="cta-btn" onClick={() => engineRef.current?.setPaused(false)}>
                <Play size={17} fill="currentColor" /> TIẾP TỤC [ESC]
              </button>
              <button className="util-btn" onClick={waitInPvpRoom}>
                <Users size={16} /> VỀ PHÒNG CHỜ
              </button>
              <button className="util-btn" onClick={leavePvpRoom}>
                <Home size={16} /> RỜI PHÒNG
              </button>
            </div>
          </div>
        </div>
      )}
      {hud.phase === 'playing' && hud.mode !== 'pvp_local' && hud.paused && !hud.pendingRelicChoices && !hud.campaignVictory && !hud.expansionVictory && (
        <div className="center-overlay">
          <div className="armory-modal" style={{ maxWidth: 460 }}>
            <div className="armory-header">
              <div>
                <div className="armory-title font-display">TẠM DỪNG · {activeChar.name}</div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  Về Sảnh để đổi tướng, phối đồ hoặc mở Shop
                  {hud.terrainSeed > 0 ? ` · Seed #${hud.terrainSeed}` : ''}
                </div>
              </div>
              <span className="souls-pill font-display">✦ {hud.souls}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
              <button
                className="cta-btn"
                style={{ width: '100%' }}
                onClick={() => engineRef.current?.setPaused(false)}
              >
                <Play size={17} fill="currentColor" /> TIẾP TỤC [ESC]
              </button>
              <button
                className="util-btn armory-highlight"
                style={{ justifyContent: 'center', padding: '10px 14px' }}
                onClick={() => {
                  engineRef.current?.setPaused(false);
                  setMatchInspectorOpen(true);
                }}
              >
                <Eye size={15} /> Soi Đồ 2 Bên [Tab]
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  className="util-btn"
                  style={{ justifyContent: 'center', padding: '10px 12px' }}
                  onClick={() => engineRef.current?.restartGame()}
                >
                  <RotateCcw size={14} /> Đánh Lại
                </button>
                <button
                  className="util-btn"
                  style={{ justifyContent: 'center', padding: '10px 12px' }}
                  onClick={() => engineRef.current?.returnToLobby()}
                >
                  <Home size={14} /> Về Sảnh
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== GAME OVER / DUEL / PVP LOCAL RESULT ==================== */}
      {hud.phase === 'gameover' && (
        <div className="center-overlay post-match-overlay">
          <div className="title-badge font-display">
            {hud.mode === 'pvp_local'
              ? `PVP LOCAL REALTIME • PHÒNG #${hud.pvpLocalRoomId ?? '---'}`
              : hud.mode === 'duel'
              ? '1v1 HERO DUEL RESULT'
              : hud.terrainSeed > 0
              ? `BATTLE ENDED • SEED #${hud.terrainSeed}`
              : 'BATTLE ENDED'}
          </div>
          <h1
            className="hero-title font-display"
            style={
              (hud.mode === 'duel' || hud.mode === 'pvp_local') && hud.duelWinner === 'player'
                ? { color: '#fde047', textShadow: '0 0 28px rgba(250,204,21,0.55)' }
                : undefined
            }
          >
            {hud.mode === 'pvp_local' && !hud.duelWinner
              ? 'TRẬN GIÁN ĐOẠN'
              : hud.mode === 'pvp_local'
              ? hud.duelWinner === 'player' ? 'CHIẾN THẮNG' : 'THẤT BẠI'
              : hud.mode === 'duel'
              ? hud.duelWinner === 'player'
                ? 'VICTORY!'
                : 'DEFEATED'
              : 'DEFEATED'}
          </h1>
          {hud.mode === 'pvp_local' && hud.pvpLocalDisconnected && (
            <p role="status">{pvpError ?? 'Đối thủ đã về phòng chờ.'}</p>
          )}
          <div className="stats-row font-display">
            {hud.mode === 'duel' || hud.mode === 'pvp_local' ? (
              <>
                <div className="stat-card">
                  <div className="stat-value">
                    {hud.duelPlayerRounds} - {hud.duelAiRounds}
                  </div>
                  <div className="stat-label">
                    BO{hud.mode === 'pvp_local' ? hud.pvpLocalBestOf : 3} SCORE
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">
                    {hud.mode === 'pvp_local'
                      ? `${hud.pvpLocalOpponentName ?? 'P2'} (${CHARACTER_DEFINITIONS[hud.duelOpponentId].name})`
                      : CHARACTER_DEFINITIONS[hud.duelOpponentId].name}
                  </div>
                  <div className="stat-label">
                    {hud.mode === 'pvp_local' ? 'ĐỐI THỦ' : 'OPPONENT AI'}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{hud.maxCombo}</div>
                  <div className="stat-label">MAX COMBO</div>
                </div>
              </>
            ) : (
              <>
                <div className="stat-card">
                  <div className="stat-value">
                    {hud.mode === 'expedition'
                      ? `C${hud.expedition?.act ?? 1}-${Math.max(1, hud.expedition?.stage ?? 1)}`
                      : hud.mode === 'campaign'
                      ? `S${hud.campaignStage}/${STAGES_PER_MAP}`
                      : hud.wave}
                  </div>
                  <div className="stat-label">{hud.mode === 'expedition' ? 'CHƯƠNG - TẦNG' : 'STAGE'}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{hud.defeated}</div>
                  <div className="stat-label">ENEMIES KO</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{hud.maxCombo}</div>
                  <div className="stat-label">MAX COMBO</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value" style={{ color: '#facc15' }}>
                    {hud.style.peakGrade}
                  </div>
                  <div className="stat-label">PEAK STYLE</div>
                </div>
              </>
            )}
          </div>
          {hud.mode !== 'duel' && hud.mode !== 'pvp_local' && (hud.runMaterialDrop.cores > 0 || hud.runMaterialDrop.rubies > 0) && (
            <div className="mat-drop-banner mat-drop-banner--gameover font-display" aria-label="Nguyên liệu Chuyên Môn nhận được trong trận">
              <span className="mat-drop-label">NGUYÊN LIỆU CHUYÊN MÔN ĐÃ NHẬN</span>
              <div className="mat-drop-items">
                {hud.runMaterialDrop.cores > 0 && (
                  <div className="mat-drop-chip cores">
                    <img src={SPECIALIZATION_MATERIAL_ASSETS.cores} alt="Thạch Anh Hư Không" />
                    <strong>+{hud.runMaterialDrop.cores}</strong>
                    <span>Thạch Anh Hư Không</span>
                  </div>
                )}
                {hud.runMaterialDrop.rubies > 0 && (
                  <div className="mat-drop-chip rubies">
                    <img src={SPECIALIZATION_MATERIAL_ASSETS.rubies} alt="Hồng Ngọc Chiến Trận" />
                    <strong>+{hud.runMaterialDrop.rubies}</strong>
                    <span>Hồng Ngọc Chiến Trận</span>
                  </div>
                )}
              </div>
            </div>
          )}
          {hud.mode === 'pvp_local' && pvpReward && pvpRewardGear && (
            <div className="stats-row font-display" aria-label="Thưởng thắng PvP" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
              <div className="stat-card">
                <div className="stat-value">+{pvpReward.souls.toLocaleString('vi-VN')}</div>
                <div className="stat-label">SOULS</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{ color: '#4ade80' }}>+{pvpReward.emeralds}</div>
                <div className="stat-label">NGỌC LỤC BẢO</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{ color: RARITY_META[pvpRewardGear.rarity].color, fontSize: 19 }}>
                  {pvpRewardGear.name}
                </div>
                <div className="stat-label">TRANG BỊ • {RARITY_META[pvpRewardGear.rarity].labelVi}</div>
              </div>
            </div>
          )}
          <PostMatchSummaryChart
            summary={hud.matchSummary}
            heroName={CHARACTER_DEFINITIONS[hud.characterId].name}
          />
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            {hud.mode === 'pvp_local' ? (
              <>
                <button className="cta-btn" disabled={!pvpRoom?.opponent} onClick={() => localPvpClient.requestRematch()}>
                  <RotateCcw size={19} /> TÁI ĐẤU NGAY
                </button>
                <button
                  className="util-btn active"
                  style={{ padding: '12px 20px', fontSize: 14 }}
                  disabled={!pvpRoom}
                  onClick={waitInPvpRoom}
                >
                  <Users size={16} /> VỀ PHÒNG CHỜ
                </button>
                <button
                  className="util-btn"
                  style={{ padding: '12px 20px', fontSize: 14 }}
                  onClick={leavePvpRoom}
                >
                  <Home size={16} /> RỜI PHÒNG
                </button>
              </>
            ) : (
              <>
                <button className="cta-btn" onClick={() => engineRef.current?.restartGame()}>
                  <RotateCcw size={19} /> {hud.mode === 'duel' ? 'TÁI ĐẤU NGAY' : 'ĐÁNH LẠI NGAY'}
                </button>
                {hud.mode === 'campaign' && (
                  <button
                    className="util-btn active"
                    style={{ padding: '12px 20px', fontSize: 15 }}
                    onClick={() => {
                      engineRef.current?.returnToLobby();
                      navigateLobby('map_select');
                    }}
                  >
                    <Trophy size={17} /> VỀ BẢN ĐỒ
                  </button>
                )}
                <button
                  className="util-btn"
                  style={{ padding: '12px 22px', fontSize: 15 }}
                  onClick={() => engineRef.current?.returnToLobby()}
                >
                  <Home size={18} /> VỀ SẢNH
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== LOCAL REALTIME PVP ROOM & MINI-LOL DRAFT MODAL ==================== */}
      <PvpLocalModal
        open={pvpModalOpen}
        room={pvpRoom}
        transport={pvpTransport}
        pingMs={pvpPingMs}
        errorMsg={pvpError}
        defaultHeroId={hud.characterId}
        defaultArenaTheme={hud.arenaTheme}
        initialJoinRoomId={initialRoomCode}
        getLoadoutForHero={(heroId) => engineRef.current?.getPvpLoadout(heroId) ?? null}
        onClearError={() => setPvpError(null)}
        onClose={() => setPvpModalOpen(false)}
      />
    </div>
  );
}
