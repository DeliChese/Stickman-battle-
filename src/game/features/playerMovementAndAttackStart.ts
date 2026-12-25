import { gearAttackSpeedMultiplier } from './gearOnHitControl';
import { rescueParty } from './soloParty';
import type { StickmanGameEngine } from '../engine';
import { Fighter, ARENA_CENTER_X, JUMP_VELOCITY, DODGE_SPEED } from '../engineTypes';
import { VOID_MAX_LIVES, VOID_RESPAWN_INVINCIBLE_SEC, VOID_RESPAWN_HP_RATIO } from './voidFloatingRocks';
import { canRevive, reviveFighter } from './revivalRules';
import { sound } from '../audio';
import { isFlyingArchetype } from './flyingEnemyAi';
import { isPveEnemy, PVE_BALANCE } from './pveBalance';
import { computeLedgeKnockbackScale } from './engineCombatMath';
import { kenseiQAction } from '../heroes/kenseiQ';
import { roninStroke } from '../rig/roninPoses';
import { AttackSpec } from '../attacks';
import { isSonLamAction, isSonLam } from '../heroes/sonLamAttacks';
import { spendBoeshokoCharge } from '../heroes/boeshoko';
import type { EnemyTraitEntity } from './enemyTraits';
import { KENSEI_BASIC_SPEED } from '../heroes/kensei';
import type { DodgeStyle } from '../types';

const DODGE_STYLE_CYCLE: readonly DodgeStyle[] = ['roll', 'slide', 'hop', 'vault', 'matrix'];
import { NATURAL_HAZARDS } from './naturalHazards';



export function movRt_isPlayerActionLocked(eng: StickmanGameEngine, f: Fighter) : boolean {

  return (
    (f.isPlayer && eng.isPlayerTimeFrozen()) ||
    (f.freezeTimer ?? 0) > 0 ||
    f.state === 'hit' ||
    f.state === 'knockback' ||
    f.state === 'getup' ||
    f.state === 'death' ||
    f.state === 'stunned' ||
    f.state === 'kazetsuStormSlash' ||
    f.state === 'impaled' ||
    f.state === 'skillE' ||
    f.state === 'airSkillE' ||
    f.state === 'skillQ' ||
    f.state === 'airSkillQ' ||
    f.state === 'alkoneThrowE' ||
    f.state === 'alkoneUltDash' ||
    f.state === 'denraiTossCoin' ||
    f.state === 'denraiHighNoon' ||
    f.state === 'chindFireE' ||
    f.state === 'chindGrabThrow' ||
    f.state === 'aetherBeamE' ||
    f.state === 'aetherStormQ'
  );
}

export function movRt_syncArenaFloorAndVoidState(eng: StickmanGameEngine, resetLives: boolean) : void {

  if (eng.revivalMapTheme !== eng.terrain.themeId) {
    if (eng.player) eng.player.revivalBlocked = false;
    eng.revivalMapTheme = eng.terrain.themeId;
  }
  const voidMode = eng.terrain.isVoidFloatingMode();
  eng.arena.setFlatFloorVisible(!voidMode);
  if (voidMode) {
    eng.voidMaxLives = VOID_MAX_LIVES;
    if (eng.player && !canRevive(eng.player)) {
      eng.voidLives = 0;
    } else if (resetLives || eng.voidLives <= 0) {
      eng.voidLives = VOID_MAX_LIVES;
    }
  } else {
    eng.voidLives = 0;
    eng.voidMaxLives = 0;
  }
  eng.playerCoyoteTimer = 0;
  eng.playerJumpBufferTimer = 0;
}

