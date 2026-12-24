import { gearAttackSpeedMultiplier } from './gearOnHitControl';
import type { StickmanGameEngine } from '../engine';
import { Fighter, JUMP_VELOCITY, GRAVITY } from '../engineTypes';
import { isFlyingArchetype, updateFlyingEnemyAI } from './flyingEnemyAi';
import { sound } from '../audio';
import { resistSlow, isPveEnemy, PVE_BALANCE, safeEvadeDirection } from './pveBalance';
import { BESTIARY_CATALOG } from './bestiaryCatalog';
import { MUTANT_PREDATOR_SPEED } from './newEnemyMechanics';
import { computeSquadTacticalDirective } from './squadAiDirector';
import { ENEMY_ATTACKS } from '../attacks';
import { tryRunEnemySpecialBehavior, hasEnemyAttackToken, selectEnemyMeleeAttack } from './enemyAiController';
import { battleRandom } from './duelRandom';
import {
  assessPlayerOpening,
  computeEnemySmartProfile,
  computePincerFlankTargetX,
  predictTargetXSmart,
  shouldHoldSwingIntoCounter,
} from './enemySmartAi';

export function eaiRt_updateEnemyAI(eng: StickmanGameEngine, e: Fighter, dt: number) : void {

  if (e.archetype === 'duelist') return;
  if (
    eng.enemyTraits.isEnemyInvulnerable(e.id) ||
    eng.enemyTraits.isEnemySelfHealing(e.id) ||
    eng.enemyTraits.isEnemyInRecovery(e.id)
  ) {
    return;
  }
  if (e.isDummy) {
    if (eng.mode !== 'training' || eng.trainingDummyMode === 'stand') {
      e.vx *= 0.85;
      if (e.state !== 'hit' && e.state !== 'knockback' && e.state !== 'stunned' && e.state !== 'getup') {
        e.state = 'idle';
        e.facing = eng.player.x >= e.x ? 1 : -1;
      }
      return;
    }
    if (eng.trainingDummyMode === 'guard') {
      e.vx *= 0.85;
      e.facing = eng.player.x >= e.x ? 1 : -1;
      if (
        eng.player.currentAttack &&
        Math.abs(eng.player.x - e.x) < 190 &&
        e.blockCooldown <= 0 &&
        e.guardHp > 10 &&
        e.state === 'idle'
      ) {
        e.state = 'block';
        e.stateTime = 0;
        e.stateDuration = 0.6;
      }
      return;
    }
    // trainingDummyMode === 'combat' falls through to full AI!
  }

  // Dynamic Co-op / Solo AI target selection (zero stutter, balanced across both players in Co-op!)
  const aiTarget = eng.getEnemyAiTarget(e, dt);
  const smartProfile = computeEnemySmartProfile({
    mode: eng.mode,
    mapId: eng.activeExpansionMap ? eng.activeExpansionMap.id : eng.campaignMapId,
    stage: eng.activeExpansionMap ? eng.activeExpansionStage : eng.campaignStage,
    wave: eng.wave,
    isHardcore: eng.runDifficulty === 'HARDCORE' || eng.activeExpansionMode === 'HARDCORE',
    isExpansion: Boolean(eng.activeExpansionMap),
    eliteTier: eng.activeEliteContract?.tier ?? null,
    isBoss: e.isBoss,
    isPhase2: e.isBoss && e.hp <= e.maxHp * 0.5,
    isDummy: e.isDummy,
  });

  // Boss Phase 2 announcement runs even for flying bosses (Daritod)!
  if (e.isBoss && !e.phase2Announced && e.hp / Math.max(1, e.maxHp) <= (e.archetype === 'boss_daritod' ? 0.55 : 0.5)) {
    e.phase2Announced = true;
    eng.vfx.spawnAuraRing(e.x, e.y - 48, e.archetype === 'boss_daritod' ? 0xf8fafc : e.palette.outline, 195);
    eng.vfx.spawnFloatingText(
      e.x,
      e.y - 128,
      e.archetype === 'boss_daritod' ? 'DARITOD PHASE 2 — VÔ SẮC DIỆT GIỚI!' : 'PHASE 2 — CUỒNG NỘ!',
      e.archetype === 'boss_daritod' ? 0xef4444 : 0xfef08a,
      24
    );
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 20);
    sound.playUltimateCharge();
    eng.pushEvent('wave', `${e.name} — PHASE 2!`);
  }

  // Route flying enemies (`sky_stalker`, `rift_stalker`, `boss_daritod`) to dedicated 2D flight AI!
  if (isFlyingArchetype(e.archetype)) {
    updateFlyingEnemyAI({
      enemy: e,
      player: aiTarget,
      dt,
      wave: eng.wave,
      arenaLeft: eng.arena.arenaLeft,
      arenaRight: eng.arena.arenaRight,
      groundY: eng.arena.groundY,
      denraiStealthActive: aiTarget === eng.player && (eng.isPlayerStealthed ? eng.isPlayerStealthed() : (eng.denraiStealthTimer > 0 || (eng.shurunjiStealthTimer ?? 0) > 0)),
      aetherStormActive: aiTarget === eng.player && eng.characterId === 'aether' && eng.aetherStormTimer > 0,
      smartProfile,
      hazards: eng.hazards,
      beginAttack: (fighter, spec) => eng.beginAttack(fighter, spec),
      queueTelegraphedAttack: (fighter, spec, kind, telegraphDuration, comboFollowup) =>
        eng.queueEnemyTelegraph(fighter, spec, kind, telegraphDuration, comboFollowup ?? 0),
      spawnBlinkBeam: (x1, y1, x2, y2, outer, core) =>
        eng.vfx.spawnBlinkBeam(x1, y1, x2, y2, outer, core),
      spawnFloatingText: (x, y, text, color, size) =>
        eng.vfx.spawnFloatingText(x, y, text, color, size),
      spawnAuraRing: (x, y, color, radius) => eng.vfx.spawnAuraRing(x, y, color, radius),
      playTelegraphSound: () => sound.playTelegraphWarning(true),
      playDashSound: () => sound.playDash(true),
    });
    return;
  }

  if (
    e.state === 'death' ||
    e.state === 'hit' ||
    e.state === 'knockback' ||
    e.state === 'getup' ||
    e.state === 'dodge' ||
    e.state === 'block' ||
    e.state === 'stunned' ||
    e.state === 'impaled' ||
    e.state === 'grabbed' ||
    e.state === 'thrown' ||
    e.staggerTimer > 0 ||
    e.currentAttack
  ) {
    if (e.staggerTimer > 0) {
      e.vx *= Math.pow(0.84, dt * 60);
    }
    return;
  }

  // Brief entry portal grace: let enemies notice the gate before charging immediately
  if (eng.entryPortal?.isEnemyAwarenessHeld()) {
    e.vx *= Math.pow(0.82, dt * 60);
    e.facing = eng.player.x >= e.x ? 1 : -1;
    e.state = 'idle';
    return;
  }

  // Enemies lose aggro while Denrai or Shurunji is stealthed!
  const playerStealthed = eng.isPlayerStealthed ? eng.isPlayerStealthed() : (eng.denraiStealthTimer > 0 || (eng.shurunjiStealthTimer ?? 0) > 0);
  if (playerStealthed) {
    e.vx *= 0.86;
    e.state = 'idle';
    return;
  }

  const slowMult = (e.combatWeakenTimer > 0 ? resistSlow(0.7) : 1.0) *
    eng.controlMoveMultiplier(e);
  const berserkerFrenzy = e.archetype === 'berserker' && e.hp / Math.max(1, e.maxHp) <= 0.5 ? 1.28 : 1.0;
  const archSpeed = e.archetype === 'mutant_cocoon'
    ? ((e.mutantForm ?? 'cocoon') === 'predator' ? MUTANT_PREDATOR_SPEED : BESTIARY_CATALOG.mutant_cocoon.baseStats.speed)
    : (e.archetype === 'void_archer' ||
      e.archetype === 'slag_guard' ||
      e.archetype === 'armor_breaker' ||
      e.archetype === 'pressure_sniper' ||
      e.archetype === 'frost_hunter' ||
      e.archetype === 'trap_setter' ||
      e.archetype === 'void_lancer' ||
      e.archetype === 'aegis_tactician' ||
      e.archetype === 'mirage_weaver' ||
      e.archetype === 'rift_stalker')
    ? BESTIARY_CATALOG[e.archetype].baseStats.speed
    : e.isBoss
    ? e.archetype === 'boss_daritod'
      ? 340
      : e.archetype === 'boss_ignis'
      ? 242
      : e.archetype === 'boss_raiden' || e.archetype === 'boss_eclipse'
      ? 305
      : 278
    : e.archetype === 'assassin'
    ? 330
    : e.archetype === 'shield'
    ? 215
    : e.archetype === 'berserker'
    ? 248 * berserkerFrenzy
    : 255;
  const tacticalDecision =
    eng.activeExpansionMap?.aiPacing === 'TACTICAL_SLOW' && eng.tacticalAi.isActive()
      ? eng.tacticalAi.getDecision(e)
      : null;
  const playerHasMapDisadv = Boolean(eng.mapPhysics?.getHudAlert());
  const squadDir = computeSquadTacticalDirective(e, eng.enemies, aiTarget, playerHasMapDisadv, smartProfile.norm);
  const playerOpening = assessPlayerOpening(aiTarget, eng.arena.groundY);
  const punishOpening = playerOpening.isRecovering || playerOpening.isLowGuard;
  const baseSpeed =
    archSpeed *
    slowMult *
    eng.mapPhysics.getEnemyMoveMult(e.id, e.isBoss) *
    (eng.arenaEnv?.getEnemyMoveSpeedMult(e.x, eng.isFighterGrounded(e), e.isBoss) ?? 1) *
    (eng.squadAi?.getEliteSpeedMult(e.id) ?? 1) *
    squadDir.flankBonusMult *
    (punishOpening ? 1.15 * smartProfile.punishAggressionMult * 0.96 : 1) *
    (isPveEnemy(e) ? PVE_BALANCE.moveSpeed : 1) *
    (tacticalDecision ? tacticalDecision.moveSpeedMult : 1);
  const enemyTornadoPull = eng.arenaEnv?.getTornadoPullForce(e.x, e.y, e.isBoss) ?? 0;
  if (Math.abs(enemyTornadoPull) > 1) e.vx += enemyTornadoPull * dt * 2.5;
  if (squadDir.guardBoost && e.blockCooldown <= 0 && e.guardHp > 25 && e.state === 'idle' && !e.currentAttack) {
    e.state = 'block';
    e.stateTime = 0;
    e.stateDuration = 0.65;
    e.vx *= 0.3;
    return;
  }
  const eliteSpecial = eng.squadAi?.tryTriggerEliteSpecial(e, aiTarget.x, dt);
  if (eliteSpecial && !e.pendingEnemyAttack && !e.currentAttack) {
    e.facing = aiTarget.x >= e.x ? 1 : -1;
    eng.vfx.spawnFloatingText(e.x, e.y - 120, eliteSpecial.label, eliteSpecial.color, 17);
    eng.queueEnemyTelegraph(e, ENEMY_ATTACKS.enemyShieldBash, eliteSpecial.kind, eliteSpecial.windupSec, 0);
    return;
  }
  const voidMode = eng.terrain.isVoidFloatingMode();
  const canWalkSafelyInDir = (fighter: Fighter, dir: 1 | -1): boolean => {
    if (!voidMode) return true;
    const ledge = eng.terrain.getLedgeProximity(String(fighter.id), fighter.x, fighter.y, dir);
    return !ledge.onElevatedSurface || ledge.distToEdge > 36;
  };

  // Smarter AI: evade active Earthquakes (jump!)
  if (!e.isBoss && eng.arenaEnv?.isQuakeWarning() && eng.isFighterGrounded(e) && e.aiJumpCooldown <= 0 && !e.currentAttack) {
    e.vy = JUMP_VELOCITY * 0.96;
    e.state = 'jump';
    e.stateTime = 0;
    e.aiJumpCooldown = 1.6;
    return;
  }

  // Escape visible terrain danger earlier as tactical intelligence rises.
  const danger = eng.terrain.hazards.find((hazard) => !hazard.triggered && hazard.kind !== 'updraft' &&
    Math.abs(hazard.x - e.x) < hazard.width + smartProfile.hazardForesightRadius);
  if (danger) {
    const direction = safeEvadeDirection(e.x, danger.x, eng.arena.arenaLeft, eng.arena.arenaRight,
      (dir) => canWalkSafelyInDir(e, dir));
    if (direction) {
      e.pendingEnemyAttack = null;
      e.telegraphTimer = 0;
      e.facing = direction;
      e.vx += (direction * baseSpeed * 1.2 - e.vx) * Math.min(1, dt * 14);
      e.state = 'run';
      return;
    }
  }

  // Boss Phase 2 Enrage (<50% HP) & Archetype Signature Specials (All 8 Enemies + All 5 Bosses)!
  if (e.isBoss && !e.phase2Announced && e.hp / e.maxHp <= 0.5) {
    e.phase2Announced = true;
    eng.vfx.spawnAuraRing(e.x, e.y - 48, e.palette.outline, 185);
    eng.vfx.spawnFloatingText(e.x, e.y - 126, 'PHASE 2 — CUỒNG NỘ!', 0xfef08a, 24);
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 18);
    sound.playUltimateCharge();
    eng.pushEvent('wave', `${e.name} — PHASE 2!`);
  }

  if (
    tryRunEnemySpecialBehavior({
      enemy: e,
      player: aiTarget,
      dt,
      wave: eng.wave,
      groundY: eng.arena.groundY,
      arenaLeft: eng.arena.arenaLeft,
      arenaRight: eng.arena.arenaRight,
      baseSpeed,
      hazards: eng.hazards,
      smartProfile,
      playerOpening,
      beginAttack: (fighter, spec) => eng.beginAttack(fighter, spec),
      queueTelegraphedAttack: (fighter, spec, kind, telegraphDuration, comboFollowup) =>
        eng.queueEnemyTelegraph(fighter, spec, kind, telegraphDuration, comboFollowup ?? 0),
      spawnBlinkBeam: (x1, y1, x2, y2, outer, core) =>
        eng.vfx.spawnBlinkBeam(x1, y1, x2, y2, outer, core),
      spawnFloatingText: (x, y, text, color, size) =>
        eng.vfx.spawnFloatingText(x, y, text, color, size),
      spawnAuraRing: (x, y, color, radius) => eng.vfx.spawnAuraRing(x, y, color, radius),
      canWalkInDir: (fighter, dir) => canWalkSafelyInDir(fighter, dir),
      resolveSafeBlinkPos: (bx, by) => {
        const dest = eng.terrain.clampSafeVoidPosition(bx, by);
        return eng.stoneStopsBlink(e, dest.x, dest.y) ? { x: e.x, y: e.y } : dest;
      },
    })
  ) {
    return;
  }

  // --- SMART BOT EVASION AI: Detect incoming lightning strikes & impenetrable shield, find escape route & flee! ---
  const urgentStrike = eng.stormStrikes.find(
    (st) => st.phase === 'telegraph' && Math.abs(st.x - e.x) < 118
  );
  if (urgentStrike) {
    e.pendingEnemyAttack = null;
    e.telegraphTimer = 0;
    let fleeDir: 1 | -1 = e.x >= urgentStrike.x ? 1 : -1;
    if (e.x < eng.arena.arenaLeft + 190) fleeDir = 1;
    else if (e.x > eng.arena.arenaRight - 190) fleeDir = -1;
    else if (eng.characterId === 'aether' && eng.aetherStormTimer > 0 && Math.abs(e.x + fleeDir * 140 - eng.player.x) < 130) {
      fleeDir = (fleeDir * -1) as 1 | -1;
    }
    if (!canWalkSafelyInDir(e, fleeDir)) {
      const opp = (fleeDir * -1) as 1 | -1;
      if (canWalkSafelyInDir(e, opp)) {
        fleeDir = opp;
      } else {
        e.vx *= 0.7;
        e.state = 'idle';
        return;
      }
    }

    const progress = urgentStrike.timer / Math.max(0.01, urgentStrike.telegraphDuration);
    if (progress > 0.42 && Math.abs(urgentStrike.x - e.x) < 76 && e.enemyDodgeCooldown <= 0) {
      const ledgeOk =
        !voidMode ||
        eng.terrain.getLedgeProximity(String(e.id), e.x, e.y, fleeDir).distToEdge >= 105;
      if (ledgeOk) {
        e.state = 'dodge';
        e.stateTime = 0;
        e.stateDuration = 0.26;
        e.invincibleTimer = 0.3;
        e.enemyDodgeCooldown = e.isBoss ? 1.8 : 2.2;
        e.facing = fleeDir;
        e.vx = fleeDir * 680 * slowMult;
        sound.playDash(true);
        eng.vfx.spawnDodgeArc(e.x, e.y, fleeDir, {
          outer: e.palette.slashOuter,
          mid: e.palette.slashMid,
          core: e.palette.slashCore,
        });
        eng.vfx.spawnFloatingText(e.x, e.y - 102 * e.scale, 'NÉ SÉT!', 0x7dd3fc, 17);
        return;
      }
    }

    // Sprint rapidly out of the danger rune circle!
    e.facing = fleeDir;
    e.vx += (fleeDir * baseSpeed * 1.28 - e.vx) * Math.min(1, dt * 14);
    e.state = 'run';
    return;
  }

  // While Aether's 7s Impenetrable Protective Dome is active, smart bots KNOW not to suicide into it and flee/kite!
  if (eng.characterId === 'aether' && eng.aetherStormTimer > 0) {
    const distToAether = Math.abs(eng.player.x - e.x);
    if (distToAether < 340) {
      let fleeDir: 1 | -1 = e.x >= eng.player.x ? 1 : -1;
      if (e.x < eng.arena.arenaLeft + 180) fleeDir = 1;
      else if (e.x > eng.arena.arenaRight - 180) fleeDir = -1;
      if (!canWalkSafelyInDir(e, fleeDir)) {
        e.vx *= 0.72;
        e.state = 'idle';
        return;
      }
      e.facing = fleeDir;
      e.vx += (fleeDir * baseSpeed * 1.18 - e.vx) * Math.min(1, dt * 11);
      e.state = 'run';
      return;
    }
    e.vx *= 0.88;
    e.state = 'idle';
    return;
  }

  const dx = aiTarget.x - e.x;
  const dist = Math.abs(dx);
  e.facing = dx >= 0 ? 1 : -1;

  if (
    aiTarget.currentAttack &&
    dist < 175 &&
    e.blockCooldown <= 0 &&
    e.guardHp > 20 &&
    aiTarget.facing === (aiTarget.x < e.x ? 1 : -1) &&
    battleRandom() < dt * 3.8 * PVE_BALANCE.reactionRate * smartProfile.reactionMult * e.enemyBlockChance
  ) {
    e.pendingEnemyAttack = null;
    e.telegraphTimer = 0;
    e.state = 'block';
    e.stateTime = 0;
    e.stateDuration = 0.56;
    e.vx *= 0.35;
    return;
  }

  if (
    aiTarget.currentAttack &&
    aiTarget.currentAttack.heavy &&
    dist < 185 &&
    e.enemyDodgeCooldown <= 0 &&
    battleRandom() < dt * 2.2 * PVE_BALANCE.reactionRate * smartProfile.reactionMult * e.enemyDodgeChance
  ) {
    eng.triggerEnemyDodge(e, aiTarget);
    return;
  }

  if (e.pendingEnemyAttack) {
    e.vx *= 0.85;
    if (e.pendingEnemyAttack.state === 'enemySniperCritShot' && e.telegraphTimer > 0.3) {
      e.sniperAimX = predictTargetXSmart(aiTarget.x, aiTarget.vx, eng.arena.arenaLeft, eng.arena.arenaRight, smartProfile);
      e.sniperAimY = aiTarget.y - 48;
      e.facing = aiTarget.x >= e.x ? 1 : -1;
    }
    if (e.telegraphTimer <= 0) {
      const atk = e.pendingEnemyAttack;
      e.pendingEnemyAttack = null;
      if (atk.state === 'enemyArmorBreakChop') {
        e.aiCooldown = Math.max(e.aiCooldown, 0.95);
      }
      eng.beginAttack(e, atk);
    }
    return;
  }

  e.aiCooldown -=
    (dt * (eng.isStageEnemy(e) ? PVE_BALANCE.stageRecoveryRate : 1) +
      (punishOpening ? dt * 0.35 * smartProfile.punishAggressionMult : 0)) *
    gearAttackSpeedMultiplier(e);
  e.aiStrafeTimer -= dt;
  if (e.aiStrafeTimer <= 0) {
    e.aiStrafeDir = battleRandom() < 0.5 ? 1 : -1;
    e.aiStrafeTimer = 0.6 + battleRandom() * 1.1;
  }

  const desiredRange = e.isBoss ? 115 : 88;
  const speed = baseSpeed;
  const dy = aiTarget.y - e.y; // negative => target ABOVE enemy; positive => target BELOW enemy
  const onGround = eng.isFighterGrounded(e);
  const onPlatform = eng.terrain.isStandingOnPlatform(e.x, e.y, e.dropThroughTimer, String(e.id));

  // --- PLATFORM-AWARE VERTICAL NAVIGATION (Enemies Jump Up, Ride Jump Pads & Drop Down Safely!) ---
  if (eng.terrain.enabled) {
    if (dy < -42) {
      // Player is on a higher platform -> seek nearby Jump Pad or leap up (only if target rock is reachable in voidMode!)
      if (onGround && e.aiJumpCooldown <= 0) {
        const pad = dy < -135 ? eng.terrain.findNearestJumpPad(e.x, 230) : null;
        if (pad && Math.abs(pad.x - e.x) > 26 && Math.abs(pad.x - e.x) < dist + 90) {
          const padDir: 1 | -1 = pad.x >= e.x ? 1 : -1;
          if (canWalkSafelyInDir(e, padDir)) {
            e.facing = padDir;
            e.vx += (padDir * speed * 1.15 - e.vx) * Math.min(1, dt * 11);
            e.state = 'run';
            return;
          }
        }
        if (dist < 390) {
          if (voidMode) {
            const jumpTarget = eng.terrain.findReachableVoidJumpTarget(
              String(e.id),
              e.x,
              e.y,
              e.facing
            );
            if (jumpTarget && jumpTarget.dy < -12) {
              eaiRt_launchWalkingEnemyVoidJump(eng, e, jumpTarget.targetX, jumpTarget.targetY, speed);
              return;
            }
          } else {
            const jumpBoost = e.isBoss ? 1.14 : e.archetype === 'assassin' ? 1.12 : 1.07;
            e.vy = JUMP_VELOCITY * jumpBoost;
            e.vx = e.facing * Math.max(Math.abs(e.vx), speed * 0.85);
            e.state = 'jump';
            e.stateTime = 0;
            e.aiJumpCooldown = e.isBoss ? 0.82 : 1.02;
            eng.vfx.spawnDust(e.x, e.y, 0, 5);
          }
        }
      }
    } else if (
      dy > 48 &&
      onPlatform &&
      e.aiJumpCooldown <= 0 &&
      dist < 360 &&
      eng.terrain.hasSurfaceBelow(e.x, e.y)
    ) {
      // Player is below AND there is a solid rock/floor underneath -> drop through cleanly!
      eng.terrain.clearFighterStanding(String(e.id));
      e.dropThroughTimer = 0.28;
      e.y += 6;
      e.vy = 145;
      e.state = 'fall';
      e.aiJumpCooldown = 0.72;
    }
  }

  const hasToken = tacticalDecision
    ? tacticalDecision.hasToken
    : hasEnemyAttackToken(e, eng.enemies, aiTarget.x);
  const effectiveRange = tacticalDecision
    ? tacticalDecision.mode === 'STALK'
      ? tacticalDecision.desiredSpacing
      : desiredRange
    : hasToken
    ? desiredRange
    : desiredRange + 95;

  let desiredVx: number;
  let desiredMoveState: 'run' | 'walk' | 'idle';
  let wantCrossGapToPlayer = false;

  // Smart Pincer Flanking / Escort Positioning for non-boss squads
  const meleePeers = !e.isBoss
    ? eng.enemies.filter((peer) => !peer.killed && peer.state !== 'death' && !peer.isBoss && !peer.isDummy)
    : [];
  const pincer = !e.isBoss && !tacticalDecision && smartProfile.flankDiscipline >= 0.25
    ? computePincerFlankTargetX(
        e.id,
        e.x,
        aiTarget.x,
        meleePeers,
        hasToken ? desiredRange : desiredRange + 85,
        eng.arena.arenaLeft,
        eng.arena.arenaRight,
        smartProfile
      )
    : null;

  if (tacticalDecision && tacticalDecision.mode === 'STALK') {
    if (dist > tacticalDecision.desiredSpacing + 28) {
      desiredVx = e.facing * baseSpeed;
      desiredMoveState = 'walk';
      wantCrossGapToPlayer = true;
    } else if (dist < tacticalDecision.desiredSpacing - 32) {
      desiredVx = -e.facing * baseSpeed * 0.75;
      desiredMoveState = 'walk';
    } else {
      desiredVx = tacticalDecision.strafeDir * baseSpeed * 0.62;
      desiredMoveState = 'walk';
    }
  } else if (squadDir.escortTargetX !== undefined && Math.abs(squadDir.escortTargetX - e.x) > 42 && !punishOpening) {
    const escortDir: 1 | -1 = squadDir.escortTargetX >= e.x ? 1 : -1;
    desiredVx = escortDir * speed * 0.92;
    desiredMoveState = 'walk';
    wantCrossGapToPlayer = escortDir === e.facing;
  } else if (pincer?.isPincerAssigned && Math.abs(pincer.targetX - e.x) > 42 && dist < 440) {
    const flankDir: 1 | -1 = pincer.targetX >= e.x ? 1 : -1;
    desiredVx = flankDir * speed * (hasToken ? 0.98 : 0.82);
    desiredMoveState = hasToken ? 'run' : 'walk';
    wantCrossGapToPlayer = flankDir === e.facing;
  } else if (dist > effectiveRange + 26) {
    desiredVx = e.facing * speed * (hasToken ? 1 : 0.78);
    desiredMoveState = hasToken ? (tacticalDecision ? 'walk' : 'run') : 'walk';
    wantCrossGapToPlayer = true;
  } else if (dist < effectiveRange - 35) {
    desiredVx = -e.facing * speed * 0.65;
    desiredMoveState = 'walk';
  } else {
    desiredVx = e.aiStrafeDir * (hasToken ? 85 : 108);
    desiredMoveState = Math.abs(desiredVx) > 25 ? 'walk' : 'idle';
  }

  // --- WALKING ENEMY LEDGE AWARENESS (Never steps off into void; only jumps if target rock is reachable!) ---
  if (voidMode && onPlatform && Math.abs(desiredVx) > 8) {
    const moveDir: 1 | -1 = desiredVx >= 0 ? 1 : -1;
    const ledge = eng.terrain.getLedgeProximity(String(e.id), e.x, e.y, moveDir);
    if (ledge.onElevatedSurface && ledge.distToEdge <= 38) {
      if (wantCrossGapToPlayer && moveDir === e.facing) {
        const jumpTarget =
          e.aiJumpCooldown <= 0
            ? eng.terrain.findReachableVoidJumpTarget(String(e.id), e.x, e.y, moveDir)
            : null;
        if (jumpTarget) {
          eaiRt_launchWalkingEnemyVoidJump(eng, e, jumpTarget.targetX, jumpTarget.targetY, speed);
          return;
        }
        // No reachable rock across the gap (or jump on cooldown) -> halt cleanly at the edge!
        e.vx *= Math.pow(0.65, dt * 60);
        if (Math.abs(e.vx) < 14) e.vx = 0;
        e.state = 'idle';
      } else {
        // Strafing or backing away near cliff edge -> flip strafe inward and halt instead of stepping off!
        e.aiStrafeDir = -moveDir;
        e.vx *= Math.pow(0.65, dt * 60);
        if (Math.abs(e.vx) < 14) e.vx = 0;
        e.state = 'idle';
      }
    } else {
      e.vx += (desiredVx - e.vx) * Math.min(1, dt * (onGround ? 10 : 7));
      if (onGround) e.state = desiredMoveState;
    }
  } else {
    e.vx += (desiredVx - e.vx) * Math.min(1, dt * (onGround ? 10 : 7));
    if (onGround) e.state = Math.abs(e.vx) > 25 ? desiredMoveState : 'idle';
  }

  if (
    hasToken &&
    dist <= desiredRange + 42 &&
    Math.abs(dy) <= 84 &&
    e.aiCooldown <= 0 &&
    eng.player.state !== 'death'
  ) {
    // Respect active player i-frame/dodge windows at higher smart levels instead of swinging blindly into air
    if (shouldHoldSwingIntoCounter(playerOpening, smartProfile, battleRandom())) {
      e.aiCooldown = 0.14;
      return;
    }
    const picked = selectEnemyMeleeAttack(e, playerOpening, smartProfile);
    eng.queueEnemyTelegraph(e, picked.spec, picked.telegraphKind, picked.telegraph, picked.comboFollowup);
    if (tacticalDecision && !e.isBoss) {
      eng.tacticalAi.releaseTokenAfterAttack(e.id);
    }
    const isBossP2 = e.isBoss && e.hp <= e.maxHp * 0.5;
    const baseCd = isBossP2 ? 0.26 : e.isBoss ? 0.36 : 0.46;
    e.aiCooldown = Math.max(0.18, baseCd / smartProfile.punishAggressionMult) + battleRandom() * 0.24;
    if (onGround) e.state = 'idle';
  }
}

