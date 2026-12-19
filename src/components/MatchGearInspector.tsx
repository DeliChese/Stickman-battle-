import { useEffect, useRef, useState } from 'react';
import { Gem, Shield, Swords, X } from 'lucide-react';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { GEAR_BY_ID, RUNE_BY_ID } from '../game/features/gearCatalog';
import { computeHeroStatsWithLoadout } from '../game/features/gearEngine';
import {
  GEAR_SLOT_LABELS,
  GearItemDefinition,
  GearSlotType,
  HeroLoadout,
  OpponentGearSnapshot,
  RARITY_META,
  RUNE_COLOR_META,
  RuneDefinition,
  RuneSlotColor,
} from '../game/features/gearTypes';
import { CharacterId } from '../game/types';
import { GearGlyph } from './GearIcon';

const GEAR_SLOTS: GearSlotType[] = ['weapon', 'armor', 'mobility', 'core'];
const RUNE_COLORS: RuneSlotColor[] = ['crimson', 'azure', 'amber'];

type SelectedTooltip =
  | { key: string; kind: 'gear'; item: GearItemDefinition; ownerLabel: string }
  | { key: string; kind: 'rune'; rune: RuneDefinition; ownerLabel: string }
  | null;

interface HudGearStripProps {
  ownerLabel: string;
  gearIds: (string | null)[];
  runeIds?: (string | null)[];
  align?: 'left' | 'center';
}

/**
 * Compact clickable gear + rune bar displayed directly under Player HP bar OR Opponent/Boss HP bar.
 * Clicking any icon opens a crisp non-blocking tooltip card; click again or click outside to dismiss.
 */
