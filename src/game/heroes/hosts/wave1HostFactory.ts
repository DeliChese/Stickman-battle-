import { applyGearAttackSlow } from '../../features/gearOnHitControl';
import type { StickmanGameEngine } from '../../engine';
import type { AttackSpec } from '../../attacks';
import { PLAYER_ATTACKS } from '../../attacks';
import { sound } from '../../audio';
import type { Fighter } from '../../engineTypes';
import { MIN_AIR_Y } from '../../engineTypes';
import type { FighterState, Vec2 } from '../../types';


import { CHARACTER_DEFINITIONS } from '../../classes';
import { segmentDistance, segmentHitsHead } from '../../features/hurtboxes';
import { JURAEN_E_VISION_MULT } from '../juraen';
import type { MujinkafuUpdateContext } from '../mujinkafu';
import { TAKAYO_ROBOT_BONUS_ARMOR, TAKAYO_ROCKET_PUNCH } from '../takayo';

export function w1_getComboStepNumber(eng: StickmanGameEngine) : number {

  if (!eng.player?.currentAttack) return 0;
  const st = eng.player.currentAttack.state;
  const match = st.match(/(\d)$/);
  return match ? Number(match[1]) : 0;
}

export function w1_triggerGNyxPuppetSync(eng: StickmanGameEngine, spec: AttackSpec) : void {

  if (!eng.player) return;
  eng.gnyx.triggerPuppetBasicAttack(spec.damage, spec.state === 'gnyxAttack3', {
    playerX: eng.player.x,
    playerY: eng.player.y,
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
      isAttackingActive: false,
      attackDamage: 0,
    })),
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    dealDirectDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy, isSpread) => {
      w1_applyGNyxDirectDamage(eng, enemyId, rawDmg, kbX, kbY, stunSec, heavy, Boolean(isSpread));
    },
    spawnAuraRing: (x, y, color, radius) => eng.vfx.spawnAuraRing(x, y, color, radius),
    spawnFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
    pushEvent: (label) => eng.pushEvent('gnyx', label),
  });
}

export function w1_applyGNyxDirectDamage(eng: StickmanGameEngine, enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    isStageSpread: boolean) : void {

  const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
  if (!target || target.hp <= 0) return;
  const robot = eng.isTakayoRobot(target);
  if (isStageSpread && robot) return;
  const dmg = Math.max(1, eng.mode === 'pvp_local' ? rawDmg : eng.mitigateRobotBonus(rawDmg, target, false));
  eng.subtractFighterHp(target, dmg);
  target.flashTimer = 0.1;
  if (!robot && !target.isBoss && !target.isDummy) {
    if (kbX !== 0) target.vx = kbX;
    if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
  }
  if (stunSec > 0 && !eng.isFighterControlImmune(target) && !eng.isEnemyHardControlImmune(target) &&
    !target.isBoss && !target.isDummy) {
    target.stunTimer = Math.max(target.stunTimer, stunSec);
    target.state = 'stunned';
    target.currentAttack = null;
  }
  eng.vfx.spawnImpact(
    target.x,
    target.y - 48,
    eng.player.facing,
    eng.player.palette,
    heavy,
    eng.stats.vfxScale * (isStageSpread ? 0.72 : 0.95)
  );
  if (!isStageSpread) {
    eng.vfx.spawnFloatingText(target.x, target.y - 84, `${dmg}`, heavy ? 0xe0f2fe : 0xf0abfc, heavy ? 20 : 15);
    eng.combo++;
    eng.comboTimer = 2.6;
    eng.maxCombo = Math.max(eng.maxCombo, eng.combo);
    eng.gnyx.propagateStageDamage(
      target.id,
      dmg,
      (id, d, kx, ky, st, hv, sp) => w1_applyGNyxDirectDamage(eng, id, d, kx, ky, st, hv, Boolean(sp)),
      (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s)
    );
  }
  if (target.hp <= 0 && !target.isDummy) {
    eng.handleEnemyKilled(eng.player, target, (Math.sign(kbX) || eng.player.facing) as 1 | -1);
  }
}

