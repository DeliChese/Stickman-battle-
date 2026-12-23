import { withReserve } from '../features/soloParty';
import type { StickmanGameEngine } from '../engine';
import type { Fighter } from '../engineTypes';
import type { Vec2 } from '../types';
import { PLAYER_ATTACKS } from '../attacks';
import { sound } from '../audio';
import { CHARACTER_DEFINITIONS } from '../classes';
import { LOBBY_DUMMY_X } from '../engineTypes';
import { isPveEnemy, resistSlow } from '../features/pveBalance';
import { RIG_DIMS } from '../rig';
import { drawSonLamEffect } from '../render/sonLamEffects';
import { ACHIKO_Q } from './achiko';
import { AODAWA_BASIC, AODAWA_E, AODAWA_Q, aodawaBlocksBlink, aodawaRidgeSteps, aodawaStoneHeight, aodawaWallLimit, type AodawaRidge, type AodawaStoneStep } from './aodawa';
import type { SonLamContext, SonLamController, SonLamHit, SonLamShotPath } from './sonLam';
import { isSonLam, sonLamAttack, type SonLamAction, type SonLamId } from './sonLamAttacks';

export function sl_releaseAchikoQ(eng: StickmanGameEngine, aim?: Vec2): void {
  const p = eng.player;
  if (p.state !== 'achikoAimQ' || p.currentAttack?.state !== 'achikoAimQ') return;
  const point = aim ?? sl_achikoAimPoint(eng);
  if (Math.abs(point.x - p.x) > 3) p.facing = point.x > p.x ? 1 : -1;
  eng.sonLam.prepare(point);
  eng.energy = 0;
  eng.skillQCooldown = CHARACTER_DEFINITIONS.achiko.stats.baseCdQ * eng.getEffectiveCooldownMult();
  eng.applySkillHpCost();
  eng.beginAttack(p, PLAYER_ATTACKS.achikoSkillQ);
}

export function sl_achikoAimPoint(eng: StickmanGameEngine): Vec2 {
  const p = eng.player;
  return eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 450, y: p.y - 48 };
}

export function sl_achikoAimEffect(eng: StickmanGameEngine, p: Fighter) {
  const a = eng.sonLam.getAimAngle(p);
  const y = p.y - 48;
  return { shape: 'aim' as const, x: p.x, y, end: { x: p.x + Math.cos(a) * 1800, y: y + Math.sin(a) * 1800 } };
}

