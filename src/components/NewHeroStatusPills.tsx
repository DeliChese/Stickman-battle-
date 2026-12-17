import { Clock, Flame, Ghost, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { HudSnapshot } from '../game/types';

export function NewHeroStatusPills({ hud }: { hud: HudSnapshot }) {
  const isTakayo = hud.characterId === 'takayo';
  const isOceanor = hud.characterId === 'oceanor';
  const isHuyiyang = hud.characterId === 'huyiyang';
  const isKensei = hud.characterId === 'kensei';
  const isChronos = hud.characterId === 'chronos';
  const isNagozae = hud.characterId === 'nagozae';
  const isZhiMing = hud.characterId === 'zhiming';
  const isTFuneon = hud.characterId === 'tfuneon';

  return (
    <>
      {hud.characterId === 'ronin' && hud.roninAimingQTimer > 0 && (
        <div className="buff-pill aberration">
          <Swords size={14} /> VẠN KIẾM ({hud.roninAimingQTimer}s) · CLICK/Q PHÓNG 15 KIẾM
        </div>
      )}
      {hud.characterId === 'ronin' && hud.roninSpeedBoostTimer > 0 && (
        <div className="buff-pill resist">
          <Sparkles size={14} /> SONG KIẾM Ý · +15% TỐC ({hud.roninSpeedBoostTimer}s)
        </div>
      )}
      {hud.characterId === 'denrai' && hud.denraiFocusTimer > 0 && (
        <div className="buff-pill empowered">
          <Sparkles size={14} /> TIÊU ĐIỂM ({hud.denraiFocusTimer}s) · BẮN XUYÊN KHIÊN
        </div>
      )}
      {hud.characterId === 'alkone' && hud.alkoneBloodEdgeTimer > 0 && (
        <div className="buff-pill empowered">
          <Flame size={14} /> HUYẾT NHÃN ({hud.alkoneBloodEdgeTimer}s) · +20% ST VẬT LÝ
        </div>
      )}
      {isTakayo && hud.takayoRobotTimer > 0 && (
        <div className="buff-pill aberration">
          <Shield size={14} /> ROBOT ({hud.takayoRobotTimer}s) · +60 GIÁP · +55% ST · [E] TÊN LỬA
        </div>
      )}
      {isTakayo && hud.takayoMissileChannelTimer > 0 && (
        <div className="buff-pill empowered">
          <Flame size={14} /> TÊN LỬA NGỰC ({hud.takayoMissileChannelTimer}s) · DI CHUỘT NGẮM
        </div>
      )}
      {isTakayo && hud.takayoVisionTimer > 0 && hud.takayoRobotTimer <= 0 && (
        <div className="buff-pill resist">
          <Sparkles size={14} /> TẦM NHÌN +20% ({hud.takayoVisionTimer}s) · {hud.takayoDebuffedEnemies} ĐỊCH GIẢM ATK
        </div>
      )}

      {isOceanor && hud.oceanorSharkActive && (
        <div className="buff-pill empowered">
          <Flame size={14} />{' '}
          {hud.oceanorSharkPhase === 'outbound'
            ? 'CÁ MẬP TRẮNG LAO TỚI (250% ATK)'
            : 'KÉO ĐỊCH → ĐINH BA & SÉT'}
        </div>
      )}
      {isOceanor && hud.oceanorSoakedCount > 0 && (
        <div className="buff-pill resist">
          <Zap size={14} /> THỦY ẤN: {hud.oceanorSoakedCount} ĐỊCH (+15% ST E)
        </div>
      )}

      {isHuyiyang && hud.huyiyangChargingQ && (
        <div className="buff-pill aberration">
          <Flame size={14} />{' '}
          CĂN LỰC {hud.huyiyangChargePower}% ({hud.huyiyangChargeMode === 'sky' ? 'TRỜI' : 'NGANG'}) · THẢ NÉM | RMB/ESC HỦY
        </div>
      )}
      {isHuyiyang && !hud.huyiyangChargingQ && (
        <div className={`buff-pill ${hud.huyiyangThrowCount >= 2 ? 'empowered' : 'resist'}`}>
          <Flame size={14} />{' '}
          {hud.huyiyangThrowCount >= 2
            ? 'TAM LIÊN PHÁO SẴN SÀNG (3 PHÁO)'
            : `PHÁO ĐỎ ${hud.huyiyangThrowCount}/2 · NGÒI NỔ: ${hud.huyiyangPowderTargets} ĐỊCH`}
        </div>
      )}
      {isHuyiyang && hud.huyiyangUltActive && (
        <div className="buff-pill aberration">
          <Sparkles size={14} />{' '}
          {hud.huyiyangUltMode === 'direct' ? 'LONG PHÁO CÔNG PHÁ' : 'PHÁO HOA CỬU THIÊN'}
        </div>
      )}

      {isKensei && hud.kenseiDomainTimer > 0 && (
        <div className="buff-pill aberration">
          <Swords size={14} /> KIẾM VỰC ({hud.kenseiDomainTimer}s) · PARRY 0.4s · ẢO ẢNH KIẾM
        </div>
      )}
      {isKensei && (hud.kenseiQiStacks > 0 || hud.kenseiParryActive) && (
        <div className={`buff-pill ${hud.kenseiParryActive ? 'empowered' : 'resist'}`}>
          <Shield size={14} />{' '}
          {hud.kenseiParryActive
            ? 'TUYỆT PHẢN · CHẶN 100% ST'
            : `KIẾM KHÍ ${hud.kenseiQiStacks}/3 (+35% ST)`}
        </div>
      )}

      {isChronos && hud.chronosTimeStopTimer > 0 && (
        <div className="buff-pill aberration">
          <Clock size={14} /> ĐÓNG BĂNG ({hud.chronosTimeStopTimer}s) · TÍCH TRỮ {hud.chronosStoredDamageTotal} ST (+25%)
        </div>
      )}
      {isChronos && hud.chronosGhostReady && hud.chronosTimeStopTimer <= 0 && (
        <div className={`buff-pill ${hud.chronosRewindHealPreview > 0 ? 'empowered' : 'resist'}`}>
          <Clock size={14} /> BÓNG 3.5s · [E] TUA VỀ
          {hud.chronosRewindHealPreview > 0 ? ` (+${hud.chronosRewindHealPreview} HP)` : ''}
        </div>
      )}

      {isNagozae && (
        <div className={`buff-pill ${hud.nagozaeSwapReady ? 'empowered' : 'resist'}`}>
          <Ghost size={14} />{' '}
          {hud.nagozaeSwapReady
            ? `BÓNG ${hud.nagozaeCloneCount}/3 · [E] HOÁN VỊ NỔ`
            : `PHÂN THÂN ${hud.nagozaeCloneCount}/3 (45% ST)`}
        </div>
      )}
      {isNagozae && hud.nagozaeUltActive && (
        <div className="buff-pill aberration">
          <Sparkles size={14} /> BÁCH ẢNH LOẠN TRẢM (6 NHÁT X)
        </div>
      )}

      {isZhiMing && hud.zhimingDrawingQ && (
        <div className="buff-pill aberration">
          <Flame size={14} /> VẼ RỒNG ({hud.zhimingDrawTimer}s) · +{hud.zhimingDrawBonusPct}% · [R/RMB] PHÓNG
        </div>
      )}
      {isZhiMing && hud.zhimingDragonActive && (
        <div className="buff-pill aberration">
          <Flame size={14} /> LONG ĐẠO CỬU THIÊN
        </div>
      )}
      {isZhiMing && hud.zhimingDrunkTimer > 0 && (
        <div className="buff-pill empowered">
          <Flame size={14} /> TÚY KIẾM ({hud.zhimingDrunkTimer}s) · +28% TĐ · [E] THỔI LỬA
        </div>
      )}
      {isZhiMing && hud.zhimingHangoverTimer > 0 && (
        <div className="buff-pill venom-danger">
          <Sparkles size={14} /> NGẤM RƯỢU ({hud.zhimingHangoverTimer}s) · -30% TỐC
        </div>
      )}
      {isZhiMing && !hud.zhimingDrawingQ && (
        <div className={`buff-pill ${hud.zhimingMaxFireStacks >= 4 || hud.zhimingBreathActive ? 'empowered' : 'resist'}`}>
          <Flame size={14} />{' '}
          {hud.zhimingBreathActive
            ? hud.zhimingBreathEmpowered
              ? 'TỬU HỎA CỰC ĐẠI (+65% ST)'
              : 'PHUN LỬA ĐẠO · QUÉT CHUỘT'
            : `TỬU ĐỘC ${hud.zhimingWineTargets} · HỎA ĐẠO ${hud.zhimingMaxFireStacks}/6 (+${hud.zhimingMaxFireStacks * 12}%) · [NHẢY+E]`}
        </div>
      )}

      {isTFuneon && hud.tfuneonSmgActive && (
        <div className="buff-pill aberration">
          <Flame size={14} /> TIỂU LIÊN Q · NHIỆT {hud.tfuneonSmgHeat}% (+20% XUYÊN GIÁP)
        </div>
      )}
      {isTFuneon && hud.tfuneonFortifying && (
        <div className="buff-pill empowered">
          <Shield size={14} /> THỦ SWAT (-55% ST · PHẢN 15%) · ỨC CHẾ {hud.tfuneonRage}/100
        </div>
      )}
      {isTFuneon && hud.tfuneonEmpoweredTimer > 0 && (
        <div className="buff-pill aberration">
          <Zap size={14} /> ỨC CHẾ ({hud.tfuneonEmpoweredTimer}s) · +30% ST E/Q
        </div>
      )}
      {isTFuneon && hud.tfuneonArmorBuffTimer > 0 && (
        <div className="buff-pill resist">
          <Shield size={14} /> +25% GIÁP ({hud.tfuneonArmorBuffTimer}s)
        </div>
      )}
      {isTFuneon && !hud.tfuneonSmgActive && (
        <div className={`buff-pill ${hud.tfuneonStance === 'melee' ? 'resist' : 'empowered'}`}>
          <Shield size={14} />{' '}
          {hud.tfuneonStance === 'melee'
            ? `CẬN CHIẾN (-22% ST) · ỨC CHẾ ${hud.tfuneonRage}/100 · [GIỮ E/R]`
            : `SÚNG TRƯỜNG ${hud.tfuneonReloading ? 'NẠP...' : `${hud.tfuneonAmmo}/${hud.tfuneonMaxAmmo}`} · ỨC CHẾ ${hud.tfuneonRage}/100 · [GIỮ E/R]`}
        </div>
      )}
    </>
  );
}