export function w1_juraenAimReach(eng: StickmanGameEngine, enteringE = false) : number {

  return eng.characterId === 'juraen' && eng.juraen.form === 'lance' && (enteringE || eng.juraen.aimingE)
    ? 340 * JURAEN_E_VISION_MULT : 340;
}

export function w1_tryJuraenSprint(eng: StickmanGameEngine) : void {

  const p = eng.player;
  if (!p || eng.isPlayerActionLocked(p) || eng.juraen.isBusy() || !eng.juraen.startSprint()) return;
  eng.vfx.spawnAuraRing(p.x, p.y - 30, 0x2dd4bf, 60);
  sound.playDash(false);
}

export function w1_confirmJuraenLeap(eng: StickmanGameEngine, targetX?: number) : void {

  const p = eng.player;
  if (eng.isPlayerActionLocked(p)) return;
  const pinX = targetX ?? (eng.hasMousePos ? eng.getMouseWorldPos().x : p.x + p.facing * 360);
  const res = eng.juraen.confirmELeap(
    p.x, p.y, pinX, eng.arena.arenaLeft, eng.arena.arenaRight,
    () => sound.playJuraenHookBlast(),
    (label) => eng.pushEvent('juraen', label),
  );
  p.invincibleTimer = res.duration;
  if (eng.phase === 'playing') {
    eng.skillECooldown = CHARACTER_DEFINITIONS.juraen.stats.baseCdE * eng.getEffectiveCooldownMult();
  }
  eng.beginAttack(p, { ...PLAYER_ATTACKS.juraenLeapDive, duration: res.duration + 0.08 }, res.facing);
}