export function movRt_handleVoidAbyssFall(eng: StickmanGameEngine, f: Fighter) : void {

  eng.terrain.clearFighterStanding(String(f.id));
  if (f.isPlayer) {
    if (eng.mode === 'training' && canRevive(f)) {
      const safe = eng.terrain.voidRocks.findNearestSafeRock(f.x);
      if (safe) {
        f.x = safe.x;
        f.y = safe.y;
      }
      f.vx = 0;
      f.vy = 0;
      f.invincibleTimer = Math.max(f.invincibleTimer, VOID_RESPAWN_INVINCIBLE_SEC);
      eng.vfx.spawnAuraRing(f.x, f.y - 36, 0xc084fc, 95);
      return;
    }

    eng.voidLives = canRevive(f) ? Math.max(0, eng.voidLives - 1) : 0;
    if (eng.voidLives > 0 && reviveFighter(f, VOID_RESPAWN_HP_RATIO)) {
      const safe = eng.terrain.voidRocks.findNearestSafeRock(f.x);
      if (safe) {
        f.x = safe.x;
        f.y = safe.y;
      } else {
        f.x = ARENA_CENTER_X;
        f.y = eng.arena.groundY - 24;
      }
      f.vx = 0;
      f.vy = 0;
      f.currentAttack = null;
      f.bufferedAttack = false;
      f.stunTimer = 0;
      f.freezeTimer = 0;
      f.frostStacks = 0;
      f.frostStackDecayTimer = 0;
      f.impaleTimer = 0;
      f.state = 'idle';
      f.stateTime = 0;
      f.airComboUsed = false;
      f.airSkillUsed = false;
      f.invincibleTimer = Math.max(f.invincibleTimer, VOID_RESPAWN_INVINCIBLE_SEC);
      eng.playerDropThroughTimer = 0;
      eng.playerCoyoteTimer = 0.12;
      eng.playerJumpBufferTimer = 0;

      eng.screenFlashColor = 0xc084fc;
      eng.screenFlashAlpha = 0.28;
      eng.shakeIntensity = Math.max(eng.shakeIntensity, 8);
      eng.vfx.spawnAuraRing(f.x, f.y - 34, 0xc084fc, 115);
      eng.vfx.spawnAuraRing(f.x, f.y - 34, 0x38bdf8, 72);
      eng.vfx.spawnFloatingText(
        f.x,
        f.y - 118,
        `HỒI SINH (40% HP) · CÒN ${eng.voidLives} MẠNG`,
        0xe9d5ff,
        20
      );
      sound.playDash();
      eng.pushEvent('wave', `RƠI VỰC! HỒI SINH 40% HP · CÒN ${eng.voidLives}/${eng.voidMaxLives} MẠNG`);
      eng.emitHud(true);
    } else {
      f.hp = 0;
      f.vx = 0;
      f.vy = 0;
      f.state = 'death';
      f.stateTime = 0;
      f.stateDuration = 0.6;
      if (eng.mode === 'pvp_local') {
        eng.startLocalPvpKnockout(f);
        eng.pvpSync.notifyLocalPlayerKo();
        return;
      }
      if (rescueParty(eng)) return;
      eng.phase = 'gameover';
      eng.slowMoTimer = 0.45;
      sound.stopAllSkillAudio(0.12);
      eng.pushEvent('ko', canRevive(f) ? 'RƠI VỰC — HẾT MẠNG!' : 'SÉT HƯ KHÔNG — KHÔNG THỂ HỒI SINH!');
      eng.syncBgmScene();
      eng.emitHud(true);
    }
    return;
  }

  // Living flying enemies swoop back up instead of dying to void gravity
  if (isFlyingArchetype(f.archetype) && !f.killed && f.hp > 0 && f.state !== 'death') {
    f.y = eng.terrain.voidRocks.fallDeathY - 65;
    f.vy = -460;
    f.vx *= 0.4;
    f.flyPhase = 'recover';
    f.flyTimer = 0.55;
    return;
  }

  // Non-player fighter fell into void abyss
  if ((f.isBoss && f.hp > 0 && !f.killed) || f.isDummy) {
    const safe = eng.terrain.voidRocks.findNearestSafeRock(f.x);
    if (safe) {
      f.x = safe.x;
      f.y = safe.y;
    }
    f.vx = 0;
    f.vy = 0;
    f.state = 'idle';
    f.currentAttack = null;
    eng.vfx.spawnAuraRing(f.x, f.y - 36, f.palette.outline, 105);
    return;
  }

  if (f.killed) {
    f.state = 'death';
    f.stateTime = 0;
    f.vx = f.vy = 0;
  } else if (f.state !== 'death') {
    eng.vfx.spawnFloatingText(f.x, eng.arena.groundY + 70, 'RƠI VỰC!', 0xc084fc, 19);
    eng.handleEnemyKilled(eng.player, f, f.facing);
  }
}

export function movRt_computePlayerEdgeAwareKnockback(eng: StickmanGameEngine, target: Fighter, rawVx: number, rawVy: number) : { vx: number; vy: number } {

  if (isPveEnemy(target)) return { vx: rawVx * (1 - PVE_BALANCE.ccResistance), vy: rawVy * (1 - PVE_BALANCE.ccResistance) };
  if (target.isPlayer) {
    rawVx *= eng.mapPhysics?.getPlayerKnockbackScale() ?? 1;
  }
  if (!target.isPlayer || !eng.terrain.enabled) {
    return { vx: rawVx, vy: rawVy };
  }
  const kbDir: 1 | -1 = (Math.sign(rawVx) || target.facing) as 1 | -1;
  const ledge = eng.terrain.getLedgeProximity(String(target.id), target.x, target.y, kbDir);
  return computeLedgeKnockbackScale(rawVx, rawVy, ledge.onElevatedSurface, ledge.distToEdge, ledge.isVoidMode);
}