export function sl_trySonLamAction(eng: StickmanGameEngine, hero: SonLamId, action: SonLamAction, clickWorld?: Vec2): void {
  const p = eng.player;
  if (hero === 'moutte' && action === 'q') {
    if (eng.phase === 'lobby') {
      const dummy = eng.enemies.find((enemy) => enemy.isDummy);
      const origin = eng.moutteCenter(p);
      eng.moutte.aiming = true;
      eng.moutte.lock(origin, dummy ? { ...eng.moutteCenter(dummy), id: dummy.id } :
        { x: origin.x + p.facing * 300, y: origin.y, id: -1 });
      eng.moutte.aiming = false;
      eng.moutte.fire();
      return;
    }
    if (eng.moutte.lockRemaining > 0) {
      eng.fireMoutteQ();
    } else if (eng.moutte.aiming) {
      eng.moutte.aiming = false;
      eng.skillQCooldown = CHARACTER_DEFINITIONS.moutte.stats.baseCdQ * eng.getEffectiveCooldownMult() / 2;
    } else if (!eng.isPlayerActionLocked(p) && !eng.moutte.hasVision &&
               eng.skillQCooldown <= 0 && eng.energy >= eng.maxEnergy) {
      eng.moutte.aiming = true;
    }
    eng.emitHud(true);
    return;
  }
  if (!p || eng.isPlayerActionLocked(p)) return;
  if (hero === 'aodawa' && sl_isAodawaPlacing(eng)) {
    if (action === 'q') sl_cancelAodawaAim(eng);
    if (action === 'basic' && clickWorld && eng.clock >= (p.aodawaNextPlacementAt ?? 0) &&
      sl_aodawaPlacementY(eng, clickWorld) !== undefined) {
      const index = AODAWA_Q.columns - (p.aodawaColumnsLeft ?? 0);
      if (index === 0) {
        if (eng.energy < eng.maxEnergy || eng.skillQCooldown > 0) return;
        eng.skillQCooldown = CHARACTER_DEFINITIONS.aodawa.stats.baseCdQ * eng.getEffectiveCooldownMult();
        eng.energy = 0;
        eng.applySkillHpCost();
      }
      p.facing = eng.getPointFacing(p, clickWorld) ?? p.facing;
      p.aodawaColumnsLeft = AODAWA_Q.columns - index - 1;
      p.aodawaNextPlacementAt = eng.clock + AODAWA_Q.placementDelay;
      eng.sonLam.plantAodawaColumn(clickWorld.x, index, true);
      const vx = p.vx;
      eng.beginAttack(p, { ...PLAYER_ATTACKS.aodawaSkillQ, duration: 0.23 });
      p.vx = vx;
    }
    return;
  }
  if (hero === 'achiko' && p.state === 'achikoAimQ') {
    if (action === 'q' || action === 'basic') sl_releaseAchikoQ(eng, clickWorld);
    return;
  }
  if (p.currentAttack) {
    if (action === 'basic' && p.currentAttack.nextCombo) p.bufferedAttack = true;
    return;
  }
  if (eng.phase === 'playing') {
    if (action === 'basic' && eng.attackCooldown > 0) return;
    if (action === 'e' && eng.skillECooldown > 0) return;
    if (action === 'q' && (eng.skillQCooldown > 0 || eng.energy < eng.maxEnergy)) return;
  }
  if (hero === 'aodawa' && action === 'q' && eng.phase === 'playing') {
    p.aodawaColumnsLeft = AODAWA_Q.columns;
    p.aodawaNextPlacementAt = eng.clock;
    eng.beginAttack(p, PLAYER_ATTACKS.aodawaAimQ);
    eng.vfx.spawnFloatingText(p.x, p.y - 122, 'MỖI CLICK ĐẶT MỘT CỘT ĐÁ', p.palette.outline, 17);
    return;
  }
  if (hero === 'achiko' && action === 'q' && eng.phase === 'playing') {
    eng.sonLam.prepare(sl_achikoAimPoint(eng));
    eng.beginAttack(p, PLAYER_ATTACKS.achikoAimQ);
    eng.vfx.spawnFloatingText(p.x, p.y - 122, 'NGẮM · BẤM ĐÁNH / Q ĐỂ BẮN', p.palette.outline, 17);
    return;
  }
  const autoTarget = hero === 'aodawa' && action === 'e' ? eng.findNearestEnemy(p.x) : undefined;
  const aim = clickWorld ?? (eng.hasMousePos ? eng.getMouseWorldPos() : autoTarget ? { x: autoTarget.x, y: autoTarget.y - 48 } : {
    x: hero === 'aodawa' && action === 'q' ? LOBBY_DUMMY_X : p.x + p.facing * (action === 'basic' ? 320 : 225),
    y: p.y - 48,
  });
  if (Math.abs(aim.x - p.x) > 5) p.facing = aim.x > p.x ? 1 : -1;
  if (hero === 'moutte') eng.moutte.aim = aim;
  else eng.sonLam.prepare(aim);
  if (eng.phase === 'playing' && action !== 'basic') {
    const stats = CHARACTER_DEFINITIONS[hero].stats;
    if (action === 'e') eng.skillECooldown = stats.baseCdE * eng.getEffectiveCooldownMult();
    else {
      eng.skillQCooldown = stats.baseCdQ * eng.getEffectiveCooldownMult();
      eng.energy = 0;
    }
    eng.applySkillHpCost();
  }
  const spec = hero === 'moutte' && action === 'basic' && eng.moutte.nextUsesLeftHand()
    ? PLAYER_ATTACKS.moutteStrikeL : sonLamAttack(hero, action, eng.isAirborne(p));
  eng.beginAttack(p, spec);
  if (hero === 'aodawa' && action === 'e') {
    sl_prepareAodawaLeap(eng, p, aim.x, !clickWorld && eng.hasMousePos && eng.phase === 'playing');
  }
}

