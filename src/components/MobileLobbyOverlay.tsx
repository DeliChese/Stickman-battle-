import {
  BookOpen,
  Flame,
  Maximize2,
  Play,
  ShoppingBag,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { BESTIARY_LIST } from '../game/features/bestiaryCatalog';
import {
  MAX_HERO_LEVEL,
  computeHeroPowerRating,
  getHeroLevel,
} from '../game/features/heroProgression';
import { HudSnapshot } from '../game/types';
import { HudGearStrip } from './MatchGearInspector';
import { TierBadge } from './TierBadge';

interface MobileLobbyOverlayProps {
  hud: HudSnapshot;
  onPreviewSkill: (kind: 'basic' | 'skillE' | 'skillQ') => void;
  onOpenArmory: () => void;
  onOpenShop: () => void;
  onOpenBestiary: () => void;
  onOpenBattleHub: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

export function MobileLobbyOverlay({
  hud,
  onPreviewSkill,
  onOpenArmory,
  onOpenShop,
  onOpenBestiary,
  onOpenBattleHub,
  onToggleMute,
  onToggleFullscreen,
}: MobileLobbyOverlayProps) {
  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const heroLevel = getHeroLevel(hud.characterId, hud.heroLevels);
  const heroPower = computeHeroPowerRating(hud.characterId, heroLevel);
  const discoveredCount = BESTIARY_LIST.filter((e) => Boolean(hud.bestiaryProgress[e.id])).length;

  return (
    <div className="m-lobby-shell">
      <div className="m-lobby-top">
        <div className="m-lobby-brand">
          <span className="m-lobby-logo font-display">STICKMAN BATTLE</span>
          <span className="m-pill gold font-display">✦ {hud.souls}</span>
          <span className="m-pill emerald font-display">◆ {hud.emeralds}</span>
          <span className="m-pill font-display">
            <Trophy size={11} /> W{hud.bestWave} · C{hud.bestExpeditionAct} · {hud.highestStyleRank}
          </span>
        </div>

        <div className="m-lobby-actions">
          <button type="button" className="m-top-btn font-display" onClick={onOpenBestiary}>
            <BookOpen size={13} /> Sổ Tay ({discoveredCount}/{BESTIARY_LIST.length})
          </button>
          <button type="button" className="m-top-btn shop font-display" onClick={onOpenShop}>
            <ShoppingBag size={13} /> Shop &amp; Gacha
          </button>
          <button type="button" className="m-top-btn icon" onClick={onToggleMute} aria-label="Âm thanh">
            {hud.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <button type="button" className="m-top-btn icon" onClick={onToggleFullscreen} aria-label="Toàn màn hình">
            <Maximize2 size={14} />
          </button>
        </div>
      </div>

      <div className="m-lobby-bottom">
        <div className="m-hero-card" style={{ borderColor: `${activeChar.accentHex}77` }}>
          <div className="m-hero-top">
            <div>
              <div
                className="m-hero-name font-display"
                style={{ color: activeChar.accentHex, display: 'flex', alignItems: 'center', gap: 7 }}
              >
                <span>{activeChar.name}</span>
                <TierBadge tier={activeChar.tier} size="xs" />
              </div>
              <div className="m-hero-sub font-display">
                Cấp {heroLevel}/{MAX_HERO_LEVEL} · SM {heroPower.current}/{heroPower.maxCap} ·{' '}
                {activeChar.roleLabelVi} · {activeChar.difficultyStars}★
              </div>
            </div>
            <button type="button" className="m-swap-btn font-display" onClick={onOpenArmory}>
              Đổi Tướng &amp; Đồ
            </button>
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

          <div className="m-preview-row">
            <button type="button" className="m-mini-btn font-display" onClick={() => onPreviewSkill('basic')}>
              <Swords size={11} color={activeChar.accentHex} /> Đánh
            </button>
            <button type="button" className="m-mini-btn font-display" onClick={() => onPreviewSkill('skillE')}>
              <Zap size={11} color={activeChar.accentHex} /> Chiêu E
            </button>
            <button type="button" className="m-mini-btn font-display" onClick={() => onPreviewSkill('skillQ')}>
              <Flame size={11} color="#fde047" /> Chiêu Q
            </button>
          </div>
        </div>

        <div className="m-play-dock single-cta">
          <button
            type="button"
            className="m-fight-cta battle-primary font-display"
            style={{
              background: `linear-gradient(135deg, ${activeChar.accentHex}, #ea580c)`,
              boxShadow: `0 8px 28px ${activeChar.accentHex}55`,
            }}
            onClick={onOpenBattleHub}
          >
            <Play size={20} fill="currentColor" />
            <span>BATTLE!</span>
          </button>
        </div>
      </div>
    </div>
  );
}