export function movRt_isFighterGrounded(eng: StickmanGameEngine, f: Fighter) : boolean {

  const dropTimer = f.isPlayer ? eng.playerDropThroughTimer : f.dropThroughTimer;
  if (eng.terrain.isVoidFloatingMode()) {
    return eng.terrain.isStandingOnPlatform(f.x, f.y, dropTimer, String(f.id));
  }
  return f.y >= eng.aodawaFloorY(f.x) - 2 || eng.terrain.isStandingOnPlatform(f.x, f.y, dropTimer, String(f.id));
}

export function movRt_isAirborne(eng: StickmanGameEngine, f: Fighter) : boolean {

  if (eng.terrain.isVoidFloatingMode()) {
    return !movRt_isFighterGrounded(eng, f);
  }
  return !movRt_isFighterGrounded(eng, f) && f.y < eng.aodawaFloorY(f.x) - 14;
}

export function movRt_performPlayerJump(eng: StickmanGameEngine) : void {

  if (eng.enemyTraits.isPlayerRooted() || eng.enemyTraits.isPlayerGrabbed()) return;
  if (eng.characterId === 'mscapetank' && eng.mscapetank.isTankModeActive()) return;
  const p = eng.player;
  eng.playerCoyoteTimer = 0;
  eng.playerJumpBufferTimer = 0;
  eng.terrain.clearFighterStanding(String(p.id));
  // Alkone gets +34% jump when daggers active; Ronin leaps +22% higher!
  const boost =
    eng.characterId === 'alkone' && eng.triangleDaggers.length > 0
      ? 1.34
      : eng.characterId === 'ronin'
      ? 1.22
      : 1.0;
  p.vy = JUMP_VELOCITY * boost;
  p.state = 'jump';
  p.stateTime = 0;
  p.stateDuration = 0.4;
  p.airComboUsed = false;
  p.airSkillUsed = false;
  sound.playJump();
  eng.vfx.spawnDust(p.x, p.y, 0, boost > 1 ? 11 : 7);
  if (boost > 1) {
    eng.vfx.spawnAuraRing(p.x, p.y - 4, 0xf43f5e, 75);
  }
}

export function movRt_tryJump(eng: StickmanGameEngine) : void {

  if (eng.isPlayerTimeFrozen()) return;
  if (eng.enemyTraits.isPlayerRooted() || eng.enemyTraits.isPlayerGrabbed()) return;
  const p = eng.player;
  // During Aether Q 7s Storm Flight, W controls continuous mid-air altitude instead of ground jump!
  if (eng.characterId === 'aether' && eng.aetherStormTimer > 0) return;
  // MS-Capetank heavy Siege Tank is strictly grounded and cannot jump!
  if (eng.characterId === 'mscapetank' && eng.mscapetank.isTankModeActive()) {
    eng.vfx.spawnDust(p.x, p.y, 0, 3);
    return;
  }

  const onPlatform = eng.terrain.isStandingOnPlatform(
    p.x,
    p.y,
    eng.playerDropThroughTimer,
    String(p.id)
  );
  const holdingDown =
    eng.keys.has('KeyS') || eng.keys.has('ArrowDown') || eng.virtualMoveY > 0;
  if (
    onPlatform &&
    holdingDown &&
    !movRt_isPlayerActionLocked(eng, p) &&
    !p.currentAttack &&
    eng.terrain.hasSurfaceBelow(p.x, p.y)
  ) {
    // Smooth one-way platform drop-through (S + Space or Down + Jump)!
    eng.playerDropThroughTimer = 0.24;
    eng.playerCoyoteTimer = 0;
    eng.playerJumpBufferTimer = 0;
    eng.terrain.clearFighterStanding(String(p.id));
    p.y += 5;
    p.vy = 130;
    p.state = 'fall';
    sound.playDash();
    return;
  }

  const canJumpNow =
    !movRt_isPlayerActionLocked(eng, p) &&
    !p.currentAttack &&
    (movRt_isFighterGrounded(eng, p) || (eng.playerCoyoteTimer > 0 && p.vy >= -60));

  if (canJumpNow) {
    movRt_performPlayerJump(eng);
  } else {
    // Buffer jump input so pressing Jump slightly before landing fires cleanly on touchdown!
    eng.playerJumpBufferTimer = 0.13;
  }
}

