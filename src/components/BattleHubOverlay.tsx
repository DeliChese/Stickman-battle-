import { useRef } from 'react';
import { useGsapOverlayEntrance } from '../hooks/useGsapOverlayEntrance';
import {
  ArrowLeft,
  Compass,
  Crown,
  Dumbbell,
  Map,
  Orbit,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import { ARENA_THEMES } from '../game/arena';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { getCampaignStageCounts, getCampaignMapCounts } from '../game/features/campaignMode';
import {
  ELITE_CONTRACTS,
  countAllEliteClearedTiers,
  isEliteContractUnlocked,
} from '../game/features/eliteBattle';
import { CELESTIAL_STONES } from '../game/features/celestialGate';
import { CROSS_MODE_SEALS, RESCUE_MISSIONS } from '../game/features/rescueMode';
import { useI18n } from '../i18n/I18nProvider';
import { ArenaThemeId, GameMode, HudSnapshot } from '../game/types';

export type LobbyRoute = 'home' | 'battle_modes' | 'map_select' | 'elite_battle';

interface BattleHubOverlayProps {
  hud: HudSnapshot;
  onNavigate: (next: LobbyRoute) => void;
  onLaunchMode: (mode: GameMode, arenaTheme?: ArenaThemeId) => void;
  onOpenPvpModal: () => void;
  onOpenRescueModal: () => void;
  onOpenCelestialGate: () => void;
}

export function BattleHubOverlay({
  hud,
  onNavigate,
  onLaunchMode,
  onOpenPvpModal,
  onOpenRescueModal,
  onOpenCelestialGate,
}: BattleHubOverlayProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';
  const frameRef = useRef<HTMLDivElement>(null);
  useGsapOverlayEntrance(frameRef, true);

  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const reserveChar = hud.partyReserve ? CHARACTER_DEFINITIONS[hud.partyReserve] : null;
  const activeArena = ARENA_THEMES.find((tItem) => tItem.id === hud.arenaTheme) ?? ARENA_THEMES[0];

  const maps = getCampaignMapCounts(
    hud.campaignProgress,
    hud.expansionProgress,
    hud.celestialGate.gateOpened
  );
  const stages = getCampaignStageCounts(hud.campaignProgress, hud.expansionProgress, hud.selectedDifficultyMode);
  const eliteUnlockedCount = ELITE_CONTRACTS.filter((c) =>
    isEliteContractUnlocked(c.id, hud.campaignProgress, hud.expansionProgress)
  ).length;
  const eliteClearedTiers = countAllEliteClearedTiers(hud.eliteProgress);
  const diffLabel = hud.selectedDifficultyMode === 'HARDCORE' ? t('common.hardcore') : t('common.normal');
  const rescuedCount = hud.rescueProgress.rescuedHeroIds.length;
  const sealsCount = hud.earnedCrossModeSeals.length;
  const stonesCount = hud.celestialGate.ownedStones.length;

  return (
    <div className="bh-overlay" role="dialog" aria-label={t('battleHub.title')}>
      <div className="bh-frame" ref={frameRef}>
        <header className="bh-header">
          <div className="bh-header-left">
            <button
              type="button"
              className="bh-back-btn font-display"
              onClick={() => onNavigate('home')}
            >
              <ArrowLeft size={16} /> {t('battleHub.backLobby')}
            </button>
            <div>
              <h2 className="bh-title font-display">{t('battleHub.title')}</h2>
              <p className="bh-subtitle">
                <strong style={{ color: activeChar.accentHex }}>{activeChar.name}</strong>
                {reserveChar ? (
                  <>
                    {' '}+ <strong style={{ color: reserveChar.accentHex }}>{reserveChar.name}</strong>
                  </>
                ) : null}
                {' '}· {activeChar.roleLabelVi}{' '}
                · {t('lobby.recordWave', { wave: hud.bestWave })} · {t('lobby.recordAct', { act: hud.bestExpeditionAct })} · {t('lobby.recordStyle', { grade: hud.highestStyleRank })}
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
                {t('battleHub.campaignKicker', { total: maps.total, unlocked: maps.unlocked })}
              </div>
            </div>
            <h3 className="bh-mode-title font-display">{t('battleHub.campaignTitle')}</h3>
            <p className="bh-mode-desc">{t('battleHub.campaignDesc')}</p>
            <div className="bh-mode-meta font-display">
              <span>{t('battleHub.campaignMeta', { cleared: stages.cleared, total: stages.total, diff: diffLabel })}</span>
              <span className="bh-mode-go">{t('battleHub.campaignGo')}</span>
            </div>
          </button>

          <button
            type="button"
            className="bh-mode-card hero-feature"
            style={{
              borderColor: 'rgba(250, 204, 21, 0.72)',
              boxShadow: '0 0 28px rgba(245, 158, 11, 0.18)',
            }}
            onClick={onOpenRescueModal}
          >
            <div className="bh-mode-head">
              <div className="bh-mode-icon amber">
                <Crown size={22} />
              </div>
              <div className="bh-mode-kicker font-display" style={{ color: '#fde047' }}>
                {isEn
                  ? `EXTREME HARD · SSS / SSS MAX · ${rescuedCount}/${RESCUE_MISSIONS.length}`
                  : `CỰC KHÓ · SSS / SSS MAX · ${rescuedCount}/${RESCUE_MISSIONS.length}`}
              </div>
            </div>
            <h3 className="bh-mode-title font-display" style={{ color: '#fef08a' }}>
              {isEn ? 'Rescue Legendary Heroes' : 'Giải Cứu Huyền Thoại'}
            </h3>
            <p className="bh-mode-desc">
              {isEn
                ? 'Gather Cross-Mode Seals, read hidden clues in enemy/boss dialogues, pick the true branch & pass the Call-to-Team trial (1 or None recruitment).'
                : 'Gom Ấn Ký từ đủ các chế độ, giải mã ẩn ý thoại quái/Boss, chọn nhánh tiếp tục & vượt thử thách chiêu mộ 4 Huyền Thoại SSS/SSS Max (1 hoặc 0).'}
            </p>
            <div className="bh-mode-meta font-display">
              <span>
                {isEn
                  ? `Seals ${sealsCount}/${CROSS_MODE_SEALS.length} · Clues ${hud.rescueProgress.discoveredClueIds.length}`
                  : `Ấn Ký ${sealsCount}/${CROSS_MODE_SEALS.length} · Manh Mối ${hud.rescueProgress.discoveredClueIds.length}`}
              </span>
              <span className="bh-mode-go" style={{ color: '#fde047' }}>
                {isEn ? 'OPEN RESCUE →' : 'MỞ CHIẾN DỊCH →'}
              </span>
            </div>
          </button>

          <button
            type="button"
            className="bh-mode-card"
            style={{
              borderColor: hud.celestialGate.gateOpened
                ? 'rgba(52, 211, 153, 0.65)'
                : 'rgba(192, 132, 252, 0.62)',
            }}
            onClick={onOpenCelestialGate}
          >
            <div className="bh-mode-head">
              <div className="bh-mode-icon cyan">
                <Orbit size={20} />
              </div>
              <div className="bh-mode-kicker font-display" style={{ color: hud.celestialGate.gateOpened ? '#6ee7b7' : '#e9d5ff' }}>
                {hud.celestialGate.gateOpened
                  ? isEn
                    ? 'PORTAL OPEN · MAPS 9–12 UNLOCKED'
                    : 'CỔNG ĐÃ MỞ · MAP 9–12 SẴN SÀNG'
                  : isEn
                    ? `ECLIPSE GATE · ${stonesCount}/${CELESTIAL_STONES.length} STONES`
                    : `CỔNG THIÊN THỂ · ${stonesCount}/${CELESTIAL_STONES.length} VIÊN`}
              </div>
            </div>
            <h3 className="bh-mode-title font-display">
              {isEn ? '8 Celestial Eclipse Gate' : 'Cổng 8 Đá Thiên Thể'}
            </h3>
            <p className="bh-mode-desc">
              {isEn
                ? 'Farm 15% Celestial Eclipse Stones from Hardcore Map 1–8 final bosses and socket all 8 rings to unseal Maps 9–12.'
                : 'Săn 8 Đá Thiên Thể Nhật Thực (tỷ lệ rơi 15% tại Boss cuối Hardcore Map 1–8) và khảm đủ vòng tròn cổng để mở sâu vào Map 9–12.'}
            </p>
            <div className="bh-mode-meta font-display">
              <span>
                {isEn
                  ? `Socketed ${hud.celestialGate.socketedStones.length}/8`
                  : `Đã khảm ${hud.celestialGate.socketedStones.length}/8`}
              </span>
              <span className="bh-mode-go">{isEn ? 'INSPECT GATE →' : 'MỞ VÒNG CỔNG →'}</span>
            </div>
          </button>

          <button
            type="button"
            className="bh-mode-card hero-feature"
            onClick={() => onLaunchMode('expedition')}
          >
            <div className="bh-mode-head">
              <div className="bh-mode-icon crimson">
                <Compass size={22} />
              </div>
              <div className="bh-mode-kicker font-display">{t('battleHub.expeditionKicker')}</div>
            </div>
            <h3 className="bh-mode-title font-display">{t('battleHub.expeditionTitle')}</h3>
            <p className="bh-mode-desc">{t('battleHub.expeditionDesc')}</p>
            <div className="bh-mode-meta font-display">
              <span>{t('battleHub.expeditionMeta')}</span>
              <span className="bh-mode-go">{t('battleHub.expeditionGo')}</span>
            </div>
          </button>

          <button
            type="button"
            className="bh-mode-card"
            style={{ borderColor: 'rgba(244, 63, 94, 0.5)' }}
            onClick={() => onNavigate('elite_battle')}
          >
            <div className="bh-mode-head">
              <div className="bh-mode-icon crimson">
                <ShieldAlert size={20} />
              </div>
              <div className="bh-mode-kicker font-display">
                {t('battleHub.eliteKicker', { unlocked: eliteUnlockedCount, total: ELITE_CONTRACTS.length })}
              </div>
            </div>
            <h3 className="bh-mode-title font-display">{t('battleHub.eliteTitle')}</h3>
            <p className="bh-mode-desc">{t('battleHub.eliteDesc')}</p>
            <div className="bh-mode-meta font-display">
              <span>{t('battleHub.eliteMeta', { cleared: eliteClearedTiers, total: ELITE_CONTRACTS.length * 3 })}</span>
              <span className="bh-mode-go">{t('battleHub.eliteGo')}</span>
            </div>
          </button>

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
              <div className="bh-mode-kicker font-display">{t('battleHub.pvpKicker')}</div>
            </div>
            <h3 className="bh-mode-title font-display">{t('battleHub.pvpTitle')}</h3>
            <p className="bh-mode-desc">{t('battleHub.pvpDesc')}</p>
            <div className="bh-mode-meta font-display">
              <span>{t('battleHub.pvpMeta')}</span>
              <span className="bh-mode-go">{t('battleHub.pvpGo')}</span>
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
              <div className="bh-mode-kicker font-display">{t('battleHub.trainingKicker')}</div>
            </div>
            <h3 className="bh-mode-title font-display">{t('battleHub.trainingTitle')}</h3>
            <p className="bh-mode-desc">{t('battleHub.trainingDesc', { arena: t(`maps.${activeArena.id}.name`) })}</p>
            <div className="bh-mode-meta font-display">
              <span>{t('battleHub.trainingMeta')}</span>
              <span className="bh-mode-go">{t('battleHub.trainingGo')}</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
