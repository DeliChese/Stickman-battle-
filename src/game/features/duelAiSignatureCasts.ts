import { pointToSegDist, type DuelAiController, type DuelUpdateContext } from './duelAi';
import { CHARACTER_DEFINITIONS } from '../classes';
import { TAKAYO_ROBOT_E_CD } from '../heroes/takayo';
import { DENRAI_E } from '../heroes/denrai';
import { KENSEI_Q } from '../heroes/kenseiQ';

export function daiCast_castSignatureE(ctrl: DuelAiController, ctx: DuelUpdateContext, dir: 1 | -1, dist: number) : void {

  const { ai, player } = ctx;
  const def = CHARACTER_DEFINITIONS[ctrl.opponentId];
  ctrl.skillECd = (ctrl.opponentId === 'takayo' && ctrl.newHeroes.isTakayoRobot()
    ? TAKAYO_ROBOT_E_CD : def.stats.baseCdE) * def.stats.cooldownMult * 1.12;
  ctrl.energy = Math.min(ctrl.maxEnergy, ctrl.energy + 12);

  // Ưu tiên KIT DÙNG CHUNG (cùng code với người chơi) — hoạt ảnh & chiêu thức giữ nguyên 100%.
  const shared = ctx.castSharedSkill('E', dir);
  if (shared) {
    ctrl.setStatus(shared.label, 1.2);
    ctrl.sharedSkillLockTimer = shared.duration;
    return;
  }

  switch (ctrl.opponentId) {
    // 'ronin' E đã chuyển sang SHARED_SKILL_KITS (heroes/sharedSkills.ts) — không cài lại ở đây.
    case 'alkone': {
      ctrl.setStatus('E: TAM PHI ĐAO!', 1.3);
      ctx.setAiState('alkoneThrowE', 0.36);
      const fan = [-0.28, -0.05, 0.18];
      for (const off of fan) {
        const baseA = Math.atan2(player.y - 48 - (ai.y - 52), player.x - ai.x) + off;
        ctrl.projectiles.push({
          kind: 'dagger',
          x: ai.x + dir * 20,
          y: ai.y - 52,
          vx: Math.cos(baseA) * 980,
          vy: Math.sin(baseA) * 980,
          angle: baseA,
          spin: 18,
          radius: 13,
          damage: 14,
          color: 0xf43f5e,
          coreColor: 0xfef08a,
          life: 0.9,
          heavy: false,
          stunSec: 0,
          tag: 'PHI ĐAO!',
          gravity: 340,
          trail: [],
        });
      }
      ctrl.alkonePendingBlinkTimer = 0.52;
      ctx.playSlash(2);
      break;
    }
    case 'denrai': {
      ctrl.setStatus('E: TUNG XU & TÀNG HÌNH!', 1.4);
      ctrl.denraiStealthTimer = DENRAI_E.stealthSeconds;
      ctrl.denraiGlintTimer = 0.9;
      ctx.setAiState('denraiTossCoin', 0.38);
      ctx.setAiPosition(ai.x, ai.y, -dir * 320, -150, dir);
      ctrl.denraiCoin = {
        active: true,
        x: ai.x + dir * 95,
        y: ai.y - 72,
        vy: -DENRAI_E.coinLaunchSpeed,
        timer: 0,
        shot: false,
        ricochetBeam: null,
      };
      ctx.playDash();
      break;
    }
    case 'chind': {
      ctrl.setStatus('E: NGẮM XÍCH THƯƠNG 10M!', 1.3);
      ctx.setAiState('chindAimE', 0.5);
      ctrl.chindE = {
        active: true,
        timer: 0.46,
        angle: Math.atan2(player.y - 50 - (ai.y - 52), player.x - ai.x),
        facing: dir,
        firedChain: null,
      };
      break;
    }
    case 'aether': {
      ctrl.setStatus('E: TIA SÉT QUÉT 180°!', 1.5);
      ctx.setAiState('aetherBeamE', 1.35);
      ctrl.aetherBeam = { active: true, angle: dir === 1 ? -0.05 : Math.PI + 0.05, dir, timer: 0, duration: 1.35, hitCd: 0 };
      ctx.playBurst();
      break;
    }
    case 'kazetsu': {
      ctrl.setStatus('E: NGỰ PHONG BỘ!', 1.1);
      ctrl.kazetsuWindTimer = 2.6;
      const startX = ai.x;
      const dashDest = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, ai.x + dir * 260));
      ctx.setAiState('kazetsuSkillE', 0.38, 0.18);
      ctx.setAiPosition(dashDest, ai.y - 16, dir * 180, -130, dir);
      ctrl.slashes.push({ x1: startX, y1: ai.y - 46, x2: dashDest, y2: ai.y - 56, color: 0xbef264, width: 16, life: 0.3, maxLife: 0.3 });
      ctx.spawnAuraRing(dashDest, ctx.groundY - 40, 0xbef264, 110);
      ctx.playDash();
      if (Math.abs(player.x - dashDest) <= 115) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(20, dir * 320, -160, true, 0, 'PHONG BA!');
      }
      break;
    }
    case 'gnyx': {
      ctrl.setStatus('E: NÉM & GIẬT RỐI!', 1.3);
      ctx.setAiState('gnyxSkillE', 0.5);
      ctrl.gnyxAction = {
        mode: 'throw',
        targetX: Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x + dir * 40)),
        timer: 0,
        duration: 0.32,
        hitDone: false,
      };
      ctx.playDash();
      break;
    }
    case 'juraen': {
      if (ctrl.juraenForm === 'cannon' || !ctrl.juraenHasLance) {
        // Cannon Form E: Chain Hook Pull!
        ctrl.setStatus('E: MÓC XÍCH KÉO!', 1.2);
        ctx.setAiState('juraenSkillEHook', 0.42, 0.22);
        ctrl.juraenHook = { active: true, phase: 'extend', tipX: player.x, tipY: player.y - 48, startX: ai.x, timer: 0, duration: 0.12 };
        ctx.playDash();
      } else {
        // Lance Form E: Parabolic Targeted Leap Slam!
        ctrl.setStatus('E: BỔ NHÀO VÒNG CUNG!', 1.3);
        const targetX = Math.max(ctx.arenaLeft + 90, Math.min(ctx.arenaRight - 90, player.x));
        const dur = Math.max(0.55, Math.min(0.85, 0.5 + dist / 1400));
        ctx.setAiState('juraenLeapDive', dur + 0.08, dur);
        ctrl.aiLeap = {
          active: true,
          startX: ai.x,
          startY: ai.y,
          targetX,
          peakHeight: Math.min(340, 170 + dist * 0.24),
          timer: 0,
          duration: dur,
        };
        ctx.playDash();
      }
      break;
    }
    case 'mujinkafu': {
      ctrl.setStatus('E: HƯ KHÔNG BỘ!', 1.2);
      ctrl.mujinkafuAfterimage = { x: ai.x, y: ai.y, timer: 0.72 };
      const destX = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, ai.x + dir * 280));
      ctx.setAiState('mujinkafuVoidStep', 0.32, 0.2);
      ctx.setAiPosition(destX, ai.y, 0, 0, (-dir) as 1 | -1);
      ctx.spawnAuraRing(ai.x, ai.y - 48, 0xf8fafc, 84);
      ctx.playDash();
      break;
    }
    case 'takayo':
    case 'oceanor':
    case 'huyiyang': {
      ctrl.newHeroes.castSkillE(
        ctrl.opponentId,
        ctx,
        dir,
        (l, d) => ctrl.setStatus(l, d),
        (b) => ctrl.computeDiminishedPlayerStun(b)
      );
      break;
    }
    case 'kensei':
    case 'chronos':
    case 'nagozae':
    case 'zhiming':
    case 'tfuneon':
    case 'takiiro':
    case 'pilera':
    case 'mscapetank':
    case 'lortencha': {
      ctrl.wave2Heroes.castSkillE(
        ctrl.opponentId,
        ctx,
        dir,
        (l, d) => ctrl.setStatus(l, d),
        (b) => ctrl.computeDiminishedPlayerStun(b)
      );
      break;
    }
    case 'ruanguang': {
      ctrl.setStatus('E: LIỆT NHẬT XUNG KÍCH!', 1.4);
      const startX = ai.x;
      const destX = Math.max(ctx.arenaLeft + 85, Math.min(ctx.arenaRight - 85, player.x + dir * 70));
      ctx.setAiState('skillE', 0.44, 0.24);
      ctx.setAiPosition(destX, ai.y, dir * 220, 0, dir);
      ctrl.slashes.push({ x1: startX, y1: ai.y - 54, x2: destX, y2: ai.y - 54, color: 0xf59e0b, width: 24, life: 0.42, maxLife: 0.42 });
      ctx.spawnAuraRing(destX, ctx.groundY - 40, 0xfbbf24, 140);
      ctx.addShake(12);
      ctx.playBurst();
      if (pointToSegDist(player.x, player.y - 48, startX, ai.y - 48, destX, ai.y - 48) <= 88) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(24, dir * 290, -150, true, ctrl.computeDiminishedPlayerStun(0.65), 'LIỆT NHẬT CHOÁNG!');
      }
      break;
    }
    case 'onukatome': {
      ctrl.setStatus('E: NHẬT THỰC LIÊN TIỄN!', 1.3);
      ctx.setAiState('attack2', 0.4, 0.16);
      ctx.setAiPosition(ai.x, ai.y, -dir * 290, -140, dir);
      const baseA = Math.atan2(player.y - 50 - (ai.y - 62), player.x - ai.x);
      const fan = [-0.22, -0.11, 0, 0.11, 0.22];
      for (const off of fan) {
        const a = baseA + off;
        ctrl.projectiles.push({
          kind: 'bullet',
          x: ai.x + dir * 32,
          y: ai.y - 62,
          vx: Math.cos(a) * 1260,
          vy: Math.sin(a) * 1260,
          angle: a,
          spin: 0,
          radius: 11,
          damage: 12,
          color: 0x38bdf8,
          coreColor: 0xf0f9ff,
          life: 1.25,
          heavy: false,
          stunSec: 0.18,
          tag: 'GHIM BĂNG!',
          trail: [],
        });
      }
      ctx.spawnAuraRing(ai.x + dir * 24, ai.y - 62, 0x38bdf8, 72);
      ctx.playShoot(true);
      break;
    }
    case 'shurunji': {
      ctrl.setStatus('E: ẢNH BỘ · TÀNG HÌNH!', 1.5);
      ctrl.shurunjiStealthTimer = 2.0;
      const startX = ai.x;
      const destX = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x + dir * 82));
      ctx.setAiState('skillE', 0.36, 0.24);
      ctx.setAiPosition(destX, ai.y, 0, 0, (-dir) as 1 | -1);
      ctrl.slashes.push({ x1: startX, y1: ai.y - 48, x2: destX, y2: ai.y - 48, color: 0xf43f5e, width: 18, life: 0.34, maxLife: 0.34 });
      ctrl.slashes.push({ x1: player.x - 50, y1: player.y - 95, x2: player.x + 50, y2: player.y - 8, color: 0xfda4af, width: 10, life: 0.3, maxLife: 0.3 });
      ctx.spawnAuraRing(destX, ai.y - 48, 0xf43f5e, 105);
      ctx.playDash();
      if (Math.abs(player.x - destX) <= 135) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(21, dir * 240, -100, true, ctrl.computeDiminishedPlayerStun(0.4), 'ẢNH TRẢM!');
      }
      break;
    }
    case 'mogolle': {
      ctrl.setStatus('E: LĂNG KÍNH THIÊN HỎA!', 1.4);
      ctx.setAiState('skillE', 0.44);
      const beamEnd = Math.max(ctx.arenaLeft + 40, Math.min(ctx.arenaRight - 40, ai.x + dir * 860));
      ctrl.slashes.push({ x1: ai.x + dir * 30, y1: ai.y - 56, x2: beamEnd, y2: ai.y - 56, color: 0xf97316, width: 22, life: 0.38, maxLife: 0.38 });
      ctrl.slashes.push({ x1: ai.x + dir * 30, y1: ai.y - 56, x2: beamEnd, y2: ai.y - 56, color: 0xa855f7, width: 10, life: 0.34, maxLife: 0.34 });
      ctx.spawnAuraRing(player.x, player.y - 48, 0xf97316, 125);
      ctx.addShake(10);
      ctx.playBurst();
      if (pointToSegDist(player.x, player.y - 48, ai.x + dir * 30, ai.y - 56, beamEnd, ai.y - 56) <= 68) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(26, -dir * 220, -120, true, ctrl.computeDiminishedPlayerStun(0.55), 'THIÊN HỎA!');
      }
      break;
    }
  }
}

