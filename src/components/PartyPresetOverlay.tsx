import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import {
  ArrowLeftRight,
  Check,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import './partyPresetOverlay.css';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../game/classes';
import { isHeroOwned } from '../game/features/heroTierSystem';
import { CIRCUIT_MAX_POINTS, type HeroCircuitState } from '../game/features/heroCircuitGrid';
import type { HeroLoadout } from '../game/features/gearTypes';
import {
  type SoloPartyPresetSlot,
  computeHeroTotalCombatPower,
  computeTeamCombatPower,
  createDefaultPartyPresets,
} from '../game/features/partyPresets';
import type { CharacterId, HeroRole } from '../game/types';
import { TierBadge } from './TierBadge';
import { publicUrl } from '../utils/publicUrl';
import { useHeroPortraits } from '../hooks/useHeroPortraits';
import type { LiveAllyStance } from '../game/heroes/supportTeamBus';

const LIVE_PORTRAIT_IDS: readonly CharacterId[] = [
  'moutte', 'kohano', 'enader', 'takiiro', 'centone', 'boeshoko',
  'pilera', 'mscapetank', 'lortencha',
];

interface PartyPresetOverlayProps {
  characterId: CharacterId;
  partyReserve: CharacterId | null;
  partyPresets: SoloPartyPresetSlot[];
  activePartyPresetIndex: number;
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroCircuits: Partial<Record<CharacterId, HeroCircuitState>>;
  onSelectPreset: (index: number) => void;
  onUpdatePreset: (index: number, patch: Partial<SoloPartyPresetSlot> & { swap?: boolean }) => void;
  onSetLiveAllyStance?: (stance: LiveAllyStance) => void;
  onEquipHero: (heroId: CharacterId) => void;
  onClose: () => void;
}

const ROLE_FILTERS: Array<{ id: 'all' | HeroRole; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'support', label: 'Trợ Thủ' },
  { id: 'fighter', label: 'Đấu Sĩ' },
  { id: 'assassin', label: 'Sát Thủ' },
  { id: 'marksman', label: 'Xạ Thủ' },
  { id: 'mage', label: 'Pháp Sư' },
  { id: 'summoner', label: 'Triệu Hồi' },
  { id: 'hybrid', label: 'Đa Dụng' },
];

