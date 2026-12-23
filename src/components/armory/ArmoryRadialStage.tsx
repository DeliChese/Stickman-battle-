import {
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Crosshair,
  Flame,
  Gem,
  Plus,
  RotateCcw,
  Sparkles,
  Swords,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { GEAR_BY_ID, RUNE_BY_ID } from '../../game/features/gearCatalog';
import {
  GEAR_SLOT_LABELS,
  GearSlotType,
  HeroLoadout,
  RARITY_META,
  RUNE_COLOR_META,
  RuneSlotColor,
} from '../../game/features/gearTypes';
import {
  CIRCUIT_MAX_POINTS,
  SPECIALIZATION_MATERIAL_ASSETS,
} from '../../game/features/heroCircuitGrid';
import type { CharacterDefinition, CharacterId } from '../../game/types';
import { GearGlyph } from '../GearIcon';
import {
  GEAR_NODE_COORDS,
  HERO_RING_CENTER,
  RUNES_ORDER,
  RUNE_NODE_COORDS,
  SLOTS_ORDER,
} from './armoryHelpers';

interface ArmoryRadialStageProps {
  characterId: CharacterId;
  activeChar: CharacterDefinition;
  activeCircuitPoints: number;
  circuitCores: number;
  crimsonRubies: number;
  partyCount?: number;
  teamTotalPower?: number;
  mythicCount: number;
  canCycleHeroes: boolean;
  activeLoadout: HeroLoadout;
  draftLoadout: HeroLoadout;
  hasDraftChanges: boolean;
  onOpenCircuit: () => void;
  onOpenPartyOverlay?: () => void;
  onCycleHero: (delta: -1 | 1) => void;
  onOpenSlot: (slot: GearSlotType) => void;
  onOpenRune: (color: RuneSlotColor) => void;
  onClearSlot: (slot: GearSlotType) => void;
  onClearRune: (color: RuneSlotColor) => void;
  onPreviewSkill: (kind: 'basic' | 'skillE' | 'skillQ') => void;
  onApply: () => void;
  onDiscardDraft: () => void;
  onUnequipAll: () => void;
}

export function ArmoryRadialStage({
  characterId,
  activeChar,
  activeCircuitPoints,
  circuitCores,
  crimsonRubies,
  partyCount = 1,
  teamTotalPower = 0,
  mythicCount,
  canCycleHeroes,
  activeLoadout,
  draftLoadout,
  hasDraftChanges,
  onOpenCircuit,
  onOpenPartyOverlay,
  onCycleHero,
  onOpenSlot,
  onOpenRune,
  onClearSlot,
  onClearRune,
  onPreviewSkill,
  onApply,
  onDiscardDraft,
  onUnequipAll,
}: ArmoryRadialStageProps) {
  return (
    <section className="arm-hero-stage" aria-label="Nhân vật sống và sơ đồ lắp đồ xung quanh">
      {/* Soft CSS Spotlight Glow complementing PixiJS Volumetric Spotlight */}
      <div
        className="arm-spotlight-beam"
        style={{
          background: `radial-gradient(ellipse 68% 72% at 50% 44%, ${activeChar.accentHex}2e 0%, ${activeChar.accentHex}0b 48%, transparent 78%)`,
        }}
      />
      <div
        className="arm-spotlight-floor"
        style={{
          background: `radial-gradient(ellipse 52% 24% at 50% 50%, ${activeChar.accentHex}66 0%, transparent 72%)`,
        }}
      />

      <div className="arm-stage-top">
        <div className="arm-stage-top-left">
          <span className="stage-label">KHO TƯỚNG</span>
        </div>

        <div className="arm-stage-top-right font-display" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onOpenPartyOverlay && (
            <button
              type="button"
              className="arm-circuit-launch-btn"
              onClick={onOpenPartyOverlay}
              style={{
                borderColor: 'rgba(243, 202, 132, 0.68)',
                background: 'linear-gradient(110deg, rgba(243, 202, 132, 0.2), rgba(15, 23, 42, 0.9))',
                color: '#fef3c7',
              }}
              title="Mở Overlay Thiết Lập Đội Hình 2 Tướng & 4 bộ Preset"
            >
              <Users size={13} color="#fde68a" />
              <span>ĐỘI HÌNH {partyCount}/2</span>
              {teamTotalPower > 0 && (
                <span className="arm-mat-pair" style={{ color: '#fde68a' }}>
                  LC {teamTotalPower.toLocaleString('en-US')}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            className="arm-circuit-launch-btn"
            onClick={onOpenCircuit}
            style={{
              borderColor: `${activeChar.accentHex}99`,
              background: `linear-gradient(110deg, ${activeChar.accentHex}26, rgba(15, 23, 42, 0.88))`,
            }}
            title="Mở Bảng Chuyên Môn Hóa 4 nhánh xuyên tâm (24 điểm Nền Tảng + 5 điểm PvE)"
          >
            <Cpu size={13} color={activeChar.accentHex} />
            <span>CHUYÊN MÔN {activeCircuitPoints}/{CIRCUIT_MAX_POINTS}</span>
            <span className="arm-mat-pair">
              <img src={SPECIALIZATION_MATERIAL_ASSETS.cores} alt="Thạch Anh" />
              {circuitCores}
            </span>
            <span className="arm-mat-pair">
              <img src={SPECIALIZATION_MATERIAL_ASSETS.rubies} alt="Hồng Ngọc" />
              {crimsonRubies}
            </span>
          </button>
          <span className="arm-mythic-readout">
            Thần Thoại / Cầu Vồng{' '}
            <strong style={{ color: mythicCount > 0 ? '#f43f5e' : '#e2e8f0' }}>{mythicCount}/1</strong>
          </span>
        </div>
      </div>

      {/* Center Interactive Radial Diagram Directly Around Live PixiJS Hero */}
      <div className="arm-radial-hero-zone">
        {/* Outer Flanking Hero Cycle Arrows (only when player owns > 1 hero) */}
        {canCycleHeroes && (
          <>
            <button
              type="button"
              className="arm-cycle-arrow left"
              aria-label="Nhân vật trước"
              onClick={() => onCycleHero(-1)}
            >
              <ChevronLeft size={24} />
            </button>
            <button
              type="button"
              className="arm-cycle-arrow right"
              aria-label="Nhân vật tiếp theo"
              onClick={() => onCycleHero(1)}
            >
              <ChevronRight size={24} />
            </button>
          </>
        )}

        {/* Radial Connector Line Canvas surrounding the Live Hero */}
        <div className="arm-radial-canvas">
          <svg
            className="arm-radial-svg"
            viewBox="0 0 600 460"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            {/* Open Halo Rings framing the Live Stickman Hero */}
            <circle
              cx={HERO_RING_CENTER.x}
              cy={HERO_RING_CENTER.y}
              r={HERO_RING_CENTER.radius}
              fill="none"
              stroke={activeChar.accentHex}
              strokeOpacity="0.34"
              strokeWidth="1.4"
              strokeDasharray="6 7"
            />
            <circle
              cx={HERO_RING_CENTER.x}
              cy={HERO_RING_CENTER.y}
              r={HERO_RING_CENTER.radius + 38}
              fill="none"
              stroke="#94a3b8"
              strokeOpacity="0.14"
              strokeWidth="1"
            />

            {/* Angled Connector Lines from Hero Halo Ring to 4 Gear Slots */}
            {SLOTS_ORDER.map((slot) => {
              const pt = GEAR_NODE_COORDS[slot];
              const eqId = draftLoadout.slots[slot];
              const eqItem = eqId ? GEAR_BY_ID[eqId] : null;
              const lineColor = eqItem ? RARITY_META[eqItem.rarity].color : activeChar.accentHex;
              const angle = Math.atan2(pt.y - HERO_RING_CENTER.y, pt.x - HERO_RING_CENTER.x);
              const sx = HERO_RING_CENTER.x + Math.cos(angle) * HERO_RING_CENTER.radius;
              const sy = HERO_RING_CENTER.y + Math.sin(angle) * HERO_RING_CENTER.radius;
              const elbowX = pt.side === 'left' ? HERO_RING_CENTER.x - 122 : HERO_RING_CENTER.x + 122;
              const pathD = `M ${sx} ${sy} L ${elbowX} ${pt.y} L ${pt.x} ${pt.y}`;
              return (
                <g key={slot}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={lineColor}
                    strokeWidth={eqItem ? 2.1 : 1.4}
                    strokeOpacity={eqItem ? 0.82 : 0.42}
                    strokeDasharray={eqItem ? undefined : '5 5'}
                  />
                  <circle cx={sx} cy={sy} r={3.5} fill={lineColor} fillOpacity={0.85} />
                  <circle cx={elbowX} cy={pt.y} r={3} fill={lineColor} fillOpacity={eqItem ? 0.9 : 0.45} />
                </g>
              );
            })}

            {/* Lower Arc Connector Lines from Beneath Hero Halo to 3 Rune Slots */}
            {RUNES_ORDER.map((color) => {
              const pt = RUNE_NODE_COORDS[color];
              const eqId = draftLoadout.runes[color];
              const runeMeta = RUNE_COLOR_META[color];
              const startX =
                color === 'crimson'
                  ? HERO_RING_CENTER.x - 42
                  : color === 'amber'
                  ? HERO_RING_CENTER.x + 42
                  : HERO_RING_CENTER.x;
              const startY = HERO_RING_CENTER.y + HERO_RING_CENTER.radius - 4;
              const elbowY = 344;
              const pathD = `M ${startX} ${startY} L ${startX} ${elbowY} L ${pt.x} ${pt.y - 22}`;
              return (
                <g key={color}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={runeMeta.color}
                    strokeWidth={eqId ? 2 : 1.3}
                    strokeOpacity={eqId ? 0.85 : 0.38}
                    strokeDasharray={eqId ? undefined : '4 5'}
                  />
                  <circle cx={startX} cy={startY} r={3} fill={runeMeta.color} fillOpacity={0.8} />
                </g>
              );
            })}
          </svg>

          {/* 4 Radial Gear [+] Nodes Surrounding Hero */}
          {SLOTS_ORDER.map((slot) => {
            const pt = GEAR_NODE_COORDS[slot];
            const slotMeta = GEAR_SLOT_LABELS[slot];
            const eqId = draftLoadout.slots[slot];
            const eqItem = eqId ? GEAR_BY_ID[eqId] : null;
            const rarity = eqItem ? RARITY_META[eqItem.rarity] : null;
            const isDraftChanged = activeLoadout.slots[slot] !== draftLoadout.slots[slot];

            return (
              <div
                key={slot}
                className={`arm-node-anchor gear ${pt.side}`}
                style={{
                  left: `${(pt.x / 600) * 100}%`,
                  top: `${(pt.y / 460) * 100}%`,
                }}
              >
                <button
                  type="button"
                  className={`arm-gear-node ${eqItem ? 'equipped' : 'empty'} ${
                    isDraftChanged ? 'changed' : ''
                  } ${eqItem?.rarity === 'rainbow' ? 'rainbow-gear' : ''}`}
                  style={{
                    borderColor: rarity ? rarity.color : undefined,
                    background: rarity ? rarity.bg : undefined,
                    boxShadow: rarity ? `0 0 18px ${rarity.glow}` : undefined,
                  }}
                  title={
                    eqItem
                      ? `${eqItem.name} (${rarity?.labelVi}) — Bấm để mở kho ${slotMeta.shortVi}`
                      : `Bấm [+] để chọn ${slotMeta.labelVi}`
                  }
                  onClick={() => onOpenSlot(slot)}
                >
                  {eqItem && rarity ? (
                    <>
                      <GearGlyph icon={eqItem.icon} size={22} color={rarity.color} />
                      <span className="arm-node-item-name font-display" style={{ color: rarity.color }}>
                        {eqItem.name}
                      </span>
                    </>
                  ) : (
                    <>
                      <Plus size={22} className="arm-node-plus" />
                      <span className="arm-node-slot-label font-display">{slotMeta.shortVi}</span>
                    </>
                  )}
                </button>

                {eqItem && (
                  <button
                    type="button"
                    className="arm-node-clear"
                    aria-label={`Tháo ${slotMeta.shortVi}`}
                    title={`Tháo ${eqItem.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onClearSlot(slot);
                    }}
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            );
          })}

          {/* 3 Lower-Arc Rune [+] Nodes Beneath Hero */}
          {RUNES_ORDER.map((color) => {
            const pt = RUNE_NODE_COORDS[color];
            const meta = RUNE_COLOR_META[color];
            const eqId = draftLoadout.runes[color];
            const eqRune = eqId ? RUNE_BY_ID[eqId] : null;
            const rarity = eqRune ? RARITY_META[eqRune.rarity] : null;

            return (
              <div
                key={color}
                className="arm-node-anchor rune"
                style={{
                  left: `${(pt.x / 600) * 100}%`,
                  top: `${(pt.y / 460) * 100}%`,
                }}
              >
                <button
                  type="button"
                  className={`arm-rune-node ${eqRune ? 'equipped' : 'empty'}`}
                  style={{
                    borderColor: eqRune ? meta.color : `${meta.color}66`,
                    background: rarity ? rarity.bg : undefined,
                  }}
                  title={
                    eqRune
                      ? `${eqRune.name} — Bấm để mở kho ${meta.labelVi}`
                      : `Bấm [+] để khảm ${meta.labelVi}`
                  }
                  onClick={() => onOpenRune(color)}
                >
                  {eqRune ? (
                    <>
                      <Gem size={15} color={meta.color} />
                      <span className="arm-rune-name font-display" style={{ color: rarity?.color ?? meta.color }}>
                        {eqRune.name}
                      </span>
                    </>
                  ) : (
                    <>
                      <Plus size={15} color={meta.color} />
                      <span className="arm-rune-label font-display">Ngọc {meta.shortVi}</span>
                    </>
                  )}
                </button>

                {eqRune && (
                  <button
                    type="button"
                    className="arm-node-clear small"
                    aria-label={`Tháo Ngọc ${meta.shortVi}`}
                    title={`Tháo ${eqRune.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onClearRune(color);
                    }}
                  >
                    <X size={10} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Bar of Left Stage: Skill Preview + Apply/Reset Actions */}
      <div className="arm-stage-bottom">
        <div className="arm-stage-bottom-row">
          <div className="arm-preview-strip">
            <button
              type="button"
              className="arm-preview-btn font-display"
              onClick={() => onPreviewSkill('basic')}
            >
              {characterId === 'denrai' ? (
                <Crosshair size={13} color={activeChar.accentHex} />
              ) : characterId === 'aether' ? (
                <Sparkles size={13} color={activeChar.accentHex} />
              ) : (
                <Swords size={13} color={activeChar.accentHex} />
              )}
              Đánh
            </button>
            <button
              type="button"
              className="arm-preview-btn font-display"
              onClick={() => onPreviewSkill('skillE')}
            >
              <Zap size={13} color={activeChar.accentHex} /> Chiêu E
            </button>
            <button
              type="button"
              className="arm-preview-btn font-display"
              onClick={() => onPreviewSkill('skillQ')}
            >
              <Flame size={13} color="#fde047" /> Chiêu Q
            </button>
          </div>

          <div className="arm-stage-loadout-actions">
            <button
              type="button"
              className={`arm-apply-btn compact font-display ${hasDraftChanges ? 'ready' : ''}`}
              disabled={!hasDraftChanges}
              style={
                hasDraftChanges
                  ? {
                      background: `linear-gradient(135deg, ${activeChar.accentHex}, #ea580c)`,
                    }
                  : undefined
              }
              onClick={onApply}
            >
              <Check size={15} /> {hasDraftChanges ? 'ÁP DỤNG' : 'ĐÃ LƯU'}
            </button>
            {hasDraftChanges && (
              <button
                type="button"
                className="arm-sec-btn compact font-display"
                title="Hủy thay đổi đang thử"
                onClick={onDiscardDraft}
              >
                <RotateCcw size={13} />
              </button>
            )}
            <button
              type="button"
              className="arm-sec-btn compact font-display"
              title="Tháo toàn bộ đồ & ngọc"
              onClick={onUnequipAll}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
