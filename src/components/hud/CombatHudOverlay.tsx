import { GoldAmount } from '../GoldAmount';
import { memo, type MutableRefObject, type RefObject } from 'react';
import {
  Crosshair,
  Eye,
  Flame,
  Gem,
  Hand,
  Heart,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CHARACTER_DEFINITIONS } from '../../game/classes';
import { EXPANSION_MAP_BY_ID } from '../../config/balanceRules';
import type { StickmanGameEngine } from '../../game/engine';
import { STAGES_PER_MAP } from '../../game/features/campaignMode';
import { getHeroFrameClass } from '../../game/features/heroTierSystem';
import { useI18n } from '../../i18n/I18nProvider';
import { PVP_SLOT_COLORS, type PvpTransportKind } from '../../game/features/localPvpTypes';
import { RELIC_CATALOG } from '../../game/features/relicsAndSave';
import type { CharacterDefinition, HudSnapshot, SkillExtraIcon } from '../../game/types';
import { HudGearStrip } from '../MatchGearInspector';
import { NewHeroStatusPills } from '../NewHeroStatusPills';
import { StyleRankHud } from '../StyleRankHud';
import { TrainingTelemetryCard } from './TrainingTelemetryCard';
import '../storyDialogue.css';
import './denraiHud.css';

const Cylinder = memo(function Cylinder({ progress = 0 }: { progress?: number }) {
  return (
    <svg aria-hidden="true" className="denrai-cylinder" viewBox="0 0 32 32" fill="none"
      style={{ transform: `rotate(${progress * 360}deg)` }}>
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="2.3" fill="currentColor" />
      {[0, 60, 120, 180, 240, 300].map(angle => (
        <circle key={angle} transform={`rotate(${angle} 16 16)`} cx="16" cy="7" r="3.1"
          stroke="currentColor" strokeWidth="1.6" />
      ))}
    </svg>
  );
});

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

interface CombatHudOverlayProps {
  hud: HudSnapshot;
  activeChar: CharacterDefinition;
  engineRef: MutableRefObject<StickmanGameEngine | null>;
  comboRef: RefObject<HTMLDivElement | null>;
  bannerRef: RefObject<HTMLDivElement | null>;
  bannerText: string;
  pvpTransport: PvpTransportKind;
  matchInspectorOpen: boolean;
  onToggleMatchInspector: () => void;
  onOpenMatchInspector: () => void;
}

