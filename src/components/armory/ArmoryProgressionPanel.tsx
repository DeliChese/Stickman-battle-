import { useI18n } from '../../i18n/I18nProvider';
import {
  ArrowUpCircle,
  Check,
  Layers,
  Lock,
  Search,
  Swords,
} from 'lucide-react';
import { HERO_ROLE_FILTERS } from '../../game/classes';
import { HERO_TIER_META, HERO_TIER_ORDER, getHeroFrameClass } from '../../game/features/heroTierSystem';
import {
  HeroProgressionProfile,
  MAX_HERO_LEVEL,
  SHARDS_PER_HERO,
  computeHeroPowerRating,
  getHeroUpgradeCost,
} from '../../game/features/heroProgression';
import { QUICK_PRESETS, QuickPresetId, buildSimpleStatSummary } from '../../game/features/simpleStats';
import type { CharacterDefinition, CharacterId, HeroRole, HeroTier } from '../../game/types';
import { TierBadge } from '../TierBadge';

interface ArmoryHeroRosterProps {
  characterId: CharacterId;
  filteredHeroes: CharacterDefinition[];
  ownedHeroIds: Set<CharacterId>;
  portraits: ReadonlyMap<CharacterId, string>;
  heroSearch: string;
  roleFilter: 'all' | HeroRole;
  tierFilter: 'all' | HeroTier;
  onSearchChange: (val: string) => void;
  onRoleFilterChange: (role: 'all' | HeroRole) => void;
  onTierFilterChange: (tier: 'all' | HeroTier) => void;
  onSelectHero: (id: CharacterId) => void;
}

