import { applyGearAttackSlow } from './gearOnHitControl';
import type { StickmanGameEngine } from '../engine';
import { Fighter } from '../engineTypes';
import { TAKAYO_ROBOT_BONUS_MAGIC_ARMOR } from '../heroes/takayo';
import { sound } from '../audio';
import { STAGGER_DURATION_BOSS, STAGGER_DURATION_NORMAL, computePostureCrackDamage } from './combatFeel';
import { ELITE_BREAK_STAGGER_SECONDS } from './eliteBattle';
import { t } from '../../i18n/i18n';
import { MAP_PHYSICS_CONFIG } from './mapPhysics';
import { AttackSpec } from '../attacks';
import { battleRandom } from './duelRandom';
import { isFlyingArchetype } from './flyingEnemyAi';
import type { EnemyTraitEntity } from './enemyTraits';
import { tryTransformMutantCocoon } from './newEnemyMechanics';

export function cmbDef_applyMagicDamage(eng: StickmanGameEngine, attacker: Fighter, target: Fighter, rawDmg: number, heavy: boolean, keepStun: boolean, magicPenPct = 0, extraTag?: string) : void {

  if (eng.isDenraiStealthed(target)) return;
  const takiiroShred =
    attacker.isPlayer && eng.characterId === 'takiiro'
      ? eng.takiiro.getTargetArmorShredPct(target.id)
      : 0;
  const totalMagicPen = Math.min(
    0.85,
    magicPenPct + takiiroShred + (attacker.isPlayer ? eng.stats.magicPenPct : 0)
  );
  const robotArmor = eng.mode !== 'pvp_local' && eng.isTakayoRobot(target) ? TAKAYO_ROBOT_BONUS_MAGIC_ARMOR : 0;
  const effMagicArmor = Math.max(0, (target.magicArmor + robotArmor) * (1 - totalMagicPen));
  const dmg = Math.max(1, Math.round(rawDmg * (100 / (100 + effMagicArmor))));
  target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
  if (attacker.isPlayer) {
    eng.recordPlayerDamageOut(target, dmg, extraTag ?? eng.player?.currentAttack?.state ?? eng.player?.state);
  }
  target.flashTimer = 0.1;
  if (attacker.isPlayer && !target.isPlayer) {
    applyGearAttackSlow(target, eng.stats, eng.isFighterControlImmune(target));
    const takiiroLs =
      eng.characterId === 'takiiro' ? eng.takiiro.getSpatialLifestealBonus(eng.stats.heroLevel) : 0;
    const totalLifesteal = eng.stats.lifestealPct + eng.relicMods.lifestealPct + takiiroLs;
    if (totalLifesteal > 0) {
      eng.healFighter(attacker, Math.max(1, Math.round(dmg * totalLifesteal * (eng.mapPhysics?.getPlayerHealMult() ?? 1))));
    }
    if (eng.stats.onHitSlowSec > 0) {
      target.slowTimer = Math.max(target.slowTimer, eng.stats.onHitSlowSec);
    }
    if (eng.stats.onHitBurnDps > 0) {
      target.burnTimer = Math.max(target.burnTimer, 2.5);
      if (eng.stats.onHitBurnDps >= target.burnDps) target.burnOwner = eng.characterId;
      target.burnDps = Math.max(target.burnDps, eng.stats.onHitBurnDps);
    }
  }

  const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
  eng.vfx.spawnImpact(target.x, target.y - 52 * target.scale, dir, attacker.palette, heavy, eng.stats.vfxScale * 0.9);
  sound.playHit(heavy);
  cmbDef_spawnDamageNumber(eng, target.x, target.y - 96 * target.scale, dmg, { kind: 'magic', heavy });

  if (attacker.isPlayer) {
    eng.combo++;
    eng.comboTimer = 2.8;
    if (eng.combo > eng.maxCombo) eng.maxCombo = eng.combo;
    eng.energy = Math.min(eng.maxEnergy, eng.energy + (heavy ? 5 : 9) * eng.stats.energyGainMult);
  }

  if (target.hp <= 0 && !target.isDummy) {
    eng.handleEnemyKilled(attacker, target, dir);
  } else if (!keepStun && target.state !== 'stunned' && !eng.isTakayoRobot(target)) {
    target.vx = dir * 115;
  }
}

