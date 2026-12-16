import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Bone,
  Crosshair,
  Eye,
  Flame,
  Gem,
  Hand,
  Home,
  Map,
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
  Wifi,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ARENA_THEMES } from './game/arena';
import {
  CHARACTER_DEFINITIONS,
  CHARACTER_LIST,
  GAME_MODES,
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
import { localPvpClient } from './game/features/localPvpClient';
import { PvpRoomView, PvpTransportKind } from './game/features/localPvpTypes';
import { HudSnapshot } from './game/types';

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

  // Armory, Shop/Gacha, In-Match Gear Inspector, Local PvP & Mobile AOV Controls
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [matchInspectorOpen, setMatchInspectorOpen] = useState(false);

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
    }
    if (hud.phase !== 'playing') {
      setMatchInspectorOpen(false);
    }
  }, [hud.phase]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Tab' && hud.phase === 'playing') {
        e.preventDefault();
        setMatchInspectorOpen((prev) => !prev);
      } else if (e.code === 'KeyU') {
        if (hud.phase === 'lobby') {
          setShopOpen(false);
          setArmoryOpen((prev) => !prev);
        } else if (hud.phase === 'playing') {
          setMatchInspectorOpen((prev) => !prev);
        }
      } else if (e.code === 'Escape') {
        if (shopOpen) setShopOpen(false);
        else if (armoryOpen) setArmoryOpen(false);
        else if (matchInspectorOpen) setMatchInspectorOpen(false);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [hud.phase, armoryOpen, shopOpen, matchInspectorOpen]);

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
      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && isMobileDevice && (
        <MobileLobbyOverlay
          hud={hud}
          onSelectMode={(mode) => engineRef.current?.selectMode(mode)}
          onSelectArena={(theme) => engineRef.current?.selectArenaTheme(theme)}
          onPreviewSkill={(kind) => engineRef.current?.previewSkill(kind)}
          onOpenArmory={() => {
            setShopOpen(false);
            setArmoryOpen(true);
          }}
          onOpenShop={() => {
            setArmoryOpen(false);
            setShopOpen(true);
          }}
          onOpenPvp={() => {
            setArmoryOpen(false);
            setShopOpen(false);
            setPvpModalOpen(true);
          }}
          onStartGame={() => engineRef.current?.startGame()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleFullscreen={toggleFullscreen}
        />
      )}

      {/* ==================== CLEAN SLIM LIVE LOBBY (PC) ==================== */}
      {hud.phase === 'lobby' && !armoryOpen && !isMobileDevice && (
        <div className="lobby-shell">
          <div className="lobby-topbar">
            <div className="lobby-brand">
              <span className="lobby-logo font-display">STICKMAN BATTLE</span>
              <span className="lobby-subtag font-display">LIVE LOBBY</span>
            </div>
            <div className="utility-bar">
              <span
                className="fps-badge font-display"
                title="Kỷ lục đã lưu tự động trên trình duyệt"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#fde047' }}
              >
                <Trophy size={12} /> W{hud.bestWave} • BOSS {hud.bestBossKills}
              </span>
              <span className="souls-pill font-display" style={{ padding: '4px 10px', fontSize: 12 }}>
                ✦ {hud.souls} SOULS
              </span>
              <span className="fps-badge font-display">{hud.fps} FPS</span>
              <button
                className="util-btn pvp-highlight"
                onClick={() => {
                  setArmoryOpen(false);
                  setShopOpen(false);
                  setPvpModalOpen(true);
                }}
              >
                <Wifi size={14} /> PvP Local (Phòng ID)
              </button>
              {isMobileDevice && (
                <button
                  className="util-btn"
                  title="Toàn màn hình"
                  onClick={toggleFullscreen}
                >
                  <Maximize2 size={14} />
                </button>
              )}
              <button
                className="util-btn armory-highlight"
                onClick={() => {
                  setShopOpen(false);
                  setArmoryOpen(true);
                }}
              >
                <Users size={14} /> Armory &amp; Build Đồ [U]
              </button>
              <button
                className="util-btn"
                style={{ borderColor: 'rgba(250, 204, 21, 0.55)', color: '#fef08a' }}
                onClick={() => {
                  setArmoryOpen(false);
                  setShopOpen(true);
                }}
              >
                <ShoppingBag size={14} /> Cửa Hàng &amp; Gacha
              </button>
              <button
                className={`util-btn ${hud.showRig ? 'active' : ''}`}
                onClick={() => engineRef.current?.toggleRig()}
              >
                <Bone size={14} /> Rig [T]
              </button>
              <button
                className="util-btn"
                title="Xóa dữ liệu đã lưu (Souls, Hòm đồ, Pity, Kỷ lục)"
                onClick={() => {
                  if (window.confirm('Xóa toàn bộ Souls, Hòm đồ, Loadout và kỷ lục đã lưu?')) {
                    engineRef.current?.resetSavedProgress();
                  }
                }}
              >
                <Trash2 size={14} />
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
                  title={`Chuyển sang bài nhạc khác (${hud.bgmTrackCount} bài)`}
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
            </div>
          </div>

          <div className="lobby-body">
            {/* Left: Slim Selected Hero Identity Card + Open Hero Vault CTA */}
            <div className="lobby-roster">
              <div className="selected-hero-card" style={{ borderColor: `${activeChar.accentHex}66` }}>
                <span
                  className="role-chip font-display"
                  style={{ color: activeChar.accentHex, borderColor: `${activeChar.accentHex}66` }}
                >
                  {activeChar.roleLabelVi}
                </span>
                <div>
                  <div
                    className="font-display"
                    style={{ fontSize: 28, fontWeight: 700, color: activeChar.accentHex, lineHeight: 1.05 }}
                  >
                    {activeChar.name}
                  </div>
                  <div className="roster-meta font-display" style={{ marginTop: 3 }}>
                    {activeChar.titleVi} • {activeChar.weaponName}
                  </div>
                </div>
                <div
                  className="font-display"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: '6px 10px',
                    padding: '10px 11px',
                    borderRadius: 10,
                    background: 'rgba(15, 23, 42, 0.72)',
                    border: `1px solid ${activeChar.accentHex}33`,
                    fontSize: 11.5,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Max HP</span>
                    <strong style={{ color: '#4ade80' }}>{computedLobbyStats.maxHp}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>
                      {activeChar.stats.damageType === 'magic'
                        ? 'ATK Phép'
                        : activeChar.stats.damageType === 'hybrid'
                        ? 'ATK Lai'
                        : 'ATK V.Lý'}
                    </span>
                    <strong
                      style={{
                        color: activeChar.stats.damageType === 'magic' ? '#38bdf8' : '#fb923c',
                      }}
                    >
                      {computedLobbyStats.effectiveAtk}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>DEF (Giáp)</span>
                    <strong style={{ color: '#e2e8f0' }}>{computedLobbyStats.armor}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>M.DEF (GP)</span>
                    <strong style={{ color: '#7dd3fc' }}>{computedLobbyStats.magicArmor}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Tỉ Lệ CRIT</span>
                    <strong style={{ color: '#fde047' }}>
                      {Math.round(computedLobbyStats.critRate * 100)}%
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>ST CRIT</span>
                    <strong style={{ color: '#facc15' }}>
                      {Math.round(computedLobbyStats.critDamage * 100)}%
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Tốc Chạy</span>
                    <strong style={{ color: '#cbd5e1' }}>{computedLobbyStats.moveSpeed}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Tốc Đánh</span>
                    <strong style={{ color: '#cbd5e1' }}>{computedLobbyStats.attackSpeedMult.toFixed(2)}x</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Giảm CD</span>
                    <strong style={{ color: '#c084fc' }}>{Math.round(computedLobbyStats.cdrPct * 100)}%</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Hút Máu</span>
                    <strong style={{ color: '#fb7185' }}>{Math.round(computedLobbyStats.lifestealPct * 100)}%</strong>
                  </div>
                </div>

                {/* Equipped Gear & Runes Compact Preview */}
                <div style={{ marginTop: 2 }}>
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
                </div>

                <div className="rating-list font-display">
                  <div className="rating-row">
                    <span>Sức mạnh</span>
                    <div className="rating-right">
                      <div className="rating-pips">
                        {Array.from({ length: 9 }).map((_, i) => (
                          <div
                            key={i}
                            className={`rating-pip power ${i < activeChar.ratings.power ? 'on' : ''}`}
                          />
                        ))}
                      </div>
                      <span className="rating-val">{activeChar.ratings.power}/9</span>
                    </div>
                  </div>
                  <div className="rating-row">
                    <span>Cơ động</span>
                    <div className="rating-right">
                      <div className="rating-pips">
                        {Array.from({ length: 9 }).map((_, i) => (
                          <div
                            key={i}
                            className={`rating-pip mobility ${
                              i < activeChar.ratings.mobility ? 'on' : ''
                            }`}
                          />
                        ))}
                      </div>
                      <span className="rating-val">{activeChar.ratings.mobility}/9</span>
                    </div>
                  </div>
                  <div className="rating-row">
                    <span>Độ khó</span>
                    <DifficultyStars stars={activeChar.difficultyStars} size={11} />
                  </div>
                </div>

                <button
                  className="vault-open-btn"
                  onClick={() => {
                    setShopOpen(false);
                    setArmoryOpen(true);
                  }}
                >
                  <Users size={15} /> ARMORY — ĐỔI TƯỚNG &amp; BUILD ĐỒ [U]
                </button>
              </div>
            </div>

            {/* Center: Open Live PixiJS Preview Stage + Skill Preview Buttons */}
            <div className="lobby-stage-center">
              <div className="preview-dock">
                <span className="preview-label font-display">
                  <Eye size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  XEM CHIÊU:
                </span>
                <button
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
                  Đánh Thường
                </button>
                <button
                  className="preview-btn"
                  onClick={() => engineRef.current?.previewSkill('skillE')}
                >
                  <Zap size={13} color={activeChar.accentHex} /> Chiêu E
                </button>
                <button
                  className="preview-btn"
                  onClick={() => engineRef.current?.previewSkill('skillQ')}
                >
                  <Flame size={13} color="#fde047" /> Chiêu Q
                </button>
              </div>
            </div>

            {/* Right: Selected Character Kit + Game Mode Selector + FIGHT CTA */}
            <div className="lobby-right-panel" style={{ borderColor: `${activeChar.accentHex}55` }}>
              <div className="kit-header">
                <span className="kit-hero-name font-display" style={{ color: activeChar.accentHex }}>
                  {activeChar.name}
                </span>
                <DifficultyStars stars={activeChar.difficultyStars} size={11} />
              </div>
              <div className="kit-archetype font-display">
                {activeChar.archetype} • {activeChar.difficultyLabel}
              </div>

              <div className="kit-skill-list">
                <div>
                  <strong>Nội tại:</strong> {activeChar.skills.passive}
                </div>
                <div>
                  <strong>Đánh (LMB/J):</strong> {activeChar.skills.basic}
                </div>
                <div>
                  <strong>Chiêu E:</strong> {activeChar.skills.skillE}
                </div>
                <div>
                  <strong>Chiêu Q:</strong> {activeChar.skills.skillQ}
                </div>
              </div>

              <div>
                <div className="lobby-section-label font-display" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Map size={12} /> ĐẤU TRƯỜNG
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, marginBottom: 8 }}>
                  {ARENA_THEMES.map((t) => {
                    const selected = hud.arenaTheme === t.id;
                    return (
                      <button
                        key={t.id}
                        className={`mode-btn ${selected ? 'selected' : ''}`}
                        style={{
                          padding: '6px 7px',
                          textAlign: 'center',
                          borderColor: selected ? t.accentHex : undefined,
                          boxShadow: selected ? `0 0 12px ${t.accentHex}33` : undefined,
                        }}
                        title={t.subtitle}
                        onClick={() => engineRef.current?.selectArenaTheme(t.id)}
                      >
                        <div
                          className="font-display"
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: selected ? t.accentHex : '#e2e8f0',
                            lineHeight: 1.2,
                          }}
                        >
                          {t.name}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="lobby-section-label font-display">CHẾ ĐỘ ĐẤU</div>
                <div className="mode-list">
                  {GAME_MODES.map((m) => (
                    <button
                      key={m.id}
                      className={`mode-btn ${hud.mode === m.id ? 'selected' : ''}`}
                      onClick={() => engineRef.current?.selectMode(m.id)}
                    >
                      <div className="mode-btn-top font-display">
                        <span>{m.name}</span>
                        <span className="mode-badge">{m.badge}</span>
                      </div>
                      <div className="mode-sub">{m.subtitle}</div>
                    </button>
                  ))}
                </div>

                {hud.mode === 'duel' && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: '8px 9px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.78)',
                      border: '1px solid rgba(250, 204, 21, 0.35)',
                    }}
                  >
                    <div
                      className="font-display"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                        fontSize: 10.5,
                        color: '#fde047',
                        fontWeight: 700,
                      }}
                    >
                      <span>ĐỐI THỦ 1v1 (AI DUELIST)</span>
                      <span style={{ display: 'flex', gap: 5 }}>
                        <button
                          className="util-btn"
                          style={{ padding: '2px 7px', fontSize: 10 }}
                          onClick={() => engineRef.current?.selectDuelOpponent(hud.characterId)}
                          title="Đấu Gương với chính tướng bạn đang chọn"
                        >
                          MIRROR
                        </button>
                        <button
                          className="util-btn"
                          style={{ padding: '2px 7px', fontSize: 10 }}
                          onClick={() => engineRef.current?.randomizeDuelOpponent()}
                          title="Chọn đối thủ ngẫu nhiên"
                        >
                          NGẪU NHIÊN
                        </button>
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4 }}>
                      {CHARACTER_LIST.map((ch) => {
                        const sel = hud.duelOpponentId === ch.id;
                        return (
                          <button
                            key={ch.id}
                            className={`mode-btn ${sel ? 'selected' : ''}`}
                            style={{
                              padding: '4px 5px',
                              textAlign: 'center',
                              borderColor: sel ? ch.accentHex : undefined,
                              boxShadow: sel ? `0 0 10px ${ch.accentHex}40` : undefined,
                            }}
                            onClick={() => engineRef.current?.selectDuelOpponent(ch.id)}
                          >
                            <div
                              className="font-display"
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                color: sel ? ch.accentHex : '#cbd5e1',
                              }}
                            >
                              {ch.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <button
                className="cta-btn"
                style={{
                  width: '100%',
                  background: isAlkone
                    ? 'linear-gradient(135deg, #be123c, #e11d48, #f43f5e)'
                    : isDenrai
                    ? 'linear-gradient(135deg, #b45309, #d97706, #f59e0b)'
                    : isChind
                    ? 'linear-gradient(135deg, #581c87, #9333ea, #be123c)'
                    : isAether
                    ? 'linear-gradient(135deg, #0369a1, #0284c7, #38bdf8)'
                    : isKazetsu
                    ? 'linear-gradient(135deg, #3f6212, #65a30d, #a3e635)'
                    : isGNyx
                    ? 'linear-gradient(135deg, #701a75, #a21caf, #d946ef)'
                    : isJuraen
                    ? 'linear-gradient(135deg, #115e59, #0d9488, #facc15)'
                    : isTakayo
                    ? 'linear-gradient(135deg, #312e81, #4f46e5, #38bdf8)'
                    : isOceanor
                    ? 'linear-gradient(135deg, #0e7490, #06b6d4, #67e8f9)'
                    : isHuyiyang
                    ? 'linear-gradient(135deg, #991b1b, #ef4444, #facc15)'
                    : isKensei
                    ? 'linear-gradient(135deg, #7f1d1d, #dc2626, #e2e8f0)'
                    : isChronos
                    ? 'linear-gradient(135deg, #0c4a6e, #38bdf8, #fbbf24)'
                    : isNagozae
                    ? 'linear-gradient(135deg, #2e1065, #7c3aed, #38bdf8)'
                    : isZhiMing
                    ? 'linear-gradient(135deg, #991b1b, #f97316, #10b981)'
                    : isMujinkafu
                    ? 'linear-gradient(135deg, #0f172a, #334155, #e2e8f0)'
                    : undefined,
                }}
                onClick={() => {
                  if (hud.mode === 'pvp_local') {
                    setArmoryOpen(false);
                    setShopOpen(false);
                    setPvpModalOpen(true);
                  } else {
                    engineRef.current?.startGame();
                  }
                }}
              >
                {hud.mode === 'pvp_local' ? <Wifi size={19} /> : <Play size={19} fill="currentColor" />}
                {hud.mode === 'pvp_local' ? 'MỞ PHÒNG PVP LOCAL (PHÒNG ID)' : `CHIẾN ĐẤU — ${activeChar.name}`}
              </button>
            </div>
          </div>

          <div />
        </div>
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
          inventory={hud.inventory}
          heroLoadouts={hud.heroLoadouts}
          gachaPity={hud.gachaPity}
          shopRotation={hud.shopRotation}
          onBuyGear={(id) => engineRef.current?.buyShopGear(id) ?? false}
          onBuyRune={(id) => engineRef.current?.buyShopRune(id) ?? false}
          onRefreshShop={() => engineRef.current?.refreshShopRotation() ?? false}
          onRollGacha={(count) => engineRef.current?.rollGacha(count) ?? null}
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
                        ? '★ GÓC CHUẨN — CLICK BẮN ĐẠN ĐỘC!'
                        : hud.denraiCoinZone === 'danger'
                        ? '⚠ GÓC PHẢN — SẼ TỰ TRÚNG MÌNH!'
                        : '↗ LỆCH GÓC — NẢY CHÉO'}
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
                    <Flame size={14} /> KIẾM Ý: {hud.roninSwordIntent}/5 — ĐỦ 5 PHÓNG SÓNG HỎA KIẾM!
                  </div>
                )}

                {hud.roninDmgResistTimer > 0 && (
                  <div className="buff-pill resist">
                    <Shield size={14} /> 20% KHÁNG SÁT THƯƠNG • {hud.roninDmgResistTimer}s
                  </div>
                )}

                {hud.alkoneBloodRageTimer > 0 && (
                  <div className="buff-pill blood-rage">
                    <Flame size={14} />
                    HUYẾT NỘ (5s • -15% TỐC • ĐÁNH VÔ HẠN!): {hud.alkoneBloodRageTimer}s • NỘ {hud.alkoneRageStacks}
                    {hud.alkoneRageStacks >= 6 ? ' 🔥 100% CRIT & HÚT 14%!' : '/6'}
                  </div>
                )}

                {isAlkone && hud.alkoneBasicStrikes > 0 && hud.alkoneBloodRageTimer <= 0 && (
                  <div className="buff-pill daggers">
                    <Swords size={14} />
                    NHỊP DAO THƯỜNG: {hud.alkoneBasicStrikes}/5 (ĐỦ 5 HỒI 1.5s)
                  </div>
                )}

                {hud.alkoneActiveDaggers > 0 && (
                  <div className="buff-pill daggers">
                    <Zap size={14} />
                    PHI ĐAO (▽): {hud.alkoneDaggersCollected}/3 ({hud.alkoneDaggerTimer}s) • NHẢY HOẶC BẤM [R] TỐC BIẾN!
                  </div>
                )}

                {hud.alkoneEmpoweredStabReady && (
                  <div className="buff-pill stab-ready">
                    <Swords size={14} /> CLICK / J NGAY — CHÍCH CỰC THỐN!
                  </div>
                )}

                {hud.denraiStealthTimer > 0 && (
                  <div className="buff-pill stealth">
                    <Eye size={14} /> TÀNG HÌNH • {hud.denraiStealthTimer}s
                  </div>
                )}

                {hud.chindAberrationActive && (
                  <div className="buff-pill aberration">
                    <Sparkles size={14} /> DỊ THỂ (&lt;20% HP): +15% ST • -10% CD • +5% THỜI GIAN
                  </div>
                )}

                {hud.chindAimingE && (
                  <div className="buff-pill chind-radar">
                    <Crosshair size={14} /> RADAR QUÉT ({hud.chindAimTimer}s) — CLICK / E PHÓNG XÍCH LỬA 10M!
                  </div>
                )}

                {hud.chindSubstituteTimer > 0 && (
                  <div className="buff-pill sakura-sub">
                    <Shield size={14} /> ANH ĐÀO THẾ THÂN: {hud.chindSubstituteTimer}s (ĐỢI ĐÒN ĐẦU • Q VỠ NGAY)
                  </div>
                )}

                {hud.chindSwordMode && (
                  <div className="buff-pill sakura-sword">
                    <Swords size={14} /> HOA ANH ĐÀO 7★ ({hud.chindBlossomPetals} LÁ • KHÔNG TRỪ HOA): [LMB] TIẾN ĐÁNH CRIT VỌT • [RMB] BIẾN HOA NÉ ĐÒN!
                    {hud.chindPetalRecallActive ? ' • ĐANG GỌI HOA [F]' : ''}
                  </div>
                )}

                {isChind && (hud.chindBleedMarksMax > 0 || hud.chindWeakenedEnemies > 0) && (
                  <div className={`buff-pill ${hud.chindBleedMarksMax >= 5 ? 'empowered' : 'venom-danger'}`}>
                    <Flame size={14} />{' '}
                    {hud.chindBleedMarksMax > 0
                      ? `VẾT CẮT SÁT: ${hud.chindBleedMarksMax}/7 (ĐỦ 7 TỰ SIẾT NỔ MÁU & -30% CHIẾN ĐẤU 24s!)`
                      : ''}
                    {hud.chindBleedMarksMax > 0 && hud.chindWeakenedEnemies > 0 ? ' • ' : ''}
                    {hud.chindWeakenedEnemies > 0
                      ? `${hud.chindWeakenedEnemies} ĐỊCH SUY YẾU -30% CHIẾN ĐẤU (24s)!`
                      : ''}
                  </div>
                )}

                {hud.aetherBeamTimer > 0 && (
                  <div className="buff-pill aberration">
                    <Zap size={14} /> LÔI QUANG 360°: {hud.aetherBeamTimer}s — GIỮ CHUỘT TRÁI XOAY TRÒN 360° (+15% XUYÊN GP • CHẬM 40%)
                  </div>
                )}

                {hud.aetherStormTimer > 0 && (
                  <div className="buff-pill aberration">
                    <Sparkles size={14} /> BÃO SÉT TRƯỢNG THIÊN: {hud.aetherStormTimer}s • ĐỘ CAO: {hud.aetherAltitudeMeters}m — [W / S] BAY NÉ SÉT • CHOÁNG 1.2s!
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
                      ? `PHONG KHAI (${hud.kazetsuWindPrimedTimer}s) — ĐÁNH THƯỜNG PHÓNG LỐC XOÁY!`
                      : `PHONG LỰC: ${hud.kazetsuWind}/100${hud.kazetsuWind >= 50 ? ' (+8% TỐC CHẠY)' : ''}`}
                  </div>
                )}

                {hud.kazetsuStormActive && (
                  <div className="buff-pill empowered">
                    <Sparkles size={14} /> CUỒNG PHONG CỬU THIÊN ĐANG HOẠT ĐỘNG!
                  </div>
                )}

                {isKazetsu && hud.kazetsuPostQSpeedTimer > 0 && (
                  <div className="buff-pill resist">
                    <Wind size={14} /> HẬU PHONG: +15% TỐC CHẠY ({hud.kazetsuPostQSpeedTimer}s)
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
                      ? `HÌNH NHÂN VỠ — TÁI SINH SAU ${hud.gnyxPuppetRespawnTimer}s`
                      : `HÌNH NHÂN ${hud.gnyxPuppetHp}/${hud.gnyxPuppetMaxHp} HP • [${
                          hud.gnyxPuppetMode === 'hold' ? 'GIỮ CHỖ' : 'THEO CHÂN'
                        }] (R)`}
                  </div>
                )}

                {isGNyx && hud.gnyxChainPullTimer > 0 && (
                  <div className="buff-pill empowered">
                    <Zap size={14} /> CHUYỀN CHỈ ({hud.gnyxChainPullTimer}s) — CHẠM E KÉO RỐI MIỄN CD (+30% ST)!
                  </div>
                )}

                {isGNyx && hud.gnyxStageTimer > 0 && (
                  <div className="buff-pill aberration">
                    <Sparkles size={14} /> SÂN KHẤU RỐI MA ({hud.gnyxStageTimer}s) — NỐI {hud.gnyxLinkedCount} ĐỊCH (LAN 62% ST)!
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
                      ? 'PHÁO ÁP SUẤT'
                      : hud.juraenHasLance
                      ? 'XÍCH THƯƠNG'
                      : 'DAO GĂM (MẤT GIÁO!)'}{' '}
                    • ĐẠN {hud.juraenAmmo}/{hud.juraenMaxAmmo} • NHIỆT {hud.juraenHeat}%
                    {!hud.juraenHasLance
                      ? ' — CHẠY LẠI NHẶT GIÁO HOẶC [R] SANG PHÁO!'
                      : hud.juraenOverheatTimer > 0
                      ? ` (QUÁ NHIỆT ${hud.juraenOverheatTimer}s)`
                      : hud.juraenHeat >= 60
                      ? ' (ÁP SUẤT CAO +15% PHÁO!)'
                      : ''}
                  </div>
                )}

                {isJuraen && hud.juraenAimingE && (
                  <div className="buff-pill empowered">
                    <Crosshair size={14} /> GHIM VỊ TRÍ BỔ NHÀO — CLICK CHUỘT ĐỂ NHẢY VÒNG CUNG (150 ST + CHOÁNG 1s)!
                  </div>
                )}

                {isJuraen && hud.juraenAimingQ && (
                  <div className="buff-pill aberration">
                    <Flame size={14} /> PHI GIÁO RADAR ({hud.juraenAimQTimer}s) — BẤM [Q] / CLICK ĐỂ PHI (TRÚNG ĐẦU = TẤT SÁT!)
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
                      ? `HẾT KIẾM KHÍ (${hud.mujinkafuMana}/${hud.mujinkafuMaxMana}) — CHỜ HỒI HOẶC BẤM [R] TRA KIẾM!`
                      : `KIẾM KHÍ (MANA): ${hud.mujinkafuMana}/${hud.mujinkafuMaxMana} (-14/đòn thường)`}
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
                      ? `NHẤT THIỂM SẴN SÀNG! BẤM [R] NGAY (${hud.mujinkafuTotalMarks} VẾT • +25% ST & +15 NL)`
                      : `VẾT TRẢM ẨN: ${hud.mujinkafuTotalMarks} — BẤM [R] TRA KIẾM KÍCH NỔ!`}
                  </div>
                )}

                {isMujinkafu && hud.mujinkafuAfterimageTimer > 0 && (
                  <div className="buff-pill empowered">
                    <Zap size={14} /> ẢNH KIẾM ({hud.mujinkafuAfterimageTimer}s) — BẤM [E] LẦN 2 CẮT XUYÊN VỀ!
                  </div>
                )}

                {isMujinkafu && hud.mujinkafuDrawingQ && (
                  <div className="buff-pill aberration">
                    <Sparkles size={14} /> VÔ HÌNH TRẢM ({hud.mujinkafuDrawTimer}s) — KÉO CHUỘT VẼ TỰ DO ({hud.mujinkafuDrawStrokes}/9 NÉT • {hud.mujinkafuDrawIntersections} GIAO ĐIỂM) • [R]/RMB CHÉM NGAY!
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
            />
          )}

          {/* Bottom Controls & Skills */}
          <div className={`hud-bottom ${isMobileDevice ? 'aov-hidden' : ''}`}>
            <div className="controls-legend">
              <span>
                <kbd>A</kbd>
                <kbd>D</kbd> Di chuyển
              </span>
              <span>
                <kbd>W</kbd>/<kbd>Space</kbd> Nhảy
              </span>
              {isDenrai ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Bắn (căn vùng xanh trên thanh góc!)
                  </span>
                  <span>
                    <kbd>E</kbd> Tung xu + Tàng hình
                  </span>
                  <span>
                    <kbd>Shift</kbd>/<kbd>RMB</kbd> Né + Nạp đầy đạn
                  </span>
                  <span>
                    <kbd>Q</kbd> High Noon
                  </span>
                </>
              ) : isAlkone ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Chích dao (5 đòn hồi 1.5s • Q đánh vô hạn!)
                  </span>
                  <span>
                    <kbd>E</kbd> Ném dao choáng 1s → 3 dao ngược (▽)
                  </span>
                  <span>
                    <kbd>R</kbd> Tốc biến tới phi đao đang bay!
                  </span>
                  <span>
                    <kbd>Q</kbd> Huyết Nộ 5s (-15% tốc • Kill reset E!)
                  </span>
                </>
              ) : isAether ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Ném Túi Phép (Sát thương phép)
                  </span>
                  <span>
                    <kbd>E</kbd> Tia Sét 180° (Giữ Chuột Trái di lên/xuống • Chậm 40% • +15% Xuyên GP)
                  </span>
                  <span>
                    <kbd>Q</kbd> Bão Sét 7s / CD 17s (Khiên bất khả xâm phạm • Mở rộng map!)
                  </span>
                </>
              ) : isChind ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd>{' '}
                    {hud.chindAimingE
                      ? 'BẮN XÍCH LỬA 10M!'
                      : hud.chindSwordMode
                      ? 'LMB tiến đánh CRIT • RMB biến sang hoa khác!'
                      : 'Quăng chuỗi xích đầu giáo'}
                  </span>
                  <span>
                    <kbd>E</kbd> Quét Radar 3s → Xích lửa 10m
                  </span>
                  <span>
                    <kbd>Q</kbd> Anh Đào (map 100m • trúng đòn mất hoa!)
                  </span>
                  <span>
                    <kbd>F</kbd> Gọi hoa bay về / Hủy gọi (an toàn)
                  </span>
                  <span>
                    <kbd>R</kbd> Bê &amp; Ném địch ngã dồn!
                  </span>
                </>
              ) : isTFuneon ? (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Tự đổi &lt;=1.5m Dùi Cui+Khiên / &gt;1.5m Súng Trường
                  </span>
                  <span>
                    <kbd>E</kbd> Chạm: Đẩy 5m + Chích điện • Air E: Đập đầu 2s choáng
                  </span>
                  <span>
                    <kbd>Giữ E</kbd>/<kbd>R</kbd> Thủ sâu SWAT (Phản 15% ST + Tích Ức Chế)
                  </span>
                  <span>
                    <kbd>Q</kbd> Gần: Áp Chế 190% CRIT • Xa: Tiểu Liên sấy xuyên giáp
                  </span>
                </>
              ) : (
                <>
                  <span>
                    <kbd>Click</kbd>/<kbd>J</kbd> Trường Kiếm 5-Hit (+28 Giáp • Song Kiếm Ý)
                  </span>
                  <span>
                    <kbd>Lùi+Click</kbd> Xoay sau
                  </span>
                  <span>
                    <kbd>Chạy+Click</kbd> Lướt đâm
                  </span>
                  <span>
                    <kbd>Q</kbd> +40% Map • 7s Tự chỉ 15 Kiếm (hết 7s hoàn 90% CD!)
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
                    <Gem size={22} /> CHỌN CỔ VẬT (RELIC DRAFT)
                  </div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 2 }}>
                    Chọn 1 trong 3 Cổ Vật để cường hóa sức mạnh cho lượt chơi hiện tại
                  </div>
                </div>
                <span className="souls-pill font-display">
                  ĐÃ SỞ HỮU: {hud.activeRelics.length} RELIC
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
                      ? 'SỬ THI (EPIC)'
                      : relic.rarity === 'rare'
                      ? 'HIẾM (RARE)'
                      : 'THƯỜNG (COMMON)';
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
                        CHỌN CỔ VẬT NÀY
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

      {/* ==================== PAUSE MODAL (ESC) ==================== */}
      {hud.phase === 'playing' && hud.paused && !hud.pendingRelicChoices && (
        <div className="center-overlay">
          <div className="armory-modal" style={{ maxWidth: 460 }}>
            <div className="armory-header">
              <div>
                <div className="armory-title font-display">TẠM DỪNG — {activeChar.name}</div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  Muốn đổi tướng, phối đồ hoặc mở Shop &amp; Gacha hãy quay về Lobby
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
                <Play size={17} fill="currentColor" /> TIẾP TỤC CHIẾN ĐẤU [ESC]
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
                  <Home size={14} /> Về Lobby / Build Đồ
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
                  <div className="stat-value">{hud.wave}</div>
                  <div className="stat-label">STAGE</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{hud.defeated}</div>
                  <div className="stat-label">ENEMIES KO</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{hud.maxCombo}</div>
                  <div className="stat-label">MAX COMBO</div>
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
                <button
                  className="util-btn"
                  style={{ padding: '12px 22px', fontSize: 15 }}
                  onClick={() => engineRef.current?.returnToLobby()}
                >
                  <Home size={18} /> {hud.mode === 'duel' ? 'VỀ LOBBY ĐỔI ĐỐI THỦ' : 'VỀ LOBBY'}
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
