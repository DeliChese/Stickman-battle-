import {
  Flame,
  Maximize2,
  Play,
  ShoppingBag,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  Zap,
} from 'lucide-react';
import { ARENA_THEMES } from '../game/arena';
import { CHARACTER_DEFINITIONS, GAME_MODES } from '../game/classes';
import { ArenaThemeId, GameMode, HudSnapshot } from '../game/types';

interface MobileLobbyOverlayProps {
  hud: HudSnapshot;
  onSelectMode: (mode: GameMode) => void;
  onSelectArena: (theme: ArenaThemeId) => void;
  onPreviewSkill: (kind: 'basic' | 'skillE' | 'skillQ') => void;
  onOpenArmory: () => void;
  onOpenShop: () => void;
  onOpenPvp: () => void;
  onStartGame: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

const SHORT_MODE_LABELS: Record<GameMode, string> = {
  survival: 'Survival',
  boss_rush: 'Boss Rush',
  duel: '1v1 AI',
  pvp_local: 'PvP LAN',
  training: 'Tập Luyện',
};

export function MobileLobbyOverlay({
  hud,
  onSelectMode,
  onSelectArena,
  onPreviewSkill,
  onOpenArmory,
  onOpenShop,
  onOpenPvp,
  onStartGame,
  onToggleMute,
  onToggleFullscreen,
}: MobileLobbyOverlayProps) {
  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const isPvp = hud.mode === 'pvp_local';

  return (
    <div className="m-lobby-shell">
      {/* Slim Native Game Top Bar */}
      <div className="m-lobby-top">
        <div className="m-lobby-brand">
          <span className="m-lobby-logo font-display">STICKMAN BATTLE</span>
          <span className="m-pill gold font-display">✦ {hud.souls}</span>
          <span className="m-pill font-display">
            <Trophy size={11} /> W{hud.bestWave}
          </span>
        </div>

        <div className="m-lobby-actions">
          <button className="m-top-btn pvp font-display" onClick={onOpenPvp}>
            <Wifi size={13} /> PvP Phòng ID
          </button>
          <button className="m-top-btn armory font-display" onClick={onOpenArmory}>
            <Users size={13} /> Tướng &amp; Đồ
          </button>
          <button className="m-top-btn shop font-display" onClick={onOpenShop}>
            <ShoppingBag size={13} /> Shop
          </button>
          <button className="m-top-btn icon" onClick={onToggleMute} aria-label="Âm thanh">
            {hud.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <button className="m-top-btn icon" onClick={onToggleFullscreen} aria-label="Toàn màn hình">
            <Maximize2 size={14} />
          </button>
        </div>
      </div>

      {/* Bottom Dock: Left Hero Card + Center Preview Pills + Right Mode & Fight CTA */}
      <div className="m-lobby-bottom">
        {/* Bottom-Left: Compact Selected Hero Badge */}
        <div className="m-hero-card" style={{ borderColor: `${activeChar.accentHex}77` }}>
          <div className="m-hero-top">
            <div>
              <div className="m-hero-name font-display" style={{ color: activeChar.accentHex }}>
                {activeChar.name}
              </div>
              <div className="m-hero-sub font-display">
                {activeChar.roleLabelVi} • {activeChar.difficultyStars}★
              </div>
            </div>
            <button className="m-swap-btn font-display" onClick={onOpenArmory}>
              Đổi Tướng
            </button>
          </div>
          <div className="m-preview-row">
            <button className="m-mini-btn font-display" onClick={() => onPreviewSkill('basic')}>
              <Swords size={11} color={activeChar.accentHex} /> Đánh
            </button>
            <button className="m-mini-btn font-display" onClick={() => onPreviewSkill('skillE')}>
              <Zap size={11} color={activeChar.accentHex} /> E
            </button>
            <button className="m-mini-btn font-display" onClick={() => onPreviewSkill('skillQ')}>
              <Flame size={11} color="#fde047" /> Q
            </button>
          </div>
        </div>

        {/* Bottom-Right: Compact Mode & Arena Selector + Big Fight CTA */}
        <div className="m-play-dock">
          <div className="m-chip-row">
            {ARENA_THEMES.map((t) => (
              <button
                key={t.id}
                className={`m-chip font-display ${hud.arenaTheme === t.id ? 'active' : ''}`}
                onClick={() => onSelectArena(t.id)}
              >
                {t.name}
              </button>
            ))}
          </div>
          <div className="m-chip-row">
            {GAME_MODES.map((m) => (
              <button
                key={m.id}
                className={`m-chip mode font-display ${hud.mode === m.id ? 'active' : ''}`}
                onClick={() => onSelectMode(m.id)}
              >
                {SHORT_MODE_LABELS[m.id]}
              </button>
            ))}
          </div>
          <button
            className="m-fight-cta font-display"
            style={{
              background: isPvp
                ? 'linear-gradient(135deg, #0284c7, #2563eb, #38bdf8)'
                : `linear-gradient(135deg, ${activeChar.accentHex}, #ea580c)`,
              boxShadow: isPvp
                ? '0 6px 22px rgba(56, 189, 248, 0.45)'
                : `0 6px 22px ${activeChar.accentHex}55`,
            }}
            onClick={() => (isPvp ? onOpenPvp() : onStartGame())}
          >
            {isPvp ? <Wifi size={17} /> : <Play size={17} fill="currentColor" />}
            {isPvp ? 'MỞ PHÒNG PVP LOCAL' : `CHIẾN ĐẤU — ${activeChar.name}`}
          </button>
        </div>
      </div>
    </div>
  );
}