export function CombatHudOverlay({
  hud,
  activeChar,
  engineRef,
  comboRef,
  bannerRef,
  bannerText,
  pvpTransport,
  matchInspectorOpen,
  onToggleMatchInspector,
  onOpenMatchInspector,
}: CombatHudOverlayProps) {
  const { t, tr } = useI18n();
  const brass = hud.characterId === 'denrai';
  const qLocked = hud.skillLockActive && hud.lockedSkills.includes('Q');
  const { skillHint } = hud;
  const isDenrai = hud.characterId === 'denrai' || hud.characterId === 'veldris';
  const isAether = hud.characterId === 'aether';
  const isAberrantTheme = skillHint.hudThemeVariant === 'aberrant';
  const hpPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const ultReady = skillHint.ultReady && !(brass && qLocked);
  const atkCdPct =
    hud.attackCooldown > 0 && hud.attackMaxCooldown > 0
      ? Math.min(100, (hud.attackCooldown / hud.attackMaxCooldown) * 100)
      : 0;

  return (
    <div className="hud-layer combat-hud" data-mode={hud.mode} data-hero={hud.characterId}>
      <div className="hud-top">
        <div className="vitals-column">
          <div
            className={`vitals-panel ${getHeroFrameClass(activeChar.tier)}`}
            style={{
              borderLeftColor: activeChar.accentHex,
              pointerEvents: 'auto',
            }}
          >
            <div className="vitals-header">
              {hud.party && <kbd>{hud.party.activeSlot}</kbd>}
              <span className="hero-name font-display" title={activeChar.roleLabelVi} style={{ color: hud.pvpLocalSlot ? PVP_SLOT_COLORS[hud.pvpLocalSlot] : activeChar.accentHex }}>
                {hud.mode === 'pvp_local' && hud.pvpLocalPlayerName
                  ? `${hud.pvpLocalSlot?.toUpperCase() ?? ''} ${hud.pvpLocalPlayerName} • ${activeChar.name}`
                  : activeChar.name}
              </span>
              <span className="wave-pill font-display">
                {hud.mode === 'pvp_local'
                  ? `PHÒNG #${hud.pvpLocalRoomId ?? '---'} • ${hud.pvpLocalPingMs}ms`
                  : hud.mode === 'training'
                  ? 'LUYỆN TẬP'
                  : hud.mode === 'expedition' && hud.expedition
                  ? `CHƯƠNG ${hud.expedition.act} · ẢI ${hud.expedition.stage}/${hud.expedition.totalStages}`
                  : hud.mode === 'duel'
                  ? `ĐỐI KHÁNG · ${hud.duelPlayerRounds} – ${hud.duelAiRounds}`
                  : hud.mode === 'campaign'
                  ? hud.activeExpansionStage
                    ? `MAP ${EXPANSION_MAP_BY_ID[hud.activeExpansionStage.mapId].mapNumber} · ẢI ${hud.activeExpansionStage.stage}/${EXPANSION_MAP_BY_ID[hud.activeExpansionStage.mapId].stageCount}`
                    : `ẢI ${hud.campaignStage}/${STAGES_PER_MAP}`
                  : hud.mode === 'rescue' && hud.activeRescueMission
                  ? `${tr('GIẢI CỨU · ĐỢT', 'RESCUE · WAVE')} ${hud.activeRescueMission.waveIndex + 1}/${hud.activeRescueMission.totalWaves}`
                  : hud.mode === 'boss_rush'
                  ? `BOSS ${hud.wave}`
                  : `W${hud.wave} • KO ${hud.defeated}`}
              </span>
            </div>
            <div className="bar-track">
              <div className={`bar-fill hp${hpPct <= 25 ? ' critical' : ''}`} style={{ width: `${hpPct}%` }} />
            </div>
            <div className="bar-track energy">
              <div
                className={`bar-fill energy ${ultReady ? 'ready' : ''}`}
                style={{ width: `${energyPct}%` }}
              />
            </div>
            <div className="vitals-meta font-display" style={{ fontVariantNumeric: 'tabular-nums' }}>
              <span>
                HP {hud.playerHp}/{hud.playerMaxHp}
                {hud.playerShield > 0 ? ` +🛡${hud.playerShield}` : ''}
              </span>
              <span className="souls-tag"><GoldAmount>{hud.souls}</GoldAmount></span>
              <span style={{ color: ultReady ? '#fde047' : '#7dd3fc' }}>
                {brass && qLocked ? tr('Q KHÓA', 'Q LOCKED') : ultReady ? tr('Q SẴN SÀNG', 'Q READY') : `${tr('NL', 'EN')} ${hud.energy}%`}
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
            {skillHint.tankArmorGauge && (() => {
              const g = skillHint.tankArmorGauge;
              const isCrit = g.integrity === 'critical' || g.overloadTimer > 0;
              const isDmg = g.integrity === 'damaged';
              const barColor = isCrit
                ? 'linear-gradient(90deg, #dc2626, #f87171)'
                : isDmg
                ? 'linear-gradient(90deg, #ea580c, #fb923c)'
                : 'linear-gradient(90deg, #0284c7, #38bdf8)';
              const statusText = g.overloadTimer > 0
                ? tr(`NỔ SAU ${g.overloadTimer.toFixed(1)}s · [R]`, `BOOM ${g.overloadTimer.toFixed(1)}s · [R]`)
                : g.inTank
                ? isDmg
                  ? tr(`HƯ HẠI · ${g.tankRemaining.toFixed(1)}s`, `DAMAGED · ${g.tankRemaining.toFixed(1)}s`)
                  : tr(`XE TĂNG ${g.tankRemaining.toFixed(1)}s`, `TANK ${g.tankRemaining.toFixed(1)}s`)
                : g.cooldown > 0
                ? tr(`HỒI Q ${g.cooldown.toFixed(1)}s`, `CD Q ${g.cooldown.toFixed(1)}s`)
                : g.pct < 25
                ? tr('CẦN ≥25% GIÁP', 'NEED ≥25%')
                : tr('SẴN SÀNG [Q]', 'READY [Q]');
              return (
                <div className="mt-1.5 flex flex-col gap-1" aria-label="Tank Armor Integrity">
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wide font-display" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <span style={{ color: isCrit ? '#fca5a5' : isDmg ? '#fdba74' : '#7dd3fc' }}>
                      {tr('GIÁP XE TĂNG', 'TANK ARMOR')} {g.pct}%
                    </span>
                    <span style={{ color: isCrit ? '#f87171' : g.inTank ? '#fde047' : g.canDeploy ? '#38bdf8' : '#94a3b8' }}>
                      {statusText}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(148, 163, 184, 0.25)' }}>
                    <div
                      className={isCrit ? 'h-full transition-all duration-100 animate-pulse' : 'h-full transition-all duration-150'}
                      style={{ width: `${g.pct}%`, background: barColor }}
                    />
                  </div>
                </div>
              );
            })()}
          </div>

          {hud.party && (
            <button type="button" className="reserve-switch font-display"
              disabled={hud.party.hp <= 0 || hud.party.cooldown > 0 || hud.paused}
              onClick={() => engineRef.current?.switchPartyHero(hud.party?.activeSlot === 1 ? 2 : 1)}
              title="Chuyển tướng khi rảnh tay · Phím 1 / 2">
              <kbd>{hud.party.activeSlot === 1 ? 2 : 1}</kbd>
              <b style={{ color: CHARACTER_DEFINITIONS[hud.party.reserve].accentHex }}>
                {CHARACTER_DEFINITIONS[hud.party.reserve].name}
              </b>
              <span className="reserve-meters">
                <i style={{width: `${100 * hud.party.hp / hud.party.maxHp}%`}} />
                <i style={{width: `${hud.party.energy}%`}} />
              </span>
              <span>{hud.party.hp <= 0 ? 'ĐÃ GỤC' : hud.party.cooldown > 0 ? `${(Math.ceil(hud.party.cooldown * 10) / 10).toFixed(1)}s` : 'ĐỔI'}</span>
            </button>
          )}

          {hud.liveAlly && hud.liveAlly.active && (() => {
            const ally = hud.liveAlly;
            const allyDef = CHARACTER_DEFINITIONS[ally.heroId];
            const allyHpPct = Math.max(0, Math.min(100, (ally.hp / Math.max(1, ally.maxHp)) * 100));
            const nextStance =
              ally.stance === 'follow' ? 'peel' : ally.stance === 'peel' ? 'aggressive' : 'follow';
            const stanceLabel =
              ally.stance === 'follow' ? 'THEO' : ally.stance === 'peel' ? 'BẢO VỆ' : 'ĐỘT KÍCH';
            return (
              <div
                className="coop-hud-card"
                style={{
                  borderColor: ally.tankModeActive ? '#f59e0b' : `${allyDef?.accentHex ?? '#10b981'}88`,
                  pointerEvents: 'auto',
                }}
              >
                <div className="coop-hud-top">
                  <span className="coop-hud-role" style={{ color: allyDef?.accentHex ?? '#34d399' }}>
                    ĐỒNG ĐỘI AI (MASTER){ally.tankModeActive ? ' · XE TĂNG' : ''}
                  </span>
                  <button
                    type="button"
                    className="util-btn font-display"
                    style={{ padding: '1px 7px', fontSize: 10, height: 20 }}
                    title="Đổi lối chơi AI Đồng Đội: Theo Chủ Lực / Bảo Vệ / Đột Kích"
                    onClick={() => engineRef.current?.setLiveAllyStance(nextStance)}
                  >
                    {stanceLabel}
                  </button>
                </div>
                <div className="coop-hud-partner">
                  <strong style={{ color: allyDef?.accentHex ?? '#e2e8f0' }}>{ally.name}</strong>
                  <span>{ally.statusLabel ?? allyDef?.roleLabelVi}</span>
                  <span className="coop-hud-hp-num">
                    {ally.alive
                      ? `${ally.hp}/${ally.maxHp}${ally.shield > 0 ? ` +🛡${ally.shield}` : ''}`
                      : 'ĐÃ GỤC'}
                  </span>
                </div>
                <div className="coop-hud-hp-bar">
                  <div
                    className="coop-hud-hp-fill"
                    style={{
                      width: `${allyHpPct}%`,
                      background: ally.alive ? allyDef?.accentHex ?? '#34d399' : '#64748b',
                    }}
                  />
                </div>
              </div>
            );
          })()}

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
          {skillHint.ammoChamber && (
            <div className="ammo-chamber font-display" data-reloading={skillHint.ammoChamber.reloading}>
              {brass && <Cylinder progress={skillHint.ammoChamber.reloadProgress} />}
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
              {brass && skillHint.ammoChamber.reloadProgress !== undefined && (
                <span className="reload-track" style={{ transform: `scaleX(${skillHint.ammoChamber.reloadProgress})` }} />
              )}
            </div>
          )}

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
                    ? tr('★ GÓC CHUẨN · ĐẠN ĐỘC', '★ PERFECT · POISON')
                    : skillHint.coinGauge.zone === 'danger'
                    ? tr('⚠ GÓC PHẢN · TỰ TRÚNG', '⚠ RICOCHET · SELF HIT')
                    : tr('↗ LỆCH GÓC', '↗ DEFLECT')}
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
                <span style={{ color: '#fb7185' }}>{tr('Tự phản', 'Self hit')}</span>
                <span style={{ color: '#fbbf24' }}>{tr('Lệch', 'Deflect')}</span>
                <span style={{ color: '#4ade80' }}>{tr('★ Độc +25%', '★ Poison +25%')}</span>
                <span style={{ color: '#fbbf24' }}>{tr('Lệch', 'Deflect')}</span>
                <span style={{ color: '#fb7185' }}>{tr('Tự phản', 'Self hit')}</span>
              </div>
            </div>
          )}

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
                ✦ PHẢN CÔNG 100% CHÍ MẠNG ({hud.counterCritTimer.toFixed(1)}s)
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
          {hud.mode === 'training' && hud.trainingTelemetry && (
            <TrainingTelemetryCard
              telemetry={hud.trainingTelemetry}
              onReset={() => engineRef.current?.resetTrainingSession()}
            />
          )}
        </div>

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
            onClick={onOpenMatchInspector}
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
                {hud.bossIsElite && hud.activeEliteContract && (
                  <span
                    style={{
                      padding: '1px 7px',
                      borderRadius: 999,
                      fontSize: 10,
                      fontWeight: 800,
                      background: 'linear-gradient(135deg, #f43f5e, #fb923c)',
                      color: '#fff',
                      letterSpacing: '0.06em',
                    }}
                  >
                    {t('hud.eliteBadge', { tier: hud.activeEliteContract.tier })}
                  </span>
                )}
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
                    {t('hud.bossPhase2')}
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
                {hud.bossIsElite
                  ? hud.bossStaggered
                    ? t('hud.eliteStaggered')
                    : t('hud.elitePosture', { pct: Math.round(hud.bossGuardRatio * 100) })
                  : hud.bossStaggered
                  ? t('hud.bossStaggered')
                  : t('hud.bossPosture', { pct: Math.round(hud.bossGuardRatio * 100) })}
              </span>
            </div>
            {hud.bossCallout && (
              <div
                key={hud.bossCallout.id}
                className="boss-callout-banner"
                style={{ '--callout-accent': hud.bossCallout.accentHex } as React.CSSProperties}
              >
                <strong className="font-display">{hud.bossCallout.speakerName}</strong>
                <span>“{t(hud.bossCallout.textKey)}”</span>
              </div>
            )}
          </div>
        ) : hud.mode === 'training' ? (
          <div className="training-bar font-display">
            <span style={{ fontSize: 10.5, color: '#7dd3fc', marginRight: 2, whiteSpace: 'nowrap', flexShrink: 0 }}>BÙ NHÌN</span>
            {(['stand', 'guard', 'combat'] as const).map((dm) => (
              <button
                key={dm}
                className={`util-btn ${hud.trainingDummyMode === dm ? 'active' : ''}`}
                onClick={() => engineRef.current?.setTrainingDummyMode(dm)}
              >
                {dm === 'stand' ? t('hud.dummyStand') : dm === 'guard' ? t('hud.dummyGuard') : t('hud.dummyCombat')}
              </button>
            ))}
            <button
              className={`util-btn ${hud.playerHp / hud.playerMaxHp < 0.2 ? 'active' : ''}`}
              style={{
                borderColor: isAberrantTheme ? '#38bdf8' : 'rgba(192,132,252,0.55)',
                color: isAberrantTheme ? '#e0f2fe' : '#e9d5ff',
              }}
              onClick={() => engineRef.current?.toggleLowHpTest()}
              title={t('hud.testLowHp')}
            >
              {t('hud.testLowHp')}
            </button>
            <button
              className={`util-btn ${hud.trainingSandbox ? 'active' : ''}`}
              style={{
                borderColor: hud.trainingSandbox ? '#38bdf8' : 'rgba(56,189,248,0.45)',
                color: hud.trainingSandbox ? '#e0f2fe' : '#bae6fd',
              }}
              onClick={() => engineRef.current?.setTrainingSandbox(!hud.trainingSandbox)}
              title={t('hud.infiniteCd')}
            >
              {t('hud.infiniteCd')}
            </button>
            <button
              className="util-btn"
              onClick={() => engineRef.current?.resetTrainingSession()}
              title={t('hud.resetTraining')}
            >
              {t('hud.resetTraining')}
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
                <div>{pvpTransport === 'webrtc' ? 'RTT P2P' : 'RTT relay'} <b>{(pvpTransport === 'ws' || pvpTransport === 'webrtc') && hud.pvpLocalPingMs > 0
                  ? `${hud.pvpLocalPingMs} ms` : 'N/A'}</b></div>
              )}
            </div>
          </details>
          <button
            className={`util-btn armory-highlight ${matchInspectorOpen ? 'active' : ''}`}
            onClick={onToggleMatchInspector}
            title="Soi trang bị của bạn & đối thủ / Boss (Phím Tab hoặc U)"
          >
            <Eye size={15} />
          </button>
          <button
            className={`util-btn ${hud.paused ? 'active' : ''}`}
            title={hud.paused ? 'Tiếp tục [Esc]' : 'Tạm dừng [Esc]'}
            onClick={() => engineRef.current?.setPaused(!hud.paused)}
          >
            {hud.paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          {hud.mode !== 'pvp_local' && (
            <button
              className="util-btn"
              title="Nạp đầy năng lượng"
              onClick={() => engineRef.current?.refillEnergy()}
            >
              <Sparkles size={15} />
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
            <Music size={15} />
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
            title="Chơi lại"
            onClick={() => engineRef.current?.restartGame()}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {hud.combo > 1 && (
        <div ref={comboRef} className="combo-box">
          <div className="combo-num font-display">{hud.combo}</div>
          <div className="combo-label font-display">CHUỖI ĐÒN</div>
        </div>
      )}

      <div ref={bannerRef} className="event-banner font-display">
        {bannerText}
      </div>

      {hud.mode === 'pvp_local' && hud.pvpLocalCountdown > 0 && (
        <div className="pvp-countdown-overlay font-display">
          <div className="pvp-countdown-num">{hud.pvpLocalCountdown}</div>
          <div className="pvp-countdown-sub">CHUẨN BỊ CHIẾN ĐẤU!</div>
        </div>
      )}

      <StyleRankHud
        hud={hud}
        onTriggerFinisher={() => engineRef.current?.tryFinisher()}
      />

      <div className="hud-bottom">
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
          {hud.activeRescueMission && (
            <div
              className="map-debuff-hud-strip font-display"
              role="status"
              aria-label="Tiến độ thử thách Giải Cứu Huyền Thoại"
              style={{
                borderColor: hud.activeRescueMission.tier === 'SSS Max'
                  ? 'rgba(245, 158, 11, 0.7)'
                  : 'rgba(192, 132, 252, 0.7)',
              }}
            >
              <span className="map-debuff-chip journey-goal">
                {hud.activeRescueMission.targetHeroName} [{hud.activeRescueMission.tier}] · {tr('Đợt', 'Wave')} {hud.activeRescueMission.waveIndex + 1}/{hud.activeRescueMission.totalWaves}
              </span>
              <span className="map-debuff-chip">
                {hud.activeRescueMission.elapsedSeconds.toFixed(0)}s
                {hud.activeRescueMission.maxTimeSec > 0 ? ` / ${hud.activeRescueMission.maxTimeSec}s` : ''}
              </span>
              {hud.activeRescueMission.minMaxCombo > 0 && (
                <span className="map-debuff-chip">
                  Combo {hud.activeRescueMission.maxCombo}/{hud.activeRescueMission.minMaxCombo}
                </span>
              )}
              {hud.activeRescueMission.minPerfectCount > 0 && (
                <span className="map-debuff-chip">
                  Perfect {hud.activeRescueMission.perfectCount}/{hud.activeRescueMission.minPerfectCount}
                </span>
              )}
              {hud.activeRescueMission.minBossBreaks > 0 && (
                <span className="map-debuff-chip">
                  Break {hud.activeRescueMission.bossBreakCount}/{hud.activeRescueMission.minBossBreaks}
                </span>
              )}
            </div>
          )}
          {hud.campaignJourney && (
            <div className="map-debuff-hud-strip font-display" role="status" aria-label="Cửa khóa và checkpoint">
              <span className="map-debuff-chip journey-goal">
                {hud.campaignJourney.nextGate
                  ? `CỔNG ${hud.campaignJourney.nextGate}/${hud.campaignJourney.gateTotal} · ${
                      hud.campaignJourney.keyState === 'held' ? 'HẠ QUÁI GIỮ CHÌA'
                      : hud.campaignJourney.keyState === 'dropped' ? 'NHẶT CHÌA VÀNG' : 'ĐẾN CỔNG ĐỂ MỞ'}`
                  : hud.campaignJourney.gateTotal ? 'ĐÃ MỞ TOÀN BỘ CỔNG' : 'LỐI ĐI KHÔNG CỬA KHÓA'}
              </span>
              <span className="journey-seed">#{hud.campaignJourney.seed}</span>
              {hud.campaignJourney.checkpointGate && (
                <span className="map-debuff-chip">ĐÃ LƯU · CỔNG {hud.campaignJourney.checkpointGate}</span>
              )}
            </div>
          )}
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
            {hud.isAirborne && <span className="air-tag font-display">TRÊN KHÔNG</span>}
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
            title="Phản đòn (K / C / Chuột Phải) — Gạt đòn vàng ✦ để Phá Thế & 100% chí mạng ở đòn kế!"
            onClick={() => engineRef.current?.triggerDeflectFromUi()}
          >
            <span className="skill-key font-display">K / RMB</span>
            <Shield
              size={22}
              color={hud.deflectActive || hud.counterCritTimer > 0 ? '#fef08a' : '#facc15'}
            />
            <span className="skill-name font-display">
              {hud.counterCritTimer > 0 ? 'CHÍ MẠNG!' : 'PHẢN'}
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
            {skillHint.skillEShowAirTag && <span className="air-tag font-display">TRÊN KHÔNG</span>}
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
            className={`skill-card ${brass ? 'denrai-q' : ''} ${skillHint.ultHighlight && !(brass && qLocked) ? 'ready-ult' : ''} ${
              hud.skillLockActive && hud.lockedSkills.includes('Q') ? 'skill-locked' : ''
            }`}
            onClick={() => engineRef.current?.triggerSkillQFromUi()}
          >
            <span className="skill-key font-display">Q</span>
            {brass ? <Cylinder /> : <Flame
              size={24}
              color={skillHint.skillQIconActive ? '#fde047' : '#fb7185'}
            />}
            <span className="skill-name font-display">{skillHint.skillQLabel}</span>
            {hud.skillLockActive && hud.lockedSkills.includes('Q') ? (
              <div className="skill-lock-overlay font-display">
                <span>{tr('KHÓA', 'LOCKED')}</span>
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
  );
}
