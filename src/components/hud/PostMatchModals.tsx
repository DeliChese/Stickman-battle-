import { GoldAmount } from '../GoldAmount';
import { useCallback, useEffect, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Eye,
  Gem,
  Home,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { EXPANSION_MAP_BY_ID, isExpansionMapId, isExpansionMapUnlocked } from '../../config/balanceRules';
import { ARENA_THEMES } from '../../game/arena';
import { CHARACTER_DEFINITIONS } from '../../game/classes';
import type { StickmanGameEngine } from '../../game/engine';
import { STAGES_PER_MAP, getNextCampaignMapId } from '../../game/features/campaignMode';
import { GEAR_BY_ID } from '../../game/features/gearCatalog';
import { RARITY_META } from '../../game/features/gearTypes';
import { SPECIALIZATION_MATERIAL_ASSETS } from '../../game/features/heroCircuitGrid';
import { localPvpClient } from '../../game/features/localPvpClient';
import type { PvpRoomView } from '../../game/features/localPvpTypes';
import type { CharacterDefinition, HudSnapshot } from '../../game/types';
import type { LobbyRoute } from '../BattleHubOverlay';
import { ExpeditionOverlay } from '../ExpeditionOverlay';
import { PostMatchSummaryChart } from '../PostMatchSummaryChart';
import { useI18n } from '../../i18n/I18nProvider';
import { ELITE_CONTRACT_BY_ID } from '../../game/features/eliteBattle';
import emeraldIcon from '../../assets/images/emerald.webp';

interface PostMatchModalsProps {
  hud: HudSnapshot;
  activeChar: CharacterDefinition;
  engineRef: MutableRefObject<StickmanGameEngine | null>;
  pvpRoom: PvpRoomView | null;
  pvpError: string | null;
  navigateLobby: (route: LobbyRoute) => void;
  onOpenMatchInspector: () => void;
  onOpenRescueModal?: () => void;
  onWaitInPvpRoom: () => void;
  onLeavePvpRoom: () => void;
}

const POST_MATCH_HOLD_MS = 1750;
const POST_MATCH_FADE_MS = 1200;
const POST_MATCH_SKIP_GUARD_MS = 260;

type PostMatchRevealStage = 'idle' | 'holding' | 'fading' | 'shown';

export function PostMatchModals({
  hud,
  activeChar,
  engineRef,
  pvpRoom,
  pvpError,
  navigateLobby,
  onOpenMatchInspector,
  onOpenRescueModal,
  onWaitInPvpRoom,
  onLeavePvpRoom,
}: PostMatchModalsProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';
  const pvpReward = hud.pvpLocalMatchReward;
  const pvpRewardGear = pvpReward ? GEAR_BY_ID[pvpReward.gearId] : null;

  const postMatchKey =
    hud.rescueVictory
      ? `rescue:${hud.rescueVictory.heroId}:${hud.rescueVictory.recruitedHeroId ?? 'none'}:${hud.rescueVictory.elapsedSeconds.toFixed(1)}`
      : hud.phase === 'gameover'
      ? `gameover:${hud.mode}:${hud.wave}:${hud.campaignStage}:${hud.duelPlayerRounds}-${hud.duelAiRounds}`
      : hud.phase === 'playing' && hud.campaignVictory
      ? `campaign:${hud.campaignVictory.mapId}:${hud.campaignVictory.stage}`
      : hud.phase === 'playing' && hud.expansionVictory
      ? `expansion:${hud.expansionVictory.mapId}:${hud.expansionVictory.stage}`
      : hud.phase === 'playing' && hud.eliteVictory
      ? `elite:${hud.eliteVictory.contractId}:${hud.eliteVictory.tier}`
      : null;

  const [revealStage, setRevealStage] = useState<PostMatchRevealStage>('idle');
  const enteredAtRef = useRef(0);

  useEffect(() => {
    if (!postMatchKey) {
      setRevealStage('idle');
      return;
    }
    enteredAtRef.current = performance.now();
    setRevealStage('holding');
    const fadeTimer = window.setTimeout(() => {
      setRevealStage((prev) => (prev === 'holding' ? 'fading' : prev));
    }, POST_MATCH_HOLD_MS);
    const shownTimer = window.setTimeout(() => {
      setRevealStage('shown');
    }, POST_MATCH_HOLD_MS + POST_MATCH_FADE_MS);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(shownTimer);
    };
  }, [postMatchKey]);

  const skipToShown = useCallback(() => {
    if (performance.now() - enteredAtRef.current < POST_MATCH_SKIP_GUARD_MS) return;
    setRevealStage('shown');
  }, []);

  useEffect(() => {
    if (!postMatchKey || (revealStage !== 'holding' && revealStage !== 'fading')) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        skipToShown();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [postMatchKey, revealStage, skipToShown]);

  const handleOverlayPointerDownCapture = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (revealStage === 'fading') {
      e.preventDefault();
      e.stopPropagation();
      skipToShown();
    }
  };

  const canRenderPostMatchOverlay = revealStage === 'fading' || revealStage === 'shown';
  const postMatchOverlayClass = `center-overlay post-match-overlay ${
    revealStage === 'fading' ? 'is-fading' : 'is-shown'
  }`;

  return (
    <>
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

      {postMatchKey && revealStage === 'holding' && (
        <div
          className="post-match-skip-catcher"
          onPointerDown={skipToShown}
          role="presentation"
        >
          <span className="post-match-skip-hint font-display">
            Nhấp chuột hoặc nhấn Space / Enter để hiện bảng tổng kết
          </span>
        </div>
      )}

      {canRenderPostMatchOverlay && hud.phase === 'playing' && hud.campaignVictory && (() => {
        const cv = hud.campaignVictory;
        const clearedArena = ARENA_THEMES.find((t) => t.id === cv.mapId) ?? ARENA_THEMES[0];
        const unlockedArena = cv.unlockedNextMapId
          ? ARENA_THEMES.find((t) => t.id === cv.unlockedNextMapId) ?? null
          : null;
        const nextMapId = cv.stage === STAGES_PER_MAP ? getNextCampaignMapId(cv.mapId) : null;
        const nextExpansion = nextMapId && isExpansionMapId(nextMapId)
          && isExpansionMapUnlocked(hud.campaignProgress, hud.expansionProgress, nextMapId, hud.celestialGate.gateOpened)
          ? EXPANSION_MAP_BY_ID[nextMapId] : null;
        return (
          <div className={postMatchOverlayClass} onPointerDownCapture={handleOverlayPointerDownCapture}>
            <div className="cmp-victory-card cmp-victory-card--summary" style={{ borderColor: `${clearedArena.accentHex}88` }}>
              <div className="cmp-victory-kicker font-display" style={{ color: clearedArena.accentHex }}>
                {clearedArena.name} · {cv.difficulty === 'HARDCORE' ? 'HARDCORE' : 'THƯỜNG'} · STAGE {cv.stage}/{STAGES_PER_MAP} HOÀN THÀNH
                {hud.terrainSeed > 0 ? ` · SEED #${hud.terrainSeed}` : ''}
              </div>
              <h2 className="cmp-victory-title font-display">{t('postMatch.campaignWin')}</h2>

              {(unlockedArena || nextExpansion) && cv.isFirstClear && cv.difficulty === 'NORMAL' && (
                <div className="cmp-unlock-banner font-display">
                  <Sparkles size={16} color="#fde047" />
                  <span>ĐÃ MỞ KHÓA BẢN ĐỒ MỚI: {(unlockedArena ?? nextExpansion)!.name.toUpperCase()}!</span>
                </div>
              )}

              <div className="cmp-victory-stats font-display">
                <div>
                  <span>{t('common.style')}</span>
                  <strong style={{ color: '#facc15' }}>{cv.peakStyle}</strong>
                </div>
                <div>
                  <span>{t('postMatch.rewardsGold')}</span>
                  <strong><GoldAmount>+{cv.soulsEarned}</GoldAmount></strong>
                </div>
                <div>
                  <span>{cv.gearDrop ? t('postMatch.bossGearDrop') : t('postMatch.status')}</span>
                  <strong style={{ color: cv.gearDrop ? RARITY_META[cv.gearDrop.rarity as keyof typeof RARITY_META]?.color ?? '#fde047' : undefined }}>
                    {cv.gearDrop ? cv.gearDrop.gearName : cv.isFirstClear ? t('postMatch.firstClearTag') : t('postMatch.repeatClearTag')}
                  </strong>
                </div>
              </div>
              {cv.difficulty === 'HARDCORE' && (
                <div className="cmp-unlock-banner font-display" style={{ borderColor: 'rgba(244,63,94,0.55)', color: '#fda4af' }}>
                  <span>{t('postMatch.hcBonusTag')}</span>
                </div>
              )}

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
                {nextExpansion && (
                  <button type="button" className="cta-btn font-display"
                    onClick={() => engineRef.current?.startCampaignStage(nextExpansion.id, 1, undefined, cv.difficulty)}>
                    <Play size={17} fill="currentColor" /> SANG {nextExpansion.name.toUpperCase()} — ẢI 1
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
                  <RotateCcw size={14} /> {t('common.retry')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {canRenderPostMatchOverlay && hud.phase === 'playing' && hud.expansionVictory && (() => {
        const ev = hud.expansionVictory;
        const mapCfg = EXPANSION_MAP_BY_ID[ev.mapId];
        const nextMapId = ev.stage === mapCfg.stageCount ? getNextCampaignMapId(ev.mapId) : null;
        const nextMap = nextMapId && isExpansionMapId(nextMapId)
          && isExpansionMapUnlocked(hud.campaignProgress, hud.expansionProgress, nextMapId, hud.celestialGate.gateOpened)
          ? EXPANSION_MAP_BY_ID[nextMapId] : null;
        const mr = ev.milestoneReward;
        const gearRarityMeta = ev.gearDrop
          ? RARITY_META[ev.gearDrop.rarity as keyof typeof RARITY_META]
          : null;
        return (
          <div className={postMatchOverlayClass} onPointerDownCapture={handleOverlayPointerDownCapture}>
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

              {ev.pileraReward && (
                <div
                  className="cmp-unlock-banner font-display"
                  style={{
                    borderColor: 'rgba(16, 185, 129, 0.78)',
                    background: 'rgba(6, 78, 59, 0.45)',
                    color: '#a7f3d0',
                  }}
                >
                  <Sparkles size={16} color="#34d399" />
                  <span>{ev.pileraReward.labelVi}</span>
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
                          ? 'TÚI XU VÀNG'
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
                        {mr.kind === 'SOULS' && <GoldAmount>+{mr.soulsEarned}</GoldAmount>}
                        {mr.kind === 'SHARDS' && `+${mr.shardAmount} mảnh ${mr.heroName ?? ''}`}
                        {mr.kind === 'EMERALDS' && `+${mr.emeraldsEarned} Ngọc`}
                        {mr.kind === 'FULL_HERO' &&
                          (mr.isDuplicate
                            ? <>+{mr.conversionShards} mảnh &amp; <GoldAmount>+{mr.conversionSouls}</GoldAmount></>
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
                      <span>{t('postMatch.rewardsGold')}</span>
                      <strong><GoldAmount>+{ev.soulsEarned}</GoldAmount></strong>
                    </div>
                    <div>
                      <span>{t('postMatch.gearDropLabel')}</span>
                      <strong style={{ color: gearRarityMeta?.color ?? '#94a3b8' }}>
                        {ev.gearDrop ? ev.gearDrop.gearName : t('postMatch.noGearDrop')}
                      </strong>
                    </div>
                    <div>
                      <span>{t('common.emeralds').toUpperCase()}</span>
                      <strong style={{ color: '#94a3b8' }}>{t('postMatch.emeraldsOnlyHc')}</strong>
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
                    onClick={() => engineRef.current?.startCampaignStage(ev.mapId, ev.unlockedNextStage!, undefined, ev.mode)}
                  >
                    <Play size={17} fill="currentColor" /> STAGE {ev.unlockedNextStage} TIẾP THEO
                  </button>
                )}
                {nextMap && (
                  <button type="button" className="cta-btn font-display"
                    onClick={() => engineRef.current?.startCampaignStage(nextMap.id, 1, undefined, ev.mode)}>
                    <Play size={17} fill="currentColor" /> SANG {nextMap.name.toUpperCase()} — ẢI 1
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
                  onClick={() => engineRef.current?.startCampaignStage(ev.mapId, ev.stage, undefined, ev.mode)}
                >
                  <RotateCcw size={14} /> {t('common.retry')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {hud.phase === 'playing' && hud.mode === 'pvp_local' && hud.paused && (
        <div className="center-overlay">
          <div className="armory-modal" style={{ maxWidth: 460 }}>
            <div className="armory-title font-display">PVP TẠM DỪNG</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
              <button className="cta-btn" onClick={() => engineRef.current?.setPaused(false)}>
                <Play size={17} fill="currentColor" /> {t('hud.resume').toUpperCase()} [ESC]
              </button>
              <button className="util-btn" onClick={onWaitInPvpRoom}>
                <Users size={16} /> VỀ PHÒNG CHỜ
              </button>
              <button className="util-btn" onClick={onLeavePvpRoom}>
                <Home size={16} /> RỜI PHÒNG
              </button>
            </div>
          </div>
        </div>
      )}

      {canRenderPostMatchOverlay && hud.phase === 'playing' && hud.eliteVictory && (() => {
        const elv = hud.eliteVictory;
        const contract = ELITE_CONTRACT_BY_ID[elv.contractId];
        const nextTier = elv.tier < 3 ? ((elv.tier + 1) as 1 | 2 | 3) : null;
        return (
          <div className={postMatchOverlayClass} onPointerDownCapture={handleOverlayPointerDownCapture}>
            <div className="cmp-victory-card cmp-victory-card--summary" style={{ borderColor: `${contract.accentHex}99` }}>
              <div className="cmp-victory-kicker font-display" style={{ color: contract.accentHex }}>
                {t(`maps.${contract.regionId}.name`)} · {t('common.tier', { tier: elv.tier })}
              </div>
              <h2 className="cmp-victory-title font-display">{t('postMatch.eliteWin')}</h2>
              <div className="cmp-victory-stats font-display">
                <div>
                  <span>{t('common.style')}</span>
                  <strong style={{ color: '#facc15' }}>{elv.peakStyle}</strong>
                </div>
                <div>
                  <span>{t('postMatch.rewardsGold')}</span>
                  <strong><GoldAmount>+{elv.soulsEarned}</GoldAmount></strong>
                </div>
                <div>
                  <span>{t('postMatch.eliteTime')}</span>
                  <strong>{elv.elapsedSec.toFixed(1)}s</strong>
                </div>
              </div>
              {(elv.emeraldsEarned > 0 || elv.shardsEarned > 0) && (
                <div className="mat-drop-banner font-display">
                  <div className="mat-drop-items">
                    {elv.emeraldsEarned > 0 && (
                      <div className="mat-drop-chip cores">
                        <img src={emeraldIcon} alt={t('common.emeralds')} />
                        <strong>+{elv.emeraldsEarned}</strong>
                        <span>{t('common.emeralds')}</span>
                      </div>
                    )}
                    {elv.shardsEarned > 0 && (
                      <div className="mat-drop-chip rubies">
                        <strong>+{elv.shardsEarned}</strong>
                        <span>{t('postMatch.shardsEarned', { count: elv.shardsEarned, hero: CHARACTER_DEFINITIONS[elv.shardHeroId].name })}</span>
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
                {nextTier && (
                  <button
                    type="button"
                    className="cta-btn font-display"
                    onClick={() => engineRef.current?.startEliteContract(elv.contractId, nextTier)}
                  >
                    <Play size={17} fill="currentColor" /> {t('postMatch.eliteNextTier', { tier: nextTier })}
                  </button>
                )}
                <button
                  type="button"
                  className="util-btn active font-display"
                  style={{ padding: '11px 18px' }}
                  onClick={() => {
                    engineRef.current?.dismissEliteVictory();
                    navigateLobby('elite_battle');
                  }}
                >
                  <Trophy size={15} /> {t('postMatch.eliteBackBoard')}
                </button>
                <button
                  type="button"
                  className="util-btn font-display"
                  style={{ padding: '11px 16px' }}
                  onClick={() => engineRef.current?.startEliteContract(elv.contractId, elv.tier)}
                >
                  <RotateCcw size={14} /> {t('common.retry')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {canRenderPostMatchOverlay && hud.rescueVictory && (() => {
        const rv = hud.rescueVictory;
        const targetDef = CHARACTER_DEFINITIONS[rv.heroId];
        const isMax = rv.tier === 'SSS Max';
        const recruited = Boolean(rv.recruitedHeroId);
        return (
          <div className={postMatchOverlayClass} onPointerDownCapture={handleOverlayPointerDownCapture}>
            <div
              className={`cmp-victory-card cmp-victory-card--summary ${recruited ? (isMax ? 'hero-frame-sss-max' : 'hero-frame-sss') : ''}`}
              style={{
                borderColor: recruited
                  ? isMax ? '#f59e0b' : '#c084fc'
                  : rv.won ? '#f59e0b88' : '#f43f5e88',
              }}
            >
              <div
                className="cmp-victory-kicker font-display"
                style={{ color: recruited ? (isMax ? '#fde047' : '#e9d5ff') : '#fda4af' }}
              >
                {isEn
                  ? `RESCUE LEGENDARY · ${rv.tier} · ${rv.won ? 'BOSS DEFEATED' : 'DEFEATED'}`
                  : `GIẢI CỨU HUYỀN THOẠI · ${rv.tier} · ${rv.won ? 'HẠ CAI NGỤC' : 'THẤT BẠI'}`}
              </div>
              <h2 className="cmp-victory-title font-display" style={{ color: recruited ? '#fef08a' : '#f8fafc' }}>
                {recruited
                  ? isEn
                    ? `${targetDef?.name ?? rv.heroId} JOINED YOUR TEAM!`
                    : `${targetDef?.name ?? rv.heroId} GIA NHẬP ĐỘI HÌNH!`
                  : isEn
                    ? '0 LEGENDARIES RECRUITED'
                    : 'KHÔNG THU PHỤC ĐƯỢC HUYỀN THOẠI (0/1)'}
              </h2>

              <div
                className="cmp-unlock-banner font-display"
                style={{
                  borderColor: recruited ? 'rgba(250, 204, 21, 0.7)' : 'rgba(244, 63, 94, 0.55)',
                  background: recruited ? 'rgba(120, 53, 15, 0.35)' : 'rgba(136, 19, 55, 0.28)',
                  color: recruited ? '#fef08a' : '#fecdd3',
                }}
              >
                <Sparkles size={16} color={recruited ? '#fde047' : '#fb7185'} />
                <span>{isEn ? rv.reasonEn : rv.reasonVi}</span>
              </div>

              <div className="cmp-victory-stats font-display">
                <div>
                  <span>{isEn ? 'BRANCH PATH' : 'NHÁNH ĐÃ CHỌN'}</span>
                  <strong style={{ color: rv.trueBranchMatched ? '#4ade80' : '#fb7185' }}>
                    {rv.trueBranchMatched
                      ? isEn ? 'TRUE BRANCH' : 'ĐÚNG NHÁNH THẬT'
                      : isEn ? 'DECOY BRANCH' : 'NHÁNH GIẢ'}
                  </strong>
                </div>
                <div>
                  <span>{isEn ? 'CALL-TO-TEAM TRIAL' : 'THỬ THÁCH CHIÊU MỘ'}</span>
                  <strong style={{ color: rv.callToTeamMet ? '#4ade80' : '#fbbf24' }}>
                    {rv.callToTeamMet ? 'PASSED' : 'FAILED'} · {rv.elapsedSeconds.toFixed(1)}s
                  </strong>
                </div>
                <div>
                  <span>{isEn ? 'REWARD' : 'PHẦN THƯỞNG'}</span>
                  <strong>
                    {recruited ? (
                      <span style={{ color: isMax ? '#fde047' : '#e9d5ff' }}>1 {rv.tier}</span>
                    ) : (
                      <GoldAmount>+{rv.soulsEarned}</GoldAmount>
                    )}
                  </strong>
                </div>
              </div>

              <PostMatchSummaryChart
                summary={hud.matchSummary}
                heroName={CHARACTER_DEFINITIONS[hud.characterId].name}
              />

              <div className="cmp-victory-actions">
                <button
                  type="button"
                  className="cta-btn font-display"
                  onClick={() => {
                    engineRef.current?.dismissRescueVictory();
                    engineRef.current?.returnToLobby();
                    navigateLobby('battle_modes');
                    onOpenRescueModal?.();
                  }}
                >
                  <Sparkles size={16} /> {isEn ? 'BACK TO RESCUE BRIEFING' : 'CHỌN LẠI NHÁNH GIẢI CỨU'}
                </button>
                <button
                  type="button"
                  className="util-btn font-display"
                  style={{ padding: '11px 18px' }}
                  onClick={() => {
                    engineRef.current?.dismissRescueVictory();
                    engineRef.current?.returnToLobby();
                  }}
                >
                  <Home size={15} /> {t('hud.returnLobby')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {hud.phase === 'playing' && hud.mode !== 'pvp_local' && hud.paused && !hud.pendingRelicChoices && !hud.campaignVictory && !hud.expansionVictory && !hud.eliteVictory && !hud.rescueVictory && (
        <div className="center-overlay">
          <div className="armory-modal" style={{ maxWidth: 460 }}>
            <div className="armory-header">
              <div>
                <div className="armory-title font-display">{t('hud.pausedTitle')} · {activeChar.name}</div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  {t('hud.pauseHint')}
                  {hud.terrainSeed > 0 ? ` · Seed #${hud.terrainSeed}` : ''}
                </div>
              </div>
              <span className="souls-pill font-display"><GoldAmount>{hud.souls}</GoldAmount></span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
              <button
                className="cta-btn"
                style={{ width: '100%' }}
                onClick={() => engineRef.current?.setPaused(false)}
              >
                <Play size={17} fill="currentColor" /> {t('hud.resume').toUpperCase()} [ESC]
              </button>
              <button
                className="util-btn armory-highlight"
                style={{ justifyContent: 'center', padding: '10px 14px' }}
                onClick={() => {
                  engineRef.current?.setPaused(false);
                  onOpenMatchInspector();
                }}
              >
                <Eye size={15} /> {t('hud.inspectGear')}
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  className="util-btn"
                  style={{ justifyContent: 'center', padding: '10px 12px' }}
                  onClick={() => engineRef.current?.restartGame()}
                >
                  <RotateCcw size={14} /> {t('common.retry')}
                </button>
                <button
                  className="util-btn"
                  style={{ justifyContent: 'center', padding: '10px 12px' }}
                  onClick={() => engineRef.current?.returnToLobby()}
                >
                  <Home size={14} /> {t('hud.returnLobby')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {canRenderPostMatchOverlay && hud.phase === 'gameover' && !hud.rescueVictory && (
        <div className={postMatchOverlayClass} onPointerDownCapture={handleOverlayPointerDownCapture}>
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
              ? t('postMatch.interrupted')
              : hud.mode === 'pvp_local'
              ? hud.duelWinner === 'player' ? t('postMatch.victory') : t('postMatch.defeat')
              : hud.mode === 'duel'
              ? hud.duelWinner === 'player'
                ? `${t('postMatch.victory')}!`
                : t('postMatch.defeat')
              : t('postMatch.defeat')}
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
                      ? hud.activeExpansionStage
                        ? `S${hud.activeExpansionStage.stage}/${EXPANSION_MAP_BY_ID[hud.activeExpansionStage.mapId].stageCount}`
                        : `S${hud.campaignStage}/${STAGES_PER_MAP}`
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
                <div className="stat-value"><GoldAmount>+{pvpReward.souls.toLocaleString('vi-VN')}</GoldAmount></div>
                <div className="stat-label">XU VÀNG</div>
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
                  onClick={onWaitInPvpRoom}
                >
                  <Users size={16} /> VỀ PHÒNG CHỜ
                </button>
                <button
                  className="util-btn"
                  style={{ padding: '12px 20px', fontSize: 14 }}
                  onClick={onLeavePvpRoom}
                >
                  <Home size={16} /> RỜI PHÒNG
                </button>
              </>
            ) : (
              <>
                <button className="cta-btn" onClick={() => engineRef.current?.restartGame()}>
                  <RotateCcw size={19} /> {hud.campaignJourney
                    ? hud.campaignJourney.checkpointGate
                      ? `TRỞ LẠI CHECKPOINT CỔNG ${hud.campaignJourney.checkpointGate}` : 'THỬ LẠI CÙNG SEED'
                    : hud.mode === 'duel' ? 'TÁI ĐẤU NGAY' : 'ĐÁNH LẠI NGAY'}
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
    </>
  );
}