export function movRt_tryDeflect(eng: StickmanGameEngine) : void {

  if (eng.isPlayerTimeFrozen()) return;
  const p = eng.player;
  if (p.state === 'kazetsuStormSlash' || (eng.mode === 'pvp_local' && p.state === 'impaled')) return;
  if (eng.characterId === 'juraen' && eng.juraen.aimingE) {
    eng.juraen.cancelELeapAim();
    return;
  }
  if (
    p.state === 'death' ||
    p.state === 'knockback' ||
    p.state === 'getup' ||
    p.state === 'stunned' ||
    p.state === 'skillQ' ||
    p.state === 'airSkillQ'
  ) {
    return;
  }
  if (p.currentAttack) {
    const canCancelIntoDeflect =
      p.currentAttack.slashStyle !== 'ultimate' &&
      p.currentAttack.slashStyle !== 'airUltimate' &&
      p.stateTime >= p.stateDuration * 0.42;
    if (!canCancelIntoDeflect) {
      eng.combatFeel.queueInput('deflect');
      return;
    }
    movRt_stopEndedAttackAudio(eng, p, p.currentAttack);
    p.currentAttack = null;
    p.bufferedAttack = false;
  }
  if (!eng.combatFeel.triggerDeflect()) return;

  const nearest = eng.findNearestEnemy(p.x);
  if (nearest && Math.abs(nearest.x - p.x) < 340) {
    p.facing = nearest.x >= p.x ? 1 : -1;
  }
  p.state = 'block';
  p.stateTime = 0;
  p.stateDuration = 0.36;
  p.vx *= 0.35;
  sound.playBlock();
  eng.vfx.spawnAuraRing(p.x + p.facing * 26, p.y - 54, 0xfacc15, 58);
}

export function movRt_flushBufferedCombatAction(eng: StickmanGameEngine) : void {

  const act = eng.combatFeel.peekBuffered();
  if (!act || !eng.player || eng.phase !== 'playing' || eng.paused) return;
  if (eng.player.state === 'death' || eng.player.state === 'knockback' || eng.player.state === 'stunned') return;
  if (act === 'skillQ' && eng.characterId === 'kensei' &&
    kenseiQAction(eng.player.state, Boolean(eng.player.currentAttack), eng.attackCooldown,
      eng.kensei.isParryActive() || eng.kensei.isWhiffVulnerable(), eng.kensei.domainTimer > 0,
      eng.phase === 'playing' ? eng.skillQCooldown : 0,
      eng.phase === 'playing' ? eng.energy : 100) !==
    (eng.kensei.domainTimer > 0 ? 'basic' : 'domain')) return;
  const consumed = eng.combatFeel.consumeBuffered();
  if (!consumed) return;
  if (consumed === 'deflect') movRt_tryDeflect(eng);
  else if (consumed === 'dodge') movRt_tryDodge(eng);
  else if (consumed === 'attack') eng.tryPlayerAttack(eng.hasMousePos ? eng.getMouseWorldPos() : undefined);
  else if (consumed === 'skillE') eng.trySkillE();
  else if (consumed === 'skillQ') eng.trySkillQ();
}

export function movRt_holdingRoninFollowup(eng: StickmanGameEngine) : boolean {

  const action = eng.combatFeel.peekBuffered();
  const spec = eng.player?.currentAttack;
  return eng.characterId === 'ronin' && !!spec && !!roninStroke(spec.state) && eng.roninConnected &&
    (action === 'skillE' || action === 'dodge');
}

export function movRt_waitForRoninRecovery(eng: StickmanGameEngine, action: 'dodge' | 'skillE') : boolean {

  const p = eng.player;
  const spec = p.currentAttack;
  if (eng.characterId !== 'ronin' || eng.phase !== 'playing' || !spec || !roninStroke(spec.state)) return false;
  // A real contact can cut only the recovery tail. A whiff must play to completion.
  if (!eng.roninConnected || eng.hitstopTimer > 0 || p.stateTime * p.attackSpeedScale < spec.activeEnd) {
    p.bufferedAttack = false;
    eng.combatFeel.queueInput(action);
    return true;
  }
  eng.combatFeel.clearBuffer();
  movRt_stopEndedAttackAudio(eng, p, spec);
  p.bufferedAttack = false;
  const recovery = spec.recoveryCooldown * eng.getEffectiveCooldownMult();
  eng.attackCooldown = Math.max(eng.attackCooldown, recovery);
  eng.attackMaxCooldown = recovery;
  return false;
}