export function daiCast_castSignatureQ(ctrl: DuelAiController, ctx: DuelUpdateContext, dir: 1 | -1, _dist: number) : void {

  const { ai, player } = ctx;
  const def = CHARACTER_DEFINITIONS[ctrl.opponentId];
  if (ctrl.opponentId !== 'kensei') ctrl.energy = 0;
  ctrl.skillQCd = def.stats.baseCdQ * def.stats.cooldownMult * 1.15;
  ctx.spawnAuraRing(ai.x, ai.y - 52, def.palette.slashCore, 155);
  ctx.pushEvent(`${def.name} TUNG TUYỆT CHIÊU [Q]!`);
  ctx.playBurst();
  const shared = ctx.castSharedSkill('Q', dir);
  if (shared) {
    ctrl.setStatus(shared.label, 1.2);
    ctrl.sharedSkillLockTimer = shared.duration;
    return;
  }

  switch (ctrl.opponentId) {
    case 'ronin': {
      // Real Ronin Q: Jump high -> summon 15 curved flaming swords -> rain down -> ground stun slam!
      ctrl.setStatus('Q: VẠN KIẾM HỎA TRẬN (15 KIẾM)!', 2.4);
      ctx.setAiState('skillQ', 2.1, 0.4);
      ctrl.roninQ = { active: true, phase: 'rise', timer: 0, swordsSummoned: 15, swordLaunchAcc: 0, hoverSwords: [] };
      break;
    }
    case 'mujinkafu': {
      ctrl.setStatus('Q: VÔ HÌNH TRẢM!', 2.2);
      ctx.setAiState('mujinkafuUltDraw', 0.85, 0.72);
      const cx = player.x;
      const cy = player.y - 48;
      const s1 = { x1: cx - 185, y1: cy - 110, x2: cx + 185, y2: cy + 95, replayed: false, hitDone: false };
      const s2 = { x1: cx + 185, y1: cy - 110, x2: cx - 185, y2: cy + 95, replayed: false, hitDone: false };
      const s3 = { x1: cx - 210, y1: cy + 12, x2: cx + 210, y2: cy - 18, replayed: false, hitDone: false };
      const s4 = { x1: cx - 45, y1: cy - 150, x2: cx + 55, y2: cy + 110, replayed: false, hitDone: false };
      ctrl.mujinkafuQ = {
        active: true,
        phase: 'carve',
        timer: 0,
        strokes: [s1, s2, s3, s4],
        intersections: [
          { x: cx, y: cy - 6 },
          { x: cx + 12, y: cy + 2 },
        ],
        replayIdx: 0,
        replayAcc: 0,
      };
      break;
    }
    case 'kazetsu': {
      ctrl.setStatus('Q: CUỒNG PHONG CỬU THIÊN!', 2.0);
      ctrl.kazetsuWindTimer = 3.5;
      ctx.setAiState('kazetsuStormSlash', 1.55, 0.35);
      ctrl.kazetsuQ = { active: true, cx: player.x, timer: 0, duration: 1.5, slashesLeft: 5, slashAcc: 0.15, hitCd: 0 };
      break;
    }
    case 'juraen': {
      ctrl.setStatus('Q: RADAR PHI GIÁO!', 1.5);
      ctrl.juraenForm = 'lance';
      ctrl.juraenHasLance = true;
      ctx.setAiState('juraenAimQ', 0.55);
      ctrl.juraenQWindup = {
        active: true,
        timer: 0.48,
        facing: dir,
        radarAngle: Math.atan2(player.y - 78 - (ai.y - 54), player.x - ai.x),
      };
      break;
    }
    case 'aether': {
      ctrl.setStatus('Q: VÒM BÃO THIÊN LÔI!', 2.5);
      ctrl.aetherShieldTimer = 3.8;
      ctx.setAiState('aetherStormQ', 0.85);
      for (let k = -1; k <= 2; k++) {
        ctrl.lightningStrikes.push({
          x: Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x + k * 115)),
          delay: 0.5 + (k + 1) * 0.22,
          maxDelay: 0.5 + (k + 1) * 0.22,
          activeTime: 0.24,
          damage: 26,
          hitDone: false,
          seed: Math.random() * 100,
        });
      }
      break;
    }
    case 'alkone': {
      ctrl.setStatus('Q: HUYẾT NỘ BÙNG NỔ!', 2.5);
      ctrl.alkoneRageTimer = 4.5;
      const startX = ai.x;
      const dashX = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x + dir * 75));
      ctx.setAiState('alkoneUltDash', 0.46, 0.28);
      ctx.setAiPosition(dashX, ctx.groundY, dir * 180, 0, (-dir) as 1 | -1);
      ctrl.slashes.push({ x1: startX, y1: ai.y - 46, x2: dashX, y2: ctx.groundY - 46, color: 0xf43f5e, width: 20, life: 0.38, maxLife: 0.38 });
      ctrl.slashes.push({ x1: player.x - 55, y1: player.y - 95, x2: player.x + 55, y2: player.y - 5, color: 0xfef08a, width: 10, life: 0.35, maxLife: 0.35 });
      ctrl.slashes.push({ x1: player.x + 55, y1: player.y - 95, x2: player.x - 55, y2: player.y - 5, color: 0xf43f5e, width: 10, life: 0.35, maxLife: 0.35 });
      if (pointToSegDist(player.x, player.y - 48, startX, ai.y - 48, dashX, ctx.groundY - 48) <= 68) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(32, dir * 340, -170, true, ctrl.computeDiminishedPlayerStun(0.4), 'HUYẾT NỘ!');
      }
      break;
    }
    case 'chind': {
      ctrl.setStatus('Q: ANH ĐÀO ĐOẠT HỒN!', 2.0);
      ctrl.chindSwordMode = true;
      const petals: Array<{ x: number; y: number; vx: number; vy: number; rot: number }> = [];
      for (let i = 0; i < 14; i++) {
        petals.push({
          x: ai.x + (Math.random() - 0.5) * 420,
          y: ctx.groundY - 70 - Math.random() * 190,
          vx: (Math.random() - 0.5) * 45,
          vy: 28 + Math.random() * 32,
          rot: Math.random() * Math.PI * 2,
        });
      }
      ctrl.chindQ = { active: true, petals, blinksLeft: 3, blinkTimer: 0.14 };
      break;
    }
    case 'gnyx': {
      ctrl.setStatus('Q: SÂN KHẤU RỐI MA!', 2.4);
      ctrl.gnyxStageTimer = 3.6;
      ctx.setAiState('gnyxSkillQ', 0.72);
      ctrl.gnyxPuppetX = player.x + dir * 70;
      ctrl.gnyxPuppetY = ctx.groundY - 58;
      ctx.spawnAuraRing(player.x, ctx.groundY - 46, 0xd946ef, 165);
      if (Math.abs(player.x - ai.x) <= 520) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(30, -dir * 220, -160, true, ctrl.computeDiminishedPlayerStun(0.65), 'SÂN KHẤU RỐI!');
      }
      break;
    }
    case 'takayo':
    case 'oceanor':
    case 'huyiyang': {
      ctrl.newHeroes.castSkillQ(ctrl.opponentId, ctx, dir, (l, d) => ctrl.setStatus(l, d));
      break;
    }
    case 'kensei': {
      ctrl.wave2Heroes.castSkillQ('kensei', ctx, dir, (l, d) => ctrl.setStatus(l, d));
      ctrl.attackCd = 0;
      ctrl.sharedSkillLockTimer = KENSEI_Q.castDuration;
      break;
    }
    case 'chronos':
    case 'nagozae':
    case 'zhiming':
    case 'tfuneon':
    case 'takiiro':
    case 'pilera':
    case 'mscapetank':
    case 'lortencha': {
      ctrl.wave2Heroes.castSkillQ(ctrl.opponentId, ctx, dir, (l, d) => ctrl.setStatus(l, d));
      break;
    }
    case 'ruanguang': {
      ctrl.setStatus('Q: LĨNH VỰC THÁI DƯƠNG!', 2.4);
      ctx.setAiState('skillQ', 0.85, 0.35);
      ctx.spawnAuraRing(ai.x, ctx.groundY - 52, 0xfbbf24, 240);
      ctx.spawnAuraRing(ai.x, ctx.groundY - 32, 0xf97316, 175);
      ctx.addShake(14);
      // Expanding horizontal solar wave arrows from Ruanguang (NOT sky lightning!)
      for (const side of [-1, 1] as const) {
        ctrl.projectiles.push({
          kind: 'bullet',
          x: ai.x + side * 36,
          y: ai.y - 54,
          vx: side * 980,
          vy: 0,
          angle: side === 1 ? 0 : Math.PI,
          spin: 0,
          radius: 18,
          damage: 22,
          color: 0xf59e0b,
          coreColor: 0xfef9c3,
          life: 0.8,
          heavy: true,
          stunSec: 0.5,
          tag: 'THÁI DƯƠNG!',
          trail: [],
        });
      }
      if (Math.abs(player.x - ai.x) <= 220) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(27, dir * 280, -180, true, ctrl.computeDiminishedPlayerStun(0.75), 'THÁI DƯƠNG CHOÁNG!');
      }
      break;
    }
    case 'onukatome': {
      ctrl.setStatus('Q: TINH QUANG GHIM & QUỸ ĐẠO!', 2.2);
      ctx.setAiState('skillQ', 0.72, 0.2);
      const qOriginX = ai.x + dir * 28;
      const qOriginY = ai.y - 62;
      const qEndX = ai.x + dir * 1080;
      const qEndY = qOriginY;
      ctrl.slashes.push({ x1: qOriginX, y1: qOriginY, x2: qEndX, y2: qEndY, color: 0x38bdf8, width: 12, life: 0.42, maxLife: 0.42 });
      ctx.playShoot(true);
      // Only spawn converging follow-up arrows if the piercing Q arrow actually hits the player!
      const hitQ = pointToSegDist(player.x, player.y - 48, qOriginX, qOriginY, qEndX, qEndY) <= 82;
      if (!hitQ || player.invincibleTimer > 0) {
        if (hitQ && player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        break;
      }
      ctx.spawnAuraRing(player.x, player.y - 48, 0x38bdf8, 125);
      const convergeAngles = [-2.55, -2.1, -0.58];
      for (const a of convergeAngles) {
        const sx = Math.max(ctx.arenaLeft + 55, Math.min(ctx.arenaRight - 55, player.x + Math.cos(a) * 340));
        const sy = Math.max(80, player.y - 48 + Math.sin(a) * 280);
        const dirA = Math.atan2(player.y - 48 - sy, player.x - sx);
        ctrl.projectiles.push({
          kind: 'bullet',
          x: sx,
          y: sy,
          vx: Math.cos(dirA) * 1120,
          vy: Math.sin(dirA) * 1120,
          angle: dirA,
          spin: 0,
          radius: 16,
          damage: 20,
          color: 0x38bdf8,
          coreColor: 0xffffff,
          life: 0.85,
          heavy: true,
          stunSec: 0.55,
          tag: 'QUỸ ĐẠO ĐÓNG BĂNG!',
          trail: [],
        });
      }
      break;
    }
    case 'shurunji': {
      ctrl.setStatus('Q: ĐOẠN KHÔNG THIÊN TRẢM · TÀNG HÌNH!', 2.4);
      ctrl.shurunjiStealthTimer = 2.5;
      const startX = ai.x;
      const dashX = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x + dir * 110));
      ctx.setAiState('skillQ', 0.68, 0.42);
      ctx.setAiPosition(dashX, ctx.groundY, 0, 0, (-dir) as 1 | -1);
      ctrl.slashes.push({ x1: startX, y1: ai.y - 48, x2: dashX, y2: ctx.groundY - 48, color: 0xf43f5e, width: 22, life: 0.44, maxLife: 0.44 });
      ctrl.slashes.push({ x1: player.x - 95, y1: player.y - 115, x2: player.x + 95, y2: player.y + 5, color: 0xc084fc, width: 14, life: 0.42, maxLife: 0.42 });
      ctrl.slashes.push({ x1: player.x + 95, y1: player.y - 115, x2: player.x - 95, y2: player.y + 5, color: 0xf43f5e, width: 14, life: 0.42, maxLife: 0.42 });
      ctx.spawnAuraRing(player.x, player.y - 48, 0xf43f5e, 165);
      ctx.addShake(14);
      if (Math.abs(player.x - dashX) <= 195 || pointToSegDist(player.x, player.y - 48, startX, ai.y - 48, dashX, ctx.groundY - 48) <= 84) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(30, dir * 300, -160, true, ctrl.computeDiminishedPlayerStun(0.7), 'ĐOẠN KHÔNG!');
      }
      break;
    }
    case 'mogolle': {
      ctrl.setStatus('Q: SIÊU TÂN TINH BÙNG NỔ!', 2.3);
      ctx.setAiState('skillQ', 0.82, 0.25);
      const burstX = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x));
      const burstY = ctx.groundY - 54;
      ctx.spawnAuraRing(burstX, burstY, 0xa855f7, 210);
      ctx.spawnAuraRing(burstX, burstY, 0xf97316, 130);
      ctx.addShake(15);
      for (const ang of [Math.PI, 0, Math.PI * 0.75, Math.PI * 0.25]) {
        const speed = ang === Math.PI || ang === 0 ? 780 : 640;
        ctrl.projectiles.push({
          kind: 'bullet',
          x: burstX + Math.cos(ang) * 28,
          y: burstY - 12 + Math.sin(ang) * 24,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed * 0.45,
          angle: ang,
          spin: 14,
          radius: 19,
          damage: 20,
          color: ang % Math.PI === 0 ? 0xf97316 : 0xa855f7,
          coreColor: 0xfef08a,
          life: 0.72,
          heavy: true,
          stunSec: 0.55,
          tag: 'SIÊU TÂN TINH!',
          trail: [],
        });
      }
      if (Math.abs(player.x - ai.x) <= 560) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(25, -dir * 220, -150, true, ctrl.computeDiminishedPlayerStun(0.65), 'HỎA TINH NỔ!');
      }
      break;
    }
  }
}
