import {
  CharacterId,
  CoinZone,
  HeroAmmoChamberHud,
  HeroCoinGaugeHud,
  MobileSkillHintSnapshot,
  SkillCardHighlight,
  SkillExtraButtonHint,
  SkillHintSnapshot,
} from '../types';
import { HeroStatusPillSource } from './heroStatusPills';

export interface HeroSkillHintSource extends HeroStatusPillSource {
  accentHex: string;
  comboStep: number;
  isAirborne: boolean;
  attackCooldown: number;
  ultReady: boolean;
  alkoneBlinkCooldown: number;
  denraiAmmo: number;
  denraiMaxAmmo: number;
  denraiReloading: boolean;
  denraiCoinActive: boolean;
  denraiCoinAngleDeg: number;
  denraiCoinZone: CoinZone;
  chindNearbyPetals: number;
  chindGrabCooldown: number;
  juraenTransformCooldown: number;
}

const HERO_AOV_LABELS: Record<CharacterId, { atk: string; e: string; q: string }> = {
  ronin: { atk: 'CHÉM', e: 'HỎA XUYÊN', q: 'VẠN KIẾM' },
  alkone: { atk: 'ĐÂM', e: 'TAM GIÁC', q: 'HUYẾT NỘ' },
  denrai: { atk: 'BẮN', e: 'ĐỒNG XU', q: 'HIGH NOON' },
  chind: { atk: 'XÍCH', e: 'XÍCH LỬA', q: 'ANH ĐÀO' },
  aether: { atk: 'TÚI PHÉP', e: 'LÔI QUANG', q: 'BÃO SÉT' },
  kazetsu: { atk: 'KIẾM GIÓ', e: 'NGỰ PHONG', q: 'CUỒNG PHONG' },
  gnyx: { atk: 'ROI CHỈ', e: 'GIẬT CHỈ', q: 'RỐI MA' },
  juraen: { atk: 'THƯƠNG', e: 'BỔ / MÓC', q: 'PHI GIÁO' },
  mujinkafu: { atk: 'TRẢM', e: 'HƯ KHÔNG', q: 'VÔ HÌNH' },
  takayo: { atk: 'ĐẤM', e: 'VẬT NGÃ', q: 'ROBOT' },
  oceanor: { atk: 'ĐINH BA', e: 'LÔI HẢI', q: 'CÁ MẬP' },
  huyiyang: { atk: 'PHÁO', e: 'TRÀNG PHÁO', q: 'LONG PHÁO' },
  kensei: { atk: 'ĐAO', e: 'TUYỆT PHẢN', q: 'KIẾM VỰC' },
  chronos: { atk: 'CÁT', e: 'ĐẢO NGƯỢC', q: 'ĐÓNG BĂNG' },
  nagozae: { atk: 'KUNAI', e: 'HOÁN BÓNG', q: 'BÁCH ẢNH' },
  zhiming: { atk: 'TỬU KIẾM', e: 'PHUN LỬA', q: 'CỰ LONG' },
  tfuneon: { atk: 'TÁC CHIẾN', e: 'KHIÊN ĐIỆN', q: 'ÁP CHẾ/SMG' },
  veldris: { atk: 'NỎ ĐIỆN TỪ', e: 'NEO LỘN', q: 'VỆ TINH Q' },
};

