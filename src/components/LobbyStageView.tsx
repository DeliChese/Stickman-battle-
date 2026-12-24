import { GoldAmount } from './GoldAmount';
import React from 'react';
import {
  ArrowDownToLine,
  BookOpen,
  Flame,
  Mail,
  Play,
  RefreshCw,
  ScrollText,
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
import { ALL_STORY_SCENES } from '../game/features/storyCatalog';
import { useI18n } from '../i18n/I18nProvider';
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
  chronicleUnlockedCount: number;
  coopBadgeText: string | number;
  onlineFriendsCount: number;
  pendingFriendReqCount: number;
  teamMemberCount: number;
  unclaimedMailCount: number;
  versionLabel: string;
  updateAvailable: boolean;
  checkingUpdate: boolean;
  onOpenFriends: () => void;
  onOpenMailbox: () => void;
  onRefreshGame: () => void;
  onCheckUpdate: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenArmory: () => void;
  onOpenRecruit: () => void;
  onOpenShop: () => void;
  onOpenBestiary: () => void;
  onOpenChronicle: () => void;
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
  const { t } = useI18n();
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
    chronicleUnlockedCount,
    coopBadgeText,
    onlineFriendsCount,
    pendingFriendReqCount,
    teamMemberCount,
    unclaimedMailCount,
    versionLabel,
    updateAvailable,
    checkingUpdate,
    onOpenFriends,
    onOpenMailbox,
    onRefreshGame,
    onCheckUpdate,
    onOpenProfile,
    onOpenSettings,
    onOpenArmory,
    onOpenRecruit,
    onOpenShop,
    onOpenBestiary,
    onOpenChronicle,
    onOpenCoop,
    onPreviewSkill,
    onEnterBattleHub,
  } = props;

  return (
    <main className="home-stage" style={{ '--hero': activeChar.accentHex } as React.CSSProperties}>
      <header className="home-bar">
        <div className="home-brand">
          <BattleMark />
          <button
            type="button"
            className={`home-version-pill ${updateAvailable ? 'is-update-ready' : ''}`}
            title={updateAvailable ? t('lobby.updateReady') : `${t('settings.currentVersion')}: ${versionLabel}`}
            onClick={onCheckUpdate}
          >
            {versionLabel}
            {updateAvailable && <span className="home-update-dot" aria-hidden="true" />}
          </button>
        </div>
        <div className="home-record">
          <Trophy size={16} /> {t('lobby.recordWave', { wave: bestWave })} <i /> {t('lobby.recordAct', { act: bestExpeditionAct })} <i /> {t('lobby.recordStyle', { grade: highestStyleRank })}
        </div>
        <div className="home-money" title={t('common.gold')}>
          <GoldAmount>{souls.toLocaleString('vi-VN')}</GoldAmount>
        </div>
        <div className="home-money" title={t('common.emeralds')}>
          <img src={emeraldIcon} alt={t('common.emeralds')} />
          {emeralds.toLocaleString('vi-VN')}
        </div>
        <button type="button" title={t('lobby.profile')} onClick={onOpenProfile}>
          <UserRound size={18} />
          <span>{username}</span>
        </button>
        <button
          type="button"
          className="home-bar-action"
          title={unclaimedMailCount > 0 ? `Hòm Thư (${unclaimedMailCount} quà mới)` : 'Hòm Thư & Gift Code'}
          aria-label="Hòm Thư & Gift Code"
          onClick={onOpenMailbox}
        >
          <Mail size={18} />
          {unclaimedMailCount > 0 && (
            <span className="home-mail-badge" aria-hidden="true">
              {unclaimedMailCount > 9 ? '9+' : unclaimedMailCount}
            </span>
          )}
        </button>
        <button
          type="button"
          className={`home-bar-action ${updateAvailable ? 'has-update' : ''}`}
          title={updateAvailable ? t('lobby.updateReady') : t('lobby.checkUpdate')}
          aria-label={updateAvailable ? t('lobby.updateReady') : t('lobby.checkUpdate')}
          disabled={checkingUpdate}
          onClick={onCheckUpdate}
        >
          <ArrowDownToLine size={18} />
          {updateAvailable && <span className="home-update-dot" aria-hidden="true" />}
        </button>
        <button
          type="button"
          className="home-bar-action"
          title={t('lobby.refresh')}
          aria-label={t('lobby.refresh')}
          onClick={onRefreshGame}
        >
          <RefreshCw size={18} />
        </button>
        <button type="button" aria-label={t('lobby.settings')} onClick={onOpenSettings}>
          <Settings size={21} />
        </button>
      </header>

      <section className="home-hero">
        <div className="hero-class">
          <TierBadge tier={activeChar.tier} size="sm" /> {activeChar.roleLabelVi}
          <span
            className="diff-stars"
            title={t('lobby.difficultyTitle', { stars: activeChar.difficultyStars, max: MAX_DIFFICULTY_STARS })}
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
          <b>{t('lobby.level', { lv: activeHeroLevel, max: MAX_HERO_LEVEL })}</b>
          <span>
            {t('lobby.power')} <strong>{activeHeroPowerCurrent}</strong> / {activeHeroPowerCap}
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
          <Users size={20} /> {t('lobby.armory')} <kbd>U</kbd>
        </button>
      </section>

      <nav className="home-links" aria-label={t('lobby.utilsAria')}>
        <button onClick={onOpenRecruit}>
          <UserRoundPlus /> {t('lobby.recruit')}
        </button>
        <button onClick={onOpenShop}>
          <ShoppingBag /> {t('lobby.shop')}
        </button>
        <button
          title={`${t('lobby.bestiary')} · ${bestiaryDiscoveredCount}/${BESTIARY_LIST.length}`}
          onClick={onOpenBestiary}
        >
          <BookOpen /> {t('lobby.bestiary')} <kbd>B</kbd>
        </button>
        <button
          title={`${t('lobby.chronicle')} · ${chronicleUnlockedCount}/${ALL_STORY_SCENES.length}`}
          onClick={onOpenChronicle}
        >
          <ScrollText /> {t('lobby.chronicle')} <small>{chronicleUnlockedCount}/{ALL_STORY_SCENES.length}</small>
        </button>
        <button onClick={onOpenCoop} title={t('lobby.coopTitle')}>
          <Users /> {t('lobby.coop')} <small>{coopBadgeText}</small>
        </button>
      </nav>

      <footer className="home-floor">
        <div className="home-preview">
          <span>{t('lobby.preview')}</span>
          <button title={activeChar.skills.basic} onClick={() => onPreviewSkill('basic')}>
            <Swords /> {t('lobby.basic')}
          </button>
          <button title={activeChar.skills.skillE} onClick={() => onPreviewSkill('skillE')}>
            <Zap /> {t('lobby.skillE')}
          </button>
          <button title={activeChar.skills.skillQ} onClick={() => onPreviewSkill('skillQ')}>
            <Flame /> {t('lobby.skillQ')}
          </button>
        </div>
        <div className="home-battle-cluster">
          <button
            type="button"
            className={`home-team-cta ${teamMemberCount > 0 ? 'has-team' : ''}`}
            onClick={onOpenFriends}
            title={
              teamMemberCount > 0
                ? t('team.inTeamTooltip', { count: teamMemberCount })
                : `${t('friends.nav')} (${onlineFriendsCount} ${t('friends.statusOnline')})`
            }
          >
            <Users size={20} />
            <span className="home-team-cta-text">
              <strong>{teamMemberCount > 0 ? t('team.badgeLabel', { count: teamMemberCount }) : t('friends.nav')}</strong>
              <small>
                {teamMemberCount > 0
                  ? t('team.returnHint')
                  : t('team.onlineSub', { count: onlineFriendsCount })}
              </small>
            </span>
            {pendingFriendReqCount > 0 ? (
              <span className="home-team-badge req" aria-hidden="true">
                {pendingFriendReqCount > 9 ? '9+' : pendingFriendReqCount}
              </span>
            ) : onlineFriendsCount > 0 && teamMemberCount === 0 ? (
              <span className="home-team-badge online" aria-hidden="true">
                {onlineFriendsCount > 9 ? '9+' : onlineFriendsCount}
              </span>
            ) : null}
          </button>
          <button className="battle-entry-cta" onClick={onEnterBattleHub}>
            {t('lobby.battle')} <Play size={24} fill="currentColor" />
          </button>
        </div>
      </footer>
    </main>
  );
});