export function cmbDef_applyEnemyPostureDamage(eng: StickmanGameEngine, target: Fighter, postureDmg: number, dir: 1 | -1) : void {

  if (target.isPlayer || target.state === 'death' || target.killed || postureDmg <= 0 || eng.isTakayoRobot(target)) return;
  const bonus = target.isBoss ? (eng.hasTactic('p_2b') ? 0.08 : 0)
    : eng.hasTactic('p_2a') && eng.squadAi?.isElite(target.id) ? 0.12 : 0;
  target.guardHp = Math.max(0, target.guardHp - (bonus ? Math.round(postureDmg * (1 + bonus)) : postureDmg));
  target.guardRegenDelay = target.isBoss ? 2.6 : 3.0;
  if (target.guardHp <= 0 && target.staggerTimer <= 0) {
    const isElite = Boolean(target.isEliteCommander && !target.isBoss);
    target.staggerTimer = isElite
      ? ELITE_BREAK_STAGGER_SECONDS
      : target.isBoss
      ? STAGGER_DURATION_BOSS
      : STAGGER_DURATION_NORMAL;
    target.guardRegenDelay = isElite ? 3.8 : target.isBoss ? 2.6 : 3.0;
    target.currentAttack = null;
    target.pendingEnemyAttack = null;
    target.telegraphTimer = 0;
    target.comboFollowupLeft = 0;
    target.state = 'hit';
    target.stateTime = 0;
    target.stateDuration = isElite ? 0.52 : 0.38;
    target.vx = dir * (target.isBoss ? 190 : isElite ? 280 : 320);
    target.flashTimer = isElite ? 0.3 : 0.22;
    if (isElite) {
      sound.playEliteGuardBreak();
      eng.vfx.spawnGuardBreak(target.x, target.y - 56 * target.scale);
      eng.vfx.spawnAuraRing(target.x, target.y - 52 * target.scale, 0xfef08a, 210);
      eng.vfx.spawnAuraRing(target.x, target.y - 52 * target.scale, 0xf43f5e, 165);
      eng.vfx.spawnFloatingText(target.x, target.y - 128 * target.scale, t('elite.guardBreakFloat'), 0xfef08a, 24);
      eng.hitstopTimer = Math.max(eng.hitstopTimer, 0.12);
      eng.combatFeel.addDirectionalImpact(dir, -0.3, 20, 14);
      eng.pushEvent('guardBreak', t('elite.guardBreakFloat'), target);
    } else {
      sound.playGuardBreak();
      eng.vfx.spawnGuardBreak(target.x, target.y - 56 * target.scale);
      eng.vfx.spawnAuraRing(target.x, target.y - 52 * target.scale, 0xfacc15, target.isBoss ? 185 : 135);
      eng.vfx.spawnFloatingText(target.x, target.y - 122 * target.scale, 'PHÁ THẾ! +35% ST', 0xfacc15, 22);
      eng.hitstopTimer = Math.max(eng.hitstopTimer, 0.095);
      eng.combatFeel.addDirectionalImpact(dir, -0.25, 16, 12);
      eng.pushEvent('guardBreak', 'PHÁ THẾ — +35% SÁT THƯƠNG!', target);
    }
    if (eng.phase === 'playing' && eng.mode !== 'pvp_local') {
      const stRes = eng.styleFinisher.registerMove('posture_break', isElite ? 165 : 130, 'PHÁ THẾ!', true);
      if (stRes.promoted) sound.playStyleUp(eng.styleFinisher.getGradeIndex());
      eng.styleFinisher.triggerImpactFrame(isElite ? 0.1 : 0.085, true, -0.3, isElite ? 0xfef08a : 0xfacc15);
    }
  }
}