export function sl_cancelAodawaAim(eng: StickmanGameEngine): void {
  const p = eng.player;
  if (!sl_isAodawaPlacing(eng)) return;
  p.aodawaColumnsLeft = 0;
  if (p.state !== 'aodawaAimQ') return;
  p.currentAttack = null;
  p.state = eng.isFighterGrounded(p) ? 'idle' : 'fall';
  p.stateTime = 0;
}

export function sl_isAodawaPlacing(eng: StickmanGameEngine): boolean {
  const p = eng.player;
  return Boolean(p?.aodawaColumnsLeft && (p.state === 'aodawaAimQ' || p.state === 'aodawaSkillQ'));
}

export function sl_aodawaPlacementY(eng: StickmanGameEngine, point: Vec2): number | undefined {
  if (point.x < eng.arena.arenaLeft || point.x > eng.arena.arenaRight) return;
  if (!eng.terrain.isVoidFloatingMode()) return sl_aodawaFloorY(eng, point.x);
  return eng.terrain.voidRocks.getUndeformedSurfaceNearFeet(point.x, point.y);
}

export function sl_fighterHead(eng: StickmanGameEngine, f: Fighter) {
  return { ...f.joints.head, radius: RIG_DIMS.headRadius * f.scale };
}

export function sl_sonLamTargets(eng: StickmanGameEngine) {
  return eng.targetableEnemies().filter((target) => target.state !== 'death' && target.hp > 0 && !target.killed)
    .map((target) => ({ id: target.id, x: target.x, y: target.y, isBoss: target.isBoss,
      invincibleTimer: target.invincibleTimer, head: sl_fighterHead(eng, target),
    }));
}

export function sl_trackPvpShot(eng: StickmanGameEngine, target: Fighter, hpBefore: number, path: SonLamShotPath): void {
  const damage = hpBefore - target.hp;
  if (damage > 0 && eng.mode === 'pvp_local' && target === eng.enemies[0]) {
    eng.pvpShots.push({ path, damage });
  }
}

export function sl_stopSonLamShot(eng: StickmanGameEngine, path: SonLamShotPath, damage: number): boolean {
  if (eng.characterId !== 'futugo') return false;
  if (!eng.sonLam.blockShot(path, damage)) return false;
  sound.playBlock();
  return true;
}

export function sl_sendSonLamHit(eng: StickmanGameEngine, dmg: number, dir: 1 | -1, stunSec = 0, piercingArrow = false): void {
  eng.pvpSync.sendHit({
    dmg, dir, stunSec, piercingArrow, heavy: stunSec > 0, isCrit: false, isPhysical: dmg > 0,
    kbX: dmg > 0 ? dir * 120 : 0, kbY: 0, slowSec: 0, burnDps: 0, burnSec: 0,
    poisonSec: 0, atkDebuffSec: 0, physVulnSec: 0, combatWeakenSec: 0,
  });
}

export function sl_applyAchikoBleed(eng: StickmanGameEngine, target: Fighter, seconds: number, dps: number): void {
  if (eng.isTakayoRobot(target)) return;
  if (seconds <= 0 || dps <= 0 || !Number.isFinite(seconds + dps)) return;
  target.achikoBleed = {
    remaining: Math.max(target.achikoBleed?.remaining ?? 0, Math.min(3, seconds)),
    dps: Math.max(target.achikoBleed?.dps ?? 0, Math.min(40, dps)),
    tick: target.achikoBleed?.tick ?? 0,
  };
}