function buildBasicLabel(s: HeroSkillHintSource): string {
  if (s.alkoneEmpoweredStabReady) return 'STAB!!';
  if (s.denraiCoinActive && s.denraiCoinZone === 'perfect') return 'VENOM!!';
  if (s.denraiCoinActive && s.denraiCoinZone === 'danger') return 'DANGER!';
  if (s.chindAimingE) return 'FIRE 10M!';
  if (s.chindSwordMode) return 'BLINK SLASH';

  switch (s.characterId) {
    case 'aether':
      return 'MAGIC POUCH';
    case 'chind':
      return 'CHAIN SPEAR';
    case 'denrai':
      return `${s.denraiAmmo}/6 SHOT`;
    case 'alkone':
      return s.alkoneBloodRageTimer > 0 ? 'INF STAB!' : `DAGGER ${s.alkoneBasicStrikes}/5`;
    case 'takayo':
      return s.takayoRobotTimer > 0
        ? 'TITAN FIST'
        : s.comboStep > 0
        ? `PUNCH ${s.comboStep}/4`
        : 'GAUNTLET';
    case 'oceanor':
      return s.comboStep > 0 ? `TRIDENT ${s.comboStep}/3` : 'TRIDENT';
    case 'huyiyang':
      return s.huyiyangThrowCount >= 2 ? '3x PHÁO!' : 'PHÁO ĐỎ';
    case 'kensei':
      return s.kenseiQiStacks > 0
        ? `KHÍ ${s.kenseiQiStacks}/3`
        : s.comboStep > 0
        ? `NODACHI ${s.comboStep}/3`
        : 'NODACHI';
    case 'chronos':
      return 'TIA CÁT';
    case 'nagozae':
      return s.comboStep > 0 ? `SHINOBI ${s.comboStep}/4` : 'TANTO';
    case 'zhiming':
      return s.zhimingDrawingQ
        ? 'MÚA RỒNG!'
        : s.comboStep > 0
        ? `TỬU KIẾM ${s.comboStep}/4`
        : 'KIẾM RƯỢU';
    case 'tfuneon':
      return s.tfuneonStance === 'melee'
        ? s.comboStep > 0
          ? `GẬY ${s.comboStep}/3`
          : 'GẬY SWAT'
        : s.tfuneonReloading
        ? 'NẠP ĐẠN...'
        : `${s.tfuneonAmmo}/${s.tfuneonMaxAmmo} RIFLE`;
    case 'veldris':
      return s.veldrisEmpowered ? 'XUYÊN GIÁP!' : `TIÊU ĐIỂM ${s.veldrisShotCount}/2`;
    case 'mujinkafu':
      return s.mujinkafuDrawingQ
        ? 'DRAWING!'
        : s.mujinkafuMana < 14
        ? 'NO MANA!'
        : s.comboStep > 0
        ? `VOID ${s.comboStep}/3`
        : 'VOID BLADE';
    case 'juraen':
      return s.juraenAimingQ
        ? 'PHI GIÁO!'
        : s.juraenAimingE
        ? 'GHIM BỔ!'
        : s.juraenForm === 'cannon'
        ? `${s.juraenAmmo}/4 PHÁO`
        : !s.juraenHasLance
        ? 'DAO GĂM'
        : s.comboStep > 0
        ? `LANCE ${s.comboStep}/3`
        : 'XÍCH THƯƠNG';
    case 'gnyx':
      return s.comboStep > 0 ? `WHIP ${s.comboStep}/3` : 'THREADS';
    case 'kazetsu':
      return s.kazetsuWindPrimedTimer > 0
        ? 'CYCLONE!'
        : s.comboStep > 0
        ? `WIND ${s.comboStep}/4`
        : 'WIND BLADE';
    case 'ronin':
    default:
      return s.isAirborne ? 'AIR SLASH' : s.comboStep > 0 ? `HIT ${s.comboStep}/5` : 'LONGSWORD';
  }
}

