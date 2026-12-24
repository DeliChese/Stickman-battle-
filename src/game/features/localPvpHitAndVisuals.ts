import { applyGearAttackSlow } from './gearOnHitControl';
import type { StickmanGameEngine } from '../engine';
import { PvpHitPacket } from './localPvpTypes';
import { sound } from '../audio';
import { Fighter } from '../engineTypes';
import { battleRandom } from './duelRandom';
import { BOESHOKO_SHOCK_BASIC_DPS, BOESHOKO_SHOCK_HEAVY_DPS } from '../heroes/boeshoko';
import { ACHIKO_Q } from '../heroes/achiko';
import { evaluateTargetPose, applyOrganicMotion, lerpPose, computeSkeleton } from '../rig';
import { applyAimIKToPose } from '../rig/ikSolver';
import { rotateKazetsuStormPose } from '../heroes/kazetsu';
import { oceanorTridentTip } from '../heroes/oceanor';
import { isSonLam, isSonLamAction } from '../heroes/sonLamAttacks';
import { applyPlayerCritAndBurstMitigation, resolvePlayerStunResist } from './combatDamageResolver';

export function pvpVis_handleIncomingPvpHit(eng: StickmanGameEngine, hit: PvpHitPacket) : void {

  const p = eng.player;
  const rival = eng.enemies[0];
  if (!p || p.state === 'death' || p.hp <= 0 || eng.isDenraiStealthed(p) || eng.pvpSync.isInputLocked()) return;
  // The host already tested the full shot segment. The aim point identifies the barrage.
  const highNoon = rival?.stance === 'denrai' && hit.denraiHighNoonPoint !== undefined;
  const piercing = rival?.stance === 'achiko' && hit.piercingArrow === true;
  const undodgeable = rival?.stance === 'moutte' && hit.moutteLockedHit === true;
  let interceptedDamage = 0;
  for (const shot of hit.shots ?? []) {
    if (eng.stopSonLamShot(shot.path, shot.damage) ||
      eng.sonLam.strikeSpirits(shot.path.from, shot.path.to, 24, shot.damage)) {
      interceptedDamage += shot.damage;
    }
  }
  if (interceptedDamage >= hit.dmg && interceptedDamage > 0) return;

  // 1. Dodge i-frame -> PERFECT DODGE!
  if (!undodgeable && p.invincibleTimer > 0) {
    if (p.state === 'dodge') {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + 25 * eng.stats.energyGainMult);
      eng.vfx.spawnAuraRing(p.x, p.y - 46, 0x38bdf8, 120);
      eng.vfx.spawnFloatingText(p.x, p.y - 118, 'PERFECT DODGE! +25% NL', 0x7dd3fc, 20);
      eng.pushEvent('dodge', 'PERFECT DODGE!');
      sound.playDash(true);
      eng.pvpSync.sendEvade(p.x, p.y, true);
    } else {
      eng.pvpSync.sendEvade(p.x, p.y, false);
    }
    return;
  }

  // 2. Kensei Parry E
  if (
    !piercing && eng.characterId === 'kensei' &&
    rival &&
    eng.kensei.tryParryIncomingHit(rival.x, eng.buildKenseiCtx({ x: rival.x, y: rival.y - 48 }))
  ) {
    eng.pvpSync.sendParry(p.x, p.y, Math.round(eng.stats.baseAtk * 1.15));
    return;
  }

  // 2b. Boeshoko Perfect Deflect -> negate hit & grant Tá Lực (+30% next E/Q)
  if (!piercing && !undodgeable && eng.characterId === 'boeshoko' && eng.combatFeel.isPerfectWindow()) {
    eng.grantBoeshokoCharge(p);
    eng.energy = Math.min(eng.maxEnergy, eng.energy + 12 * eng.stats.energyGainMult);
    eng.vfx.spawnBlockClash(p.x + p.facing * 24, p.y - 54, p.facing);
    eng.vfx.spawnAuraRing(p.x, p.y - 50, 0xfacc15, 118);
    eng.vfx.spawnFloatingText(p.x, p.y - 118, 'PHẢN ĐÒN · TÁ LỰC!', 0xfef08a, 19);
    sound.playPerfectDeflect(1);
    eng.pvpSync.sendParry(p.x, p.y, 0);
    return;
  }

  if (!undodgeable && eng.tryChindSubstitute()) {
    eng.pvpSync.sendEvade(p.x, p.y, true);
    return;
  }

  // 4. Aether Storm Q Dome Immunity
  if (!piercing && eng.characterId === 'aether' && eng.aetherStormTimer > 0) {
    eng.vfx.spawnAuraRing(p.x, p.y - 48, 0x38bdf8, 90);
    eng.vfx.spawnFloatingText(p.x, p.y - 108, 'KHIÊN BÃO SÉT!', 0x7dd3fc, 17);
    return;
  }

  // 5. Alkone Q Blood Rage: -30% physical damage taken (no longer full immunity)
  let alkoneQMitigated = false;
  if (eng.characterId === 'alkone' && eng.alkoneBloodRageTimer > 0 && hit.isPhysical) {
    alkoneQMitigated = true;
    eng.vfx.spawnFloatingText(p.x, p.y - 108, 'HUYẾT NỘ -30% ST', 0xfda4af, 16);
  }

  const robot = eng.isTakayoRobot(p);
  const directDamage = Math.max(0, Math.round(hit.dmg - interceptedDamage));
  if (robot && directDamage === 0) return;
  const trueDamage = rival?.stance === 'aodawa' && Number.isFinite(hit.aodawaTrueDamage)
    ? Math.max(0, Math.min(directDamage, hit.aodawaTrueDamage ?? 0)) : 0;
  const normalDamage = directDamage - trueDamage;
  let dmg = robot ? eng.mitigateRobotBonus(normalDamage, p, hit.isPhysical) : Math.max(2, normalDamage);
  if (alkoneQMitigated) {
    dmg = Math.max(1, Math.round(dmg * 0.7));
  }

  // Ronin Q 20% DMG Resist
  if (!piercing && eng.characterId === 'ronin' && eng.roninDmgResistTimer > 0) {
    dmg = Math.max(2, Math.round(dmg * 0.8));
  }

  // TFuneon SWAT Shield Fortify (-55% DMG & 15% Reflect!)
  if (!piercing && eng.characterId === 'tfuneon') {
    const swatRes = eng.tfuneon.processIncomingDamage(
      dmg,
      eng.tfuneon.stance === 'melee',
      rival ? rival.x : p.x - hit.dir * 80,
      p.x,
      p.y,
      (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
      (ev) => eng.pushEvent('tfuneon', ev)
    );
    dmg = Math.max(2, Math.round(dmg * swatRes.dmgMult));
    if (swatRes.reflectedDmg > 0) {
      eng.pvpSync.sendReflect(swatRes.reflectedDmg, p.x, p.y);
    }
  }

  // Absorb with Shield -> HP
  const pvpMit = applyPlayerCritAndBurstMitigation({
    damage: dmg,
    maxHp: p.maxHp,
    isCrit: Boolean(hit.isCrit),
    critResistPct: eng.stats.critResistPct,
    burstMitigationPct: eng.stats.burstMitigationPct,
    piercesArmor: piercing,
  });
  dmg = pvpMit.damage;
  if (pvpMit.burstReduced >= 10) {
    eng.vfx.spawnFloatingText(p.x, p.y - 126, `CHỐNG SỐC -${pvpMit.burstReduced}`, 0x38bdf8, 15);
  }
  dmg += trueDamage;
  if (piercing && dmg > 0) eng.clearChindPetalsOnHit();
  const hpDmg = piercing ? eng.mitigateCombatResolveDamage(p, dmg) : eng.absorbPlayerDamageWithShield(dmg);
  p.hp = Math.max(0, p.hp - hpDmg);
  eng.reflectGearDamage(hpDmg, rival);
  p.flashTimer = 0.14;
  if (!robot && !highNoon && !eng.isPlayerTimeFrozen()) pvpVis_applyPvpHitEffects(eng, p, rival, hit, piercing);

  eng.shakeIntensity = Math.max(eng.shakeIntensity, hit.heavy ? 13 : 6);
  if (rival) {
    eng.vfx.spawnImpact(p.x, p.y - 52, hit.dir, rival.palette, hit.heavy, eng.stats.vfxScale);
  }
  eng.spawnDamageNumber(p.x, p.y - 98, eng.mitigateCombatResolveDamage(p, dmg), {
    kind: 'playerHit', heavy: hit.heavy, isCrit: hit.isCrit,
  });
  sound.playHit(hit.heavy);

  if (p.hp <= 0) {
    eng.startLocalPvpKnockout(p, hit.dir);
    eng.pvpSync.notifyLocalPlayerKo();
  }
}