export function sl_aodawaLeapRange(eng: StickmanGameEngine): number {
  if (eng.mode === 'pvp_local') return 710 * AODAWA_E.vision * AODAWA_BASIC.vision;
  const normalView = (eng.app?.screen.width ?? 960) * 0.5 / (eng.world.scale.x || 1);
  return normalView * AODAWA_E.vision;
}

export function sl_prepareAodawaLeap(eng: StickmanGameEngine, f: Fighter, aimX: number, trackAim = false): void {
  const range = sl_aodawaLeapRange(eng);
  const origin = { x: f.x, y: f.y };
  const x = sl_aodawaLeapDestination(eng, origin.x, f.facing, aimX, range);
  f.aodawaLeap = { from: origin, to: { x, y: f.y }, blocked: false, range, trackAim };
  eng.terrain.clearFighterStanding(String(f.id));
  eng.vfx.spawnDust(f.x, f.y, -f.facing, 7);
}

export function sl_aodawaLeapDestination(eng: StickmanGameEngine, originX: number, facing: 1 | -1, aimX: number, range: number): number {
  const travel = Math.max(0, Math.min(range, (aimX - originX) * facing) - 54);
  const x = Math.max(eng.arena.arenaLeft + 44, Math.min(eng.arena.arenaRight - 44, originX + facing * travel));
  const rock = eng.terrain.isVoidFloatingMode() ? eng.terrain.voidRocks.getSpawnSurfaceNear(x) : null;
  return rock && (rock.x - originX) * facing >= 0 && Math.abs(rock.x - originX) <= travel + 36 ? rock.x : x;
}

export function sl_aodawaFloorY(eng: StickmanGameEngine, x: number): number {
  const baseGround = eng.arena.getGroundYAt ? eng.arena.getGroundYAt(x) : eng.arena.groundY;
  return baseGround - aodawaStoneHeight(x, eng.aodawaStoneSteps);
}

export function sl_aodawaLandingY(eng: StickmanGameEngine, x: number, fromY: number): number {
  if (eng.terrain.isVoidFloatingMode()) {
    const rock = eng.terrain.voidRocks.getSpawnSurfaceNear(x);
    return rock && Math.abs(rock.x - x) < 12 ? rock.y : fromY;
  }
  let y = sl_aodawaFloorY(eng, x);
  for (const platform of eng.terrain.platforms) {
    if (x >= platform.x && x <= platform.x + platform.width && platform.y >= fromY - 25) {
      y = Math.min(y, platform.y);
    }
  }
  return y;
}

export function sl_limitAodawaMovement(eng: StickmanGameEngine, fromX: number, toX: number, feetY: number): number {
  if (!eng.aodawaStoneSteps.length) return toX;
  if (eng.terrain.isVoidFloatingMode()) return eng.terrain.voidRocks.limitStoneMovement(fromX, toX, feetY);
  return aodawaWallLimit(fromX, toX, feetY, eng.arena.groundY, eng.aodawaStoneSteps);
}

export function sl_stoneStopsBlink(eng: StickmanGameEngine, fighter: Fighter, x: number, y: number, showCue = false): boolean {
  if (!eng.aodawaStoneSteps.length) return false;
  const to = { x, y };
  const blocked = eng.terrain.isVoidFloatingMode()
    ? eng.terrain.voidRocks.stoneStopsBlink(fighter, to, 90 * fighter.scale)
    : aodawaBlocksBlink(fighter, to, eng.aodawaStoneSteps, () => eng.arena.groundY, undefined, undefined, undefined, 90 * fighter.scale);
  if (blocked && showCue) eng.vfx.spawnFloatingText(fighter.x, fighter.y - 102, 'ĐÁ CHẶN DỊCH CHUYỂN', 0xe9ab79, 16);
  return blocked;
}

export function sl_aodawaRidgeBase(eng: StickmanGameEngine, x: number, feetY: number): number | undefined {
  if (!eng.terrain.isVoidFloatingMode()) return eng.arena.groundY;
  return eng.terrain.voidRocks.getUndeformedSurfaceNearFeet(x, feetY);
}

