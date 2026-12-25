import { isLegendaryHeroId, stepLegendaryCast } from '../heroes/legendaryHeroes';
import { creditStatusKill } from './soloParty';
import { FROST_MARK_DECAY_SEC } from './newEnemyMechanics';
import type { StickmanGameEngine } from '../engine';
import { Fighter, ARENA_CENTER_X, GRAVITY, MIN_AIR_Y } from '../engineTypes';
import { isPveEnemy, PVE_BALANCE } from './pveBalance';
import { BOESHOKO_SHOCK_TICK, BOESHOKO_SHOCK_BASIC_DPS } from '../heroes/boeshoko';
import { segmentHitsHead } from './hurtboxes';
import { DENRAI_E } from '../heroes/denrai';
import { KENSEI_DOMAIN_RUN_SPEED } from '../heroes/kensei';
import { KOHANO_CONFIG } from '../heroes/kohano';
import { NATURAL_HAZARDS } from './naturalHazards';
import { battleRandom } from './duelRandom';
import { isFlyingArchetype } from './flyingEnemyAi';
import { MAP_PHYSICS_CONFIG } from './mapPhysics';
import { clampWideMapEntityX } from './wideMapCamera';
import { roninStroke, roninArcTime, roninMotion } from '../rig/roninPoses';
import { evaluateTargetPose, applyOrganicMotion, lerpPose, computeSkeleton } from '../rig';
import { applyAimIKToPose } from '../rig/ikSolver';
import { rotateKazetsuStormPose } from '../heroes/kazetsu';
import { oceanorTridentTip } from '../heroes/oceanor';
import { sound } from '../audio';
import { AttackSpec } from '../attacks';

export function phyRt_updateScarf(eng: StickmanGameEngine, f: Fighter, dt: number) : void {

  if (f.scarfNodes.length < 2) return;
  f.scarfNodes[0].x = f.joints.neck.x;
  f.scarfNodes[0].y = f.joints.neck.y + 2;

  const segLen = 9.5 * f.scale;
  const windX = -f.facing * (28 + Math.min(90, Math.abs(f.vx) * 0.25)) + Math.sin(eng.clock * 5.2) * 14;
  for (let i = 1; i < f.scarfNodes.length; i++) {
    const prev = f.scarfNodes[i - 1];
    const cur = f.scarfNodes[i];
    cur.x += windX * dt * 2.2;
    cur.y += (32 + Math.cos(eng.clock * 6.5 + i * 0.8) * 18) * dt * 1.4;

    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    if (dist > segLen) {
      cur.x = prev.x + (dx / dist) * segLen;
      cur.y = prev.y + (dy / dist) * segLen;
    }
  }
}

