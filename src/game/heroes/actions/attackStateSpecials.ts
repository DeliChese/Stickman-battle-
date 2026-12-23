import type { StickmanGameEngine } from '../../engine';
import type { AttackSpec } from '../../attacks';
import type { Fighter } from '../../engineTypes';
import { PLAYER_ATTACKS } from '../../attacks';
import { sound } from '../../audio';



import { AODAWA_Q, aodawaLeapPoint } from '../aodawa';
import { LOBBY_DUMMY_X, MIN_AIR_Y } from '../../engineTypes';
import { computeRoninQCancelRefund } from '../../features/legacyHeroReset';

export function tickSpecialAttackState(eng: StickmanGameEngine, f: Fighter, spec: AttackSpec, dt: number): boolean {
  if (f.isPlayer && spec.state === 'chronosTimeStopQ') {
    eng.movePlayerDuringCast(f, dt, true);
    if (f.stateTime >= f.stateDuration) {
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }
  if (f.isPlayer && spec.state === 'aodawaAimQ') {
    eng.movePlayerDuringCast(f, dt, true);
    if (f.stateTime >= f.stateDuration) eng.cancelAodawaAim();
    return true;
  }
  if (f.isPlayer && eng.phase === 'playing' && spec.state === 'aodawaSkillQ') {
    eng.movePlayerDuringCast(f, dt, false);
    if (f.stateTime >= f.stateDuration) {
      if (f.aodawaColumnsLeft) {
        const vx = f.vx;
        eng.beginAttack(f, { ...PLAYER_ATTACKS.aodawaAimQ, duration: AODAWA_Q.aimSeconds - f.stateTime });
        f.vx = vx;
      } else {
        f.currentAttack = null;
        f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
      }
    }
    return true;
  }
  if (f.isPlayer && spec.state === 'achikoAimQ') {
    f.vx *= Math.pow(0.75, dt * 60);
    const aim = eng.achikoAimPoint();
    if (Math.abs(aim.x - f.x) > 3) f.facing = aim.x > f.x ? 1 : -1;
    eng.sonLam.prepare(aim);
    if (f.stateTime >= f.stateDuration) eng.releaseAchikoQ(aim);
    return true;
  }
  const s = f.attackSpeedScale;
  const activeStart = spec.activeStart / s;
  const activeEnd = spec.activeEnd / s;
  const _cancelAfter = spec.cancelAfter / s;
  if (spec.state === 'aodawaSkillE' && f.aodawaLeap) {
    const leap = f.aodawaLeap;
    if (leap.trackAim && !leap.blocked && f.stateTime < activeStart * 0.38) {
      leap.to.x = eng.aodawaLeapDestination(leap.from.x, f.facing, eng.getMouseWorldPos().x, leap.range);
    }
    leap.to.y = eng.aodawaLandingY(leap.to.x, leap.from.y);
    const next = aodawaLeapPoint(leap.from, leap.to, f.stateTime / activeStart);
    const nextX = leap.blocked ? f.x : next.x;
    const clearX = eng.limitAodawaMovement(f.x, nextX, Math.min(f.y, next.y));
    if (clearX !== nextX) {
      leap.blocked = true;
      leap.to.x = clearX;
    }
    f.x = clearX;
    f.y = Math.max(MIN_AIR_Y, next.y);
    f.vx = 0;
    f.vy = 0;
    if (f.stateTime >= activeStart) {
      f.y = eng.aodawaLandingY(f.x, leap.from.y);
      f.aodawaLeap = undefined;
    }
  } else if (spec.state === 'aodawaSkillQ' && !f.slashSpawned) {
    const surfaceY = eng.aodawaLandingY(f.x, f.y);
    if (f.stateTime >= activeStart) {
      f.y = surfaceY;
      f.vy = 0;
    } else if (surfaceY > f.y) {
      f.vy = (surfaceY - f.y) / Math.max(dt, activeStart - f.stateTime);
    }
  }
  const _vfxScale = f.isPlayer ? eng.stats.vfxScale : 1;

  // --- RONIN REWORKED Q KINEMATICS (Power 8/9: +40% Wide Map, 7s Hover Manual Cursor Aim, 90% CD Refund if Unfired!) ---
  if (spec.state === 'skillQ' || spec.state === 'airSkillQ') {
    const hoverY = eng.arena.groundY - 268;
    if (f.isPlayer && eng.characterId === 'ronin') {
      if (!f.roninSwordsSummoned && f.stateTime >= 0.08) {
        f.roninSwordsSummoned = true;
        eng.summonRoninTenSwords(f);
      }
      if (!eng.roninQSwordsFired && eng.roninAimingQTimer > 0) {
        f.y += (hoverY - f.y) * Math.min(1, dt * 8.5);
        f.vy = 0;
        f.vx *= 0.85;
        if (eng.hasMousePos && eng.phase === 'playing') {
          const mw = eng.getMouseWorldPos();
          if (Math.abs(mw.x - f.x) > 10) f.facing = mw.x >= f.x ? 1 : -1;
        }
        // Hold dramatic mid-air pointing pose cleanly
        f.stateTime = Math.min(f.stateTime, 0.56);
        eng.roninAimingQTimer = Math.max(0, eng.roninAimingQTimer - dt);
        if (eng.phase === 'lobby' && eng.roninAimingQTimer <= 6.15) {
          eng.fireRoninAimedSwords({ x: LOBBY_DUMMY_X, y: eng.arena.groundY - 48 });
        } else if (eng.roninAimingQTimer <= 0 && !eng.roninQSwordsFired) {
          // 7s expired without firing -> Swords dissipate, plunge to ground explosion & REFUND 90% Q CD!
          eng.flyingSwords = [];
          f.vy = 1480;
          f.vx = 0;
          if (eng.phase === 'playing') {
            eng.skillQCooldown = computeRoninQCancelRefund(eng.skillQCooldown);
          }
          eng.vfx.spawnFloatingText(f.x, f.y - 128, 'KHÔNG BẮN KIẾM — HOÀN 90% CD Q!', 0x4ade80, 21);
          eng.pushEvent('ultimate', 'KHÔNG BẮN 15 KIẾM — ĐÁP ĐẤT BÙNG NỔ & HOÀN 90% CD Q!');
        }
        return true;
      }
      if (eng.roninQSwordsFired && eng.roninQPostFireTimer > 0) {
        f.y += (hoverY - f.y) * Math.min(1, dt * 8.5);
        f.vy = 0;
        f.vx *= 0.85;
        eng.roninQPostFireTimer = Math.max(0, eng.roninQPostFireTimer - dt);
        return true;
      }
      // Plunge rapidly down to trigger ground landing explosion!
      if (!f.roninSlamTriggered) {
        f.vy = 1480;
        f.vx = 0;
        f.afterimageTimer += dt;
        if (f.afterimageTimer >= 0.03) {
          f.afterimageTimer = 0;
          eng.vfx.spawnAfterimage(f.joints, f.palette.slashMid, f.scale);
        }
        if (eng.isFighterGrounded(f)) {
          eng.triggerRoninQLandingStun(f);
          eng.targetZoom = 1;
          eng.stopEndedAttackAudio(f, spec);
          f.currentAttack = null;
          f.state = 'idle';
        }
        return true;
      }
      eng.targetZoom = 1;
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
      return true;
    }

    // Non-player (e.g. Duel AI) fallback Ronin Q kinematics
    const norm = f.stateTime / Math.max(0.01, f.stateDuration);
    if (norm < 0.68) {
      f.y += (hoverY - f.y) * Math.min(1, dt * 8.5);
      f.vy = 0;
      f.vx *= 0.85;
      if (!f.roninSwordsSummoned && norm >= 0.08) {
        f.roninSwordsSummoned = true;
        eng.summonRoninTenSwords(f);
      }
    } else if (!f.roninSlamTriggered) {
      f.vy = 1480;
      f.vx = 0;
      f.afterimageTimer += dt;
      if (f.afterimageTimer >= 0.03) {
        f.afterimageTimer = 0;
        eng.vfx.spawnAfterimage(f.joints, f.palette.slashMid, f.scale);
      }
    }
    if (f.stateTime >= f.stateDuration) {
      if (!f.roninSlamTriggered) eng.triggerRoninQLandingStun(f);
      eng.targetZoom = 1;
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  // --- CHIND E AIM (handled by real-time chindAimTimer) & FIRE E & GRAB THROW ---
  if (spec.state === 'chindAimE') {
    f.vx *= Math.pow(0.84, dt * 60);
    return true;
  }

  if (spec.state === 'chindFireE') {
    f.vx *= Math.pow(0.85, dt * 60);
    if (f.stateTime >= f.stateDuration) {
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  if (spec.state === 'chindGrabThrow') {
    f.vx *= Math.pow(0.84, dt * 60);
    const norm = f.stateTime / Math.max(0.01, f.stateDuration);
    if (norm >= 0.56 && eng.chindGrabbedEnemy) {
      // RELEASE & HURL ENEMY VIOLENTLY FORWARD!
      const thrown = eng.chindGrabbedEnemy;
      eng.chindGrabbedEnemy = null;
      thrown.state = 'thrown';
      thrown.stateTime = 0;
      thrown.vx = f.facing * 980;
      thrown.vy = -170;
      sound.playGrabThrow();
      eng.vfx.spawnSlash(f.x + f.facing * 24, f.y - 68, f.facing, 108, -1.2, 0.8, f.palette, 'arc', 1);
      eng.applyDirectDamage(f, thrown, Math.round(30 * eng.getEffectiveDamageMult()), true, true);
      eng.shakeIntensity = Math.max(eng.shakeIntensity, 14);
    }
    if (f.stateTime >= f.stateDuration) {
      if (eng.chindGrabbedEnemy) {
        eng.chindGrabbedEnemy.state = 'fall';
        eng.chindGrabbedEnemy = null;
      }
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  // --- AETHER BASIC POUCH THROW, 180° SWEEPING LIGHTNING BEAM (E), & 7s STORM SLAM (Q) ---
  if (spec.state === 'aetherThrow' || spec.state === 'aetherAirThrow') {
    f.vx *= Math.pow(0.86, dt * 60);
    if (!f.aetherPouchThrown && f.stateTime >= activeStart) {
      f.aetherPouchThrown = true;
      eng.spawnAetherMagicPouch(f, spec.state === 'aetherAirThrow');
    }
    if (f.stateTime >= f.stateDuration) {
      const cd = spec.recoveryCooldown * eng.getEffectiveCooldownMult();
      eng.attackCooldown = Math.max(eng.attackCooldown, cd);
      eng.attackMaxCooldown = cd;
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  if (spec.state === 'aetherBeamE') {
    f.vx *= Math.pow(0.82, dt * 60);
    const beamOriginX = f.joints.handR.x + Math.cos(eng.aetherBeamAngle) * 58;
    const beamOriginY = f.joints.handR.y + Math.sin(eng.aetherBeamAngle) * 58;
    const beamLen = 460;

    // Manual FULL 360° lightning circle sweep!
    // Hold LEFT MOUSE BUTTON (LMB) and rotate freely 360° around Aether (~1.35 rad/s, 5.8s completes a full circle!)
    const maxTurnSpeed = 1.35;
    if (eng.phase === 'playing') {
      if (eng.leftMouseDown && eng.hasMousePos) {
        const m = eng.getMouseWorldPos();
        const desired = Math.atan2(m.y - (f.y - 52), m.x - f.x);
        let diff = desired - eng.aetherBeamAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const step = Math.max(-maxTurnSpeed * dt, Math.min(maxTurnSpeed * dt, diff));
        eng.aetherBeamAngle += step;
      }
    } else {
      // Lobby preview only: smooth demonstration of the full 360° circle!
      const sweepT = Math.min(1, f.stateTime / Math.max(0.01, f.stateDuration));
      eng.aetherBeamAngle = (f.facing === 1 ? 0 : Math.PI) - sweepT * Math.PI * 2;
    }

    // Sustained high Magic Damage tick every 0.22s (+15% Magic Pen + 40% Slow for 2.0s!)
    eng.aetherBeamTickAcc += dt;
    if (eng.aetherBeamTickAcc >= 0.22 && f.stateTime >= activeStart) {
      eng.aetherBeamTickAcc = 0;
      const dx = Math.cos(eng.aetherBeamAngle);
      const dy = Math.sin(eng.aetherBeamAngle);
      let hitAny = false;
      const tickDmg = Math.round(21 * eng.getEffectiveDamageMult());
      for (const e of eng.targetableEnemies()) {
        if (e.state === 'death') continue;
        const ex = e.x;
        const ey = e.y - 48 * e.scale;
        const t = Math.max(0, Math.min(beamLen, (ex - beamOriginX) * dx + (ey - beamOriginY) * dy));
        const cx = beamOriginX + dx * t;
        const cy = beamOriginY + dy * t;
        if (Math.hypot(ex - cx, ey - cy) <= 56) {
          hitAny = true;
          eng.aetherBeamHitIds.add(e.id);
          e.slowTimer = Math.max(e.slowTimer, 2.0); // 40% Slow for 2.0 seconds!
          eng.applyMagicDamage(f, e, tickDmg, false, true, 0.15);
        }
      }
      if (hitAny) {
        eng.shakeIntensity = Math.max(eng.shakeIntensity, 5.5);
      }
    }

    // Final 110% Burst Shockwave at beam end (+15% Magic Pen!)
    if (!eng.aetherBeamBurstDone && f.stateTime >= f.stateDuration - 0.14) {
      eng.aetherBeamBurstDone = true;
      const dx = Math.cos(eng.aetherBeamAngle);
      const dy = Math.sin(eng.aetherBeamAngle);
      const endX = beamOriginX + dx * beamLen;
      const endY = beamOriginY + dy * beamLen;
      eng.vfx.spawnAuraRing(endX, endY, 0x38bdf8, 150);
      sound.playThunderStrike();
      eng.shakeIntensity = Math.max(eng.shakeIntensity, 15);
      const burstDmg = Math.round(52 * 1.1 * eng.getEffectiveDamageMult()); // 110% Burst!
      for (const e of eng.targetableEnemies()) {
        if (e.state === 'death') continue;
        const ex = e.x;
        const ey = e.y - 48 * e.scale;
        const t = Math.max(0, Math.min(beamLen, (ex - beamOriginX) * dx + (ey - beamOriginY) * dy));
        const cx = beamOriginX + dx * t;
        const cy = beamOriginY + dy * t;
        // Only burst enemies ACTUALLY inside the lightning beam path (never lock/pull enemies outside!)
        if (Math.hypot(ex - cx, ey - cy) <= 78) {
          e.slowTimer = Math.max(e.slowTimer, 2.0);
          eng.applyMagicDamage(f, e, burstDmg, true, false, 0.15, 'BÙNG NỔ 110%!');
        }
      }
    }

    if (f.stateTime >= f.stateDuration) {
      eng.aetherBeamTimer = 0;
      sound.stopChannel('channel_loop', 0.12);
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  if (spec.state === 'aetherStormQ') {
    f.vx *= Math.pow(0.8, dt * 60);
    const norm = f.stateTime / Math.max(0.01, f.stateDuration);
    if (!f.aetherStaffSlammed && norm >= 0.36) {
      f.aetherStaffSlammed = true;
      eng.aetherStormTimer = 7.0; // Full 7 seconds of Mid-Air Flight (W/S) + Impenetrable Dome + Storm Clouds!
      eng.aetherStormStrikeAcc = 0.44;
      // Lift Aether smoothly into mid-air flight immediately after slamming staff!
      f.y = Math.max(MIN_AIR_Y + 60, eng.arena.groundY - 145);
      f.vy = -120;
      sound.playStaffSlam();
      eng.shakeIntensity = Math.max(eng.shakeIntensity, 28);
      eng.screenFlashColor = 0xe0f2fe;
      eng.screenFlashAlpha = 0.38;
      eng.vfx.spawnAirPillar(f.x, eng.arena.groundY, f.palette, eng.stats.vfxScale * 1.25, true);
      eng.vfx.spawnGroundExplosion(f.x, eng.arena.groundY, f.facing, f.palette, true, eng.stats.vfxScale);
      eng.vfx.spawnAuraRing(f.x, eng.arena.groundY - 6, 0x38bdf8, 280);
      // Knock back & damage nearby enemies on ground slam!
      for (const e of eng.targetableEnemies()) {
        if (e.state === 'death') continue;
        if (Math.abs(e.x - f.x) <= 230) {
          const dir: 1 | -1 = e.x >= f.x ? 1 : -1;
          e.vx = dir * 480;
          e.vy = -210;
          eng.applyMagicDamage(f, e, Math.round(36 * eng.getEffectiveDamageMult()), true, false, 0);
        }
      }
    }
    if (f.stateTime >= f.stateDuration) {
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  // --- ALKONE E THROW ---
  if (spec.state === 'alkoneThrowE') {
    f.vx *= 0.84;
    if (!f.alkoneDaggerThrown && f.stateTime >= activeStart) {
      f.alkoneDaggerThrown = true;
      eng.spawnAlkoneThrownDagger(f);
    }
    if (f.stateTime >= f.stateDuration) {
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  // --- DENRAI SHOOT / AIR SHOOT ---
  if (spec.state === 'denraiShoot' || spec.state === 'denraiAirShoot') {
    f.vx *= Math.pow(0.86, dt * 60);
    if (!f.denraiShotFired && f.stateTime >= activeStart) {
      f.denraiShotFired = true;
      eng.fireDenraiShot(f, spec.state === 'denraiAirShoot');
    }
    if (f.stateTime >= f.stateDuration) {
      const cd = spec.recoveryCooldown * eng.stats.cooldownMult;
      eng.attackCooldown = Math.max(eng.attackCooldown, cd);
      eng.attackMaxCooldown = cd;
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  // --- DENRAI E: TOSS COIN + STEALTH ---
  if (spec.state === 'denraiTossCoin') {
    f.vx *= Math.pow(0.86, dt * 60);
    if (!f.denraiCoinTossed && f.stateTime >= activeStart) {
      f.denraiCoinTossed = true;
      eng.spawnDenraiCoin(f);
    }
    if (f.stateTime >= f.stateDuration) {
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  if (spec.state === 'takayoRocketPunchE') {
    eng.updateTakayoRocketPunch(f, spec, dt, activeStart, activeEnd);
    return true;
  }
  if (spec.state === 'juraenLeapDive' && !f.slashSpawned && f.stateTime >= f.stateDuration * 0.62) {
    f.slashSpawned = true;
    eng.vfx.spawnSlash(f.x + f.facing * 15, f.y - 61, f.facing, 128, -1.76, 1.27, f.palette, 'dive', eng.stats.vfxScale);
    sound.playJuraenLance(true);
  }

  // --- TFUNEON SWAT STATES: SMG Spray Q, Deep Shield Fortify E, Air Headbash E, Close Crush Q, Rifle Shot ---
  if (spec.state === 'tfuneonSmgSprayQ') {
    const move = eng.phase === 'playing' ? eng.getMoveInput() : 0;
    const smgSpd = eng.stats.moveSpeed * 0.84;
    if (move !== 0) {
      f.vx += (move * smgSpd - f.vx) * Math.min(1, dt * 14);
    } else {
      f.vx *= Math.pow(0.8, dt * 60);
    }
    if (eng.hasMousePos && eng.phase === 'playing') {
      const mw = eng.getMouseWorldPos();
      if (Math.abs(mw.x - f.x) > 10) f.facing = mw.x >= f.x ? 1 : -1;
    }
    if (!eng.tfuneon.smgActive) {
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  if (spec.state === 'tfuneonFortifyE') {
    const move = eng.phase === 'playing' ? eng.getMoveInput() : 0;
    const crawlSpd = eng.stats.moveSpeed * 0.32;
    if (move !== 0) {
      f.vx += (move * crawlSpd - f.vx) * Math.min(1, dt * 12);
    } else {
      f.vx *= Math.pow(0.75, dt * 60);
    }
    if (!eng.tfuneon.isFortifying()) {
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }

  if (
    spec.state === 'tfuneonAirHeadbashE' ||
    spec.state === 'tfuneonCloseCrushQ' ||
    spec.state === 'tfuneonShockE' ||
    spec.state === 'tfuneonRifleShot' ||
    spec.state === 'tfuneonAirRifle' ||
    spec.state === 'veldrisShoot' ||
    spec.state === 'veldrisAirShoot' ||
    spec.state === 'veldrisPierceShot' ||
    spec.state === 'veldrisSkillE' ||
    spec.state === 'veldrisSkillQ' ||
    spec.state === 'enaderPistol' ||
    spec.state === 'enaderAirPistol' ||
    spec.state === 'enaderCityE' ||
    spec.state === 'enaderSniperQ' ||
    spec.state === 'enaderSniperFire' ||
    spec.state === 'kohanoEscapeR' ||
    spec.state === 'kohanoBlinkF' ||
    spec.state === 'kohanoUltQ' ||
    spec.state === 'takiiroBeam' ||
    spec.state === 'takiiroAirBeam' ||
    spec.state === 'takiiroPullE' ||
    spec.state === 'takiiroSpatialR' ||
    spec.state === 'takiiroSphereSlam' ||
    spec.state === 'takiiroMeteorQ'
  ) {
    if (spec.state !== 'veldrisSkillE' && spec.state !== 'kohanoEscapeR') {
      f.vx *= Math.pow(0.84, dt * 60);
    }
    const done =
      spec.state === 'tfuneonAirHeadbashE' || spec.state === 'tfuneonCloseCrushQ'
        ? f.stateTime >= f.stateDuration && !eng.tfuneon.isBusy()
        : f.stateTime >= f.stateDuration;
    if (done) {
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return true;
  }
  return false;
}