export function cmbDef_checkPlayerDefenseNegation(eng: StickmanGameEngine, attacker: Fighter, target: Fighter, undodgeable = false) : boolean {

  if ((target.immortalTimer ?? 0) > 0 || (target.isPlayer && eng.teamSupportBuffs.immortalTimer > 0)) {
    attacker.hitTargets.add(target.id);
    eng.vfx.spawnAuraRing(target.x, target.y - 48, 0xfef08a, 78);
    eng.vfx.spawnFloatingText(target.x, target.y - 118, 'BẤT TỬ!', 0xfef08a, 18);
    return true;
  }
  if (eng.isDenraiStealthed(target)) return true;
  if (!undodgeable && target.invincibleTimer > 0) {
    if (target.state === 'dodge' && !attacker.perfectDodgedThisAttack) {
      attacker.perfectDodgedThisAttack = true;
      if (!eng.tacticDodgeUsed && target.isPlayer) {
        eng.tacticDodgeUsed = true;
        if (eng.hasTactic('c_1')) eng.energy = Math.min(eng.maxEnergy, eng.energy + 3);
        if (eng.hasTactic('c_2a')) eng.skillECooldown = Math.max(0, eng.skillECooldown - 0.3);
      }
      eng.slowMoTimer = 0.28;
      eng.energy = Math.min(eng.maxEnergy, eng.energy + 25 * eng.stats.energyGainMult);
      eng.vfx.spawnAuraRing(target.x, target.y - 46, 0x38bdf8, 145);
      eng.vfx.spawnFloatingText(target.x, target.y - 115, 'PERFECT DODGE!', 0x7dd3fc, 22);
      sound.playDash(true);
      if (!attacker.isPlayer) {
        const pDir: 1 | -1 = attacker.x >= target.x ? 1 : -1;
        cmbDef_applyEnemyPostureDamage(eng, 
          attacker,
          computePostureCrackDamage('perfect_dodge', attacker.maxGuardHp, attacker.isBoss),
          pDir
        );
      }
      if (eng.phase === 'playing' && eng.mode !== 'pvp_local') {
        const stRes = eng.styleFinisher.registerMove('perfect_dodge', 120, 'NÉ HOÀN HẢO!', true);
        if (stRes.promoted) {
          sound.playStyleUp(eng.styleFinisher.getGradeIndex());
        }
        eng.styleFinisher.triggerImpactFrame(0.06, false, 0.22, 0x38bdf8);
        if (eng.activeModifier === 'assassin_mist' && eng.skillECooldown > 0) {
          eng.skillECooldown = Math.max(0, eng.skillECooldown * 0.5);
          eng.vfx.spawnFloatingText(target.x, target.y - 142, 'SƯƠNG SÁT THỦ: -50% CD E!', 0xa855f7, 16);
        }
      }
      if (eng.characterId === 'ronin' && Math.abs(attacker.x - target.x) < 220) {
        eng.vfx.spawnXSlash(attacker.x, attacker.y - 52, target.facing, 118, target.palette, eng.stats.vfxScale, false);
        cmbDef_applyDirectDamage(eng, target, attacker, Math.round(32 * eng.stats.damageMult), true, false);
        eng.pushEvent('dodge', 'IAIDO PERFECT COUNTER!');
      } else {
        eng.pushEvent('dodge', 'PERFECT DODGE!');
      }
    }
    return true;
  }
  if (!undodgeable && eng.tryChindSubstitute()) {
    attacker.hitTargets.add(target.id);
    return true;
  }
  if (eng.combatFeel.isDeflectActive()) {
    const defRes = eng.combatFeel.resolveIncomingDefense(
      attacker.telegraphKind,
      attacker.maxGuardHp,
      attacker.isBoss
    );
    const clashDir: 1 | -1 = attacker.x >= target.x ? 1 : -1;
    const clashX = (attacker.x + target.x) * 0.5;
    const clashY = target.y - 54;
    if (defRes.outcome === 'perfect_deflect') {
      if (target.stance === 'boeshoko') eng.grantBoeshokoCharge(target);
      attacker.hitTargets.add(target.id);
      attacker.currentAttack = null;
      attacker.pendingEnemyAttack = null;
      attacker.telegraphTimer = 0;
      attacker.vx = clashDir * (attacker.isBoss ? 220 : 340);
      target.state = eng.isFighterGrounded(target) ? 'idle' : 'fall';
      const bloodMoonBonus = eng.mapPhysics.isBloodMoonActive();
      eng.energy = Math.min(
        eng.maxEnergy,
        eng.energy + (defRes.energyGain + eng.stats.deflectEnergyBonus + (bloodMoonBonus ? MAP_PHYSICS_CONFIG.bloodMoonDeflectEnergyBonus : 0)) * eng.stats.energyGainMult
      );
      if (bloodMoonBonus) {
        const healAmt = Math.max(4, Math.round(target.maxHp * MAP_PHYSICS_CONFIG.bloodMoonDeflectHealPct * eng.mapPhysics.getPlayerHealMult()));
        eng.healFighter(target, healAmt);
      }
      sound.playPerfectDeflect(eng.combatFeel.deflectStreak);
      eng.vfx.spawnBlockClash(clashX, clashY, clashDir);
      eng.vfx.spawnAuraRing(target.x, target.y - 50, 0xfacc15, 138);
      eng.vfx.spawnFloatingText(
        target.x,
        target.y - 122,
        bloodMoonBonus
          ? 'PHÁ CUỒNG NỘ! +6% HP'
          : eng.combatFeel.deflectStreak >= 2
          ? `PHẢN ĐÒN ×${eng.combatFeel.deflectStreak}!`
          : 'PHẢN ĐÒN HOÀN HẢO!',
        0xfef08a,
        22
      );
      eng.hitstopTimer = Math.max(eng.hitstopTimer, defRes.hitstop);
      eng.combatFeel.addDirectionalImpact(clashDir, -0.15, defRes.shake, 11);
      cmbDef_applyEnemyPostureDamage(eng, 
        attacker,
        Math.round(
          defRes.postureDamageToAttacker *
            (1 + eng.stats.deflectPostureBonusPct + (eng.hasTactic('c_2b') ? 0.12 : 0)) *
            (bloodMoonBonus ? MAP_PHYSICS_CONFIG.bloodMoonDeflectPostureMult : 1)
        ),
        clashDir
      );
      if (eng.mode === 'expedition' && eng.mutationMods?.parryShockwave) {
        const shockDmg = Math.max(16, Math.round(eng.stats.baseAtk * 1.4));
        eng.vfx.spawnAuraRing(target.x, target.y - 46, 0xfacc15, 240);
        for (const en of eng.enemies) {
          if (en.killed || en.state === 'death' || en.isDummy) continue;
          if (Math.abs(en.x - target.x) <= 240) {
            eng.subtractFighterHp(en, shockDmg);
            if (!en.isBoss) {
              en.vx = (en.x >= target.x ? 1 : -1) * 420;
              en.state = 'knockback';
              en.stateTime = 0;
            }
            eng.vfx.spawnFloatingText(en.x, en.y - 108, `SÓNG PHẢN -${shockDmg}`, 0xfef08a, 17);
            if (en.hp <= 0) eng.handleEnemyKilled(target, en, en.x >= target.x ? 1 : -1);
          }
        }
      }
      if (eng.phase === 'playing' && eng.mode !== 'pvp_local') {
        const stRes = eng.styleFinisher.registerMove('perfect_deflect', 140, 'PHẢN ĐÒN HOÀN HẢO!', true);
        if (stRes.promoted) sound.playStyleUp(eng.styleFinisher.getGradeIndex());
        eng.styleFinisher.triggerImpactFrame(0.068, false, 0.25, 0xfacc15);
      }
      eng.pushEvent('deflect', 'PHẢN ĐÒN HOÀN HẢO — ĐÒN KẾ 100% CRIT!');
      return true;
    }
    if (defRes.outcome === 'partial_guard') {
      attacker.hitTargets.add(target.id);
      const rawChip = Math.max(4, Math.round((attacker.currentAttack?.damage ?? 18) * defRes.damageMult));
      const effArmor = eng.getEffectivePlayerArmor();
      const mitigatedChip = Math.max(2, Math.round(rawChip * (100 / (100 + effArmor))));
      const finalChip = eng.absorbPlayerDamageWithShield(mitigatedChip);
      target.hp = Math.max(1, target.hp - finalChip);
      if (!eng.resistsHitReaction(target)) target.vx = -clashDir * 145;
      eng.energy = Math.min(eng.maxEnergy, eng.energy + defRes.energyGain);
      sound.playBlock();
      eng.vfx.spawnBlockClash(clashX, clashY, -clashDir as 1 | -1);
      eng.vfx.spawnFloatingText(target.x, target.y - 104, `ĐỠ -${finalChip}`, 0x93c5fd, 16);
      eng.hitstopTimer = Math.max(eng.hitstopTimer, defRes.hitstop);
      eng.combatFeel.addDirectionalImpact(-clashDir, 0, defRes.shake, 5);
      cmbDef_applyEnemyPostureDamage(eng, attacker, defRes.postureDamageToAttacker, clashDir);
      return true;
    }
    if (defRes.outcome === 'guard_crushed') {
      target.state = eng.isFighterGrounded(target) ? 'idle' : 'fall';
      sound.playGuardBreak();
      eng.vfx.spawnFloatingText(target.x, target.y - 124, '⚠ PHÁ PHÒNG — PHẢI NÉ!', 0xf87171, 21);
      eng.combatFeel.addDirectionalImpact(-clashDir, 0.1, defRes.shake, 10);
      // Return false so the red unblockable strike lands!
    }
  }
  if (eng.characterId === 'kensei' && eng.kensei.isParryActive()) {
    attacker.hitTargets.add(target.id);
    eng.kensei.tryParryIncomingHit(
      attacker.x,
      eng.buildKenseiCtx({ x: attacker.x, y: attacker.y - 48 })
    );
    return true;
  }
  if (eng.characterId === 'aether' && eng.aetherStormTimer > 0) {
    attacker.hitTargets.add(target.id);
    sound.playBlock();
    const repelDir: 1 | -1 = attacker.x >= target.x ? 1 : -1;
    attacker.vx = repelDir * 360;
    eng.vfx.spawnAuraRing(target.x, target.y - 48, 0x38bdf8, 120);
    eng.vfx.spawnFloatingText(target.x, target.y - 118, 'BẤT KHẢ XÂM PHẠM!', 0x7dd3fc, 20);
    return true;
  }
  if (eng.characterId === 'futugo' && target.isPlayer && !attacker.isPlayer) {
    const incomingRaw = Math.max(1, attacker.currentAttack?.damage ?? 18);
    const blocked = eng.sonLam.blockMelee(attacker, target, incomingRaw);
    if (blocked.blocked) {
      attacker.hitTargets.add(target.id);
      sound.playBlock();
      eng.vfx.spawnAuraRing(blocked.x, blocked.y - 54, 0xc0f46f, 68);
      eng.vfx.spawnFloatingText(blocked.x, blocked.y - 118, 'BỤI GAI CHẮN!', 0xc0f46f, 17);
      if (blocked.reflectDamage > 0) {
        eng.applyNewHeroDirectDamage(attacker.id, blocked.reflectDamage, (attacker.x >= target.x ? 1 : -1) * 120, -30, 0, false, {
          tag: 'GAI PHẢN!',
        });
      }
      return true;
    }
  }
  return false;
}

