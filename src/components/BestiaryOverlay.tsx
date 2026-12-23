import { useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { useGsapOverlayEntrance } from '../hooks/useGsapOverlayEntrance';
import {
  BookOpen,
  Crosshair,
  Eye,
  Flame,
  Lock,
  Shield,
  Skull,
  Sparkles,
  Star,
  Swords,
  X,
} from 'lucide-react';
import {
  BESTIARY_LIST,
  BestiaryCategory,
  BestiaryEntry,
  BestiaryProgressData,
} from '../game/features/bestiaryCatalog';

interface BestiaryOverlayProps {
  progress: BestiaryProgressData;
  onClose: () => void;
}

type FilterMode = 'all' | BestiaryCategory;

function EnemySilhouetteSvg({
  id,
  accent,
  locked,
  size = 64,
}: {
  id: BestiaryEntry['id'];
  accent: string;
  locked: boolean;
  size?: number;
}) {
  const stroke = locked ? '#334155' : accent;
  const fill = locked ? '#0f172a' : '#090d1a';
  const glow = locked ? 'none' : `drop-shadow(0 0 8px ${accent}88)`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      style={{ filter: glow, flexShrink: 0 }}
      aria-hidden="true"
    >
      {/* Subtle ground ring */}
      <ellipse
        cx="40"
        cy="71"
        rx="22"
        ry="4.5"
        fill={locked ? 'rgba(51,65,85,0.22)' : `${accent}26`}
      />

      {locked ? (
        /* Generic mysterious shrouded stickman silhouette so even boss silhouette isn't spoiled */
        <g stroke={stroke} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="40" cy="21" r="8" fill={fill} />
          <path d="M40 29 L40 50" />
          <path d="M40 35 L27 44 M40 35 L53 44" />
          <path d="M40 50 L31 68 M40 50 L49 68" />
          <path d="M26 24 Q40 10 54 24" strokeDasharray="3 3" strokeWidth="1.6" opacity="0.65" />
        </g>
      ) : (
        <g stroke={stroke} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          {/* Core stickman body */}
          <circle cx="40" cy="22" r="7.2" fill={fill} />
          <path d="M40 29.5 L40 49" />
          <path d="M40 35 L29 44 M40 35 L51 43" />
          <path d="M40 49 L32 67 M40 49 L48 67" />

          {/* Bespoke silhouette gear per enemy/boss */}
          {id === 'striker' && (
            <>
              <path d="M51 43 L68 23" strokeWidth="3" />
              <path d="M35 20 L44 20" stroke="#ffe4e6" strokeWidth="1.6" />
              <path d="M33 27 L21 31" strokeWidth="1.8" opacity="0.85" />
            </>
          )}
          {id === 'shield' && (
            <>
              <path d="M22 30 L32 30 L32 54 L27 59 L22 54 Z" fill={`${accent}28`} strokeWidth="2.4" />
              <path d="M51 43 L65 34" strokeWidth="2.6" />
              <path d="M34 19 L46 19" stroke="#e0f2fe" strokeWidth="2" />
            </>
          )}
          {id === 'ranger' && (
            <>
              <path d="M54 16 L54 64" strokeWidth="2.2" />
              <polygon points="54,10 59,16 54,22 49,16" fill={`${accent}55`} />
              <path d="M31 32 L40 28 L49 32" strokeWidth="2" opacity="0.85" />
            </>
          )}
          {id === 'assassin' && (
            <>
              <path d="M29 44 L17 51 M51 43 L64 49" strokeWidth="2.5" />
              <path d="M31 20 Q40 9 49 20" fill={`${accent}26`} />
              <path d="M33 26 L18 22 M33 29 L19 29" strokeWidth="1.6" opacity="0.75" />
            </>
          )}
          {id === 'berserker' && (
            <>
              <path d="M34 16 L28 9 M46 16 L52 9" strokeWidth="2.6" />
              <path d="M51 42 L70 18 L64 13 L48 37 Z" fill={`${accent}35`} strokeWidth="2.2" />
              <path d="M31 34 L49 34" strokeWidth="3.4" />
            </>
          )}
          {id === 'cryomancer' && (
            <>
              <path d="M55 12 L55 66" strokeWidth="2.2" />
              <path d="M55 12 L64 20 L55 27 Z" fill={`${accent}45`} />
              <polygon points="22,23 25,29 22,35 19,29" fill={`${accent}55`} strokeWidth="1.5" />
              <polygon points="64,42 67,47 64,52 61,47" fill={`${accent}55`} strokeWidth="1.5" />
            </>
          )}
          {id === 'chrono_warden' && (
            <>
              <ellipse cx="40" cy="34" rx="22" ry="8" strokeWidth="1.7" transform="rotate(-18 40 34)" opacity="0.85" />
              <ellipse cx="40" cy="34" rx="22" ry="8" strokeWidth="1.5" transform="rotate(24 40 34)" opacity="0.65" />
              <circle cx="24" cy="45" r="3.2" fill={accent} />
              <circle cx="56" cy="44" r="3.2" fill={accent} />
            </>
          )}
          {id === 'necro_summoner' && (
            <>
              <path d="M55 18 L55 62" strokeWidth="2.2" />
              <path d="M55 18 L63 23" strokeWidth="1.8" />
              <rect x="60" y="24" width="6" height="9" rx="2" fill={`${accent}55`} strokeWidth="1.6" />
              <circle cx="21" cy="24" r="3" fill={accent} opacity="0.8" />
              <circle cx="25" cy="40" r="2.2" fill={accent} opacity="0.7" />
            </>
          )}
          {id === 'slag_guard' && (
            <>
              <path d="M28 31 H52 L48 47 H32 Z" fill={`${accent}42`} strokeWidth="2.4" />
              <path d="M34 21 H46 M51 43 L62 48" strokeWidth="2.6" />
              <path d="M56 42 L69 44 L70 53 L55 51 Z" fill={`${accent}55`} strokeWidth="2" />
            </>
          )}
          {id === 'void_archer' && (
            <>
              <path d="M31 24 L36 11 L48 21 Z" fill={`${accent}40`} strokeWidth="2" />
              <path d="M53 24 Q75 40 53 56 L46 40 Z" strokeWidth="2.1" />
              <path d="M46 40 H70" stroke="#f5eaff" strokeWidth="1.5" />
            </>
          )}
          {id === 'armor_breaker' && (
            <>
              <path d="M51 43 L68 18" strokeWidth="3" />
              <path d="M55 15 L72 11 L69 27 L58 24 Z" fill={`${accent}48`} strokeWidth="2" />
              <path d="M27 32 L22 21 L36 30 M53 32 L58 21 L44 30" strokeWidth="2.2" />
            </>
          )}
          {id === 'pressure_sniper' && (
            <>
              <path d="M44 38 L74 34" strokeWidth="2.8" />
              <path d="M52 27 L58 36 L52 45" strokeWidth="2" />
              <circle cx="43" cy="21" r="2.6" fill="#fef08a" stroke="none" />
              <line x1="68" y1="35" x2="78" y2="33" stroke="#ef4444" strokeWidth="1.6" strokeDasharray="2 2" />
            </>
          )}
          {id === 'frost_hunter' && (
            <>
              <path d="M48 48 L69 14" strokeWidth="2.4" />
              <polygon points="72,9 63,16 68,21" fill={`${accent}66`} strokeWidth="1.6" />
              <polygon points="22,26 26,31 22,36 18,31" fill={`${accent}55`} strokeWidth="1.4" />
            </>
          )}
          {id === 'trap_setter' && (
            <>
              <path d="M51 43 Q67 34 61 19" strokeWidth="2.5" />
              <ellipse cx="40" cy="68" rx="17" ry="4" stroke={accent} strokeWidth="2" strokeDasharray="4 2" />
              <circle cx="29" cy="48" r="4" fill={`${accent}44`} strokeWidth="1.8" />
            </>
          )}
          {id === 'mutant_cocoon' && (
            <>
              <polygon points="40,18 58,31 54,53 40,60 26,53 22,31" fill={`${accent}28`} strokeWidth="2.2" />
              <path d="M35 28 L44 40 L37 51" stroke="#fae8ff" strokeWidth="1.8" />
              <path d="M55 34 L70 22 M54 44 L69 49" strokeWidth="2.1" opacity="0.85" />
            </>
          )}
          {id === 'boss_kurogane' && (
            <>
              <path d="M33 17 L24 8 M47 17 L56 8 M40 15 L40 7" strokeWidth="2.6" />
              <path d="M29 33 L51 33" strokeWidth="4" />
              <path d="M52 42 L73 14" strokeWidth="3.4" />
              <circle cx="40" cy="35" r="3" fill="#fef08a" stroke="none" />
            </>
          )}
          {id === 'boss_vexa' && (
            <>
              <circle cx="40" cy="18" r="14" strokeWidth="1.6" strokeDasharray="5 3" opacity="0.85" />
              <path d="M56 14 L56 66" strokeWidth="2.3" />
              <path d="M56 14 Q70 16 66 30" strokeWidth="2.6" />
              <path d="M28 36 L20 62 M52 36 L58 60" strokeWidth="1.5" opacity="0.55" />
            </>
          )}
          {id === 'boss_raiden' && (
            <>
              <circle cx="40" cy="30" r="19" strokeWidth="1.5" opacity="0.65" />
              <circle cx="23" cy="22" r="2.8" fill={accent} />
              <circle cx="57" cy="22" r="2.8" fill={accent} />
              <circle cx="40" cy="11" r="2.8" fill="#fef08a" />
              <path d="M27 45 L14 34 M53 43 L67 31" strokeWidth="2.6" />
            </>
          )}
          {id === 'boss_ignis' && (
            <>
              <path d="M33 16 L27 8 M47 16 L53 8" strokeWidth="2.8" />
              <rect x="35" y="34" width="10" height="10" rx="2" fill="#f9731655" stroke="#fde047" strokeWidth="1.8" />
              <path d="M52 42 L64 24" strokeWidth="3" />
              <rect x="57" y="13" width="16" height="11" rx="2" fill={`${accent}55`} strokeWidth="2.4" />
            </>
          )}
          {id === 'boss_eclipse' && (
            <>
              <circle cx="40" cy="26" r="18" stroke="#facc15" strokeWidth="1.9" />
              <circle cx="40" cy="26" r="12" stroke="#c084fc" strokeWidth="1.5" strokeDasharray="4 3" />
              <path d="M28 44 L12 24 M52 44 L68 24" strokeWidth="2.8" />
              <polygon points="40,5 43,10 40,14 37,10" fill="#fde047" stroke="none" />
            </>
          )}
        </g>
      )}
    </svg>
  );
}