export function sl_applyAodawaImpact(eng: StickmanGameEngine, 
  target: Fighter, impact: NonNullable<SonLamHit['aodawa']>, dir: 1 | -1, ridgeTopY?: number,
): void {
  if (target.hp <= 0 || eng.isFighterControlImmune(target)) return;
  const slam = impact === 'slam';
  if (slam) target.aodawaSlamSlow = Math.max(target.aodawaSlamSlow ?? 0, AODAWA_E.slowSeconds);
  else target.aodawaWeaken = AODAWA_Q.weakenSeconds;
  if (target.isBoss || eng.isEnemyHardControlImmune(target)) {
    target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, slam ? AODAWA_E.slowSeconds : 2);
    return;
  }
  target.currentAttack = null;
  target.pendingEnemyAttack = null;
  target.telegraphTimer = 0;
  target.aiAnimTimer = 0;
  target.state = 'knockback';
  target.stateTime = 0;
  if (!slam && ridgeTopY !== undefined) target.y = Math.min(target.y, ridgeTopY);
  target.vx = slam ? dir * 880 : 0;
  target.vy = slam ? -380 : -560;
  target.aodawaLaunched = true;
  eng.terrain.clearFighterStanding(String(target.id));
}

export function sl_aodawaAttackMultiplier(eng: StickmanGameEngine, f?: Fighter): number {
  return (f?.aodawaWeaken ? AODAWA_Q.weakenMultiplier : 1);
}

export function sl_controlMoveMultiplier(eng: StickmanGameEngine, f: Fighter): number {
  const slow = f.bossControlSlowTimer ? AODAWA_Q.bossSlowMultiplier : f.aodawaSlamSlow ? AODAWA_E.slowMultiplier : 1;
  const multiplier = slow * (f.aodawaWeaken ? AODAWA_Q.weakenMultiplier : 1);
  const slowed = f.slowTimer > 0;
  if (isPveEnemy(f)) return resistSlow(multiplier) * (slowed ? resistSlow(0.6) : 1);
  return multiplier * (slowed ? 0.6 : 1);
}

export function sl_tickHeroControlDebuffs(eng: StickmanGameEngine, f: Fighter, dt: number): void {
  if (f.aodawaSlamSlow) f.aodawaSlamSlow = Math.max(0, f.aodawaSlamSlow - dt);
  if (f.bossControlSlowTimer) f.bossControlSlowTimer = Math.max(0, f.bossControlSlowTimer - dt);
  if (f.aodawaWeaken) f.aodawaWeaken = Math.max(0, f.aodawaWeaken - dt);
}