export function cmbDef_resolveIncomingHit(eng: StickmanGameEngine, attacker: Fighter, target: Fighter, spec: AttackSpec) : void {

  if (eng.isDenraiStealthed(target)) return;
  if (attacker.isPlayer && spec.state === 'chindPetalSlash') {
    eng.chindPetalSlashHitAny = true;
  }
  // Activate Alkone Blood Rage ONLY when short Q dash actually connects!
  if (attacker.isPlayer && spec.state === 'alkoneUltDash' && !eng.alkoneUltConnected) {
    eng.alkoneUltConnected = true;
    eng.alkoneBloodRageTimer = 5.0;
    eng.alkoneBloodRageElapsed = 0;
    eng.alkoneRageStacks = 0;
    // Infinite basic attacks while Q is active!
    eng.alkoneBasicStrikes = 0;
    eng.alkoneOverheatPending = false;
    eng.attackCooldown = 0;
    sound.playAlkoneBloodRage();
    eng.vfx.spawnAuraRing(attacker.x, attacker.y - 4, 0xe11d48, 190 * eng.stats.vfxScale);
    eng.vfx.spawnAuraRing(attacker.x, attacker.y - 4, 0xfef08a, 130 * eng.stats.vfxScale);
    eng.screenFlashColor = 0xfda4af;
    eng.screenFlashAlpha = 0.32;
    eng.pushEvent('ultimate', 'HUYẾT NỘ 5s — ĐÁNH VÔ HẠN!');
  }

  if (!target.isPlayer && target.state !== 'stunned' && !eng.isTakayoRobot(target)) {
    const attackerInFront = (attacker.x - target.x) * target.facing >= -14;
    const alreadyBlocking = target.state === 'block';
    const allowGuard =
      !target.isDummy || (eng.mode === 'training' && eng.trainingDummyMode !== 'stand');
    const canSnapBlock =
      allowGuard &&
      !alreadyBlocking &&
      attackerInFront &&
      target.blockCooldown <= 0 &&
      target.guardHp > 0 &&
      (target.state === 'idle' || target.state === 'walk' || target.state === 'run') &&
      battleRandom() < (target.isDummy && eng.trainingDummyMode === 'guard' ? 0.85 : target.enemyBlockChance);

    if (attackerInFront && (alreadyBlocking || canSnapBlock)) {
      cmbDef_applyBlockedHit(eng, attacker, target, spec);
      return;
    }
  }
  eng.applyHit(attacker, target, spec, false);
}

