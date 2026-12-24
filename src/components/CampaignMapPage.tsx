import { GoldAmount } from './GoldAmount';
import { useEffect, useMemo, useState } from 'react';

import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Crown,
  Flame,
  Hash,
  Layers,
  Lock,
  Play,
  ScrollText,
  ShieldAlert,
  Skull,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { ARENA_THEMES, ArenaThemeMeta } from '../game/arena';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import {
  DUPLICATE_HERO_CONVERSION,
  EXPANSION_MAP_BY_ID,
  EXPANSION_MAP_CONFIGS,
  EXPANSION_STAGE_SCALING,
  HARDCORE_RULES,
  HERO_UNLOCK_BASELINE_SHARDS,
  computeEffectiveDebuffs,
  computeExpansionEnemyMultipliers,
  getExpansionClearedStage,
  getExpansionStageKey,
  getExpansionUnlockRequirementLabel,
  isExpansionMapId,
  isExpansionMapUnlocked,
  isExpansionStageUnlocked,
} from '../config/balanceRules';
import map6FrostFortressBg from '../assets/images/map6_frost_fortress_1797651964376.jpg';
import map7AshValleyBg from '../assets/images/map7_ash_valley_1797651964016.jpg';
import map8VoidSanctumBg from '../assets/images/map8_void_sanctum_1797651964953.jpg';

const EXPANSION_MAP_IMAGES: Record<ExpansionMapId, string> = {
  map6: map6FrostFortressBg,
  map7: map7AshValleyBg,
  map8: map8VoidSanctumBg,
  map9: map7AshValleyBg,
  map10: map6FrostFortressBg,
  map11: map8VoidSanctumBg,
  map12: map8VoidSanctumBg,
};
import {
  CAMPAIGN_MAP_ORDER,
  STAGES_PER_MAP,
  getCampaignStageDefinition,
  getCampaignMapCounts,
  getCampaignStageCounts,
  countCampaignClears,
  getCampaignStageStyle,
  getCampaignStagesForMap,
  getPreviousMapId,
  isCampaignMapUnlocked,
  isCampaignStageUnlocked,
} from '../game/features/campaignMode';
import { parseTerrainSeedInput } from '../game/features/terrainGenerator';
import { ArenaThemeId, GameMode, HudSnapshot } from '../game/types';
import type { DifficultyMode, ExpansionMapId } from '../types/mapExpansion';
import { useI18n } from '../i18n/I18nProvider';

interface CampaignMapPageProps {
  hud: HudSnapshot;
  onBack: () => void;
  onSelectArena: (theme: ArenaThemeId) => void;
  onStartCampaignStage: (mapId: ArenaThemeId | ExpansionMapId, stage: number, customSeed?: number) => void;
  onStartArenaMode: (mode: Extract<GameMode, 'survival' | 'boss_rush'>, mapId: ArenaThemeId) => void;
  onSetDifficultyMode: (mode: DifficultyMode) => void;
  onOpenChronicle?: () => void;
  onOpenCelestialGate?: () => void;
}

type MapPlayTab = 'campaign' | 'survival' | 'boss_rush';

const STYLE_COLORS: Record<string, string> = {
  D: '#94a3b8',
  C: '#38bdf8',
  B: '#4ade80',
  A: '#facc15',
  S: '#fb923c',
  SS: '#f43f5e',
  SSS: '#e879f9',
};

const SIGNATURE_TERRAIN_TITLES_BY_MAP: Record<ArenaThemeId, string> = {
  crimson_moon: 'CẦU GỖ CỔ TỰ',
  sakura_ruins: 'BÈ GIÓ ANH ĐÀO',
  thunder_citadel: 'RAY ĐIỆN CAO THẾ',
  obsidian_foundry: 'THANG NÂNG HUYẾT THIẾT',
  astral_void_spire: 'ĐÁ BAY NỨT VỠ',
};

