import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Bone,
  BookOpen,
  Crosshair,
  Eye,
  Flame,
  Gem,
  Hand,
  Home,
  Maximize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  SkipForward,
  Sparkles,
  Star,
  Swords,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  ARENA_THEMES,
} from './game/arena';
import {
  CHARACTER_DEFINITIONS,
  MAX_DIFFICULTY_STARS,
} from './game/classes';
import { StickmanGameEngine } from './game/engine';
import { RELIC_CATALOG } from './game/features/relicsAndSave';
import { INITIAL_HUD } from './game/features/hudDefaults';
import { computeHeroStatsWithLoadout } from './game/features/gearEngine';
import { ArmoryOverlay } from './components/ArmoryOverlay';
import { ShopGachaOverlay } from './components/ShopGachaOverlay';
import { HudGearStrip, MatchGearCompareModal } from './components/MatchGearInspector';
import { NewHeroStatusPills } from './components/NewHeroStatusPills';
import { PvpLocalModal } from './components/PvpLocalModal';
import { MobileAovControls } from './components/MobileAovControls';
import { MobileLobbyOverlay } from './components/MobileLobbyOverlay';
import { BattleHubOverlay, LobbyRoute } from './components/BattleHubOverlay';
import { CampaignMapPage } from './components/CampaignMapPage';
import { ExpeditionOverlay } from './components/ExpeditionOverlay';
import { StyleRankHud } from './components/StyleRankHud';
import { BestiaryOverlay } from './components/BestiaryOverlay';
import { BESTIARY_LIST } from './game/features/bestiaryCatalog';
import { localPvpClient } from './game/features/localPvpClient';
import { PvpRoomView, PvpTransportKind } from './game/features/localPvpTypes';
import { HudSnapshot } from './game/types';
import { TierBadge } from './components/TierBadge';

function DifficultyStars({
  stars,
  size = 11,
  showScore = true,
}: {
  stars: number;
  size?: number;
  showScore?: boolean;
}) {
  const isExtreme = stars >= 6;
  return (
    <span className="diff-stars" title={`Độ khó ${stars}/${MAX_DIFFICULTY_STARS} sao`}>
      {Array.from({ length: MAX_DIFFICULTY_STARS }).map((_, i) => (
        <Star
          key={i}
          size={size}
          className={`diff-star ${i < stars ? 'filled' : ''} ${isExtreme ? 'extreme' : ''}`}
        />
      ))}
      {showScore && (
        <span className={`diff-score font-display ${isExtreme ? 'extreme' : ''}`}>
          {stars}/{MAX_DIFFICULTY_STARS}
        </span>
      )}
    </span>
  );
}