export function cmbDef_applyBlockedHit(eng: StickmanGameEngine, attacker: Fighter, target: Fighter, spec: AttackSpec) : void {

  const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
  target.facing = (dir * -1) as 1 | -1;
  target.guardRegenDelay = 2.4;

  const guardDamage = Math.round((spec.heavy ? 58 : 34) * (attacker.isPlayer ? eng.relicMods.guardBreakMult : 1));
  target.guardHp = Math.max(0, target.guardHp - guardDamage);

  const clashX = target.x + target.facing * 24;
  const clashY = target.y - 52 * target.scale;

  if (target.guardHp <= 0) {
    target.blockCooldown = 3.6;
    target.guardHp = 0;
    target.state = 'hit';
    target.stateTime = 0;
    target.stateDuration = 0.78;
    target.vx = dir * Math.max(260, spec.knockbackX * 0.75);
    target.vy = Math.min(-140, spec.knockbackY * 0.65);

    sound.playGuardBreak();
    eng.vfx.spawnGuardBreak(clashX, clashY);
    eng.vfx.spawnFloatingText(target.x, target.y - 122 * target.scale, 'GUARD BREAK!', 0xfef08a, 24);
    eng.hitstopTimer = Math.max(eng.hitstopTimer, 0.092);
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 16);
    eng.pushEvent('guardBreak', 'GUARD BREAK!', target);

    eng.applyHit(attacker, target, spec, true);
    return;
  }

  target.state = 'block';
  target.stateTime = 0;
  target.stateDuration = 0.42;
  target.vx = dir * 145;
  target.aiCooldown = Math.min(target.aiCooldown, target.isBoss ? 0.22 : 0.36);

  const chipDmg = Math.max(2, Math.round(spec.damage * eng.stats.damageMult * 0.2));
  target.hp = Math.max(1, target.hp - chipDmg);

  sound.playBlock();
  eng.vfx.spawnBlockClash(clashX, clashY, target.facing);
  eng.vfx.spawnFloatingText(target.x, target.y - 104 * target.scale, `BLOCK (-${chipDmg})`, 0x7dd3fc, 18);
  eng.hitstopTimer = Math.max(eng.hitstopTimer, 0.032);
  eng.shakeIntensity = Math.max(eng.shakeIntensity, 4);

  if (attacker.isPlayer) {
    eng.energy = Math.min(eng.maxEnergy, eng.energy + 4 * eng.stats.energyGainMult);
  }
}