export function w1_tryJuraenTransform(eng: StickmanGameEngine) : void {

  if (!eng.player) return;
  if (
    eng.juraen.toggleForm(
      eng.player.x,
      eng.player.y,
      (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
      (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s)
    )
  ) {
    eng.beginAttack(eng.player, PLAYER_ATTACKS.juraenTransform);
    sound.playJuraenTransform();
  }
}

export function w1_fireJuraenAimedSpear(eng: StickmanGameEngine, playShoot: (heavy: boolean) => void) : void {

  const p = eng.player;
  const facing = eng.juraen.fireQSpear(
    p.x,
    p.y,
    playShoot,
    (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
    (label) => eng.pushEvent('juraen', label)
  );
  w1_finishJuraenSpearThrow(eng, facing);
}

export function w1_finishJuraenSpearThrow(eng: StickmanGameEngine, facing: 1 | -1) : void {

  if (eng.phase === 'playing') {
    eng.energy = 0;
    eng.skillQCooldown = CHARACTER_DEFINITIONS.juraen.stats.baseCdQ * eng.getEffectiveCooldownMult();
    eng.applySkillHpCost();
  }
  eng.beginAttack(eng.player, PLAYER_ATTACKS.juraenThrowQ, facing);
}

export function w1_fireJuraenCannonBasic(eng: StickmanGameEngine, isAir: boolean, aimTarget?: Vec2) : void {

  const p = eng.player;
  const spec = isAir ? PLAYER_ATTACKS.juraenAirCannon : PLAYER_ATTACKS.juraenCannonShot;
  eng.beginAttack(p, spec, eng.getPointFacing(p, aimTarget, 16));
  const muzzle: Vec2 = {
    x: p.x + p.facing * 48,
    y: p.y - 50,
  };
  const res = eng.juraen.fireCannonShot(
    muzzle,
    p.facing,
    isAir,
    aimTarget ?? null,
    (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
    (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s)
  );
  sound.playJuraenPressureShot(res.isCrit || !res.isWeakVent);
  if (eng.phase === 'playing') {
    eng.energy = Math.min(eng.maxEnergy, eng.energy + (res.isWeakVent ? 4 : 10) * eng.stats.energyGainMult);
  }
}

export function w1_getJuraenEnemyTargets(eng: StickmanGameEngine) {

  return eng.enemies.map((e) => ({
    id: e.id,
    x: e.x,
    y: e.y,
    scale: e.scale,
    hp: e.hp,
    maxHp: e.maxHp,
    armor: e.armor,
    isBoss: e.isBoss,
    isDummy: e.isDummy,
    state: e.state,
    invincibleTimer: e.invincibleTimer,
  }));
}

export function w1_isJuraenAlternateBasic(eng: StickmanGameEngine, state: FighterState) : boolean {

  return state.startsWith('juraenDagger') || state === 'juraenAirDagger' ||
    state === 'juraenCannonShot' || state === 'juraenAirCannon';
}

export function w1_applyJuraenDirectDamage(eng: StickmanGameEngine, enemyId: number,
    rawDmg: number,
    armorPenPct: number,
    kbX: number,
    kbY: number,
    heavy: boolean,
    tag?: string) : void {

  const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
  if (!target) return;
  const effArmor = Math.max(0, target.armor * (1 - armorPenPct));
  const dmg = Math.max(1, Math.round(rawDmg * (100 / (100 + effArmor))));
  target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
  eng.recordPlayerDamageOut(target, dmg, tag ?? eng.player?.currentAttack?.state ?? eng.player?.state);
  target.flashTimer = 0.1;
  if (!target.isBoss && !target.isDummy) {
    if (kbX !== 0) target.vx = kbX;
    if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
  }
  eng.vfx.spawnImpact(
    target.x,
    target.y - 48,
    eng.player.facing,
    eng.player.palette,
    heavy,
    eng.stats.vfxScale
  );
  eng.spawnDamageNumber(target.x, target.y - 84, dmg, {
    kind: armorPenPct >= 0.2 ? 'pierce' : 'physical',
    heavy,
  });
  eng.combo++;
  eng.comboTimer = 2.6;
  eng.maxCombo = Math.max(eng.maxCombo, eng.combo);
  if (target.hp <= 0 && !target.isDummy) {
    eng.handleEnemyKilled(eng.player, target, (Math.sign(kbX) || eng.player.facing) as 1 | -1);
  }
}

export function w1_tryMujinkafuSheathe(eng: StickmanGameEngine) : void {

  if (!eng.player) return;
  if (eng.mujinkafu.triggerSheatheR(w1_buildMujinkafuCtx(eng))) {
    if (!eng.mujinkafu.drawingQ && eng.player.state !== 'mujinkafuUltSheathe') {
      eng.beginAttack(eng.player, PLAYER_ATTACKS.mujinkafuSheathe);
    }
  }
}

export function w1_buildMujinkafuCtx(eng: StickmanGameEngine) : MujinkafuUpdateContext {

  return {
    hideQPath: eng.mode === 'pvp_local' && eng.secondary,
    playerX: eng.player.x,
    playerY: eng.player.y,
    playerFacing: eng.player.facing,
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      armor: e.armor,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    dealDirectDamage: (enemyId, rawDmg, armorPenPct, kbX, kbY, stunSec, heavy, _tag) => {
      const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
      if (!target || target.hp <= 0) return;
      const robot = eng.isTakayoRobot(target);
      const bonusArmor = robot && eng.mode !== 'pvp_local' ? TAKAYO_ROBOT_BONUS_ARMOR : 0;
      const effArmor = Math.max(0, (target.armor + bonusArmor) * (1 - armorPenPct));
      const dmg = Math.max(1, Math.round(rawDmg * (100 / (100 + effArmor))));
      eng.subtractFighterHp(target, dmg);
      target.flashTimer = 0.12;
      if (!eng.isFighterControlImmune(target) && !eng.isEnemyHardControlImmune(target) &&
        !target.isBoss && !target.isDummy) {
        if (kbX !== 0) target.vx = kbX;
        if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
        if (stunSec > 0) {
          target.stunTimer = Math.max(target.stunTimer, stunSec);
          target.state = 'stunned';
          target.currentAttack = null;
        }
      }
      eng.vfx.spawnImpact(target.x, target.y - 48, eng.player.facing, eng.player.palette, heavy, eng.stats.vfxScale);
      eng.spawnDamageNumber(target.x, target.y - 88, dmg, {
        kind: armorPenPct >= 0.2 ? 'pierce' : 'physical',
        heavy,
      });
      eng.combo++;
      eng.comboTimer = 2.6;
      eng.maxCombo = Math.max(eng.maxCombo, eng.combo);
      if (target.hp <= 0 && !target.isDummy) {
        eng.handleEnemyKilled(eng.player, target, (Math.sign(kbX) || eng.player.facing) as 1 | -1);
      }
    },
    stunOrSlowEnemy: (enemyId, stunSec, bossSlowSec, tag) => {
      const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
      if (!target || target.hp <= 0 || eng.isFighterControlImmune(target)) return;
      if (target.isBoss || eng.isEnemyHardControlImmune(target)) {
        target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, bossSlowSec);
      } else if (!target.isDummy) {
        target.stunTimer = Math.max(target.stunTimer, stunSec);
        target.state = 'stunned';
        target.currentAttack = null;
      }
      eng.vfx.spawnFloatingText(target.x, target.y - 96, tag, 0xcbd5e1, 17);
    },
    canBlinkTo: (x, y) => !eng.stoneStopsBlink(eng.player, x, y, true),
    limitDashX: (x, y) => eng.limitAodawaMovement(eng.player.x, x, Math.min(eng.player.y, y)),
    movePlayerTo: (x, y, facing, spawnGhost) => {
      if (spawnGhost) {
        eng.vfx.spawnAfterimage(eng.player.joints, 0xf8fafc, eng.player.scale);
      }
      eng.player.x = Math.max(eng.arena.arenaLeft + 52, Math.min(eng.arena.arenaRight - 52, x));
      eng.player.y = y;
      eng.player.vx = 0;
      eng.player.vy = 0;
      eng.player.facing = facing;
    },
    modifyEnergy: (delta) => {
      eng.energy = Math.max(0, Math.min(eng.maxEnergy, eng.energy + delta));
    },
    addSkillECooldown: (extraSec) => {
      eng.skillECooldown = Math.max(0, eng.skillECooldown) + extraSec;
    },
    onQFinished: () => {
      eng.beginAttack(eng.player, PLAYER_ATTACKS.mujinkafuUltSheathe);
    },
    addShake: (a) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    triggerScreenFlash: (color, alpha) => {
      eng.screenFlashColor = color;
      eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, alpha);
    },
    spawnAuraRing: (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label) => eng.pushEvent('mujinkafu', label),
    playSlash: (step) => sound.playMujinkafuVoidSlash(step >= 4),
    playDash: () => sound.playMujinkafuVoidStep(),
    playBurst: () => sound.playMujinkafuSheathe(),
  };
}

export function w1_applyNewHeroDirectDamage(eng: StickmanGameEngine, enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    opts?: {
      isPhysical?: boolean;
      isArmorPen?: boolean;
      forceCrit?: boolean;
      guardBreak?: boolean;
      tag?: string;
      bypassTimeStore?: boolean;
      preserveMotion?: boolean;
      extraLifesteal?: number;
    }) : void {

  const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
  if (!target || !eng.player || target.hp <= 0 || target.killed || eng.isDenraiStealthed(target)) return;
  const robot = eng.isTakayoRobot(target);
  const physical = opts?.isPhysical ?? (CHARACTER_DEFINITIONS[eng.characterId].stats.damageType !== 'magic');
  let dmg = Math.max(1, Math.round(eng.mode === 'pvp_local' ? rawDmg : eng.mitigateRobotBonus(rawDmg, target, physical)));
  if (robot && opts?.bypassTimeStore) return;
  // Chronos Q Time Stop: store all damage as Time Marks to detonate ALL AT ONCE (+25%) when time resumes!
  if (
    eng.characterId === 'chronos' &&
    !opts?.bypassTimeStore &&
    eng.chronos.tryStoreTimeDamage(target.id, dmg, target.x, target.y, (x, y, t, c, s) =>
      eng.vfx.spawnFloatingText(x, y, t, c, s)
    )
  ) {
    target.flashTimer = 0.08;
    eng.vfx.spawnImpact(target.x, target.y - 52, eng.player.facing, eng.player.palette, false, eng.stats.vfxScale * 0.78);
    sound.playHit(false);
    eng.combo++;
    eng.comboTimer = 3.2;
    eng.maxCombo = Math.max(eng.maxCombo, eng.combo);
    return;
  }
  if (!robot && opts?.isPhysical && target.physVulnTimer > 0) {
    dmg = Math.round(dmg * 1.05);
  }
  if (!robot && opts?.guardBreak) {
    target.guardHp = 0;
  }
  const penRate = opts?.isPhysical ? eng.stats.armorPenPct : Math.max(eng.stats.armorPenPct, eng.stats.magicPenPct);
  if (penRate > 0 && target.armor > 0) {
    dmg = Math.round(dmg * (1 + penRate * 0.35));
  }
  const hpBefore = target.hp;
  eng.withDamageBucket(eng.inferPlayerDamageBucket(opts?.tag), () => eng.subtractFighterHp(target, dmg));
  const totalLifesteal = eng.stats.lifestealPct + eng.relicMods.lifestealPct;
  const normalLeech = totalLifesteal > 0 ? Math.max(1, Math.round(dmg * totalLifesteal)) : 0;
  const extraLeech = (hpBefore - Math.max(0, target.hp)) * (opts?.extraLifesteal ?? 0);
  const totalHeal = Math.round((normalLeech + extraLeech) * (eng.mapPhysics?.getPlayerHealMult() ?? 1));
  if (totalHeal > 0) eng.healFighter(eng.player, totalHeal);
  if (eng.stats.onHitSlowSec > 0) {
    target.slowTimer = Math.max(target.slowTimer, eng.stats.onHitSlowSec);
  }
  applyGearAttackSlow(target, eng.stats, eng.isFighterControlImmune(target));
  if (eng.stats.onHitBurnDps > 0) {
    target.burnTimer = Math.max(target.burnTimer, 2.5);
    if (eng.stats.onHitBurnDps >= target.burnDps) target.burnOwner = eng.characterId;
    target.burnDps = Math.max(target.burnDps, eng.stats.onHitBurnDps);
  }
  target.flashTimer = 0.12;
  const controlImmune = eng.isFighterControlImmune(target) || eng.isEnemyHardControlImmune(target);
  if (!controlImmune && !opts?.preserveMotion) {
    target.vx = kbX;
    target.vy = Math.min(target.vy, kbY);
  }
  if (!controlImmune && stunSec > 0 && !target.isBoss && !target.isDummy) {
    target.currentAttack = null;
    target.pendingEnemyAttack = null;
    target.telegraphTimer = 0;
    target.state = 'stunned';
    target.stateTime = 0;
    target.stunTimer = Math.max(target.stunTimer, stunSec);
  } else if (stunSec > 0 && target.isBoss) {
    // Boss PvE Rule: immune to hard stun -> 25% slow!
    target.slowTimer = Math.max(target.slowTimer, 1.8);
  }
  if (opts?.forceCrit) {
    eng.vfx.spawnImpactFlareAsset(target.x, target.y - 52, 0xfacc15, 0.42 * eng.stats.vfxScale);
  }
  eng.vfx.spawnImpact(
    target.x,
    target.y - 52,
    (Math.sign(kbX) || eng.player.facing) as 1 | -1,
    eng.player.palette,
    heavy || Boolean(opts?.forceCrit),
    eng.stats.vfxScale
  );
  const heroDmgType = CHARACTER_DEFINITIONS[eng.characterId].stats.damageType;
  const dmgKind = opts?.isArmorPen
    ? 'pierce'
    : opts?.isPhysical
    ? 'physical'
    : heroDmgType === 'magic'
    ? 'magic'
    : 'physical';
  eng.spawnDamageNumber(target.x, target.y - 98 * target.scale, dmg, {
    kind: dmgKind,
    isCrit: Boolean(opts?.forceCrit),
    heavy,
  });
  sound.playHit(heavy || Boolean(opts?.forceCrit));
  eng.combo++;
  eng.comboTimer = 2.8;
  eng.maxCombo = Math.max(eng.maxCombo, eng.combo);
  if (!robot && !target.isPlayer && target.archetype === 'duelist') {
    eng.duelAi.onAiDamaged(dmg);
  }
  if (target.hp <= 0 && !target.isDummy) {
    eng.handleEnemyKilled(eng.player, target, (Math.sign(kbX) || eng.player.facing) as 1 | -1);
  }
}

export function w1_startTakayoRocketPunch(eng: StickmanGameEngine, f: Fighter, aim: Vec2) : void {

  const dx = aim.x - f.x;
  const dy = aim.y - (f.y - 64 * f.scale);
  const facing = Math.abs(dx) > 6 ? dx > 0 ? 1 : -1 : f.facing;
  const tilt = Math.max(-1.12, Math.min(1.12, Math.atan2(dy, Math.max(12, Math.abs(dx)))));
  f.takayoRocketAngle = facing === 1 ? tilt : Math.PI - tilt;
  eng.beginAttack(f, PLAYER_ATTACKS.takayoRocketPunchE, facing);
}

export function w1_aimTakayoRocketPose(eng: StickmanGameEngine, f: Fighter, pose: Fighter['pose'], angle?: number) : void {

  if (f.state !== 'takayoRocketPunchE' || angle === undefined || !Number.isFinite(angle)) return;
  const aim = Math.atan2(Math.cos(angle) * f.facing, Math.sin(angle));
  pose.upperArmR += (aim - Math.PI / 2) * 0.65;
  pose.lowerArmR += (aim - Math.PI / 2) * 0.35;
}

export function w1_updateTakayoRocketPunch(eng: StickmanGameEngine, f: Fighter, spec: AttackSpec, dt: number, activeStart: number, activeEnd: number) : void {

  if (f.stateTime >= f.stateDuration) {
    f.currentAttack = null;
    f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
    f.takayoRocketAngle = undefined;
    return;
  }
  const angle = f.takayoRocketAngle ?? (f.facing === 1 ? 0 : Math.PI);
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  if (f.stateTime < activeStart || f.stateTime - dt >= activeEnd) {
    f.vx *= Math.pow(0.76, dt * 60);
    return;
  }
  if (!f.slashSpawned) {
    f.slashSpawned = true;
    sound.playTakayoMissile();
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 7);
    eng.vfx.spawnEmber(f.joints.elbowR.x, f.joints.elbowR.y, f.palette.slashMid);
    if (uy < 0) f.vy = Math.min(f.vy, uy * 480);
    else if (eng.isAirborne(f)) f.vy = Math.max(f.vy, uy * 480);
  }
  f.vx = ux * TAKAYO_ROCKET_PUNCH.thrust;
  const origin = { x: f.x, y: f.y - 64 * f.scale };
  const reach = TAKAYO_ROCKET_PUNCH.reach * f.scale + Math.abs(f.vx * dt);
  const end = { x: origin.x + ux * reach, y: origin.y + uy * reach };
  const baseAtk = f.isPlayer ? eng.stats.baseAtk : CHARACTER_DEFINITIONS.takayo.stats.baseAtk;
  const damage = Math.round(baseAtk * TAKAYO_ROCKET_PUNCH.attackScale * (f.isPlayer ? 1 : 1.55));
  const targets = f.isPlayer ? eng.targetableEnemies() : eng.getEnemyAttackTargets();
  for (const target of targets) {
    if (target.hp <= 0 || target.state === 'death' || f.hitTargets.has(target.id)) continue;
    const point = { x: target.x, y: target.y - 48 * target.scale };
    if ((point.x - origin.x) * ux + (point.y - origin.y) * uy < -12) continue;
    if (segmentDistance(point, origin, end) > TAKAYO_ROCKET_PUNCH.radius &&
      !segmentHitsHead(eng.fighterHead(target), origin, end, TAKAYO_ROCKET_PUNCH.radius)) continue;
    if (eng.limitAodawaMovement(f.x, target.x, Math.min(f.y, target.y)) !== target.x) continue;
    if (target.isPlayer ? eng.checkPlayerDefenseNegation(f, target) : target.invincibleTimer > 0) continue;
    f.hitTargets.add(target.id);
    eng.resolveIncomingHit(f, target, { ...spec, damage });
    if (target.hp <= 0 || target.state === 'block' || eng.isFighterControlImmune(target) ||
      eng.isEnemyHardControlImmune(target)) continue;
    if (target.isBoss) {
      target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, 2);
    } else {
      const stun = target.isPlayer && eng.mode === 'duel'
        ? eng.duelAi.computeDiminishedPlayerStun(TAKAYO_ROCKET_PUNCH.stun)
        : !target.isPlayer && eng.mode === 'duel'
          ? eng.duelAi.computeDiminishedAiStun(TAKAYO_ROCKET_PUNCH.stun).duration : TAKAYO_ROCKET_PUNCH.stun;
      if (stun > 0) {
        target.state = 'stunned';
        target.stateTime = 0;
        target.currentAttack = null;
        target.pendingEnemyAttack = null;
        target.stunTimer = Math.max(target.stunTimer, stun);
      }
    }
    eng.vfx.spawnImpactFlareAsset(point.x, point.y, 0xffdf9b, 0.42 * eng.stats.vfxScale);
    eng.vfx.spawnAuraRing(point.x, point.y, 0xff9b56, 85);
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 13);
  }
}