export function phyRt_updateFighter(eng: StickmanGameEngine, f: Fighter, dt: number, draw: boolean) : void {
  const isActivePlayer = f === eng.player;
  if (f.boeshokoCharge) f.boeshokoCharge = f.hp <= 0 ? 0 : Math.max(0, f.boeshokoCharge - dt);
  if (isActivePlayer && eng.mode === 'pvp_local' && f.hp <= 0) eng.startLocalPvpKnockout(f);
  const controlDt = isPveEnemy(f) ? dt / (1 - PVE_BALANCE.ccResistance) : dt;
  const showMovementVfx = eng.showFighterMovementVfx(f);
  // Sanitize against NaN/Infinity poisoning
  if (!Number.isFinite(f.x)) f.x = ARENA_CENTER_X;
  if (!Number.isFinite(f.y)) f.y = eng.arena.groundY;
  if (!Number.isFinite(f.vx)) f.vx = 0;
  if (!Number.isFinite(f.vy)) f.vy = 0;

  if (f.killed && f.state !== 'knockback' && f.state !== 'death') {
    f.state = 'death';
    f.stateTime = 0;
    f.currentAttack = null;
  }
  if (f.state === 'death') {
    if (!f.deathStyle) {
      const seed = f.isPlayer ? eng.wave + Math.round(eng.clock) : f.id;
      f.deathStyle = seed % 2 === 0 ? 'kneel_collapse' : 'classic';
    }
    if (f.deathStyle === 'kneel_collapse') {
      f.stateDuration = Math.max(f.stateDuration || 0, 0.88);
    }
  } else if (f.deathStyle) {
    f.deathStyle = undefined;
  }
  if (eng.isTakayoRobot(f)) eng.clearRobotDebuffs(f);
  if (eng.isEnemyHardControlImmune(f) && f.staggerTimer <= 0 && !eng.styleFinisher.finisher.active) {
    eng.clearFighterHardControl(f);
  }
  if ((f.combatResolveTimer ?? 0) > 0) {
    eng.clearFighterControl(f);
    f.combatResolveTimer = Math.max(0, f.combatResolveTimer! - dt);
  }
  if (f.legendaryCooldown) f.legendaryCooldown = Math.max(0, f.legendaryCooldown - dt);
  if (f.eclipsePinTimer) f.eclipsePinTimer = Math.max(0, f.eclipsePinTimer - dt);
  if (f.astralBlazeTimer) f.astralBlazeTimer = Math.max(0, f.astralBlazeTimer - dt);
  if ((f.combatResolveCooldown ?? 0) > 0) f.combatResolveCooldown = Math.max(0, f.combatResolveCooldown! - dt);
  f.animClock += dt;
  f.stateTime += ['hit', 'knockback', 'impaled', 'grabbed', 'thrown'].includes(f.state) ? controlDt : dt;
  if (isPveEnemy(f) && ['hit', 'knockback', 'thrown'].includes(f.state)) {
    f.vx *= Math.pow(1 - PVE_BALANCE.ccResistance, dt * 10);
  }
  f.invincibleTimer = Math.max(0, f.invincibleTimer - dt);
  if ((f.immortalTimer ?? 0) > 0) f.immortalTimer = Math.max(0, (f.immortalTimer ?? 0) - dt);
  f.flashTimer = Math.max(0, f.flashTimer - dt);
  f.telegraphTimer = Math.max(0, f.telegraphTimer - dt);
  f.enemyDodgeCooldown = Math.max(0, f.enemyDodgeCooldown - dt);
  f.blockCooldown = Math.max(0, f.blockCooldown - dt);
  f.slowTimer = Math.max(0, f.slowTimer - controlDt);
  f.attackSlowTimer = Math.max(0, (f.attackSlowTimer ?? 0) - controlDt);
  f.freezeTimer = Math.max(0, (f.freezeTimer ?? 0) - controlDt);
  f.freezeImmuneTimer = Math.max(0, (f.freezeImmuneTimer ?? 0) - dt);
  if ((f.frostStacks ?? 0) > 0) {
    f.frostStackDecayTimer = (f.frostStackDecayTimer ?? FROST_MARK_DECAY_SEC) - dt;
    if (f.frostStackDecayTimer <= 0) {
      f.frostStacks = Math.max(0, (f.frostStacks ?? 0) - 1);
      f.frostStackDecayTimer = f.frostStacks > 0 ? FROST_MARK_DECAY_SEC : 0;
    }
  }
  f.electrifiedTimer = Math.max(0, f.electrifiedTimer - dt);
  f.atkDebuffTimer = Math.max(0, f.atkDebuffTimer - dt);
  f.defDebuffTimer = Math.max(0, (f.defDebuffTimer ?? 0) - dt);
  f.physVulnTimer = Math.max(0, f.physVulnTimer - dt);
  f.combatWeakenTimer = Math.max(0, f.combatWeakenTimer - dt);
  eng.tickHeroControlDebuffs(f, controlDt);

  // Huyiyang Q Firework Burn DoT (sparks falling & scorching!)
  if (f.burnTimer > 0 && f.hp > 0 && f.state !== 'death') {
    f.burnTimer = Math.max(0, f.burnTimer - dt);
    f.burnTickAcc += dt;
    if (f.burnTickAcc >= 0.5) {
      f.burnTickAcc -= 0.5;
      if (!eng.isDenraiStealthed(f)) {
        if (f.isPlayer) eng.clearChindPetalsOnHit();
        const burnHit = eng.mitigateCombatResolveDamage(f, Math.max(3, Math.round(f.burnDps * 0.5)));
        f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - burnHit);
        f.flashTimer = Math.max(f.flashTimer, 0.06);
        eng.spawnDamageNumber(f.x, f.y - 84 * f.scale, burnHit, { kind: 'burn' });
        if (f.hp <= 0 && !f.isDummy && !f.isPlayer) {
          creditStatusKill(eng, f, f.burnOwner);
        }
      }
    }
  }

  // Boeshoko Electric Shock HP Drain DoT (cracks HP every 0.5s; Boss x0.7)
  if ((f.shockTimer ?? 0) > 0 && f.hp > 0 && f.state !== 'death') {
    f.shockTimer = Math.max(0, (f.shockTimer ?? 0) - dt);
    f.shockTickAcc = (f.shockTickAcc ?? 0) + dt;
    while (f.shockTickAcc >= BOESHOKO_SHOCK_TICK - 1e-8) {
      f.shockTickAcc -= BOESHOKO_SHOCK_TICK;
      if (!eng.isDenraiStealthed(f)) {
        if (f.isPlayer) eng.clearChindPetalsOnHit();
        const bossScale = f.isBoss ? 0.7 : 1;
        const rawShock = Math.max(
          2,
          Math.round((f.shockDps ?? BOESHOKO_SHOCK_BASIC_DPS) * BOESHOKO_SHOCK_TICK * bossScale)
        );
        const shockHit = eng.mitigateCombatResolveDamage(f, rawShock);
        f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - shockHit);
        f.flashTimer = Math.max(f.flashTimer, 0.05);
        eng.spawnDamageNumber(f.x, f.y - 86 * f.scale, shockHit, { kind: 'shock' });
        if (f.hp <= 0) {
          if (f.isPlayer && eng.mode === 'pvp_local') eng.pvpSync.notifyLocalPlayerKo();
          else if (!f.isDummy && !f.isPlayer) creditStatusKill(eng, f, 'boeshoko');
          break;
        }
      }
    }
    if ((f.shockTimer ?? 0) <= 0) {
      f.shockDps = 0;
      f.shockTickAcc = 0;
    }
  }

  const bleed = f.achikoBleed;
  if (bleed && f.hp > 0 && f.state !== 'death') {
    const bleedDt = Math.min(dt, bleed.remaining);
    bleed.remaining -= bleedDt;
    bleed.tick += bleedDt;
    if (bleed.tick >= 1 - 1e-8) {
      bleed.tick = Math.max(0, bleed.tick - 1);
      if (!eng.isDenraiStealthed(f)) {
        if (f.isPlayer) eng.clearChindPetalsOnHit();
        const damage = eng.mitigateCombatResolveDamage(f, Math.max(1, Math.round(bleed.dps)));
        f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - damage);
        eng.spawnDamageNumber(f.x, f.y - 82 * f.scale, damage, { kind: 'physical' });
        if (f.hp <= 0) {
          if (f.isPlayer && eng.mode === 'pvp_local') eng.pvpSync.notifyLocalPlayerKo();
          else if (!f.isPlayer) creditStatusKill(eng, f, 'achiko');
        }
      }
    }
    if (bleed.remaining <= 0) f.achikoBleed = undefined;
  }

  // Dynamic Giant Mecha Scale for Takayo Q (both Player & Duel AI!)
  if (isActivePlayer && eng.characterId === 'takayo') {
    const baseScale = eng.phase === 'lobby' ? 1.12 : 1.06;
    f.scale = baseScale * eng.takayo.robotScaleLerp;
    f.takayoRemoteRobot = eng.takayo.isRobotActive();
  } else if (!f.isPlayer && f.stance === 'takayo') {
    const targetS = eng.duelAi.isBuffActive('takayo') ? 1.48 : 1.06;
    f.scale += (targetS - f.scale) * Math.min(1, dt * 8);
  }

  if (f.staggerTimer > 0) {
    f.staggerTimer = Math.max(0, f.staggerTimer - dt);
    if (f.staggerTimer <= 0 && f.guardHp <= 0) {
      f.guardHp = Math.round(f.maxGuardHp * 0.65);
    }
  } else if (f.guardRegenDelay > 0) {
    f.guardRegenDelay = Math.max(0, f.guardRegenDelay - dt);
  } else if (f.state !== 'block' && f.guardHp < f.maxGuardHp) {
    f.guardHp = Math.min(f.maxGuardHp, f.guardHp + dt * (f.isBoss ? 18 : 22));
  }

  // Escalating Venom Poison DoT (5s: Sec 1=5%, Sec 2=6%, Sec 3=7%, Sec 4=8%, Sec 5=10% + heal reduction!)
  if (f.poisonTimer > 0 && f.hp > 0 && f.state !== 'death') {
    f.poisonTimer = Math.max(0, f.poisonTimer - dt);
    f.poisonTickAcc += dt;
    if (f.poisonTickAcc >= 1.0) {
      f.poisonTickAcc -= 1.0;
      f.poisonTickCount++;
      if (!eng.isDenraiStealthed(f)) {
        const pctTable = [0.1, 0.12, 0.14, 0.17, 0.2]; // Escalating Venom: 10% -> 20% over 5s!
        const pct = pctTable[Math.min(pctTable.length - 1, f.poisonTickCount - 1)];
        if (f.isPlayer) eng.clearChindPetalsOnHit();
        const rawPoison = eng.mitigateCombatResolveDamage(f, Math.min(140, Math.max(8, Math.round(f.maxHp * pct))));
        f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - rawPoison);
        eng.spawnDamageNumber(f.x, f.y - 88 * f.scale, rawPoison, { kind: 'poison' });
        if (f.hp <= 0 && !f.isDummy && !f.isPlayer) {
          creditStatusKill(eng, f, f.poisonOwner);
        }
      }
    }
  }
  if (f.isPlayer && eng.mode === 'pvp_local' && f.hp <= 0) eng.startLocalPvpKnockout(f);

  if (f.dropThroughTimer > 0) {
    f.dropThroughTimer = Math.max(0, f.dropThroughTimer - dt);
  }
  if (f.aiJumpCooldown > 0) {
    f.aiJumpCooldown = Math.max(0, f.aiJumpCooldown - dt);
  }

  const activeDropTimer = isActivePlayer ? eng.playerDropThroughTimer : f.dropThroughTimer;
  const fighterIdStr = String(f.id);
  const voidMode = eng.terrain.isVoidFloatingMode();

  // Carry fighter smoothly with Moving Platforms or Drifting Void Rocks before physics evaluation
  if (f.vy >= 0 && f.state !== 'death' && f.state !== 'grabbed') {
    const carry = eng.terrain.getPlatformCarryDelta(f.x, f.y, activeDropTimer, fighterIdStr);
    if (carry) {
      f.x += carry.dx;
      f.y = carry.snapY;
    }
  }

  let onPlatform = eng.terrain.isStandingOnPlatform(f.x, f.y, activeDropTimer, fighterIdStr);
  const floorY = eng.aodawaFloorY(f.x);
  let onGround = (!voidMode && f.y >= floorY - 0.5 && f.vy >= 0) || onPlatform;
  if (f === eng.player && isLegendaryHeroId(f.stance)) stepLegendaryCast(eng, f, onGround, dt);
  if (!voidMode && f.y > floorY && f.vy >= 0) f.y = floorY;

  // Player Coyote Time & Jump Buffer (all maps!)
  if (isActivePlayer && eng.phase === 'playing') {
    if (onGround && f.vy >= 0) {
      eng.playerCoyoteTimer = 0.12;
    } else {
      eng.playerCoyoteTimer = Math.max(0, eng.playerCoyoteTimer - dt);
    }
    if (eng.playerJumpBufferTimer > 0) {
      eng.playerJumpBufferTimer = Math.max(0, eng.playerJumpBufferTimer - dt);
      if (
        (onGround || (eng.playerCoyoteTimer > 0 && f.vy >= -60)) &&
        !eng.isPlayerActionLocked(f) &&
        !f.currentAttack &&
        !(eng.characterId === 'aether' && eng.aetherStormTimer > 0)
      ) {
        eng.performPlayerJump();
        onPlatform = false;
        onGround = false;
      }
    }
  }

  if (f.state === 'grabbed') {
    // Held cleanly overhead by ChinD until release frame!
    f.x = eng.player.x + eng.player.facing * 14;
    f.y = eng.player.y - 84;
    f.vx = 0;
    f.vy = 0;
  } else if (f.state === 'thrown') {
    // Domino Pile-Up collision with OTHER enemies!
    for (const other of eng.enemies) {
      if (other.id === f.id || other.state === 'death' || f.thrownHitIds.has(other.id)) continue;
      if (other.invincibleTimer > 0) continue;
      const from = { x: f.x, y: f.y - 47 * f.scale };
      const to = { x: from.x + f.vx * dt, y: from.y + f.vy * dt };
      if ((Math.abs(other.x - f.x) < 68 && Math.abs(other.y - f.y) < 88) ||
          segmentHitsHead(eng.fighterHead(other), from, to, 38 * f.scale)) {
        f.thrownHitIds.add(other.id);
        if (other.isBoss) {
          other.bossControlSlowTimer = Math.max(other.bossControlSlowTimer ?? 0, 1.9);
        } else if (!eng.isFighterControlImmune(other) && !eng.isEnemyHardControlImmune(other)) {
          other.currentAttack = null;
          other.pendingEnemyAttack = null;
          other.state = 'stunned';
          other.stateTime = 0;
          other.stunTimer = 1.9 * eng.getEffectiveDurationMult();
          other.vx = f.vx * 0.35;
        }
        // Stack thrown enemy near collided enemy so ChinD E pierces BOTH in a line!
        f.vx *= 0.35;
        eng.applyDirectDamage(eng.player, other, Math.round(28 * eng.getEffectiveDamageMult()), true, true);
        eng.vfx.spawnFloatingText(other.x, other.y - 120, 'NGÃ DỒN! (STUN)', 0xfef08a, 21);
        eng.pushEvent('chind', 'NGÃ DỒN — BẬT E XÍCH LỬA XUYÊN CẢ ĐÁM!');
      }
    }
    if (onGround && f.vy >= 0 && f.stateTime > 0.16) {
      eng.vfx.spawnDust(f.x, eng.arena.groundY, 0, 12);
      f.state = 'stunned';
      f.stateTime = 0;
      f.stunTimer = 1.6 * eng.getEffectiveDurationMult();
    }
  } else if (f.state === 'impaled') {
    f.impaleTimer -= controlDt;
    f.vx *= Math.pow(0.84, dt * 60);
    if (f.impaleTimer <= 0) {
      f.state = f.hp <= 0 ? 'death' : onGround ? 'stunned' : 'knockback';
      f.stunTimer = 0.65;
      f.stateTime = 0;
    }
  } else if (f.state === 'stunned') {
    f.stunTimer -= controlDt;
    f.vx *= Math.pow((f.freezeTimer ?? 0) > 0 ? 0.72 : 0.82, dt * 60);
    if (f.stunTimer <= 0) {
      f.freezeTimer = 0;
      f.state = onGround ? 'idle' : 'fall';
    }
  } else if (
    isActivePlayer &&
    eng.phase === 'playing' &&
    !eng.isPlayerActionLocked(f) &&
    !f.currentAttack &&
    f.state !== 'kazetsuStormSlash' &&
    f.state !== 'dodge'
  ) {
    const move = eng.getMoveInput();
    if (eng.entryPortal?.isWalkLocked()) {
      if (move !== 0 && eng.entryPortal.canCancelWalk()) {
        eng.entryPortal.cancelWalk();
      } else {
        f.facing = 1;
        const walkStep = Math.max(0, eng.entryPortal.landingX - f.x);
        if (walkStep > 8) {
          f.vx = 185;
          if (onGround) f.state = 'run';
        } else {
          f.vx = 0;
          if (onGround) f.state = 'idle';
        }
      }
    }
    if (!eng.entryPortal?.isWalkLocked() && move !== 0) {
      f.facing = move;
      // Alkone Q Blood Rage reduces movement speed by 15%; Kazetsu >=50 Wind boosts +8%; Ronin Song Kiếm Ý +15% (3s); TFuneon Fortify/SMG!
      const rageSlow = eng.characterId === 'alkone' && eng.alkoneBloodRageTimer > 0 ? 0.85 : 1.0;
      const windBoost = eng.characterId === 'kazetsu' ? eng.kazetsu.getMoveSpeedMult() : 1.0;
      const takayoMove = eng.characterId === 'takayo' ? eng.takayo.getMoveSpeedMult() : 1.0;
      const zhimingMove = eng.characterId === 'zhiming' ? eng.zhiming.getMoveSpeedMult() : 1.0;
      const roninSpeedBoost = eng.characterId === 'ronin' && eng.roninSpeedBoostTimer > 0 ? 1.15 : 1.0;
      const tfuneonMove = eng.characterId === 'tfuneon' ? eng.tfuneon.getMoveSpeedMult() : 1.0;
      const huyiyangMove = eng.characterId === 'huyiyang' ? eng.huyiyang.getMoveSpeedMult() : 1.0;
      const denraiMove = eng.isDenraiStealthed(f) ? DENRAI_E.moveMultiplier : 1;
      const juraenMove = eng.characterId === 'juraen' ? eng.juraen.getMoveSpeedMult() : 1;
      const kenseiMove = eng.characterId === 'kensei' && eng.kensei.isDomainActive() ? KENSEI_DOMAIN_RUN_SPEED : 1;
      const kohanoMove = eng.characterId === 'kohano' && eng.kohano.ultTimer > 0 ? 1 + KOHANO_CONFIG.qMoveSpeedBonus : 1;
      const enaderMove = eng.characterId === 'enader' ? eng.enader.getMoveSpeedMult(eng.stats.heroLevel) : 1;
      const msCapeMove = eng.characterId === 'mscapetank' ? eng.mscapetank.getMoveSpeedMult() : 1;
      const teamSupportMove =
        1 +
        (eng.teamSupportBuffs.hasteTimer > 0 ? eng.teamSupportBuffs.hasteMoveSpeedPct : 0) +
        (eng.teamSupportBuffs.pileraAuraTimer > 0 ? eng.teamSupportBuffs.pileraAuraMovePct : 0);
      const speed =
        (onGround ? eng.stats.moveSpeed : eng.stats.moveSpeed * 0.92) *
        rageSlow *
        windBoost *
        takayoMove *
        zhimingMove *
        roninSpeedBoost *
        tfuneonMove *
        huyiyangMove * denraiMove * juraenMove * kenseiMove * kohanoMove * enaderMove * msCapeMove * teamSupportMove * eng.controlMoveMultiplier(f) *
        eng.mapPhysics.getPlayerMoveMult() *
        (eng.arenaEnv?.getPlayerMoveSpeedMult(f.x, onGround) ?? 1) *
        (eng.terrain.natural.active('headwind') ? NATURAL_HAZARDS.moveMultiplier : 1);
      const groundAccel = onGround ? eng.mapPhysics.getGroundAccelRate() : 10;
      const extForce =
        eng.mapPhysics.getExternalHorizontalForce(f.x, onGround) +
        (eng.arenaEnv?.getTornadoPullForce(f.x, f.y, false) ?? 0);
      f.vx += (move * speed + extForce - f.vx) * Math.min(1, dt * groundAccel);
      // Denrai Backstep Focus: Stepping back away from nearest enemy (>= 0.22s) activates 11s +30% Vision & Shield-Piercing Shots!
      if (eng.characterId === 'denrai') {
        const nearest = eng.findNearestEnemy(f.x);
        if (nearest && (nearest.x - f.x) * move < 0) {
          eng.denraiRetreatAcc += dt;
          if (eng.denraiRetreatAcc >= 0.22) {
            eng.denraiRetreatAcc = 0;
            eng.activateDenraiBackstepFocus();
          }
        } else {
          eng.denraiRetreatAcc = Math.max(0, eng.denraiRetreatAcc - dt * 2);
        }
      }
      const isLegAnim =
        isLegendaryHeroId(f.stance) && f.aiAnimTimer > 0;
      if (isLegAnim) {
        f.aiAnimTimer = Math.max(0, f.aiAnimTimer - dt);
        if (f.aiAnimTimer <= 0 && onGround) f.state = 'run';
      } else if (onGround) {
        f.state = 'run';
        if (showMovementVfx && battleRandom() < dt * 8) {
          eng.vfx.spawnDust(f.x - f.facing * 12, f.y, -f.facing, 1);
        }
      }
    } else if (!eng.entryPortal?.isWalkLocked()) {
      const idleDamp = onGround ? eng.mapPhysics.getGroundFrictionDamping() : 0.92;
      f.vx *= Math.pow(idleDamp, dt * 60);
      const extForce = eng.mapPhysics.getExternalHorizontalForce(f.x, onGround);
      if (Math.abs(extForce) > 0.1) f.vx += extForce * dt * 2.5;
      if (Math.abs(f.vx) < 8 && Math.abs(extForce) < 0.1) f.vx = 0;
      const isLegAnim =
        isLegendaryHeroId(f.stance) && f.aiAnimTimer > 0;
      if (isLegAnim) {
        f.aiAnimTimer = Math.max(0, f.aiAnimTimer - dt);
        if (f.aiAnimTimer <= 0 && onGround) f.state = 'idle';
      } else if (onGround) {
        f.state = 'idle';
      }
    }
    // AETHER Q STORM FLIGHT: Hold W (Up) / S (Down) to fly freely in mid-air until the 7s storm ends!
    if (eng.characterId === 'aether' && eng.aetherStormTimer > 0) {
      const up = eng.keys.has('KeyW') || eng.keys.has('ArrowUp') || eng.virtualMoveY < 0;
      const down = eng.keys.has('KeyS') || eng.keys.has('ArrowDown') || eng.virtualMoveY > 0;
      const vertInput = (down ? 1 : 0) - (up ? 1 : 0);
      if (vertInput !== 0) {
        f.vy += (vertInput * 340 - f.vy) * Math.min(1, dt * 12);
      } else {
        // Gentle hovering float in mid-air!
        const floatTargetY = Math.min(eng.arena.groundY - 40, f.y);
        f.vy += ((floatTargetY - f.y) * 2 - f.vy) * Math.min(1, dt * 10);
      }
    }
  } else if (f.state === 'dodge') {
    f.vx *= Math.pow(0.92, dt * 60);
    f.afterimageTimer += dt;
    if (f.afterimageTimer >= 0.036) {
      f.afterimageTimer = 0;
      if (showMovementVfx) eng.vfx.spawnAfterimage(f.joints, f.isPlayer ? f.palette.outline : f.palette.slashMid, f.scale);
    }
    if (f.stateTime >= f.stateDuration) {
      if (f.isPlayer && eng.characterId === 'ronin' && !eng.getMoveInput()) {
        const near = eng.findNearestEnemy(f.x);
        if (near && Math.abs(near.x - f.x) < 260) f.facing = near.x >= f.x ? 1 : -1;
      }
      f.state = onGround ? 'idle' : 'fall';
      f.landSquash = Math.max(f.landSquash, 0.28);
    }
  } else if (f.state === 'block') {
    f.vx *= Math.pow(0.82, dt * 60);
    if (f.stateTime >= f.stateDuration) {
      f.state = onGround ? 'idle' : 'fall';
    }
  } else if (f.currentAttack) {
    eng.updateAttackState(f, dt);
    // Anti-softlock safety watchdog: prevent ANY skill from ever freezing a fighter on platforms
    if (f.currentAttack) {
      const st = f.currentAttack.state;
      const isManualHoldState =
        st === 'chindAimE' ||
        st === 'aetherBeamE' ||
        st === 'tfuneonSmgSprayQ' ||
        st === 'tfuneonFortifyE' ||
        (f.isPlayer && eng.characterId === 'ronin' && (eng.roninAimingQTimer > 0 || eng.roninQPostFireTimer > 0)) ||
        (f.isPlayer && eng.characterId === 'juraen' && eng.juraen.isBusy()) ||
        (f.isPlayer && eng.characterId === 'mujinkafu' && eng.mujinkafu.drawingQ) ||
        (f.isPlayer && eng.characterId === 'zhiming' && eng.zhiming.drawingQ);
      if (!isManualHoldState && f.stateTime > Math.max(f.stateDuration + 1.25, 4.5)) {
        eng.stopEndedAttackAudio(f, f.currentAttack);
        f.currentAttack = null;
        f.bufferedAttack = false;
        f.state = eng.isFighterGrounded(f) ? 'idle' : 'fall';
      }
    }
  } else if (f.aiAnimTimer > 0) {
    f.aiAnimTimer = Math.max(0, f.aiAnimTimer - dt);
    f.vx *= Math.pow(0.9, dt * 60);
    if (f.aiAnimTimer <= 0) {
      f.state = onGround ? 'idle' : 'fall';
    }
  } else if (f.state === 'hit') {
    f.vx *= Math.pow(0.84, dt * 60);
    if (f.stateTime >= f.stateDuration) {
      f.consecutiveHitsTaken = 0;
      f.state = onGround ? 'idle' : 'fall';
    }
  } else if (f.state === 'knockback') {
    f.vx *= Math.pow(eng.mapPhysics.getKnockbackDamping(), dt * 60);
    if ((onGround && f.vy >= 0 && f.stateTime > 0.18) || ((f.hp <= 0 || f.killed) && f.stateTime > 0.65)) {
      eng.vfx.spawnDust(f.x, f.y, 0, 10);
      f.consecutiveHitsTaken = 0;
      if (f.hp <= 0 || f.killed) {
        f.state = 'death';
        f.stateTime = 0;
        f.stateDuration = 0.55;
      } else {
        f.state = 'getup';
        f.stateTime = 0;
        f.stateDuration = f.aodawaLaunched ? 0.55 : 0.45;
        f.invincibleTimer = 0.38;
      }
      f.aodawaLaunched = false;
    }
  } else if (f.state === 'getup') {
    f.vx *= Math.pow(0.8, dt * 60);
    if (f.stateTime >= f.stateDuration) {
      f.state = 'idle';
    }
  } else if (f.state === 'death') {
    f.vx *= Math.pow(0.84, dt * 60);
  }

  const pvpEnemyMeteor =
    isActivePlayer &&
    eng.mode === 'pvp_local' &&
    !f.killed &&
    f.hp > 0 &&
    f.state !== 'death' &&
    f.state !== 'dodge' &&
    f.state !== 'dash' &&
    f.state !== 'kohanoBlinkF' &&
    f.state !== 'kohanoEscapeR' &&
    f.state !== 'nagozaeSkillE' &&
    f.invincibleTimer <= 0 &&
    !eng.isFighterControlImmune(f) &&
    !eng.isPlayerTimeFrozen() &&
    eng.duelPartner?.characterId === 'takiiro'
      ? eng.duelPartner.takiiro.meteorQ
      : null;
  const inPvpTakiiroZeroG = Boolean(
    pvpEnemyMeteor && !pvpEnemyMeteor.impacted && Math.abs(f.x - pvpEnemyMeteor.zoneX) <= pvpEnemyMeteor.zoneRadius
  );
  if (inPvpTakiiroZeroG && pvpEnemyMeteor) {
    const targetLiftY = pvpEnemyMeteor.zoneY - 82;
    if (f.y > targetLiftY) {
      f.y = Math.max(targetLiftY, f.y - 165 * dt);
    }
    f.vy = Math.min(f.vy, 0);
    f.vx *= Math.pow(0.84, dt * 60);
    f.slowTimer = Math.max(f.slowTimer, 0.35);
  }

  // Gravity (suspended for active flying enemies unless stunned/knocked back/dead!)
  let gravMult = 1;
  const isActiveFlyingEnemy =
    !f.isPlayer &&
    isFlyingArchetype(f.archetype) &&
    !f.killed &&
    f.hp > 0 &&
    f.state !== 'stunned' &&
    f.state !== 'knockback' &&
    f.state !== 'death';
  if (
    !f.killed &&
    f.hp > 0 &&
    ((f.state === 'aodawaSkillE' && f.aodawaLeap) ||
      f.state === 'grabbed' ||
      (f.state === 'impaled' && f.impaleTimer > 0) ||
      f.state === 'kazetsuStormSlash' ||
      isActiveFlyingEnemy ||
      inPvpTakiiroZeroG ||
      (f.isPlayer && eng.characterId === 'aether' && eng.aetherStormTimer > 0) ||
      (f.isPlayer && eng.characterId === 'ruanguang' && f.ruanguangFState === 'leap') ||
      (!f.isPlayer && f.archetype === 'duelist' && eng.duelAi.isAiGravitySuspended()) ||
      (!f.isPlayer && eng.characterId === 'kazetsu' && eng.kazetsu.isEnemyTrappedInStorm(f.id)))
  ) {
    gravMult = 0;
  } else if (f.currentAttack?.airHang && f.stateTime < f.stateDuration * 0.58) {
    gravMult = 0.24;
  } else if (f.state === 'airSkillE' && f.stateTime < f.stateDuration * 0.36) {
    gravMult = 0.12;
  } else if (f.state === 'denraiHighNoon') {
    // Farther low-hang back-leap so Denrai sails back firing 12 dual-gun shots then backflips cleanly!
    gravMult = 0.34;
  } else if (f.state === 'skillQ' || f.state === 'airSkillQ') {
    if (f.isPlayer && eng.characterId === 'ronin') {
      if (eng.roninAimingQTimer > 0 || eng.roninQPostFireTimer > 0) gravMult = 0;
      else gravMult = 1.65;
    } else {
      const normQ = f.stateTime / Math.max(0.01, f.stateDuration);
      if (normQ < 0.68) gravMult = 0;
      else gravMult = 1.6;
    }
  }

  // Walking enemy lunge/dodge ledge brake on Void Floating Rocks so melee lunges don't carry them off cliffs
  if (
    voidMode &&
    !f.isPlayer &&
    !isFlyingArchetype(f.archetype) &&
    onPlatform &&
    f.vy >= 0 &&
    f.state !== 'knockback' &&
    f.state !== 'thrown' &&
    f.state !== 'death' &&
    Math.abs(f.vx) > 25
  ) {
    const moveDir: 1 | -1 = f.vx >= 0 ? 1 : -1;
    const ledge = eng.terrain.getLedgeProximity(fighterIdStr, f.x, f.y, moveDir);
    if (ledge.onElevatedSurface && ledge.distToEdge <= 20) {
      f.vx = 0;
    }
  }

  const prevY = f.y;
  f.vy += GRAVITY * gravMult * eng.terrain.gravityMult * eng.mapPhysics.getGravityMult() * dt;
  const nextX = f.x + f.vx * dt;
  f.x = eng.limitAodawaMovement(f.x, nextX, Math.min(f.y, f.y + f.vy * dt));
  if (f.x !== nextX) f.vx = 0;
  f.y += f.vy * dt;
  const landingY = eng.aodawaFloorY(f.x);

  if (f.y < MIN_AIR_Y) {
    f.y = MIN_AIR_Y;
    f.vy = Math.max(0, f.vy);
  }

  if (f.landSquash > 0) {
    f.landSquash = Math.max(0, f.landSquash - dt * 5.8);
  }

  // Follow sloped void rocks smoothly when running uphill/downhill (zero jitter!)
  const slopeFollowY =
    voidMode && onPlatform && f.vy >= 0 && activeDropTimer <= 0 && f.state !== 'death'
      ? eng.terrain.followSlopeAfterMove(fighterIdStr, f.x, f.vy, activeDropTimer)
      : null;

  if (slopeFollowY !== null) {
    f.y = slopeFollowY;
    f.vy = 0;
    f.airComboUsed = false;
    f.airSkillUsed = false;
    if (f.state === 'jump' || f.state === 'fall') {
      f.state = Math.abs(f.vx) > 35 ? 'run' : 'idle';
    }
  } else {
    // One-way elevated platform / sloped floating rock landing (with full plunge, Ronin Q & Takayo Quake support!)
    const platLandY = eng.terrain.resolvePlatformLanding(
      prevY,
      f.y,
      f.x,
      f.vy,
      activeDropTimer,
      fighterIdStr,
      onGround
    );
    if (platLandY !== null && f.state !== 'death') {
      f.y = platLandY;
      if (!onGround) {
        f.landSquash = Math.min(0.95, Math.max(0.24, Math.abs(f.vy) / 600));
        if (f.currentAttack && !f.plungeImpacted && f.currentAttack.plungeSpeed) {
          phyRt_triggerAerialLandingImpact(eng, f, f.currentAttack);
        } else if ((f.state === 'skillQ' || f.state === 'airSkillQ') && !isLegendaryHeroId(f.stance) && !f.roninSlamTriggered) {
          eng.triggerRoninQLandingStun(f);
        } else if (f.isPlayer && eng.characterId === 'takayo' && eng.takayo.isRobotActive() && f.vy > 180) {
          phyRt_triggerTakayoRobotLandingQuake(eng, f, platLandY);
        } else if (f.vy > 180 && showMovementVfx) {
          eng.vfx.spawnDust(f.x, platLandY, 0, 5);
        }
      }
      f.vy = 0;
      f.airComboUsed = false;
      f.airSkillUsed = false;
      const hitBamboo = eng.terrain.platforms.some(
        (p) => p.elasticBounce && Math.abs(p.y - platLandY) <= 4 && f.x >= p.x - 10 && f.x <= p.x + p.width + 10
      );
      if (hitBamboo && activeDropTimer <= 0 && !onGround) {
        f.vy = MAP_PHYSICS_CONFIG.elasticBambooBounceVy;
        f.state = 'jump';
        if (showMovementVfx) eng.vfx.spawnAuraRing(f.x, platLandY, 0x86efac, 64);
      } else if (f.state === 'jump' || f.state === 'fall') {
        f.state = Math.abs(f.vx) > 35 ? 'run' : 'idle';
      }
    } else if (!voidMode && f.y >= landingY && (f.vy >= 0 || landingY === eng.arena.groundY)) {
      f.y = landingY;
      if (!onGround) {
        f.landSquash = Math.min(1, Math.max(0.28, Math.abs(f.vy) / 560));
        if (f.currentAttack && !f.plungeImpacted && f.currentAttack.plungeSpeed) {
          phyRt_triggerAerialLandingImpact(eng, f, f.currentAttack);
        } else if ((f.state === 'skillQ' || f.state === 'airSkillQ') && !isLegendaryHeroId(f.stance) && !f.roninSlamTriggered) {
          eng.triggerRoninQLandingStun(f);
        } else if (f.isPlayer && eng.characterId === 'takayo' && eng.takayo.isRobotActive() && f.vy > 180) {
          phyRt_triggerTakayoRobotLandingQuake(eng, f, landingY);
        } else if (f.vy > 220 && showMovementVfx) {
          eng.vfx.spawnDust(f.x, landingY, 0, 6);
        }
      }
      f.vy = 0;
      f.airComboUsed = false;
      f.airSkillUsed = false;
      if (f.state === 'jump' || f.state === 'fall') {
        f.state = Math.abs(f.vx) > 35 ? 'run' : 'idle';
      }
    } else if (
      !voidMode &&
      onGround &&
      !onPlatform &&
      !inPvpTakiiroZeroG &&
      f.vy >= 0 &&
      f.state !== 'jump' &&
      f.state !== 'death' &&
      Math.abs(landingY - f.y) <= 22
    ) {
      // Smoothly hug downhill/uphill uneven terrain contours with zero air-hop
      f.y = landingY;
      f.vy = 0;
    } else if (
      !f.currentAttack &&
      f.aiAnimTimer <= 0 &&
      !(f.isPlayer && isLegendaryHeroId(f.stance) && (f.aiAnimTimer > 0 || f.state === 'skillE' || f.state === 'skillQ')) &&
      f.state !== 'dodge' &&
      f.state !== 'block' &&
      f.state !== 'stunned' &&
      f.state !== 'impaled' &&
      f.state !== 'grabbed' &&
      f.state !== 'thrown' &&
      f.state !== 'hit' &&
      f.state !== 'knockback' &&
      f.state !== 'kazetsuStormSlash' &&
      f.state !== 'death'
    ) {
      f.state = f.vy < 0 ? 'jump' : 'fall';
    }
  }

  // Void Abyss Fall Check (Tháp Hư Không — no flat floor!)
  if (voidMode && eng.phase === 'playing' && f.y >= eng.terrain.voidRocks.fallDeathY) {
    eng.handleVoidAbyssFall(f);
  }

  f.x = eng.activeExpansionMap
    ? clampWideMapEntityX(f.x, eng.activeExpansionMap.worldWidth)
    : Math.max(eng.arena.arenaLeft + 44, Math.min(eng.arena.arenaRight - 44, f.x));
  if (eng.campaignJourney?.active) {
    const boundedX = eng.campaignJourney.constrainX(f.x);
    if (boundedX !== f.x) f.vx = 0;
    f.x = boundedX;
  }

  const chindSwordDrawn = f.isPlayer
    ? f.stance === 'chind' && eng.sakuraPetals.length > 0
    : f.stance === 'chind' && eng.duelAi.chindSwordMode;
  const isJuraenCannon =
    f.stance === 'juraen' && (f.isPlayer ? eng.juraen.form === 'cannon' : eng.duelAi.juraenForm === 'cannon');
  const huyiyangChargingPose =
    f.isPlayer &&
    eng.characterId === 'huyiyang' &&
    eng.huyiyang.chargeStanceActive &&
    f.hp > 0 &&
    !f.currentAttack &&
    f.state !== 'dodge' &&
    f.state !== 'hit' &&
    f.state !== 'knockback' &&
    f.state !== 'stunned';

  const moutteKit = f.isPlayer ? eng.moutte : eng.duelMoutte;
  const mouttePose = f.hp > 0 ? eng.mouttePoseOverride(f, moutteKit.aiming, moutteKit.releaseProgress) : null;
  const renderState = mouttePose?.state ?? (huyiyangChargingPose ? 'huyiyangChargeQ' : f.state);
  const ronin = f.isPlayer && f.stance === 'ronin';
  const progress = f.stateDuration > 0 ? Math.min(1, f.stateTime / f.stateDuration) : 0;
  const poseTime = ronin && f.currentAttack && roninStroke(renderState)
    ? roninArcTime(f.currentAttack, progress) * f.stateDuration : f.stateTime;
  const isMsCapetankTank =
    f.stance === 'mscapetank' &&
    (f.isPlayer
      ? eng.mscapetank.isTankModeActive()
      : (eng.liveAlly?.fighter === f && eng.liveAlly.tankModeTimer > 0) ||
        (eng.opponentLiveAlly?.fighter === f && eng.opponentLiveAlly.tankModeTimer > 0));
  let rawTargetPose = evaluateTargetPose(
    renderState,
    mouttePose?.time ?? poseTime,
    mouttePose ? 1 : f.stateDuration,
    f.animClock,
    f.vy,
    f.stance,
    chindSwordDrawn,
    isJuraenCannon || isMsCapetankTank,
    !f.isPlayer && !f.isDummy ? f.archetype : undefined,
    f.dodgeDir,
    f.dodgeStyle,
    f.deathStyle,
    f.mutantForm,
    f.legendaryComboStep ?? 0,
    f.ruanguangFState ?? null
  );
  if (ronin) {
    rawTargetPose = roninMotion(rawTargetPose, renderState, progress, f.currentAttack,
      eng.roninEntry, f.landSquash, eng.combatFeel.counterCritTimer > 0);
  }
  eng.aimTakayoRocketPose(f, rawTargetPose, f.takayoRocketAngle);
  // Blend subtle walking leg stride while Huyiyang moves slowly in Q charge stance
  if (huyiyangChargingPose && Math.abs(f.vx) > 22 && onGround) {
    const walkStride = Math.sin(f.animClock * 9.5);
    rawTargetPose = {
      ...rawTargetPose,
      upperLegL: rawTargetPose.upperLegL + walkStride * 0.32,
      lowerLegL: rawTargetPose.lowerLegL - Math.max(0, -walkStride) * 0.25,
      upperLegR: rawTargetPose.upperLegR - walkStride * 0.32,
      lowerLegR: rawTargetPose.lowerLegR - Math.max(0, walkStride) * 0.25,
    };
  }
  // Keep Onu-Katome & Mogolle legs gliding/striding cleanly when moving & shooting!
  if (
    isLegendaryHeroId(f.stance) &&
    (f.stance === 'onukatome' || f.stance === 'mogolle') &&
    f.aiAnimTimer > 0 &&
    Math.abs(f.vx) > 25 &&
    onGround
  ) {
    const stride = Math.sin(f.animClock * 11.2);
    rawTargetPose = {
      ...rawTargetPose,
      upperLegL: stride * (f.stance === 'mogolle' ? 0.28 : 0.72),
      lowerLegL: -Math.max(0, -stride) * (f.stance === 'mogolle' ? 0.45 : 0.85) - 0.14,
      upperLegR: -stride * (f.stance === 'mogolle' ? 0.28 : 0.72),
      lowerLegR: -Math.max(0, stride) * (f.stance === 'mogolle' ? 0.45 : 0.85) - 0.14,
    };
  }

  // 2-Bone Inverse Kinematics Aim Tracking:
  // 1) Denrai free-aim revolver arm tracks clicked cursor angle smoothly!
  const denraiUsingIkAim =
    f.isPlayer &&
    f.stance === 'denrai' &&
    f.state !== 'denraiReload' &&
    f.state !== 'denraiHighNoon' &&
    f.state !== 'death' &&
    (f.state === 'denraiShoot' || f.state === 'denraiAirShoot' || eng.denraiAimHoldTimer > 0);
  if (denraiUsingIkAim) {
    rawTargetPose = applyAimIKToPose(rawTargetPose, eng.denraiAimAngle, f.facing, {
      arm: 'right',
      blend: f.state === 'denraiShoot' || f.state === 'denraiAirShoot' ? 1.0 : Math.min(1, eng.denraiAimHoldTimer / 0.2),
      reachFraction: 0.96,
      headTrackWeight: 0.36,
      torsoTrackWeight: 0.14,
    });
  }

  // 1b) Veldris Eclipse Rail-Crossbow aim tracking via 2-Bone IK!
  const veldrisUsingIkAim =
    f.isPlayer &&
    f.stance === 'veldris' &&
    f.state !== 'death' &&
    f.state !== 'veldrisSkillE' &&
    (f.state === 'veldrisShoot' ||
      f.state === 'veldrisAirShoot' ||
      f.state === 'veldrisPierceShot' ||
      f.state === 'veldrisSkillQ' ||
      eng.veldrisAimHoldTimer > 0);
  if (veldrisUsingIkAim) {
    rawTargetPose = applyAimIKToPose(rawTargetPose, eng.veldrisAimAngle, f.facing, {
      arm: 'both',
      blend:
        f.state === 'veldrisShoot' ||
        f.state === 'veldrisAirShoot' ||
        f.state === 'veldrisPierceShot' ||
        f.state === 'veldrisSkillQ'
          ? 0.95
          : Math.min(0.85, eng.veldrisAimHoldTimer / 0.25),
      reachFraction: 0.94,
      headTrackWeight: 0.34,
      torsoTrackWeight: 0.14,
    });
  }

  // 1c) Enader tactical pistol & Scouter rail-sniper aim tracking via 2-Bone IK!
  if (f.isPlayer && f.stance === 'enader' && f.state !== 'death') {
    const sniper = eng.enader.sniperActive;
    rawTargetPose = applyAimIKToPose(rawTargetPose, eng.enaderAimAngle, f.facing, {
      arm: sniper ? 'both' : 'right',
      blend: sniper ? 0.94 : 0.88,
      reachFraction: sniper ? 0.94 : 0.92,
      headTrackWeight: 0.34,
      torsoTrackWeight: 0.14,
    });
  }

  // 2) Huyiyang Q charge stance & explosive throw release track free-aim angle with 2-Bone IK!
  if (huyiyangChargingPose && !eng.hideHuyiyangAimPreview()) {
    const chargePull = eng.huyiyang.isHoldingCharge ? 0.65 + eng.huyiyang.chargePower * 0.3 : 0.72;
    rawTargetPose = applyAimIKToPose(rawTargetPose, eng.huyiyang.chargeAimAngle, f.facing, {
      arm: 'both',
      blend: 0.86,
      reachFraction: 0.94 - eng.huyiyang.chargePower * 0.16,
      bendDir: 1,
      headTrackWeight: 0.42,
      torsoTrackWeight: 0.18 * chargePull,
    });
  } else if (f.isPlayer && f.stance === 'huyiyang' && f.state === 'huyiyangSkillQ') {
    const norm = f.stateDuration > 0 ? f.stateTime / f.stateDuration : 0;
    if (norm >= 0.26 && norm <= 0.76) {
      const whipBlend = norm < 0.56 ? (norm - 0.26) / 0.3 : Math.max(0, 1 - (norm - 0.56) / 0.2);
      rawTargetPose = applyAimIKToPose(rawTargetPose, eng.huyiyangThrowAimAngle, f.facing, {
        arm: 'right',
        blend: whipBlend * 0.92,
        reachFraction: 0.98,
        headTrackWeight: 0.38,
        torsoTrackWeight: 0.16,
      });
    }
  }

  if (f.state !== 'dodge' && Math.abs(f.pose.torso) > Math.PI) {
    const wrapRad = (a: number): number => {
      let v = (a + Math.PI) % (Math.PI * 2);
      if (v < 0) v += Math.PI * 2;
      return v - Math.PI;
    };
    f.pose = {
      ...f.pose,
      torso: wrapRad(f.pose.torso),
      upperArmL: wrapRad(f.pose.upperArmL),
      upperArmR: wrapRad(f.pose.upperArmR),
      upperLegL: wrapRad(f.pose.upperLegL),
      upperLegR: wrapRad(f.pose.upperLegR),
    };
  }

  const targetPose =
    f.state === 'dodge' || f.state === 'death'
      ? rawTargetPose
      : applyOrganicMotion(rawTargetPose, f.vx, f.vy, f.landSquash, f.facing);
  const isFluidRigHero =
    f.stance === 'mscapetank' ||
    f.stance === 'takayo' ||
    f.stance === 'oceanor' ||
    f.stance === 'huyiyang';
  const blendRate =
    f.state === 'dodge'
      ? 44
      : isLegendaryHeroId(f.stance) && f.aiAnimTimer > 0
      ? 32
      : f.currentAttack || f.state === 'block' || f.state === 'hit'
      ? isFluidRigHero ? 19 : 25
      : isFluidRigHero ? 12 : 15;
  f.pose = lerpPose(f.pose, targetPose, 1 - Math.exp(-blendRate * dt));
  const pose = f.state === 'kazetsuStormSlash' ? rotateKazetsuStormPose(f.pose, f.stateTime) : f.pose;
  f.joints = computeSkeleton(f.x, f.y, f.facing, pose, f.scale, {
    hasDualKatanas: f.hasDualKatanas,
    hasSingleDagger: f.hasSingleDagger || chindSwordDrawn,
    hasLongsword: f.hasLongsword,
    hasSingleKatana: f.stance === 'kazetsu',
    bladeLengthMult: f.isPlayer ? eng.stats.bladeLengthMult : 0.94,
    bladeCurvature: f.isPlayer ? eng.stats.bladeCurvature : 6.2,
  });

  phyRt_updateScarf(eng, f, dt);

  const emitTrail = Boolean(f.currentAttack) || f.state === 'dodge' || f.state === 'kazetsuStormSlash';
  const tridentSwing = f.state.startsWith('oceanorAttack') || f.state === 'oceanorAir1';
  if (tridentSwing || (emitTrail && f.joints.bladeVisibleR)) {
    f.bladeTrailR.push(tridentSwing ? oceanorTridentTip(f.joints, f.scale) : { ...f.joints.bladeTipR });
    if (f.bladeTrailR.length > 10) f.bladeTrailR.shift();
  } else if (f.bladeTrailR.length > 0) {
    f.bladeTrailR.shift();
  }

  if (emitTrail && f.joints.bladeVisibleL) {
    f.bladeTrailL.push({ x: f.joints.bladeTipL.x, y: f.joints.bladeTipL.y });
    if (f.bladeTrailL.length > 10) f.bladeTrailL.shift();
  } else if (f.bladeTrailL.length > 0) {
    f.bladeTrailL.shift();
  }

  if (showMovementVfx && (f.isPlayer || f.isBoss) && f.state !== 'death' && battleRandom() < dt * 11) {
    eng.vfx.spawnEmber(
      f.x + (battleRandom() - 0.5) * 34,
      f.y - 12 - battleRandom() * 72,
      f.palette.outline
    );
  }

  if (f.stance === 'denrai' && (f.isPlayer || eng.mode === 'duel')) {
    f.renderer.container.visible = !eng.isDenraiHiddenFromViewer(f);
  }
  if (f.isPlayer && f.renderer.container.alpha !== 1) {
    f.renderer.container.alpha = 1;
  }
  if (draw || eng.hitstopTimer > 0) {
    eng.renderFighterFrame(f, renderState, chindSwordDrawn, isJuraenCannon, denraiUsingIkAim, veldrisUsingIkAim);
  }
}