export function cmbDef_tryEnemyReactiveDodge(eng: StickmanGameEngine, enemy: Fighter, attacker: Fighter, spec: AttackSpec) : boolean {

  if (enemy.isDummy && (eng.phase === 'lobby' || eng.trainingDummyMode !== 'combat')) {
    return false;
  }
  if (
    enemy.state === 'death' ||
    enemy.state === 'knockback' ||
    enemy.state === 'getup' ||
    enemy.state === 'dodge' ||
    enemy.state === 'block' ||
    enemy.state === 'stunned'
  ) {
    return false;
  }
  if (spec.state === 'skillQ' || spec.state === 'airSkillQ' || spec.state === 'alkoneUltDash') return false;
  if (enemy.enemyDodgeCooldown > 0) return false;

  const comboBreakBoost = enemy.consecutiveHitsTaken >= 2 ? 0.38 : 0;
  const isStunned = enemy.state === 'hit';
  if (isStunned && enemy.consecutiveHitsTaken < 2) return false;

  const chance = Math.min(0.76, enemy.enemyDodgeChance + comboBreakBoost);
  if (battleRandom() > chance) return false;

  cmbDef_triggerEnemyDodge(eng, enemy, attacker);
  return true;
}

export function cmbDef_triggerEnemyDodge(eng: StickmanGameEngine, enemy: Fighter, player: Fighter) : void {

  enemy.currentAttack = null;
  enemy.pendingEnemyAttack = null;
  enemy.telegraphTimer = 0;
  enemy.consecutiveHitsTaken = 0;
  enemy.state = 'dodge';
  enemy.stateTime = 0;
  enemy.stateDuration = 0.3;
  enemy.invincibleTimer = 0.35;
  enemy.enemyDodgeCooldown = enemy.isBoss ? 1.55 : enemy.archetype === 'assassin' ? 1.4 : 2.1;

  const flankBehind = (enemy.archetype === 'assassin' || enemy.isBoss) && battleRandom() < 0.52;
  const awayDir: 1 | -1 = enemy.x >= player.x ? 1 : -1;
  let dashDir: 1 | -1 = flankBehind ? ((awayDir * -1) as 1 | -1) : awayDir;
  let dashSpeed = flankBehind ? 780 : 650;

  // On Void Floating Rocks, never dodge-roll straight off a cliff edge!
  if (eng.terrain.isVoidFloatingMode() && !isFlyingArchetype(enemy.archetype)) {
    const ledgeOut = eng.terrain.getLedgeProximity(String(enemy.id), enemy.x, enemy.y, dashDir);
    if (ledgeOut.onElevatedSurface && ledgeOut.distToEdge < 110) {
      const oppDir = (dashDir * -1) as 1 | -1;
      const ledgeIn = eng.terrain.getLedgeProximity(String(enemy.id), enemy.x, enemy.y, oppDir);
      if (ledgeIn.onElevatedSurface && ledgeIn.distToEdge >= 95) {
        dashDir = oppDir;
      } else {
        dashSpeed = Math.max(0, (ledgeOut.distToEdge - 22) * 3.2);
      }
    }
  }

  if (flankBehind) {
    // Forward somersault past the player!
    enemy.facing = dashDir;
    enemy.dodgeDir = 1;
  } else {
    // Acrobatic backflip away while keeping eyes on the player!
    enemy.facing = (awayDir * -1) as 1 | -1;
    enemy.dodgeDir = -1;
  }
  enemy.vx = dashDir * dashSpeed;
  enemy.aiCooldown = 0.22;

  sound.playDash(true);
  eng.vfx.spawnDodgeArc(enemy.x, enemy.y, dashDir, {
    outer: enemy.palette.slashOuter,
    mid: enemy.palette.slashMid,
    core: enemy.palette.slashCore,
  });
  eng.vfx.spawnFloatingText(enemy.x, enemy.y - 102 * enemy.scale, 'NÉ ĐÒN!', enemy.palette.slashMid, 17);
}