function buildSkillELabel(s: HeroSkillHintSource): string {
  switch (s.characterId) {
    case 'tfuneon':
      return s.tfuneonFortifying ? 'THỦ SÂU!' : s.isAirborne ? 'ĐẬP ĐẦU 2s' : 'CHÍCH 5M';
    case 'veldris':
      return 'NEO LỘN';
    case 'takayo':
      return s.takayoRobotTimer > 0 ? 'TÊN LỬA!' : 'VẬT NGÃ';
    case 'oceanor':
      return 'LÔI HẢI';
    case 'huyiyang':
      return 'TRÀNG PHÁO';
    case 'kensei':
      return s.kenseiParryActive ? 'PARRYING!' : 'TUYỆT PHẢN';
    case 'chronos':
      return s.chronosRewindHealPreview > 0 ? `TUA +${s.chronosRewindHealPreview}` : 'ĐẢO NGƯỢC';
    case 'nagozae':
      return s.nagozaeSwapReady ? 'HOÁN VỊ!' : 'ẢNH BỘ';
    case 'zhiming':
      return s.zhimingBreathActive
        ? s.zhimingBreathEmpowered
          ? 'BÙNG LỬA!'
          : 'TIỂU LONG!'
        : s.isAirborne
        ? 'UỐNG RƯỢU'
        : s.zhimingDrunkTimer > 0
        ? 'THỔI RƯỢU!'
        : 'LỬA VAI';
    case 'mujinkafu':
      return s.mujinkafuAfterimageTimer > 0 ? 'CUT BACK!' : 'VOID STEP';
    case 'juraen':
      return s.juraenAimingE
        ? 'CLICK GHIM!'
        : s.juraenForm === 'lance'
        ? s.juraenHasLance
          ? 'BỔ NHÀO'
          : 'MẤT GIÁO'
        : 'MÓC XÍCH';
    case 'gnyx':
      return s.gnyxChainPullTimer > 0 ? 'FREE PULL!' : 'TAP/HOLD';
    case 'kazetsu':
      return s.isAirborne ? 'AIR WIND' : 'WIND DASH';
    case 'aether':
      return s.aetherBeamTimer > 0 ? '360° BEAM!' : '360° BEAM';
    case 'chind':
      return s.chindAimingE ? 'LOCK FIRE!' : '10M SPEAR';
    case 'denrai':
      return 'COIN+INV';
    case 'alkone':
      return 'TRI-DAGGER';
    case 'ronin':
    default:
      return s.isAirborne ? 'DIVE' : 'PIERCE';
  }
}

function buildSkillQLabel(s: HeroSkillHintSource): string {
  switch (s.characterId) {
    case 'tfuneon':
      return s.tfuneonSmgActive
        ? `SMG ${s.tfuneonSmgHeat}%`
        : s.tfuneonStance === 'melee'
        ? 'ÁP CHẾ Q'
        : 'TIỂU LIÊN Q';
    case 'veldris':
      return s.veldrisSatelliteActive ? 'PHÁO TỌA ĐỘ!' : 'VỆ TINH Q';
    case 'takayo':
      return s.takayoRobotTimer > 0 ? `${s.takayoRobotTimer}s ROBOT` : 'TITAN Q';
    case 'oceanor':
      return s.oceanorSharkActive ? 'SHARK!' : 'CÁ MẬP Q';
    case 'huyiyang':
      return s.huyiyangUltActive ? 'PHÁO HOA!' : 'LONG PHÁO';
    case 'kensei':
      return s.kenseiDomainTimer > 0 ? `${s.kenseiDomainTimer}s VỰC` : 'KIẾM VỰC';
    case 'chronos':
      return s.chronosTimeStopTimer > 0 ? `${s.chronosTimeStopTimer}s STOP` : 'ĐÓNG BĂNG';
    case 'nagozae':
      return s.nagozaeUltActive ? 'LOẠN TRẢM!' : 'BÁCH ẢNH';
    case 'zhiming':
      return s.zhimingDrawingQ
        ? `${s.zhimingDrawTimer}s MÚA`
        : s.zhimingDragonActive
        ? 'CỰ LONG!'
        : 'LONG ĐẠO';
    case 'mujinkafu':
      return s.mujinkafuDrawingQ ? `${s.mujinkafuDrawTimer}s DRAW` : 'VOID SLASH';
    case 'juraen':
      return s.juraenAimingQ ? 'PHI NGAY!' : s.juraenHasLance ? 'PHI GIÁO' : 'NHẶT GIÁO';
    case 'gnyx':
      return s.gnyxStageTimer > 0 ? `${s.gnyxStageTimer}s STAGE` : 'STAGE Q';
    case 'kazetsu':
      return s.kazetsuStormActive ? 'STORMING!' : 'TYPHOON Q';
    case 'aether':
      return s.aetherStormTimer > 0 ? `${s.aetherStormTimer}s STORM` : '7S STORM';
    case 'chind':
      return s.chindSubstituteTimer > 0
        ? 'SHATTER!'
        : s.chindSwordMode
        ? 'BLOSSOM'
        : 'SAKURA SUB';
    case 'denrai':
      return 'DUAL NOON';
    case 'alkone':
      return 'BLOOD RAGE';
    case 'ronin':
    default:
      return s.roninAimingQTimer > 0 ? `${s.roninAimingQTimer}s CHỈ!` : '15 SWORDS';
  }
}