export function ArmoryHeroRoster({
  characterId,
  filteredHeroes,
  ownedHeroIds,
  portraits,
  heroSearch,
  roleFilter,
  tierFilter,
  onSearchChange,
  onRoleFilterChange,
  onTierFilterChange,
  onSelectHero,
}: ArmoryHeroRosterProps) {
  const { tx, tr } = useI18n();
  return (
    <section className="arm-roster" aria-label={tr('Danh sách tướng', 'Hero roster')}>
      <div className="arm-popover-search">
        <Search size={14} color="#94a3b8" />
        <input
          type="text"
          value={heroSearch}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label={tr('Tìm tướng', 'Find a hero')}
          placeholder={tr('Tìm tên tướng, vũ khí, vai trò...', 'Search heroes, weapons, roles...')}
        />
      </div>

      <div className="arm-role-tabs font-display">
        {HERO_ROLE_FILTERS.map((rf) => (
          <button
            key={rf.id}
            type="button"
            className={`arm-role-btn ${roleFilter === rf.id ? 'active' : ''}`}
            onClick={() => onRoleFilterChange(rf.id)}
          >
            {rf.label}
          </button>
        ))}
      </div>

      <div className="arm-role-tabs font-display" style={{ marginTop: 6 }}>
        <button
          type="button"
          className={`arm-role-btn ${tierFilter === 'all' ? 'active' : ''}`}
          onClick={() => onTierFilterChange('all')}
        >
          {tr('Mọi hạng', 'All tiers')}
        </button>
        {HERO_TIER_ORDER.map((t) => (
          <button
            key={t}
            type="button"
            className={`arm-role-btn ${tierFilter === t ? 'active' : ''}`}
            style={{ color: tierFilter === t ? '#fff' : HERO_TIER_META[t].color }}
            onClick={() => onTierFilterChange(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="arm-hero-picker-grid">
        {!filteredHeroes.length && <p>{tr('Không tìm thấy tướng phù hợp.', 'No matching heroes.')}</p>}
        {filteredHeroes.map((hero) => {
          const selected = hero.id === characterId;
          const owned = ownedHeroIds.has(hero.id);
          const mythicFrame = getHeroFrameClass(hero.tier);
          return (
            <button
              key={hero.id}
              type="button"
              className={`arm-hero-tile ${selected ? 'selected' : ''} ${mythicFrame}`}
              aria-pressed={selected}
              disabled={!owned}
              title={
                owned
                  ? tx(hero.titleVi)
                  : hero.rescueOnly
                  ? `${tx(hero.titleVi)} · ${tr('Chỉ mở khóa qua Giải Cứu Huyền Thoại', 'Exclusive to Legendary Rescue')}`
                  : tx(hero.titleVi) + tr(' · Chưa sở hữu', ' · Locked')
              }
              style={{ ['--tint' as string]: hero.accentHex }}
              onClick={() => onSelectHero(hero.id)}
            >
              {portraits.has(hero.id) ? (
                <img src={portraits.get(hero.id)} alt="" />
              ) : (
                <Swords className="portrait-pending" aria-hidden="true" />
              )}
              {!owned && <Lock className="roster-lock" size={14} />}
              <div className="arm-hero-tile-top">
                <TierBadge tier={hero.tier} size="xs" />
                <span
                  className="arm-hero-tile-name font-display"
                  style={{ color: selected ? hero.accentHex : '#f8fafc' }}
                >
                  {hero.name}
                </span>
              </div>
              <div className="arm-hero-tile-meta">
                <span>{hero.roleLabelVi}</span>
                <span>·</span>
                <span style={{ color: hero.difficultyStars >= 6 ? '#f43f5e' : '#facc15' }}>
                  {hero.difficultyStars}★
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface ArmoryProgressionPanelProps {
  characterId: CharacterId;
  activeChar: CharacterDefinition;
  currentHeroLevel: number;
  previewLevel: number | null;
  effectivePreviewLevel: number;
  isLevelPreviewing: boolean;
  curPower: ReturnType<typeof computeHeroPowerRating>;
  previewPower: ReturnType<typeof computeHeroPowerRating>;
  upgradeCost: ReturnType<typeof getHeroUpgradeCost>;
  spareCopies: number;
  currentShards: number;
  canUpgradeLevel: boolean;
  progressionProfile: HeroProgressionProfile;
  lastAppliedPreset: QuickPresetId | null;
  hasDraftChanges: boolean;
  simpleSummary: ReturnType<typeof buildSimpleStatSummary>;
  onSetPreviewLevel: (lv: number | null) => void;
  onTogglePreviewLevel: (lv: number) => void;
  onFuseHeroShards: (id: CharacterId) => boolean;
  onUpgradeHeroLevel: (id: CharacterId) => boolean;
  onQuickPreset: (presetId: QuickPresetId) => void;
}

export function ArmoryProgressionPanel({
  characterId,
  activeChar,
  currentHeroLevel,
  previewLevel,
  effectivePreviewLevel,
  isLevelPreviewing,
  curPower,
  previewPower,
  upgradeCost,
  spareCopies,
  currentShards,
  canUpgradeLevel,
  progressionProfile,
  lastAppliedPreset,
  hasDraftChanges,
  simpleSummary,
  onSetPreviewLevel,
  onTogglePreviewLevel,
  onFuseHeroShards,
  onUpgradeHeroLevel,
  onQuickPreset,
}: ArmoryProgressionPanelProps) {
  return (
    <>
      {/* Overall Hero Power Rating (Hero + Lv.1-5 ONLY) & 5-Level Progression Preview */}
      <section className="arm-info-section arm-level-panel">
        <div className="arm-pane-head font-display">
          <span>SỨC MẠNH TƯỚNG &amp; CẤP {currentHeroLevel}/{MAX_HERO_LEVEL}</span>
          <span style={{ color: '#64748b' }}>Chỉ tính Tướng &amp; Cấp 1–5</span>
        </div>

        <div className="arm-power-box">
          <div className="arm-power-top font-display">
            <span className="arm-power-label">SỨC MẠNH TỔNG THỂ</span>
            <div className="arm-power-val">
              {isLevelPreviewing ? (
                <>
                  <span className="arm-stat-old">{curPower.current}</span>
                  <span className="arm-stat-arrow">→</span>
                  <strong style={{ color: '#4ade80' }}>{previewPower.current}</strong>
                  <span className="arm-stat-delta" style={{ color: '#4ade80' }}>
                    (+{previewPower.current - curPower.current})
                  </span>
                  <span className="arm-power-cap">/ {curPower.maxCap}</span>
                </>
              ) : (
                <>
                  <strong style={{ color: '#f8fafc' }}>{curPower.current}</strong>
                  <span className="arm-power-cap">/ {curPower.maxCap}</span>
                </>
              )}
            </div>
          </div>
          <div className="arm-power-track">
            {isLevelPreviewing && (
              <div
                className="arm-power-fill preview"
                style={{ width: `${Math.round(previewPower.ratio * 100)}%` }}
              />
            )}
            <div
              className="arm-power-fill current"
              style={{
                width: `${Math.round(curPower.ratio * 100)}%`,
                background: `linear-gradient(90deg, ${activeChar.accentHex}, #34d399)`,
              }}
            />
          </div>
        </div>

        {/* 5-Level Preview Stepper (click any level > current to preview live stat diffs below) */}
        <div className="arm-level-steps font-display">
          {[1, 2, 3, 4, 5].map((lv) => {
            const isReached = lv <= currentHeroLevel;
            const isSelectedPreview = effectivePreviewLevel === lv && isLevelPreviewing;
            const canPreview = lv > currentHeroLevel;
            return (
              <button
                key={lv}
                type="button"
                className={`arm-lv-step ${isReached ? 'reached' : ''} ${
                  lv === currentHeroLevel ? 'current' : ''
                } ${isSelectedPreview ? 'previewing' : ''}`}
                disabled={!canPreview && !isLevelPreviewing}
                title={
                  canPreview
                    ? `Bấm để xem trước chỉ số & sức mạnh ở Cấp ${lv}`
                    : isReached
                    ? `Đã đạt Cấp ${lv}`
                    : undefined
                }
                onClick={() => {
                  if (!canPreview) {
                    onSetPreviewLevel(null);
                  } else {
                    onTogglePreviewLevel(lv);
                  }
                }}
              >
                <span>Cấp {lv}</span>
                <small>{isReached ? '✓' : isSelectedPreview ? 'Xem' : 'Thử'}</small>
              </button>
            );
          })}
        </div>

        {/* Duplicate Copies, Shards (40 = 1) & Emerald Upgrade Action */}
        <div className="arm-upgrade-bar font-display">
          <div className="arm-upgrade-resources">
            <span>
              Bản sao dư: <strong style={{ color: '#fde047' }}>{spareCopies}</strong>
            </span>
            <span>·</span>
            <span>
              Mảnh:{' '}
              <strong style={{ color: currentShards >= SHARDS_PER_HERO ? '#34d399' : '#cbd5e1' }}>
                {currentShards}/{SHARDS_PER_HERO}
              </strong>
            </span>
            {currentShards >= SHARDS_PER_HERO && (
              <button
                type="button"
                className="arm-fuse-inline-btn font-display"
                onClick={() => onFuseHeroShards(characterId)}
              >
                <Layers size={11} /> Ghép +1 Bản sao
              </button>
            )}
          </div>

          {upgradeCost ? (
            <button
              type="button"
              className={`arm-upgrade-btn font-display ${canUpgradeLevel ? 'ready' : ''}`}
              disabled={!canUpgradeLevel}
              onMouseEnter={() => {
                if (previewLevel === null) onSetPreviewLevel(upgradeCost.nextLevel);
              }}
              onClick={() => onUpgradeHeroLevel(characterId)}
            >
              <ArrowUpCircle size={15} />
              <span>
                Nâng Cấp {upgradeCost.nextLevel} · {upgradeCost.copiesRequired} Bản sao · ◆{' '}
                {upgradeCost.emeraldsRequired} Ngọc
              </span>
            </button>
          ) : (
            <div className="arm-max-level-badge font-display">
              <Check size={13} /> ĐÃ ĐẠT CẤP TỐI ĐA ({MAX_HERO_LEVEL}/{MAX_HERO_LEVEL})
            </div>
          )}
        </div>

        {/* Hero-Specific Passive Milestones (Lv.2 -> Lv.5) */}
        <div className="arm-milestone-list">
          {progressionProfile.passiveMilestones.map((ms) => {
            const unlocked = currentHeroLevel >= ms.level;
            const previewUnlocked = !unlocked && effectivePreviewLevel >= ms.level;
            return (
              <div
                key={ms.level}
                className={`arm-milestone-row ${
                  unlocked ? 'unlocked' : previewUnlocked ? 'preview' : 'locked'
                }`}
              >
                <span className="arm-ms-lv font-display">C{ms.level}</span>
                <div className="arm-ms-body">
                  <strong className="font-display">{ms.title}</strong>
                  <span>{ms.effectText}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 1-Click Playstyle Presets (auto-equips best owned Gear & Runes!) */}
      <section className="arm-info-section">
        <div className="arm-pane-head font-display">
          <span>GỢI Ý LÊN ĐỒ NHANH (1 CHẠM)</span>
          <span style={{ color: '#64748b' }}>Tự chọn từ kho hiện có</span>
        </div>
        <div className="arm-preset-row">
          {QUICK_PRESETS.map((preset) => {
            const isActive = lastAppliedPreset === preset.id && !hasDraftChanges;
            return (
              <button
                key={preset.id}
                type="button"
                className={`arm-preset-btn font-display ${isActive ? 'active' : ''}`}
                style={{
                  borderColor: isActive ? preset.accent : `${preset.accent}44`,
                }}
                title={preset.shortDesc}
                onClick={() => onQuickPreset(preset.id)}
              >
                <strong style={{ color: preset.accent }}>{preset.label}</strong>
                <span>{preset.shortDesc}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 Core Pillars + Max 2 Plain-Language Effects */}
      <section className="arm-info-section" style={{ borderBottom: 'none', paddingBottom: 0 }}>
        <div className="arm-pane-head font-display">
          <span>CHỈ SỐ CỐT LÕI</span>
          {isLevelPreviewing ? (
            <span style={{ color: '#4ade80' }}>XEM TRƯỚC CẤP {effectivePreviewLevel}</span>
          ) : hasDraftChanges ? (
            <span style={{ color: '#fde047' }}>XEM TRƯỚC ĐỒ</span>
          ) : (
            <span style={{ color: '#64748b' }}>4 thông số chính</span>
          )}
        </div>
        <div className="arm-pillar-grid font-display">
          {simpleSummary.pillars.map((pillar) => (
            <div
              key={pillar.key}
              className={`arm-pillar-card ${
                pillar.direction !== 'same' ? (pillar.isBeneficial ? 'diff-up' : 'diff-down') : ''
              }`}
              title={pillar.hint}
            >
              <span className="arm-stat-label">{pillar.label}</span>
              <div className="arm-pillar-val">
                {pillar.direction !== 'same' ? (
                  <>
                    <span className="arm-stat-old">{pillar.beforeText}</span>
                    <span className="arm-stat-arrow">→</span>
                    <strong style={{ color: pillar.isBeneficial ? '#4ade80' : '#fb7185' }}>
                      {pillar.afterText}
                    </strong>
                    <span
                      className="arm-stat-delta"
                      style={{ color: pillar.isBeneficial ? '#4ade80' : '#fb7185' }}
                    >
                      ({pillar.deltaText})
                    </span>
                  </>
                ) : (
                  <strong>{pillar.afterText}</strong>
                )}
              </div>
            </div>
          ))}
        </div>

        {simpleSummary.effects.length > 0 && (
          <div className="arm-effects-line font-display">
            {simpleSummary.effects.map((eff) => (
              <span key={eff.key} style={{ color: eff.accent }}>
                ◆ {eff.text}
              </span>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