export function cmbDef_spawnDamageNumber(eng: StickmanGameEngine, x: number, y: number, amount: number, opts: { kind: 'physical' | 'magic' | 'pierce' | 'burn' | 'poison' | 'shock' | 'playerHit'; isCrit?: boolean; heavy?: boolean; }) : void {

  const jx = x + (battleRandom() - 0.5) * 18;
  const jy = y + (battleRandom() - 0.5) * 8;
  if (opts.kind === 'playerHit') {
    eng.vfx.spawnFloatingText(jx, jy, `-${amount}`, 0xf43f5e, opts.heavy ? 22 : 18);
    return;
  }
  if (opts.kind === 'burn') {
    eng.vfx.spawnFloatingText(jx, jy, `-${amount}`, 0xfb923c, 15);
    return;
  }
  if (opts.kind === 'poison') {
    eng.vfx.spawnFloatingText(jx, jy, `-${amount}`, 0x4ade80, 16);
    return;
  }
  if (opts.kind === 'shock') {
    eng.vfx.spawnFloatingText(jx, jy, `⚡-${amount}`, 0xfef08a, 15);
    return;
  }
  if (opts.isCrit) {
    eng.vfx.spawnFloatingText(jx, jy - 8, `CRIT ${amount}!`, 0xfde047, 27);
    return;
  }
  if (opts.kind === 'magic') {
    eng.vfx.spawnFloatingText(jx, jy, `${amount}`, opts.heavy ? 0xc084fc : 0x38bdf8, opts.heavy ? 23 : 19);
    return;
  }
  if (opts.kind === 'pierce') {
    eng.vfx.spawnFloatingText(jx, jy, `${amount}`, opts.heavy ? 0xf8fafc : 0xe2e8f0, opts.heavy ? 24 : 20);
    return;
  }
  // Physical damage: crisp warm white / amber for heavy hits
  eng.vfx.spawnFloatingText(jx, jy, `${amount}`, opts.heavy ? 0xfdba74 : 0xffedd5, opts.heavy ? 23 : 19);
}