export function eaiRt_launchWalkingEnemyVoidJump(eng: StickmanGameEngine, e: Fighter, targetX: number, targetY: number, baseSpeed: number) : void {

  const g = GRAVITY * eng.terrain.gravityMult;
  const dy = targetY - e.y; // negative = jumping UP
  const jumpPeakHeight = Math.max(76, Math.max(0, -dy) + 52);
  const vy = -Math.min(Math.abs(JUMP_VELOCITY) * 1.15, Math.sqrt(2 * g * jumpPeakHeight));
  const tUp = -vy / g;
  const dropDist = Math.max(12, jumpPeakHeight + dy);
  const tDown = Math.sqrt((2 * dropDist) / g);
  const flightTime = Math.max(0.36, Math.min(1.05, tUp + tDown));
  const dx = targetX - e.x;
  const rawVx = dx / flightTime;
  const maxVx = Math.max(360, baseSpeed * 1.42);
  const clampedVx = Math.max(-maxVx, Math.min(maxVx, rawVx));

  eng.terrain.clearFighterStanding(String(e.id));
  e.vx = clampedVx;
  e.vy = vy;
  e.facing = (dx >= 0 ? 1 : -1) as 1 | -1;
  e.state = 'jump';
  e.stateTime = 0;
  e.aiJumpCooldown = e.isBoss ? 0.85 : 1.08;
  eng.vfx.spawnDust(e.x, e.y, 0, 6);
}