export function movRt_tryDodge(eng: StickmanGameEngine) : void {

  if (eng.isPlayerTimeFrozen()) return;
  const p = eng.player;
  if (eng.characterId === 'mscapetank' && eng.mscapetank.isTankModeActive()) {
    eng.vfx.spawnDust(p.x, p.y, 0, 3);
    eng.vfx.spawnFloatingText(p.x, p.y - 118, 'XE TĂNG KHÔNG THỂ NÉ [SHIFT]!', 0xf59e0b, 14);
    return;
  }
  if (p.state === 'kazetsuStormSlash' || (eng.mode === 'pvp_local' && p.state === 'impaled')) return;
  // If Ronin is currently hovering in Q (7s Manual Aim) -> pressing Q again ALSO launches 15 swords straight at cursor!
  if (eng.characterId === 'ronin' && eng.roninAimingQTimer > 0 && !eng.roninQSwordsFired) {
    const mw = eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 420, y: eng.arena.groundY - 40 };
    eng.fireRoninAimedSwords(mw);
    return;
  }

  if (
    p.state === 'death' ||
    p.state === 'skillQ' ||
    p.state === 'airSkillQ' ||
    p.state === 'knockback' ||
    p.state === 'getup' ||
    p.state === 'stunned'
  ) {
    return;
  }
  if (eng.dodgeCooldown > 0 || movRt_waitForRoninRecovery(eng, 'dodge')) return;
  if (eng.characterId === 'juraen' && eng.juraen.aimingE) {
    eng.juraen.cancelELeapAim();
  }
  if (eng.characterId === 'huyiyang' && eng.huyiyang.chargeStanceActive) {
    eng.cancelHuyiyangChargeQ(true);
  }

  const moveDir = eng.getMoveInput();
  const nearestE = eng.findNearestEnemy(p.x);
  let travelDir: 1 | -1 = moveDir !== 0 ? moveDir : p.facing;
  let dodgeDir: 1 | -1 = 1;

  if (moveDir !== 0 && nearestE && Math.abs(nearestE.x - p.x) < 620) {
    const enemySide: 1 | -1 = nearestE.x >= p.x ? 1 : -1;
    if (moveDir !== enemySide) {
      // Holding away from enemy -> acrobatic backward somersault while staying locked onto enemy!
      p.facing = enemySide;
      dodgeDir = -1;
      travelDir = moveDir;
    } else {
      p.facing = moveDir;
      dodgeDir = 1;
      travelDir = moveDir;
    }
  } else if (moveDir !== 0) {
    if (moveDir !== p.facing && !nearestE) {
      p.facing = moveDir;
    }
    dodgeDir = moveDir === p.facing ? 1 : -1;
    travelDir = moveDir;
  }

  eng.combatFeel.cancelDeflect();
  p.currentAttack = null;
  p.bufferedAttack = false;
  eng.tacticDodgeUsed = false;
  p.state = 'dodge';
  p.dodgeDir = dodgeDir;
  const nextDodgeIdx = (DODGE_STYLE_CYCLE.indexOf(p.dodgeStyle ?? 'matrix') + 1) % DODGE_STYLE_CYCLE.length;
  p.dodgeStyle = DODGE_STYLE_CYCLE[nextDodgeIdx];
  p.stateTime = 0;
  p.stateDuration = eng.characterId === 'alkone' ? 0.25 : 0.32;
  p.invincibleTimer = 0.36 + eng.relicMods.dodgeIframeBonus;
  p.vx = travelDir * DODGE_SPEED * eng.stats.dodgeSpeedMult;
  eng.dodgeCooldown = eng.baseDodgeCooldown * eng.stats.cooldownMult * eng.relicMods.dodgeCdMult;

  // Denrai Cowboy Dodge Roll -> INSTANT RELOAD + Backward Retreat Focus (+30% Vision + Shield-Pierce 11s!)
  if (eng.characterId === 'denrai') {
    if (eng.denraiAmmo < eng.denraiMaxAmmo || eng.denraiReloadTimer > 0) {
      eng.denraiAmmo = eng.denraiMaxAmmo;
      eng.denraiReloadTimer = 0;
      if (eng.showFighterMovementVfx(p)) eng.vfx.spawnFloatingText(p.x, p.y - 106, 'INSTANT RELOAD!', 0xfef08a, 18);
    }
    if (nearestE && (dodgeDir === -1 || (nearestE.x - p.x) * travelDir < 0)) {
      eng.activateDenraiBackstepFocus();
    }
  }
  if (eng.characterId === 'tfuneon' && (eng.tfuneon.ammo < eng.tfuneon.maxAmmo || eng.tfuneon.isReloading())) {
    eng.tfuneon.ammo = eng.tfuneon.maxAmmo;
    eng.tfuneon.reloadTimer = 0;
    eng.vfx.spawnFloatingText(p.x, p.y - 106, 'NẠP ĐẠN NHANH (6/6)!', 0x60a5fa, 17);
  }
  if (eng.characterId === 'kazetsu') {
    eng.kazetsu.onDodge();
  }
  if (eng.characterId === 'nagozae') {
    eng.nagozae.spawnClone(p.x, p.y, p.facing);
  }

  sound.playDash(true);
  if (eng.showFighterMovementVfx(p)) {
    eng.vfx.spawnDodgeArc(p.x, p.y, travelDir, {
      outer: p.palette.slashOuter,
      mid: p.palette.outline,
      core: p.palette.slashCore,
    });
    eng.vfx.spawnDust(p.x, eng.arena.groundY, -travelDir, 8);
  }
}

