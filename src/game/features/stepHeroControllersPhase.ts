import type { StickmanGameEngine } from '../engine';
import { PLAYER_ATTACKS } from '../attacks';
import { sound } from '../audio';
import { CHARACTER_DEFINITIONS } from '../classes';
import { KAZETSU_Q_HIT_COOLDOWN } from '../heroes/kazetsu';
import { KOHANO_CONFIG, type KohanoTargetView } from '../heroes/kohano';
import { battleRandom } from './duelRandom';
import { computePostureCrackDamage } from './combatFeel';
import { ENADER_CONFIG } from '../heroes/enader';
import { Fighter } from '../engineTypes';
import { segmentDistance } from './hurtboxes';
import { updateTakiiroRuntime } from '../heroes/takiiroRuntime';
import { TAKIIRO_CONFIG } from '../heroes/takiiro';
import { CENTONE_CONFIG } from '../heroes/centone';
import { resolveArmorPenetrationDamage, resolveTrueDamageProc } from './combatDamageResolver';
import type { StepPhaseContext } from './stepTimeAndWorldPhase';
import { stepSupportHeroesRuntime } from '../heroes/supportHeroesRuntime';
import { stepLiveAllyRuntime } from './liveAllyAi';

export function runStepHeroControllersPhase(eng: StickmanGameEngine, ctx: StepPhaseContext): void {
  const { dt, rawDt, draw } = ctx;
  void rawDt;
  if (eng.characterId === 'mujinkafu' && eng.player) {
    eng.mujinkafu.update(dt, rawDt, eng.buildMujinkafuCtx());
  }

  if (eng.characterId === 'juraen' && eng.player) {
    if (eng.juraen.aimingE && eng.isPlayerActionLocked(eng.player)) eng.juraen.cancelELeapAim();
    if (eng.juraen.aimingQ && eng.player.state !== 'juraenAimQ') eng.juraen.cancelQAim();
    const juraenMaxE = 5.5 * eng.getEffectiveCooldownMult();
    eng.juraen.update(dt, {
      hideEPreview: eng.mode === 'pvp_local' && eng.secondary,
      playerX: eng.player.x,
      playerY: eng.player.y,
      playerFacing: eng.player.facing,
      muzzlePos: {
        x: eng.player.joints.handR.x + eng.player.facing * 42,
        y: eng.player.joints.handR.y - 2,
      },
      mouseWorld: eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: eng.player.x + eng.player.facing * 360, y: eng.player.y - 48 },
      enemies: eng.getJuraenEnemyTargets(),
      groundY: eng.arena.groundY,
      arenaLeft: eng.arena.arenaLeft,
      arenaRight: eng.arena.arenaRight,
      damageMult: eng.getEffectiveDamageMult(),
      vfxScale: eng.stats.vfxScale,
      skillEMaxCd: juraenMaxE,
      clock: eng.clock,
      rawDt,
      dealDirectDamage: (id, d, pen, kx, ky, hv, tag) =>
        eng.applyJuraenDirectDamage(id, d, pen, kx, ky, hv, tag),
      stunEnemy: (enemyId, durationSec) => {
        const target = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (!target || target.hp <= 0 || eng.isTakayoRobot(target)) return;
        if (target.isBoss) {
          target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, 2.5);
          eng.vfx.spawnFloatingText(target.x, target.y - 122, 'BOSS MIỄN CHOÁNG (-25% TỐC)', 0x7dd3fc, 15);
          return;
        }
        let effDur = durationSec;
        if (target.archetype === 'duelist') {
          const dim = eng.duelAi.computeDiminishedAiStun(durationSec);
          if (dim.brokeOut) {
            eng.vfx.spawnAuraRing(target.x, target.y - 48, 0xfef08a, 100);
            eng.vfx.spawnFloatingText(target.x, target.y - 118, 'PHÁ KHỐNG CHẾ!', 0xfef08a, 18);
            return;
          }
          effDur = dim.duration;
        }
        target.currentAttack = null;
        target.pendingEnemyAttack = null;
        target.telegraphTimer = 0;
        target.state = 'stunned';
        target.stateTime = 0;
        target.stunTimer = Math.max(target.stunTimer, effDur);
      },
      executeHeadshot: (enemyId, hitX, hitY) => {
        const target = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (!target || target.hp <= 0 || target.killed) return;
        if (eng.isTakayoRobot(target)) {
          eng.applyNewHeroDirectDamage(enemyId, eng.stats.baseAtk * 1.8, 0, 0, 0, true, { isPhysical: true });
          return;
        }
        eng.slowMoTimer = 0.28;
        eng.screenFlashColor = 0xfef08a;
        eng.screenFlashAlpha = 0.34;
        eng.vfx.spawnImpactFlareAsset(hitX, hitY, 0xef4444, 0.52 * eng.stats.vfxScale);
        eng.vfx.spawnFloatingText(hitX, hitY - 40, '☠ HEADSHOT! TẤT SÁT!', 0xef4444, 28);
        eng.pushEvent('juraen', `☠ HEADSHOT — TẤT SÁT ${target.name}!`);
        if (target.isDummy) {
          target.hp = 1;
          target.flashTimer = 0.25;
          target.state = 'knockback';
          target.stateTime = 0;
          target.stateDuration = 0.7;
          target.vx = eng.player.facing * 420;
          target.vy = -210;
        } else {
          target.hp = 0;
          target.flashTimer = 0.25;
          eng.handleEnemyKilled(eng.player, target, eng.player.facing);
        }
      },
      movePlayerTo: (x, y, facing, spawnGhost) => {
        if (spawnGhost) {
          eng.vfx.spawnAfterimage(eng.player.joints, eng.player.palette.outline, eng.player.scale);
        }
        eng.player.x = Math.max(eng.arena.arenaLeft + 52, Math.min(eng.arena.arenaRight - 52, x));
        eng.player.y = y;
        eng.player.vx = 0;
        eng.player.vy = 0;
        eng.player.facing = facing;
      },
      finishLeapLanding: () => {
        if (eng.player.state === 'juraenLeapDive') {
          eng.beginAttack(eng.player, {
            ...PLAYER_ATTACKS.juraenLeapDive, state: 'juraenLeapLand', duration: 0.24, recoveryCooldown: 0,
          });
        }
      },
      leapSurfaceY: (x, y) => eng.aodawaLandingY(x, y),
      limitLeapX: (fromX, toX, y) => eng.limitAodawaMovement(fromX, toX, y),
      spawnLeapImpact: (x, y, facing) => {
        eng.vfx.spawnGroundExplosion(x, y, facing, eng.player.palette, true, eng.stats.vfxScale);
        eng.vfx.spawnImpactFlareAsset(x, y - 8, eng.player.palette.slashCore, 0.48 * eng.stats.vfxScale);
        eng.vfx.spawnDust(x, y, facing, 14);
      },
      finishAimQFire: (facing) => eng.finishJuraenSpearThrow(facing),
      setSkillECooldown: (cd) => {
        eng.skillECooldown = cd;
      },
      addEnergy: (amt) => {
        eng.energy = Math.min(
          eng.maxEnergy,
          eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult
        );
      },
      addShake: (a) => {
        eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
      },
      spawnAuraRing: (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label) => eng.pushEvent('juraen', label),
      playShoot: (heavy) => sound.playJuraenPressureShot(heavy),
      playSlash: (step) =>
        eng.juraen.hasLance ? sound.playJuraenLance(step >= 3) : sound.playJuraenDagger(),
      playDash: () => sound.playJuraenHookBlast(),
      playBurst: () => sound.playJuraenSpearQ(),
    });
  }

  if (eng.characterId === 'gnyx' && eng.player) {
    const gnyxMaxE = 6.0 * eng.getEffectiveCooldownMult();
    eng.gnyx.update(dt, {
      playerX: eng.player.x,
      playerY: eng.player.y,
      playerFacing: eng.player.facing,
      handL: eng.player.joints.handL,
      handR: eng.player.joints.handR,
      mouseWorld: eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: eng.player.x + eng.player.facing * 320, y: eng.arena.groundY - 10 },
      enemies: eng.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isElite: !e.isBoss && e.maxHp >= 150 && !e.isDummy,
        isDummy: e.isDummy,
        state: e.state,
        isAttackingActive: Boolean(
          e.currentAttack &&
            e.stateTime >= e.currentAttack.activeStart &&
            e.stateTime <= e.currentAttack.activeEnd
        ),
        attackDamage: e.currentAttack?.damage ?? 12,
      })),
      groundY: eng.arena.groundY,
      arenaLeft: eng.arena.arenaLeft,
      arenaRight: eng.arena.arenaRight,
      damageMult: eng.getEffectiveDamageMult(),
      vfxScale: eng.stats.vfxScale,
      vitalityLevel: Math.max(0, Math.round((eng.stats.maxHp - CHARACTER_DEFINITIONS.gnyx.stats.maxHp) / 35)),
      skillEMaxCd: gnyxMaxE,
      clock: eng.clock,
      dealDirectDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy, isStageSpread) => {
        eng.applyGNyxDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, Boolean(isStageSpread));
      },
      bindEnemyForStage: (enemyId, delta, isBoss, isElite) => {
        const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
        if (!target || target.hp <= 0 || eng.isTakayoRobot(target)) return;
        if (isBoss) {
          target.slowTimer = Math.max(target.slowTimer, 0.35);
        } else if (isElite) {
          target.slowTimer = Math.max(target.slowTimer, 0.45);
          target.vx *= Math.pow(0.5, delta * 10);
        } else if (!target.isDummy) {
          target.vx = 0;
          target.slowTimer = Math.max(target.slowTimer, 0.45);
          if (target.state !== 'stunned') {
            target.state = 'stunned';
            target.currentAttack = null;
          }
          target.stunTimer = Math.max(target.stunTimer, 0.25);
        }
      },
      addSkillECooldown: (extraSec) => {
        eng.skillECooldown = Math.max(0, eng.skillECooldown) + extraSec;
      },
      setSkillECooldown: (cdSec) => {
        eng.skillECooldown = cdSec;
      },
      addShake: (amount) => {
        eng.shakeIntensity = Math.max(eng.shakeIntensity, amount);
      },
      spawnAuraRing: (x, y, color, radius) => eng.vfx.spawnAuraRing(x, y, color, radius),
      spawnFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
      pushEvent: (label) => eng.pushEvent('gnyx', label),
      playSlash: (comboStep) => sound.playGNyxThreadWhip(comboStep >= 3),
      playDash: () => sound.playGNyxPuppetYank(),
      playBurst: () => sound.playGNyxStageQ(),
    });
  }

  if (eng.characterId === 'kazetsu' && eng.player) {
    const kazetsuSkillEMax = 5.0 * eng.getEffectiveCooldownMult();
    eng.kazetsu.update(dt, {
      pvp: eng.mode === 'pvp_local',
      player: {
        x: eng.player.x,
        y: eng.player.y,
        vx: eng.player.vx,
        vy: eng.player.vy,
        facing: eng.player.facing,
        state: eng.player.state,
        isAirborne: eng.isAirborne(eng.player),
        isMovingHorizontally: Math.abs(eng.player.vx) > 45,
      },
      enemies: eng.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        vx: e.vx,
        vy: e.vy,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isElite: !e.isBoss && e.maxHp >= 150 && !e.isDummy,
        isDummy: e.isDummy,
        state: e.state,
        isAttackingActive: Boolean(
          e.currentAttack &&
            e.stateTime >= e.currentAttack.activeStart &&
            e.stateTime <= e.currentAttack.activeEnd
        ),
        slowTimer: e.slowTimer,
        stunTimer: e.stunTimer,
        flashTimer: e.flashTimer,
      })),
      groundY: eng.arena.groundY,
      arenaLeft: eng.arena.arenaLeft,
      arenaRight: eng.arena.arenaRight,
      damageMult: eng.getEffectiveDamageMult(),
      vfxScale: eng.stats.vfxScale,
      skillEMaxCd: kazetsuSkillEMax,
      clock: eng.clock,
      dealDirectDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy, source) => {
        const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
        if (!target) return;
        const dmg = Math.max(1, rawDmg);
        eng.combo++;
        eng.comboTimer = 2.6;
        eng.maxCombo = Math.max(eng.maxCombo, eng.combo);
        if (source === 'storm' && eng.mode === 'pvp_local') {
          // Send the timed hit directly so continuous vortex control cannot enter the HP-delta path.
          eng.pvpSync.sendHit({
            dmg, heavy, isCrit: false, isPhysical: true,
            dir: target.x >= eng.player.x ? 1 : -1,
            kbX, kbY, stunSec, slowSec: 0, burnDps: 0, burnSec: 0, poisonSec: 0,
            atkDebuffSec: 0, physVulnSec: 0, combatWeakenSec: 0,
          });
          return;
        }
        target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
        eng.recordPlayerDamageOut(target, dmg, source === 'storm' ? 'skillQ' : 'passiveProc');
        target.flashTimer = 0.1;
        const hardControlImmune = eng.isEnemyHardControlImmune(target);
        if (!target.isDummy && !hardControlImmune) {
          if (kbX !== 0) target.vx = kbX;
          if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
        }
        if (stunSec > 0 && target.isBoss) {
          target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, stunSec);
        } else if (stunSec > 0 && !target.isDummy && !hardControlImmune) {
          target.stunTimer = Math.max(target.stunTimer, stunSec);
          target.state = 'stunned';
          target.currentAttack = null;
        }
        eng.vfx.spawnImpact(target.x, target.y - 48, eng.player.facing, eng.player.palette, heavy, eng.stats.vfxScale);
        eng.vfx.spawnFloatingText(target.x, target.y - 84, `${dmg}`, heavy ? 0xfef08a : 0xd9f99d, heavy ? 22 : 16);
        if (target.hp <= 0 && !target.isDummy) {
          eng.handleEnemyKilled(eng.player, target, (Math.sign(kbX) || eng.player.facing) as 1 | -1);
        }
      },
      trapEnemyInVortex: (enemyId, x, y, facing, stunSec) => {
        const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
        if (!target || eng.isFighterControlImmune(target) || eng.isEnemyHardControlImmune(target)) return;
        if (target.isBoss) {
          target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, stunSec);
          return;
        }
        target.x = x;
        target.y = y;
        target.vx = 0;
        target.vy = 0;
        target.facing = facing;
        target.currentAttack = null;
        target.pendingEnemyAttack = null;
        target.telegraphTimer = 0;
        target.state = 'stunned';
        target.stunTimer = Math.max(target.stunTimer, stunSec);
      },
      moveStormSpinner: (x, y, spinTime) => {
        if (eng.player.hp <= 0) return;
        eng.player.x = x;
        eng.player.y = y;
        eng.player.vx = 0;
        eng.player.vy = 0;
        eng.player.currentAttack = null;
        eng.player.state = 'kazetsuStormSlash';
        eng.player.stateTime = spinTime;
        eng.player.stateDuration = KAZETSU_Q_HIT_COOLDOWN * 2;
      },
      spawnStormSlash: (x, y, isFinal) => {
        eng.player.invincibleTimer = Math.max(eng.player.invincibleTimer, 0.22);
        eng.vfx.spawnAfterimage(eng.player.joints, eng.player.palette.outline, eng.player.scale);
        const facing = eng.player.facing;
        eng.vfx.spawnSlash(
          x + facing * 34,
          y - 48,
          facing,
          122 * eng.stats.vfxScale,
          -1.6,
          1.2,
          eng.player.palette,
          isFinal ? 'ultimate' : 'arc',
          eng.stats.vfxScale
        );
      },
      endStormSlashPose: (x, groundY) => {
        if (eng.player.state !== 'kazetsuStormSlash') return;
        eng.player.x = Math.max(eng.arena.arenaLeft + 60, Math.min(eng.arena.arenaRight - 60, x));
        eng.player.y = groundY;
        eng.player.vx = 0;
        eng.player.vy = 0;
        eng.player.state = 'idle';
        eng.player.stateTime = 0;
      },
      reduceSkillECooldown: (amountSec) => {
        eng.skillECooldown = Math.max(0, eng.skillECooldown - amountSec);
      },
      addShake: (amount) => {
        eng.shakeIntensity = Math.max(eng.shakeIntensity, amount);
      },
      spawnAuraRing: (x, y, color, radius) => {
        eng.vfx.spawnAuraRing(x, y, color, radius);
      },
      spawnFloatingText: (x, y, text, color, size) => {
        eng.vfx.spawnFloatingText(x, y, text, color, size);
      },
      pushEvent: (label) => {
        eng.pushEvent('kazetsu', label);
      },
      playSlash: (heavy) => {
        sound.playKazetsuWindSlash(heavy);
      },
      playDash: () => {
        sound.playKazetsuWindDash();
      },
      playBurst: () => {
        sound.playKazetsuTyphoon();
      },
    });
  }

  if (eng.characterId === 'takayo' && eng.player) {
    eng.takayo.update(dt, eng.buildTakayoCtx());
  }
  if (eng.characterId === 'oceanor' && eng.player) {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: eng.player.x + eng.player.facing * 420, y: eng.player.y - 48 };
    eng.oceanor.update(dt, eng.buildOceanorCtx(mw));
  }
  if (!eng.party?.updatingReserve && eng.denraiAimHoldTimer > 0) {
    eng.denraiAimHoldTimer = Math.max(0, eng.denraiAimHoldTimer - dt);
  }
  if (eng.characterId === 'huyiyang' && eng.player) {
    const p = eng.player;
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 48 };
    if (eng.huyiyang.chargeStanceActive) {
      if (
        eng.phase !== 'playing' ||
        p.state === 'hit' ||
        p.state === 'knockback' ||
        p.state === 'stunned' ||
        p.state === 'impaled' ||
        p.state === 'death'
      ) {
        eng.cancelHuyiyangChargeQ(false);
      } else {
        if (Math.abs(mw.x - p.x) > 8) p.facing = mw.x >= p.x ? 1 : -1;
        eng.cinematicMotion.setChargeFocus(eng.huyiyang.chargePower);
      }
    }
    eng.huyiyang.update(dt, eng.buildHuyiyangCtx(mw));
  }
  if (eng.characterId === 'kensei' && eng.player) {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: eng.player.x + eng.player.facing * 320, y: eng.player.y - 48 };
    eng.kensei.update(dt, eng.buildKenseiCtx(mw));
  }
  if (eng.characterId === 'chronos' && eng.player) {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: eng.player.x + eng.player.facing * 360, y: eng.player.y - 48 };
    eng.chronos.update(dt, eng.buildChronosCtx(mw));
  }
  if (eng.characterId === 'nagozae' && eng.player) {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: eng.player.x + eng.player.facing * 320, y: eng.player.y - 48 };
    eng.nagozae.update(dt, eng.buildNagozaeCtx(mw));
  }
  if (eng.characterId === 'zhiming' && eng.player) {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: eng.player.x + eng.player.facing * 340, y: eng.player.y - 52 };
    eng.zhiming.update(dt, rawDt, eng.buildZhiMingCtx(mw));
  }
  if (eng.characterId === 'tfuneon' && eng.player) {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: eng.player.x + eng.player.facing * 360, y: eng.player.y - 48 };
    if (eng.tfuneon.holdingE) {
      eng.tfuneon.holdETimer += dt;
      if (eng.tfuneon.holdETimer >= 0.25 && !eng.tfuneon.isFortifying()) {
        eng.tfuneon.startFortify(eng.buildTFuneonCtx(mw));
        eng.beginAttack(eng.player, PLAYER_ATTACKS.tfuneonFortifyE);
      }
    }
    eng.tfuneon.update(dt, eng.buildTFuneonCtx(mw));
  }
  if (!eng.party?.updatingReserve && eng.veldrisAimHoldTimer > 0) {
    eng.veldrisAimHoldTimer = Math.max(0, eng.veldrisAimHoldTimer - dt);
  }
  if (eng.characterId === 'veldris' && eng.player) {
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: eng.player.x + eng.player.facing * 420, y: eng.player.y - 54 };
    const aimA =
      eng.veldrisAimHoldTimer > 0
        ? eng.veldrisAimAngle
        : Math.atan2(mw.y - (eng.player.y - 54), mw.x - (eng.player.x + eng.player.facing * 26));
    eng.veldris.update(dt, eng.buildVeldrisCtx(mw, aimA), draw);
  }
  if (eng.characterId === 'kohano' && eng.player) {
    const kohanoLv = eng.stats.heroLevel;
    // Phase 1->2 of E: backflip -> lunge toward cursor -> silence Q (2.8s) + multi-slash bleed + [R] escape window
    if (eng.kohano.eActiveTimer > 0 && eng.kohano.eLungeTarget) {
      const elapsed = 0.78 - eng.kohano.eActiveTimer;
      if (elapsed >= KOHANO_CONFIG.eBackflipDuration && !eng.kohano.eHitApplied) {
        if (!eng.kohano.eBackflipDone) {
          eng.kohano.eBackflipDone = true;
          eng.kohano.addAfterimage(eng.player.x, eng.player.y, eng.player.facing, 0x38bdf8, true);
        }
        const dx = eng.kohano.eLungeTarget.x - eng.player.x;
        const dist = Math.abs(dx);
        if (dist > 28) {
          const step = Math.min(dist, KOHANO_CONFIG.eLungeSpeed * dt);
          eng.player.x += Math.sign(dx) * step;
          eng.player.facing = dx >= 0 ? 1 : -1;
          eng.player.vx = 0;
          if (battleRandom() < dt * 24) {
            eng.kohano.addAfterimage(eng.player.x, eng.player.y, eng.player.facing, 0xa855f7, true);
          }
        }
        // Check lunge hit against enemies
        for (const en of eng.targetableEnemies()) {
          if (en.state === 'death') continue;
          if (Math.abs(en.x - eng.player.x) <= 95 && Math.abs(en.y - eng.player.y) <= 92) {
            eng.kohano.markEHit(KOHANO_CONFIG.eSilenceDuration, en.id, { x: en.x, y: en.y });
            const eMult = eng.kohano.getHit5OrEDamageMult(kohanoLv) * eng.kohano.getSkillEQDamageMult(kohanoLv);
            const slashDmg = Math.max(4, Math.round(eng.stats.baseAtk * 0.65 * eng.getEffectiveDamageMult() * eMult));
            eng.applyDirectDamage(eng.player, en, slashDmg, true, false);
            if (en.hp > 0) {
              const dir: 1 | -1 = en.x >= eng.player.x ? 1 : -1;
              eng.applyEnemyPostureDamage(
                en,
                Math.round(
                  computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                    eng.stats.guardBreakMult *
                    eng.kohano.getHit5OrEPostureMult(kohanoLv)
                ),
                dir
              );
            }
            const isIso = !eng.enemies.some(
              (other) => other.id !== en.id && other.state !== 'death' && other.hp > 0 && Math.abs(other.x - en.x) <= 240
            );
            const isoLs = eng.kohano.getIsolatedLifesteal(kohanoLv, isIso);
            if (isoLs > 0) eng.healFighter(eng.player, Math.max(1, Math.round(slashDmg * isoLs)));
            if (!en.isDummy) {
              eng.kohanoBleedTargets.set(en.id, {
                timer: KOHANO_CONFIG.eBleedDuration,
                tickAcc: 0,
                dps: Math.max(
                  4,
                  Math.round(
                    eng.stats.baseAtk *
                      KOHANO_CONFIG.eBleedDpsFactor *
                      eng.getEffectiveDamageMult() *
                      eng.kohano.getSkillEQDamageMult(kohanoLv)
                  )
                ),
              });
            }
            eng.vfx.spawnFloatingText(en.x, en.y - 114, 'KHÓA Q (2.8s) · XUẤT HUYẾT!', 0x38bdf8, 16);
            eng.pushEvent('kohano', 'TRÚNG E — KHÓA Q 2.8s · BẤM [R] ĐỂ BẬT NGƯỢC THOÁT THÂN!');
            break;
          }
        }
      }
    }
    // Bleed ticks from Kohano E
    for (const [eid, bleed] of eng.kohanoBleedTargets) {
      bleed.timer -= dt;
      bleed.tickAcc += dt;
      if (bleed.tickAcc >= 0.5) {
        bleed.tickAcc -= 0.5;
        const en = eng.enemies.find((e) => e.id === eid && e.state !== 'death' && e.hp > 0);
        if (en) {
          eng.applyDirectDamage(eng.player, en, Math.max(2, Math.round(bleed.dps * 0.5)), false, true);
        }
      }
      if (bleed.timer <= 0) eng.kohanoBleedTargets.delete(eid);
    }
    const kohanoTargets: KohanoTargetView[] = eng.targetableEnemies().map((e) => ({
      id: e.id,
      name: e.archetype ?? 'Enemy',
      x: e.x,
      y: e.y,
      hp: e.hp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      isRemoteHuman: eng.mode === 'pvp_local',
    }));
    eng.kohano.update(
      dt,
      eng.player.x,
      eng.player.y,
      eng.arena.groundY,
      eng.stats.baseAtk * eng.getEffectiveDamageMult(),
      eng.leftMouseDown,
      kohanoTargets,
      {
        onDashMove: (vx, facing) => {
          if (!eng.player) return;
          eng.player.vx = vx;
          eng.player.facing = facing;
        },
        onBossBlitz: (targetId, dmg, slowSeconds) => {
          const en = eng.enemies.find((e) => e.id === targetId && e.state !== 'death');
          if (!en || !eng.player) return;
          eng.applyDirectDamage(eng.player, en, dmg, true, false);
          en.bossControlSlowTimer = Math.max(en.bossControlSlowTimer ?? 0, slowSeconds);
          const isIso = !eng.enemies.some(
            (other) => other.id !== en.id && other.state !== 'death' && other.hp > 0 && Math.abs(other.x - en.x) <= 240
          );
          const isoLs = eng.kohano.getIsolatedLifesteal(kohanoLv, isIso);
          if (isoLs > 0) eng.healFighter(eng.player, Math.max(1, Math.round(dmg * isoLs)));
        },
        onChokeResolve: (targetId, dmg, stunSeconds, brokeResist, isBoss) => {
          const en = eng.enemies.find((e) => e.id === targetId && e.state !== 'death');
          if (!en || !eng.player) return;
          eng.applyDirectDamage(eng.player, en, dmg, true, false);
          const isIso = !eng.enemies.some(
            (other) => other.id !== en.id && other.state !== 'death' && other.hp > 0 && Math.abs(other.x - en.x) <= 240
          );
          const isoLs = eng.kohano.getIsolatedLifesteal(kohanoLv, isIso);
          if (isoLs > 0) eng.healFighter(eng.player, Math.max(1, Math.round(dmg * isoLs)));
          if (stunSeconds > 0 && !isBoss && !eng.isFighterControlImmune(en) && !eng.isEnemyHardControlImmune(en)) {
            en.currentAttack = null;
            en.pendingEnemyAttack = null;
            en.telegraphTimer = 0;
            en.state = 'stunned';
            en.stateTime = 0;
            en.stunTimer = Math.max(en.stunTimer, stunSeconds);
          } else if (isBoss) {
            en.bossControlSlowTimer = Math.max(en.bossControlSlowTimer ?? 0, KOHANO_CONFIG.bossSlowSeconds);
          }
          // Lv.5 refund on breaking Q resist bar (if target survived; kills refund in handleEnemyKilled)
          if (kohanoLv >= 5 && brokeResist && en.hp > 0) {
            const refund = Math.round(eng.maxEnergy * KOHANO_CONFIG.lv5EnergyRefundPct);
            eng.energy = Math.min(eng.maxEnergy, eng.energy + refund);
            eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 124, `+${refund} NL`, 0x38bdf8, 17);
          }
        },
        onSpawnText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
        onSpawnRing: (x, y, color, radius) => eng.vfx.spawnAuraRing(x, y, color, radius),
        onShake: (amt) => {
          eng.shakeIntensity = Math.max(eng.shakeIntensity, amt);
        },
      },
      draw,
      kohanoLv
    );
  }
  if (eng.characterId === 'enader' && eng.player) {
    const enaderLv = eng.stats.heroLevel;
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: eng.player.x + eng.player.facing * 520, y: eng.player.y - 52 };
    const nearest = eng.findNearestEnemy(eng.player.x);
    // Step pistol bullets (25m range = 1250px)
    for (let i = eng.enader.bullets.length - 1; i >= 0; i--) {
      const b = eng.enader.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 7) b.trail.shift();
      const traveled = Math.hypot(b.x - b.originX, b.y - b.originY);
      let hitEnemy = false;
      if (eng.duelPartner) {
        const npcHit = eng.duelPartner.enader.damageNpcsInBox(b.x, b.y, 32, 58, b.damage);
        if (npcHit.hit > 0) {
          eng.vfx.spawnAuraRing(b.x, b.y, 0x22d3ee, 24);
          hitEnemy = true;
          if (npcHit.cityEnded) {
            eng.duelPartner.skillECooldown = ENADER_CONFIG.cityCooldownAfterEnd * eng.duelPartner.getEffectiveCooldownMult();
            eng.pushEvent('enader', 'ẢO ẢNH THÀNH PHỐ TAN VỠ — E HỒI 10s');
          }
        }
      }
      if (!hitEnemy) {
        for (const en of eng.targetableEnemies()) {
          if (en.state === 'death') continue;
          if (Math.abs(en.x - b.x) <= 32 && Math.abs(en.y - 46 - b.y) <= 58) {
            eng.applyDirectDamage(eng.player, en, b.damage, b.isCrit, false);
            if (en.hp > 0) {
              const dir: 1 | -1 = en.x >= eng.player.x ? 1 : -1;
              eng.applyEnemyPostureDamage(
                en,
                Math.round(
                  computePostureCrackDamage('light', en.maxGuardHp, en.isBoss) *
                    eng.stats.guardBreakMult *
                    eng.enader.getCityPostureBreakMult(enaderLv)
                ),
                dir
              );
            }
            eng.vfx.spawnAuraRing(b.x, b.y, b.isFinalRound ? 0xf59e0b : 0x22d3ee, b.isFinalRound ? 30 : 24);
            hitEnemy = true;
            break;
          }
        }
      }
      if (hitEnemy || b.life <= 0 || traveled >= ENADER_CONFIG.pistolRangePx) {
        eng.enader.bullets.splice(i, 1);
      }
    }
    // Allow active enemy and rival attacks to damage nearby 70 HP civilian NPCs
    if (eng.enader.cityActive) {
      const attackers: Fighter[] = [...eng.enemies];
      if (eng.duelPartner?.player) attackers.push(eng.duelPartner.player);
      for (const en of attackers) {
        if (
          en.state === 'death' ||
          !en.currentAttack ||
          en.stateTime < en.currentAttack.activeStart ||
          en.stateTime > en.currentAttack.activeEnd
        ) continue;
        const npcRes = eng.enader.damageNpcsInBox(
          en.x + en.facing * 52,
          en.y - 44,
          74,
          68,
          Math.max(12, Math.round(en.currentAttack.damage * dt * 2.6))
        );
        if (npcRes.cityEnded) {
          if (!eng.hasAnyEnaderCityActive()) eng.arena.setOverrideScene(null);
          eng.skillECooldown = ENADER_CONFIG.cityCooldownAfterEnd * eng.getEffectiveCooldownMult();
          eng.pushEvent('enader', 'ẢO ẢNH THÀNH PHỐ TAN VỠ — E HỒI 10s');
        }
      }
    }
    eng.enader.update(
      dt,
      eng.player.x,
      eng.player.y,
      eng.arena.groundY,
      eng.arena.arenaRight - eng.arena.arenaLeft,
      mw,
      nearest ? nearest.x : null,
      (line) => {
        if (!eng.player) return;
        // Instant un-dodgeable global rail sniper ray (-10%/shot decay + Lv.4 1st shot Crit DMG + Lv.5 +20% Q DMG)
        const sniperScale = eng.enader.getSniperDamageScale(enaderLv);
        const firstCritBonus = eng.enader.getFirstSniperCritDmgBonus(enaderLv);
        const isSniperCrit = firstCritBonus > 0 || battleRandom() < eng.stats.critRate;
        const critMult = isSniperCrit ? eng.stats.critDamage + firstCritBonus : 1;
        const sniperDmg = Math.max(
          1,
          Math.round(
            eng.stats.baseAtk *
              ENADER_CONFIG.sniperDamageMult *
              sniperScale *
              eng.getEffectiveDamageMult() *
              (isSniperCrit ? Math.min(2.25, critMult * 0.72) : 1)
          )
        );
        let hitCount = 0;
        if (eng.duelPartner) {
          for (let i = eng.duelPartner.enader.npcs.length - 1; i >= 0; i--) {
            const npc = eng.duelPartner.enader.npcs[i];
            const d = segmentDistance(
              { x: npc.x, y: npc.y - 44 },
              { x: line.x1, y: line.y1 },
              { x: line.x2, y: line.y2 }
            );
            if (d <= 54) {
              const res = eng.duelPartner.enader.damageNpcById(npc.id, sniperDmg);
              eng.vfx.spawnAuraRing(npc.x, npc.y - 44, 0x22d3ee, 64);
              hitCount++;
              if (res.cityEnded) {
                eng.duelPartner.skillECooldown = ENADER_CONFIG.cityCooldownAfterEnd * eng.duelPartner.getEffectiveCooldownMult();
                eng.pushEvent('enader', 'ẢO ẢNH THÀNH PHỐ TAN VỠ — E HỒI 10s');
              }
            }
          }
        }
        for (const en of eng.targetableEnemies()) {
          if (en.state === 'death') continue;
          const d = segmentDistance(
            { x: en.x, y: en.y - 46 },
            { x: line.x1, y: line.y1 },
            { x: line.x2, y: line.y2 }
          );
          if (d <= 54) {
            eng.applyDirectDamage(eng.player, en, sniperDmg, true, false);
            if (en.hp > 0) {
              const dir: 1 | -1 = en.x >= eng.player.x ? 1 : -1;
              eng.applyEnemyPostureDamage(
                en,
                Math.round(
                  computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                    eng.stats.guardBreakMult *
                    eng.enader.getCityPostureBreakMult(enaderLv)
                ),
                dir
              );
            }
            eng.vfx.spawnAuraRing(en.x, en.y - 46, 0xe0f2fe, 96);
            hitCount++;
          }
        }
        eng.shakeIntensity = Math.max(eng.shakeIntensity, hitCount > 0 ? 16 : 9);
        sound.playGunshot(true);
        if (hitCount > 0) {
          eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, `SNIPER ×${hitCount}!`, 0xecfeff, 18);
        }
      },
      draw
    );
    // Lv.5: Each destroyed City NPC grants +3 Energy & +12% Move Speed (1.5s)
    const npcRewards = eng.enader.consumeNpcDeathRewards(enaderLv);
    if (npcRewards.energyGain > 0) {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + npcRewards.energyGain);
      eng.vfx.spawnFloatingText(
        eng.player.x,
        eng.player.y - 116,
        `+${npcRewards.energyGain} NL · +12% TỐC`,
        0x22d3ee,
        15
      );
    }
    if (eng.enader.cityCooldownPending) {
      eng.enader.cityCooldownPending = false;
      if (!eng.hasAnyEnaderCityActive()) eng.arena.setOverrideScene(null);
      eng.skillECooldown = ENADER_CONFIG.cityCooldownAfterEnd * eng.getEffectiveCooldownMult();
    }
  }
  const enaderVisionOn =
    eng.phase === 'playing' &&
    eng.characterId === 'enader' &&
    Boolean(eng.player && eng.player.hp > 0) &&
    eng.enader.isCityVisionActive();
  if (!eng.party?.updatingReserve) eng.cinematicMotion.setEnaderCityVision(enaderVisionOn, ENADER_CONFIG.cityVisionZoomDivisor);

  // --- TAKII-RO (SS GRAVITY LORD HYBRID) UPDATE LOOP ---
  updateTakiiroRuntime(eng, dt);
  const takiiroVisionOn =
    eng.phase === 'playing' &&
    eng.characterId === 'takiiro' &&
    Boolean(eng.player && eng.player.hp > 0) &&
    eng.takiiro.isUltVisionActive();
  if (!eng.party?.updatingReserve) eng.cinematicMotion.setTakiiroUltVision(takiiroVisionOn, TAKIIRO_CONFIG.qVisionZoomDivisor);
  if (eng.characterId === 'centone' && eng.player) {
    const p = eng.player;
    eng.centone.update(
      dt,
      p.x,
      p.y,
      {
        onVolleyBeam: (shot) => {
          const lv = shot.heroLevel;
          const a = shot.angle;
          const reachMult = (0.88 + eng.stats.vfxScale * 0.12) * eng.stats.reachMult;
          const beamReach = CENTONE_CONFIG.rBeamReachPx * reachMult;
          const mx = p.x + Math.cos(a) * 44 * p.scale;
          const my = p.y - 48 * p.scale + Math.sin(a) * 24 * p.scale;
          const endPt = { x: mx + Math.cos(a) * beamReach, y: my + Math.sin(a) * beamReach };
          const dirX = Math.cos(a) >= 0 ? 1 : -1;
          eng.vfx.spawnSonicShot(mx, my, dirX, beamReach, p.palette, eng.stats.vfxScale * 1.15, true, shot.isFinal, a);
          sound.playSignature('centone', shot.isFinal ? 'skill_q' : 'skill_e');
          const hitRadiusBase = CENTONE_CONFIG.rBeamHalfWidthPx * reachMult;
          const resMult = 1 + eng.centone.getResonanceBonusPct(lv);
          const lv3Mult = eng.centone.getVolleyDmgMult(lv);
          const lv5Mult = eng.centone.getSkillQOrRMult(lv);
          const totalPen = Math.min(0.5, eng.stats.armorPenPct + eng.relicMods.armorPenBonus + CENTONE_CONFIG.rBonusArmorPenPct);
          const trueChance = Math.max(eng.stats.trueDamageChance, CENTONE_CONFIG.rTrueDamageChance);
          for (const en of eng.targetableEnemies()) {
            if (en.hp <= 0 || en.killed || en.state === 'death' || en.invincibleTimer > 0) continue;
            const dist = segmentDistance({ x: en.x, y: en.y - 46 * en.scale }, { x: mx, y: my }, endPt);
            if (dist > hitRadiusBase + 26 * en.scale) continue;
            const isCrit = battleRandom() < eng.stats.critRate;
            const critScale = isCrit ? eng.stats.critDamage : 1;
            const baseRaw = Math.round(
              eng.stats.baseAtk *
                CENTONE_CONFIG.rShotDmgScale *
                eng.getEffectiveDamageMult() *
                resMult *
                lv3Mult *
                lv5Mult *
                critScale
            );
            let dmg = resolveArmorPenetrationDamage(baseRaw, en.armor, totalPen);
            const trueBonus = resolveTrueDamageProc({
              baseAtk: eng.stats.baseAtk,
              trueDamageChance: trueChance,
              isBoss: en.isBoss,
              nextRandom: battleRandom,
            });
            if (trueBonus > 0) {
              dmg += trueBonus;
              eng.vfx.spawnFloatingText(en.x, en.y - 122, `+${trueBonus} ST CHUẨN`, 0xffefc2, 16);
            }
            eng.applyDirectDamage(p, en, Math.max(1, dmg), shot.isFinal, false);
            eng.energy = Math.min(eng.maxEnergy, eng.energy + (5 + (lv >= 3 ? CENTONE_CONFIG.lv3EnergyOnHit : 0)) * eng.stats.energyGainMult);
            const hitDir: 1 | -1 = en.x >= mx ? 1 : -1;
            eng.applyEnemyPostureDamage(
              en,
              Math.round(
                computePostureCrackDamage(shot.isFinal ? 'heavy' : 'light', en.maxGuardHp, en.isBoss) *
                  eng.stats.guardBreakMult *
                  (shot.isFinal ? 1.4 : 1)
              ),
              hitDir
            );
            const prevHits = shot.hitCounts.get(en.id) ?? 0;
            const nextHits = prevHits + 1;
            shot.hitCounts.set(en.id, nextHits);
            if (shot.isFinal && en.hp > 0) {
              en.slowTimer = Math.max(en.slowTimer, eng.centone.getESlowDuration(lv));
              en.vx = hitDir * 210;
            }
            if (nextHits === 2 && en.hp > 0) {
              const shatterDmg = Math.max(
                1,
                Math.round(
                  eng.stats.baseAtk *
                    CENTONE_CONFIG.rShatterBonusDmgScale *
                    eng.getEffectiveDamageMult() *
                    lv5Mult *
                    (en.isBoss ? CENTONE_CONFIG.bossMarkScale : 1)
                )
              );
              eng.applyDirectDamage(p, en, shatterDmg, true, false);
              if (en.isBoss) {
                en.slowTimer = Math.max(en.slowTimer, CENTONE_CONFIG.rBossSlowSec);
              } else {
                en.stunTimer = Math.max(en.stunTimer, CENTONE_CONFIG.rStunSec);
                en.state = 'stunned';
                en.stateTime = 0;
                en.vx = hitDir * 190;
              }
              eng.centone.spawnBurstRing(en.x, en.y - 46, 138, 0x78fff4, 0xc084fc);
              eng.vfx.spawnFloatingText(en.x, en.y - 126, 'VỠ ÂM PHÁ GIÁP!', 0x78fff4, 19);
            }
          }
          eng.shakeIntensity = Math.max(eng.shakeIntensity, shot.isFinal ? 12 : 7);
        },
      },
      draw,
      eng.clock
    );
  }
  if (!eng.party?.updatingReserve && eng.roninSpeedBoostTimer > 0) eng.roninSpeedBoostTimer = Math.max(0, eng.roninSpeedBoostTimer - dt);
  if (!eng.party?.updatingReserve && eng.alkoneBloodEdgeTimer > 0) eng.alkoneBloodEdgeTimer = Math.max(0, eng.alkoneBloodEdgeTimer - dt);
  if (!eng.party?.updatingReserve && eng.denraiFocusTimer > 0) eng.denraiFocusTimer = Math.max(0, eng.denraiFocusTimer - dt);
  if (eng.characterId === 'chind' && eng.player) {
    // Update ChinD 7★ Blossom Dash-Through travel (gives tactile LMB touch-cut window while zipping past enemies!)
    if (eng.chindBlossomDash) {
      const dash = eng.chindBlossomDash;
      dash.timer += dt;
      const frac = Math.min(1, dash.timer / dash.duration);
      const x = dash.startX + (dash.destX - dash.startX) * frac;
      const y = dash.startY + (dash.destY - dash.startY) * frac;
      if (eng.stoneStopsBlink(eng.player, x, y, true)) eng.chindBlossomDash = null;
      else {
        eng.player.x = x;
        eng.player.y = y;
      }
      eng.player.vx = 0;
      eng.player.vy = 0;
      if (battleRandom() < dt * 28) {
        eng.vfx.spawnAfterimage(eng.player.joints, 0xf472b6, eng.player.scale);
      }
      if (frac >= 1 && eng.chindBlossomDash) {
        eng.chindBlossomDash = null;
        eng.chindPetalSlashPendingRetreat = true;
        eng.chindPetalSlashHitAny = false;
        eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 48, 0xf472b6, 66);
        eng.beginAttack(eng.player, PLAYER_ATTACKS.chindPetalSlash);
      }
    }
    eng.chindMarks.update(
      dt,
      eng.enemies.map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
        combatWeakenTimer: e.combatWeakenTimer,
      })),
      eng.clock
    );
  }
  stepSupportHeroesRuntime(eng, dt, draw);
  if (!eng.party?.updatingReserve) stepLiveAllyRuntime(eng, dt, draw);
}
