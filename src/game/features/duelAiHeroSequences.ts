import { pointToSegDist, type DuelAiController, type DuelUpdateContext } from './duelAi';
import { KAZETSU_CC } from '../heroes/kazetsu';
import { DENRAI_E } from '../heroes/denrai';
import { JURAEN_E_ATTACK_SPEED_SECONDS, JURAEN_E_STUN_SEC } from '../heroes/juraen';

export function daiSeq_updateActiveHeroSequences(ctrl: DuelAiController, ctx: DuelUpdateContext) : boolean {

  const { dt, clock, ai, player } = ctx;
  const dir: 1 | -1 = player.x >= ai.x ? 1 : -1;

  // 1. RONIN Q — Authentic Aerial Jump + Hover + 10 Flaming Curved Swords + Ground Slam!
  if (ctrl.roninQ.active) {
    const rq = ctrl.roninQ;
    rq.timer += dt;
    if (rq.phase === 'rise') {
      const t = Math.min(1, rq.timer / 0.28);
      const curY = ctx.groundY - 225 * Math.sin(t * Math.PI * 0.5);
      ctx.setAiPosition(ai.x, curY, 0, 0, dir);
      if (t >= 1) {
        rq.phase = 'hover';
        rq.timer = 0;
        rq.swordLaunchAcc = 0;
        // Summon 15 curved flaming swords fanned overhead!
        rq.hoverSwords = [];
        for (let i = 0; i < 15; i++) {
          const frac = (i / 14) * 2 - 1; // -1..1
          rq.hoverSwords.push({
            offsetX: frac * 145,
            offsetY: -92 - (1 - Math.abs(frac)) * 52,
            angle: Math.atan2(player.y - 45 - (curY - 88), player.x - (ai.x + frac * 145)),
            launched: false,
          });
        }
        ctx.spawnAuraRing(ai.x, curY - 45, 0xf97316, 150);
        ctx.playBurst();
      }
    } else if (rq.phase === 'hover') {
      const hoverY = ctx.groundY - 225 + Math.sin(clock * 8) * 6;
      ctx.setAiPosition(ai.x, hoverY, 0, 0, dir);
      rq.swordLaunchAcc += dt;
      if (rq.swordLaunchAcc >= 0.085) {
        rq.swordLaunchAcc = 0;
        const nextSw = rq.hoverSwords.find((s) => !s.launched);
        if (nextSw) {
          nextSw.launched = true;
          const sx = ai.x + nextSw.offsetX;
          const sy = hoverY + nextSw.offsetY;
          const aimX = player.x + (Math.random() - 0.5) * 95;
          const aimY = ctx.groundY - 20;
          const ang = Math.atan2(aimY - sy, aimX - sx);
          ctrl.projectiles.push({
            kind: 'sword',
            x: sx,
            y: sy,
            vx: Math.cos(ang) * 1080,
            vy: Math.sin(ang) * 1080,
            angle: ang,
            spin: 0,
            radius: 18,
            damage: 11,
            color: 0xf97316,
            coreColor: 0xfef08a,
            life: 1.1,
            heavy: false,
            stunSec: 0,
            tag: 'VẠN KIẾM!',
            trail: [],
          });
          ctx.playSlash(2);
        } else if (rq.timer > 1.05) {
          rq.phase = 'slam';
          rq.timer = 0;
          ctx.setAiState('airAttack2', 0.42);
        }
      }
    } else if (rq.phase === 'slam') {
      const nextY = Math.min(ctx.groundY, ai.y + 1350 * dt);
      ctx.setAiPosition(ai.x, nextY, 0, 0, dir);
      if (nextY >= ctx.groundY - 1) {
        rq.active = false;
        rq.hoverSwords = [];
        ctrl.roninResistTimer = 3.0;
        ctx.spawnAuraRing(ai.x, ctx.groundY - 12, 0xfef08a, 240);
        ctx.addShake(22);
        ctx.playBurst();
        if (Math.abs(player.x - ai.x) <= 230 && Math.abs(player.y - ctx.groundY) <= 120) {
          if (player.invincibleTimer > 0) {
            ctx.triggerPlayerPerfectDodge();
          } else {
            const stun = ctrl.computeDiminishedPlayerStun(0.85);
            ctx.damagePlayer(28, Math.sign(player.x - ai.x || 1) * 420, -240, true, stun, 'HỎA TRẬN CHẤN ĐỊA!');
          }
        }
      }
    }
    return true;
  }

  // 2. KAZETSU Q — Authentic Spinning Funnel Tornado + Kazetsu Dashing Crisscross Through the Storm!
  if (ctrl.kazetsuQ.active) {
    const kq = ctrl.kazetsuQ;
    kq.timer += dt;
    kq.hitCd = Math.max(0, kq.hitCd - dt);
    kq.slashAcc += dt;
    if (kq.slashesLeft > 0 && kq.slashAcc >= 0.2) {
      kq.slashAcc = 0;
      kq.slashesLeft--;
      const side: 1 | -1 = kq.slashesLeft % 2 === 0 ? 1 : -1;
      const nx = kq.cx + side * (75 + Math.random() * 55);
      const ny = ctx.groundY - 65 - Math.random() * 95;
      ctrl.slashes.push({
        x1: ai.x,
        y1: ai.y - 45,
        x2: nx,
        y2: ny - 45,
        color: 0xbef264,
        width: 12,
        life: 0.24,
        maxLife: 0.24,
      });
      ctx.setAiState('kazetsuStormSlash', 0.22, 0.22);
      ctx.setAiPosition(nx, ny, 0, 0, (-side) as 1 | -1);
      ctx.playSlash(3);
      if (Math.abs(player.x - kq.cx) <= 165 && kq.hitCd <= 0) {
        kq.hitCd = 0.24;
        if (player.invincibleTimer > 0) {
          ctx.triggerPlayerPerfectDodge();
        } else {
          const isFinal = kq.slashesLeft === 0;
          const stun = isFinal ? ctrl.computeDiminishedPlayerStun(KAZETSU_CC.finalStun) : 0;
          ctx.damagePlayer(isFinal ? 20 : 10, dir * (isFinal ? 360 : 80), isFinal ? -240 : -110, isFinal, stun, 'CUỒNG PHONG!');
        }
      }
    }
    if (kq.timer >= kq.duration) {
      kq.active = false;
      ctx.setAiPosition(kq.cx - dir * 65, ctx.groundY, 0, 0, dir);
      ctrl.kazetsuWindTimer = 4.0;
    }
    return true;
  }

  // 3. AETHER E — Sweeping 180° Jagged Lightning Beam!
  if (ctrl.aetherBeam.active) {
    const ab = ctrl.aetherBeam;
    ab.timer += dt;
    ab.hitCd = Math.max(0, ab.hitCd - dt);
    const t = Math.min(1, ab.timer / ab.duration);
    // Sweeps gracefully from ground-level front up across the sky!
    ab.angle = ab.dir === 1 ? -0.05 - t * 1.65 : Math.PI + 0.05 + t * 1.65;
    if (ab.hitCd <= 0 && ab.timer > 0.22) {
      const ox = ai.x + ab.dir * 24;
      const oy = ai.y - 54;
      const ex = ox + Math.cos(ab.angle) * 460;
      const ey = oy + Math.sin(ab.angle) * 460;
      if (pointToSegDist(player.x, player.y - 48, ox, oy, ex, ey) <= 44) {
        ab.hitCd = 0.28;
        if (player.invincibleTimer > 0) {
          ctx.triggerPlayerPerfectDodge();
        } else {
          ctx.damagePlayer(14, ab.dir * 180, -80, false, 0, 'LÔI QUANG!');
        }
      }
    }
    if (ab.timer >= ab.duration) ab.active = false;
    return true;
  }

  // 4. DENRAI E — Coin Toss + Stealth + Ricochet Shot! & Q Low Back-Hop 6-Shot Barrage!
  if (ctrl.denraiCoin.active) {
    const dc = ctrl.denraiCoin;
    dc.timer += dt;
    dc.vy += DENRAI_E.coinGravity * dt;
    dc.y += dc.vy * dt;
    if (!dc.shot && dc.timer >= 0.42) {
      dc.shot = true;
      ctx.setAiState('denraiShoot', 0.3);
      ctx.playShoot(true);
      const gx = ai.x + dir * 24;
      const gy = ai.y - 52;
      dc.ricochetBeam = { x1: gx, y1: gy, cx: dc.x, cy: dc.y, x2: player.x, y2: player.y - 48, life: 0.34 };
      ctx.spawnAuraRing(dc.x, dc.y, 0xfef08a, 78);
      // Fire high-speed Venom Ricochet bullet from coin to player!
      const rdx = player.x - dc.x;
      const rdy = player.y - 48 - dc.y;
      const rlen = Math.hypot(rdx, rdy) || 1;
      ctrl.projectiles.push({
        kind: 'bullet',
        x: dc.x,
        y: dc.y,
        vx: (rdx / rlen) * 1400,
        vy: (rdy / rlen) * 1400,
        angle: Math.atan2(rdy, rdx),
        spin: 0,
        radius: 15,
        damage: 24,
        color: 0x22c55e,
        coreColor: 0xfef08a,
        life: 1.0,
        heavy: true,
        stunSec: 0,
        tag: 'ĐẠN ĐỘC PHẢN XẠ!',
        trail: [],
      });
      dc.active = false;
    } else if (dc.timer >= DENRAI_E.coinLifetime || dc.y >= ctx.groundY) {
      dc.active = false;
    }
  }


  // 5. ALKONE E — Follow-up Blink Strike onto thrown daggers!
  if (ctrl.alkonePendingBlinkTimer > 0) {
    ctrl.alkonePendingBlinkTimer -= dt;
    if (ctrl.alkonePendingBlinkTimer <= 0 && ctrl.alkoneDaggers.length > 0) {
      const best = ctrl.alkoneDaggers.reduce((a, b) =>
        Math.abs(a.x - player.x) < Math.abs(b.x - player.x) ? a : b
      );
      ctrl.slashes.push({
        x1: ai.x,
        y1: ai.y - 46,
        x2: best.x,
        y2: ctx.groundY - 46,
        color: 0xf43f5e,
        width: 14,
        life: 0.28,
        maxLife: 0.28,
      });
      ctx.setAiState('alkoneBlinkStrike', 0.34, 0.18);
      ctx.setAiPosition(best.x, ctx.groundY, 0, 0, player.x >= best.x ? 1 : -1);
      ctx.spawnAuraRing(best.x, ctx.groundY - 46, 0xf43f5e, 95);
      ctx.playDash();
      if (Math.abs(player.x - best.x) <= 105 && Math.abs(player.y - ctx.groundY) <= 100) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(20, dir * 240, -110, true, ctrl.computeDiminishedPlayerStun(0.55), 'PHI ĐAO ÁM SÁT!');
      }
    }
  }

  // 6. CHIND E — Radar Windup -> Wavy Interlocking Fire Chain-Spear! & Q Sakura Petal Blinks!
  if (ctrl.chindE.active) {
    ctrl.chindE.timer -= dt;
    ctrl.chindE.angle = Math.atan2(player.y - 50 - (ai.y - 52), player.x - ai.x);
    if (ctrl.chindE.timer <= 0) {
      ctrl.chindE.active = false;
      const ox = ai.x + ctrl.chindE.facing * 18;
      const oy = ai.y - 52;
      const ex = Math.max(ctx.arenaLeft + 40, Math.min(ctx.arenaRight - 40, ox + Math.cos(ctrl.chindE.angle) * 500));
      const ey = Math.min(ctx.groundY - 8, oy + Math.sin(ctrl.chindE.angle) * 500);
      ctrl.chindE.firedChain = { x1: ox, y1: oy, x2: ex, y2: ey, life: 0.42 };
      ctx.setAiState('chindFireE', 0.42);
      ctx.playShoot(true);
      ctx.addShake(14);
      if (pointToSegDist(player.x, player.y - 48, ox, oy, ex, ey) <= 46) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(28, ctrl.chindE.facing * 360, -150, true, ctrl.computeDiminishedPlayerStun(0.55), 'XÍCH THƯƠNG HỎA!');
      }
    }
    return true;
  }

  if (ctrl.chindQ.active) {
    ctrl.chindQ.blinkTimer -= dt;
    if (ctrl.chindQ.blinkTimer <= 0) {
      if (ctrl.chindQ.blinksLeft > 0) {
        ctrl.chindQ.blinksLeft--;
        ctrl.chindQ.blinkTimer = 0.28;
        const destX = Math.max(
          ctx.arenaLeft + 80,
          Math.min(ctx.arenaRight - 80, player.x + (ctrl.chindQ.blinksLeft % 2 === 0 ? 95 : -95))
        );
        ctrl.slashes.push({
          x1: ai.x,
          y1: ai.y - 48,
          x2: destX,
          y2: ctx.groundY - 48,
          color: 0xf472b6,
          width: 14,
          life: 0.3,
          maxLife: 0.3,
        });
        ctx.setAiState('chindPetalSlash', 0.26, 0.2);
        ctx.setAiPosition(destX, ctx.groundY, 0, 0, player.x >= destX ? 1 : -1);
        ctx.playSlash(4);
        if (Math.abs(player.x - destX) <= 135) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(18, dir * 200, -120, true, 0, 'ANH ĐÀO TRẢM!');
        }
      } else {
        ctrl.chindQ.active = false;
      }
    }
    return true;
  }

  // 7. G-NYX Marionette Puppet Throw & Chain-Snap Pull!
  if (ctrl.opponentId === 'gnyx') {
    if (ctrl.gnyxPuppetX === 0) {
      ctrl.gnyxPuppetX = ai.x + ai.facing * 95;
      ctrl.gnyxPuppetY = ctx.groundY - 56;
    }
    if (ctrl.gnyxAction.mode === 'throw') {
      ctrl.gnyxAction.timer += dt;
      const t = Math.min(1, ctrl.gnyxAction.timer / ctrl.gnyxAction.duration);
      ctrl.gnyxPuppetX += (ctrl.gnyxAction.targetX - ctrl.gnyxPuppetX) * Math.min(1, dt * 11);
      ctrl.gnyxPuppetY = ctx.groundY - 56 - Math.sin(t * Math.PI) * 55;
      if (t >= 1) {
        ctrl.gnyxAction.mode = 'pull';
        ctrl.gnyxAction.timer = 0;
        ctrl.gnyxAction.duration = 0.28;
        ctrl.gnyxAction.hitDone = false;
        ctx.spawnAuraRing(ctrl.gnyxPuppetX, ctrl.gnyxPuppetY, 0xd946ef, 95);
        ctx.playSlash(3);
      }
    } else if (ctrl.gnyxAction.mode === 'pull') {
      ctrl.gnyxAction.timer += dt;
      const t = Math.min(1, ctrl.gnyxAction.timer / ctrl.gnyxAction.duration);
      ctrl.gnyxPuppetX += (ai.x + ai.facing * 65 - ctrl.gnyxPuppetX) * Math.min(1, dt * 14);
      ctrl.gnyxPuppetY = ctx.groundY - 54;
      if (!ctrl.gnyxAction.hitDone && pointToSegDist(player.x, player.y - 48, ai.x, ai.y - 48, ctrl.gnyxPuppetX, ctrl.gnyxPuppetY) <= 44) {
        ctrl.gnyxAction.hitDone = true;
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(24, -dir * 260, -110, true, ctrl.computeDiminishedPlayerStun(0.55), 'KẸP CHỈ!');
      }
      if (t >= 1) ctrl.gnyxAction.mode = 'orbit';
    } else {
      const desiredX = player.x + (ai.x < player.x ? 95 : -95);
      ctrl.gnyxPuppetX += (desiredX - ctrl.gnyxPuppetX) * Math.min(1, dt * 3.2);
      ctrl.gnyxPuppetY = ctx.groundY - 54 + Math.sin(clock * 4.5) * 14;
      ctrl.gnyxPuppetAttackCd -= dt;
      if (ctrl.gnyxPuppetAttackCd <= 0 && Math.abs(ctrl.gnyxPuppetX - player.x) < 115) {
        ctrl.gnyxPuppetAttackCd = 2.2;
        ctrl.slashes.push({
          x1: ctrl.gnyxPuppetX - 42,
          y1: ctrl.gnyxPuppetY - 22,
          x2: ctrl.gnyxPuppetX + 42,
          y2: ctrl.gnyxPuppetY + 22,
          color: 0xd946ef,
          width: 8,
          life: 0.22,
          maxLife: 0.22,
        });
        if (Math.abs(player.x - ctrl.gnyxPuppetX) <= 82) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(14, Math.sign(player.x - ctrl.gnyxPuppetX || 1) * 160, -70, false, 0, 'RỐI CẮT!');
        }
      }
    }
  }

  // 8. JURAEN E Parabolic Leap Dive, Cannon Hook Chain, & Q Radar Windup -> Spear Throw!
  if (ctrl.aiLeap.active) {
    ctrl.aiLeap.timer += dt;
    const t = Math.min(1, ctrl.aiLeap.timer / ctrl.aiLeap.duration);
    const cx = ctrl.aiLeap.startX + (ctrl.aiLeap.targetX - ctrl.aiLeap.startX) * t;
    const cy =
      ctrl.aiLeap.startY + (ctx.groundY - ctrl.aiLeap.startY) * t - 4 * ctrl.aiLeap.peakHeight * t * (1 - t);
    const face: 1 | -1 = ctrl.aiLeap.targetX >= ctrl.aiLeap.startX ? 1 : -1;
    ctx.setAiPosition(cx, cy, 0, 0, face);
    if (t >= 1) {
      ctrl.aiLeap.active = false;
      ctx.setAiPosition(ctrl.aiLeap.targetX, ctx.groundY, 0, 0, face);
      ctx.setAiState('juraenLeapLand', 0.24);
      ctrl.sharedSkillLockTimer = 0.24;
      ctrl.juraenAttackSpeedTimer = JURAEN_E_ATTACK_SPEED_SECONDS;
      ctx.spawnAuraRing(ctrl.aiLeap.targetX, ctx.groundY - 18, 0x2dd4bf, 165);
      ctx.addShake(22);
      ctx.playBurst();
      if (Math.abs(player.x - ctrl.aiLeap.targetX) <= 155 && Math.abs(player.y - ctx.groundY) <= 110) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else {
          const pdir: 1 | -1 = player.x >= ctrl.aiLeap.targetX ? 1 : -1;
          ctx.damagePlayer(42, pdir * 540, -250, true, ctrl.computeDiminishedPlayerStun(JURAEN_E_STUN_SEC), 'THƯƠNG CHẤN!');
        }
      }
    }
    return true;
  }

  if (ctrl.juraenHook.active) {
    const hk = ctrl.juraenHook;
    hk.timer += dt;
    if (hk.phase === 'extend') {
      if (hk.timer >= hk.duration) {
        hk.phase = 'pull';
        hk.timer = 0;
        hk.duration = 0.24;
        hk.startX = ai.x;
      }
    } else {
      const t = Math.min(1, hk.timer / hk.duration);
      const destX = player.x - dir * 58;
      const curX = hk.startX + (destX - hk.startX) * t;
      hk.tipX = player.x;
      hk.tipY = player.y - 48;
      ctx.setAiPosition(curX, ctx.groundY, 0, 0, dir);
      if (t >= 1) {
        hk.active = false;
        ctrl.juraenForm = 'lance';
        ctx.spawnAuraRing(player.x, player.y - 48, 0x2dd4bf, 100);
        ctx.playSlash(4);
        if (Math.abs(player.x - curX) <= 95) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(26, dir * 240, -130, true, 0, 'MÓC XÍCH XUYÊN GIÁP!');
        }
      }
    }
    return true;
  }

  if (ctrl.juraenQWindup.active) {
    const jw = ctrl.juraenQWindup;
    jw.timer -= dt;
    jw.radarAngle = Math.atan2(player.y - 78 - (ai.y - 54), player.x - ai.x);
    if (jw.timer <= 0) {
      jw.active = false;
      ctrl.juraenHasLance = false;
      ctrl.juraenDisarmTimer = 4.2; // Fights with Dagger / Cannon briefly until retrieving spear!
      ctx.setAiState('juraenThrowQ', 0.42);
      ctrl.projectiles.push({
        kind: 'spear',
        x: ai.x + jw.facing * 28,
        y: ai.y - 54,
        vx: Math.cos(jw.radarAngle) * 1800,
        vy: Math.sin(jw.radarAngle) * 1800,
        angle: jw.radarAngle,
        spin: 0,
        radius: 16,
        damage: 34,
        color: 0x14b8a6,
        coreColor: 0xfef08a,
        life: 1.0,
        heavy: true,
        stunSec: 0.35,
        tag: 'PHI GIÁO!',
        isHeadshotSpear: true,
        gravity: 160,
        trail: [],
      });
      ctx.playShoot(true);
    }
    return true;
  }

  // 9. MUJINKAFU E Afterimage Return & Q Vô Hình Trảm (Blinks carving strokes -> Sheathe -> Directional Slash Replay!)
  if (ctrl.mujinkafuAfterimage) {
    ctrl.mujinkafuAfterimage.timer -= dt;
    if (ctrl.mujinkafuAfterimage.timer <= 0) {
      const img = ctrl.mujinkafuAfterimage;
      ctrl.mujinkafuAfterimage = null;
      ctrl.slashes.push({
        x1: ai.x,
        y1: ai.y - 48,
        x2: img.x,
        y2: img.y - 48,
        color: 0xf8fafc,
        width: 14,
        life: 0.28,
        maxLife: 0.28,
      });
      ctx.setAiState('mujinkafuVoidReturn', 0.28, 0.16);
      ctx.setAiPosition(img.x, ctx.groundY, 0, 0, player.x >= img.x ? 1 : -1);
      ctx.playSlash(4);
      if (pointToSegDist(player.x, player.y - 48, ai.x, ai.y - 48, img.x, img.y - 48) <= 44) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(22, dir * 240, -110, true, 0, 'ẢNH KIẾM CẮT!');
      }
    }
  }

  if (ctrl.mujinkafuQ.active) {
    const mq = ctrl.mujinkafuQ;
    mq.timer += dt;
    if (mq.phase === 'carve') {
      // Blink silhouette around player while carving invisible intersecting cuts!
      if (mq.timer >= 0.72) {
        mq.phase = 'replay';
        mq.timer = 0;
        mq.replayIdx = 0;
        mq.replayAcc = 0;
        ctx.setAiState('mujinkafuUltSheathe', 0.65, 0.25);
        ctx.setAiPosition(
          Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x - dir * 130)),
          ctx.groundY,
          0,
          0,
          dir
        );
        ctx.spawnFloatingText(ai.x, ai.y - 115, 'TÁCH — VÔ HÌNH TRẢM!', 0xffffff, 20);
        ctx.playBurst();
      }
    } else {
      mq.replayAcc += dt;
      if (mq.replayAcc >= 0.11) {
        mq.replayAcc = 0;
        if (mq.replayIdx < mq.strokes.length) {
          const st = mq.strokes[mq.replayIdx++];
          st.replayed = true;
          ctrl.slashes.push({
            x1: st.x1,
            y1: st.y1,
            x2: st.x2,
            y2: st.y2,
            color: 0xffffff,
            width: 14,
            life: 0.26,
            maxLife: 0.26,
          });
          ctx.playSlash(4);
          if (!st.hitDone && pointToSegDist(player.x, player.y - 48, st.x1, st.y1, st.x2, st.y2) <= 38) {
            st.hitDone = true;
            if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
            else ctx.damagePlayer(18, dir * 180, -90, true, 0, 'VÔ HÌNH TRẢM!');
          }
        } else if (mq.timer > 0.65) {
          mq.active = false;
          mq.strokes = [];
          mq.intersections = [];
        }
      }
    }
    return true;
  }

  return false;
}