export function w1_buildTakayoCtx(eng: StickmanGameEngine) {

  const p = eng.player;
  return {
    playerX: p.x,
    playerY: p.y,
    playerFacing: p.facing,
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
      atkDebuffTimer: e.atkDebuffTimer,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    damageMult: eng.getEffectiveDamageMult(),
    limitDashX: (x: number, y: number) => eng.limitAodawaMovement(p.x, x, Math.min(p.y, y)),
    movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => {
      if (spawnGhost) eng.vfx.spawnAfterimage(p.joints, p.palette.outline, p.scale);
      p.x = x;
      p.y = y;
      p.facing = facing;
    },
    applyTakayoDebuff: (enemyId: number, durationSec: number) => {
      const en = eng.enemies.find((e) => e.id === enemyId);
      if (!en || eng.isTakayoRobot(en)) return;
      en.atkDebuffTimer = Math.max(en.atkDebuffTimer, durationSec);
      en.physVulnTimer = Math.max(en.physVulnTimer, durationSec);
      if (en.isBoss) en.slowTimer = Math.max(en.slowTimer, 2.0);
    },
    slamThrowEnemyBehind: (enemyId: number, destX: number, stunSec: number) => {
      const en = eng.enemies.find((e) => e.id === enemyId && !e.isBoss && !e.isDummy);
      if (!en || eng.isFighterControlImmune(en) || eng.isEnemyHardControlImmune(en)) return;
      en.x = destX;
      en.y = eng.arena.groundY - 12;
      en.vx = -p.facing * 180;
      en.vy = -120;
      en.currentAttack = null;
      en.state = 'stunned';
      en.stateTime = 0;
      en.stunTimer = Math.max(en.stunTimer, stunSec);
      eng.vfx.spawnDust(destX, eng.arena.groundY, 0, 14);
    },
    dealPhysicalDamage: (enemyId: number, rawDmg: number, kbX: number, kbY: number, stunSec: number, heavy: boolean, tag?: string) => {
      w1_applyNewHeroDirectDamage(eng, enemyId, rawDmg, kbX, kbY, stunSec, heavy, { isPhysical: true, tag });
    },
    addEnergy: (amt: number) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
    },
    addShake: (a: number) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    spawnAuraRing: (x: number, y: number, c: number, r: number) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label: string) => eng.pushEvent('takayo', label),
    playBurst: () => sound.playTakayoRobotRoar(),
    playDash: () => sound.playTakayoGrabSlam(),
  };
}