export function pvpVis_applyPvpHitEffects(eng: StickmanGameEngine, p: Fighter, rival: Fighter | undefined, hit: PvpHitPacket, piercing: boolean) : void {

  const controlImmune = eng.isFighterControlImmune(p);
  const resistsFlinch = eng.resistsHitReaction(p) ||
    (eng.characterId === 'juraen' && p.hp > 0 && hit.dmg > 0 && eng.juraen.resistsChainHit(battleRandom));
  if (!resistsFlinch) {
    p.vx = hit.kbX;
    p.vy = Math.min(p.vy, hit.kbY);
  }
  if (!controlImmune && hit.slowSec > 0) p.slowTimer = Math.max(p.slowTimer, hit.slowSec);
  applyGearAttackSlow(p, { onHitAttackSlowSec: hit.attackSlowSec ?? 0 }, controlImmune);
  if (hit.burnSec > 0) {
    p.burnTimer = Math.max(p.burnTimer, hit.burnSec);
    p.burnDps = Math.max(p.burnDps, hit.burnDps);
  }
  if ((hit.shockSec ?? 0) > 0) {
    p.shockTimer = Math.max(p.shockTimer ?? 0, hit.shockSec!);
    p.shockDps = Math.max(p.shockDps ?? 0, hit.shockDps ?? BOESHOKO_SHOCK_BASIC_DPS);
    if ((hit.shockDps ?? 0) >= BOESHOKO_SHOCK_HEAVY_DPS) {
      p.electrifiedTimer = Math.max(p.electrifiedTimer, 1.5);
    }
  }
  if (hit.poisonSec > 0) p.poisonTimer = Math.max(p.poisonTimer, hit.poisonSec);
  if (hit.atkDebuffSec > 0) p.atkDebuffTimer = Math.max(p.atkDebuffTimer, hit.atkDebuffSec);
  if (hit.physVulnSec > 0) p.physVulnTimer = Math.max(p.physVulnTimer, hit.physVulnSec);
  if (hit.combatWeakenSec > 0) p.combatWeakenTimer = Math.max(p.combatWeakenTimer, hit.combatWeakenSec);
  if (rival?.stance === 'achiko' && hit.achikoBleed) {
    eng.applyAchikoBleed(p, hit.achikoBleed.seconds, hit.achikoBleed.dps);
  }

  const aodawaImpact = rival?.stance === 'aodawa' ? hit.aodawaImpact : undefined;
  if (resistsFlinch || p.hp <= 0) return;
  const effFreeze = hit.freezeSec && hit.freezeSec > 0 ? eng.pvpSync.scalePvpStun(hit.freezeSec) : 0;
  if (effFreeze > 0 && (p.freezeImmuneTimer ?? 0) <= 0) {
    p.freezeTimer = Math.max(p.freezeTimer ?? 0, effFreeze);
    p.slowTimer = Math.max(p.slowTimer, effFreeze + 1.0);
    p.currentAttack = null;
    p.vx = 0;
    eng.vfx.spawnAuraRing(p.x, p.y - 50, 0x38bdf8, 86);
    eng.vfx.spawnFloatingText(p.x, p.y - 118, 'ĐÓNG BĂNG!', 0xbae6fd, 17);
  }
  const rawEffStun = piercing ? ACHIKO_Q.stun : eng.pvpSync.scalePvpStun(hit.stunSec);
  const stunRes = !piercing && rawEffStun > 0
    ? resolvePlayerStunResist(rawEffStun, eng.stats.stunResistPct, battleRandom)
    : { stunSec: rawEffStun, resisted: false };
  const effStun = stunRes.stunSec;
  if (stunRes.resisted) {
    eng.vfx.spawnFloatingText(p.x, p.y - 118, 'KHÁNG CHOÁNG!', 0x34d399, 16);
  }
  if (aodawaImpact) {
    eng.applyAodawaImpact(p, aodawaImpact, hit.dir);
  } else if (effStun > 0) {
    p.currentAttack = null;
    p.state = 'stunned';
    p.stateTime = 0;
    p.stunTimer = Math.max(p.stunTimer, effStun);
    if (eng.characterId === 'juraen') {
      eng.juraen.cancelELeapAim();
      eng.juraen.cancelQAim();
    }
  } else if (hit.heavy && effFreeze <= 0) {
    p.currentAttack = null;
    p.state = 'hit';
    p.stateTime = 0;
    p.stateDuration = 0.28;
    if (eng.characterId === 'juraen') {
      eng.juraen.cancelELeapAim();
      eng.juraen.cancelQAim();
    }
  }
}

