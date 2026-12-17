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
import { CAMPAIGN_MAP_ORDER, STAGES_PER_MAP, isCampaignMapUnlocked } from '../game/features/campaignMode';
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
  const activeArena = ARENA_THEMES.find((t) => t.id === hud.arenaTheme) ?? ARENA_THEMES[0];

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
                {CAMPAIGN_MAP_ORDER.length} MAP × {STAGES_PER_MAP} STAGE ({unlockedMapsCount}/5)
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
              <div className="bh-mode-kicker font-display">ROGUELIKE 3 CHƯƠNG × 10 TẦNG</div>
            </div>
            <h3 className="bh-mode-title font-display">HÀNH TRÌNH ĐỘT KÍCH</h3>
            <p className="bh-mode-desc">
              Chọn nhánh 3 Chương × 10 Tầng (30 tầng), Biến Cố &amp; Ấn Nguyền · Chinh phục Boss Tầng 10.
            </p>
            <div className="bh-mode-meta font-display">
              <span>Style SSS &amp; Kết Liễu [X]</span>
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
              Tập phản đòn, lộn né, bệ bật &amp; Kết Liễu [X] với Hình Nhân bất tử.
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