export function movRt_beginAttack(eng: StickmanGameEngine, f: Fighter, spec: AttackSpec, facing?: 1 | -1) : void {

  const preserveFreeAimFacing =
    isSonLamAction(spec.state) ||
    spec.state === 'denraiShoot' ||
    spec.state === 'denraiAirShoot' ||
    spec.state === 'huyiyangThrow' ||
    spec.state === 'huyiyangAirThrow' ||
    spec.state === 'huyiyangSkillQ';
  if (facing !== undefined) {
    f.facing = facing;
  } else if (f.isPlayer && spec.state !== 'backSpin' && !preserveFreeAimFacing) {
    const moveDir = eng.getMoveInput();
    if (moveDir !== 0) f.facing = moveDir;
    else {
      const nearest = eng.findNearestEnemy(f.x);
      if (nearest && Math.abs(nearest.x - f.x) < 340) {
        f.facing = nearest.x >= f.x ? 1 : -1;
      }
    }
  }
  const juraenLanceBasic = f.stance === 'juraen' && (spec.state.startsWith('juraenLance') || spec.state === 'juraenAirLance');
  const juraenSpeed = f.isPlayer
    ? juraenLanceBasic ? eng.juraen.getLanceSpeedMult()
      : eng.isJuraenAlternateBasic(spec.state) ? eng.juraen.getLeapAttackSpeedMult() : 1
    : juraenLanceBasic ? eng.duelAi.getJuraenAttackSpeed() : 1;
  const takayoAtkSlow = f.isPlayer && eng.characterId === 'takayo' ? eng.takayo.getAttackSpeedMult() : 1.0;
  const zhimingDrunkAtk = f.isPlayer && eng.characterId === 'zhiming' ? eng.zhiming.getAttackSpeedMult() : 1.0;
  const enaderCityAtk = f.isPlayer && eng.characterId === 'enader' ? eng.enader.getCityAttackSpeedMult(eng.stats.heroLevel) : 1.0;
  const takiiroSpatialAtk = f.isPlayer && eng.characterId === 'takiiro' ? eng.takiiro.getSpatialAttackSpeedMult() : 1.0;
  const centoneOverdriveAtk = f.isPlayer && eng.characterId === 'centone' ? eng.centone.getOverdriveAttackSpeedMult() : 1.0;
  const archerySpeed = spec.state === 'achikoShot'
    ? (f.isPlayer ? eng.sonLam : eng.duelSonLam).shootingSpeed : 1;
  if (f.stance === 'boeshoko') spec = spendBoeshokoCharge(f, spec);
  const fixedTiming = spec.state === 'centoneSkillQ' || spec.state === 'aodawaAimQ' || spec.state === 'achikoAimQ' || spec.state === 'juraenLeapDive' ||
    spec.state === 'juraenLeapLand' || spec.state === 'takayoRocketPunchE';
  const tacticalAtkAnimMult =
    !f.isPlayer && eng.activeExpansionMap?.aiPacing === 'TACTICAL_SLOW'
      ? eng.tacticalAi.getAttackAnimSpeedMult(f.id)
      : 1;
  const traitAtkAnimMult = !f.isPlayer ? eng.enemyTraits.getAttackAnimSpeedMult(f.id) : 1;
  if (!f.isPlayer) {
    eng.enemyTraits.onEnemyAttackStart(f as unknown as EnemyTraitEntity);
  }
  const kenseiBasicSpeed = spec.state.startsWith('kenseiAttack') || spec.state === 'kenseiAir1' ? KENSEI_BASIC_SPEED : 1;
  const teamHasteAtk = f.isPlayer && eng.teamSupportBuffs.hasteTimer > 0 ? 1 + eng.teamSupportBuffs.hasteAtkSpeedPct : 1.0;
  const speedScale = (fixedTiming ? 1
    : (f.isPlayer
      ? eng.stats.attackSpeedMult * takayoAtkSlow * zhimingDrunkAtk * enaderCityAtk * takiiroSpatialAtk * centoneOverdriveAtk * teamHasteAtk *
        eng.mapPhysics.getPlayerAttackSpeedMult() *
        (eng.terrain.natural.active('fatigue') ? NATURAL_HAZARDS.attackSpeedMultiplier : 1)
      : (isPveEnemy(f) ? PVE_BALANCE.attackSpeed : 1) * eng.mapPhysics.getEnemyAttackSpeedMult(f.id, f.isBoss)) *
    juraenSpeed * archerySpeed * kenseiBasicSpeed * gearAttackSpeedMultiplier(f)) * tacticalAtkAnimMult * traitAtkAnimMult;
  if (f.isPlayer && eng.characterId === 'ronin') {
    eng.roninConnected = false;
    eng.roninEntry = eng.combatFeel.counterCritTimer > 0 ? 'riposte'
      : f.state === 'dodge' ? 'turn' : f.currentAttack ? 'chain'
      : f.state === 'run' || f.state === 'walk' ? 'stride' : 'ready';
  }
  f.attackSpeedScale = speedScale;
  f.state = spec.state;
  f.stateTime = 0;
  // Electrified enemies suffer +0.3s attack slowdown (Tê!)
  const elecDelay = !f.isPlayer && f.electrifiedTimer > 0 ? 0.3 : 0;
  f.stateDuration = spec.duration / speedScale + elecDelay;
  f.currentAttack = spec;
  f.hitTargets.clear();
  f.slashSpawned = false;

  // Alkone 5-Hit Basic Attack Overheat (1.5s CD every 5 basic attacks — INFINITE attacks while Q Blood Rage is active!)
  if (
    f.isPlayer &&
    eng.characterId === 'alkone' &&
    eng.phase === 'playing' &&
    eng.alkoneBloodRageTimer <= 0 &&
    (spec.state === 'alkoneAttack1' ||
      spec.state === 'alkoneAttack2' ||
      spec.state === 'alkoneAttack3' ||
      spec.state === 'alkoneAttack4' ||
      spec.state === 'alkoneAirStab')
  ) {
    eng.alkoneBasicStrikes++;
    if (eng.alkoneBasicStrikes >= 5) {
      eng.alkoneBasicStrikes = 0;
      eng.alkoneOverheatPending = true;
    }
  }
  f.plungeImpacted = false;
  f.roninSwordsSummoned = false;
  f.roninSlamTriggered = false;
  f.alkoneDaggerThrown = false;
  f.denraiShotFired = false;
  f.denraiCoinTossed = false;
  f.denraiHighNoonShotsFired = 0;
  f.aetherPouchThrown = false;
  f.aetherStaffSlammed = false;
  f.bufferedAttack = false;
  f.bufferedAttackFacing = undefined;
  f.perfectDodgedThisAttack = false;
  f.bladeTrailR = [];
  f.bladeTrailL = [];

  if (spec.state === 'airAttack1' || spec.state === 'alkoneAirStab' || spec.state === 'chindAirAttack') {
    f.vy = f.vy > 0 ? Math.min(f.vy, 45) : Math.max(f.vy, -90);
    f.vx = f.facing * spec.lungeSpeed;
    if (spec.state === 'alkoneAirStab') sound.playAlkoneStab(false);
    else if (spec.state === 'chindAirAttack') sound.playChainWhip(false);
    else sound.playSlash(3, { maxDurationSec: f.stateDuration + 0.14 });
  } else if (spec.state === 'airAttack2') {
    f.vy = Math.max(f.vy, 60);
    f.vx = f.facing * spec.lungeSpeed;
    sound.playSlash(5, { maxDurationSec: f.stateDuration + 0.18 });
  } else if (spec.state === 'airSkillE') {
    f.vy = Math.max(f.vy, 0);
    f.vx = f.facing * 90;
  } else if (spec.state === 'skillQ' || spec.state === 'airSkillQ') {
    f.vx = 0;
    f.vy = -660; // Ronin leaps higher before summoning full circular sword halo!
  } else if (
    spec.state !== 'skillE' &&
    spec.state !== 'alkoneThrowE' &&
    spec.state !== 'alkoneUltDash' &&
    spec.state !== 'chindAimE' &&
    spec.state !== 'chindFireE' &&
    !spec.state.startsWith('denrai') &&
    !spec.state.startsWith('aether')
  ) {
    f.vx = f.facing * spec.lungeSpeed;
    if (spec.state === 'attack5' && f.y >= eng.arena.groundY - 4) {
      f.vy = -220;
    }
    if (spec.state === 'alkoneEmpoweredStab') {
      eng.alkoneEyeFlashTimer = 0.36; // Signature Alkone crimson eye-cross flash!
    }
    movRt_playAttackStartAudio(eng, f, spec);
  }
}