function buildExtraButtons(s: HeroSkillHintSource): SkillExtraButtonHint[] {
  switch (s.characterId) {
    case 'tfuneon':
      return [
        {
          id: 'tfuneon.fortify',
          keyLabel: 'R',
          action: 'skillR',
          label: s.tfuneonFortifying ? 'ĐANG THỦ!' : `THỦ (${s.tfuneonRage}%)`,
          title: 'Bật/tắt Thủ Sâu SWAT (-55% ST, Phản 15% mọi ST & tích Ức Chế)!',
          icon: 'shield',
          iconColor: s.tfuneonFortifying ? '#fde047' : '#3b82f6',
          highlight: s.tfuneonFortifying || s.tfuneonEmpoweredTimer > 0 ? 'ready-ult' : '',
        },
      ];

    case 'zhiming':
      return s.zhimingDrawingQ
        ? [
            {
              id: 'zhiming.releaseDragon',
              keyLabel: 'R',
              action: 'skillR',
              label: 'PHÓNG RỒNG!',
              title: 'Phóng Cự Long Lửa ngay lập tức dọc theo đường rồng vừa múa!',
              icon: 'flame',
              iconColor: '#fde047',
              highlight: 'ready-ult',
            },
          ]
        : [];

    case 'mujinkafu':
      return [
        {
          id: 'mujinkafu.sheathe',
          keyLabel: 'R',
          action: 'skillR',
          label: s.mujinkafuDrawingQ
            ? 'FINISH Q!'
            : s.mujinkafuPerfectSheatheReady
            ? 'NHẤT THIỂM!'
            : `SHEATHE (${s.mujinkafuTotalMarks})`,
          title:
            'Tra Kiếm kích nổ toàn bộ Vết Trảm Ẩn (bấm đúng 0.5s cuối nhấp nháy kích Nhất Thiểm!) hoặc kết thúc sớm Q!',
          icon: 'sword',
          iconColor: s.mujinkafuPerfectSheatheReady
            ? '#fde047'
            : s.mujinkafuTotalMarks > 0 || s.mujinkafuDrawingQ
            ? '#ffffff'
            : '#94a3b8',
          highlight:
            s.mujinkafuPerfectSheatheReady || s.mujinkafuDrawingQ
              ? 'ready-ult'
              : s.mujinkafuTotalMarks > 0
              ? 'air-ready'
              : '',
        },
      ];

    case 'juraen':
      return [
        {
          id: 'juraen.transform',
          keyLabel: 'R',
          action: 'skillR',
          label: s.juraenForm === 'cannon' ? '→ LANCE' : '→ CANNON',
          title: 'Đổi dạng giữa Xích Thương (cận chiến) và Pháo Áp Suất (tầm xa)!',
          icon: 'crosshair',
          iconColor: s.juraenForm === 'cannon' ? '#facc15' : '#14b8a6',
          highlight: s.juraenForm === 'cannon' ? 'ready-ult' : '',
          overlayText: s.juraenTransformCooldown > 0 ? `${s.juraenTransformCooldown}` : undefined,
        },
      ];

    case 'gnyx':
      return [
        {
          id: 'gnyx.puppetMode',
          keyLabel: 'R',
          action: 'skillR',
          label: s.gnyxPuppetMode === 'hold' ? 'HOLDING' : 'FOLLOW',
          title: 'Chuyển Hình Nhân giữa Theo Chân và Giữ Chỗ để dựng gọng kìm Kẹp Chỉ!',
          icon: 'users',
          iconColor: s.gnyxPuppetMode === 'hold' ? '#e0f2fe' : '#d946ef',
          highlight: s.gnyxPuppetMode === 'hold' ? 'ready-ult' : '',
          overlayText: s.gnyxPuppetRespawnTimer > 0 ? `${s.gnyxPuppetRespawnTimer}s` : undefined,
        },
      ];

    case 'alkone':
      return [
        {
          id: 'alkone.blink',
          keyLabel: 'R',
          action: 'skillR',
          label: s.alkoneActiveDaggers > 0 ? 'BLINK DAO' : 'NEED E',
          title: 'Tốc biến tức thì đến vị trí phi đao đang lơ lửng!',
          icon: 'zap',
          iconColor: s.alkoneActiveDaggers > 0 ? '#f43f5e' : '#94a3b8',
          highlight: s.alkoneActiveDaggers > 0 && s.alkoneBlinkCooldown <= 0 ? 'ready-ult' : '',
          overlayText:
            s.alkoneBlinkCooldown > 0
              ? `${s.alkoneBlinkCooldown}`
              : s.alkoneActiveDaggers <= 0
              ? 'NO DAO'
              : undefined,
          overlaySmall: s.alkoneBlinkCooldown <= 0 && s.alkoneActiveDaggers <= 0,
        },
      ];

    case 'chind':
      return [
        {
          id: 'chind.petalRecall',
          keyLabel: 'F',
          action: 'skillF',
          label: s.chindPetalRecallActive ? 'HỦY GỌI' : s.chindSwordMode ? 'GỌI HOA' : 'NEED Q',
          title:
            'Bật/tắt gọi hoa anh đào từ xa bay về vùng đánh địch (bấm lại F để hủy khi cần an toàn!)',
          icon: 'sparkle',
          iconColor: s.chindPetalRecallActive
            ? '#fde047'
            : s.chindSwordMode
            ? '#f472b6'
            : '#94a3b8',
          highlight: s.chindPetalRecallActive
            ? 'ready-ult'
            : s.chindSwordMode && s.chindNearbyPetals <= 2
            ? 'air-ready'
            : '',
          overlayText: !s.chindSwordMode ? 'NO HOA' : undefined,
          overlaySmall: !s.chindSwordMode,
        },
        {
          id: 'chind.grabThrow',
          keyLabel: 'R',
          action: 'skillR',
          label: s.chindSwordMode ? 'GRAB THROW' : 'NEED Q',
          title: 'Bê đối thủ lên và ném ngang làm ngã dồn đội địch (dùng khi đang rút Kiếm Anh Đào)',
          icon: 'hand',
          iconColor: s.chindSwordMode ? '#f472b6' : '#94a3b8',
          highlight: s.chindSwordMode && s.chindGrabCooldown <= 0 ? 'ready-ult' : '',
          overlayText:
            s.chindGrabCooldown > 0
              ? `${s.chindGrabCooldown}`
              : !s.chindSwordMode
              ? 'LOCKED'
              : undefined,
          overlaySmall: s.chindGrabCooldown <= 0 && !s.chindSwordMode,
        },
      ];

    default:
      return [];
  }
}

