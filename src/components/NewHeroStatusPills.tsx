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
          <Swords size={14} /> VẠN KIẾM TỰ CHỈ ({hud.roninAimingQTimer}s • +40% MAP): CHỈ CHUỘT & CLICK / Q PHÓNG 15 KIẾM (HẾT 7s ĐÁP ĐẤT HOÀN 90% CD Q!)
        </div>
      )}
      {hud.characterId === 'ronin' && hud.roninSpeedBoostTimer > 0 && (
        <div className="buff-pill resist">
          <Sparkles size={14} /> SONG KIẾM Ý: +15% TỐC CHẠY ({hud.roninSpeedBoostTimer}s)
        </div>
      )}
      {hud.characterId === 'denrai' && hud.denraiFocusTimer > 0 && (
        <div className="buff-pill empowered">
          <Sparkles size={14} /> XẠ THỦ TIÊU ĐIỂM ({hud.denraiFocusTimer}s): +30% TẦM NHÌN • ĐÒN BẮN THƯỜNG XUYÊN MỌI KHIÊN!
        </div>
      )}
      {hud.characterId === 'alkone' && hud.alkoneBloodEdgeTimer > 0 && (
        <div className="buff-pill empowered">
          <Flame size={14} /> HUYẾT NHÃN ({hud.alkoneBloodEdgeTimer}s): +20% SÁT THƯƠNG VẬT LÝ!
        </div>
      )}
      {isTakayo && hud.takayoRobotTimer > 0 && (
        <div className="buff-pill aberration">
          <Shield size={14} /> ROBOT ĐẠI CỠ ({hud.takayoRobotTimer}s): +60 GIÁP • +55% ST • -28% TỐC ĐÁNH — BẤM [E] BẮN TÊN LỬA NGỰC!
        </div>
      )}
      {isTakayo && hud.takayoMissileChannelTimer > 0 && (
        <div className="buff-pill empowered">
          <Flame size={14} /> ĐANG MỞ NGỰC BẮN TÊN LỬA ({hud.takayoMissileChannelTimer}s) — DI CHUỘT ĐỂ NHẮM (-45% TỐC CHẠY)
        </div>
      )}
      {isTakayo && hud.takayoVisionTimer > 0 && hud.takayoRobotTimer <= 0 && (
        <div className="buff-pill resist">
          <Sparkles size={14} /> MỞ RỘNG TẦM NHÌN +20% ({hud.takayoVisionTimer}s) • {hud.takayoDebuffedEnemies} ĐỊCH GIẢM 20% ATK & +5% ST VẬT LÝ!
        </div>
      )}

      {isOceanor && hud.oceanorSharkActive && (
        <div className="buff-pill empowered">
          <Flame size={14} />{' '}
          {hud.oceanorSharkPhase === 'outbound'
            ? 'CÁ MẬP TRẮNG ĐANG LAO TỚI — CẮN CHÍ MẠNG 250% BASE ATK!'
            : 'QUAY VỀ KÉO 1-3 ĐỊCH → ĐINH BA KHỔNG LỒ ĐÂM XIÊN (100 ATK + 15% CRIT) & NÉM SÉT!'}
        </div>
      )}
      {isOceanor && hud.oceanorSoakedCount > 0 && (
        <div className="buff-pill resist">
          <Zap size={14} /> THỦY ẤN: {hud.oceanorSoakedCount} ĐỊCH BỊ ƯỚT (+15% ST TỪ E LÔI HẢI)
        </div>
      )}

      {isHuyiyang && (
        <div className={`buff-pill ${hud.huyiyangThrowCount >= 2 ? 'empowered' : 'resist'}`}>
          <Flame size={14} />{' '}
          {hud.huyiyangThrowCount >= 2
            ? 'TAM LIÊN PHÁO SẴN SÀNG! (NÉM TIẾP TUNG 3 PHÁO ĐỎ)'
            : `NHỊP PHÁO ĐỎ: ${hud.huyiyangThrowCount}/2 • ${hud.huyiyangPowderTargets} ĐỊCH DÍNH NGÒI NỔ (4 TẦNG = NỔ DÂY CHUYỀN)`}
        </div>
      )}
      {isHuyiyang && hud.huyiyangUltActive && (
        <div className="buff-pill aberration">
          <Sparkles size={14} />{' '}
          {hud.huyiyangUltMode === 'direct'
            ? 'LONG PHÁO TẬP TRUNG — DỒN 100% PHÁO HOA & TIA ĐỐT VÀO MỤC TIÊU!'
            : 'PHÁO HOA CỬU THIÊN — MƯA PHÁO HOA & TIA ĐỐT CẤU RỈA!'}
        </div>
      )}

      {isKensei && hud.kenseiDomainTimer > 0 && (
        <div className="buff-pill aberration">
          <Swords size={14} /> KIẾM VỰC ÁNH TRĂNG ({hud.kenseiDomainTimer}s): PARRY E 0.40s • ĐÒN THƯỜNG PHÓNG ẢO ẢNH KIẾM!
        </div>
      )}
      {isKensei && (hud.kenseiQiStacks > 0 || hud.kenseiParryActive) && (
        <div className={`buff-pill ${hud.kenseiParryActive ? 'empowered' : 'resist'}`}>
          <Shield size={14} />{' '}
          {hud.kenseiParryActive
            ? 'THẾ TUYỆT PHẢN ĐANG MỞ — CHẶN 100% ST & RESET E!'
            : `KIẾM KHÍ: ${hud.kenseiQiStacks}/3 TẦNG (+35% ST & +6 NL ĐÒN KẾ)`}
        </div>
      )}

      {isChronos && hud.chronosTimeStopTimer > 0 && (
        <div className="buff-pill aberration">
          <Clock size={14} /> ĐÓNG BĂNG THỜI GIAN ({hud.chronosTimeStopTimer}s) • DẤU TÍCH TRỮ: {hud.chronosStoredDamageTotal} ST (NỔ +25%!)
        </div>
      )}
      {isChronos && hud.chronosGhostReady && hud.chronosTimeStopTimer <= 0 && (
        <div className={`buff-pill ${hud.chronosRewindHealPreview > 0 ? 'empowered' : 'resist'}`}>
          <Clock size={14} /> BÓNG THỜI GIAN 3.5s SẴN SÀNG
          {hud.chronosRewindHealPreview > 0 ? ` — BẤM [E] TUA VỀ HỒI +${hud.chronosRewindHealPreview} HP!` : ' — BẤM [E] TUA NGƯỢC & NỔ 2 ĐIỂM'}
        </div>
      )}

      {isNagozae && (
        <div className={`buff-pill ${hud.nagozaeSwapReady ? 'empowered' : 'resist'}`}>
          <Ghost size={14} />{' '}
          {hud.nagozaeSwapReady
            ? `BÓNG ĐEN (${hud.nagozaeCloneCount}/3) — BẤM [E] HOÁN VỊ & KÍCH NỔ BÓNG!`
            : `ẢNH ĐỘN PHÂN THÂN: ${hud.nagozaeCloneCount}/3 BÓNG (LẶP LẠI ĐÒN 45% SAU 0.25s)`}
        </div>
      )}
      {isNagozae && hud.nagozaeUltActive && (
        <div className="buff-pill aberration">
          <Sparkles size={14} /> BÁCH ẢNH LOẠN TRẢM — 3 BÓNG HỢP KÍCH 6 NHÁT CHỮ X!
        </div>
      )}

      {isZhiMing && hud.zhimingDrawingQ && (
        <div className="buff-pill aberration">
          <Flame size={14} /> MÚA ĐƯỜNG RỒNG ({hud.zhimingDrawTimer}s): KÉO CHUỘT VẼ ĐƯỜNG RỒNG (+{hud.zhimingDrawBonusPct}% UY LỰC) • [R / RMB] PHÓNG NGAY!
        </div>
      )}
      {isZhiMing && hud.zhimingDragonActive && (
        <div className="buff-pill aberration">
          <Flame size={14} /> LONG ĐẠO CỬU THIÊN — CỰ LONG LỬA ĐANG LAO DỌC ĐƯỜNG VẼ!
        </div>
      )}
      {isZhiMing && hud.zhimingDrunkTimer > 0 && (
        <div className="buff-pill empowered">
          <Flame size={14} /> TÚY KIẾM ({hud.zhimingDrunkTimer}s): +28% TỐC ĐÁNH • +22% ST KIẾM — BẤM [E] TRÊN ĐẤT THỔI BÙNG LỬA LỚN (KHÔNG THỔI SẼ BỊ CHẬM)!
        </div>
      )}
      {isZhiMing && hud.zhimingHangoverTimer > 0 && (
        <div className="buff-pill venom-danger">
          <Sparkles size={14} /> NGẤM RƯỢU ({hud.zhimingHangoverTimer}s): -30% TỐC ĐỘ DI CHUYỂN!
        </div>
      )}
      {isZhiMing && !hud.zhimingDrawingQ && (
        <div className={`buff-pill ${hud.zhimingMaxFireStacks >= 4 || hud.zhimingBreathActive ? 'empowered' : 'resist'}`}>
          <Flame size={14} />{' '}
          {hud.zhimingBreathActive
            ? hud.zhimingBreathEmpowered
              ? 'TỬU HỎA BÙNG CHÁY! — LỬA RƯỢU CỰC ĐẠI (+65% ST • +2 HỎA ĐẠO/NHỊP)!'
              : 'TIỂU LONG ĐẬU VAI PHUN LỬA ĐẠO — QUÉT CHUỘT CHỒNG HỎA ĐẠO!'
            : `TỬU ĐỘC: ${hud.zhimingWineTargets} ĐỊCH • HỎA ĐẠO: ${hud.zhimingMaxFireStacks}/6 (+${hud.zhimingMaxFireStacks * 12}% ST) • [NHẢY+E] UỐNG RƯỢU`}
        </div>
      )}

      {isTFuneon && hud.tfuneonSmgActive && (
        <div className="buff-pill aberration">
          <Flame size={14} /> TIỂU LIÊN SẤY Q — NHIỆT NÒNG {hud.tfuneonSmgHeat}% (+20% XUYÊN GIÁP • +50 ST • DI CHUỘT NGẮM!)
        </div>
      )}
      {isTFuneon && hud.tfuneonFortifying && (
        <div className="buff-pill empowered">
          <Shield size={14} /> THỦ SÂU SWAT: GIẢM 55% ST • PHẢN 15% MỌI ST • ĐANG TÍCH ỨC CHẾ ({hud.tfuneonRage}/100)!
        </div>
      )}
      {isTFuneon && hud.tfuneonEmpoweredTimer > 0 && (
        <div className="buff-pill aberration">
          <Zap size={14} /> ỨC CHẾ CƯỜNG HÓA E &amp; Q ({hud.tfuneonEmpoweredTimer}s): +30% ST — KHÔNG DÙNG TỰ HỒI 15% HP &amp; +25% GIÁP!
        </div>
      )}
      {isTFuneon && hud.tfuneonArmorBuffTimer > 0 && (
        <div className="buff-pill resist">
          <Shield size={14} /> PHÒNG HỘ CHUYỂN HÓA: +25% GIÁP ({hud.tfuneonArmorBuffTimer}s)
        </div>
      )}
      {isTFuneon && !hud.tfuneonSmgActive && (
        <div className={`buff-pill ${hud.tfuneonStance === 'melee' ? 'resist' : 'empowered'}`}>
          <Shield size={14} />{' '}
          {hud.tfuneonStance === 'melee'
            ? `CẬN CHIẾN (<=1.5M): DÙI CUI + KHIÊN (-22% ST) • ỨC CHẾ ${hud.tfuneonRage}/100 • [GIỮ E / R] THỦ SÂU`
            : `TẦM XA (>1.5M): SÚNG TRƯỜNG ${hud.tfuneonReloading ? 'ĐANG NẠP...' : `${hud.tfuneonAmmo}/${hud.tfuneonMaxAmmo}`} • ỨC CHẾ ${hud.tfuneonRage}/100 • [GIỮ E / R] THỦ SÂU`}
        </div>
      )}
    </>
  );
}