export function movRt_playAttackStartAudio(eng: StickmanGameEngine, f: Fighter, spec: AttackSpec) : void {

  const st = spec.state;
  const cap = Math.max(0.28, f.stateDuration + 0.14);
  if (f.stance === 'centone' || f.stance === 'boeshoko') {
    sound.playSignature(f.stance, st.endsWith('Q') ? 'skill_q' : st.endsWith('E') ? 'skill_e' : 'basic');
    return;
  }
  if (isSonLam(f.stance) && isSonLamAction(st)) {
    if (st === 'achikoAimQ') sound.playUltimateCharge();
    else sound.playSonLam(f.stance, st.endsWith('Q') ? 'skill_q' : st.endsWith('E') ? 'skill_e' : 'basic');
    return;
  }

  if (st.startsWith('alkone')) {
    sound.playAlkoneStab(spec.heavy);
    return;
  }
  if (st.startsWith('chind')) {
    if (st === 'chindPetalSlash') sound.playChindPetalSlash();
    else if (st === 'chindGrabThrow') sound.playGrabThrow();
    else sound.playChainWhip(spec.heavy);
    return;
  }
  if (st.startsWith('kazetsu')) {
    if (st === 'kazetsuSkillE' || st === 'kazetsuAirSkillE' || st === 'kazetsuSkillQ' || st === 'kazetsuStormSlash') {
      return;
    }
    sound.playKazetsuWindSlash(spec.heavy);
    return;
  }
  if (st.startsWith('gnyx')) {
    if (st === 'gnyxSkillE' || st === 'gnyxSkillQ') return;
    sound.playGNyxThreadWhip(spec.heavy);
    return;
  }
  if (st.startsWith('juraen')) {
    if (
      st === 'juraenLance1' ||
      st === 'juraenLance2' ||
      st === 'juraenLance3' ||
      st === 'juraenAirLance' ||
      st === 'juraenAirPlunge'
    ) {
      sound.playJuraenLance(spec.heavy);
    } else if (st === 'juraenDagger1' || st === 'juraenDagger2' || st === 'juraenAirDagger') {
      sound.playJuraenDagger();
    }
    return;
  }
  if (st.startsWith('mujinkafu')) {
    if (
      st === 'mujinkafuVoidStep' ||
      st === 'mujinkafuVoidReturn' ||
      st === 'mujinkafuSheathe' ||
      st === 'mujinkafuUltDraw' ||
      st === 'mujinkafuUltSheathe'
    ) {
      return;
    }
    sound.playMujinkafuVoidSlash(spec.heavy);
    return;
  }
  if (st.startsWith('takayo')) {
    if (st === 'takayoRocketPunchE') {
      sound.playUltimateCharge();
      return;
    }
    if (st === 'takayoSkillE' || st === 'takayoTransformQ') return;
    sound.playTakayoPunch(spec.heavy);
    return;
  }
  if (st.startsWith('oceanor')) {
    if (st === 'oceanorSkillE' || st === 'oceanorSkillQ') return;
    sound.playOceanorTridentSlash(spec.heavy);
    return;
  }
  if (st.startsWith('huyiyang')) {
    return; // Handled directly by HuyiyangController
  }
  if (st.startsWith('kensei')) {
    if (st === 'kenseiParryE' || st === 'kenseiCounterSlash' || st === 'kenseiSkillQ') return;
    sound.playKenseiNodachi(spec.heavy);
    return;
  }
  if (st.startsWith('chronos')) {
    return; // Handled directly by ChronosController
  }
  if (st.startsWith('nagozae')) {
    if (st === 'nagozaeSkillE' || st === 'nagozaeSkillQ') return;
    sound.playNagozaeShadowSlash(spec.heavy);
    return;
  }
  if (st.startsWith('zhiming')) {
    if (st === 'zhimingBreathE' || st === 'zhimingAirDrinkE' || st === 'zhimingDrawQ' || st === 'zhimingDragonQ') {
      return;
    }
    sound.playZhiMingSwordSlash(spec.heavy);
    return;
  }

  // Ronin & generic fallback
  const stepNum = Number(st.replace(/\D/g, '')) || 3;
  sound.playSlash(stepNum, { maxDurationSec: cap });
}