function buildMobileHint(s: HeroSkillHintSource): MobileSkillHintSnapshot {
  const heroKit = HERO_AOV_LABELS[s.characterId];
  let rButton: MobileSkillHintSnapshot['rButton'] = null;
  switch (s.characterId) {
    case 'chind':
      rButton = { label: 'BÊ', ready: s.chindGrabCooldown <= 0, cd: s.chindGrabCooldown };
      break;
    case 'alkone':
      rButton = {
        label: 'BIẾN',
        ready: s.alkoneActiveDaggers > 0 && s.alkoneBlinkCooldown <= 0,
        cd: s.alkoneBlinkCooldown,
      };
      break;
    case 'juraen':
      rButton = {
        label: s.juraenForm === 'lance' ? 'PHÁO' : 'THƯƠNG',
        ready: s.juraenTransformCooldown <= 0,
        cd: s.juraenTransformCooldown,
      };
      break;
    case 'mujinkafu':
      rButton = {
        label: 'TRA',
        ready: s.mujinkafuTotalMarks > 0 || s.mujinkafuDrawingQ,
        cd: 0,
      };
      break;
    case 'gnyx':
      rButton = {
        label: s.gnyxPuppetMode === 'hold' ? 'THEO' : 'GIỮ',
        ready: true,
        cd: 0,
      };
      break;
    case 'tfuneon':
      rButton = {
        label: s.tfuneonFortifying ? 'HẠ' : 'KHIÊN',
        ready: true,
        cd: 0,
      };
      break;
    case 'zhiming':
      rButton = s.zhimingDrawingQ ? { label: 'PHÓNG', ready: true, cd: 0 } : null;
      break;
  }

  const fButton: MobileSkillHintSnapshot['fButton'] =
    s.characterId === 'chind' && s.chindBlossomPetals > 0
      ? {
          label: s.chindPetalRecallActive ? 'HỦY HOA' : 'GỌI HOA',
          ready: s.chindPetalRecallActive,
        }
      : null;

  const eLabel =
    s.characterId === 'takayo' && s.takayoRobotTimer > 0
      ? 'TÊN LỬA'
      : s.characterId === 'juraen'
      ? s.juraenForm === 'cannon'
        ? 'MÓC XÍCH'
        : 'BỔ NHÀO'
      : s.characterId === 'zhiming' && s.isAirborne
      ? 'UỐNG RƯỢU'
      : heroKit.e;

  const atkLabel =
    s.characterId === 'denrai'
      ? `${s.denraiAmmo}/6`
      : s.characterId === 'tfuneon'
      ? s.tfuneonStance === 'ranged'
        ? `SÚNG ${s.tfuneonAmmo}/6`
        : 'DÙI CUI'
      : s.characterId === 'juraen'
      ? s.juraenForm === 'cannon'
        ? `PHÁO ${s.juraenAmmo}/4`
        : s.juraenHasLance
        ? 'THƯƠNG'
        : 'DAO GĂM'
      : s.attackCooldown > 0.3
      ? `${s.attackCooldown}s`
      : heroKit.atk;

  const dodgeLabel =
    s.characterId === 'chind' && s.chindBlossomPetals > 0 ? 'BIẾN HOA' : 'NÉ';

  const drawHintSubject = s.mujinkafuDrawingQ
    ? 'ĐƯỜNG KIẾM'
    : s.zhimingDrawingQ
    ? 'ĐƯỜNG RỒNG'
    : null;

  return {
    atkLabel,
    eLabel,
    dodgeLabel,
    rButton,
    fButton,
    drawHintSubject,
    flyJoystick: s.aetherStormTimer > 0,
  };
}