export function pvpVis_updateRemotePvpVisuals(eng: StickmanGameEngine, f: Fighter, dt: number, draw: boolean) : void {

  f.animClock += dt;
  f.flashTimer = Math.max(0, f.flashTimer - dt);
  eng.tickHeroControlDebuffs(f, dt);

  // Detect remote attack/skill/dodge transitions & trigger vivid PixiJS VFX + SFX!
  const stateChanged = f.state !== eng.lastRemotePvpState;
  const stateRestarted = !stateChanged && f.stateTime + 0.04 < eng.lastRemotePvpStateTime;
  if (stateChanged || stateRestarted) {
    pvpVis_spawnRemotePvpStateVfx(eng, f);
  }
  eng.lastRemotePvpState = f.state;
  eng.lastRemotePvpStateTime = f.stateTime;

  const meta = eng.pvpSync.opponentMeta;
  const remoteAim = eng.pvpSync.remoteLiveFx.find((item) => item.k === 'sonLam' && item.effect.shape === 'aim');
  const remoteAimEffect = remoteAim?.k === 'sonLam' && remoteAim.effect.shape === 'aim' ? remoteAim.effect : undefined;
  const moutteFx = f.stance === 'moutte' ? eng.pvpSync.remoteLiveFx.flatMap((item) =>
    item.k === 'sonLam' ? [item.effect] : []) : [];
  const release = moutteFx.find((fx) => fx.shape === 'moutteRelease');
  const mouttePose = eng.mouttePoseOverride(f, moutteFx.some((fx) => fx.shape === 'moutteRing'),
    release?.shape === 'moutteRelease' ? release.fade : undefined);
  const chindSwordDrawn = f.stance === 'chind' && Boolean(meta.chindSwordMode);
  const isJuraenCannon = f.stance === 'juraen' && meta.juraenForm === 'cannon';
  let rawTargetPose = evaluateTargetPose(
    mouttePose?.state ?? f.state,
    mouttePose?.time ?? f.stateTime,
    mouttePose ? 1 : f.stateDuration,
    f.animClock,
    f.vy,
    f.stance,
    chindSwordDrawn,
    isJuraenCannon,
    undefined,
    f.dodgeDir,
    f.dodgeStyle,
    f.deathStyle,
    undefined,
    f.legendaryComboStep ?? 0,
    f.ruanguangFState ?? null
  );
  eng.aimTakayoRocketPose(f, rawTargetPose, meta.takayoRocketAngle);
  if (
    f.stance === 'enader' &&
    f.state !== 'death' &&
    typeof meta.enaderAimAngle === 'number' &&
    Number.isFinite(meta.enaderAimAngle)
  ) {
    rawTargetPose = applyAimIKToPose(rawTargetPose, meta.enaderAimAngle, f.facing, {
      arm: meta.enaderSniper ? 'both' : 'right',
      blend: meta.enaderSniper ? 0.94 : 0.88,
      reachFraction: meta.enaderSniper ? 0.94 : 0.92,
      headTrackWeight: 0.34,
      torsoTrackWeight: 0.14,
    });
  }
  const targetPose = applyOrganicMotion(rawTargetPose, f.vx, f.vy, 0, f.facing);
  f.pose = lerpPose(f.pose, targetPose, 1 - Math.exp(-22 * dt));
  const pose = f.state === 'kazetsuStormSlash' ? rotateKazetsuStormPose(f.pose, f.stateTime) : f.pose;
  f.joints = computeSkeleton(f.x, f.y, f.facing, pose, f.scale, {
    hasDualKatanas: f.hasDualKatanas,
    hasSingleDagger: f.hasSingleDagger || chindSwordDrawn,
    hasLongsword: f.hasLongsword,
    hasSingleKatana: f.stance === 'kazetsu',
    bladeLengthMult: 0.98,
    bladeCurvature: 6.2,
  });
  eng.updateScarf(f, dt);

  const isAttacking =
    f.state !== 'idle' &&
    f.state !== 'walk' &&
    f.state !== 'run' &&
    f.state !== 'jump' &&
    f.state !== 'fall' &&
    f.state !== 'hit' &&
    f.state !== 'stunned' &&
    f.state !== 'knockback' &&
    f.state !== 'death';

  const tridentSwing = f.state.startsWith('oceanorAttack') || f.state === 'oceanorAir1';
  if (tridentSwing || ((isAttacking || f.state === 'dodge') && f.joints.bladeVisibleR)) {
    f.bladeTrailR.push(tridentSwing ? oceanorTridentTip(f.joints, f.scale) : { ...f.joints.bladeTipR });
    if (f.bladeTrailR.length > 10) f.bladeTrailR.shift();
  } else if (f.bladeTrailR.length > 0) {
    f.bladeTrailR.shift();
  }
  if ((isAttacking || f.state === 'dodge') && f.joints.bladeVisibleL) {
    f.bladeTrailL.push({ x: f.joints.bladeTipL.x, y: f.joints.bladeTipL.y });
    if (f.bladeTrailL.length > 10) f.bladeTrailL.shift();
  } else if (f.bladeTrailL.length > 0) {
    f.bladeTrailL.shift();
  }

  if (f.state === 'dodge') {
    f.afterimageTimer += dt;
    if (f.afterimageTimer >= 0.04) {
      f.afterimageTimer = 0;
      eng.vfx.spawnAfterimage(f.joints, f.palette.outline, f.scale);
    }
  }

  if (!draw && eng.hitstopTimer <= 0) return;
  f.renderer.render(
    f.joints,
    f.x,
    eng.aodawaFloorY(f.x),
    f.y,
    f.facing,
    f.palette,
    f.scale,
    {
      flashWhite: f.flashTimer > 0,
      invincible: f.invincibleTimer > 0 && f.state === 'dodge',
      isBlocking: f.state === 'block',
      isStunned: f.state === 'stunned',
      guardRatio: 1,
      sonLamHero: isSonLam(f.stance) ? f.stance : undefined,
      sonLamAimAngle: remoteAimEffect ? Math.atan2(remoteAimEffect.end.y - remoteAimEffect.y, remoteAimEffect.end.x - remoteAimEffect.x) : undefined,
      weaponHero: f.stance,
      attackProgress: f.stateTime / Math.max(0.01, f.stateDuration),
      boeshokoCharged: meta.boeshokoCharged,
      centoneOverdriveActive: f.stance === 'centone' && Boolean(meta.centoneOverdrive),
      centoneAimAngle: f.stance === 'centone' ? meta.centoneAimAngle : undefined,
      fighterState: mouttePose?.state ?? f.state,
      telegraph: 0,
      bladeTrailR: f.bladeTrailR,
      bladeTrailL: f.bladeTrailL,
      scarfNodes: f.scarfNodes.length >= 2 ? f.scarfNodes : undefined,
      hasCowboyHat: f.stance === 'denrai',
      hasRevolver: f.hasRevolver,
      gunSpinning: f.stance === 'denrai' && (f.state === 'idle' || f.state === 'denraiReload'),
      isStealthed: Boolean(meta.denraiStealth),
      isPoisoned: f.poisonTimer > 0,
      hasBlackCloak: f.stance === 'chind',
      hasScabbard: f.stance === 'chind',
      scabbardEmpty: chindSwordDrawn,
      hasRectMask: f.stance === 'chind',
      aberrationActive: Boolean(meta.chindAberration),
      hasLightArmor: f.stance === 'ronin',
      hasWindHeadband: f.stance === 'kazetsu',
      hasPuppetThreads: f.stance === 'gnyx',
      hasHollowScabbard: f.stance === 'mujinkafu',
      mujinkafuBladeFlash: f.stance === 'mujinkafu' && isAttacking && f.stateTime < 0.14,
      hasGunLance: f.stance === 'juraen',
      juraenForm: meta.juraenForm ?? 'lance',
      juraenHasLance: meta.juraenHasLance ?? true,
      hasLongsword: f.hasLongsword,
      hasMagicStaff: f.hasMagicStaff,
      hasMageHood: f.stance === 'aether',
      aetherShieldActive: Boolean(meta.aetherStorm),
      isSlowed: Boolean(f.slowTimer || f.attackSlowTimer || f.aodawaSlamSlow || f.bossControlSlowTimer || f.aodawaWeaken),
      isBurning: f.burnTimer > 0,
      isElectrified: f.electrifiedTimer > 0 || (f.shockTimer ?? 0) > 0,
      hasMechaGauntlets: f.stance === 'takayo',
      takayoRobotActive: Boolean(meta.takayoRobot),
      hasTrident: f.stance === 'oceanor',
      hasFirecrackerKit: f.stance === 'huyiyang',
      hasNodachiParry: f.stance === 'kensei',
      kenseiDomainActive: Boolean(meta.kenseiDomain),
      hasChronoClock: f.stance === 'chronos',
      hasShadowKunai: f.stance === 'nagozae',
      hasDragonWineSword: f.stance === 'zhiming',
      zhimingSwordDrawn:
        f.stance === 'zhiming' &&
        (f.state === 'zhimingAttack1' ||
          f.state === 'zhimingAttack2' ||
          f.state === 'zhimingAttack3' ||
          f.state === 'zhimingAttack4' ||
          f.state === 'zhimingAir1' ||
          f.state === 'zhimingDragonQ'),
      zhimingDrunk: Boolean(meta.zhimingDrunk),
      zhimingDrinking: f.state === 'zhimingAirDrinkE',
      hasSwatShield: f.stance === 'tfuneon',
      tfuneonStance: meta.tfuneonStance ?? 'melee',
      tfuneonWeaponMode:
        f.stance === 'tfuneon'
          ? f.state === 'tfuneonSmgSprayQ'
            ? 'smg'
            : f.state === 'tfuneonShockE'
            ? 'electric_baton'
            : (meta.tfuneonStance ?? 'melee') === 'melee' ||
              f.state === 'tfuneonCloseCrushQ' ||
              f.state === 'tfuneonAirHeadbashE' ||
              f.state === 'tfuneonFortifyE'
            ? 'steel_baton'
            : 'rifle'
          : undefined,
      tfuneonFortifying: Boolean(meta.tfuneonFortifying) || f.state === 'tfuneonFortifyE',
      takayoRocketProgress: f.state === 'takayoRocketPunchE' ? f.stateTime / f.stateDuration : undefined,
      oceanorSharkActive: f.stance === 'oceanor' && f.state === 'oceanorSkillQ',
      chronosTimeStopActive: f.stance === 'chronos' && eng.pvpSync.remoteDomainSlow < 0.9,
      highNoonAim: f.denraiHighNoonPoint,
      staffPlanted: f.stance === 'aether' && f.state === 'aetherStormQ',
      windPrimed: f.stance === 'kazetsu' && (f.state === 'kazetsuSkillQ' || f.state === 'kazetsuStormSlash'),
      gnyxStageActive: f.stance === 'gnyx' && f.state === 'gnyxSkillQ',
      juraenAimAngle:
        f.stance === 'juraen' &&
        (isJuraenCannon || f.state === 'juraenCannonShot' || f.state === 'juraenAirCannon' || f.state === 'juraenThrowQ')
          ? f.facing === 1
            ? 0
            : Math.PI
          : undefined,
      hasBackwardsCap: f.stance === 'alkone',
      hasKohanoGear: f.stance === 'kohano',
      hasEnaderGear: f.stance === 'enader',
      enaderSniperMode: f.stance === 'enader' && Boolean(meta.enaderSniper),
      enaderAimAngle: f.stance === 'enader' ? meta.enaderAimAngle : undefined,
      hasTakiiroGear: f.stance === 'takiiro',
      takiiroSpatialActive: f.stance === 'takiiro' && Boolean(meta.takiiroSpatial),
      takiiroPulling: f.stance === 'takiiro' && Boolean(meta.takiiroPulling),
      takiiroUltActive: f.stance === 'takiiro' && Boolean(meta.takiiroUlt),
      bloodRageActive: Boolean(meta.alkoneBloodRage),
      empoweredBlades: isAttacking || Boolean(meta.alkoneBloodRage),
      vfxIntensity: 1,
      showRig: eng.showRig,
      hpRatio: f.hp / Math.max(1, f.maxHp),
      showHpBar: f.state !== 'death',
      isBoss: false,
      energyAura: eng.pvpSync.opponentEnergy >= 100 ? 0.35 : 0,
      clock: eng.clock,
    }
  );

  // Enader has no stealth (only Denrai can go invisible)
  f.renderer.container.alpha = 1;
  // Force opponent screen into Enader's City Illusion whenever either player has it active!
  const cityOverride = eng.hasAnyEnaderCityActive() ? 'enader_city' : null;
  eng.arena.setOverrideScene(cityOverride);
  // Sync remote Enader 10 NPCs & Kohano 5-7 clones as full articulated hero rigs!
  eng.syncPvpDecoys(eng.pvpSync.remoteLiveFx);
}