export function movRt_stopEndedAttackAudio(eng: StickmanGameEngine, f: Fighter, spec: AttackSpec) : void {

  if (!f.isPlayer) return;
  const st = spec.state;
  // Always fade out trailing basic-attack custom audio when the swing ends
  sound.stopChannel('action', 0.11);

  if (
    st === 'skillE' ||
    st === 'airSkillE' ||
    st === 'chindFireE' ||
    st === 'juraenLeapDive' ||
    st === 'juraenSkillEHook' ||
    st === 'kazetsuSkillE' ||
    st === 'kazetsuAirSkillE' ||
    st === 'gnyxSkillE' ||
    st === 'mujinkafuVoidStep' ||
    st === 'mujinkafuVoidReturn' ||
    st === 'takayoSkillE' ||
    st === 'oceanorSkillE' ||
    st === 'huyiyangSkillE' ||
    st === 'nagozaeSkillE'
  ) {
    sound.stopChannel('skill_e', 0.14);
    sound.stopChannel('channel_loop', 0.12);
  } else if (
    st === 'skillQ' ||
    st === 'airSkillQ' ||
    st === 'denraiHighNoon' ||
    st === 'takayoTransformQ' ||
    st === 'huyiyangSkillQ' ||
    st === 'nagozaeSkillQ' ||
    st === 'zhimingDragonQ' ||
    st === 'mujinkafuUltSheathe'
  ) {
    sound.stopChannel('skill_q', 0.22);
  } else if (st === 'zhimingBreathE') {
    sound.stopChannel('channel_loop', 0.14);
  }
}
