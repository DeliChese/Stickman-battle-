import { useRef } from 'react';
import { useGsapOverlayEntrance } from '../hooks/useGsapOverlayEntrance';
import {
  ArrowLeft,
  Compass,
  Dumbbell,
  Map,
  Wifi,
} from 'lucide-react';
import { ARENA_THEMES } from '../game/arena';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { getCampaignStageCounts, getCampaignMapCounts } from '../game/features/campaignMode';
import { ArenaThemeId, GameMode, HudSnapshot } from '../game/types';

export type LobbyRoute = 'home' | 'battle_modes' | 'map_select';

interface BattleHubOverlayProps {
  hud: HudSnapshot;
  onNavigate: (next: LobbyRoute) => void;
  onLaunchMode: (mode: GameMode, arenaTheme?: ArenaThemeId) => void;
  onOpenPvpModal: () => void;
}

export function BattleHubOverlay({
  hud,
  onNavigate,
  onLaunchMode,
  onOpenPvpModal,
}: BattleHubOverlayProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  useGsapOverlayEntrance(frameRef, true);

  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const reserveChar = hud.partyReserve ? CHARACTER_DEFINITIONS[hud.partyReserve] : null;
  const activeArena = ARENA_THEMES.find((t) => t.id === hud.arenaTheme) ?? ARENA_THEMES[0];

  const maps = getCampaignMapCounts(hud.campaignProgress, hud.expansionProgress);
  const stages = getCampaignStageCounts(hud.campaignProgress, hud.expansionProgress, hud.selectedDifficultyMode);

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
              <h2 className="bh-title font-display">CHỌN CHẾ ĐỘ</h2>
              <p className="bh-subtitle">
                <strong style={{ color: activeChar.accentHex }}>{activeChar.name}</strong>
                {reserveChar ? (
                  <>
                    {' '}+ <strong style={{ color: reserveChar.accentHex }}>{reserveChar.name}</strong>
                  </>
                ) : null}
                {' '}· {activeChar.roleLabelVi}{' '}
                · Đợt {hud.bestWave} · Chương {hud.bestExpeditionAct} · Hạng {hud.highestStyleRank}
              </p>
            </div>
          </div>
        </header>

        <div className="bh-modes-layout">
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
                {maps.total} BẢN ĐỒ · ĐÃ MỞ {maps.unlocked}/{maps.total}
              </div>
            </div>
            <h3 className="bh-mode-title font-display">Chiến Dịch</h3>
            <p className="bh-mode-desc">
              Hạ Boss để mở vùng đất mới. Có cả Sinh Tồn và Boss Rush.
            </p>
            <div className="bh-mode-meta font-display">
              <span>
                {stages.cleared}/{stages.total} Ải · {hud.selectedDifficultyMode === 'HARDCORE' ? 'Hardcore' : 'Thường'}
              </span>
              <span className="bh-mode-go">MỞ BẢN ĐỒ →</span>
            </div>
          </button>

          {/* Secondary Spotlight: Roguelike 3-Act × 10-Floor Expedition */}
          <button
            type="button"
            className="bh-mode-card hero-feature"
            onClick={() => onLaunchMode('expedition')}
          >
            <div className="bh-mode-head">
              <div className="bh-mode-icon crimson">
                <Compass size={22} />
              </div>
              <div className="bh-mode-kicker font-display">3 CHƯƠNG × 10 TẦNG</div>
            </div>
            <h3 className="bh-mode-title font-display">Đột Kích</h3>
            <p className="bh-mode-desc">
              Chọn lối đi, vượt Biến Cố và Ấn Nguyền để gặp Boss mỗi Chương.
            </p>
            <div className="bh-mode-meta font-display">
              <span>Kết Liễu [X]</span>
              <span className="bh-mode-go">BẮT ĐẦU →</span>
            </div>
          </button>

          {/* Secondary Modes: Local Realtime PvP + Training Lab */}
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
              <div className="bh-mode-kicker font-display">PVP 1V1 · LAN</div>
            </div>
            <h3 className="bh-mode-title font-display">Đối Kháng</h3>
            <p className="bh-mode-desc">
              Tạo phòng mã ID, chọn ẩn 1v1 thời gian thực qua LAN hoặc 2 tab.
            </p>
            <div className="bh-mode-meta font-display">
              <span>LAN · 60 Hz</span>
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
              <div className="bh-mode-kicker font-display">LUYỆN COMBO</div>
            </div>
            <h3 className="bh-mode-title font-display">Phòng Tập</h3>
            <p className="bh-mode-desc">
              Tập phản đòn, lộn né và bệ bật với Hình Nhân bất tử.
            </p>
            <div className="bh-mode-meta font-display">
              <span>{activeArena.name}</span>
              <span className="bh-mode-go">VÀO TẬP →</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
