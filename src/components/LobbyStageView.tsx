import { GoldAmount } from './GoldAmount';
import React from 'react';
import {
  BookOpen,
  Flame,
  Play,
  Settings,
  ShoppingBag,
  Star,
  Swords,
  Trophy,
  UserRound,
  UserRoundPlus,
  Users,
  Zap,
} from 'lucide-react';
import { BattleMark } from './BattleMark';
import { TierBadge } from './TierBadge';
import { HudGearStrip } from './MatchGearInspector';
import { MAX_DIFFICULTY_STARS } from '../game/classes';
import { CharacterDefinition, StyleRankGrade } from '../game/types';
import type { HeroLoadout } from '../game/features/gearTypes';
import { MAX_HERO_LEVEL } from '../game/features/heroProgression';
import { ComputedPlayerStats } from '../game/features/gearEngine';
import { BESTIARY_LIST } from '../game/features/bestiaryCatalog';
import emeraldIcon from '../assets/images/emerald.webp';

export interface LobbyStageViewProps {
  activeChar: CharacterDefinition;
  activeHeroLevel: number;
  activeHeroPowerCurrent: number;
  activeHeroPowerCap: number;
  computedLobbyStats: ComputedPlayerStats;
  activeLoadout: HeroLoadout;
  bestWave: number;
  bestExpeditionAct: number;
  highestStyleRank: StyleRankGrade;
  souls: number;
  emeralds: number;
  username: string;
  bestiaryDiscoveredCount: number;
  coopBadgeText: string | number;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenArmory: () => void;
  onOpenRecruit: () => void;
  onOpenShop: () => void;
  onOpenBestiary: () => void;
  onOpenCoop: () => void;
  onPreviewSkill: (kind: 'basic' | 'skillE' | 'skillQ') => void;
  onEnterBattleHub: () => void;
}

/**
 * Memoized home lobby presentation layer.
 * Decouples lobby DOM from 20Hz combat HUD snapshots so high-frequency combat
 * ticks never trigger unnecessary lobby reconciliation.
 */
export const LobbyStageView = React.memo(function LobbyStageView(props: LobbyStageViewProps) {
  const {
    activeChar,
    activeHeroLevel,
    activeHeroPowerCurrent,
    activeHeroPowerCap,
    computedLobbyStats,
    activeLoadout,
    bestWave,
    bestExpeditionAct,
    highestStyleRank,
    souls,
    emeralds,
    username,
    bestiaryDiscoveredCount,
    coopBadgeText,
    onOpenProfile,
    onOpenSettings,
    onOpenArmory,
    onOpenRecruit,
    onOpenShop,
    onOpenBestiary,
    onOpenCoop,
    onPreviewSkill,
    onEnterBattleHub,
  } = props;

  return (
    <main className="home-stage" style={{ '--hero': activeChar.accentHex } as React.CSSProperties}>
      <header className="home-bar">
        <BattleMark />
        <div className="home-record">
          <Trophy size={16} /> Đợt {bestWave} <i /> Chương {bestExpeditionAct} <i /> Hạng {highestStyleRank}
        </div>
        <div className="home-money" title="Xu Vàng">
          <GoldAmount>{souls.toLocaleString('vi-VN')}</GoldAmount>
        </div>
        <div className="home-money" title="Ngọc Lục Bảo">
          <img src={emeraldIcon} alt="Ngọc" />
          {emeralds.toLocaleString('vi-VN')}
        </div>
        <button type="button" title="Hồ sơ" onClick={onOpenProfile}>
          <UserRound size={18} />
          <span>{username}</span>
        </button>
        <button type="button" aria-label="Cài đặt" onClick={onOpenSettings}>
          <Settings size={21} />
        </button>
      </header>

      <section className="home-hero">
        <div className="hero-class">
          <TierBadge tier={activeChar.tier} size="sm" /> {activeChar.roleLabelVi}
          <span
            className="diff-stars"
            title={`Độ khó ${activeChar.difficultyStars}/${MAX_DIFFICULTY_STARS} sao`}
          >
            {Array.from({ length: MAX_DIFFICULTY_STARS }).map((_, i) => (
              <Star
                key={i}
                size={12}
                className={`diff-star ${i < activeChar.difficultyStars ? 'filled' : ''} ${
                  activeChar.difficultyStars >= 6 ? 'extreme' : ''
                }`}
              />
            ))}
          </span>
        </div>
        <h1 className={activeChar.name.length > 8 ? 'long-name' : undefined}>{activeChar.name}</h1>
        <p>{activeChar.titleVi}</p>
        <div className="hero-power">
          <b>
            Cấp {activeHeroLevel}/{MAX_HERO_LEVEL}
          </b>
          <span>
            Lực Chiến <strong>{activeHeroPowerCurrent}</strong> / {activeHeroPowerCap}
          </span>
        </div>
        <div className="hero-stats">
          <span>
            HP <b>{computedLobbyStats.maxHp}</b>
          </span>
          <span>
            ATK <b>{computedLobbyStats.effectiveAtk}</b>
          </span>
          <span>
            CRIT <b>{Math.round(computedLobbyStats.critRate * 100)}%</b>
          </span>
          <span>
            SPD <b>{computedLobbyStats.attackSpeedMult.toFixed(2)}×</b>
          </span>
        </div>
        <HudGearStrip
          ownerLabel={activeChar.name}
          gearIds={[
            activeLoadout.slots.weapon,
            activeLoadout.slots.armor,
            activeLoadout.slots.mobility,
            activeLoadout.slots.core,
          ]}
          runeIds={[
            activeLoadout.runes.crimson,
            activeLoadout.runes.azure,
            activeLoadout.runes.amber,
          ]}
        />

        <button className="home-armory" onClick={onOpenArmory}>
          <Users size={20} /> Tướng &amp; Trang Bị <kbd>U</kbd>
        </button>
      </section>

      <nav className="home-links" aria-label="Tiện ích">
        <button onClick={onOpenRecruit}>
          <UserRoundPlus /> Chiêu Mộ
        </button>
        <button onClick={onOpenShop}>
          <ShoppingBag /> Cửa Hàng
        </button>
        <button
          title={`Sổ Tay Kẻ Địch · ${bestiaryDiscoveredCount}/${BESTIARY_LIST.length}`}
          onClick={onOpenBestiary}
        >
          <BookOpen /> Sổ Tay Địch <kbd>B</kbd>
        </button>
        <button onClick={onOpenCoop} title="Lập tổ đội Co-op LAN 2 người">
          <Users /> Tổ Đội LAN <small>{coopBadgeText}</small>
        </button>
      </nav>

      <footer className="home-floor">
        <div className="home-preview">
          <span>Thử chiêu</span>
          <button title={activeChar.skills.basic} onClick={() => onPreviewSkill('basic')}>
            <Swords /> Đánh
          </button>
          <button title={activeChar.skills.skillE} onClick={() => onPreviewSkill('skillE')}>
            <Zap /> Chiêu E
          </button>
          <button title={activeChar.skills.skillQ} onClick={() => onPreviewSkill('skillQ')}>
            <Flame /> Chiêu Q
          </button>
        </div>
        <button className="battle-entry-cta" onClick={onEnterBattleHub}>
          Chiến Đấu <Play size={24} fill="currentColor" />
        </button>
      </footer>
    </main>
  );
});
