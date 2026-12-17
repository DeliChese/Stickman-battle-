import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Crown,
  Flame,
  Hash,
  Layers,
  Lock,
  MoveHorizontal,
  Play,
  Skull,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { ARENA_THEMES, ArenaThemeMeta } from '../game/arena';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import {
  CAMPAIGN_MAP_ORDER,
  STAGES_PER_MAP,
  getCampaignStageDefinition,
  getCampaignStagesForMap,
  getPreviousMapId,
  isCampaignMapUnlocked,
  isCampaignStageUnlocked,
} from '../game/features/campaignMode';
import { parseTerrainSeedInput } from '../game/features/terrainGenerator';
import { ArenaThemeId, GameMode, HudSnapshot } from '../game/types';

interface CampaignMapPageProps {
  hud: HudSnapshot;
  onBack: () => void;
  onSelectArena: (theme: ArenaThemeId) => void;
  onStartCampaignStage: (mapId: ArenaThemeId, stage: number, customSeed?: number) => void;
  onStartArenaMode: (mode: Extract<GameMode, 'survival' | 'boss_rush'>, mapId: ArenaThemeId) => void;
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

export function CampaignMapPage({
  hud,
  onBack,
  onSelectArena,
  onStartCampaignStage,
  onStartArenaMode,
}: CampaignMapPageProps) {
  const [selectedMapId, setSelectedMapId] = useState<ArenaThemeId>(() => {
    if (isCampaignMapUnlocked(hud.campaignProgress, hud.campaignMapId)) {
      return hud.campaignMapId;
    }
    if (isCampaignMapUnlocked(hud.campaignProgress, hud.arenaTheme)) {
      return hud.arenaTheme;
    }
    return 'crimson_moon';
  });

  const [playTab, setPlayTab] = useState<MapPlayTab>('campaign');

  const selectedArena: ArenaThemeMeta = useMemo(
    () => ARENA_THEMES.find((t) => t.id === selectedMapId) ?? ARENA_THEMES[0],
    [selectedMapId]
  );

  const mapUnlocked = isCampaignMapUnlocked(hud.campaignProgress, selectedMapId);
  const highestCleared = hud.campaignProgress.clearedStages[selectedMapId] ?? 0;

  const [selectedStage, setSelectedStage] = useState<number>(() =>
    Math.min(STAGES_PER_MAP, Math.max(1, highestCleared + 1))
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
  const selectedStageCleared = highestCleared >= selectedStage;
  const totalClearedStages = CAMPAIGN_MAP_ORDER.reduce(
    (sum, id) => sum + (hud.campaignProgress.clearedStages[id] ?? 0),
    0
  );
  const unlockedMapCount = CAMPAIGN_MAP_ORDER.filter((id) =>
    isCampaignMapUnlocked(hud.campaignProgress, id)
  ).length;

  const stageRows = [stages.slice(0, 5), stages.slice(5, 10), stages.slice(10, 15)];
  const parsedCustomSeed = useMemo(() => parseTerrainSeedInput(customSeedInput), [customSeedInput]);

  return (
    <div className="cmp-fullscreen" role="main" aria-label="Bản Đồ Chiến Dịch Toàn Màn Hình">
      {/* Full-bleed Map Backdrop Artwork + High-Contrast Scrim */}
      <div
        className="cmp-backdrop"
        style={{
          backgroundImage: selectedArena.imageUrl
            ? `url(${selectedArena.imageUrl})`
            : undefined,
          backgroundColor: '#070914',
        }}
      />
      <div
        className="cmp-backdrop-scrim"
        style={{
          background: `radial-gradient(ellipse at 65% 22%, ${selectedArena.accentHex}2a 0%, rgba(7, 9, 20, 0.84) 55%, rgba(6, 8, 18, 0.98) 100%)`,
        }}
      />

      {/* Fullscreen Page Content Grid */}
      <div className="cmp-layout">
        {/* Top Bar */}
        <header className="cmp-topbar">
          <div className="cmp-topbar-left">
            <button type="button" className="cmp-back-btn font-display" onClick={onBack}>
              <ArrowLeft size={16} /> Chế Độ Đấu
            </button>
            <div className="cmp-title-group">
              <h1 className="cmp-page-title font-display">BẢN ĐỒ CHIẾN DỊCH</h1>
              <div className="cmp-page-meta font-display">
                <span>
                  <strong style={{ color: activeChar.accentHex }}>{activeChar.name}</strong>
                </span>
                <span>·</span>
                <span>
                  <strong>{unlockedMapCount}/5 Map</strong>
                </span>
                <span>·</span>
                <span>
                  <strong>{totalClearedStages}/{CAMPAIGN_MAP_ORDER.length * STAGES_PER_MAP} Stage</strong>
                </span>
                <span>·</span>
                <span style={{ color: '#fde047' }}>✦ {hud.souls}</span>
              </div>
            </div>
          </div>

          {/* Segmented Play Mode Tabs for Selected Map */}
          <div className="cmp-mode-tabs font-display" role="tablist" aria-label="Chế độ chơi theo bản đồ">
            <button
              type="button"
              role="tab"
              aria-selected={playTab === 'campaign'}
              className={`cmp-tab-btn ${playTab === 'campaign' ? 'active' : ''}`}
              onClick={() => setPlayTab('campaign')}
            >
              <Trophy size={14} /> {STAGES_PER_MAP} Stage
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={playTab === 'survival'}
              className={`cmp-tab-btn ${playTab === 'survival' ? 'active' : ''}`}
              onClick={() => setPlayTab('survival')}
            >
              <Flame size={14} /> Survival Waves
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={playTab === 'boss_rush'}
              className={`cmp-tab-btn boss ${playTab === 'boss_rush' ? 'active' : ''}`}
              onClick={() => setPlayTab('boss_rush')}
            >
              <Crown size={14} /> Boss Rush
            </button>
          </div>
        </header>

        {/* Main 2-Region Body: Left 5-Map Spine + Right Full Map & 10-Stage Board */}
        <div className="cmp-body">
          {/* Left Rail: 5 Unlockable Maps */}
          <aside className="cmp-map-rail" aria-label="Danh sách 5 bản đồ">
            {CAMPAIGN_MAP_ORDER.map((mapId, index) => {
              const arena = ARENA_THEMES.find((t) => t.id === mapId)!;
              const unlocked = isCampaignMapUnlocked(hud.campaignProgress, mapId);
              const cleared = hud.campaignProgress.clearedStages[mapId] ?? 0;
              const completed = cleared >= STAGES_PER_MAP;
              const selected = mapId === selectedMapId;
              const reqPrevId = getPreviousMapId(mapId);
              const reqPrevArena = reqPrevId ? ARENA_THEMES.find((t) => t.id === reqPrevId) : null;

              return (
                <button
                  key={mapId}
                  type="button"
                  className={`cmp-map-item ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`}
                  style={{
                    borderColor: selected ? arena.accentHex : undefined,
                  }}
                  onClick={() => setSelectedMapId(mapId)}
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
                        : `Khóa · Vượt Stage ${STAGES_PER_MAP} ${reqPrevArena?.name ?? 'Map trước'}`}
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
          </aside>

          {/* Right Main Canvas: Map Details + Interactive Terrain + 10-Stage Selector */}
          <section className="cmp-detail-panel">
            {/* Map Hero Header */}
            <div className="cmp-map-hero">
              <div>
                <div className="cmp-map-kicker font-display" style={{ color: selectedArena.accentHex }}>
                  {selectedArena.difficultyLabel} · {selectedArena.subtitle}
                </div>
                <h2 className="cmp-hero-name font-display">{selectedArena.name}</h2>
              </div>

              {!mapUnlocked && (
                <div className="cmp-lock-banner font-display">
                  <Lock size={16} />
                  <span>
                    VƯỢT S{STAGES_PER_MAP} {prevArena ? prevArena.name.toUpperCase() : 'MAP TRƯỚC'} ĐỂ MỞ
                  </span>
                </div>
              )}
            </div>

            {/* 3 Signature Interactive Terrain Cards */}
            <div className="cmp-terrain-grid">
              <div className="cmp-terrain-card">
                <div className="cmp-terrain-head font-display">
                  <ArrowUpRight size={15} color={selectedArena.accentHex} /> BỆ BẬT NHẢY
                </div>
                <p>{selectedArena.jumpPadSummary}</p>
              </div>
              <div className="cmp-terrain-card">
                <div className="cmp-terrain-head font-display">
                  <MoveHorizontal size={15} color="#38bdf8" /> BỆ DI CHUYỂN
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

            {/* Mode Content: 10-Stage Campaign Board OR Survival/Boss Rush Quick Info */}
            {playTab === 'campaign' ? (
              <div className="cmp-stage-section">
                <div className="cmp-stage-section-head font-display">
                  <span>STAGE 1 → {STAGES_PER_MAP}</span>
                  <span className="cmp-stage-legend">
                    <span className="cmp-leg-item">
                      <Check size={12} color="#4ade80" /> {highestCleared}/{STAGES_PER_MAP}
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
                        const cleared = highestCleared >= st.stage;
                        const active = st.stage === selectedStage;
                        const bestRank =
                          hud.campaignProgress.bestStyleByStage[`${selectedMapId}:${st.stage}`];

                        return (
                          <div key={st.stage} className="cmp-node-wrap">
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
                        STAGE {activeStageDef.stage}/{STAGES_PER_MAP} · {activeStageDef.title}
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
                        Lần đầu: <strong style={{ color: '#fde047' }}>+{activeStageDef.firstClearSouls}✦</strong>
                      </span>
                      <span>·</span>
                      <span>
                        Đánh lại: <strong>+{activeStageDef.repeatSouls}✦</strong>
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
                          <Play size={18} fill="currentColor" /> VÀO STAGE {activeStageDef.stage}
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
                      : 'Chống vô tận đợt địch, tích Style SSS, Kết Liễu [X] và chọn Cổ Vật sau mỗi đợt.'}
                  </p>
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
          </section>
        </div>
      </div>
    </div>
  );
}
