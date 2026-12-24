import { artDescription, LEGENDARY_ART, LEGENDARY_KITS } from '../heroes/legendaryArts';
import { isLegendaryRescueHeroId } from './rescueMode';
import {
  CharacterId,
  CoinZone,
  HeroAmmoChamberHud,
  HeroCoinGaugeHud,
  SkillCardHighlight,
  SkillExtraButtonHint,
  SkillHintSnapshot,
} from '../types';
import { HeroStatusPillSource } from './heroStatusPills';
import { hasCombatResolve } from './combatResolve';
import { tr, tx } from '../../i18n/i18n';

export interface HeroSkillHintSource extends HeroStatusPillSource {
  moutteLockRemaining?: number;
  legendaryCooldown?: number;
  legendaryEnergy?: number;
  combatResolveTimer?: number;
  combatResolveCooldown?: number;
  achikoAimingQ?: boolean;
  aodawaAimingQ?: boolean;
  accentHex: string;
  comboStep: number;
  isAirborne: boolean;
  attackCooldown: number;
  ultReady: boolean;
  alkoneBlinkCooldown: number;
  denraiAmmo: number;
  denraiMaxAmmo: number;
  denraiReloading: boolean;
  denraiReloadProgress?: number;
  denraiCoinActive: boolean;
  denraiCoinAngleDeg: number;
  denraiCoinZone: CoinZone;
  chindNearbyPetals: number;
  chindGrabCooldown: number;
  juraenTransformCooldown: number;
  juraenSprintTimer: number;
  juraenSprintCooldown: number;
}

const HERO_AOV_LABELS: Record<CharacterId, { atk: string; e: string; q: string }> = {
  futugo: { atk: 'HẠT MẦM', e: 'DÂY LEO', q: 'CỔ MỘC' },
  aodawa: { atk: 'ĐAO ĐÁ', e: 'THẠCH TRẤN', q: 'ĐỊA MẠCH' },
  moutte: { atk: 'TIA ĐIỆN', e: 'LÔI BỘ', q: 'SƯ ĐIỂU LÔI QUANG' },
  achiko: { atk: 'BẮN CUNG', e: 'ƯNG TRUY', q: 'THIÊN KHÔNG' },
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
  kohano: { atk: 'GẬY SẮT', e: 'KHÓA Q 2.8s', q: 'SIẾT CỔ' },
  enader: { atk: 'SÚNG LỤC', e: 'THÀNH PHỐ', q: 'SNIPER Q' },
  centone: { atk: 'TAM ÂM', e: 'NGHỊCH ÂM', q: 'TUYỆT ÂM' },
  boeshoko: { atk: 'LIÊN CÔN', e: 'XUNG TRÚC', q: 'HỎA LUÂN' },
  takiiro: { atk: 'TIA LỤC', e: 'ẤN KÉO', q: 'THIÊN THẠCH' },
  pilera: { atk: 'PHA LÊ', e: 'TRỤ HỘ MỆNH', q: 'THÁNH TƯỢNG' },
  mscapetank: { atk: 'SÚNG LỤC / PHÁO', e: 'KHIÊN LỤC GIÁC', q: 'XE TĂNG Q' },
  lortencha: { atk: 'ĐÈN HỒN', e: 'SÓNG NHỊP', q: 'ĐẢO ĐÈN HỒN' },
  ruanguang: { atk: 'THIÊN KÍCH', e: 'LIỆT NHẬT', q: 'THÁI DƯƠNG' },
  onukatome: { atk: 'TINH TIỄN', e: 'LIÊN TIỄN', q: 'QUỸ ĐẠO' },
  shurunji: { atk: 'SONG NHẬN', e: 'LIÊN TRẢM', q: 'ĐOẠN KHÔNG' },
  mogolle: { atk: 'CẦU TINH TÚ', e: 'LĂNG KÍNH', q: 'SIÊU TÂN TINH' },
};

