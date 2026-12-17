import { useRef, useState } from 'react';
import { useGsapOverlayEntrance } from '../hooks/useGsapOverlayEntrance';
import {
  ArrowLeft,
  Compass,
  Dumbbell,
  Map,
  Play,
  Shuffle,
  Swords,
  Wifi,
} from 'lucide-react';
import { ARENA_THEMES } from '../game/arena';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../game/classes';
import { CAMPAIGN_MAP_ORDER, STAGES_PER_MAP, isCampaignMapUnlocked } from '../game/features/campaignMode';
import { ArenaThemeId, CharacterId, GameMode, HudSnapshot } from '../game/types';

export type LobbyRoute = 'home' | 'battle_modes' | 'map_select';

interface BattleHubOverlayProps {
  hud: HudSnapshot;
  onNavigate: (next: LobbyRoute) => void;
  onSelectDuelOpponent: (id: CharacterId) => void;
  onRandomizeDuelOpponent: () => void;
  onLaunchMode: (mode: GameMode, arenaTheme?: ArenaThemeId) => void;
  onOpenPvpModal: () => void;
}

export function BattleHubOverlay({
  hud,
  onNavigate,
  onSelectDuelOpponent,
  onRandomizeDuelOpponent,
  onLaunchMode,
  onOpenPvpModal,
}: BattleHubOverlayProps) {
  const [duelPickerOpen, setDuelPickerOpen] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  useGsapOverlayEntrance(frameRef, true);

  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const activeArena = ARENA_THEMES.find((t) => t.id === hud.arenaTheme) ?? ARENA_THEMES[0];
  const duelOpponent = CHARACTER_DEFINITIONS[hud.duelOpponentId];

  const unlockedMapsCount = CAMPAIGN_MAP_ORDER.filter((id) =>
    isCampaignMapUnlocked(hud.campaignProgress, id)
  ).length;
  const totalClearedStages = CAMPAIGN_MAP_ORDER.reduce(
    (sum, id) => sum + (hud.campaignProgress.clearedStages[id] ?? 0),
    0
  );

  return (
    <div className="bh-overlay" role="dialog" aria-label="Chọn Chế Độ Chiến Đấu">
      <div className="bh-frame" ref={frameRef}>
        <header className="bh-header">
          <div className="bh-header-left">
            <button
              type="button"
              className="bh-back-btn font-display"
              onClick={() => onNavigate('home')}
            >
              <ArrowLeft size={16} /> Về Sảnh
            </button>
            <div>
              <h2 className="bh-title font-display">CHẾ ĐỘ CHIẾN ĐẤU</h2>
              <p className="bh-subtitle">
                <strong style={{ color: activeChar.accentHex }}>{activeChar.name}</strong> · {activeChar.roleLabelVi}{' '}
                · Wave {hud.bestWave} · Chương {hud.bestExpeditionAct} · Hạng {hud.highestStyleRank}
              </p>
            </div>
          </div>
        </header>

        <div className="bh-modes-layout">
          {/* Primary Spotlight: 5-Map × 10-Stage Fullscreen Campaign Map Router */}
          <button
            type="button"
            className="bh-mode-card map-feature"
            onClick={() => onNavigate('map_select')}
          >
            <div className="bh-mode-head">
              <div className="bh-mode-icon amber">
                <Map size={22} />
              </div>
              <div className="bh-mode-kicker font-display">
                5 MAP × 10 STAGE ({unlockedMapsCount}/5)
              </div>
            </div>
            <h3 className="bh-mode-title font-display">CHIẾN DỊCH &amp; BẢN ĐỒ</h3>
            <p className="bh-mode-desc">
              Chinh phục 5 đấu trường đa tầng, hạ Boss mở Map mới · Kèm Survival &amp; Boss Rush.
            </p>
            <div className="bh-mode-meta font-display">
              <span>
                {totalClearedStages}/{CAMPAIGN_MAP_ORDER.length * STAGES_PER_MAP} Stage
              </span>
              <span className="bh-mode-go">MỞ BẢN ĐỒ →</span>
            </div>
          </button>

          {/* Secondary Spotlight: Roguelike 3-Act Expedition */}
          <button
            type="button"
            className="bh-mode-card hero-feature"
            onClick={() => onLaunchMode('expedition')}
          >
            <div className="bh-mode-head">
              <div className="bh-mode-icon crimson">
                <Compass size={22} />
              </div>
              <div className="bh-mode-kicker font-display">ROGUELIKE 3 CHƯƠNG · HARDCORE</div>
            </div>
            <h3 className="bh-mode-title font-display">HÀNH TRÌNH ĐỘT KÍCH</h3>
            <p className="bh-mode-desc">
              Chọn nhánh 3 Chương × 5 Tầng, Biến Cố &amp; Ấn Nguyền · Hạ Hắc Đế Nhật Thực.
            </p>
            <div className="bh-mode-meta font-display">
              <span>Style SSS &amp; Kết Liễu [X]</span>
              <span className="bh-mode-go">BẮT ĐẦU →</span>
            </div>
          </button>

          {/* Compact Secondary Modes Row */}
          <div className="bh-mode-card duel-card">
            <div className="bh-mode-head">
              <div className="bh-mode-icon sky">
                <Swords size={20} />
              </div>
              <div className="bh-mode-kicker font-display">BO3 · VS AI</div>
            </div>
            <h3 className="bh-mode-title font-display">1v1 HERO DUEL</h3>
            <p className="bh-mode-desc">
              Đấu 1v1 với AI 17 tướng · Đối thủ:{' '}
              <strong style={{ color: duelOpponent.accentHex }}>{duelOpponent.name}</strong>
            </p>
            <div className="bh-duel-actions">
              <button
                type="button"
                className="bh-sub-btn font-display"
                onClick={() => setDuelPickerOpen((prev) => !prev)}
              >
                {duelPickerOpen ? 'Ẩn Chọn Tướng' : 'Đổi Đối Thủ'}
              </button>
              <button
                type="button"
                className="bh-sub-btn primary font-display"
                onClick={() => onLaunchMode('duel')}
              >
                <Play size={14} fill="currentColor" /> Đấu 1v1
              </button>
            </div>
          </div>

          <button
            type="button"
            className="bh-mode-card"
            onClick={() => {
              onNavigate('home');
              onOpenPvpModal();
            }}
          >
            <div className="bh-mode-head">
              <div className="bh-mode-icon cyan">
                <Wifi size={20} />
              </div>
              <div className="bh-mode-kicker font-display">PHÒNG ID · LAN / 2 TAB</div>
            </div>
            <h3 className="bh-mode-title font-display">PVP LOCAL REALTIME</h3>
            <p className="bh-mode-desc">
              Tạo phòng mã ID, chọn ẩn 1v1 thời gian thực qua LAN hoặc 2 tab.
            </p>
            <div className="bh-mode-meta font-display">
              <span>Realtime 60Hz</span>
              <span className="bh-mode-go">MỞ PHÒNG →</span>
            </div>
          </button>

          <button
            type="button"
            className="bh-mode-card"
            onClick={() => onLaunchMode('training')}
          >
            <div className="bh-mode-head">
              <div className="bh-mode-icon emerald">
                <Dumbbell size={20} />
              </div>
              <div className="bh-mode-kicker font-display">FREE COMBO LAB</div>
            </div>
            <h3 className="bh-mode-title font-display">PHÒNG TẬP LUYỆN</h3>
            <p className="bh-mode-desc">
              Tập combo, bệ bật, vật thể nổ &amp; Kết Liễu [X] với Hình Nhân bất tử.
            </p>
            <div className="bh-mode-meta font-display">
              <span>{activeArena.name}</span>
              <span className="bh-mode-go">VÀO TẬP →</span>
            </div>
          </button>
        </div>

        {/* Inline Compact Duel Opponent Picker (only shown when toggled) */}
        {duelPickerOpen && (
          <div className="bh-duel-drawer">
            <div className="bh-duel-drawer-head font-display">
              <span>CHỌN ĐỐI THỦ 1v1 AI ({CHARACTER_LIST.length} TƯỚNG)</span>
              <div className="bh-duel-drawer-tools">
                <button
                  type="button"
                  className="bh-mini-tool font-display"
                  onClick={() => onSelectDuelOpponent(hud.characterId)}
                >
                  Đấu Gương
                </button>
                <button
                  type="button"
                  className="bh-mini-tool font-display"
                  onClick={onRandomizeDuelOpponent}
                >
                  <Shuffle size={12} /> Ngẫu Nhiên
                </button>
              </div>
            </div>
            <div className="bh-duel-grid">
              {CHARACTER_LIST.map((ch) => {
                const selected = hud.duelOpponentId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    className={`bh-duel-chip font-display ${selected ? 'selected' : ''}`}
                    style={{
                      borderColor: selected ? ch.accentHex : undefined,
                      color: selected ? ch.accentHex : undefined,
                    }}
                    onClick={() => onSelectDuelOpponent(ch.id)}
                  >
                    {ch.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