export function sl_buildDuelSonLamContext(eng: StickmanGameEngine, rival: Fighter): SonLamContext {
  const target = eng.player;
  const stats = CHARACTER_DEFINITIONS[rival.stance].stats;
  return {
    player: rival,
    targets: target.hp <= 0 || target.state === 'death' || eng.isDenraiStealthed(target) ? [] : [{
      id: target.id, x: target.x, y: target.y, isBoss: target.isBoss,
      invincibleTimer: target.invincibleTimer, head: sl_fighterHead(eng, target),
    }],
    clampX: (x) => Math.min(eng.arena.arenaRight - 12, Math.max(eng.arena.arenaLeft + 12, x)),
    surfaceY: (x) => sl_aodawaFloorY(eng, x),
    ridgeBaseY: (x, y) => sl_aodawaRidgeBase(eng, x, y),
    energy: () => {},
    recoil: (velocity) => { rival.vx = velocity; },
    cue: (point, radius) => eng.vfx.spawnAuraRing(point.x, point.y, rival.palette.outline, radius),
    hit: (_, hit) => {
      if (hit.shot && (sl_stopSonLamShot(eng, hit.shot, stats.baseAtk * hit.power) ||
        eng.sonLam.strikeSpirits(hit.shot.from, hit.shot.to, 24, stats.baseAtk * hit.power))) return false;
      if ((!hit.undodgeable && target.invincibleTimer > 0) ||
        (!hit.piercing && eng.checkPlayerDefenseNegation(rival, target, hit.undodgeable))) return false;
      const before = target.hp;
      const spec = sonLamAttack(rival.stance as SonLamId, hit.aodawa === 'ridge' ? 'q' : hit.skill ? 'e' : 'basic');
      eng.resolveIncomingHit(rival, target, {
        ...spec, damage: Math.round(stats.damageMult * (stats.baseAtk * hit.power + (hit.flatAttack ?? 0))),
        heavy: Boolean(hit.heavy), knockbackX: 70, knockbackY: 0, piercesArmor: hit.piercing,
      });
      if (target.hp >= before) return false;
      if (hit.aodawa) sl_applyAodawaImpact(eng, target, hit.aodawa, target.x >= rival.x ? 1 : -1, hit.ridgeTopY);
      if (hit.slow && !eng.isFighterControlImmune(target)) target.slowTimer = Math.max(target.slowTimer, hit.slow);
      if (hit.stun && target.hp > 0 && !eng.isTakayoRobot(target)) {
        target.state = 'stunned';
        target.currentAttack = null;
        target.stateTime = 0;
        target.stunTimer = Math.max(target.stunTimer, hit.stun);
      }
      if (hit.bleed) sl_applyAchikoBleed(eng, target, hit.bleed.seconds, stats.baseAtk * hit.bleed.dpsScale);
      return true;
    },
  };
}

export function sl_buildSonLamContext(eng: StickmanGameEngine): SonLamContext {
  const p = eng.player;
  return {
    player: p,
    targets: sl_sonLamTargets(eng),
    clampX: (x) => Math.min(eng.arena.arenaRight - 12, Math.max(eng.arena.arenaLeft + 12, x)),
    surfaceY: (x) => eng.terrain.isVoidFloatingMode()
      ? (eng.terrain.voidRocks.getSpawnSurfaceNear(x)?.y ?? eng.arena.groundY)
      : sl_aodawaFloorY(eng, x),
    ridgeBaseY: (x, y) => sl_aodawaRidgeBase(eng, x, y),
    energy: (amount) => { eng.energy = Math.min(eng.maxEnergy, eng.energy + amount * eng.stats.energyGainMult); },
    recoil: (velocity) => { p.vx = velocity; },
    cue: (point, radius, label) => {
      eng.vfx.spawnAuraRing(point.x, point.y, p.palette.outline, radius);
      if (label) eng.vfx.spawnFloatingText(point.x, point.y - 46, label, p.palette.outline, 17);
    },
    hit: (candidate, hit) => {
      const target = eng.enemies.find((enemy) => enemy.id === candidate.id);
      if (!target || (!hit.undodgeable && target.invincibleTimer > 0) || target.state === 'death' || target.hp <= 0) return false;
      const physical = CHARACTER_DEFINITIONS[eng.characterId].stats.damageType === 'physical';
      const armor = hit.piercing ? 0 : physical ? target.armor : target.magicArmor;
      const guard = !hit.piercing && target.state === 'block' && (p.x - target.x) * target.facing > 0 ? 0.56 : 1;
      const damage = (eng.stats.baseAtk * hit.power + (hit.flatAttack ?? 0)) * eng.getEffectiveDamageMult() *
        (hit.skill ? eng.stats.skillDmgMult : 1) * guard * 100 / (100 + Math.max(0, armor));
      const before = target.hp;
      const dir = target.x >= p.x ? 1 : -1;
      const extraLifesteal = eng.characterId === 'achiko' && eng.sonLam.quickdraw ? ACHIKO_Q.lifesteal : 0;
      if (hit.piercing && eng.mode === 'pvp_local') {
        sl_sendSonLamHit(eng, Math.round(damage), dir, ACHIKO_Q.stun, true);
        eng.vfx.spawnImpact(target.x, target.y - 52, dir, p.palette, true, eng.stats.vfxScale);
        eng.healFighter(p, Math.min(before, Math.floor(damage)) * extraLifesteal);
        return true;
      }
      eng.applyNewHeroDirectDamage(target.id, damage, dir * 70, 0, hit.stun ?? 0, Boolean(hit.piercing || hit.aodawa || hit.heavy), {
        isPhysical: physical, preserveMotion: hit.preserveMotion || target.isBoss || Boolean(hit.aodawa), extraLifesteal, forceCrit: hit.crit,
      });
      if (hit.undodgeable && target.hp < before && eng.mode === 'pvp_local') eng.pvpMoutteLockedHit = true;
      if (hit.slow && target.hp < before && !eng.isFighterControlImmune(target)) {
        if (target.isBoss) target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, hit.slow);
        else target.slowTimer = Math.max(target.slowTimer, hit.slow);
      }
      if (hit.aodawa) {
        sl_applyAodawaImpact(eng, target, hit.aodawa, dir, hit.ridgeTopY);
        if (eng.mode === 'pvp_local' && target === eng.enemies[0]) eng.pvpAodawaImpact = hit.aodawa;
      }
      if (hit.bleed) {
        const dps = eng.stats.baseAtk * hit.bleed.dpsScale;
        if (eng.mode === 'pvp_local') eng.pvpAchikoBleed = { seconds: hit.bleed.seconds, dps };
        else sl_applyAchikoBleed(eng, target, hit.bleed.seconds, dps);
      }
      if (hit.shot) sl_trackPvpShot(eng, target, before, hit.shot);
      return eng.characterId !== 'moutte' || target.hp < before;
    },
  };
}