/**
 * Builds the polymorphic SkillHintSnapshot (PC skill dock, contextual R/F buttons,
 * Denrai ammo/coin widgets, and Mobile AOV labels) so UI components never read flat per-hero fields.
 */
export function buildHeroSkillHint(s: HeroSkillHintSource): SkillHintSnapshot {
  const isAirEHero = s.characterId === 'ronin' || s.characterId === 'kazetsu';

  const basicHighlight: SkillCardHighlight =
    s.alkoneEmpoweredStabReady ||
    (s.denraiCoinActive && s.denraiCoinZone === 'perfect') ||
    s.chindAimingE ||
    s.chindSwordMode ||
    s.veldrisEmpowered
      ? 'ready-ult'
      : s.isAirborne
      ? 'air-ready'
      : '';

  const skillEHighlight: SkillCardHighlight =
    s.chindAimingE ||
    s.aetherBeamTimer > 0 ||
    s.gnyxChainPullTimer > 0 ||
    s.mujinkafuAfterimageTimer > 0 ||
    s.takayoRobotTimer > 0 ||
    s.takayoMissileChannelTimer > 0 ||
    s.kenseiParryActive ||
    s.nagozaeSwapReady ||
    s.zhimingBreathActive ||
    s.zhimingDrunkTimer > 0 ||
    s.tfuneonFortifying ||
    s.tfuneonEmpoweredTimer > 0
      ? 'ready-ult'
      : s.alkoneActiveDaggers > 0 ||
        s.denraiCoinActive ||
        ((s.characterId === 'zhiming' || s.characterId === 'tfuneon') && s.isAirborne) ||
        (isAirEHero && s.isAirborne)
      ? 'air-ready'
      : '';

  const skillEShowAirTag = (isAirEHero || s.characterId === 'tfuneon') && s.isAirborne;

  const skillEHideCooldown =
    s.chindAimingE ||
    s.aetherBeamTimer > 0 ||
    s.gnyxChainPullTimer > 0 ||
    s.mujinkafuAfterimageTimer > 0;

  const ultHighlight =
    s.ultReady ||
    s.alkoneBloodRageTimer > 0 ||
    s.chindSubstituteTimer > 0 ||
    s.chindSwordMode ||
    s.aetherStormTimer > 0 ||
    s.kazetsuStormActive ||
    s.gnyxStageTimer > 0 ||
    s.juraenAimingQ ||
    s.mujinkafuDrawingQ ||
    s.takayoRobotTimer > 0 ||
    s.oceanorSharkActive ||
    s.huyiyangUltActive ||
    s.kenseiDomainTimer > 0 ||
    s.chronosTimeStopTimer > 0 ||
    s.nagozaeUltActive ||
    s.zhimingDrawingQ ||
    s.zhimingDragonActive ||
    s.tfuneonSmgActive ||
    s.veldrisSatelliteActive ||
    s.roninAimingQTimer > 0;

  const skillQIconActive =
    s.ultReady ||
    s.chindSwordMode ||
    s.aetherStormTimer > 0 ||
    s.juraenAimingQ ||
    s.mujinkafuDrawingQ ||
    s.takayoRobotTimer > 0 ||
    s.oceanorSharkActive ||
    s.huyiyangUltActive ||
    s.kenseiDomainTimer > 0 ||
    s.chronosTimeStopTimer > 0 ||
    s.nagozaeUltActive ||
    s.zhimingDrawingQ ||
    s.zhimingDragonActive ||
    s.tfuneonSmgActive ||
    s.veldrisSatelliteActive ||
    s.roninAimingQTimer > 0;

  const skillQHideOverlay =
    s.ultReady ||
    s.alkoneBloodRageTimer > 0 ||
    s.chindSubstituteTimer > 0 ||
    s.chindSwordMode ||
    s.aetherStormTimer > 0 ||
    s.roninAimingQTimer > 0 ||
    s.tfuneonSmgActive;

  const ammoChamber: HeroAmmoChamberHud | null =
    s.characterId === 'denrai'
      ? {
          current: s.denraiAmmo,
          max: s.denraiMaxAmmo,
          reloading: s.denraiReloading,
          label: s.denraiReloading ? 'RELOADING...' : `Ổ ĐẠN ${s.denraiAmmo}/6`,
          highlightLastCrit: s.denraiAmmo === 1,
        }
      : null;

  const coinGauge: HeroCoinGaugeHud | null = s.denraiCoinActive
    ? {
        angleDeg: s.denraiCoinAngleDeg,
        zone: s.denraiCoinZone,
      }
    : null;

  const basicLegendText =
    s.characterId === 'chind'
      ? s.chindAimingE
        ? 'Phóng xích 10m'
        : s.chindSwordMode
        ? 'LMB CRIT · RMB Biến hoa'
        : 'Quăng xích'
      : undefined;

  return {
    basicLabel: buildBasicLabel(s),
    basicHighlight,
    basicHideCooldown: s.alkoneEmpoweredStabReady || s.denraiCoinActive || s.chindAimingE,
    basicLegendText,
    dodgeLabel: s.characterId === 'denrai' || s.characterId === 'tfuneon' ? 'ROLL+RLD' : 'DODGE',
    skillELabel: buildSkillELabel(s),
    skillEHighlight,
    skillEShowAirTag,
    skillEHideCooldown,
    skillQLabel: buildSkillQLabel(s),
    ultReady: s.ultReady,
    ultHighlight,
    skillQIconActive,
    skillQHideOverlay,
    accentHex: s.accentHex,
    extraButtons: buildExtraButtons(s),
    ammoChamber,
    coinGauge,
    mobile: buildMobileHint(s),
  };
}