export function CampaignMapPage({
  hud,
  onBack,
  onSelectArena,
  onStartCampaignStage,
  onStartArenaMode,
  onSetDifficultyMode,
  onOpenChronicle,
  onOpenCelestialGate,
}: CampaignMapPageProps) {
  const { t } = useI18n();
  const [selectedMapId, setSelectedMapId] = useState<ArenaThemeId>(() => {
    if (isCampaignMapUnlocked(hud.campaignProgress, hud.campaignMapId)) {
      return hud.campaignMapId;
    }
    if (isCampaignMapUnlocked(hud.campaignProgress, hud.arenaTheme)) {
      return hud.arenaTheme;
    }
    return 'crimson_moon';
  });
  const [selectedExpansionId, setSelectedExpansionId] = useState<ExpansionMapId | null>(null);
  const [selectedExpansionStage, setSelectedExpansionStage] = useState<number>(1);

  const [playTab, setPlayTab] = useState<MapPlayTab>('campaign');
  const difficultyMode: DifficultyMode = hud.selectedDifficultyMode;
  const activeExpansion = selectedExpansionId ? EXPANSION_MAP_BY_ID[selectedExpansionId] : null;
  const activeExpansionDebuffs = useMemo(
    () =>
      activeExpansion
        ? computeEffectiveDebuffs(
            activeExpansion.normalDebuffs,
            activeExpansion.hardcoreExtraDebuffs,
            difficultyMode
          )
        : null,
    [activeExpansion, difficultyMode]
  );
  const activeExpansionScaling = useMemo(
    () =>
      activeExpansion
        ? computeExpansionEnemyMultipliers(
            activeExpansion.mapNumber,
            selectedExpansionStage,
            difficultyMode
          )
        : null,
    [activeExpansion, selectedExpansionStage, difficultyMode]
  );
  const activeExpansionCleared = activeExpansion
    ? getExpansionClearedStage(hud.expansionProgress, activeExpansion.id, difficultyMode)
    : 0;
  const activeExpansionUnlocked = activeExpansion
    ? isExpansionMapUnlocked(
        hud.campaignProgress,
        hud.expansionProgress,
        activeExpansion.id,
        hud.celestialGate.gateOpened
      )
    : false;

  const selectedArena: ArenaThemeMeta = useMemo(
    () => ARENA_THEMES.find((t) => t.id === selectedMapId) ?? ARENA_THEMES[0],
    [selectedMapId]
  );

  const mapUnlocked = isCampaignMapUnlocked(hud.campaignProgress, selectedMapId);
  const normalCleared = hud.campaignProgress.clearedStages[selectedMapId] ?? 0;
  const clearedCount = countCampaignClears(hud.campaignProgress, selectedMapId, difficultyMode);

  const [selectedStage, setSelectedStage] = useState<number>(() =>
    Math.min(STAGES_PER_MAP, Math.max(1, normalCleared + 1))
  );
  const [customSeedInput, setCustomSeedInput] = useState<string>('');

  // Sync stage selection whenever switching maps
  useEffect(() => {
    const cleared = hud.campaignProgress.clearedStages[selectedMapId] ?? 0;
    setSelectedStage(Math.min(STAGES_PER_MAP, Math.max(1, cleared + 1)));
    setCustomSeedInput('');
    if (isCampaignMapUnlocked(hud.campaignProgress, selectedMapId)) {
      onSelectArena(selectedMapId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMapId]);

  const stages = useMemo(() => getCampaignStagesForMap(selectedMapId), [selectedMapId]);
  const activeStageDef = useMemo(
    () => getCampaignStageDefinition(selectedMapId, selectedStage),
    [selectedMapId, selectedStage]
  );

  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const prevMapId = getPreviousMapId(selectedMapId);
  const prevArena = prevMapId ? ARENA_THEMES.find((t) => t.id === prevMapId) : null;

  const selectedStageUnlocked = isCampaignStageUnlocked(
    hud.campaignProgress,
    selectedMapId,
    selectedStage
  );
  const stageCleared = (stage: number) => difficultyMode === 'NORMAL'
    ? normalCleared >= stage
    : Boolean(getCampaignStageStyle(hud.campaignProgress, selectedMapId, stage, difficultyMode));
  const selectedStageCleared = stageCleared(selectedStage);
  const stageCounts = getCampaignStageCounts(hud.campaignProgress, hud.expansionProgress, difficultyMode);
  const maps = getCampaignMapCounts(hud.campaignProgress, hud.expansionProgress);

  const stageRows = [stages.slice(0, 5), stages.slice(5, 10), stages.slice(10, 15)];
  const parsedCustomSeed = useMemo(() => parseTerrainSeedInput(customSeedInput), [customSeedInput]);

  return (
    <div className="cmp-fullscreen" role="main" aria-label="Bản Đồ Chiến Dịch Toàn Màn Hình">
      {/* Full-bleed Map Backdrop Artwork + High-Contrast Scrim */}
      <div
        className={selectedMapId === 'sakura_ruins' && !activeExpansion ? 'cmp-backdrop sakura' : 'cmp-backdrop'}
        style={{
          backgroundImage: activeExpansion
            ? `url(${EXPANSION_MAP_IMAGES[activeExpansion.id]})`
            : selectedArena.imageUrl
            ? `url(${selectedArena.imageUrl})`
            : undefined,
          backgroundColor: '#070914',
        }}
      />
      <div
        className="cmp-backdrop-scrim"

      />

      {/* Fullscreen Page Content Grid */}
      <div className="cmp-layout">
        {/* Top Bar */}
        <header className="cmp-topbar">
          <div className="cmp-topbar-left">
            <button type="button" className="cmp-back-btn font-display" onClick={onBack}>
              <ArrowLeft size={16} /> {t('campaign.backModes')}
            </button>
            <div className="cmp-title-group">
              <h1 className="cmp-page-title font-display">{t('campaign.title')}</h1>
              <div className="cmp-page-meta font-display">
                <span>
                  <strong style={{ color: activeChar.accentHex }}>{activeChar.name}</strong>
                </span>
                <span>·</span>
                <span>
                  <strong>{t('campaign.mapsCount', { unlocked: maps.unlocked, total: maps.total })}</strong>
                </span>
                <span>·</span>
                <span>
                  <strong>{t('campaign.stagesCount', { cleared: stageCounts.cleared, total: stageCounts.total })}</strong>
                </span>
                <span>·</span>
                <GoldAmount>{hud.souls}</GoldAmount>
              </div>
            </div>
          </div>

          {/* Segmented Play Mode Tabs for Selected Map + Dedicated Difficulty Toggle */}
          <div className="cmp-topbar-right">
            {onOpenChronicle && (
              <button
                type="button"
                className="cmp-back-btn font-display"
                onClick={onOpenChronicle}
              >
                <ScrollText size={15} /> {t('campaign.chronicleBtn')}
              </button>
            )}
            <div className="cmp-difficulty-toggle font-display" role="group" aria-label={t('campaign.difficultyGroup')}>
              <button
                type="button"
                className={`cmp-diff-btn normal ${difficultyMode === 'NORMAL' ? 'active' : ''}`}
                aria-pressed={difficultyMode === 'NORMAL'}
                onClick={() => onSetDifficultyMode('NORMAL')}
              >
                {t('common.normal')}
              </button>
              <button
                type="button"
                className={`cmp-diff-btn hardcore ${difficultyMode === 'HARDCORE' ? 'active' : ''}`}
                title={t('campaign.hcBadge')}
                aria-pressed={difficultyMode === 'HARDCORE'}
                onClick={() => onSetDifficultyMode('HARDCORE')}
              >
                <ShieldAlert size={14} /> {t('common.hardcore')}
              </button>
            </div>

            {!activeExpansion && (
              <div className="cmp-mode-tabs font-display" role="tablist" aria-label={t('campaign.mapModeTabs')}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={playTab === 'campaign'}
                  className={`cmp-tab-btn ${playTab === 'campaign' ? 'active' : ''}`}
                  onClick={() => setPlayTab('campaign')}
                >
                  <Trophy size={14} /> {t('campaign.stagesShort', { count: STAGES_PER_MAP })}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={playTab === 'survival'}
                  className={`cmp-tab-btn ${playTab === 'survival' ? 'active' : ''}`}
                  onClick={() => setPlayTab('survival')}
                >
                  <Flame size={14} /> {t('campaign.survivalTab')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={playTab === 'boss_rush'}
                  className={`cmp-tab-btn boss ${playTab === 'boss_rush' ? 'active' : ''}`}
                  onClick={() => setPlayTab('boss_rush')}
                >
                  <Crown size={14} /> {t('campaign.bossRushTab')}
                </button>
              </div>
            )}
          </div>
        </header>

        {/* One campaign rail, preserving the existing progress keys for Maps 1–8. */}
        <div className="cmp-body">
          {/* Left Rail: 5 Original Maps + 3 Expansion Config Maps */}
          <aside className="cmp-map-rail" aria-label="Danh sách bản đồ">
            {CAMPAIGN_MAP_ORDER.map((mapId, index) => {
              const arena = ARENA_THEMES.find((t) => t.id === mapId)!;
              const unlocked = isCampaignMapUnlocked(hud.campaignProgress, mapId);
              const cleared = countCampaignClears(hud.campaignProgress, mapId, difficultyMode);
              const completed = cleared >= STAGES_PER_MAP;
              const selected = !activeExpansion && mapId === selectedMapId;
              const reqPrevId = getPreviousMapId(mapId);
              const reqPrevArena = reqPrevId ? ARENA_THEMES.find((t) => t.id === reqPrevId) : null;

              return (
                <button
                  key={mapId}
                  type="button"
                  aria-pressed={selected}
                  className={`cmp-map-item ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`}
                  style={{
                    borderColor: selected ? arena.accentHex : undefined,
                  }}
                  onClick={() => {
                    setSelectedExpansionId(null);
                    setCustomSeedInput('');
                    setSelectedMapId(mapId);
                  }}
                >
                  <div
                    className="cmp-map-thumb"
                    style={{
                      backgroundImage: arena.imageUrl
                        ? `linear-gradient(135deg, rgba(6,8,18,0.2), rgba(6,8,18,0.75)), url(${arena.imageUrl})`
                        : `radial-gradient(circle at 60% 35%, ${arena.accentHex}55, #0b1020 80%)`,
                    }}
                  >
                    <span className="cmp-map-index font-display">0{index + 1}</span>
                    {!unlocked ? (
                      <span className="cmp-map-lock-icon" aria-label="Bản đồ đang khóa">
                        <Lock size={15} />
                      </span>
                    ) : completed ? (
                      <span className="cmp-map-done-icon" aria-label="Đã chinh phục">
                        <Check size={14} />
                      </span>
                    ) : null}
                  </div>

                  <div className="cmp-map-info">
                    <div className="cmp-map-title-row">
                      <span
                        className="cmp-map-name font-display"
                        style={{ color: selected ? arena.accentHex : unlocked ? '#f8fafc' : '#94a3b8' }}
                      >
                        {arena.name}
                      </span>
                      <span className="cmp-map-progress font-display">
                        {unlocked ? `${cleared}/${STAGES_PER_MAP}` : 'KHÓA'}
                      </span>
                    </div>
                    <div className="cmp-map-sub">
                      {unlocked
                        ? arena.subtitle
                        : `Khóa · Vượt ải ${STAGES_PER_MAP} ${reqPrevArena?.name ?? 'Map trước'}`}
                    </div>
                    {unlocked && (
                      <div className="cmp-map-bar">
                        <div
                          className="cmp-map-bar-fill"
                          style={{
                            width: `${(cleared / STAGES_PER_MAP) * 100}%`,
                            backgroundColor: arena.accentHex,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}

            {EXPANSION_MAP_CONFIGS.map((exp) => {
              const selected = activeExpansion?.id === exp.id;
              const unlocked = isExpansionMapUnlocked(
                hud.campaignProgress,
                hud.expansionProgress,
                exp.id,
                hud.celestialGate.gateOpened
              );
              const expCleared = getExpansionClearedStage(hud.expansionProgress, exp.id, difficultyMode);
              const completed = expCleared >= exp.stageCount;
              const reqLabel = getExpansionUnlockRequirementLabel(exp.id).replace('Stage', 'ải');
              const thumbImage = EXPANSION_MAP_IMAGES[exp.id];
              const isGateDivider = exp.id === 'map9';

              return (
                <div key={exp.id}>
                  {isGateDivider && (
                    <button
                      type="button"
                      onClick={() => onOpenCelestialGate?.()}
                      className={`mb-2 w-full rounded-xl border-2 px-3 py-2.5 text-left transition ${
                        hud.celestialGate.gateOpened
                          ? 'border-emerald-400/50 bg-emerald-500/12 hover:bg-emerald-500/20'
                          : 'border-amber-400/60 bg-gradient-to-r from-amber-500/15 via-fuchsia-500/15 to-amber-500/15 hover:brightness-115'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
                          {hud.celestialGate.gateOpened
                            ? '✦ CỔNG 8 ĐÁ THIÊN THỂ ĐÃ MỞ'
                            : '◉ CỔNG CHẶN 8 ĐÁ THIÊN THỂ'}
                        </span>
                        <span className="rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-black text-white tabular-nums">
                          {hud.celestialGate.socketedStones.length}/8
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] font-semibold text-slate-200/90">
                        {hud.celestialGate.gateOpened
                          ? 'Hồi III (Map 9–12) đã khai mở — Nhấn để xem vòng cổng'
                          : `Đang sở hữu ${hud.celestialGate.ownedStones.length}/8 viên (15% ải Boss cuối HC Map 1–8) · Nhấn để lắp đá`}
                      </div>
                    </button>
                  )}
                <button
                  aria-pressed={selected}
                  type="button"
                  className={`cmp-map-item ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`}
                  style={{
                    borderColor: selected ? exp.accentHex : undefined,
                  }}
                  onClick={() => {
                    if (isExpansionMapId(exp.id)) {
                      setSelectedExpansionId(exp.id);
                      setCustomSeedInput('');
                      setSelectedExpansionStage(
                        Math.min(EXPANSION_STAGE_SCALING.stagesPerMap, Math.max(1, expCleared + 1))
                      );
                    }
                  }}
                >
                  <div
                    className="cmp-map-thumb"
                    style={{
                      backgroundImage: `linear-gradient(135deg, rgba(6,8,18,0.2), rgba(6,8,18,0.75)), url(${thumbImage})`,
                    }}
                  >
                    <span className="cmp-map-index font-display">
                      {exp.mapNumber < 10 ? `0${exp.mapNumber}` : exp.mapNumber}
                    </span>
                    {!unlocked ? (
                      <span className="cmp-map-lock-icon" aria-label="Bản đồ đang khóa">
                        <Lock size={15} />
                      </span>
                    ) : completed ? (
                      <span className="cmp-map-done-icon" aria-label="Đã chinh phục">
                        <Check size={14} />
                      </span>
                    ) : null}
                  </div>

                  <div className="cmp-map-info">
                    <div className="cmp-map-title-row">
                      <span
                        className="cmp-map-name font-display"
                        style={{ color: selected ? exp.accentHex : unlocked ? '#f8fafc' : '#94a3b8' }}
                      >
                        {exp.name}
                      </span>
                      <span className="cmp-map-progress font-display">
                        {unlocked ? `${expCleared}/${exp.stageCount}` : 'KHÓA'}
                      </span>
                    </div>
                    <div className="cmp-map-sub">
                      {unlocked ? exp.subtitle : `Khóa · ${reqLabel}`}
                    </div>
                    {unlocked && (
                      <div className="cmp-map-bar">
                        <div
                          className="cmp-map-bar-fill"
                          style={{
                            width: `${(expCleared / exp.stageCount) * 100}%`,
                            backgroundColor: exp.accentHex,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </button>
                </div>
              );
            })}
          </aside>

          {/* Map details and stage launch */}
          <section className="cmp-detail-panel" key={activeExpansion?.id ?? selectedMapId}>
            {activeExpansion && activeExpansionDebuffs && activeExpansionScaling ? (
              <div className="cmp-exp-view">
                <div className="cmp-map-hero">
                  <div>
                    <div className="cmp-map-kicker font-display" style={{ color: activeExpansion.accentHex }}>
                      {activeExpansion.difficultyLabel} · {activeExpansion.subtitle}
                    </div>
                    <h2 className="cmp-hero-name font-display">{activeExpansion.name}</h2>
                  </div>

                  {!activeExpansionUnlocked ? (
                    <div className="cmp-lock-banner font-display">
                      <Lock size={16} />
                      <span>{getExpansionUnlockRequirementLabel(activeExpansion.id).replace('Stage', 'ải').toUpperCase()} ĐỂ MỞ</span>
                    </div>
                  ) : (
                    <div className={`cmp-mode-indicator font-display ${difficultyMode === 'HARDCORE' ? 'hc' : ''}`}>
                      {difficultyMode === 'HARDCORE' ? (
                        <>
                          <ShieldAlert size={15} /> {HARDCORE_RULES.labelHardcoreVi}
                        </>
                      ) : (
                        HARDCORE_RULES.labelNormalVi
                      )}
                    </div>
                  )}
                </div>

                <details className="cmp-intel">
                  <summary>Địa hình, hiệu ứng &amp; chỉ số quái</summary>
                <div className="cmp-terrain-grid">
                  <div className="cmp-terrain-card">
                    <div className="cmp-terrain-head font-display">
                      <ArrowUpRight size={15} color={activeExpansion.accentHex} /> BỆ BẬT NHẢY
                    </div>
                    <p>{activeExpansion.jumpPadSummary}</p>
                  </div>
                  <div className="cmp-terrain-card">
                    <div className="cmp-terrain-head font-display">
                      <ShieldAlert size={15} color="#38bdf8" /> {activeExpansion.signatureTerrainTitle}
                    </div>
                    <p>{activeExpansion.signatureTerrainSummary}</p>
                  </div>
                  <div className="cmp-terrain-card">
                    <div className="cmp-terrain-head font-display">
                      <Zap size={15} color="#fb923c" /> VẬT THỂ NỔ
                    </div>
                    <p>{activeExpansion.explosivePropSummary}</p>
                  </div>
                </div>

                {/* Active Debuff Badges */}
                <div className="cmp-debuff-bar" aria-label="Hiệu ứng bất lợi đang kích hoạt">
                  <span className="cmp-debuff-title font-display">
                    <AlertTriangle size={14} /> DEBUFF ĐANG KÍCH HOẠT:
                  </span>
                  {activeExpansionDebuffs.badges.map((badge) => (
                    <span
                      key={badge.id}
                      className={`cmp-debuff-badge font-display ${badge.source === 'HARDCORE' ? 'hc' : ''}`}
                    >
                      {badge.source === 'HARDCORE' ? 'HC · ' : ''}
                      {badge.label}
                    </span>
                  ))}
                  <span className="cmp-debuff-caps font-display">
                    Giới hạn: ATK ≥ 70% · DEF ≥ 70% · CD ≤ 135%
                  </span>
                </div>

                {/* Map Metadata & Scaling Grid */}
                <div className="cmp-terrain-grid">
                  <div className="cmp-terrain-card">
                    <div className="cmp-terrain-head font-display">
                      <Layers size={15} color={activeExpansion.accentHex} /> QUY MÔ &amp; NHỊP AI
                    </div>
                    <p>
                      {activeExpansion.worldWidth}px ({activeExpansion.worldWidthMeters}m) ·{' '}
                      {activeExpansion.aiPacing} · Tối đa {activeExpansion.maxSimultaneousAttackers} địch tấn công cùng lúc.
                    </p>
                  </div>
                  <div className="cmp-terrain-card">
                    <div className="cmp-terrain-head font-display">
                      <Zap size={15} color="#fb923c" /> CHỈ SỐ QUÁI (S{selectedExpansionStage}/20)
                    </div>
                    <p>
                      HP ×{activeExpansionScaling.hpMult.toFixed(2)} · ATK ×{activeExpansionScaling.atkMult.toFixed(2)} · DEF ×{activeExpansionScaling.defMult.toFixed(2)}
                      <br />
                      Tốc độ di chuyển &amp; đánh giữ nguyên (×1.00).
                    </p>
                  </div>
                  <div className="cmp-terrain-card">
                    <div className="cmp-terrain-head font-display">
                      <Sparkles size={15} color="#fde047" /> MẢNH TƯỚNG HARDCORE
                    </div>
                    <p>
                      Mốc HC rơi {activeExpansion.hardcoreMilestoneShardDrop.min}–{activeExpansion.hardcoreMilestoneShardDrop.max} mảnh
                      (Mở khóa: {HERO_UNLOCK_BASELINE_SHARDS} mảnh).
                      <br />
                      Trùng tướng: A ({DUPLICATE_HERO_CONVERSION.A.shards} mảnh + <GoldAmount>{DUPLICATE_HERO_CONVERSION.A.souls}</GoldAmount>) · S ({DUPLICATE_HERO_CONVERSION.S.shards} + <GoldAmount>{DUPLICATE_HERO_CONVERSION.S.souls}</GoldAmount>) · S+ ({DUPLICATE_HERO_CONVERSION['S+'].shards} + <GoldAmount>{DUPLICATE_HERO_CONVERSION['S+'].souls}</GoldAmount>).
                    </p>
                  </div>
                </div>

                {/* 20-Stage Separate Mode Progress Board */}
                </details>
                <div className="cmp-stage-section">
                  <div className="cmp-stage-section-head font-display">
                    <span>
                      ẢI 1 → {activeExpansion.stageCount} ({difficultyMode === 'HARDCORE' ? 'HARDCORE' : 'THƯỜNG'})
                    </span>
                    <span className="cmp-stage-legend">
                      <span>
                        Thường: {hud.expansionProgress[getExpansionStageKey(activeExpansion.id, 'NORMAL')]}/20
                      </span>
                      <span>·</span>
                      <span style={{ color: '#fb7185' }}>
                        HC: {hud.expansionProgress[getExpansionStageKey(activeExpansion.id, 'HARDCORE')]}/20
                      </span>
                    </span>
                  </div>

                  <div className="cmp-exp-stage-grid">
                    {Array.from({ length: activeExpansion.stageCount }, (_, i) => i + 1).map((stageNum) => {
                      const unlocked = isExpansionStageUnlocked(
                        hud.campaignProgress,
                        hud.expansionProgress,
                        activeExpansion.id,
                        stageNum,
                        hud.celestialGate.gateOpened
                      );
                      const cleared = unlocked && activeExpansionCleared >= stageNum;
                      const active = selectedExpansionStage === stageNum;
                      const isBoss = stageNum === activeExpansion.stageCount;
                      const isMilestone = stageNum === 5 || stageNum === 10 || stageNum === 15;
                      return (
                        <button
                          key={stageNum}
                          type="button"
                          className={`cmp-stage-node font-display ${active ? 'selected' : ''} ${
                            cleared ? 'cleared' : ''
                          } ${isBoss ? 'final-boss' : isMilestone ? 'mini-boss' : ''} ${unlocked ? '' : 'locked'}`}
                          disabled={!unlocked}
                          style={{
                            borderColor: active
                              ? activeExpansion.accentHex
                              : cleared
                              ? 'rgba(74, 222, 128, 0.55)'
                              : undefined,
                            minHeight: 54,
                          }}
                          onClick={() => setSelectedExpansionStage(stageNum)}
                        >
                          <div className="cmp-node-top">
                            <span className="cmp-node-num">S{stageNum}</span>
                            {isBoss ? (
                              <Crown size={13} color="#fde047" />
                            ) : isMilestone ? (
                              <Skull size={12} color="#fb923c" />
                            ) : cleared ? (
                              <Check size={12} color="#4ade80" />
                            ) : null}
                          </div>
                          <div className="cmp-node-rank">
                            {!unlocked ? 'Khóa' : cleared ? 'Đã vượt' : isBoss ? 'Boss' : isMilestone ? 'Mốc mảnh' : 'Chưa vượt'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="cmp-stage-footer">
                    <div className="cmp-stage-brief">
                      <div className="cmp-stage-brief-top font-display">
                        <span style={{ color: activeExpansion.accentHex }}>
                          {activeExpansion.name} · ẢI {selectedExpansionStage}/20
                        </span>
                        <span className="cmp-boss-tag">{selectedExpansionStage === activeExpansion.stageCount ? 'BOSS' : 'CHIẾN DỊCH'}</span>
                      </div>
                      <p className="cmp-stage-brief-sub">
                        {activeExpansion.hazardSummary} · Tiến độ Thường quyết định các ải được mở.
                      </p>
                    </div>

                    <div className="cmp-launch-cluster">
                      <label className="cmp-seed-box font-display" title="Để trống để chọn seed mới; checkpoint giữ nguyên seed">
                        <Hash size={13} color="#94a3b8" />
                        <input type="text" className="cmp-seed-input font-display" placeholder="Seed ngẫu nhiên"
                          value={customSeedInput} onChange={(e) => setCustomSeedInput(e.target.value.slice(0, 16))}
                          aria-label="Seed nền và cửa khóa tùy chọn" />
                      </label>
                      <button
                        type="button"
                        className="cmp-launch-btn font-display"
                        disabled={
                          !isExpansionStageUnlocked(
                            hud.campaignProgress,
                            hud.expansionProgress,
                            activeExpansion.id,
                            selectedExpansionStage,
                            hud.celestialGate.gateOpened
                          )
                        }
                        onClick={() => onStartCampaignStage(activeExpansion.id, selectedExpansionStage, parsedCustomSeed ?? undefined)}
                      >
                        <Play size={16} /> VÀO ẢI {selectedExpansionStage}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
            <>
            {/* Map Hero Header */}
            <div className="cmp-map-hero">
              <div>
                <div className="cmp-map-kicker font-display" style={{ color: selectedArena.accentHex }}>
                  {selectedArena.difficultyLabel} · {selectedArena.subtitle}
                </div>
                <h2 className="cmp-hero-name font-display">{selectedArena.name}</h2>
              </div>

              {!mapUnlocked ? (
                <div className="cmp-lock-banner font-display">
                  <Lock size={16} />
                  <span>
                    VƯỢT ẢI {STAGES_PER_MAP} {prevArena ? prevArena.name.toUpperCase() : 'MAP TRƯỚC'} ĐỂ MỞ
                  </span>
                </div>
              ) : (
                <div className={`cmp-mode-indicator font-display ${difficultyMode === 'HARDCORE' ? 'hc' : ''}`}>
                  {difficultyMode === 'HARDCORE' ? (
                    <>
                      <ShieldAlert size={15} /> {HARDCORE_RULES.labelHardcoreVi}
                    </>
                  ) : (
                    HARDCORE_RULES.labelNormalVi
                  )}
                </div>
              )}
            </div>

            <details className="cmp-intel">
              <summary>Địa hình &amp; hiệu ứng chiến trường</summary>
            <div className="cmp-terrain-grid">
              <div className="cmp-terrain-card">
                <div className="cmp-terrain-head font-display">
                  <ArrowUpRight size={15} color={selectedArena.accentHex} /> BỆ BẬT NHẢY
                </div>
                <p>{selectedArena.jumpPadSummary}</p>
              </div>
              <div className="cmp-terrain-card">
                <div className="cmp-terrain-head font-display">
                  <Layers size={15} color="#38bdf8" /> {SIGNATURE_TERRAIN_TITLES_BY_MAP[selectedArena.id]}
                </div>
                <p>{selectedArena.movingPlatformSummary}</p>
              </div>
              <div className="cmp-terrain-card">
                <div className="cmp-terrain-head font-display">
                  <Zap size={15} color="#fb923c" /> VẬT THỂ NỔ
                </div>
                <p>{selectedArena.explosivePropSummary}</p>
              </div>
            </div>

            {/* Unified Map Scale & Hazard Metadata (applied to Maps 1–5 to match new map descriptions) */}
            <div className="cmp-terrain-grid">
              <div className="cmp-terrain-card">
                <div className="cmp-terrain-head font-display">
                  <Layers size={15} color={selectedArena.accentHex} /> QUY MÔ
                </div>
                <p>
                  {selectedArena.tierSummary}
                </p>
              </div>
              <div className="cmp-terrain-card">
                <div className="cmp-terrain-head font-display">
                  <AlertTriangle size={15} color="#fb923c" /> HIỆU ỨNG TRƯỜNG
                </div>
                <p>{selectedArena.hazardSummary}</p>
              </div>
              <div className="cmp-terrain-card">
                <div className="cmp-terrain-head font-display">
                  <Sparkles size={15} color="#fde047" /> CƠ CHẾ TRỤ / ĐỊA HÌNH
                </div>
                <p>{selectedArena.pillarEffectSummary}</p>
              </div>
            </div>

            </details>
            {playTab === 'campaign' ? (
              <div className="cmp-stage-section">
                <div className="cmp-stage-section-head font-display">
                  <span>ẢI 1 → {STAGES_PER_MAP}</span>
                  <span className="cmp-stage-legend">
                    <span className="cmp-leg-item">
                      <Check size={12} color="#4ade80" /> {clearedCount}/{STAGES_PER_MAP}
                    </span>
                    <span>·</span>
                    <span className="cmp-leg-item">
                      <Skull size={12} color="#facc15" /> S5 &amp; S10 Tinh Anh · S{STAGES_PER_MAP} Boss
                    </span>
                  </span>
                </div>

                {/* 3-Row Connected 15-Stage Path */}
                <div className="cmp-stage-rows">
                  {stageRows.map((row, rowIdx) => (
                    <div key={rowIdx} className="cmp-stage-row">
                      {row.map((st, idxInRow) => {
                        const unlocked = isCampaignStageUnlocked(
                          hud.campaignProgress,
                          selectedMapId,
                          st.stage
                        );
                        const cleared = stageCleared(st.stage);
                        const active = st.stage === selectedStage;
                        const bestRank =
                          getCampaignStageStyle(hud.campaignProgress, selectedMapId, st.stage, difficultyMode);

                        return (
                          <div key={st.stage} className="cmp-node-wrap" title={st.title}>
                            {idxInRow > 0 && (
                              <div
                                className={`cmp-connector ${unlocked ? 'lit' : ''}`}
                                style={{
                                  backgroundColor: unlocked ? `${selectedArena.accentHex}88` : undefined,
                                }}
                              />
                            )}
                            <button
                              type="button"
                              className={`cmp-stage-node font-display ${active ? 'selected' : ''} ${
                                cleared ? 'cleared' : ''
                              } ${!unlocked ? 'locked' : ''} ${
                                st.kind === 'boss' ? 'final-boss' : st.kind === 'miniboss' ? 'mini-boss' : ''
                              }`}
                              style={{
                                borderColor: active
                                  ? selectedArena.accentHex
                                  : cleared
                                  ? 'rgba(74, 222, 128, 0.55)'
                                  : undefined,
                                boxShadow: active ? `0 0 22px ${selectedArena.accentHex}40` : undefined,
                              }}
                              aria-pressed={active}
                              onClick={() => setSelectedStage(st.stage)}
                            >
                              <div className="cmp-node-top">
                                <span className="cmp-node-num">S{st.stage}</span>
                                {!unlocked ? (
                                  <Lock size={13} color="#64748b" />
                                ) : st.kind === 'boss' ? (
                                  <Crown size={14} color="#fde047" />
                                ) : st.kind === 'miniboss' ? (
                                  <Skull size={13} color="#fb923c" />
                                ) : cleared ? (
                                  <Check size={13} color="#4ade80" />
                                ) : null}
                              </div>
                              <div className="cmp-node-label">{st.title}</div>
                              <div className="cmp-node-rank">
                                {bestRank ? (
                                  <span style={{ color: STYLE_COLORS[bestRank] ?? '#fde047' }}>
                                    Hạng {bestRank}
                                  </span>
                                ) : !unlocked ? (
                                  <span>Khóa</span>
                                ) : cleared ? (
                                  <span style={{ color: '#4ade80' }}>Hoàn tất</span>
                                ) : (
                                  <span style={{ color: selectedArena.accentHex }}>Sẵn sàng</span>
                                )}
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Selected Stage Brief & Launch Footer */}
                <div className="cmp-stage-footer">
                  <div className="cmp-stage-brief">
                    <div className="cmp-stage-brief-top font-display">
                      <span style={{ color: selectedArena.accentHex }}>
                        ẢI {activeStageDef.stage}/{STAGES_PER_MAP} · {activeStageDef.title}
                      </span>
                      {activeStageDef.kind === 'boss' && (
                        <span className="cmp-boss-tag">BOSS MỞ MAP</span>
                      )}
                    </div>
                    <p className="cmp-stage-brief-sub">
                      {activeStageDef.subtitle} · <strong>{activeStageDef.enemySummary}</strong>
                    </p>
                    <div className="cmp-stage-rewards font-display">
                      <span>
                        Lần đầu: <strong><GoldAmount>+{activeStageDef.firstClearSouls}</GoldAmount></strong>
                      </span>
                      <span>·</span>
                      <span>
                        Đánh lại: <strong><GoldAmount>+{activeStageDef.repeatSouls}</GoldAmount></strong>
                      </span>
                      <span>·</span>
                      <span title="Seed địa hình mặc định của màn này">
                        Seed mặc định: <strong style={{ color: '#cbd5e1' }}>#{activeStageDef.defaultSeed}</strong>
                      </span>
                      {selectedStageCleared && (
                        <>
                          <span>·</span>
                          <span style={{ color: '#4ade80' }}>Đã vượt</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="cmp-launch-cluster">
                    <label className="cmp-seed-box font-display" title="Nhập seed tùy chọn để tái hiện lại đúng địa hình màn bị lỗi">
                      <Hash size={13} color="#94a3b8" />
                      <input
                        type="text"
                        inputMode="numeric"
                        className="cmp-seed-input font-display"
                        placeholder={`Seed #${activeStageDef.defaultSeed}`}
                        value={customSeedInput}
                        onChange={(e) => setCustomSeedInput(e.target.value.slice(0, 16))}
                        aria-label="Seed địa hình tùy chọn"
                      />
                    </label>

                    <button
                      type="button"
                      className="cmp-launch-btn font-display"
                      disabled={!selectedStageUnlocked}
                      style={
                        selectedStageUnlocked
                          ? {
                              background: `linear-gradient(135deg, ${selectedArena.accentHex}, #ea580c)`,
                              boxShadow: `0 8px 28px ${selectedArena.accentHex}44`,
                            }
                          : undefined
                      }
                      onClick={() => {
                        if (!selectedStageUnlocked) return;
                        onStartCampaignStage(selectedMapId, selectedStage, parsedCustomSeed ?? undefined);
                      }}
                    >
                      {selectedStageUnlocked ? (
                        <>
                          <Play size={18} fill="currentColor" /> VÀO ẢI {activeStageDef.stage}
                        </>
                      ) : (
                        <>
                          <Lock size={16} /> ĐANG KHÓA
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Survival Waves or Boss Rush Mode inside Selected Map */
              <div className="cmp-freeplay-box">
                <div className="cmp-freeplay-info">
                  <div className="cmp-freeplay-kicker font-display" style={{ color: selectedArena.accentHex }}>
                    {playTab === 'boss_rush' ? 'THỬ THÁCH TRÙM' : 'SINH TỒN VÔ TẬN'}
                  </div>
                  <h3 className="cmp-freeplay-title font-display">
                    {playTab === 'boss_rush'
                      ? `BOSS RUSH · ${selectedArena.name}`
                      : `SURVIVAL · ${selectedArena.name}`}
                  </h3>
                  <p className="cmp-freeplay-desc">
                    {playTab === 'boss_rush'
                      ? 'Đấu liên tiếp các Boss trên địa hình tương tác của bản đồ này.'
                      : 'Chống vô tận đợt địch, tích Style SSS, dùng Kết Liễu [X] với Đấu Sĩ và chọn Cổ Vật sau mỗi đợt.'}
                  </p>
                  {difficultyMode === 'HARDCORE' && (
                    <div className="cmp-mode-indicator hc font-display" style={{ marginTop: 8, width: 'fit-content' }}>
                      <ShieldAlert size={14} /> {HARDCORE_RULES.labelHardcoreVi} · Elite/Boss có thể khóa chiêu
                    </div>
                  )}
                  <div className="cmp-freeplay-meta font-display">
                    <span>
                      <Layers size={13} /> {selectedArena.tierSummary}
                    </span>
                    <span>·</span>
                    <span>
                      <Sparkles size={13} /> {selectedArena.hazardSummary}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="cmp-launch-btn font-display"
                  disabled={!mapUnlocked}
                  style={
                    mapUnlocked
                      ? {
                          background: `linear-gradient(135deg, ${selectedArena.accentHex}, #ea580c)`,
                          boxShadow: `0 8px 28px ${selectedArena.accentHex}44`,
                        }
                      : undefined
                  }
                  onClick={() => {
                    if (!mapUnlocked) return;
                    onStartArenaMode(playTab, selectedMapId);
                  }}
                >
                  {mapUnlocked ? (
                    <>
                      <Play size={18} fill="currentColor" />{' '}
                      {playTab === 'boss_rush' ? 'VÀO BOSS RUSH' : 'VÀO SURVIVAL WAVES'}
                    </>
                  ) : (
                    <>
                      <Lock size={16} /> MỞ MAP ĐỂ CHƠI
                    </>
                  )}
                </button>
              </div>
            )}
            </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