export function phyRt_triggerTakayoRobotLandingQuake(eng: StickmanGameEngine, f: Fighter, landY: number) : void {

  eng.shakeIntensity = Math.max(eng.shakeIntensity, 18);
  eng.vfx.spawnDust(f.x, landY, 0, 14);
  eng.vfx.spawnAuraRing(f.x, landY - 6, 0xf97316, 245);
  sound.playTakayoGrabSlam();
  const quakeDmg = Math.round(24 * eng.getEffectiveDamageMult());
  for (const e of eng.enemies) {
    if (e.state === 'death') continue;
    if (Math.abs(e.x - f.x) <= 245 && Math.abs(e.y - landY) <= 135) {
      const pushDir: 1 | -1 = e.x >= f.x ? 1 : -1;
      if (!e.isBoss && !e.isDummy) {
        e.vy = -310;
        e.vx = pushDir * 150;
        e.currentAttack = null;
        e.pendingEnemyAttack = null;
        e.state = 'stunned';
        e.stateTime = 0;
        e.stunTimer = Math.max(e.stunTimer, 0.3);
      } else if (e.isBoss) {
        e.slowTimer = Math.max(e.slowTimer, 0.8);
      }
      eng.applyNewHeroDirectDamage(e.id, quakeDmg, pushDir * 120, -180, e.isBoss ? 0 : 0.3, true, {
        isPhysical: true,
        tag: 'ĐỊA CHẤN ROBOT!',
      });
    }
  }
  eng.pushEvent('takayo', 'ĐỊA CHẤN ROBOT — RUNG CHUYỂN & HẤT TUNG (0.3s CHOÁNG)!');
}

