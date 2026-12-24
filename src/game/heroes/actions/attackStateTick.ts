import { tr } from '../../../i18n/i18n';
import type { StickmanGameEngine } from '../../engine';
import type { Fighter } from '../../engineTypes';
import { ENEMY_ATTACKS, PLAYER_ATTACKS } from '../../attacks';
import { sound } from '../../audio';


import { boxHitsHead, segmentDistance, segmentHitsHead } from '../../features/hurtboxes';
import { DENRAI_Q } from '../denrai';
import { isSonLamAction } from '../sonLamAttacks';
import { KENSEI_BASIC_COOLDOWN } from '../kensei';
import { MUJINKAFU_BASIC_MANA_COST } from '../mujinkafu';
import { tickSpecialAttackState } from './attackStateSpecials';

export function tickAttackState(eng: StickmanGameEngine, f: Fighter, dt: number): void {
  const spec = f.currentAttack!;
  if (tickSpecialAttackState(eng, f, spec, dt)) return;
  const s = f.attackSpeedScale;
  const activeStart = spec.activeStart / s;
  const activeEnd = spec.activeEnd / s;
  const cancelAfter = spec.cancelAfter / s;
  const vfxScale = f.isPlayer ? eng.stats.vfxScale : 1;
  // --- DENRAI Q: DUAL HIGH NOON (Farther Back-Leap + 12 Alternating Dual-Gun Shots + Backflip Holstering 1 Gun!) ---
  if (spec.state === 'denraiHighNoon') {
    f.vx *= Math.pow(0.972, dt * 60);
    const norm = f.stateTime / Math.max(0.01, f.stateDuration);
    if (norm >= DENRAI_Q.fireStart && f.denraiHighNoonShotsFired < DENRAI_Q.shots) {
      const shotWindow = (norm - DENRAI_Q.fireStart) / DENRAI_Q.fireWindow;
      const expectedShots = Math.min(DENRAI_Q.shots, Math.floor(shotWindow * DENRAI_Q.shots) + 1);
      while (f.denraiHighNoonShotsFired < expectedShots) {
        const idx = f.denraiHighNoonShotsFired;
        f.denraiHighNoonShotsFired++;
        if (idx === 0) {
          eng.screenFlashColor = 0xfef3c7;
          eng.screenFlashAlpha = 0.34;
          eng.targetCamTilt = f.facing * 0.13;
        }
        sound.playGunshot(idx % 2 === 0);
        eng.shakeIntensity = Math.max(eng.shakeIntensity, 13);

        const point = f.denraiHighNoonPoint;
        if (!point) continue;
        const path = eng.getDenraiHighNoonPath(f, point, idx % 2 === 0);
        eng.vfx.spawnBlinkBeam(path.from.x, path.from.y, path.to.x, path.to.y,
          f.palette.slashMid, f.palette.slashCore, { index: idx, scale: vfxScale, brass: f.palette.slashOuter });
        const targets = f.isPlayer ? eng.targetableEnemies() : eng.getEnemyAttackTargets();
        for (const target of targets) {
          if (target.hp <= 0 || target.killed || target.state === 'death') continue;
          if (!eng.highNoonHits(target, path)) continue;
          if (target.isPlayer ? eng.checkPlayerDefenseNegation(f, target) : target.invincibleTimer > 0) continue;
          if (!target.isPlayer && idx === 0 && eng.tryEnemyReactiveDodge(target, f, spec)) continue;
          if (f.isPlayer) eng.applyDirectDamage(f, target, Math.round(spec.damage * eng.stats.damageMult), true, true);
          else eng.applyHit(f, target, { ...spec, damage: DENRAI_Q.botShotDamage, heavy: false, knockbackX: 0, knockbackY: 0 }, false);
        }
      }
    }
    if (norm >= DENRAI_Q.recovery && norm < 0.76 && !f.denraiCoinTossed) {
      // Trigger crisp backflip hop & holster flourish!
      f.denraiCoinTossed = true;
      f.vy = Math.min(f.vy, -240);
      f.vx = -f.facing * 320;
      eng.targetCamTilt = 0;
      sound.playDash(true);
      if (eng.showFighterMovementVfx(f)) {
        eng.vfx.spawnAfterimage(f.joints, f.palette.slashMid, f.scale);
        eng.vfx.spawnFloatingText(f.x, f.y - 108, tr('LỘN NGƯỢC CẤT SÚNG!', 'BACKFLIP HOLSTER!'), 0xfef08a, 17);
      }
    }
    if (norm >= 0.88) {
      eng.targetCamTilt = 0;
    }
    if (f.stateTime >= f.stateDuration) {
      f.denraiHighNoonPoint = undefined;
      if (f.isPlayer) eng.targetCamTilt = 0;
      eng.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    }
    return;
  }

  // Standard / Skill kinematics
  if (spec.state === 'skillE') {
    if (f.stateTime >= 0.1 / s && f.stateTime <= 0.36 / s) {
      f.vx = f.facing * spec.lungeSpeed;
      f.vy = 0;
      f.afterimageTimer += dt;
      if (f.afterimageTimer >= 0.032) {
        f.afterimageTimer = 0;
        eng.vfx.spawnAfterimage(f.joints, f.palette.slashMid, f.scale);
      }
    } else {
      f.vx *= Math.pow(0.75, dt * 60);
    }
  } else if (spec.state === 'airSkillE') {
    if (f.stateTime >= 0.13 / s && !f.plungeImpacted) {
      f.vx = f.facing * spec.lungeSpeed;
      f.vy = spec.plungeSpeed ?? 960;
      f.afterimageTimer += dt;
      if (f.afterimageTimer >= 0.03) {
        f.afterimageTimer = 0;
        eng.vfx.spawnAfterimage(f.joints, f.palette.slashMid, f.scale);
      }
    } else {
      f.vx *= Math.pow(0.76, dt * 60);
    }
  } else if (spec.state === 'airAttack2') {
    if (f.stateTime >= 0.12 / s && !f.plungeImpacted) {
      f.vy = spec.plungeSpeed ?? 1080;
      f.vx = f.facing * 200;
      f.afterimageTimer += dt;
      if (f.afterimageTimer >= 0.036) {
        f.afterimageTimer = 0;
        eng.vfx.spawnAfterimage(f.joints, f.palette.outline, f.scale);
      }
    } else {
      f.vx *= Math.pow(0.76, dt * 60);
    }
  } else if (
    spec.state === 'attack4' ||
    spec.state === 'lungeSlash' ||
    spec.state.startsWith('alkone')
  ) {
    f.vx *= Math.pow(0.88, dt * 60);
    f.afterimageTimer += dt;
    if (f.afterimageTimer >= 0.038) {
      f.afterimageTimer = 0;
      eng.vfx.spawnAfterimage(f.joints, f.palette.outline, f.scale);
    }
  } else {
    f.vx *= Math.pow(0.86, dt * 60);
  }

  // Spawn VFX
  const spawnAttackFx = !f.slashSpawned && f.stateTime >= activeStart;
  if (spawnAttackFx) {
    f.slashSpawned = true;
    if (!f.isPlayer && spec.state === 'enemyVoidArrow') {
      const from = { x: f.joints.handL.x + f.facing * 14, y: f.joints.handL.y };
      eng.hazards.spawnVoidArrow(f.id, from, {
        x: from.x + f.facing * Math.max(100, (eng.player.x + eng.player.vx * 0.14 - from.x) * f.facing),
        y: eng.player.y - 48,
      }, spec.damage);
    }
    if (!f.isPlayer && spec.state === 'enemySniperCritShot') {
      const from = { x: f.joints.handR.x + f.facing * 18, y: f.joints.handR.y - 4 };
      eng.hazards.spawnSniperCritBolt(f.id, from, {
        x: f.sniperAimX ?? eng.player.x,
        y: f.sniperAimY ?? (eng.player.y - 48),
      }, Math.round(spec.damage * 1.85));
    }
    if (f.stance === 'moutte' && isSonLamAction(spec.state)) {
      eng.activateMoutte(f, spec.state);
    } else if (isSonLamAction(spec.state)) {
      if (f.isPlayer) eng.sonLam.activate(spec.state, eng.buildSonLamContext());
      else if (eng.mode === 'duel') eng.duelSonLam.activate(spec.state, eng.buildDuelSonLamContext(f));
      if (spec.state === 'aodawaSkillE' || spec.state === 'aodawaSkillQ') {
        const slam = spec.state === 'aodawaSkillE';
        const x = f.x + f.facing * (slam ? 52 : 38);
        eng.shakeIntensity = Math.max(eng.shakeIntensity, slam ? 11 : 15);
        eng.vfx.spawnDust(x, f.y, f.facing, slam ? 14 : 11);
        eng.vfx.spawnImpactFlareAsset(x, f.y - 8, f.palette.slashCore, 0.34 * eng.stats.vfxScale);
        sound.playStaffSlam();
        if (slam) {
          eng.vfx.spawnGroundExplosion(x, f.y, f.facing, f.palette, false, eng.stats.vfxScale);
        }
      }
      if (spec.state === 'achikoSkillQ') {
        eng.screenFlashColor = 0xffdf92;
        eng.screenFlashAlpha = 0.19;
        eng.shakeIntensity = Math.max(eng.shakeIntensity, 9);
        for (let i = 0; i < 12; i++) eng.vfx.spawnEmber(f.x, f.y - 49, f.palette.slashCore);
      }
    }
  }

  const reachMult = f.isPlayer ? (0.88 + eng.stats.vfxScale * 0.12) * eng.stats.reachMult : 1;
  const robotPunch = spec.state.startsWith('takayoAttack') &&
    (f.isPlayer ? eng.takayo.isRobotActive() : eng.duelAi.newHeroes.isTakayoRobot());
  if (spawnAttackFx && f.stance === 'centone') {
    const angle = f.isPlayer ? eng.centone.aimAngle : (f.facing === 1 ? 0 : Math.PI);
    const muzzleX = f.x + Math.cos(angle) * 44 * f.scale;
    const muzzleY = f.y - 48 * f.scale + Math.sin(angle) * 24 * f.scale;
    const shotReach = Math.max(80, spec.slashRadius * reachMult - 24 * f.scale);
    if (spec.slashRadius > 0) {
      eng.vfx.spawnSonicShot(
        muzzleX,
        muzzleY,
        f.facing,
        shotReach,
        f.palette,
        vfxScale,
        spec.heavy,
        spec.state === 'centoneSkillQ',
        angle
      );
    }
  } else if (spawnAttackFx && f.stance === 'takiiro') {
    const fistStyle =
      spec.state === 'takiiroFist3'
        ? 'fist3'
        : spec.state === 'takiiroFist2'
        ? 'fist2'
        : spec.state === 'takiiroAirFist'
        ? 'air'
        : spec.state === 'takiiroFist1'
        ? 'fist1'
        : null;
    if (fistStyle) {
      eng.takiiro.spawnSpatialFistVfx(
        f.x + f.facing * 36 * f.scale,
        f.y - 50 * f.scale,
        f.facing,
        fistStyle,
        vfxScale
      );
      if (fistStyle === 'fist3') {
        eng.vfx.spawnAuraRing(f.x + f.facing * 52 * f.scale, f.y - 14, 0x4ade80, 124 * vfxScale);
      }
    }
  } else if (spawnAttackFx && robotPunch) {
    const fists = spec.state === 'takayoAttack4' ? [f.joints.handL, f.joints.handR]
      : [spec.state === 'takayoAttack2' ? f.joints.handL : f.joints.handR];
    for (const fist of fists) {
      eng.vfx.spawnAuraRing(fist.x + f.facing * 12, fist.y, 0x7dd3fc, 36 * f.scale);
      eng.vfx.spawnEmber(fist.x, fist.y, f.palette.slashCore);
    }
  } else if (spawnAttackFx && spec.slashRadius > 0 && spec.state !== 'enemyVoidArrow' && spec.state !== 'enemySniperCritShot' && (!isSonLamAction(spec.state) || spec.slashRadius > 0)) {
    const sx = f.x + f.facing * (spec.offsetX * 0.45);
    const sy = f.y - 52 * f.scale;

    switch (spec.slashStyle) {
      case 'spinDual': {
        eng.vfx.spawnSlash(f.x, sy, f.facing, spec.slashRadius, -1.35, 1.35, f.palette, 'arc', vfxScale);
        eng.vfx.spawnSlash(f.x, sy, (f.facing * -1) as 1 | -1, spec.slashRadius * 0.96, -1.35, 1.35, f.palette, 'arc', vfxScale);
        eng.vfx.spawnAuraRing(f.x, f.y - 10, f.palette.slashMid, 120 * vfxScale);
        break;
      }
      case 'lungeDual': {
        eng.vfx.spawnSlash(sx, sy - 6, f.facing, spec.slashRadius, -0.5, 0.5, f.palette, 'pierce', vfxScale * 0.85);
        eng.vfx.spawnSlash(sx, sy + 6, f.facing, spec.slashRadius * 0.9, -0.85, 0.85, f.palette, 'arc', vfxScale);
        break;
      }
      case 'xFinisher': {
        eng.vfx.spawnXSlash(sx, sy, f.facing, spec.slashRadius, f.palette, vfxScale, false);
        eng.vfx.spawnGroundExplosion(f.x, eng.arena.groundY, f.facing, f.palette, false, vfxScale);
        break;
      }
      case 'airSpin': {
        eng.vfx.spawnAerialVortex(f.x, sy, f.palette, vfxScale);
        eng.vfx.spawnSlash(f.x, sy, f.facing, spec.slashRadius, -1.75, 1.65, f.palette, 'arc', vfxScale);
        eng.vfx.spawnSlash(f.x, sy, (f.facing * -1) as 1 | -1, spec.slashRadius * 0.9, -1.5, 1.5, f.palette, 'arc', vfxScale);
        break;
      }
      case 'airPlunge': {
        eng.vfx.spawnAerialVortex(f.x, sy, f.palette, vfxScale);
        eng.vfx.spawnSlash(f.x, sy, f.facing, spec.slashRadius, -1.6, 1.45, f.palette, 'arc', vfxScale);
        break;
      }
      case 'pierce': {
        eng.vfx.spawnSlash(sx, sy, f.facing, spec.slashRadius, -0.5, 0.5, f.palette, 'pierce', vfxScale);
        break;
      }
      case 'airDive': {
        eng.vfx.spawnSlash(sx, sy, f.facing, spec.slashRadius, -0.4, 0.8, f.palette, 'dive', vfxScale);
        break;
      }
      default: {
        eng.vfx.spawnSlash(sx, sy, f.facing, spec.slashRadius, spec.slashStartAngle, spec.slashEndAngle, f.palette, 'arc', vfxScale);
        break;
      }
    }
  }

  // Active Hitbox Check
  const pvpStormWindup = eng.mode === 'pvp_local' && spec.state === 'kazetsuSkillQ';
  if (!pvpStormWindup && spec.state !== 'enemyVoidArrow' && spec.state !== 'enemySniperCritShot' && spec.rangeX > 0 && (spec.damage > 0 || Math.abs(spec.knockbackX) > 0 || Math.abs(spec.knockbackY) > 0) && f.stateTime >= activeStart && f.stateTime <= activeEnd && (!isSonLamAction(spec.state) || spec.rangeX > 0)) {
    const targets = f.isPlayer ? eng.targetableEnemies() : eng.getEnemyAttackTargets();
    const hitCenterX = f.x + f.facing * spec.offsetX;
    const hitCenterY = f.y - 48 * f.scale;

    if (!f.isPlayer) {
      const hitPoint = { x: hitCenterX, y: hitCenterY };
      eng.sonLam.strikeSpirits(hitPoint, hitPoint, Math.max(spec.rangeX, spec.rangeY) * 0.56, spec.damage, f.hitTargets);
    }

    for (const t of targets) {
      if (t.hp <= 0 || t.killed || t.state === 'death' || f.hitTargets.has(t.id)) continue;

      const dx = Math.abs(t.x - hitCenterX);
      const dy = Math.abs(t.y - 46 * t.scale - hitCenterY);
      const rx = spec.rangeX * 0.65 * reachMult;
      const ry = spec.rangeY * 0.65 * reachMult;

      const head = eng.fighterHead(t);
      const bladeHitsHead = spec.slashRadius > 0 && (
        (f.joints.bladeVisibleR && segmentHitsHead(head, f.joints.bladeHiltR, f.joints.bladeTipR, 4)) ||
        (f.joints.bladeVisibleL && segmentHitsHead(head, f.joints.bladeHiltL, f.joints.bladeTipL, 4))
      );
      let hitsTarget = (dx <= rx && dy <= ry) || boxHitsHead(head, hitCenterX, hitCenterY, rx, ry) || bladeHitsHead;
      if (f.stance === 'centone' && f.isPlayer && spec.slashRadius > 0) {
        const a = eng.centone.aimAngle;
        const beamStart = {
          x: f.x + Math.cos(a) * 44 * f.scale,
          y: f.y - 48 * f.scale + Math.sin(a) * 24 * f.scale,
        };
        const beamLen = spec.slashRadius * reachMult;
        const beamEnd = {
          x: beamStart.x + Math.cos(a) * beamLen,
          y: beamStart.y + Math.sin(a) * beamLen,
        };
        const beamHitR = Math.max(28, spec.rangeY * 0.55 * reachMult) + 24 * t.scale;
        const bodyDist = segmentDistance({ x: t.x, y: t.y - 46 * t.scale }, beamStart, beamEnd);
        hitsTarget = bodyDist <= beamHitR || segmentHitsHead(head, beamStart, beamEnd, beamHitR - 20 * t.scale);
      }
      if (hitsTarget) {
        // Player Dodge, ChinD 60s Sakura Substitute, or Alkone Blood Rage Physical Immunity!
        if (t.isPlayer && eng.checkPlayerDefenseNegation(f, t)) {
          continue;
        }

        if (!t.isPlayer) {
          if (t.invincibleTimer > 0) continue;
          if (eng.tryEnemyReactiveDodge(t, f, spec)) {
            f.hitTargets.add(t.id);
            continue;
          }
        }

        f.hitTargets.add(t.id);
        eng.resolveIncomingHit(f, t, spec);
      }
    }

    // Allow player attacks to directly detonate Explosive Map Props & crack Pillars!
    if (f.isPlayer && eng.terrain.enabled && !f.hitTargets.has(-9999)) {
      const hitPropOrPillar = eng.terrain.damagePillarsInRadius(
        hitCenterX,
        hitCenterY,
        Math.max(spec.rangeX, spec.rangeY) * 0.68 * reachMult,
        Math.max(24, spec.damage * 0.9),
        eng.buildTerrainCallbacks()
      );
      if (hitPropOrPillar > 0) {
        f.hitTargets.add(-9999);
      }
    }
    if (f.isPlayer && eng.hazardManager.isActive() && !f.hitTargets.has(-9998)) {
      const hitHazard = eng.hazardManager.damageHazardsInRadius(
        hitCenterX,
        hitCenterY,
        Math.max(spec.rangeX, spec.rangeY) * 0.72 * reachMult,
        Math.max(28, spec.damage * 1.1),
        (tx, ty, text, color, size) => eng.vfx.spawnFloatingText(tx, ty, text, color, size)
      );
      if (hitHazard > 0) f.hitTargets.add(-9998);
    }
  }

  // Combo buffer execution
  if (f.isPlayer && f.bufferedAttack && spec.nextCombo && f.stateTime >= cancelAfter) {
    if (eng.characterId === 'mujinkafu') {
      if (
        !eng.mujinkafu.tryConsumeBasicMana(
          MUJINKAFU_BASIC_MANA_COST,
          f.x,
          f.y,
          (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s)
        )
      ) {
        f.bufferedAttack = false;
        return;
      }
    }
    const nextSpec = PLAYER_ATTACKS[spec.nextCombo];
    eng.beginAttack(f, nextSpec, f.bufferedAttackFacing);
    if (eng.characterId === 'nagozae') {
      const mw = eng.hasMousePos ? eng.getMouseWorldPos() : { x: f.x + f.facing * 260, y: f.y - 48 };
      const step = nextSpec.state === 'nagozaeAttack4' ? 4 : nextSpec.state === 'nagozaeAttack3' ? 3 : 2;
      eng.nagozae.onPlayerBasicAttack(step, nextSpec.damage, eng.buildNagozaeCtx(mw));
    } else if (eng.characterId === 'gnyx') {
      eng.triggerGNyxPuppetSync(nextSpec);
    } else if (
      eng.characterId === 'kazetsu' &&
      eng.kazetsu.tryTriggerPrimedCyclone(f.x, f.y, f.facing, (x, y, t, c, s) =>
        eng.vfx.spawnFloatingText(x, y, t, c, s)
      )
    ) {
      sound.playKazetsuWindSlash(true);
    }
    return;
  }

  if (f.stateTime >= f.stateDuration) {
    if (f.isPlayer && spec.state === 'chindPetalSlash') {
      eng.completeChindPetalSlashRetreat();
    }
    if (f.isPlayer && spec.state === 'alkoneUltDash' && !eng.alkoneUltConnected) {
      // Missed Alkone Q short dash -> refund 30% Energy so rhythm feels smoother!
      eng.energy = Math.min(eng.maxEnergy, eng.energy + eng.maxEnergy * 0.3);
      eng.vfx.spawnFloatingText(f.x, f.y - 108, 'Q HỤT! HOÀN +30% NL', 0xfda4af, 19);
    }
    if (f.isPlayer && spec.state === 'attack5' && eng.characterId === 'ronin') {
      // Signature Ronin Chiburi blade-flick ember flourish!
      for (let k = 0; k < 7; k++) {
        eng.vfx.spawnEmber(f.joints.bladeTipR.x, f.joints.bladeTipR.y, 0xff9b26);
      }
    }
    if (f.isPlayer && eng.characterId === 'alkone' && eng.alkoneOverheatPending) {
      // Alkone 5-Hit Basic Attack Overheat -> 1.5s cooldown (bypassed during Q Blood Rage = infinite attacks!)
      eng.alkoneOverheatPending = false;
      if (eng.alkoneBloodRageTimer <= 0) {
        eng.attackCooldown = 1.5;
        eng.attackMaxCooldown = 1.5;
        eng.vfx.spawnFloatingText(f.x, f.y - 116, 'HỒI ĐÁNH THƯỜNG 1.5s!', 0xfda4af, 19);
      }
    } else if (f.isPlayer && spec.state === 'kenseiAttack3' && !eng.kensei.isDomainActive()) {
      eng.attackCooldown = eng.attackMaxCooldown = KENSEI_BASIC_COOLDOWN;
    } else if (f.isPlayer && spec.recoveryCooldown > 0) {
      if (eng.characterId === 'mujinkafu' && spec.state === 'mujinkafuAtk3') {
        eng.mujinkafu.onBasicHit3Finished(
          f.x,
          f.y,
          (delta) => {
            eng.energy = Math.max(0, Math.min(eng.maxEnergy, eng.energy + delta));
          },
          (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s)
        );
      }
      const recoveryScale = spec.state === 'achikoShot' ? f.attackSpeedScale
        : spec.state.startsWith('juraenLance') || spec.state === 'juraenAirLance' || eng.isJuraenAlternateBasic(spec.state)
          ? eng.juraen.getLeapAttackSpeedMult() : 1;
      const cd = spec.recoveryCooldown * eng.getEffectiveCooldownMult() / recoveryScale;
      eng.attackCooldown = Math.max(eng.attackCooldown, cd);
      eng.attackMaxCooldown = cd;
    }
    if (!f.isPlayer && f.archetype === 'duelist' && spec.state === 'kenseiAttack3' &&
      !eng.duelAi.isBuffActive('kensei')) {
      eng.duelAi.attackCd = KENSEI_BASIC_COOLDOWN;
    }
    eng.stopEndedAttackAudio(f, spec);
    f.currentAttack = null;
    f.bufferedAttack = false;
    f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    if (f.isPlayer) {
      eng.flushBufferedCombatAction();
    } else if (
      f.comboFollowupLeft > 0 &&
      f.staggerTimer <= 0 &&
      eng.player &&
      eng.player.state !== 'death' &&
      Math.abs(eng.player.x - f.x) < 175
    ) {
      f.comboFollowupLeft--;
      f.facing = eng.player.x >= f.x ? 1 : -1;
      eng.queueEnemyTelegraph(f, ENEMY_ATTACKS.attack2, 'parryable', f.isBoss ? 0.34 : 0.38, 0);
    }
  }
}