export function sl_updateSonLam(eng: StickmanGameEngine, dt: number, draw: boolean, freezeRival = false): void {
  const rival = eng.mode === 'duel' && eng.phase === 'playing' ? eng.enemies[0] : undefined;
  const steps: AodawaStoneStep[] = [];
  const renderEffects = (effects: ReturnType<SonLamController['visuals']>) => {
    for (const effect of effects) {
      if (effect.shape === 'ridge') steps.push(...aodawaRidgeSteps(effect.ridge));
      else if (draw) drawSonLamEffect(eng.sonLamGraphics, effect, eng.clock);
    }
  };
  if (draw) eng.sonLamGraphics.clear();
  if (eng.characterId === 'moutte') eng.updateMoutte(eng.player, eng.moutte, dt, draw);
  if (eng.party?.hasSwitched && eng.party.reserve && isSonLam(eng.party.reserve.characterId)) {
    withReserve(eng, () => {
      if (eng.characterId === 'moutte') {
        eng.updateMoutte(eng.player, eng.moutte, dt, draw);
      } else if (isSonLam(eng.characterId)) {
        const ctx = eng.buildSonLamContext();
        eng.sonLam.update(eng.characterId, dt, ctx);
        if (draw || eng.characterId === 'aodawa') renderEffects(eng.sonLam.visuals(eng.characterId, ctx.targets));
      }
    });
  }
  if (rival?.stance === 'moutte') {
    if (!freezeRival) eng.updateMoutte(rival, eng.duelMoutte, dt, draw);
    else if (draw) {
      for (const effect of eng.duelMoutte.visuals(eng.moutteCenter(rival))) {
        drawSonLamEffect(eng.sonLamGraphics, effect, eng.clock);
      }
    }
  }
  if (rival && rival.stance !== 'moutte' && isSonLam(rival.stance) &&
      (rival.stance === 'aodawa' || (rival.state !== 'death' && rival.hp > 0))) {
    const ctx = eng.buildDuelSonLamContext(rival);
    if (!freezeRival) eng.duelSonLam.update(rival.stance, dt, ctx);
    if (draw || rival.stance === 'aodawa') renderEffects(eng.duelSonLam.visuals(rival.stance, ctx.targets));
  }
  if (eng.characterId !== 'moutte' && isSonLam(eng.characterId) &&
      (eng.characterId === 'aodawa' || eng.player.state !== 'death')) {
    if (eng.characterId === 'aodawa' && !eng.isAodawaPlacing()) eng.sonLam.finishAodawaColumns();
    const ctx = eng.buildSonLamContext();
    eng.sonLam.update(eng.characterId, dt, ctx);
    if (draw || eng.characterId === 'aodawa') renderEffects(eng.sonLam.visuals(eng.characterId, ctx.targets));
    const attack = eng.player.currentAttack;
    if (draw && attack?.state === 'achikoSkillE' && eng.player.stateTime < attack.activeStart / eng.player.attackSpeedScale) {
      const path = eng.sonLam.previewHawkPath(ctx);
      if (path) drawSonLamEffect(eng.sonLamGraphics, path, eng.clock);
    }
  }
  if (eng.mode === 'pvp_local' && eng.enemies[0]?.stance === 'aodawa') {
    const received = new Set<AodawaRidge>();
    for (const item of eng.pvpSync.remoteLiveFx) {
      if (item.k !== 'sonLam' || item.effect.shape !== 'ridge') continue;
      const { ridge } = item.effect;
      if (!ridge || !Number.isFinite(ridge.x + ridge.age) || ridge.age < 0 ||
        !Number.isInteger(ridge.index) || ridge.index < 0 || ridge.index >= AODAWA_Q.columns) continue;
      received.add(ridge);
      const age = (eng.pvpAodawaRidgeAges.get(ridge) ?? ridge.age) + dt;
      eng.pvpAodawaRidgeAges.set(ridge, age);
      const remaining = ridge.remaining === undefined ? undefined : ridge.remaining - (ridge.held ? 0 : age - ridge.age);
      steps.push(...aodawaRidgeSteps({ ...ridge, age, remaining }));
    }
    for (const ridge of eng.pvpAodawaRidgeAges.keys()) {
      if (!received.has(ridge)) eng.pvpAodawaRidgeAges.delete(ridge);
    }
  } else {
    eng.pvpAodawaRidgeAges.clear();
  }
  for (const step of steps) {
    if (eng.aodawaStoneSteps.some((previous) => previous.left === step.left && previous.right === step.right)) continue;
    const x = (step.left + step.right) / 2;
    const y = eng.aodawaRidgeBase(x, eng.arena.groundY - 230);
    if (y === undefined) continue;
    eng.vfx.spawnDust(x, y, 0, 13);
    for (const side of [-1, 0, 1]) eng.vfx.spawnEmber(x + side * 19, y - 16, 0xe9ab79);
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 10);
  }
  sl_setAodawaTerrain(eng, steps, draw);
  if (draw && eng.player.state === 'achikoAimQ') {
    drawSonLamEffect(eng.sonLamGraphics, eng.achikoAimEffect(eng.player), eng.clock);
  }
  if (draw && eng.isAodawaPlacing()) {
    const aim = eng.hasMousePos ? eng.getMouseWorldPos(false) : eng.computeAimWorldFromVector();
    const y = eng.aodawaPlacementY(aim);
    const color = y === undefined ? 0xe87973 : 0xffddb0;
    const groundY = y ?? eng.arena.groundY;
    eng.sonLamGraphics.ellipse(aim.x, groundY, 38, 9).stroke({ color, width: 2, alpha: 0.86 });
    eng.sonLamGraphics.moveTo(aim.x, groundY - 32).lineTo(aim.x, groundY + 2).stroke({ color, width: 2, alpha: 0.9 });
  }
}

export function sl_setAodawaTerrain(eng: StickmanGameEngine, steps: AodawaStoneStep[], draw: boolean): void {
  eng.aodawaStoneSteps = steps;
  const voidMode = eng.terrain.isVoidFloatingMode();
  eng.terrain.voidRocks.setStoneSteps(voidMode ? steps : []);
  if (draw) eng.arena.setStoneSteps(voidMode ? [] : steps);
}