export function w1_buildOceanorCtx(eng: StickmanGameEngine, mouseWorld: Vec2) {

  const p = eng.player;
  return {
    playerX: p.x,
    playerY: p.y,
    playerFacing: p.facing,
    tridentTip: { x: p.x + p.facing * 18 * p.scale, y: p.y - 48 * p.scale },
    mouseWorld,
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      invincibleTimer: e.invincibleTimer,
      resistsCarry: eng.isFighterControlImmune(e) || eng.isEnemyHardControlImmune(e),
      state: e.state,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    damageMult: eng.getEffectiveDamageMult(),
    critRate: eng.stats.critRate + eng.relicMods.critRateBonus,
    critDamage: eng.stats.critDamage + eng.relicMods.critDmgBonus,
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    dealOceanDamage: (
      enemyId: number,
      rawDmg: number,
      kbX: number,
      kbY: number,
      stunSec: number,
      heavy: boolean,
      forceCrit: boolean,
      tag?: string
    ) => {
      if (eng.mode === 'pvp_local') {
        eng.pvpSync.sendHit({
          dmg: rawDmg, heavy, isCrit: forceCrit, isPhysical: true,
          dir: (Math.sign(kbX) || p.facing) as 1 | -1,
          kbX, kbY, stunSec, slowSec: 0, burnDps: 0, burnSec: 0,
          poisonSec: 0, atkDebuffSec: 0, physVulnSec: 0, combatWeakenSec: 0,
        });
        return;
      }
      w1_applyNewHeroDirectDamage(eng, enemyId, rawDmg, kbX, kbY, stunSec, heavy, { forceCrit, tag });
    },
    moveEnemyTo: (
      enemyId: number, x: number, y: number, state?: 'impaled' | 'thrown' | 'stunned', caughtDuringDodge?: boolean,
    ) => {
      const en = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death' && !e.isBoss);
      if (!en || en.hp <= 0 || eng.isFighterControlImmune(en) || eng.isEnemyHardControlImmune(en)) return;
      const caughtDodger = caughtDuringDodge === true && en.state === 'dodge';
      if (en.invincibleTimer > 0 && !caughtDodger) return;
      const point = {
        x: Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, x)),
        y: Math.min(eng.arena.groundY, Math.max(MIN_AIR_Y + 25, y)),
      };
      if (eng.mode === 'pvp_local') {
        eng.oceanorCarry = caughtDodger ? { ...point, caughtDuringDodge: true } : point;
        return;
      }
      if (caughtDodger) en.invincibleTimer = 0;
      en.x = point.x;
      en.y = point.y;
      en.vx = 0;
      en.vy = 0;
      en.currentAttack = null;
      if (state) {
        en.state = state;
        en.stateTime = 0;
        if (state === 'impaled') en.impaleTimer = 0.25;
        if (state === 'stunned') en.stunTimer = Math.max(en.stunTimer, 0.5);
      }
    },
    addEnergy: (amt: number) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
    },
    addShake: (a: number) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    spawnAuraRing: (x: number, y: number, c: number, r: number) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label: string) => eng.pushEvent('oceanor', label),
    playLightning: () => sound.playThunderStrike(),
    playSharkRoar: () => sound.playOceanorSharkRoar(),
    playSplash: () => sound.playOceanorSplash(),
  };
}