export function pvpVis_spawnRemotePvpStateVfx(eng: StickmanGameEngine, f: Fighter) : void {

  const st = f.state;
  if (st === 'takayoRocketPunchE') {
    sound.playTakayoMissile();
    return;
  }
  if (
    st === 'idle' ||
    st === 'walk' ||
    st === 'run' ||
    st === 'jump' ||
    st === 'fall' ||
    st === 'hit' ||
    st === 'knockback' ||
    st === 'stunned' ||
    st === 'getup' ||
    st === 'death' ||
    st === 'block' ||
    st === 'impaled' ||
    st === 'grabbed' ||
    st === 'thrown' ||
    st === 'kazetsuSkillQ' ||
    st === 'kazetsuStormSlash' ||
    st === 'zhimingDrawQ' ||
    st === 'zhimingDragonQ' ||
    st === 'zhimingBreathE' ||
    st === 'aetherBeamE' ||
    st === 'aetherStormQ' ||
    st === 'mujinkafuUltDraw' ||
    st === 'chronosTimeStopQ'
  ) {
    return;
  }

  if (st === 'dodge' || st === 'dash') {
    sound.playDash(false);
    return;
  }

  const isE = st.includes('E') || st === 'alkoneBlinkStrike' || st === 'kenseiCounterSlash';
  const isQ = st.includes('Q') || st.includes('Ult') || st === 'denraiHighNoon';
  if (f.stance === 'centone' || f.stance === 'boeshoko') {
    sound.playSignature(f.stance, st.endsWith('Q') ? 'skill_q' : st.endsWith('E') ? 'skill_e' : 'basic');
    return;
  }
  if (isSonLam(f.stance) && isSonLamAction(st)) {
    if (st === 'achikoAimQ') sound.playUltimateCharge();
    else sound.playSonLam(f.stance, isQ ? 'skill_q' : isE ? 'skill_e' : 'basic');
    return;
  }
  if (isQ || isE) {
    sound.playHeroBurst(f.stance);
    return;
  }

  const heavy = st.endsWith('3') || st.endsWith('4') || st.endsWith('5') || st.includes('Plunge');
  sound.playHeroBasicAttack(f.stance, heavy, heavy ? 4 : 1);
}