export function HudGearStrip({
  ownerLabel,
  gearIds,
  runeIds = [],
  align = 'left',
}: HudGearStripProps) {
  const [selected, setSelected] = useState<SelectedTooltip>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!selected) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setSelected(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [selected]);

  const hasAny = gearIds.some(Boolean) || runeIds.some(Boolean);
  if (!hasAny) return null;

  return (
    <div
      ref={wrapRef}
      className="hud-gear-strip-wrap"
      style={{ alignItems: align === 'center' ? 'center' : 'flex-start' }}
    >
      <div className="hud-gear-strip">
        {gearIds.map((id, idx) => {
          const item = id ? GEAR_BY_ID[id] : null;
          const slot = GEAR_SLOTS[idx];
          if (!item) {
            return (
              <div
                key={`empty-${slot}-${idx}`}
                className="hud-gear-icon empty"
                title={`${GEAR_SLOT_LABELS[slot]?.shortVi ?? 'Slot'}: Trống`}
              >
                —
              </div>
            );
          }
          const rarity = RARITY_META[item.rarity];
          const key = `g-${idx}-${item.id}`;
          const active = selected?.key === key;
          return (
            <button
              key={key}
              type="button"
              className={`hud-gear-icon ${active ? 'selected' : ''} ${
                item.rarity === 'rainbow' ? 'rainbow-gear' : item.rarity === 'mythic' ? 'mythic-glow' : ''
              }`}
              style={{
                borderColor: rarity.color,
                background: rarity.bg,
                boxShadow: active ? `0 0 14px ${rarity.color}` : `0 0 8px ${rarity.glow}`,
              }}
              title={`${item.name} (${rarity.labelVi}) — Bấm để xem chi tiết`}
              onClick={(e) => {
                e.stopPropagation();
                setSelected((prev) =>
                  prev?.key === key ? null : { key, kind: 'gear', item, ownerLabel }
                );
              }}
            >
              <GearGlyph icon={item.icon} size={14} color={rarity.color} />
              {item.group === 'tradeoff' && <span className="hud-tradeoff-dot" title="Đồ Trade-off" />}
            </button>
          );
        })}

        {runeIds.length > 0 && (
          <div className="hud-rune-dots">
            {runeIds.map((rid, idx) => {
              const rune = rid ? RUNE_BY_ID[rid] : null;
              const color = RUNE_COLORS[idx] ?? 'crimson';
              if (!rune) {
                return (
                  <div
                    key={`rempty-${color}-${idx}`}
                    className="hud-rune-dot empty"
                    style={{ borderColor: `${RUNE_COLOR_META[color].color}44` }}
                  />
                );
              }
              const rarity = RARITY_META[rune.rarity];
              const key = `r-${idx}-${rune.id}`;
              const active = selected?.key === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`hud-rune-dot ${active ? 'selected' : ''}`}
                  style={{
                    borderColor: rarity.color,
                    background: RUNE_COLOR_META[rune.color].color,
                    boxShadow: `0 0 8px ${rarity.glow}`,
                  }}
                  title={`${rune.name} (${rarity.labelVi}) — Bấm để xem chi tiết`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected((prev) =>
                      prev?.key === key ? null : { key, kind: 'rune', rune, ownerLabel }
                    );
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Crisp Click Tooltip Popover */}
      {selected && (
        <div
          className="hud-gear-tooltip"
          style={{
            borderColor:
              RARITY_META[selected.kind === 'gear' ? selected.item.rarity : selected.rune.rarity].color,
            left: align === 'center' ? '50%' : 0,
            transform: align === 'center' ? 'translateX(-50%)' : undefined,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {selected.kind === 'gear' ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <GearGlyph
                    icon={selected.item.icon}
                    size={15}
                    color={RARITY_META[selected.item.rarity].color}
                  />
                  <span
                    className="font-display"
                    style={{
                      fontWeight: 700,
                      fontSize: 13,
                      color: RARITY_META[selected.item.rarity].color,
                    }}
                  >
                    {selected.item.name}
                  </span>
                </div>
                <button className="armory3-mini-x" onClick={() => setSelected(null)}>
                  <X size={10} />
                </button>
              </div>
              <div
                className="font-display"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 10,
                  color: '#94a3b8',
                  marginTop: 3,
                }}
              >
                <span>
                  {selected.ownerLabel} • {RARITY_META[selected.item.rarity].labelVi} •{' '}
                  {GEAR_SLOT_LABELS[selected.item.slot].shortVi}
                </span>
                <span className={`armory3-group-badge ${selected.item.group}`}>
                  {selected.item.group === 'tradeoff' ? 'TRADE-OFF' : 'BẢO ĐẢM'}
                </span>
              </div>
              <div className="shop-stat-lines" style={{ marginTop: 6 }}>
                {selected.item.statLines.map((l, i) => (
                  <div key={i} className={l.negative ? 'neg' : 'pos'}>
                    {l.text}
                  </div>
                ))}
              </div>
              {selected.item.passiveDesc && (
                <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 5, borderTop: '1px solid rgba(148,163,184,0.18)', paddingTop: 4 }}>
                  <strong style={{ color: '#fde047' }}>{selected.item.passiveTitle}:</strong>{' '}
                  {selected.item.passiveDesc}
                </div>
              )}
            </>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Gem size={14} color={RUNE_COLOR_META[selected.rune.color].color} />
                  <span
                    className="font-display"
                    style={{
                      fontWeight: 700,
                      fontSize: 13,
                      color: RARITY_META[selected.rune.rarity].color,
                    }}
                  >
                    {selected.rune.name}
                  </span>
                </div>
                <button className="armory3-mini-x" onClick={() => setSelected(null)}>
                  <X size={10} />
                </button>
              </div>
              <div className="font-display" style={{ fontSize: 10, color: '#94a3b8', marginTop: 3 }}>
                {selected.ownerLabel} • {RARITY_META[selected.rune.rarity].labelVi} • Ngọc{' '}
                {RUNE_COLOR_META[selected.rune.color].shortVi}
              </div>
              <div className="shop-stat-lines" style={{ marginTop: 6 }}>
                {selected.rune.statLines.map((l, i) => (
                  <div key={i} className={l.negative ? 'neg' : 'pos'}>
                    {l.text}
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 4 }}>
                {selected.rune.shortDesc}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

interface MatchGearCompareModalProps {
  characterId: CharacterId;
  playerLoadout: HeroLoadout;
  playerLevel?: number;
  opponentGear: OpponentGearSnapshot | null;
  onClose: () => void;
}

/**
 * MOBA-style compact Tab comparison scoreboard (Player vs Duel AI / Boss).
 */
export function MatchGearCompareModal({
  characterId,
  playerLoadout,
  playerLevel,
  opponentGear,
  onClose,
}: MatchGearCompareModalProps) {
  const playerChar = CHARACTER_DEFINITIONS[characterId];
  const playerStats = computeHeroStatsWithLoadout(characterId, playerLoadout, playerLevel);

  const renderGearList = (ids: (string | null)[]) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {ids.map((id, idx) => {
        const slot = GEAR_SLOTS[idx];
        const item = id ? GEAR_BY_ID[id] : null;
        if (!item) {
          return (
            <div key={`e-${slot}-${idx}`} className="moba-item-row empty">
              <span className="font-display" style={{ fontSize: 11, color: '#64748b' }}>
                {GEAR_SLOT_LABELS[slot]?.shortVi}: Trống
              </span>
            </div>
          );
        }
        const rarity = RARITY_META[item.rarity];
        return (
          <div
            key={`${item.id}-${idx}`}
            className={`moba-item-row ${item.rarity === 'rainbow' ? 'rainbow-gear' : ''}`}
            style={{ borderColor: `${rarity.color}88`, background: rarity.bg }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <GearGlyph icon={item.icon} size={15} color={rarity.color} />
                <span className="font-display" style={{ fontSize: 12.5, fontWeight: 700, color: rarity.color }}>
                  {item.name}
                </span>
              </div>
              <span className={`armory3-group-badge font-display ${item.group}`}>
                {rarity.labelVi} • {item.group === 'tradeoff' ? 'Trade-off' : 'Bảo đảm'}
              </span>
            </div>
            <div className="moba-item-stats">
              {item.statLines.map((l, i) => (
                <span key={i} className={l.negative ? 'neg' : 'pos'}>
                  {l.text}
                </span>
              ))}
            </div>
            {item.passiveDesc && (
              <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 2 }}>
                <strong style={{ color: '#fde047' }}>{item.passiveTitle}:</strong> {item.passiveDesc}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderRuneList = (ids: (string | null)[]) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, marginTop: 8 }}>
      {ids.map((id, idx) => {
        const color = RUNE_COLORS[idx] ?? 'crimson';
        const rune = id ? RUNE_BY_ID[id] : null;
        if (!rune) {
          return (
            <div key={`re-${color}-${idx}`} className="moba-rune-pill empty font-display">
              {RUNE_COLOR_META[color].shortVi}: Trống
            </div>
          );
        }
        const rarity = RARITY_META[rune.rarity];
        return (
          <div
            key={`${rune.id}-${idx}`}
            className="moba-rune-pill"
            style={{ borderColor: `${rarity.color}88`, background: rarity.bg }}
          >
            <div className="font-display" style={{ fontSize: 10.5, fontWeight: 700, color: rarity.color }}>
              {rune.name}
            </div>
            <div style={{ fontSize: 9.5, color: '#cbd5e1', marginTop: 2 }}>
              {rune.statLines.map((l) => l.text).join(' • ')}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="moba-overlay" onClick={onClose}>
      <div className="moba-modal" onClick={(e) => e.stopPropagation()}>
        <div className="armory-header" style={{ marginBottom: 12 }}>
          <div className="armory-title font-display" style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Swords size={18} color="#fde047" /> SOI ĐỒ TRONG TRẬN [TAB]
          </div>
          <button className="util-btn active" onClick={onClose}>
            <X size={13} /> Đóng [Tab]
          </button>
        </div>

        <div className={`moba-compare-grid ${opponentGear ? 'two-col' : 'one-col'}`}>
          {/* Player Column */}
          <div className="moba-side" style={{ borderColor: `${playerChar.accentHex}66` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div>
                <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: playerChar.accentHex }}>
                  BẠN — {playerChar.name}
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>
                  HP {playerStats.maxHp} • ATK {playerStats.effectiveAtk} • DEF {playerStats.armor}/{playerStats.magicArmor} • CRIT {Math.round(playerStats.critRate * 100)}% ({Math.round(playerStats.critDamage * 100)}%) • CDR {Math.round(playerStats.cdrPct * 100)}%
                </div>
              </div>
              <Shield size={16} color={playerChar.accentHex} />
            </div>

            {renderGearList(GEAR_SLOTS.map((s) => playerLoadout.slots[s]))}
            {renderRuneList(RUNE_COLORS.map((c) => playerLoadout.runes[c]))}
          </div>

          {/* Opponent Column (Duel AI / Boss) */}
          {opponentGear && (
            <div className="moba-side" style={{ borderColor: 'rgba(244, 63, 94, 0.55)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div>
                  <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#fb7185' }}>
                    ĐỐI THỦ — {opponentGear.name}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>
                    {opponentGear.subtitle ?? 'Bộ trang bị đối thủ'}
                  </div>
                </div>
                <Swords size={16} color="#fb7185" />
              </div>

              {renderGearList(opponentGear.gearIds)}
              {opponentGear.runeIds.length > 0 && renderRuneList(opponentGear.runeIds)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