export function cmbDef_applyDirectDamage(eng: StickmanGameEngine, attacker: Fighter, target: Fighter, rawDmg: number, heavy: boolean, keepStun: boolean) : void {

  const dealt = eng.mode === 'pvp_local' ? rawDmg : eng.mitigateRobotBonus(rawDmg, target, true);
  const finalDmg = eng.applyAlkoneBloodRageHitBonus(attacker, dealt);
  if (!target.isPlayer && eng.enemyTraits.isEnemyInvulnerable(target.id)) {
    eng.enemyTraits.onEnemyHit(
      target as unknown as EnemyTraitEntity,
      0,
      heavy,
      true,
      eng.buildEnemyTraitContext()
    );
    return;
  }
  const traitAdjusted = !target.isPlayer
    ? eng.enemyTraits.modifyIncomingEnemyDamage(target.id, finalDmg.dmg)
    : finalDmg.dmg;
  if (attacker.isPlayer) {
    const bucket = eng.inferPlayerDamageBucket(
      attacker.currentAttack?.state ?? (attacker.state !== 'idle' && attacker.state !== 'run' ? attacker.state : 'passiveProc')
    );
    eng.withDamageBucket(bucket, () => eng.subtractFighterHp(target, traitAdjusted));
  } else {
    eng.subtractFighterHp(target, traitAdjusted);
  }
  if (!target.isPlayer && traitAdjusted > 0) {
    eng.enemyTraits.onEnemyHit(
      target as unknown as EnemyTraitEntity,
      traitAdjusted,
      heavy,
      true,
      eng.buildEnemyTraitContext()
    );
  }
  target.flashTimer = 0.1;

  const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
  const highNoon = attacker.currentAttack?.state === 'denraiHighNoon';
  if (!highNoon || traitAdjusted > 0) {
    eng.vfx.spawnImpact(target.x, target.y - 52 * target.scale, dir, attacker.palette, heavy, eng.stats.vfxScale, highNoon);
  }
  sound.playHit(heavy);
  cmbDef_spawnDamageNumber(eng, target.x, target.y - 94 * target.scale, finalDmg.dmg, {
    kind: 'physical',
    isCrit: finalDmg.isRageCrit,
    heavy,
  });

  if (attacker.isPlayer) {
    eng.combo++;
    eng.comboTimer = 2.8;
    if (eng.combo > eng.maxCombo) eng.maxCombo = eng.combo;
  }

  if (target.hp <= 0 && !target.isDummy) {
    eng.handleEnemyKilled(attacker, target, dir);
  } else {
    tryTransformMutantCocoon(eng, target);
    if (!keepStun && target.state !== 'stunned' && !eng.isTakayoRobot(target)) {
      target.vx = dir * 130;
    }
  }
}