export function phyRt_triggerAerialLandingImpact(eng: StickmanGameEngine, f: Fighter, spec: AttackSpec) : void {

  f.plungeImpacted = true;
  const vfxScale = f.isPlayer ? eng.stats.vfxScale : 1;
  const isSkill = spec.state === 'airSkillE';
  const impactY = f.y;

  eng.vfx.spawnAirPillar(f.x, impactY, f.palette, vfxScale, false);
  eng.vfx.spawnGroundExplosion(f.x, impactY, f.facing, f.palette, isSkill, vfxScale);
  sound.playHit(true);
  eng.shakeIntensity = Math.max(eng.shakeIntensity, isSkill ? 20 : 14);

  if (f.isPlayer && eng.terrain.enabled) {
    eng.terrain.damagePillarsInRadius(f.x, impactY - 30, isSkill ? 160 : 120, 65, eng.buildTerrainCallbacks());
  }

  const targets = f.isPlayer ? eng.targetableEnemies() : eng.getEnemyAttackTargets();
  const slamRange = (isSkill ? 230 : 175) * vfxScale;
  for (const t of targets) {
    if (t.state === 'death' || f.hitTargets.has(t.id)) continue;
    if (Math.abs(t.x - f.x) <= slamRange && Math.abs(t.y - impactY) <= 135) {
      if (t.isPlayer && eng.checkPlayerDefenseNegation(f, t)) continue;
      if (!t.isPlayer && (t.invincibleTimer > 0 || eng.tryEnemyReactiveDodge(t, f, spec))) {
        f.hitTargets.add(t.id);
        continue;
      }
      f.hitTargets.add(t.id);
      eng.resolveIncomingHit(f, t, spec);
      if (f.isPlayer && spec.state === 'mujinkafuAirPlunge' && !t.isPlayer) {
        eng.mujinkafu.addMark(t.id, t.x, t.y, 1);
      }
    }
  }
}