function buildBasicLabel(s: HeroSkillHintSource): string {
  if (s.characterId === 'ruanguang' && s.ruanguangFState === 'leap') return 'LAO XUỐNG!';
  if (s.characterId === 'onukatome' && (s.onuReloadTimer ?? 0) > 0) return `NẠP ${(s.onuReloadTimer ?? 0).toFixed(1)}s`;
  if (s.characterId === 'onukatome' && typeof s.onuAmmo === 'number') return `TINH TIỄN ${s.onuAmmo}/15`;
  if (isLegendaryRescueHeroId(s.characterId)) return HERO_AOV_LABELS[s.characterId].atk;
  if (s.alkoneEmpoweredStabReady) return 'STAB!!';
  if (s.denraiCoinActive && s.denraiCoinZone === 'perfect') return 'VENOM!!';
  if (s.denraiCoinActive && s.denraiCoinZone === 'danger') return 'DANGER!';
  if (s.chindAimingE) return 'FIRE 11.5M!';
  if (s.chindSwordMode) return 'BLINK SLASH';

  switch (s.characterId) {
    case 'achiko': return s.achikoAimingQ ? 'THẢ ĐẠI TIỄN' : 'BẮN CUNG';
    case 'centone':
    case 'boeshoko': return HERO_AOV_LABELS[s.characterId].atk;
    case 'aodawa': return s.aodawaAimingQ ? 'ĐẶT CỘT ĐÁ' : 'ĐẠI ĐAO';
    case 'futugo': return 'GIEO HẠT';
    case 'moutte': return 'TIA ĐIỆN';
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
    case 'kohano':
      return s.kohanoChoking
        ? 'GIỮ LMB!'
        : s.isAirborne
        ? 'ĐẬP KHÔNG'
        : s.comboStep > 0
        ? `GẬY ${s.comboStep}/5`
        : 'GẬY SẮT';
    case 'enader':
      return s.enaderSniperActive
        ? (s.enaderSniperFireCd ?? 0) > 0
          ? `NẠP ${s.enaderSniperFireCd}s`
          : 'BẮN TỈA!'
        : s.enaderReloading
        ? 'NẠP ĐẠN...'
        : `${s.enaderAmmo ?? 8}/${s.enaderMaxAmmo ?? 8} LỤC`;
    case 'takiiro':
      return (s.takiiroRBuffRemaining ?? 0) > 0
        ? s.comboStep > 0
          ? `QUYỀN ${s.comboStep}/3`
          : 'QUYỀN KG'
        : (s.takiiroPassiveStacks ?? 0) > 0
        ? `TIA ${s.takiiroPassiveStacks}/6`
        : 'TIA LỤC 15M';
    case 'pilera':
      return s.comboStep > 0 ? `PHA LÊ ${s.comboStep}/3` : 'TRƯỢNG PHA LÊ';
    case 'mscapetank':
      return (s.mscapetankTankRemaining ?? 0) > 0
        ? 'PHÁO CẦU VỒNG'
        : s.comboStep > 0
        ? `SÚNG LỤC ${s.comboStep}/3`
        : 'SÚNG LỤC';
    case 'lortencha':
      return s.comboStep > 0 ? `LỒNG ĐÈN ${s.comboStep}/3` : 'ĐÈN HỒN';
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
  if (isLegendaryRescueHeroId(s.characterId)) return HERO_AOV_LABELS[s.characterId].e;
  switch (s.characterId) {
    case 'achiko': return 'ƯNG TRUY';
    case 'centone':
    case 'boeshoko': return HERO_AOV_LABELS[s.characterId].e;
    case 'aodawa': return 'THẠCH TRẤN';
    case 'futugo': return 'DÂY LEO';
    case 'moutte': return 'LÔI BỘ';
    case 'tfuneon':
      return s.tfuneonFortifying ? 'THỦ SÂU!' : s.isAirborne ? 'ĐẬP ĐẦU 2s' : 'CHÍCH 5M';
    case 'veldris':
      return 'NEO LỘN';
    case 'kohano':
      return 'KHÓA Q 2.8s';
    case 'enader':
      return s.enaderCityActive ? `${s.enaderNpcAlive ?? 0}/10 NPC` : 'THÀNH PHỐ';
    case 'takiiro':
      return s.takiiroPullWarning ? 'ĐANG GHIM!' : 'ẤN KÉO CRIT';
    case 'pilera':
      return (s.pileraPylonRemaining ?? 0) > 0 ? `TRỤ ${s.pileraPylonRemaining}s` : 'TRỤ HỘ MỆNH';
    case 'mscapetank':
      return (s.mscapetankTankRemaining ?? 0) > 0 ? 'XUNG KÍCH' : 'KHIÊN LỤC GIÁC';
    case 'lortencha':
      return 'SÓNG NHỊP';
    case 'takayo':
      return s.takayoRobotTimer > 0 ? 'ĐẤM TÊN LỬA' : 'VẬT NGÃ';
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
      return s.chindAimingE ? 'LOCK FIRE!' : '11.5M SPEAR';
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
  if (isLegendaryRescueHeroId(s.characterId)) return HERO_AOV_LABELS[s.characterId].q;
  switch (s.characterId) {
    case 'achiko': return s.achikoAimingQ ? 'THẢ ĐẠI TIỄN' : 'THIÊN KHÔNG LIỆP';
    case 'centone':
    case 'boeshoko': return HERO_AOV_LABELS[s.characterId].q;
    case 'aodawa': return s.aodawaAimingQ ? 'HỦY NGẮM' : 'ĐỊA MẠCH PHÁ';
    case 'futugo': return 'CỔ MỘC';
    case 'moutte': return (s.moutteLockRemaining ?? 0) > 0 ? 'BẮN SƯ ĐIỂU' : 'SƯ ĐIỂU LÔI QUANG';
    case 'tfuneon':
      return s.tfuneonSmgActive
        ? `SMG ${s.tfuneonSmgHeat}%`
        : s.tfuneonStance === 'melee'
        ? 'ÁP CHẾ Q'
        : 'TIỂU LIÊN Q';
    case 'veldris':
      return s.veldrisSatelliteActive ? 'PHÁO TỌA ĐỘ!' : 'VỆ TINH Q';
    case 'kohano':
      return (s.kohanoUltTimer ?? 0) > 0 ? `${s.kohanoUltTimer}s SĂN LẺ` : 'SIẾT CỔ 1v1';
    case 'enader':
      return s.enaderSniperActive
        ? 'SNIPER BẬT!'
        : s.enaderCityActive
        ? 'SCOUTER Q'
        : 'CẦN [E]';
    case 'takiiro':
      return s.takiiroQActive ? `VÔ TRỌNG ${s.takiiroQRemaining ?? 0}s` : 'THIÊN THẠCH';
    case 'pilera':
      return (s.pileraObeliskRemaining ?? 0) > 0 ? `THÁNH TƯỢNG ${s.pileraObeliskRemaining}s` : 'THÁNH TƯỢNG';
    case 'mscapetank':
      return (s.mscapetankTankRemaining ?? 0) > 0
        ? `XE TĂNG ${s.mscapetankTankRemaining}s`
        : (s.mscapetankTankCooldown ?? 0) > 0
        ? `HỒI ${s.mscapetankTankCooldown}s`
        : (s.mscapetankTankArmorPct ?? 100) < 25
        ? `GIÁP ${Math.round(s.mscapetankTankArmorPct ?? 0)}%`
        : 'BIẾN XE TĂNG';
    case 'lortencha':
      return (s.lortenchaLanternRemaining ?? 0) > 0 ? `ĐẢO ĐÈN ${s.lortenchaLanternRemaining}s` : 'ĐẢO ĐÈN HỒN';
    case 'takayo':
      return s.takayoRobotTimer > 0 ? `${s.takayoRobotTimer}s ROBOT` : 'TITAN Q';
    case 'oceanor':
      return s.oceanorSharkActive ? 'SHARK!' : 'CÁ MẬP Q';
    case 'huyiyang':
      return s.huyiyangUltActive ? 'PHÁO HOA!' : 'LONG PHÁO';
    case 'kensei':
      return s.kenseiDomainTimer > 0 ? 'Q: CHÉM' : 'KIẾM VỰC';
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
      return s.juraenAimingQ ? 'HỦY NGẮM' : s.juraenHasLance ? 'PHI GIÁO' : 'CHỜ GIÁO';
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
  if (isLegendaryRescueHeroId(s.characterId)) {
    const kit = LEGENDARY_KITS[s.characterId];
    const cooldown = s.legendaryCooldown ?? 0;
    const ready = (s.legendaryEnergy ?? 0) >= LEGENDARY_ART.energy;
    const buttons: SkillExtraButtonHint[] = [{
      id: s.characterId + '.art', action: 'skillR', keyLabel: 'R',
      label: kit.name, title: artDescription(s.characterId),
      icon: kit.icon, iconColor: s.accentHex,
      highlight: ready && cooldown <= 0 ? 'air-ready' : '',
      overlayText: cooldown > 0 ? Math.ceil(cooldown * 10) / 10 + 's'
        : !ready ? LEGENDARY_ART.energy + tr(' NL', ' EN') : undefined,
      overlaySmall: !ready,
    }];
    if (s.characterId === 'ruanguang') {
      const fCd = s.ruanguangFCooldown ?? 0;
      const leaping = s.ruanguangFState === 'leap';
      buttons.push({
        id: 'ruanguang.solarDiveF',
        action: 'skillF',
        keyLabel: 'F',
        label: leaping ? 'BẤM LAO 5M!' : 'NHẬT DƯƠNG',
        title: tr(
          'Bay đứng trên không trung cao (7s · +30% tầm nhìn · tia mặt trời tỏa ra). Bấm vị trí để lao nổ cầu 5m thiêu đốt tức thì; hết 7s đáp đất choáng 5m & hoàn 50% hồi chiêu F. Hồi 22s.',
          'Hover high mid-air (7s · +30% vision · radiant solar rays). Click to dive & detonate a 5m burning sphere; timeout lands with a 5m stun & refunds 50% F CD. 22s CD.'
        ),
        icon: 'flame',
        iconColor: '#fbbf24',
        highlight: leaping ? 'ready-ult' : fCd <= 0 ? 'air-ready' : '',
        overlayText: !leaping && fCd > 0 ? `${Math.ceil(fCd * 10) / 10}s` : undefined,
      });
    }
    return buttons;
  }
  if (hasCombatResolve(s.characterId)) {
    const active = s.combatResolveTimer ?? 0;
    const cooldown = s.combatResolveCooldown ?? 0;
    return [{
      id: 'combat.resolve',
      keyLabel: 'F',
      action: 'skillF',
      label: 'GIẢI KHỐNG',
      title: 'Thoát khống chế ngay. Miễn khống chế và giảm 50% sát thương nhận trong 2 giây.',
      icon: 'sparkle',
      iconColor: '#ffd36a',
      highlight: active > 0 ? 'ready-ult' : '',
      overlayText: active > 0 || cooldown > 0 ? `${(active || cooldown).toFixed(1)}s` : undefined,
    }];
  }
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
        {
          id: 'juraen.sprint',
          keyLabel: 'F',
          action: 'skillF',
          label: 'TĂNG TỐC',
          title: 'Tăng 30% tốc chạy trong 3 giây. Hồi 9 giây.',
          icon: 'flame',
          iconColor: '#2dd4bf',
          highlight: s.juraenSprintTimer > 0 ? 'ready-ult' : '',
          overlayText: s.juraenSprintTimer > 0
            ? `${s.juraenSprintTimer}s`
            : s.juraenSprintCooldown > 0 ? `${s.juraenSprintCooldown}s` : undefined,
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

    case 'kohano':
      return [
        {
          id: 'kohano.escape',
          keyLabel: 'R',
          action: 'skillR',
          label: s.kohanoEscapeReady ? 'THOÁT THÂN!' : 'CẦN TRÚNG E',
          title: 'Sau khi trúng chiêu E, bấm R để bật ngược chạy thoát thân.',
          icon: 'sparkle',
          iconColor: s.kohanoEscapeReady ? '#60a5fa' : '#94a3b8',
          highlight: s.kohanoEscapeReady ? 'ready-ult' : '',
          overlayText: s.kohanoEscapeReady
            ? `${s.kohanoEscapeWindowTimer ?? 0}s`
            : 'LOCK',
          overlaySmall: !s.kohanoEscapeReady,
        },
        {
          id: 'kohano.blink',
          keyLabel: 'F',
          action: 'skillF',
          label: 'TỐC BIẾN',
          title: 'Tốc biến tức thì theo hướng con trỏ chuột (hồi 12s).',
          icon: 'zap',
          iconColor: (s.kohanoBlinkCooldown ?? 0) > 0 ? '#94a3b8' : '#3b82f6',
          highlight: (s.kohanoBlinkCooldown ?? 0) <= 0 ? 'air-ready' : '',
          overlayText:
            (s.kohanoBlinkCooldown ?? 0) > 0 ? `${s.kohanoBlinkCooldown}s` : undefined,
        },
      ];

    case 'centone': {
      const active = (s.centoneOverdriveRemaining ?? 0) > 0;
      const cd = s.centoneRCooldown ?? 0;
      return [
        {
          id: 'centone.overdriveR',
          keyLabel: 'R',
          action: 'skillR',
          label: active ? 'QUÁ TẢI!' : 'HÒA TẤU',
          title:
            'Đại Hòa Tấu Phá Giáp (11s): tụ 0.18s bắn 3 tia hội tụ theo chuột (-7°/0°/+7°, +20% Xuyên Giáp thêm, 35% ST chuẩn; trúng ≥2 tia nổ Vỡ Âm Phá Giáp choáng 0.7s / Boss chậm 25%) và bật Quá Tải Âm Tần 4.5s (+18% tốc đánh, Cộng Hưởng mọi cự ly).',
          icon: 'sparkle',
          iconColor: active ? '#78fff4' : cd > 0 ? '#94a3b8' : '#c084fc',
          highlight: active ? 'ready-ult' : cd <= 0 ? 'air-ready' : '',
          overlayText: active ? `${s.centoneOverdriveRemaining}s` : cd > 0 ? `${cd}s` : undefined,
        },
      ];
    }

    case 'enader':
      return s.enaderCityActive
        ? [
            {
              id: 'enader.toggleWeapon',
              keyLabel: 'R',
              action: 'skillR',
              label: s.enaderSniperActive
                ? '→ SÚNG LỤC'
                : s.enaderSniperUnlocked
                ? '→ SNIPER'
                : 'SÚNG LỤC',
              title:
                'Trong Ảo Ảnh Thành Phố, bấm [R] chuyển qua lại giữa Súng Tỉa Scouter và Súng Lục (nạp đạn nhanh hơn 30% & chạy nhanh +14%).',
              icon: 'crosshair',
              iconColor: s.enaderSniperUnlocked ? '#22d3ee' : '#94a3b8',
              highlight: s.enaderSniperUnlocked ? 'ready-ult' : '',
            },
          ]
        : [];

    case 'takiiro': {
      const rBuff = s.takiiroRBuffRemaining ?? 0;
      const rCd = s.takiiroRCooldown ?? 0;
      const icd = s.takiiroSphereIcd ?? 0;
      const uses = s.takiiroSphereUses ?? 0;
      const maxUses = s.takiiroSphereMaxUses ?? 2;
      const canSphere = rBuff > 0 && icd <= 0 && uses < maxUses;
      return [
        {
          id: 'takiiro.spatialR',
          keyLabel: 'R',
          action: 'skillR',
          label: rBuff > 0 ? (canSphere ? 'CẦU ĐÁ!' : `LỰC TRƯỜNG ${rBuff}s`) : 'LỰC TRƯỜNG',
          title:
            'Kích hoạt Không Gian Lực Trường (12s · 18s CD sau khi hết): chuyển đánh thường sang 3 đòn Quyền Không Gian (+12% Tốc Đánh) và bấm [R] để đập Quả Cầu Đá (ICD 6s, tối đa 2 lần).',
          icon: 'zap',
          iconColor: rBuff > 0 ? '#4ade80' : rCd > 0 ? '#94a3b8' : '#22c55e',
          highlight: canSphere ? 'ready-ult' : rBuff > 0 || rCd <= 0 ? 'air-ready' : '',
          overlayText:
            rBuff > 0
              ? icd > 0
                ? `${icd}s`
                : uses >= maxUses
                ? '2/2'
                : undefined
              : rCd > 0
              ? `${rCd}s`
              : undefined,
          overlaySmall: rBuff > 0 && uses >= maxUses,
        },
      ];
    }

    case 'mscapetank': {
      const inTank = (s.mscapetankTankRemaining ?? 0) > 0;
      const overload = s.mscapetankOverloadTimer ?? 0;
      const armorPct = Math.round(s.mscapetankTankArmorPct ?? 100);
      return [
        {
          id: 'mscapetank.ejectR',
          keyLabel: 'R',
          action: 'skillR',
          label: inTank
            ? overload > 0
              ? 'THOÁT NGAY!'
              : `THOÁT XE (${armorPct}%)`
            : `GIÁP XE ${armorPct}%`,
          title: inTank
            ? 'Rời tháp pháo về dạng Chỉ Huy ngay lập tức (giữ lại lượng Giáp Xe còn lại & giảm hồi chiêu [Q]).'
            : 'Theo dõi hồi Giáp Xe Tăng ở dạng thường trước khi triển khai [Q] (cần ≥25% giáp).',
          icon: inTank && overload > 0 ? 'flame' : 'shield',
          iconColor:
            inTank && overload > 0
              ? '#ef4444'
              : inTank
              ? '#f59e0b'
              : armorPct >= 25
              ? '#38bdf8'
              : '#94a3b8',
          highlight: inTank ? 'ready-ult' : '',
          overlayText: inTank && overload > 0 ? `${overload.toFixed(1)}s` : undefined,
        },
      ];
    }

    default:
      return [];
  }
}

/**
 * Builds the polymorphic SkillHintSnapshot (PC skill dock, contextual R/F buttons,
 * and Denrai ammo/coin widgets) so UI components never read flat per-hero fields.
 */
export function buildHeroSkillHint(s: HeroSkillHintSource): SkillHintSnapshot {
  const isAirEHero = s.characterId === 'ronin' || s.characterId === 'kazetsu';

  const basicHighlight: SkillCardHighlight =
    s.alkoneEmpoweredStabReady ||
    (s.denraiCoinActive && s.denraiCoinZone === 'perfect') ||
    s.chindAimingE ||
    s.chindSwordMode ||
    s.veldrisEmpowered ||
    (s.kohanoShadowCritTimer ?? 0) > 0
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
    (s.kohanoUltTimer ?? 0) > 0 ||
    s.enaderSniperActive ||
    Boolean(s.takiiroQActive) ||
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
          reloadProgress: s.denraiReloadProgress,
          label: s.denraiReloading ? tr('NẠP ĐẠN', 'RELOADING') :
            `${tr('Ổ ĐẠN', 'AMMO')} ${s.denraiAmmo}/${s.denraiMaxAmmo}`,
          highlightLastCrit: s.denraiAmmo === 1,
        }
      : s.characterId === 'enader' && !s.enaderSniperActive
      ? {
          current: s.enaderAmmo ?? 8,
          max: s.enaderMaxAmmo ?? 8,
          reloading: Boolean(s.enaderReloading),
          label: s.enaderReloading
            ? `NẠP ĐẠN (${s.enaderReloadTimer ?? 0}s)`
            : `BĂNG ĐẠN ${s.enaderAmmo ?? 8}/${s.enaderMaxAmmo ?? 8}`,
          highlightLastCrit: (s.enaderAmmo ?? 8) <= 2,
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
        ? 'Phóng xích 11.5m'
        : s.chindSwordMode
        ? 'LMB CRIT · RMB Biến hoa'
        : 'Quăng xích'
      : undefined;

  const extraButtons = buildExtraButtons(s).map((btn) => ({
    ...btn,
    label: tx(btn.label),
    title: tx(btn.title),
  }));

  const tankArmorGauge =
    s.characterId === 'mscapetank'
      ? {
          pct: Math.max(0, Math.min(100, Math.round(s.mscapetankTankArmorPct ?? 100))),
          integrity: (s.mscapetankTankIntegrity ?? 'normal') as 'normal' | 'damaged' | 'critical',
          inTank: (s.mscapetankTankRemaining ?? 0) > 0,
          overloadTimer: s.mscapetankOverloadTimer ?? 0,
          tankRemaining: s.mscapetankTankRemaining ?? 0,
          tankMaxTimer: s.mscapetankTankMaxTimer ?? 14,
          cooldown: s.mscapetankTankCooldown ?? 0,
          canDeploy: s.mscapetankCanDeployTank ?? true,
        }
      : null;

  return {
    basicLabel: tx(buildBasicLabel(s)),
    basicHighlight,
    basicHideCooldown: s.alkoneEmpoweredStabReady || s.denraiCoinActive || s.chindAimingE,
    basicLegendText: basicLegendText ? tx(basicLegendText) : undefined,
    dodgeLabel: s.characterId === 'denrai' || s.characterId === 'tfuneon' ? tr('NÉ + NẠP', 'ROLL+RLD') : tr('NÉ', 'DODGE'),
    skillELabel: tx(buildSkillELabel(s)),
    skillEHighlight,
    skillEShowAirTag,
    skillEHideCooldown,
    skillQLabel: tx(buildSkillQLabel(s)),
    ultReady: s.ultReady,
    ultHighlight,
    skillQIconActive,
    skillQHideOverlay,
    accentHex: s.accentHex,
    hudThemeVariant: s.chindAberrationActive ? 'aberrant' : 'default',
    extraButtons,
    ammoChamber: ammoChamber ? { ...ammoChamber, label: tx(ammoChamber.label) } : null,
    coinGauge,
    tankArmorGauge,
  };
}