export function PartyPresetOverlay({
  characterId,
  partyReserve,
  partyPresets,
  activePartyPresetIndex,
  heroLoadouts,
  heroLevels,
  heroCopies,
  heroCircuits,
  onSelectPreset,
  onUpdatePreset,
  onSetLiveAllyStance,
  onEquipHero,
  onClose,
}: PartyPresetOverlayProps) {
  const { t } = useI18n();
  const livePortraits = useHeroPortraits(LIVE_PORTRAIT_IDS);
  const heroPortraitSrc = (id: CharacterId) =>
    livePortraits.get(id) ?? publicUrl(`assets/pvp-portraits/${id}.png`);
  const safePresets = useMemo(
    () =>
      partyPresets.length >= 4
        ? partyPresets
        : createDefaultPartyPresets(characterId, partyReserve),
    [partyPresets, characterId, partyReserve]
  );

  const [selectedPresetIdx, setSelectedPresetIdx] = useState(
    Math.max(0, Math.min(safePresets.length - 1, activePartyPresetIndex))
  );
  const [editingSlot, setEditingSlot] = useState<1 | 2>(partyReserve ? 1 : 2);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | HeroRole>('all');
  const [allyStance, setAllyStance] = useState<LiveAllyStance>('follow');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const currentPreset = safePresets[selectedPresetIdx] ?? safePresets[0];
  const isCurrentActive = selectedPresetIdx === activePartyPresetIndex;

  const teamPower = useMemo(
    () =>
      computeTeamCombatPower(
        currentPreset.leader,
        currentPreset.reserve,
        heroLoadouts,
        heroLevels,
        heroCircuits
      ),
    [currentPreset.leader, currentPreset.reserve, heroLoadouts, heroLevels, heroCircuits]
  );

  const presetSummaries = useMemo(
    () =>
      safePresets.map((slot) =>
        computeTeamCombatPower(
          slot.leader,
          slot.reserve,
          heroLoadouts,
          heroLevels,
          heroCircuits
        )
      ),
    [safePresets, heroLoadouts, heroLevels, heroCircuits]
  );

  const ownedRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHARACTER_LIST.filter((c) => c.playable && isHeroOwned(c.id, heroLevels, heroCopies, c.tier))
      .filter((c) => {
        if (roleFilter !== 'all' && c.role !== roleFilter && !c.secondaryRoles?.includes(roleFilter)) {
          return false;
        }
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.roleLabelVi.toLowerCase().includes(q) ||
          c.tier.toLowerCase().includes(q)
        );
      })
      .map((def) => ({
        def,
        power: computeHeroTotalCombatPower(
          def.id,
          heroLoadouts[def.id] ?? null,
          heroLevels[def.id] ?? 1,
          heroCircuits[def.id] ?? null
        ),
      }))
      .sort((a, b) => b.power.totalPower - a.power.totalPower);
  }, [heroLevels, heroCopies, heroLoadouts, heroCircuits, roleFilter, search]);

  const leaderDef = CHARACTER_DEFINITIONS[currentPreset.leader];
  const reserveDef = currentPreset.reserve ? CHARACTER_DEFINITIONS[currentPreset.reserve] : null;
  const leaderSharePct =
    teamPower.reserve && teamPower.totalPower > 0
      ? Math.round((teamPower.leader.totalPower / teamPower.totalPower) * 100)
      : 100;

  const handlePickHero = (heroId: CharacterId) => {
    if (editingSlot === 1) {
      onUpdatePreset(selectedPresetIdx, { leader: heroId });
    } else {
      onUpdatePreset(selectedPresetIdx, { reserve: heroId });
    }
  };

  return (
    <div
      className="ppo-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Thiết Lập Đội Hình 2 Tướng"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ppo-shell">
        <header className="ppo-header">
          <div className="ppo-header-left">
            <div className="ppo-title-icon">
              <Users size={19} />
            </div>
            <div>
              <h2 className="font-display">{t('party.title')}</h2>
              <p>Quản lý 4 bộ đội hình chơi đơn · Tính tổng sức mạnh thực chiến (Tướng + Đồ &amp; Ngọc + Chuyên Môn)</p>
            </div>
          </div>
          <button type="button" className="ppo-close" aria-label={t('common.close')} onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="ppo-body">
          {/* LEFT: 4 PRESET SLOTS */}
          <aside className="ppo-presets-col">
            <div className="ppo-col-label">4 Bộ Đội Hình</div>
            {safePresets.map((slot, idx) => {
              const summary = presetSummaries[idx];
              const isSelected = idx === selectedPresetIdx;
              const isActive = idx === activePartyPresetIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`ppo-preset-card ${isSelected ? 'is-selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedPresetIdx(idx)}
                >
                  <div className="ppo-preset-top">
                    <span className="ppo-preset-name">{slot.name}</span>
                    {isActive && <span className="ppo-active-badge">ĐANG DÙNG</span>}
                  </div>
                  <div className="ppo-preset-avatars">
                    <img
                      className="ppo-mini-avatar"
                      src={heroPortraitSrc(slot.leader)}
                      alt={CHARACTER_DEFINITIONS[slot.leader]?.name ?? slot.leader}
                    />
                    {slot.reserve ? (
                      <img
                        className="ppo-mini-avatar"
                        src={heroPortraitSrc(slot.reserve)}
                        alt={CHARACTER_DEFINITIONS[slot.reserve]?.name ?? slot.reserve}
                      />
                    ) : (
                      <div className="ppo-mini-avatar empty">+</div>
                    )}
                    <div className="ppo-preset-power">
                      <small>TỔNG LC</small>
                      <strong>{summary.totalPower.toLocaleString('en-US')}</strong>
                    </div>
                  </div>
                </button>
              );
            })}
            <div className="ppo-presets-tip">
              Tướng ô <strong>[2]</strong> sẽ <strong>trực tiếp ra sân sát cánh cùng bạn</strong> bằng <strong>AI Bậc Thầy (Master)</strong> (biết né đòn đỏ, phản đòn vàng và buff Trợ Thủ). Bấm <strong>1 / 2</strong> để hoán đổi điều khiển bất cứ lúc nào!
            </div>
            {onSetLiveAllyStance && (
              <div style={{ marginTop: 8 }}>
                <div className="ppo-col-label" style={{ marginBottom: 6 }}>Lối Chơi AI Đồng Đội</div>
                <div style={{ display: 'flex', gap: 5 }}>
                  {(
                    [
                      ['follow', 'Theo Chủ Lực'],
                      ['peel', 'Bảo Vệ'],
                      ['aggressive', 'Đột Kích'],
                    ] as const
                  ).map(([st, label]) => (
                    <button
                      key={st}
                      type="button"
                      className={`ppo-role-chip ${allyStance === st ? 'is-active' : ''}`}
                      style={{ flex: 1 }}
                      onClick={() => {
                        setAllyStance(st);
                        onSetLiveAllyStance(st);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* CENTER: POWER BANNER + 2 HERO CARDS */}
          <main className="ppo-stage-col">
            <section className="ppo-power-banner">
              <div className="ppo-power-banner-row">
                <div>
                  <div className="ppo-total-label">
                    <Sparkles size={13} />
                    <span>TỔNG SỨC MẠNH ĐỘI HÌNH</span>
                  </div>
                  <div className="ppo-total-value">
                    <strong className="font-display">
                      {teamPower.totalPower.toLocaleString('en-US')}
                    </strong>
                    <span
                      className="ppo-rank-pill"
                      style={{ color: teamPower.powerRankHex }}
                    >
                      HẠNG {teamPower.powerRankLabel}
                    </span>
                  </div>
                </div>
                <div className="ppo-name-field">
                  <label htmlFor="ppo-preset-name-input">Tên bộ preset</label>
                  <input
                    id="ppo-preset-name-input"
                    className="ppo-name-input"
                    maxLength={24}
                    value={currentPreset.name}
                    onChange={(e) => onUpdatePreset(selectedPresetIdx, { name: e.target.value })}
                  />
                </div>
              </div>

              <div className="ppo-split-bar" aria-label="Tỷ lệ đóng góp sức mạnh">
                <div
                  className="ppo-split-seg"
                  style={{ width: `${leaderSharePct}%`, background: leaderDef.accentHex }}
                />
                {teamPower.reserve && reserveDef && (
                  <div
                    className="ppo-split-seg"
                    style={{ width: `${100 - leaderSharePct}%`, background: reserveDef.accentHex }}
                  />
                )}
              </div>

              <div className="ppo-synergy-row">
                <div className="ppo-tags">
                  {teamPower.synergyTags.map((tag) => (
                    <span key={tag} className="ppo-tag">
                      {tag}
                    </span>
                  ))}
                </div>
                <span className="ppo-contrib-text">
                  [1] {leaderDef.name}: <b>{leaderSharePct}%</b>
                  {teamPower.reserve && reserveDef
                    ? ` · [2] ${reserveDef.name}: ${100 - leaderSharePct}%`
                    : ' · Chưa có dự bị'}
                </span>
              </div>
            </section>

            <section className="ppo-slots-grid">
              {/* SLOT 1: LEADER */}
              <div
                className={`ppo-hero-card ${editingSlot === 1 ? 'is-target' : ''}`}
                onClick={() => setEditingSlot(1)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setEditingSlot(1)}
              >
                <div className="ppo-slot-head">
                  <span className="ppo-slot-kbd">
                    <kbd>1</kbd> RA SÂN TRƯỚC
                  </span>
                  {editingSlot === 1 && <span className="ppo-slot-editing">ĐANG CHỌN</span>}
                </div>

                <div
                  className="ppo-portrait-wrap"
                  style={{ backgroundImage: `url(${heroPortraitSrc(leaderDef.id)})` }}
                >
                  <div className="ppo-hero-name-row">
                    <strong className="font-display">{leaderDef.name}</strong>
                    <TierBadge tier={leaderDef.tier} size="sm" />
                  </div>
                  <div className="ppo-hero-meta">
                    Lv.{teamPower.leader.level} · {leaderDef.roleLabelVi} · {teamPower.leader.gearCount}/4 đồ ·{' '}
                    {teamPower.leader.runeCount}/3 ngọc · {teamPower.leader.circuitPoints}/{CIRCUIT_MAX_POINTS}đ
                  </div>
                </div>

                <div className="ppo-power-box">
                  <span>Sức mạnh tướng</span>
                  <strong className="font-display">
                    {teamPower.leader.totalPower.toLocaleString('en-US')}
                  </strong>
                </div>

                <div className="ppo-breakdown">
                  <div className="ppo-bd-item">
                    <small>Tướng</small>
                    <b>{teamPower.leader.basePower}</b>
                  </div>
                  <div className="ppo-bd-item">
                    <small>Đồ &amp; Ngọc</small>
                    <b>+{teamPower.leader.gearPower}</b>
                  </div>
                  <div className="ppo-bd-item">
                    <small>Chuyên môn</small>
                    <b>+{teamPower.leader.circuitPower}</b>
                  </div>
                </div>

                <div className="ppo-stat-strip">
                  <div><small>HP</small><strong>{teamPower.leader.hp}</strong></div>
                  <div><small>ATK</small><strong>{teamPower.leader.atk}</strong></div>
                  <div><small>CRIT</small><strong>{teamPower.leader.critPct}%</strong></div>
                  <div><small>Tốc</small><strong>{teamPower.leader.speedPct}%</strong></div>
                </div>

                <div className="ppo-card-actions">
                  <button
                    type="button"
                    className="ppo-btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEquipHero(leaderDef.id);
                    }}
                  >
                    <Wrench size={13} /> Trang bị tướng này
                  </button>
                </div>
              </div>

              {/* SWAP 1 <-> 2 */}
              <button
                type="button"
                className="ppo-swap-btn"
                title="Hoán đổi tướng ra sân [1] và dự bị [2]"
                disabled={!currentPreset.reserve}
                onClick={() => onUpdatePreset(selectedPresetIdx, { swap: true })}
              >
                <ArrowLeftRight size={18} />
              </button>

              {/* SLOT 2: RESERVE */}
              <div
                className={`ppo-hero-card ${editingSlot === 2 ? 'is-target' : ''}`}
                onClick={() => setEditingSlot(2)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setEditingSlot(2)}
              >
                <div className="ppo-slot-head">
                  <span className="ppo-slot-kbd">
                    <kbd>2</kbd> TƯỚNG DỰ BỊ
                  </span>
                  {editingSlot === 2 && <span className="ppo-slot-editing">ĐANG CHỌN</span>}
                </div>

                {reserveDef && teamPower.reserve ? (
                  <>
                    <div
                      className="ppo-portrait-wrap"
                      style={{ backgroundImage: `url(${heroPortraitSrc(reserveDef.id)})` }}
                    >
                      <div className="ppo-hero-name-row">
                        <strong className="font-display">{reserveDef.name}</strong>
                        <TierBadge tier={reserveDef.tier} size="sm" />
                      </div>
                      <div className="ppo-hero-meta">
                        Lv.{teamPower.reserve.level} · {reserveDef.roleLabelVi} · {teamPower.reserve.gearCount}/4 đồ ·{' '}
                        {teamPower.reserve.runeCount}/3 ngọc · {teamPower.reserve.circuitPoints}/{CIRCUIT_MAX_POINTS}đ
                      </div>
                    </div>

                    <div className="ppo-power-box">
                      <span>Sức mạnh tướng</span>
                      <strong className="font-display">
                        {teamPower.reserve.totalPower.toLocaleString('en-US')}
                      </strong>
                    </div>

                    <div className="ppo-breakdown">
                      <div className="ppo-bd-item">
                        <small>Tướng</small>
                        <b>{teamPower.reserve.basePower}</b>
                      </div>
                      <div className="ppo-bd-item">
                        <small>Đồ &amp; Ngọc</small>
                        <b>+{teamPower.reserve.gearPower}</b>
                      </div>
                      <div className="ppo-bd-item">
                        <small>Chuyên môn</small>
                        <b>+{teamPower.reserve.circuitPower}</b>
                      </div>
                    </div>

                    <div className="ppo-stat-strip">
                      <div><small>HP</small><strong>{teamPower.reserve.hp}</strong></div>
                      <div><small>ATK</small><strong>{teamPower.reserve.atk}</strong></div>
                      <div><small>CRIT</small><strong>{teamPower.reserve.critPct}%</strong></div>
                      <div><small>Tốc</small><strong>{teamPower.reserve.speedPct}%</strong></div>
                    </div>

                    <div className="ppo-card-actions">
                      <button
                        type="button"
                        className="ppo-btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEquipHero(reserveDef.id);
                        }}
                      >
                        <Wrench size={13} /> Trang bị
                      </button>
                      <button
                        type="button"
                        className="ppo-btn-sm danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdatePreset(selectedPresetIdx, { reserve: null });
                        }}
                      >
                        <Trash2 size={13} /> Gỡ dự bị
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="ppo-empty-reserve">
                    <UserPlus size={30} />
                    <strong>Chưa có tướng dự bị</strong>
                    <small>Chọn một tướng đã sở hữu ở danh sách bên phải để ghép đôi và cộng dồn sức mạnh.</small>
                  </div>
                )}
              </div>
            </section>
          </main>

          {/* RIGHT: OWNED HERO PICKER */}
          <aside className="ppo-picker-col">
            <div className="ppo-col-label">
              Chọn cho ô [{editingSlot}] ({editingSlot === 1 ? 'Ra sân' : 'Dự bị'})
            </div>
            <div className="ppo-search-wrap">
              <Search size={14} />
              <input
                type="text"
                className="ppo-search-input"
                placeholder="Tìm tên, vai trò, hạng..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="ppo-role-chips">
              {ROLE_FILTERS.map((rf) => (
                <button
                  key={rf.id}
                  type="button"
                  className={`ppo-role-chip ${roleFilter === rf.id ? 'is-active' : ''}`}
                  onClick={() => setRoleFilter(rf.id)}
                >
                  {rf.label}
                </button>
              ))}
            </div>

            <div className="ppo-roster-list">
              {ownedRoster.map(({ def, power }) => {
                const inSlotLabel =
                  def.id === currentPreset.leader
                    ? 'Ô 1'
                    : def.id === currentPreset.reserve
                    ? 'Ô 2'
                    : null;
                return (
                  <button
                    key={def.id}
                    type="button"
                    className={`ppo-roster-item ${inSlotLabel ? 'in-slot' : ''}`}
                    onClick={() => handlePickHero(def.id)}
                  >
                    <img src={heroPortraitSrc(def.id)} alt={def.name} />
                    <div className="ppo-roster-info">
                      <div className="ppo-roster-name">
                        <span>{def.name}</span>
                        <TierBadge tier={def.tier} size="sm" />
                      </div>
                      <div className="ppo-roster-sub">
                        Lv.{power.level} · {def.roleLabelVi}
                      </div>
                    </div>
                    <div className="ppo-roster-pwr">
                      <strong>{power.totalPower.toLocaleString('en-US')}</strong>
                      {inSlotLabel && <span>{inSlotLabel}</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>

        <footer className="ppo-footer">
          <div className="ppo-footer-note">
            Đang xem: <strong>{currentPreset.name}</strong> · Tổng lực chiến:{' '}
            <strong style={{ color: '#fde68a' }}>{teamPower.totalPower.toLocaleString('en-US')}</strong>
          </div>
          <div className="ppo-footer-actions">
            <button type="button" className="ppo-btn-ghost" onClick={onClose}>
              Đóng
            </button>
            <button
              type="button"
              className="ppo-btn-primary font-display"
              onClick={() => {
                if (!isCurrentActive) onSelectPreset(selectedPresetIdx);
                onClose();
              }}
            >
              <Check size={15} /> {isCurrentActive ? 'XONG' : 'ÁP DỤNG ĐỘI HÌNH'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