export function BestiaryOverlay({ progress, onClose }: BestiaryOverlayProps) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<FilterMode>('all');
  const shellRef = useRef<HTMLDivElement>(null);
  useGsapOverlayEntrance(shellRef, true);
  const [selectedId, setSelectedId] = useState<BestiaryEntry['id']>(() => {
    const firstUnlocked = BESTIARY_LIST.find((e) => Boolean(progress[e.id]));
    return firstUnlocked ? firstUnlocked.id : BESTIARY_LIST[0].id;
  });

  const discoveredCount = useMemo(
    () => BESTIARY_LIST.filter((e) => Boolean(progress[e.id])).length,
    [progress]
  );

  const filteredEntries = useMemo(() => {
    if (filter === 'all') return BESTIARY_LIST;
    return BESTIARY_LIST.filter((e) => e.category === filter);
  }, [filter]);

  const activeEntry = useMemo(
    () => BESTIARY_LIST.find((e) => e.id === selectedId) ?? BESTIARY_LIST[0],
    [selectedId]
  );

  const activeRecord = progress[activeEntry.id];
  const isUnlocked = Boolean(activeRecord);
  const discoveryPct = Math.round((discoveredCount / BESTIARY_LIST.length) * 100);

  return (
    <div className="bestiary-backdrop" role="dialog" aria-modal="true" aria-label="Sổ Tay Kẻ Địch">
      <div className="bestiary-shell" ref={shellRef}>
        {/* Top Header */}
        <header className="bestiary-header">
          <div className="bestiary-title-group">
            <div className="bestiary-icon-box">
              <BookOpen size={20} color="#facc15" />
            </div>
            <div>
              <h2 className="bestiary-title font-display">{t('bestiary.title')}</h2>
              <p className="bestiary-sub">
                Tự mở khóa hồ sơ sau lần chạm trán thực chiến đầu tiên
              </p>
            </div>
          </div>

          <div className="bestiary-header-right">
            <div className="bestiary-progress-box">
              <div className="bestiary-progress-meta font-display">
                <span>KHÁM PHÁ</span>
                <strong>
                  {discoveredCount}/{BESTIARY_LIST.length} ({discoveryPct}%)
                </strong>
              </div>
              <div className="bestiary-progress-track">
                <div className="bestiary-progress-fill" style={{ width: `${discoveryPct}%` }} />
              </div>
            </div>

            <button
              type="button"
              className="bestiary-close-btn font-display"
              onClick={onClose}
              aria-label={t('common.close')}
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Category Tabs */}
        <nav className="bestiary-tabs" aria-label="Bộ lọc phân loại kẻ địch">
          {(
            [
              { id: 'all', label: `Tất Cả (${BESTIARY_LIST.length})` },
              {
                id: 'common',
                label: `Quái Thường (${BESTIARY_LIST.filter((e) => e.category === 'common').length})`,
              },
              {
                id: 'advanced',
                label: `Tinh Nhuệ (${BESTIARY_LIST.filter((e) => e.category === 'advanced').length})`,
              },
              {
                id: 'boss',
                label: `Boss (${BESTIARY_LIST.filter((e) => e.category === 'boss').length})`,
              },
            ] as { id: FilterMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`bestiary-tab font-display ${filter === tab.id ? 'active' : ''}`}
              onClick={() => {
                setFilter(tab.id);
                const list =
                  tab.id === 'all'
                    ? BESTIARY_LIST
                    : BESTIARY_LIST.filter((e) => e.category === tab.id);
                if (list.length > 0 && !list.some((e) => e.id === selectedId)) {
                  setSelectedId(list[0].id);
                }
              }}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Main 2-Column Body */}
        <div className="bestiary-body">
          {/* Left Roster Grid */}
          <section className="bestiary-grid" aria-label="Danh sách kẻ địch">
            {filteredEntries.map((entry) => {
              const rec = progress[entry.id];
              const unlocked = Boolean(rec);
              const isSelected = entry.id === activeEntry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  className={`bestiary-card ${isSelected ? 'selected' : ''} ${
                    unlocked ? 'unlocked' : 'locked'
                  }`}
                  style={
                    isSelected
                      ? {
                          borderColor: unlocked ? entry.accentHex : '#64748b',
                          boxShadow: unlocked
                            ? `0 0 22px ${entry.accentHex}30`
                            : '0 0 16px rgba(100, 116, 139, 0.25)',
                        }
                      : undefined
                  }
                  onClick={() => setSelectedId(entry.id)}
                >
                  <div className="bestiary-card-top font-display">
                    <span className="bestiary-code">{entry.code}</span>
                    {unlocked ? (
                      <span className="bestiary-stars" title={`Độ nguy hiểm ${entry.threatStars}/5`}>
                        {Array.from({ length: entry.threatStars }).map((_, idx) => (
                          <Star key={idx} size={10} fill="#facc15" color="#facc15" />
                        ))}
                      </span>
                    ) : (
                      <Lock size={12} color="#64748b" />
                    )}
                  </div>

                  <div className="bestiary-card-art">
                    <EnemySilhouetteSvg
                      id={entry.id}
                      accent={entry.accentHex}
                      locked={!unlocked}
                      size={58}
                    />
                  </div>

                  <div className="bestiary-card-name font-display" style={{ color: unlocked ? entry.accentHex : '#64748b' }}>
                    {unlocked ? entry.titleVi : '???'}
                  </div>
                  <div className="bestiary-card-meta">
                    {unlocked ? (
                      <>
                        {entry.categoryLabelVi} · Hạ {rec?.kills ?? 0}
                      </>
                    ) : (
                      'Chưa chạm trán'
                    )}
                  </div>
                </button>
              );
            })}
          </section>

          {/* Right Dossier Detail Panel */}
          <aside className="bestiary-detail">
            {!isUnlocked ? (
              <div className="bestiary-locked-panel">
                <div className="bestiary-locked-emblem">
                  <Lock size={34} color="#94a3b8" />
                </div>
                <div className="bestiary-locked-code font-display">
                  {activeEntry.code} · {activeEntry.categoryLabelVi.toUpperCase()}
                </div>
                <h3 className="bestiary-locked-title font-display">CHƯA CHẠM TRÁN</h3>
                <p className="bestiary-locked-desc">
                  Hồ sơ tự mở khóa ngay lần đầu chạm trán trong trận thực tế.
                </p>

                <div className="bestiary-hint-box">
                  <div className="bestiary-hint-label font-display">
                    <Crosshair size={13} color="#facc15" /> KHU VỰC XUẤT HIỆN
                  </div>
                  <div className="bestiary-hint-value">{activeEntry.firstSeenHint}</div>
                </div>

                <div className="bestiary-locked-note">
                  Phòng Tập không mở khóa Sổ Tay.
                </div>
              </div>
            ) : (
              <div className="bestiary-dossier">
                {/* Heroic Banner */}
                <div
                  className="bestiary-dossier-head"
                  style={{
                    background: `radial-gradient(circle at 18% 50%, ${activeEntry.accentHex}2a, rgba(15, 23, 42, 0.85) 68%)`,
                    borderColor: `${activeEntry.accentHex}55`,
                  }}
                >
                  <div className="bestiary-dossier-art">
                    <EnemySilhouetteSvg
                      id={activeEntry.id}
                      accent={activeEntry.accentHex}
                      locked={false}
                      size={88}
                    />
                  </div>
                  <div className="bestiary-dossier-ident">
                    <div className="bestiary-dossier-kicker font-display">
                      <span>{activeEntry.code}</span>
                      <span>·</span>
                      <span>{activeEntry.categoryLabelVi}</span>
                      <span>·</span>
                      <span className="bestiary-inline-stars">
                        {Array.from({ length: activeEntry.threatStars }).map((_, idx) => (
                          <Star key={idx} size={11} fill="#facc15" color="#facc15" />
                        ))}
                      </span>
                    </div>
                    <h3
                      className="bestiary-dossier-title font-display"
                      style={{ color: activeEntry.accentHex }}
                    >
                      {activeEntry.name}
                    </h3>
                    <div className="bestiary-dossier-vi">{activeEntry.titleVi}</div>
                    <div className="bestiary-dossier-meta-line">
                      <span>Vũ khí: {activeEntry.weaponLabel}</span>
                      <span>·</span>
                      <span>Xuất hiện: {activeEntry.firstSeenHint}</span>
                    </div>
                    <div className="bestiary-record-line font-display">
                      <span>
                        <Eye size={12} /> Chạm trán: <strong>{activeRecord?.encounters ?? 1}</strong>
                      </span>
                      <span>·</span>
                      <span>
                        <Skull size={12} /> Hạ gục: <strong>{activeRecord?.kills ?? 0}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Base Stats Table (tabular-nums) */}
                <div className="bestiary-section">
                  <div className="bestiary-section-title font-display">
                    <Shield size={13} color="#38bdf8" /> CHỈ SỐ GỐC
                  </div>
                  <div className="bestiary-stats-grid font-display">
                    <div className="bestiary-stat-cell">
                      <span>HP</span>
                      <strong style={{ color: '#4ade80' }}>{activeEntry.baseStats.hp}</strong>
                    </div>
                    <div className="bestiary-stat-cell">
                      <span>ATK</span>
                      <strong style={{ color: '#fb923c' }}>{activeEntry.baseStats.atk}</strong>
                    </div>
                    <div className="bestiary-stat-cell">
                      <span>GIÁP</span>
                      <strong style={{ color: '#93c5fd' }}>{activeEntry.baseStats.armor}</strong>
                    </div>
                    <div className="bestiary-stat-cell">
                      <span>GIÁP PHÉP</span>
                      <strong style={{ color: '#c4b5fd' }}>{activeEntry.baseStats.magicArmor}</strong>
                    </div>
                    <div className="bestiary-stat-cell">
                      <span>TỐC CHẠY</span>
                      <strong>{activeEntry.baseStats.speed}</strong>
                    </div>
                    <div className="bestiary-stat-cell">
                      <span>NÉ AI</span>
                      <strong style={{ color: '#67e8f9' }}>{activeEntry.baseStats.dodgePct}%</strong>
                    </div>
                    <div className="bestiary-stat-cell">
                      <span>ĐỠ ĐÒN</span>
                      <strong style={{ color: '#cbd5e1' }}>{activeEntry.baseStats.blockPct}%</strong>
                    </div>
                    <div className="bestiary-stat-cell">
                      <span>GUARD</span>
                      <strong style={{ color: '#fde047' }}>{activeEntry.baseStats.guardHp}</strong>
                    </div>
                  </div>
                </div>

                {/* Skills & Mechanics */}
                <div className="bestiary-section">
                  <div className="bestiary-section-title font-display">
                    <Swords size={13} color="#fb7185" /> KỸ NĂNG
                  </div>
                  <div className="bestiary-skills-list">
                    {activeEntry.skills.map((skill, idx) => (
                      <div
                        key={idx}
                        className={`bestiary-skill-row ${skill.tag === 'Phase 2' ? 'phase2' : ''}`}
                      >
                        <div className="bestiary-skill-head font-display">
                          <span className="bestiary-skill-name">
                            {skill.tag === 'Phase 2' && <Flame size={12} color="#f97316" />}
                            {skill.name}
                          </span>
                          <span className="bestiary-skill-type">{skill.tag}</span>
                        </div>
                        <p className="bestiary-skill-desc">{skill.description}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Counterplay & Lore */}
                <div className="bestiary-two-col">
                  <div className="bestiary-note-card counter">
                    <div className="bestiary-section-title font-display">
                      <Crosshair size={13} color="#4ade80" /> KHẮC CHẾ
                    </div>
                    <p>{activeEntry.counterTip}</p>
                  </div>

                  <div className="bestiary-note-card lore">
                    <div className="bestiary-section-title font-display">
                      <Sparkles size={13} color="#facc15" /> TIỂU SỬ
                    </div>
                    <p>{activeEntry.lore}</p>
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