export default function App() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StickmanGameEngine | null>(null);
  const comboRef = useRef<HTMLDivElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const lastEventIdRef = useRef<number>(0);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [bannerText, setBannerText] = useState('');

  // Armory, Shop/Gacha, In-Match Gear Inspector, Lobby Router (Battle Hub & Map Router), Local PvP
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [bestiaryOpen, setBestiaryOpen] = useState(false);
  const [matchInspectorOpen, setMatchInspectorOpen] = useState(false);
  const [lobbyRoute, setLobbyRoute] = useState<LobbyRoute>(() => {
    if (typeof window === 'undefined') return 'home';
    const hash = window.location.hash;
    if (hash === '#/battle/maps') return 'map_select';
    if (hash === '#/battle') return 'battle_modes';
    return 'home';
  });

  const navigateLobby = (next: LobbyRoute) => {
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
  };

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

  // Auto-detect mobile/touch device: Mobile uses native mobile lobby & touch controls, PC uses PC UI!
  const [isMobileDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const shortEdge = Math.min(window.innerWidth, window.innerHeight);
    return coarse || (touch && shortEdge <= 820);
  });

  // Lock out mobile browser pinch-zoom / gesture-zoom so it behaves like a native fullscreen game
  useEffect(() => {
    if (!isMobileDevice) return;
    const blockGesture = (e: Event) => e.preventDefault();
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    return () => {
      document.removeEventListener('gesturestart', blockGesture);
      document.removeEventListener('gesturechange', blockGesture);
    };
  }, [isMobileDevice]);

  const toggleFullscreen = () => {
    const doc = document;
    if (!doc.fullscreenElement) {
      doc.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      doc.exitFullscreen?.().catch(() => {});
    }
  };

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
        if (room && (room.phase === 'draft' || room.phase === 'reveal')) {
          setArmoryOpen(false);
          setShopOpen(false);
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
        setShopOpen(false);
        engineRef.current?.startLocalPvpMatch(payload);
      },
      onCombatPacket: (packet) => {
        engineRef.current?.handleLocalPvpPacket(packet);
      },
    });
    localPvpClient.connect();
    return () => {
      localPvpClient.disconnect();
    };
  }, []);

  useEffect(() => {
    if (hud.phase !== 'lobby') {
      setArmoryOpen(false);
      setShopOpen(false);
      setBestiaryOpen(false);
    }
    if (hud.phase !== 'playing') {
      setMatchInspectorOpen(false);
    }
  }, [hud.phase]);

  // Toggle Solo Hero Showcase mode (hides Lobby Dummy, frames Hero on Left 1/5 with Hero-Colored Spotlight)
  useEffect(() => {
    engineRef.current?.setShowcaseMode(hud.phase === 'lobby' && armoryOpen);
  }, [hud.phase, armoryOpen]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Tab' && hud.phase === 'playing') {
        e.preventDefault();
        setMatchInspectorOpen((prev) => !prev);
      } else if (e.code === 'KeyU') {
        if (hud.phase === 'lobby') {
          setShopOpen(false);
          setBestiaryOpen(false);
          navigateLobby('home');
          setArmoryOpen((prev) => !prev);
        } else if (hud.phase === 'playing') {
          setMatchInspectorOpen((prev) => !prev);
        }
      } else if (e.code === 'KeyB' && hud.phase === 'lobby') {
        setArmoryOpen(false);
        setShopOpen(false);
        navigateLobby('home');
        setBestiaryOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        if (bestiaryOpen) setBestiaryOpen(false);
        else if (shopOpen) setShopOpen(false);
        else if (armoryOpen) setArmoryOpen(false);
        else if (matchInspectorOpen) setMatchInspectorOpen(false);
        else if (hud.phase === 'lobby' && lobbyRoute === 'map_select') navigateLobby('battle_modes');
        else if (hud.phase === 'lobby' && lobbyRoute === 'battle_modes') navigateLobby('home');
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [hud.phase, armoryOpen, shopOpen, bestiaryOpen, matchInspectorOpen, lobbyRoute]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const engine = new StickmanGameEngine(el, (snap) => setHud(snap));
    engineRef.current = engine;
    void engine.init();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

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

  const computedLobbyStats = useMemo(
    () => computeHeroStatsWithLoadout(hud.characterId, hud.activeLoadout),
    [hud.characterId, hud.activeLoadout]
  );

  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const isAlkone = hud.characterId === 'alkone';
  const isDenrai = hud.characterId === 'denrai';
  const isChind = hud.characterId === 'chind';
  const isAether = hud.characterId === 'aether';
  const isKazetsu = hud.characterId === 'kazetsu';
  const isGNyx = hud.characterId === 'gnyx';
  const isJuraen = hud.characterId === 'juraen';
  const isMujinkafu = hud.characterId === 'mujinkafu';
  const isTakayo = hud.characterId === 'takayo';
  const isOceanor = hud.characterId === 'oceanor';
  const isHuyiyang = hud.characterId === 'huyiyang';
  const isKensei = hud.characterId === 'kensei';
  const isChronos = hud.characterId === 'chronos';
  const isNagozae = hud.characterId === 'nagozae';
  const isZhiMing = hud.characterId === 'zhiming';
  const isTFuneon = hud.characterId === 'tfuneon';
  const hpPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const ultReady = hud.energy >= hud.maxEnergy && hud.skillQCooldown <= 0;
  const atkCdPct =
    hud.attackCooldown > 0 && hud.attackMaxCooldown > 0
      ? Math.min(100, (hud.attackCooldown / hud.attackMaxCooldown) * 100)
      : 0;

  return (
    <div className="game-shell">
      <div ref={hostRef} className="canvas-host" />

      {/* ==================== MOBILE FULLSCREEN NATIVE LOBBY ==================== */}
      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && !bestiaryOpen && lobbyRoute === 'home' && isMobileDevice && (
        <MobileLobbyOverlay
          hud={hud}
          onPreviewSkill={(kind) => engineRef.current?.previewSkill(kind)}
          onOpenArmory={() => {
            setShopOpen(false);
            setBestiaryOpen(false);
            setArmoryOpen(true);
          }}
          onOpenShop={() => {
            setArmoryOpen(false);
            setBestiaryOpen(false);
            setShopOpen(true);
          }}
          onOpenBestiary={() => {
            setArmoryOpen(false);
            setShopOpen(false);
            setBestiaryOpen(true);
          }}
          onOpenBattleHub={() => {
            setArmoryOpen(false);
            setShopOpen(false);
            setBestiaryOpen(false);
            navigateLobby('battle_modes');
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleFullscreen={toggleFullscreen}
        />
      )}

      {/* ==================== STREAMLINED MOBILE-STYLE OPEN-STAGE LOBBY (PC) ==================== */}
      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && !bestiaryOpen && lobbyRoute === 'home' && !isMobileDevice && (
        <div className="clean-lobby-shell">
          {/* Clean Topbar — Zero duplicate Armory / PvP buttons */}
          <div className="clean-lobby-top">
            <div className="clean-lobby-brand">
              <span className="lobby-logo font-display">STICKMAN BATTLE</span>
              <span className="clean-lobby-meta font-display">
                <Trophy size={12} color="#facc15" /> W{hud.bestWave} · Chương {hud.bestExpeditionAct} · Hạng{' '}
                {hud.highestStyleRank}
              </span>
              <span className="souls-pill font-display" style={{ padding: '4px 10px', fontSize: 12 }}>
                ✦ {hud.souls} SOULS
              </span>
            </div>

            <div className="utility-bar">
              <button
                type="button"
                className="util-btn"
                style={{ borderColor: 'rgba(192, 132, 252, 0.5)', color: '#e9d5ff' }}
                onClick={() => {
                  setArmoryOpen(false);
                  setShopOpen(false);
                  setBestiaryOpen(true);
                }}
              >
                <BookOpen size={14} /> Sổ Tay Địch (
                {BESTIARY_LIST.filter((e) => Boolean(hud.bestiaryProgress[e.id])).length}/
                {BESTIARY_LIST.length}) [B]
              </button>
              <button
                type="button"
                className="util-btn"
                style={{ borderColor: 'rgba(250, 204, 21, 0.55)', color: '#fef08a' }}
                onClick={() => {
                  setArmoryOpen(false);
                  setBestiaryOpen(false);
                  setShopOpen(true);
                }}
              >
                <ShoppingBag size={14} /> Chiêu Mộ &amp; Cửa Hàng
              </button>
              <button
                type="button"
                className={`util-btn ${hud.showRig ? 'active' : ''}`}
                onClick={() => engineRef.current?.toggleRig()}
              >
                <Bone size={14} /> Rig [T]
              </button>
              <button
                type="button"
                className={`util-btn ${!hud.bgmMuted && !hud.muted ? 'active' : ''}`}
                title={hud.bgmLabel ? `Nhạc nền: ${hud.bgmLabel}` : 'Bật/tắt nhạc nền'}
                onClick={() => engineRef.current?.toggleBgmMute()}
              >
                <Music size={14} /> {hud.bgmMuted ? 'BGM Off' : hud.bgmLabel ?? 'BGM'}
              </button>
              {hud.bgmTrackCount > 1 && (
                <button
                  type="button"
                  className="util-btn"
                  title="Chuyển bài nhạc"
                  onClick={() => engineRef.current?.nextBgmTrack()}
                >
                  <SkipForward size={14} />
                </button>
              )}
              <button
                type="button"
                className="util-btn"
                title="Bật/tắt toàn bộ âm thanh [M]"
                onClick={() => engineRef.current?.toggleMute()}
              >
                {hud.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <button
                type="button"
                className="util-btn"
                title="Xóa dữ liệu đã lưu"
                onClick={() => {
                  if (window.confirm('Xóa toàn bộ Souls, Hòm đồ, Loadout và kỷ lục đã lưu?')) {
                    engineRef.current?.resetSavedProgress();
                  }
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          {/* Open Live PixiJS Center Stage — Completely Unobstructed */}
          <div className="clean-lobby-bottom">
            {/* Bottom-Left: Compact Mobile-Style Hero, Stats, Gear & Skill Preview Card */}
            <div className="clean-hero-dock" style={{ borderColor: `${activeChar.accentHex}66` }}>
              <div className="clean-hero-head">
                <div>
                  <div
                    className="clean-hero-name font-display"
                    style={{ color: activeChar.accentHex, display: 'flex', alignItems: 'center', gap: 8 }}
                  >
                    <span>{activeChar.name}</span>
                    <TierBadge tier={activeChar.tier} size="xs" />
                  </div>
                  <div className="clean-hero-sub font-display">
                    {activeChar.roleLabelVi} · {activeChar.weaponName} ·{' '}
                    <DifficultyStars stars={activeChar.difficultyStars} size={10} showScore={false} />
                  </div>
                </div>
                <button
                  type="button"
                  className="clean-armory-btn font-display"
                  onClick={() => {
                    setShopOpen(false);
                    setArmoryOpen(true);
                  }}
                >
                  <Users size={14} /> Đổi Tướng &amp; Đồ [U]
                </button>
              </div>

              <div className="clean-hero-quickstats font-display">
                <span>
                  HP <strong style={{ color: '#4ade80' }}>{computedLobbyStats.maxHp}</strong>
                </span>
                <span>·</span>
                <span>
                  ATK <strong style={{ color: '#fb923c' }}>{computedLobbyStats.effectiveAtk}</strong>
                </span>
                <span>·</span>
                <span>
                  CRIT <strong style={{ color: '#fde047' }}>{Math.round(computedLobbyStats.critRate * 100)}%</strong>
                </span>
                <span>·</span>
                <span>
                  SPD <strong style={{ color: '#cbd5e1' }}>{computedLobbyStats.attackSpeedMult.toFixed(2)}x</strong>
                </span>
              </div>

              <HudGearStrip
                ownerLabel={activeChar.name}
                gearIds={[
                  hud.activeLoadout.slots.weapon,
                  hud.activeLoadout.slots.armor,
                  hud.activeLoadout.slots.mobility,
                  hud.activeLoadout.slots.core,
                ]}
                runeIds={[
                  hud.activeLoadout.runes.crimson,
                  hud.activeLoadout.runes.azure,
                  hud.activeLoadout.runes.amber,
                ]}
              />

              <div className="clean-preview-row">
                <button
                  type="button"
                  className="preview-btn"
                  onClick={() => engineRef.current?.previewSkill('basic')}
                >
                  {isDenrai ? (
                    <Crosshair size={13} color={activeChar.accentHex} />
                  ) : isAether ? (
                    <Sparkles size={13} color={activeChar.accentHex} />
                  ) : (
                    <Swords size={13} color={activeChar.accentHex} />
                  )}{' '}
                  Đánh
                </button>
                <button
                  type="button"
                  className="preview-btn"
                  onClick={() => engineRef.current?.previewSkill('skillE')}
                >
                  <Zap size={13} color={activeChar.accentHex} /> Chiêu E
                </button>
                <button
                  type="button"
                  className="preview-btn"
                  onClick={() => engineRef.current?.previewSkill('skillQ')}
                >
                  <Flame size={13} color="#fde047" /> Chiêu Q
                </button>
              </div>
            </div>

            {/* Bottom-Right: Single Dominant [BATTLE!] Hub Entry CTA */}
            <div className="clean-battle-dock">
              <button
                type="button"
                className="battle-entry-cta font-display"
                style={{
                  background: `linear-gradient(135deg, ${activeChar.accentHex}, #ea580c)`,
                  boxShadow: `0 10px 32px ${activeChar.accentHex}55`,
                }}
                onClick={() => navigateLobby('battle_modes')}
              >
                <Play size={24} fill="currentColor" />
                <span>BATTLE!</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== BATTLE MODE HUB (battle_modes) ==================== */}
      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && lobbyRoute === 'battle_modes' && (
        <BattleHubOverlay
          hud={hud}
          onNavigate={navigateLobby}
          onSelectDuelOpponent={(id) => engineRef.current?.selectDuelOpponent(id)}
          onRandomizeDuelOpponent={() => engineRef.current?.randomizeDuelOpponent()}
          onLaunchMode={(mode, arenaTheme) => {
            navigateLobby('home');
            engineRef.current?.startMatchWithMode(mode, arenaTheme);
          }}
          onOpenPvpModal={() => {
            setArmoryOpen(false);
            setShopOpen(false);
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
          onStartCampaignStage={(mapId, stage) => {
            navigateLobby('home');
            engineRef.current?.startCampaignStage(mapId, stage);
          }}
          onStartArenaMode={(mode, mapId) => {
            navigateLobby('home');
            engineRef.current?.startMatchWithMode(mode, mapId);
          }}
        />
      )}

      {/* ==================== NEW 3-COLUMN ARMORY OVERLAY (LIVE STAGE + PREVIEW DIFF) ==================== */}
      {hud.phase === 'lobby' && armoryOpen && (
        <ArmoryOverlay
          characterId={hud.characterId}
          souls={hud.souls}
          activeLoadout={hud.activeLoadout}
          inventory={hud.inventory}
          isMobile={isMobileDevice}
          onSelectHero={(id) => engineRef.current?.selectCharacter(id)}
          onApplyLoadout={(id, loadout) => engineRef.current?.applyHeroLoadout(id, loadout)}
          onPreviewSkill={(kind) => engineRef.current?.previewSkill(kind)}
          onOpenShop={() => {
            setArmoryOpen(false);
            setShopOpen(true);
          }}
          onClose={() => setArmoryOpen(false)}
        />
      )}

      {/* ==================== SHOP & GACHA PITY OVERLAY ==================== */}
      {hud.phase === 'lobby' && shopOpen && (
        <ShopGachaOverlay
          souls={hud.souls}
          muted={hud.muted}
          inventory={hud.inventory}
          heroLoadouts={hud.heroLoadouts}
          heroCopies={hud.heroCopies}
          gachaPity={hud.gachaPity}
          shopRotation={hud.shopRotation}
          onBuyGear={(id) => engineRef.current?.buyShopGear(id) ?? false}
          onBuyRune={(id) => engineRef.current?.buyShopRune(id) ?? false}
          onRefreshShop={() => engineRef.current?.refreshShopRotation() ?? false}
          onRollGacha={(count) => engineRef.current?.rollGacha(count) ?? null}
          onRecruitHero={(opts) => engineRef.current?.recruitHero(opts) ?? null}
          onSelectHero={(id) => engineRef.current?.selectCharacter(id)}
          onSalvageGear={(id, qty) => engineRef.current?.salvageGear(id, qty) ?? 0}
          onSalvageRune={(id, qty) => engineRef.current?.salvageRune(id, qty) ?? 0}
          onBulkSalvage={() =>
            engineRef.current?.bulkSalvageExtras() ?? { soulsGained: 0, itemsSalvaged: 0 }
          }
          onAddTestSouls={() => engineRef.current?.addTestSouls()}
          onOpenArmory={() => {
            setShopOpen(false);
            setArmoryOpen(true);
          }}
          onClose={() => setShopOpen(false)}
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
            {/* Left: Vitals + Active Character Buff Strip (Ultra-slim on Mobile — tap to open LoL Scoreboard!) */}
            <div className={`vitals-column ${isMobileDevice ? 'mobile-slim' : ''}`}>
              <div
                className={`vitals-panel ${isMobileDevice ? 'mobile-slim' : ''}`}
                style={{
                  borderColor: `${activeChar.accentHex}66`,
                  cursor: isMobileDevice ? 'pointer' : undefined,
                  pointerEvents: 'auto',
                }}
                onClick={isMobileDevice ? () => setMatchInspectorOpen(true) : undefined}
                title={isMobileDevice ? 'Bấm để mở bảng so sánh & trang bị 2 bên' : undefined}
              >
                <div className="vitals-header">
                  <span className="hero-name font-display" style={{ color: activeChar.accentHex }}>
                    {hud.mode === 'pvp_local' && hud.pvpLocalPlayerName
                      ? `${hud.pvpLocalPlayerName} • ${activeChar.name}`
                      : isMobileDevice
                      ? activeChar.name
                      : `${activeChar.name} • ${activeChar.roleLabelVi}`}
                  </span>
                  <span className="wave-pill font-display">
                    {hud.mode === 'pvp_local'
                      ? isMobileDevice
                        ? `${hud.pvpLocalPingMs}ms`
                        : `PHÒNG #${hud.pvpLocalRoomId ?? '---'} • ${hud.pvpLocalPingMs}ms`
                      : hud.mode === 'training'
                      ? 'TRAINING'
                      : hud.mode === 'campaign'
                      ? `STAGE ${hud.campaignStage}/10`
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
                <div className="vitals-meta font-display">
                  <span>
                    {hud.playerHp}/{hud.playerMaxHp}
                    {hud.playerShield > 0 ? ` +🛡${hud.playerShield}` : ''}
                    {!isMobileDevice && hud.playerArmor > 0 ? ` • 🛡${hud.playerArmor}` : ''}
                    {!isMobileDevice && hud.playerMagicArmor > 0 ? ` • ✦${hud.playerMagicArmor}` : ''}
                  </span>
                  {!isMobileDevice && <span style={{ color: '#94a3b8' }}>{hud.playerPosMeters}m</span>}
                  {!isMobileDevice && <span className="souls-tag">✦ {hud.souls}</span>}
                  <span style={{ color: ultReady ? '#fde047' : '#7dd3fc' }}>
                    {ultReady ? 'Q READY!' : `${hud.energy}%`}
                  </span>
                </div>
              </div>

              {/* Player Active Gear & Runes Bar (PC inline; on Mobile opened via tap -> LoL 2-Side Scoreboard!) */}
              {!isMobileDevice && (
                <HudGearStrip
                  ownerLabel={`Bạn (${activeChar.name})`}
                  gearIds={[
                    hud.activeLoadout.slots.weapon,
                    hud.activeLoadout.slots.armor,
                    hud.activeLoadout.slots.mobility,
                    hud.activeLoadout.slots.core,
                  ]}
                  runeIds={[
                    hud.activeLoadout.runes.crimson,
                    hud.activeLoadout.runes.azure,
                    hud.activeLoadout.runes.amber,
                  ]}
                />
              )}

              {/* Denrai 6-Chamber Revolver Ammo Indicator */}
              {isDenrai && (
                <div className="ammo-chamber font-display">
                  <span style={{ fontSize: 11, color: '#fde68a', marginRight: 4 }}>
                    {hud.denraiReloading ? 'RELOADING...' : `Ổ ĐẠN ${hud.denraiAmmo}/6`}
                  </span>
                  {Array.from({ length: hud.denraiMaxAmmo }).map((_, i) => (
                    <div
                      key={i}
                      className={`bullet-pip ${i < hud.denraiAmmo ? 'loaded' : ''} ${
                        i === 0 && hud.denraiAmmo === 1 ? 'last-crit' : ''
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* Denrai Hardcore Coin Angle Gauge (0°..180° — Green Venom / Yellow Deflect / Red Self-Ricochet!) */}
              {hud.denraiCoinActive && (
                <div
                  className={`coin-gauge-box font-display ${
                    hud.denraiCoinZone === 'perfect'
                      ? 'zone-perfect'
                      : hud.denraiCoinZone === 'danger'
                      ? 'zone-danger'
                      : ''
                  }`}
                >
                  <div className="coin-gauge-header">
                    <span
                      style={{
                        color:
                          hud.denraiCoinZone === 'perfect'
                            ? '#4ade80'
                            : hud.denraiCoinZone === 'danger'
                            ? '#fb7185'
                            : '#fbbf24',
                      }}
                    >
                      {hud.denraiCoinZone === 'perfect'
                        ? '★ GÓC CHUẨN · ĐẠN ĐỘC'
                        : hud.denraiCoinZone === 'danger'
                        ? '⚠ GÓC PHẢN · TỰ TRÚNG'
                        : '↗ LỆCH GÓC'}
                    </span>
                    <span style={{ color: '#e2e8f0' }}>{hud.denraiCoinAngleDeg}°</span>
                  </div>
                  <div className="coin-gauge-track">
                    <div
                      className="coin-gauge-needle"
                      style={{ left: `${(hud.denraiCoinAngleDeg / 180) * 100}%` }}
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
                {hud.roninSwordIntent > 0 && (
                  <div className="buff-pill sword-intent">
                    <Flame size={14} /> KIẾM Ý {hud.roninSwordIntent}/5
                  </div>
                )}

                {hud.roninDmgResistTimer > 0 && (
                  <div className="buff-pill resist">
                    <Shield size={14} /> -20% ST NHẬN ({hud.roninDmgResistTimer}s)
                  </div>
                )}

                {hud.alkoneBloodRageTimer > 0 && (
                  <div className="buff-pill blood-rage">
                    <Flame size={14} />
                    HUYẾT NỘ ({hud.alkoneBloodRageTimer}s) · NỘ {hud.alkoneRageStacks}
                    {hud.alkoneRageStacks >= 6 ? ' 🔥 100% CRIT' : '/6'}
                  </div>
                )}

                {isAlkone && hud.alkoneBasicStrikes > 0 && hud.alkoneBloodRageTimer <= 0 && (
                  <div className="buff-pill daggers">
                    <Swords size={14} /> NHỊP DAO {hud.alkoneBasicStrikes}/5
                  </div>
                )}

                {hud.alkoneActiveDaggers > 0 && (
                  <div className="buff-pill daggers">
                    <Zap size={14} />
                    PHI ĐAO {hud.alkoneDaggersCollected}/3 ({hud.alkoneDaggerTimer}s) · [R] TỐC BIẾN
                  </div>
                )}

                {hud.alkoneEmpoweredStabReady && (
                  <div className="buff-pill stab-ready">
                    <Swords size={14} /> CLICK / J · CHÍCH CƯỜNG HÓA
                  </div>
                )}

                {hud.denraiStealthTimer > 0 && (
                  <div className="buff-pill stealth">
                    <Eye size={14} /> TÀNG HÌNH ({hud.denraiStealthTimer}s)
                  </div>
                )}

                {hud.chindAberrationActive && (
                  <div className="buff-pill aberration">
                    <Sparkles size={14} /> DỊ THỂ · +15% ST · -10% CD
                  </div>
                )}

                {hud.chindAimingE && (
                  <div className="buff-pill chind-radar">
                    <Crosshair size={14} /> RADAR ({hud.chindAimTimer}s) · CLICK/E PHÓNG XÍCH
                  </div>
                )}

                {hud.chindSubstituteTimer > 0 && (
                  <div className="buff-pill sakura-sub">
                    <Shield size={14} /> THẾ THÂN ({hud.chindSubstituteTimer}s)
                  </div>
                )}

                {hud.chindSwordMode && (
                  <div className="buff-pill sakura-sword">
                    <Swords size={14} /> HOA ANH ĐÀO ({hud.chindBlossomPetals}) · [LMB] CRIT | [RMB] BIẾN HOA
                    {hud.chindPetalRecallActive ? ' · [F] GỌI HOA' : ''}
                  </div>
                )}

                {isChind && (hud.chindBleedMarksMax > 0 || hud.chindWeakenedEnemies > 0) && (
                  <div className={`buff-pill ${hud.chindBleedMarksMax >= 5 ? 'empowered' : 'venom-danger'}`}>
                    <Flame size={14} />{' '}
                    {hud.chindBleedMarksMax > 0 ? `VẾT CẮT ${hud.chindBleedMarksMax}/7` : ''}
                    {hud.chindBleedMarksMax > 0 && hud.chindWeakenedEnemies > 0 ? ' · ' : ''}
                    {hud.chindWeakenedEnemies > 0 ? `${hud.chindWeakenedEnemies} ĐỊCH SUY YẾU -30%` : ''}
                  </div>
                )}

                {hud.aetherBeamTimer > 0 && (
                  <div className="buff-pill aberration">
                    <Zap size={14} /> LÔI QUANG 360° ({hud.aetherBeamTimer}s) · GIỮ LMB XOAY
                  </div>
                )}

                {hud.aetherStormTimer > 0 && (
                  <div className="buff-pill aberration">
                    <Sparkles size={14} /> BÃO SÉT ({hud.aetherStormTimer}s) · {hud.aetherAltitudeMeters}m · [W/S] BAY
                  </div>
                )}

                {isKazetsu && (
                  <div
                    className={`buff-pill ${
                      hud.kazetsuWindPrimedTimer > 0 ? 'empowered' : hud.kazetsuWind >= 50 ? 'resist' : ''
                    }`}
                  >
                    <Wind size={14} />{' '}
                    {hud.kazetsuWindPrimedTimer > 0
                      ? `PHONG KHAI (${hud.kazetsuWindPrimedTimer}s) · ĐÁNH PHÓNG LỐC`
                      : `PHONG LỰC ${hud.kazetsuWind}/100${hud.kazetsuWind >= 50 ? ' (+8% TỐC)' : ''}`}
                  </div>
                )}

                {hud.kazetsuStormActive && (
                  <div className="buff-pill empowered">
                    <Sparkles size={14} /> CUỒNG PHONG CỬU THIÊN
                  </div>
                )}

                {isKazetsu && hud.kazetsuPostQSpeedTimer > 0 && (
                  <div className="buff-pill resist">
                    <Wind size={14} /> HẬU PHONG · +15% TỐC ({hud.kazetsuPostQSpeedTimer}s)
                  </div>
                )}

                {isGNyx && (
                  <div
                    className={`buff-pill ${
                      hud.gnyxPuppetRespawnTimer > 0
                        ? 'venom-danger'
                        : hud.gnyxPuppetMode === 'hold'
                        ? 'empowered'
                        : 'resist'
                    }`}
                  >
                    <Users size={14} />{' '}
                    {hud.gnyxPuppetRespawnTimer > 0
                      ? `RỐI TÁI SINH ${hud.gnyxPuppetRespawnTimer}s`
                      : `RỐI ${hud.gnyxPuppetHp}/${hud.gnyxPuppetMaxHp} HP · ${
                          hud.gnyxPuppetMode === 'hold' ? 'GIỮ CHỖ' : 'THEO'
                        } [R]`}
                  </div>
                )}

                {isGNyx && hud.gnyxChainPullTimer > 0 && (
                  <div className="buff-pill empowered">
                    <Zap size={14} /> CHUYỀN CHỈ ({hud.gnyxChainPullTimer}s) · [E] MIỄN CD (+30%)
                  </div>
                )}

                {isGNyx && hud.gnyxStageTimer > 0 && (
                  <div className="buff-pill aberration">
                    <Sparkles size={14} /> SÂN KHẤU RỐI ({hud.gnyxStageTimer}s) · {hud.gnyxLinkedCount} ĐỊCH (LAN 62%)
                  </div>
                )}

                {isJuraen && (
                  <div
                    className={`buff-pill ${
                      !hud.juraenHasLance
                        ? 'venom-danger'
                        : hud.juraenOverheatTimer > 0
                        ? 'venom-danger'
                        : hud.juraenHeat >= 60
                        ? 'empowered'
                        : 'resist'
                    }`}
                  >
                    <Crosshair size={14} />{' '}
                    {hud.juraenForm === 'cannon'
                      ? 'PHÁO'
                      : hud.juraenHasLance
                      ? 'THƯƠNG'
                      : 'DAO (MẤT GIÁO)'}{' '}
                    · ĐẠN {hud.juraenAmmo}/{hud.juraenMaxAmmo} · NHIỆT {hud.juraenHeat}%
                    {!hud.juraenHasLance
                      ? ' · NHẶT GIÁO / [R]'
                      : hud.juraenOverheatTimer > 0
                      ? ` (QUÁ NHIỆT ${hud.juraenOverheatTimer}s)`
                      : hud.juraenHeat >= 60
                      ? ' (+15% PHÁO)'
                      : ''}
                  </div>
                )}

                {isJuraen && hud.juraenAimingE && (
                  <div className="buff-pill empowered">
                    <Crosshair size={14} /> CLICK BỔ NHÀO (150 ST + CHOÁNG 1s)
                  </div>
                )}

                {isJuraen && hud.juraenAimingQ && (
                  <div className="buff-pill aberration">
                    <Flame size={14} /> PHI GIÁO ({hud.juraenAimQTimer}s) · CLICK/Q PHI (HEADSHOT TẤT SÁT)
                  </div>
                )}

                {isMujinkafu && (
                  <div
                    className={`buff-pill ${
                      hud.mujinkafuMana < 14 ? 'venom-danger' : 'resist'
                    }`}
                  >
                    <Zap size={14} />{' '}
                    {hud.mujinkafuMana < 14
                      ? `HẾT KIẾM KHÍ (${hud.mujinkafuMana}/${hud.mujinkafuMaxMana}) · [R] TRA KIẾM`
                      : `KIẾM KHÍ ${hud.mujinkafuMana}/${hud.mujinkafuMaxMana}`}
                  </div>
                )}

                {isMujinkafu && hud.mujinkafuTotalMarks > 0 && (
                  <div
                    className={`buff-pill ${
                      hud.mujinkafuPerfectSheatheReady ? 'empowered' : 'resist'
                    }`}
                  >
                    <Swords size={14} />{' '}
                    {hud.mujinkafuPerfectSheatheReady
                      ? `NHẤT THIỂM · [R] NGAY (${hud.mujinkafuTotalMarks} VẾT · +25%)`
                      : `VẾT TRẢM ${hud.mujinkafuTotalMarks} · [R] KÍCH NỔ`}
                  </div>
                )}

                {isMujinkafu && hud.mujinkafuAfterimageTimer > 0 && (
                  <div className="buff-pill empowered">
                    <Zap size={14} /> ẢNH KIẾM ({hud.mujinkafuAfterimageTimer}s) · [E] CẮT VỀ
                  </div>
                )}

                {isMujinkafu && hud.mujinkafuDrawingQ && (
                  <div className="buff-pill aberration">
                    <Sparkles size={14} /> VÔ HÌNH TRẢM ({hud.mujinkafuDrawTimer}s) · {hud.mujinkafuDrawStrokes}/9 NÉT · [R/RMB] CHÉM
                  </div>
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
                className={`boss-panel ${isMobileDevice ? 'mobile-slim' : ''}`}
                style={{
                  minWidth: isMobileDevice ? 168 : 320,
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
                  <span style={{ color: '#4ade80', fontWeight: 800 }}>
                    {hud.mode === 'pvp_local' ? hud.pvpLocalPlayerName ?? 'BẠN' : 'P1'}:{' '}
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
                  <span style={{ color: '#fb7185', fontWeight: 800 }}>
                    {'★'.repeat(hud.duelAiRounds)}
                    {'☆'.repeat(
                      Math.max(
                        0,
                        (hud.mode === 'pvp_local' ? Math.ceil(hud.pvpLocalBestOf / 2) : 2) - hud.duelAiRounds
                      )
                    )}{' '}
                    :{hud.mode === 'pvp_local' ? hud.pvpLocalOpponentName ?? 'P2' : 'AI'}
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
                {!isMobileDevice && hud.opponentGear && hud.opponentGear.sourceKind === 'duel' && (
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
                {hud.opponentGear && hud.opponentGear.sourceKind === 'boss' && (
                  <div style={{ marginTop: 6, display: 'flex', justifyContent: 'center' }}>
                    <HudGearStrip
                      ownerLabel={hud.opponentGear.name}
                      gearIds={hud.opponentGear.gearIds}
                      runeIds={hud.opponentGear.runeIds}
                      align="center"
                    />
                  </div>
                )}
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
                    borderColor: hud.chindAberrationActive ? '#38bdf8' : 'rgba(192,132,252,0.55)',
                    color: hud.chindAberrationActive ? '#e0f2fe' : '#e9d5ff',
                  }}
                  onClick={() => engineRef.current?.toggleLowHpTest()}
                  title="Bật/tắt máu dưới 20% để test Dị Thể (Nón Kasa + Mắt Xanh của ChinD)"
                >
                  Test &lt;20% HP
                </button>
              </div>
            ) : null}

            {/* Right: Utility Pills (Compact Native Icons on Mobile, Full Bar on PC) */}
            <div className="utility-bar">
              <span className="fps-badge font-display">{hud.fps} FPS</span>
              {isMobileDevice ? (
                <>
                  <button
                    className={`util-btn armory-highlight ${matchInspectorOpen ? 'active' : ''}`}
                    title="Bảng so sánh & trang bị 2 bên"
                    onClick={() => setMatchInspectorOpen((prev) => !prev)}
                  >
                    <Eye size={14} />
                  </button>
                  <button
                    className="util-btn"
                    title="Toàn màn hình"
                    onClick={toggleFullscreen}
                  >
                    <Maximize2 size={14} />
                  </button>
                  <button
                    className={`util-btn ${hud.paused ? 'active' : ''}`}
                    onClick={() => engineRef.current?.setPaused(!hud.paused)}
                  >
                    <Pause size={14} />
                  </button>
                  <button
                    className="util-btn"
                    onClick={() => engineRef.current?.toggleMute()}
                  >
                    {hud.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                  <button
                    className="util-btn"
                    onClick={() => {
                      if (hud.mode === 'pvp_local') {
                        localPvpClient.leaveRoom();
                      }
                      engineRef.current?.returnToLobby();
                    }}
                  >
                    <Home size={14} />
                  </button>
                </>
              ) : (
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
                  <button
                    className={`util-btn ${hud.showRig ? 'active' : ''}`}
                    onClick={() => engineRef.current?.toggleRig()}
                  >
                    <Bone size={14} /> Rig [T]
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
                    className="util-btn"
                    onClick={() => {
                      if (hud.mode === 'pvp_local') {
                        localPvpClient.leaveRoom();
                      }
                      engineRef.current?.returnToLobby();
                    }}
                    title="Về sảnh chọn nhân vật"
                  >
                    <Home size={14} /> Lobby
                  </button>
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
                    title="Bật/tắt toàn bộ âm thanh [M]"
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
            isMobile={isMobileDevice}
            onTriggerFinisher={() => engineRef.current?.tryFinisher()}
          />

          {/* Mobile Multi-Touch Control Overlay (auto-active on Mobile, completely hidden on PC) */}
          {isMobileDevice && (
            <MobileAovControls
              hud={hud}
              onMove={(x, y) => engineRef.current?.setVirtualMove(x, y)}
              onAim={(dx, dy, active) => engineRef.current?.setVirtualAim(dx, dy, active)}
              onAttack={(dx, dy) => engineRef.current?.virtualAttack(dx, dy)}
              onJump={() => engineRef.current?.virtualJump()}
              onDodge={(dx, dy) => engineRef.current?.virtualDodge(dx, dy)}
              onSkillEDown={(dx, dy) => engineRef.current?.virtualSkillEDown(dx, dy)}
              onSkillEUp={(dx, dy) => engineRef.current?.virtualSkillEUp(dx, dy)}
              onSkillQ={(dx, dy) => engineRef.current?.virtualSkillQ(dx, dy)}
              onSkillR={() => engineRef.current?.virtualSkillR()}
              onSkillF={() => engineRef.current?.virtualSkillF()}
              onFinisher={() => engineRef.current?.tryFinisher()}
            />
          )}

          {/* Bottom Controls & Skills */}
          <div className={`hud-bottom ${isMobileDevice ? 'aov-hidden' : ''}`}>
            <div className="controls-legend">
              <span>
                <kbd>A</kbd>
                <kbd>D</kbd> Chạy
              </span>
              <span>
                <kbd>W</kbd>/<kbd>Space</kbd> Nhảy
              </span>
              {isDenrai ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Bắn 360° (căn xu xanh)
                  </span>
                  <span>
                    <kbd>E</kbd> Tung xu + Tàng hình
                  </span>
                  <span>
                    <kbd>Shift</kbd>/<kbd>RMB</kbd> Né + Nạp đạn
                  </span>
                  <span>
                    <kbd>Q</kbd> High Noon
                  </span>
                </>
              ) : isAlkone ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Chích dao (5 đòn nghỉ)
                  </span>
                  <span>
                    <kbd>E</kbd> Ném dao → 3 phi đao
                  </span>
                  <span>
                    <kbd>R</kbd> Tốc biến tới dao
                  </span>
                  <span>
                    <kbd>Q</kbd> Huyết Nộ 5s
                  </span>
                </>
              ) : isAether ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Túi Phép
                  </span>
                  <span>
                    <kbd>E</kbd> Lôi Quang 360° (giữ LMB xoay)
                  </span>
                  <span>
                    <kbd>Q</kbd> Bão Sét 7s ([W/S] bay)
                  </span>
                </>
              ) : isChind ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd>{' '}
                    {hud.chindAimingE
                      ? 'Phóng xích 10m'
                      : hud.chindSwordMode
                      ? 'LMB CRIT · RMB Biến hoa'
                      : 'Quăng xích'}
                  </span>
                  <span>
                    <kbd>E</kbd> Radar → Xích lửa
                  </span>
                  <span>
                    <kbd>Q</kbd> Hoa Anh Đào
                  </span>
                  <span>
                    <kbd>F</kbd> Gọi hoa
                  </span>
                  <span>
                    <kbd>R</kbd> Bê ném
                  </span>
                </>
              ) : isTFuneon ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Tự đổi Cận / Xa
                  </span>
                  <span>
                    <kbd>E</kbd> Đẩy 5m · Air E đập choáng
                  </span>
                  <span>
                    <kbd>Giữ E</kbd>/<kbd>R</kbd> Thủ SWAT
                  </span>
                  <span>
                    <kbd>Q</kbd> Áp Chế / Tiểu Liên
                  </span>
                </>
              ) : (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Combo 5-Hit
                  </span>
                  <span>
                    <kbd>Lùi+Click</kbd> Xoay sau
                  </span>
                  <span>
                    <kbd>Chạy+Click</kbd> Lướt đâm
                  </span>
                  <span>
                    <kbd>Q</kbd> Vạn Kiếm Tự Chỉ
                  </span>
                </>
              )}
            </div>

            <div className="skill-dock">
              <button
                className={`skill-card ${
                  hud.alkoneEmpoweredStabReady ||
                  hud.denraiCoinZone === 'perfect' ||
                  hud.chindAimingE ||
                  hud.chindSwordMode
                    ? 'ready-ult'
                    : hud.isAirborne
                    ? 'air-ready'
                    : ''
                }`}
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
                <span className="skill-name font-display">
                  {hud.alkoneEmpoweredStabReady
                    ? 'STAB!!'
                    : hud.denraiCoinActive && hud.denraiCoinZone === 'perfect'
                    ? 'VENOM!!'
                    : hud.denraiCoinActive && hud.denraiCoinZone === 'danger'
                    ? 'DANGER!'
                    : hud.chindAimingE
                    ? 'FIRE 10M!'
                    : hud.chindSwordMode
                    ? 'BLINK SLASH'
                    : isAether
                    ? 'MAGIC POUCH'
                    : isChind
                    ? 'CHAIN SPEAR'
                    : isDenrai
                    ? `${hud.denraiAmmo}/6 SHOT`
                    : isAlkone
                    ? hud.alkoneBloodRageTimer > 0
                      ? 'INF STAB!'
                      : `DAGGER ${hud.alkoneBasicStrikes}/5`
                    : isTakayo
                    ? hud.takayoRobotTimer > 0
                      ? 'TITAN FIST'
                      : hud.comboStep > 0
                      ? `PUNCH ${hud.comboStep}/4`
                      : 'GAUNTLET'
                    : isOceanor
                    ? hud.comboStep > 0
                      ? `TRIDENT ${hud.comboStep}/3`
                      : 'TRIDENT'
                    : isHuyiyang
                    ? hud.huyiyangThrowCount >= 2
                      ? '3x PHÁO!'
                      : 'PHÁO ĐỎ'
                    : isKensei
                    ? hud.kenseiQiStacks > 0
                      ? `KHÍ ${hud.kenseiQiStacks}/3`
                      : hud.comboStep > 0
                      ? `NODACHI ${hud.comboStep}/3`
                      : 'NODACHI'
                    : isChronos
                    ? 'TIA CÁT'
                    : isNagozae
                    ? hud.comboStep > 0
                      ? `SHINOBI ${hud.comboStep}/4`
                      : 'TANTO'
                    : isZhiMing
                    ? hud.zhimingDrawingQ
                      ? 'MÚA RỒNG!'
                      : hud.comboStep > 0
                      ? `TỬU KIẾM ${hud.comboStep}/4`
                      : 'KIẾM RƯỢU'
                    : isTFuneon
                    ? hud.tfuneonStance === 'melee'
                      ? hud.comboStep > 0
                        ? `GẬY ${hud.comboStep}/3`
                        : 'GẬY SWAT'
                      : hud.tfuneonReloading
                      ? 'NẠP ĐẠN...'
                      : `${hud.tfuneonAmmo}/${hud.tfuneonMaxAmmo} RIFLE`
                    : isMujinkafu
                    ? hud.mujinkafuDrawingQ
                      ? 'DRAWING!'
                      : hud.mujinkafuMana < 14
                      ? 'NO MANA!'
                      : hud.comboStep > 0
                      ? `VOID ${hud.comboStep}/3`
                      : 'VOID BLADE'
                    : isJuraen
                    ? hud.juraenAimingQ
                      ? 'PHI GIÁO!'
                      : hud.juraenAimingE
                      ? 'GHIM BỔ!'
                      : hud.juraenForm === 'cannon'
                      ? `${hud.juraenAmmo}/4 PHÁO`
                      : !hud.juraenHasLance
                      ? 'DAO GĂM'
                      : hud.comboStep > 0
                      ? `LANCE ${hud.comboStep}/3`
                      : 'XÍCH THƯƠNG'
                    : isGNyx
                    ? hud.comboStep > 0
                      ? `WHIP ${hud.comboStep}/3`
                      : 'THREADS'
                    : isKazetsu
                    ? hud.kazetsuWindPrimedTimer > 0
                      ? 'CYCLONE!'
                      : hud.comboStep > 0
                      ? `WIND ${hud.comboStep}/4`
                      : 'WIND BLADE'
                    : hud.isAirborne
                    ? 'AIR SLASH'
                    : hud.comboStep > 0
                    ? `HIT ${hud.comboStep}/5`
                    : 'LONGSWORD'}
                </span>
                {atkCdPct > 0 &&
                  !hud.alkoneEmpoweredStabReady &&
                  !hud.denraiCoinActive &&
                  !hud.chindAimingE && (
                    <>
                      <div className="skill-cd-bar" style={{ height: `${atkCdPct}%` }} />
                      <div className="skill-cd-overlay font-display">
                        {hud.attackCooldown.toFixed(1)}
                      </div>
                    </>
                  )}
              </button>

              <button
                className="skill-card"
                onClick={() => engineRef.current?.triggerDodgeFromUi()}
              >
                <span className="skill-key font-display">SHIFT</span>
                <Shield size={22} color="#38bdf8" />
                <span className="skill-name font-display">
                  {isDenrai || isTFuneon ? 'ROLL+RLD' : 'DODGE'}
                </span>
                {hud.dodgeCooldown > 0 && (
                  <div className="skill-cd-overlay font-display">{hud.dodgeCooldown}</div>
                )}
              </button>

              <button
                className={`skill-card ${
                  hud.chindAimingE ||
                  hud.aetherBeamTimer > 0 ||
                  hud.gnyxChainPullTimer > 0 ||
                  hud.mujinkafuAfterimageTimer > 0 ||
                  hud.takayoRobotTimer > 0 ||
                  hud.takayoMissileChannelTimer > 0 ||
                  hud.kenseiParryActive ||
                  hud.nagozaeSwapReady ||
                  hud.zhimingBreathActive ||
                  hud.zhimingDrunkTimer > 0 ||
                  hud.tfuneonFortifying ||
                  hud.tfuneonEmpoweredTimer > 0
                    ? 'ready-ult'
                    : hud.alkoneActiveDaggers > 0 ||
                      hud.denraiCoinActive ||
                      ((isZhiMing || isTFuneon) && hud.isAirborne) ||
                      (!isAlkone &&
                        !isDenrai &&
                        !isChind &&
                        !isAether &&
                        !isGNyx &&
                        !isJuraen &&
                        !isMujinkafu &&
                        !isTakayo &&
                        !isOceanor &&
                        !isHuyiyang &&
                        !isKensei &&
                        !isChronos &&
                        !isNagozae &&
                        !isZhiMing &&
                        !isTFuneon &&
                        hud.isAirborne)
                    ? 'air-ready'
                    : ''
                }`}
                onClick={() => engineRef.current?.triggerSkillEFromUi()}
              >
                <span className="skill-key font-display">E</span>
                {!isAlkone &&
                  !isDenrai &&
                  !isChind &&
                  !isAether &&
                  !isGNyx &&
                  !isJuraen &&
                  !isMujinkafu &&
                  !isTakayo &&
                  !isOceanor &&
                  !isHuyiyang &&
                  !isKensei &&
                  !isChronos &&
                  !isNagozae &&
                  !isZhiMing &&
                  !isTFuneon &&
                  hud.isAirborne && (
                  <span className="air-tag font-display">AIR</span>
                )}
                {isTFuneon && hud.isAirborne && <span className="air-tag font-display">AIR</span>}
                <Zap size={22} color={activeChar.accentHex} />
                <span className="skill-name font-display">
                  {isTFuneon
                    ? hud.tfuneonFortifying
                      ? 'THỦ SÂU!'
                      : hud.isAirborne
                      ? 'ĐẬP ĐẦU 2s'
                      : 'CHÍCH 5M'
                    : isTakayo
                    ? hud.takayoRobotTimer > 0
                      ? 'TÊN LỬA!'
                      : 'VẬT NGÃ'
                    : isOceanor
                    ? 'LÔI HẢI'
                    : isHuyiyang
                    ? 'TRÀNG PHÁO'
                    : isKensei
                    ? hud.kenseiParryActive
                      ? 'PARRYING!'
                      : 'TUYỆT PHẢN'
                    : isChronos
                    ? hud.chronosRewindHealPreview > 0
                      ? `TUA +${hud.chronosRewindHealPreview}`
                      : 'ĐẢO NGƯỢC'
                    : isNagozae
                    ? hud.nagozaeSwapReady
                      ? 'HOÁN VỊ!'
                      : 'ẢNH BỘ'
                    : isZhiMing
                    ? hud.zhimingBreathActive
                      ? hud.zhimingBreathEmpowered
                        ? 'BÙNG LỬA!'
                        : 'TIỂU LONG!'
                      : hud.isAirborne
                      ? 'UỐNG RƯỢU'
                      : hud.zhimingDrunkTimer > 0
                      ? 'THỔI RƯỢU!'
                      : 'LỬA VAI'
                    : isMujinkafu
                    ? hud.mujinkafuAfterimageTimer > 0
                      ? 'CUT BACK!'
                      : 'VOID STEP'
                    : isJuraen
                    ? hud.juraenAimingE
                      ? 'CLICK GHIM!'
                      : hud.juraenForm === 'lance'
                      ? hud.juraenHasLance
                        ? 'BỔ NHÀO'
                        : 'MẤT GIÁO'
                      : 'MÓC XÍCH'
                    : isGNyx
                    ? hud.gnyxChainPullTimer > 0
                      ? 'FREE PULL!'
                      : 'TAP/HOLD'
                    : isKazetsu
                    ? hud.isAirborne
                      ? 'AIR WIND'
                      : 'WIND DASH'
                    : isAether
                    ? hud.aetherBeamTimer > 0
                      ? '360° BEAM!'
                      : '360° BEAM'
                    : isChind
                    ? hud.chindAimingE
                      ? 'LOCK FIRE!'
                      : '10M SPEAR'
                    : isDenrai
                    ? 'COIN+INV'
                    : isAlkone
                    ? 'TRI-DAGGER'
                    : hud.isAirborne
                    ? 'DIVE'
                    : 'PIERCE'}
                </span>
                {hud.skillECooldown > 0 &&
                  !hud.chindAimingE &&
                  hud.aetherBeamTimer <= 0 &&
                  hud.gnyxChainPullTimer <= 0 &&
                  hud.mujinkafuAfterimageTimer <= 0 && (
                    <div className="skill-cd-overlay font-display">{hud.skillECooldown}</div>
                  )}
              </button>

              <button
                className={`skill-card ${
                  ultReady ||
                  hud.alkoneBloodRageTimer > 0 ||
                  hud.chindSubstituteTimer > 0 ||
                  hud.chindSwordMode ||
                  hud.aetherStormTimer > 0 ||
                  hud.kazetsuStormActive ||
                  hud.gnyxStageTimer > 0 ||
                  hud.juraenAimingQ ||
                  hud.mujinkafuDrawingQ ||
                  hud.takayoRobotTimer > 0 ||
                  hud.oceanorSharkActive ||
                  hud.huyiyangUltActive ||
                  hud.kenseiDomainTimer > 0 ||
                  hud.chronosTimeStopTimer > 0 ||
                  hud.nagozaeUltActive ||
                  hud.zhimingDrawingQ ||
                  hud.zhimingDragonActive ||
                  hud.tfuneonSmgActive ||
                  hud.roninAimingQTimer > 0
                    ? 'ready-ult'
                    : ''
                }`}
                onClick={() => engineRef.current?.triggerSkillQFromUi()}
              >
                <span className="skill-key font-display">Q</span>
                <Flame
                  size={24}
                  color={
                    ultReady ||
                    hud.chindSwordMode ||
                    hud.aetherStormTimer > 0 ||
                    hud.juraenAimingQ ||
                    hud.mujinkafuDrawingQ ||
                    hud.takayoRobotTimer > 0 ||
                    hud.oceanorSharkActive ||
                    hud.huyiyangUltActive ||
                    hud.kenseiDomainTimer > 0 ||
                    hud.chronosTimeStopTimer > 0 ||
                    hud.nagozaeUltActive ||
                    hud.zhimingDrawingQ ||
                    hud.zhimingDragonActive ||
                    hud.tfuneonSmgActive ||
                    hud.roninAimingQTimer > 0
                      ? '#fde047'
                      : '#fb7185'
                  }
                />
                <span className="skill-name font-display">
                  {isTFuneon
                    ? hud.tfuneonSmgActive
                      ? `SMG ${hud.tfuneonSmgHeat}%`
                      : hud.tfuneonStance === 'melee'
                      ? 'ÁP CHẾ Q'
                      : 'TIỂU LIÊN Q'
                    : isTakayo
                    ? hud.takayoRobotTimer > 0
                      ? `${hud.takayoRobotTimer}s ROBOT`
                      : 'TITAN Q'
                    : isOceanor
                    ? hud.oceanorSharkActive
                      ? 'SHARK!'
                      : 'CÁ MẬP Q'
                    : isHuyiyang
                    ? hud.huyiyangUltActive
                      ? 'PHÁO HOA!'
                      : 'LONG PHÁO'
                    : isKensei
                    ? hud.kenseiDomainTimer > 0
                      ? `${hud.kenseiDomainTimer}s VỰC`
                      : 'KIẾM VỰC'
                    : isChronos
                    ? hud.chronosTimeStopTimer > 0
                      ? `${hud.chronosTimeStopTimer}s STOP`
                      : 'ĐÓNG BĂNG'
                    : isNagozae
                    ? hud.nagozaeUltActive
                      ? 'LOẠN TRẢM!'
                      : 'BÁCH ẢNH'
                    : isZhiMing
                    ? hud.zhimingDrawingQ
                      ? `${hud.zhimingDrawTimer}s MÚA`
                      : hud.zhimingDragonActive
                      ? 'CỰ LONG!'
                      : 'LONG ĐẠO'
                    : isMujinkafu
                    ? hud.mujinkafuDrawingQ
                      ? `${hud.mujinkafuDrawTimer}s DRAW`
                      : 'VOID SLASH'
                    : isJuraen
                    ? hud.juraenAimingQ
                      ? 'PHI NGAY!'
                      : hud.juraenHasLance
                      ? 'PHI GIÁO'
                      : 'NHẶT GIÁO'
                    : isGNyx
                    ? hud.gnyxStageTimer > 0
                      ? `${hud.gnyxStageTimer}s STAGE`
                      : 'STAGE Q'
                    : isKazetsu
                    ? hud.kazetsuStormActive
                      ? 'STORMING!'
                      : 'TYPHOON Q'
                    : isAether
                    ? hud.aetherStormTimer > 0
                      ? `${hud.aetherStormTimer}s STORM`
                      : '7S STORM'
                    : isChind
                    ? hud.chindSubstituteTimer > 0
                      ? 'SHATTER!'
                      : hud.chindSwordMode
                      ? 'BLOSSOM'
                      : 'SAKURA SUB'
                    : isDenrai
                    ? 'DUAL NOON'
                    : isAlkone
                    ? 'BLOOD RAGE'
                    : hud.roninAimingQTimer > 0
                    ? `${hud.roninAimingQTimer}s CHỈ!`
                    : '15 SWORDS'}
                </span>
                {!ultReady &&
                  hud.alkoneBloodRageTimer <= 0 &&
                  hud.chindSubstituteTimer <= 0 &&
                  !hud.chindSwordMode &&
                  hud.aetherStormTimer <= 0 &&
                  hud.roninAimingQTimer <= 0 &&
                  !hud.tfuneonSmgActive && (
                    <div className="skill-cd-overlay font-display">
                      {hud.skillQCooldown > 0 ? hud.skillQCooldown : `${hud.energy}%`}
                    </div>
                  )}
              </button>

              {isTFuneon && (
                <button
                  className={`skill-card ${
                    hud.tfuneonFortifying || hud.tfuneonEmpoweredTimer > 0 ? 'ready-ult' : ''
                  }`}
                  onClick={() => engineRef.current?.triggerGrabThrowFromUi()}
                  title="Bật/tắt Thủ Sâu SWAT (-55% ST, Phản 15% mọi ST & tích Ức Chế)!"
                >
                  <span className="skill-key font-display">R</span>
                  <Shield size={22} color={hud.tfuneonFortifying ? '#fde047' : '#3b82f6'} />
                  <span className="skill-name font-display">
                    {hud.tfuneonFortifying ? 'ĐANG THỦ!' : `THỦ (${hud.tfuneonRage}%)`}
                  </span>
                </button>
              )}

              {isZhiMing && hud.zhimingDrawingQ && (
                <button
                  className="skill-card ready-ult"
                  onClick={() => engineRef.current?.triggerGrabThrowFromUi()}
                  title="Phóng Cự Long Lửa ngay lập tức dọc theo đường rồng vừa múa!"
                >
                  <span className="skill-key font-display">R</span>
                  <Flame size={22} color="#fde047" />
                  <span className="skill-name font-display">PHÓNG RỒNG!</span>
                </button>
              )}

              {isMujinkafu && (
                <button
                  className={`skill-card ${
                    hud.mujinkafuPerfectSheatheReady || hud.mujinkafuDrawingQ
                      ? 'ready-ult'
                      : hud.mujinkafuTotalMarks > 0
                      ? 'air-ready'
                      : ''
                  }`}
                  onClick={() => engineRef.current?.triggerGrabThrowFromUi()}
                  title="Tra Kiếm kích nổ toàn bộ Vết Trảm Ẩn (bấm đúng 0.5s cuối nhấp nháy kích Nhất Thiểm!) hoặc kết thúc sớm Q!"
                >
                  <span className="skill-key font-display">R</span>
                  <Swords
                    size={22}
                    color={
                      hud.mujinkafuPerfectSheatheReady
                        ? '#fde047'
                        : hud.mujinkafuTotalMarks > 0 || hud.mujinkafuDrawingQ
                        ? '#ffffff'
                        : '#94a3b8'
                    }
                  />
                  <span className="skill-name font-display">
                    {hud.mujinkafuDrawingQ
                      ? 'FINISH Q!'
                      : hud.mujinkafuPerfectSheatheReady
                      ? 'NHẤT THIỂM!'
                      : `SHEATHE (${hud.mujinkafuTotalMarks})`}
                  </span>
                </button>
              )}

              {isJuraen && (
                <button
                  className={`skill-card ${hud.juraenForm === 'cannon' ? 'ready-ult' : ''}`}
                  onClick={() => engineRef.current?.triggerGrabThrowFromUi()}
                  title="Đổi dạng giữa Xích Thương (cận chiến) và Pháo Áp Suất (tầm xa)!"
                >
                  <span className="skill-key font-display">R</span>
                  <Crosshair size={22} color={hud.juraenForm === 'cannon' ? '#facc15' : '#14b8a6'} />
                  <span className="skill-name font-display">
                    {hud.juraenForm === 'cannon' ? '→ LANCE' : '→ CANNON'}
                  </span>
                  {hud.juraenTransformCooldown > 0 && (
                    <div className="skill-cd-overlay font-display">{hud.juraenTransformCooldown}</div>
                  )}
                </button>
              )}

              {isGNyx && (
                <button
                  className={`skill-card ${hud.gnyxPuppetMode === 'hold' ? 'ready-ult' : ''}`}
                  onClick={() => engineRef.current?.triggerGrabThrowFromUi()}
                  title="Chuyển Hình Nhân giữa Theo Chân và Giữ Chỗ để dựng gọng kìm Kẹp Chỉ!"
                >
                  <span className="skill-key font-display">R</span>
                  <Users size={22} color={hud.gnyxPuppetMode === 'hold' ? '#e0f2fe' : '#d946ef'} />
                  <span className="skill-name font-display">
                    {hud.gnyxPuppetMode === 'hold' ? 'HOLDING' : 'FOLLOW'}
                  </span>
                  {hud.gnyxPuppetRespawnTimer > 0 && (
                    <div className="skill-cd-overlay font-display">{hud.gnyxPuppetRespawnTimer}s</div>
                  )}
                </button>
              )}

              {isAlkone && (
                <button
                  className={`skill-card ${
                    hud.alkoneActiveDaggers > 0 && hud.alkoneBlinkCooldown <= 0 ? 'ready-ult' : ''
                  }`}
                  onClick={() => engineRef.current?.triggerGrabThrowFromUi()}
                  title="Tốc biến tức thì đến vị trí phi đao đang lơ lửng!"
                >
                  <span className="skill-key font-display">R</span>
                  <Zap size={22} color={hud.alkoneActiveDaggers > 0 ? '#f43f5e' : '#94a3b8'} />
                  <span className="skill-name font-display">
                    {hud.alkoneActiveDaggers > 0 ? 'BLINK DAO' : 'NEED E'}
                  </span>
                  {hud.alkoneBlinkCooldown > 0 ? (
                    <div className="skill-cd-overlay font-display">{hud.alkoneBlinkCooldown}</div>
                  ) : hud.alkoneActiveDaggers <= 0 ? (
                    <div className="skill-cd-overlay font-display" style={{ fontSize: 11 }}>
                      NO DAO
                    </div>
                  ) : null}
                </button>
              )}

              {isChind && (
                <>
                  <button
                    className={`skill-card ${
                      hud.chindPetalRecallActive
                        ? 'ready-ult'
                        : hud.chindSwordMode && hud.chindNearbyPetals <= 2
                        ? 'air-ready'
                        : ''
                    }`}
                    onClick={() => engineRef.current?.triggerPetalRecallFromUi()}
                    title="Bật/tắt gọi hoa anh đào từ xa bay về vùng đánh địch (bấm lại F để hủy khi cần an toàn!)"
                  >
                    <span className="skill-key font-display">F</span>
                    <Sparkles
                      size={22}
                      color={hud.chindPetalRecallActive ? '#fde047' : hud.chindSwordMode ? '#f472b6' : '#94a3b8'}
                    />
                    <span className="skill-name font-display">
                      {hud.chindPetalRecallActive ? 'HỦY GỌI' : hud.chindSwordMode ? 'GỌI HOA' : 'NEED Q'}
                    </span>
                    {!hud.chindSwordMode && (
                      <div className="skill-cd-overlay font-display" style={{ fontSize: 11 }}>
                        NO HOA
                      </div>
                    )}
                  </button>

                  <button
                    className={`skill-card ${
                      hud.chindSwordMode && hud.chindGrabCooldown <= 0 ? 'ready-ult' : ''
                    }`}
                    onClick={() => engineRef.current?.triggerGrabThrowFromUi()}
                    title="Bê đối thủ lên và ném ngang làm ngã dồn đội địch (dùng khi đang rút Kiếm Anh Đào)"
                  >
                    <span className="skill-key font-display">R</span>
                    <Hand size={22} color={hud.chindSwordMode ? '#f472b6' : '#94a3b8'} />
                    <span className="skill-name font-display">
                      {hud.chindSwordMode ? 'GRAB THROW' : 'NEED Q'}
                    </span>
                    {hud.chindGrabCooldown > 0 ? (
                      <div className="skill-cd-overlay font-display">{hud.chindGrabCooldown}</div>
                    ) : !hud.chindSwordMode ? (
                      <div className="skill-cd-overlay font-display" style={{ fontSize: 11 }}>
                        LOCKED
                      </div>
                    ) : null}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3-ACT ROGUELIKE EXPEDITION MAP / EVENT / VICTORY ==================== */}
      {hud.phase === 'playing' &&
        hud.expedition?.active &&
        hud.expedition.screen !== 'combat' &&
        !(hud.pendingRelicChoices && hud.pendingRelicChoices.length > 0) && (
          <ExpeditionOverlay
            hud={hud}
            onSelectNode={(nodeId) => engineRef.current?.selectExpeditionNode(nodeId)}
            onChooseEvent={(optId) => engineRef.current?.chooseExpeditionEvent(optId)}
            onRestartExpedition={() => engineRef.current?.restartGame()}
            onReturnLobby={() => engineRef.current?.returnToLobby()}
          />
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
          <div className="center-overlay">
            <div className="cmp-victory-card" style={{ borderColor: `${clearedArena.accentHex}88` }}>
              <div className="cmp-victory-kicker font-display" style={{ color: clearedArena.accentHex }}>
                {clearedArena.name} · STAGE {cv.stage}/10 HOÀN THÀNH
              </div>
              <h2 className="cmp-victory-title font-display">VƯỢT ẢI THÀNH CÔNG!</h2>

              {unlockedArena && (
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

              <div className="cmp-victory-actions">
                {cv.unlockedNextStage !== null && (
                  <button
                    type="button"
                    className="cta-btn font-display"
                    onClick={() => engineRef.current?.startCampaignStage(cv.mapId, cv.unlockedNextStage!)}
                  >
                    <Play size={17} fill="currentColor" /> STAGE {cv.unlockedNextStage} TIẾP THEO
                  </button>
                )}
                {cv.unlockedNextStage === null && unlockedArena && (
                  <button
                    type="button"
                    className="cta-btn font-display"
                    onClick={() => engineRef.current?.startCampaignStage(unlockedArena.id, 1)}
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
                  onClick={() => engineRef.current?.startCampaignStage(cv.mapId, cv.stage)}
                >
                  <RotateCcw size={14} /> Đánh Lại
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== PAUSE MODAL (ESC) ==================== */}
      {hud.phase === 'playing' && hud.paused && !hud.pendingRelicChoices && !hud.campaignVictory && (
        <div className="center-overlay">
          <div className="armory-modal" style={{ maxWidth: 460 }}>
            <div className="armory-header">
              <div>
                <div className="armory-title font-display">TẠM DỪNG · {activeChar.name}</div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  Về Sảnh để đổi tướng, phối đồ hoặc mở Shop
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
        <div className="center-overlay">
          <div className="title-badge font-display">
            {hud.mode === 'pvp_local'
              ? `PVP LOCAL REALTIME • PHÒNG #${hud.pvpLocalRoomId ?? '---'}`
              : hud.mode === 'duel'
              ? '1v1 HERO DUEL RESULT'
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
            {hud.mode === 'duel' || hud.mode === 'pvp_local'
              ? hud.duelWinner === 'player'
                ? 'VICTORY!'
                : 'DEFEATED'
              : 'DEFEATED'}
          </h1>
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
                      ? `S${hud.campaignStage}/10`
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
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            {hud.mode === 'pvp_local' ? (
              <>
                <button className="cta-btn" onClick={() => localPvpClient.requestRematch()}>
                  <RotateCcw size={19} /> TÁI ĐẤU NGAY
                </button>
                <button
                  className="util-btn active"
                  style={{ padding: '12px 20px', fontSize: 14 }}
                  onClick={() => {
                    engineRef.current?.returnToLobby();
                    localPvpClient.requestRedraft();
                    setPvpModalOpen(true);
                  }}
                >
                  <Swords size={16} /> CHỌN LẠI TƯỚNG (DRAFT)
                </button>
                <button
                  className="util-btn"
                  style={{ padding: '12px 20px', fontSize: 14 }}
                  onClick={() => {
                    localPvpClient.leaveRoom();
                    engineRef.current?.returnToLobby();
                  }}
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
        getLoadoutForHero={(heroId) => engineRef.current?.getHeroLoadout(heroId) ?? null}
        onClearError={() => setPvpError(null)}
        onClose={() => setPvpModalOpen(false)}
      />
    </div>
  );
}
