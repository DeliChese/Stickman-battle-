import { rescueParty, withReserve } from './soloParty';
import { resolveRescueRunAndPersist } from './rescueRuntime';
import type { StickmanGameEngine } from '../engine';
import { Fighter, LOBBY_PLAYER_X, LOBBY_DUMMY_X, BOSS_PALETTE } from '../engineTypes';
import { roninStroke } from '../rig/roninPoses';
import { NATURAL_HAZARDS } from './naturalHazards';
import { battleRandom } from './duelRandom';
import { sound } from '../audio';
import type { HazardTargetEntity } from './hazardManager';
import { HARDCORE_RULES, isExpansionMapId } from '../../config/balanceRules';
import { MAP_PHYSICS_CONFIG } from './mapPhysics';
import { PVE_BALANCE, getMapEnemyPowerMult } from './pveBalance';
import { applyPlayerCritAndBurstMitigation } from './combatDamageResolver';
import { applyPlayerFrostMark } from './newEnemyMechanics';
import { BESTIARY_CATALOG } from './bestiaryCatalog';
import { SPAWN_VORTEX_RULES } from './spawnVortex';
import { getDefaultTraitsForArchetype, type EnemyTraitEntity } from './enemyTraits';

export interface StepPhaseContext {
  dt: number;
  rawDt: number;
  draw: boolean;
  chronosTimeStopped: boolean;
  pvpRemote: Fighter | null;
  pvpRemoteBefore: {
    hp: number;
    vx: number;
    vy: number;
    stunTimer: number;
    freezeTimer?: number;
    slowTimer: number;
    attackSlowTimer?: number;
    burnTimer: number;
    shockTimer: number;
    shockDps: number;
    poisonTimer: number;
    atkDebuffTimer: number;
    physVulnTimer: number;
    combatWeakenTimer: number;
  } | null;
}

export function runStepTimeAndWorldPhase(eng: StickmanGameEngine, rawDt: number, draw: boolean): StepPhaseContext | null {
  if (eng.paused && eng.mode !== 'pvp_local') {
    eng.renderScreenFlash(0);
    return null;
  }

  // Expedition non-combat screen (Branching Map / Event / Victory): keep arena atmospheric without running combat
  if (
    eng.phase === 'playing' &&
    eng.mode === 'expedition' &&
    eng.expedition.active &&
    eng.expedition.screen !== 'combat'
  ) {
    eng.arena.update(rawDt, eng.camX, eng.clock);
    eng.terrain.render();
    eng.updateCamera(rawDt);
    eng.renderScreenFlash(rawDt);
    return null;
  }

  if (eng.isPlayerTimeFrozen()) {
    if (eng.mode === 'duel') {
      eng.clock += rawDt;
      const rival = eng.enemies[0];
      if (rival) eng.updateFighter(rival, rawDt, draw);
      eng.updateDuelOpponent(rawDt, rawDt);
      eng.vfx.update(rawDt, draw);
    }
    if (draw) {
      eng.renderFighterFrame(eng.player);
      if (!eng.secondary) eng.updateCamera(rawDt);
      eng.renderScreenFlash(rawDt);
    }
    return null;
  }
  const chronosTimeStopped = eng.characterId === 'chronos' && eng.chronos.isTimeStopped();

  if (eng.playerDropThroughTimer > 0) {
    eng.playerDropThroughTimer = Math.max(0, eng.playerDropThroughTimer - rawDt);
  }

  // Update Style Rank & Sakuga Cinematic Finisher Choreography!
  if (eng.phase === 'playing' && eng.mode !== 'pvp_local') {
    eng.styleFinisher.update(rawDt);
    if (eng.styleFinisher.finisher.active) {
      eng.stepCinematicFinisher(rawDt);
      eng.vfx.update(rawDt * 0.45);
      eng.arena.update(rawDt * 0.25, eng.camX, eng.clock);
      eng.updateCamera(rawDt);
      eng.renderScreenFlash(rawDt);
      eng.emitHud(false);
      return null;
    }
  }

  if (eng.hitstopTimer > 0) {
    eng.hitstopTimer -= rawDt;
    eng.shakeIntensity = Math.max(0, eng.shakeIntensity - rawDt * 22);
    eng.lastFeelOffsets = eng.combatFeel.update(rawDt, 0, eng.holdingRoninFollowup());
    eng.updateCamera(rawDt);
    eng.renderScreenFlash(rawDt);
    return null;
  }

  // Slow-motion world scale (Mujinkafu Q: 5% PvE / 42% PvP Duel so rivals can react; ChinD E & Juraen Q Radar: ~20%!)
  const mujinSlowMo = eng.characterId === 'mujinkafu' && eng.mujinkafu.drawingQ;
  const zhimingSlowMo = eng.characterId === 'zhiming' && eng.zhiming.drawingQ;
  const chindSlowMo = eng.player?.state === 'chindAimE';
  const juraenSlowMo = eng.characterId === 'juraen' && eng.juraen.aimingQ;
  const remoteDomainScale = eng.mode === 'pvp_local' && eng.phase === 'playing' && !eng.isTakayoRobot(eng.player) &&
    eng.enemies[0]?.stance !== 'chronos' ? eng.pvpSync.remoteDomainSlow : 1;
  const localTimeScale = mujinSlowMo
    ? eng.mode === 'pvp_local'
      ? 0.68
      : eng.mode === 'duel'
      ? 0.42
      : 0.05
    : zhimingSlowMo
    ? eng.mode === 'pvp_local'
      ? 0.72
      : eng.mode === 'duel'
      ? 0.45
      : 0.14
    : juraenSlowMo
    ? eng.mode === 'pvp_local'
      ? 0.68
      : 0.2
    : chindSlowMo
    ? eng.mode === 'pvp_local'
      ? 0.68
      : 0.22
    : eng.slowMoTimer > 0
    ? 0.28
    : 1;
  const timeScale = chronosTimeStopped ? 1 : Math.min(localTimeScale, remoteDomainScale);
  if (eng.slowMoTimer > 0) {
    eng.slowMoTimer = Math.max(0, eng.slowMoTimer - rawDt);
  }

  const dt = rawDt * timeScale;
  eng.clock += dt;
  if (
    eng.phase === 'playing' &&
    !eng.campaignVictory &&
    !eng.expansionVictory &&
    !eng.eliteVictory &&
    !(eng.mode === 'pvp_local' && eng.duelSession?.paused)
  ) {
    eng.matchSummary.tick(rawDt);
  }
  eng.lastFeelOffsets = eng.combatFeel.update(rawDt, dt, eng.holdingRoninFollowup());
  const queued = eng.combatFeel.peekBuffered();
  const current = eng.player?.currentAttack;
  const roninReady = current && eng.characterId === 'ronin' && roninStroke(current.state) &&
    ((queued === 'attack' && current.nextCombo) ||
     ((queued === 'dodge' || queued === 'skillE') && eng.roninConnected &&
      eng.player.stateTime * eng.player.attackSpeedScale >= current.activeEnd));
  if (queued && eng.player && (!current || roninReady)) {
    eng.flushBufferedCombatAction();
  }

  // ChinD Skill E Real-Time 3s Conical Radar Sweep (sweeps smoothly regardless of world slow-mo!)
  if (eng.player?.state === 'chindAimE') {
    eng.chindAimTimer = Math.max(0, eng.chindAimTimer - rawDt);
    eng.chindRadarPhase += rawDt * 2.55; // Smooth continuous up/down cone sweep (no auto-aim!)
    if (eng.chindLobbyAutoFireE && eng.chindAimTimer < 2.15 && Math.abs(eng.getChindRadarAngle()) < 0.08) {
      eng.chindLobbyAutoFireE = false;
      eng.fireChindSpearE();
    } else if (eng.chindAimTimer <= 0) {
      eng.fireChindSpearE();
    }
  }

  // Timers & Character Buffs
  eng.attackCooldown = Math.max(0, eng.attackCooldown - dt *
    (eng.terrain.natural.active('fatigue') ? NATURAL_HAZARDS.attackSpeedMultiplier : 1));
  eng.skillECooldown = Math.max(0, eng.skillECooldown - dt);
  eng.skillQCooldown = Math.max(0, eng.skillQCooldown - dt);
  eng.dodgeCooldown = Math.max(0, eng.dodgeCooldown - dt);
  eng.roninDmgResistTimer = Math.max(0, eng.roninDmgResistTimer - dt);
  eng.alkonePrimedStabTimer = Math.max(0, eng.alkonePrimedStabTimer - dt);
  eng.alkoneEyeFlashTimer = Math.max(0, eng.alkoneEyeFlashTimer - rawDt);
  eng.denraiStealthTimer = Math.max(0, eng.denraiStealthTimer - dt);
  eng.shurunjiStealthTimer = Math.max(0, eng.shurunjiStealthTimer - dt);
  eng.denraiHatGlintTimer = Math.max(0, eng.denraiHatGlintTimer - rawDt);
  eng.chindFireChainTimer = Math.max(0, eng.chindFireChainTimer - rawDt);
  eng.chindSubstituteTimer = Math.max(0, eng.chindSubstituteTimer - dt);
  eng.chindGrabCooldown = Math.max(0, eng.chindGrabCooldown - dt);
  eng.alkoneBlinkCooldown = Math.max(0, eng.alkoneBlinkCooldown - dt);
  eng.aetherBeamTimer = Math.max(0, eng.aetherBeamTimer - dt);

  // Aether 7-Second Storm + Impenetrable Protective Dome + Wide Map Camera!
  if (eng.aetherStormTimer > 0) {
    eng.aetherStormTimer = Math.max(0, eng.aetherStormTimer - dt);
    eng.aetherStormCloudAlpha = Math.min(1, eng.aetherStormCloudAlpha + dt * 2.4);
    eng.targetZoom = eng.phase === 'lobby' ? 0.86 : 0.68; // Widens map vision dramatically!

    // A deployed storm keeps striking, but the dome only protects Aether.
    if (eng.characterId === 'aether') for (const e of eng.targetableEnemies()) {
      if (e.state === 'death') continue;
      const dx = e.x - eng.player.x;
      const dist = Math.abs(dx);
      if (dist < 112 && Math.abs(e.y - eng.player.y) < 120) {
        const pushDir: 1 | -1 = dx >= 0 ? 1 : -1;
        e.x = Math.max(eng.arena.arenaLeft + 50, Math.min(eng.arena.arenaRight - 50, eng.player.x + pushDir * 116));
        e.vx = pushDir * 320;
        if (battleRandom() < dt * 8) {
          eng.vfx.spawnAuraRing(e.x, e.y - 48, 0x38bdf8, 52);
        }
      }
    }

    // Continuously call down targeted storm lightning strikes wherever enemies are! (Upgraded faster cadence!)
    eng.aetherStormStrikeAcc += dt;
    if (eng.aetherStormStrikeAcc >= 0.54) {
      eng.aetherStormStrikeAcc = 0;
      const living = eng.enemies.filter((e) => e.state !== 'death');
      if (living.length > 0) {
        for (const e of living) {
          eng.stormStrikes.push({
            id: eng.nextId++,
            x: Math.max(eng.arena.arenaLeft + 60, Math.min(eng.arena.arenaRight - 60, e.x + e.vx * 0.14)),
            phase: 'telegraph',
            timer: 0,
            telegraphDuration: 0.44,
            strikeDuration: 0.28,
            hitIds: new Set(),
          });
        }
      } else {
        eng.stormStrikes.push({
          id: eng.nextId++,
          x: Math.max(eng.arena.arenaLeft + 80, Math.min(eng.arena.arenaRight - 80, eng.player.x + (battleRandom() - 0.5) * 650)),
          phase: 'telegraph',
          timer: 0,
          telegraphDuration: 0.42,
          strikeDuration: 0.28,
          hitIds: new Set(),
        });
      }
    }

    if (eng.aetherStormTimer <= 0) {
      eng.targetZoom = eng.phase === 'lobby' ? 1.04 : 1;
      sound.stopChannel('skill_q', 0.18);
    }
  } else if (eng.aetherStormCloudAlpha > 0) {
    eng.aetherStormCloudAlpha = Math.max(0, eng.aetherStormCloudAlpha - dt * 1.4);
  }

  if (eng.denraiReloadTimer > 0) {
    eng.denraiReloadTimer = Math.max(0, eng.denraiReloadTimer - dt);
    if (eng.denraiReloadTimer <= 0) {
      eng.denraiAmmo = eng.denraiMaxAmmo;
      eng.denraiHatGlintTimer = 0.5; // Signature Cowboy Hat-Tip Glint on reload!
      if (eng.player.state === 'denraiReload') {
        eng.player.state = 'idle';
      }
      sound.playCoinToss();
    }
  }

  // Lobby anti-drift re-anchor & Solo Showcase colored Spotlight
  if (eng.phase === 'lobby') {
    if (eng.showcaseMode) {
      eng.renderShowcaseSpotlight();
      if (eng.enemies[0]) {
        eng.enemies[0].renderer.container.visible = false;
      }
    } else {
      eng.showcaseSpotlightGfx.clear();
    }
    const busy =
      Boolean(eng.player.currentAttack) ||
      eng.flyingSwords.length > 0 ||
      eng.thrownDaggers.length > 0 ||
      eng.triangleDaggers.length > 0 ||
      eng.tossedCoins.length > 0 ||
      eng.bullets.length > 0 ||
      eng.sakuraPetals.length > 0 ||
      eng.chindFireChainTimer > 0 ||
      eng.magicPouches.length > 0 ||
      eng.stormStrikes.length > 0 ||
      eng.aetherStormTimer > 0;
    if (busy) {
      eng.lobbyIdleTimer = 0;
    } else {
      eng.lobbyIdleTimer += dt;
      if (eng.lobbyIdleTimer > (eng.showcaseMode ? 0.55 : 1.35)) {
        eng.player.x += (LOBBY_PLAYER_X - eng.player.x) * Math.min(1, dt * 5.2);
        eng.player.facing = 1;
        if (eng.enemies[0]) {
          eng.enemies[0].x += (LOBBY_DUMMY_X - eng.enemies[0].x) * Math.min(1, dt * 4.5);
          eng.enemies[0].facing = -1;
        }
      }
    }
  } else {
    eng.showcaseSpotlightGfx.clear();
  }

  if (eng.alkoneBloodRageTimer > 0) {
    eng.alkoneBloodRageTimer = Math.max(0, eng.alkoneBloodRageTimer - dt);
    eng.alkoneBloodRageElapsed += dt;
    if (eng.alkoneBloodRageElapsed >= 5.0 || eng.alkoneBloodRageTimer <= 0) {
      eng.alkoneBloodRageTimer = 0;
      eng.alkoneBloodRageElapsed = 0;
      eng.alkoneRageStacks = 0;
      sound.stopChannel('skill_q', 0.16);
    }
  }

  if (eng.phase === 'playing') {
    const passiveRegen = eng.mode === 'training' ? 22 : 5.2;
    eng.energy = Math.min(
      eng.maxEnergy,
      eng.energy + dt * passiveRegen * eng.stats.energyGainMult * eng.relicMods.energyGainMult
    );
    if (eng.stats.energyRegenPerSec > 0) {
      const eGain = dt * eng.stats.energyRegenPerSec;
      eng.energy = Math.min(eng.maxEnergy, eng.energy + eGain);
      if (eng.characterId === 'mujinkafu') {
        eng.mujinkafu.mana = Math.min(eng.mujinkafu.maxMana, eng.mujinkafu.mana + eGain);
      }
    }
    if (eng.player && eng.player.hp > 0 && eng.player.state !== 'death' && eng.stats.hpRegenPctPerSec > 0) {
      eng.passiveHpRegenAcc += dt;
      while (eng.passiveHpRegenAcc >= 0.5) {
        eng.passiveHpRegenAcc -= 0.5;
        if (eng.player.hp < eng.player.maxHp) {
          const healAmt = Math.max(
            1,
            Math.round(
              eng.player.maxHp *
                eng.stats.hpRegenPctPerSec *
                0.5 *
                (eng.mapPhysics?.getPlayerHealMult() ?? 1) *
                (eng.cursedMods?.healMult ?? 1)
            )
          );
          eng.healFighter(eng.player, healAmt);
        }
      }
    }

    if (eng.mode === 'training') {
      eng.trainingTelemetry.tick(eng.clock);
      if (eng.trainingSandbox) {
        eng.energy = eng.maxEnergy;
        eng.player.legendaryCooldown = 0;
        eng.skillECooldown = 0;
        eng.skillQCooldown = 0;
        eng.dodgeCooldown = 0;
        eng.chindGrabCooldown = 0;
        eng.alkoneBlinkCooldown = 0;
      }
    } else if (eng.trainingSandbox) {
      eng.trainingSandbox = false;
    }

    if (eng.combo > 0) {
      eng.comboTimer -= dt;
      if (eng.comboTimer <= 0) {
        eng.combo = 0;
        eng.comboTimer = 0;
      }
    }
  }

  // Local Realtime PvP: Step 1 — Apply remote interpolation & authoritative HP FIRST!
  const pvpRemote = eng.mode === 'pvp_local' && eng.phase === 'playing' ? eng.enemies[0] ?? null : null;
  eng.pvpShots = [];
  eng.pvpAchikoBleed = undefined;
  eng.pvpMoutteLockedHit = false;
  eng.pvpAodawaTrueDamage = 0;
  eng.pvpAodawaImpact = undefined;
  const pvpRemoteBefore = pvpRemote
    ? {
        hp: pvpRemote.hp,
        stunTimer: pvpRemote.stunTimer,
        freezeTimer: pvpRemote.freezeTimer ?? 0,
        slowTimer: pvpRemote.slowTimer,
        attackSlowTimer: pvpRemote.attackSlowTimer ?? 0,
        burnTimer: pvpRemote.burnTimer,
        burnDps: pvpRemote.burnDps,
        shockTimer: pvpRemote.shockTimer ?? 0,
        shockDps: pvpRemote.shockDps ?? 0,
        poisonTimer: pvpRemote.poisonTimer,
        atkDebuffTimer: pvpRemote.atkDebuffTimer,
        physVulnTimer: pvpRemote.physVulnTimer,
        combatWeakenTimer: pvpRemote.combatWeakenTimer,
        vx: pvpRemote.vx,
        vy: pvpRemote.vy,
      }
    : null;

  // Phase 2 expansion systems (Maps 6–12 in PvE and synced PvP 1v1 geography; zero monsters in PvP)
  const pvpExpansionMap =
    eng.mode === 'pvp_local' &&
    Boolean(eng.pvpMatchPayload && isExpansionMapId(eng.pvpMatchPayload.arenaTheme));
  if (!chronosTimeStopped && (eng.activeExpansionMap || pvpExpansionMap) && eng.phase === 'playing') {
    if (!pvpExpansionMap && eng.triggerZones.isActive()) {
      const playerX = eng.campaignJourney.active ? eng.campaignJourney.constrainX(eng.player.x) : eng.player.x;
      eng.triggerZones.update(playerX, (zone) => eng.spawnExpansionTriggerZone(zone));
    }
    if (!pvpExpansionMap && eng.tacticalAi.isActive()) {
      eng.tacticalAi.refreshTokens(eng.enemies, eng.player.x, dt);
    }
    if (eng.hazardManager.isActive()) {
      eng.hazardManager.update(dt, {
        player: Object.assign(eng.player, { stunResistPct: eng.stats.stunResistPct }),
        enemies: pvpExpansionMap ? [] : (eng.enemies as unknown as HazardTargetEntity[]),
        groundY: eng.arena.groundY,
        onDamagePlayer: (dmg, kbX, label) => {
          if (!eng.player || eng.player.state === 'death' || eng.player.invincibleTimer > 0) return;
          if (!pvpExpansionMap && eng.tryChindSubstitute()) return;
          const burstMit = applyPlayerCritAndBurstMitigation({
            damage: Math.max(1, Math.round(dmg * eng.hazardDamageMultiplier())),
            maxHp: eng.player.maxHp,
            isCrit: false,
            critResistPct: 0,
            burstMitigationPct: eng.stats.burstMitigationPct,
          });
          const actual = eng.absorbPlayerDamageWithShield(burstMit.damage);
          eng.subtractFighterHp(eng.player, actual);
          eng.player.flashTimer = 0.12;
          if (Math.abs(kbX) > 1 && !eng.resistsHitReaction(eng.player)) eng.player.vx = kbX;
          eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, `${label} -${actual}`, 0xf87171, 17);
          if (pvpExpansionMap && eng.player.hp <= 0) {
            eng.startLocalPvpKnockout(eng.player);
            eng.pvpSync.notifyLocalPlayerKo();
          }
        },
        onDamageEnemy: (target, dmg, kbX, label) => {
          if (pvpExpansionMap) return;
          const enemy = eng.enemies.find((e) => e.id === target.id);
          if (!enemy || enemy.killed || enemy.state === 'death') return;
          eng.subtractFighterHp(enemy, Math.max(1, Math.round(dmg)));
          enemy.flashTimer = 0.1;
          if (Math.abs(kbX) > 1) enemy.vx = kbX;
          eng.vfx.spawnFloatingText(enemy.x, enemy.y - 104, `${label} -${dmg}`, 0xfb923c, 16);
          if (enemy.hp <= 0 && !enemy.isDummy) {
            eng.handleEnemyKilled(eng.player, enemy, kbX >= 0 ? 1 : -1);
          }
        },
        onCameraShake: (intensity) => {
          if (!eng.secondary) eng.shakeIntensity = Math.max(eng.shakeIntensity, intensity);
        },
        onFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
        onHazardAlertChange: (alert) => {
          if (!eng.secondary) {
            eng.lastHazardAlert = alert;
            eng.emitHud(true);
          }
        },
      });
      const inToxicNow = eng.hazardManager.isEntityInsideToxicCloud(eng.player.x, eng.player.y);
      if (inToxicNow !== eng.lastToxicCloudPlayerFlag) {
        eng.lastToxicCloudPlayerFlag = inToxicNow;
        if (!eng.secondary) eng.emitHud(true);
      }
    }
  }

  // Phase 3 composable enemy traits (Survival Waves, Boss Rush, Maps 6–8; zero overhead on Maps 1–5)
  if (!chronosTimeStopped && eng.phase === 'playing' && eng.mode !== 'pvp_local' && eng.mode !== 'duel' && eng.player) {
    eng.enemyTraits.update(dt, eng.buildEnemyTraitContext());
  }

  // Time Stop pauses enemy physics, AI, attacks and status timers.
  eng.updateFighter(eng.player, dt, draw);
  for (let i = eng.enemies.length - 1; i >= 0; i--) {
    const e = eng.enemies[i];
    if (eng.mode === 'pvp_local' && eng.phase === 'playing') {
      continue;
    }
    if (eng.coopCombat?.isGuestActive() && eng.phase === 'playing') {
      if (draw) {
        e.animClock += dt;
        eng.animateSyncedFighter(e, dt);
      }
      continue;
    }
    if (e.hp <= 0 && !e.isDummy) eng.handleEnemyKilled(eng.player, e, e.facing);
    if (chronosTimeStopped) {
      if (draw) eng.renderFighterFrame(e);
      continue;
    }
    if (eng.phase === 'playing' && !e.killed && e.state !== 'death') eng.updateEnemyAI(e, dt);
    eng.updateFighter(e, dt, draw);

    // Keep Lobby/Training dummies immortal & fresh
    if (e.isDummy && e.hp < e.maxHp * 0.45) {
      e.hp = e.maxHp;
    }

    if (e.state === 'death') {
      e.deathFadeTimer += dt;
      e.renderer.container.alpha = Math.max(0, 1 - Math.max(0, e.deathFadeTimer - 0.85) / 0.65);
      if (e.deathFadeTimer > 1.55) {
        eng.enemyTraits.removeEnemy(e.id, e.renderer.container);
        eng.fighterLayer.removeChild(e.renderer.container);
        eng.enemies.splice(i, 1);
      }
    }
  }

  eng.updateSonLam(dt, draw, chronosTimeStopped);
  // Update all dynamic projectiles, petals & waves
  // Legacy projectile pools are unique to a hero. Advance each pool once in its owner's scope.
  const reserve = eng.party?.hasSwitched ? eng.party.reserve?.characterId : undefined;
  const advance = (owner: typeof reserve) => {
    if (owner === 'ronin' || (!owner && reserve !== 'ronin')) { eng.updateFlyingSwords(dt); eng.updateFireWaves(dt); }
    if (owner === 'alkone' || (!owner && reserve !== 'alkone')) { eng.updateThrownDaggers(dt); eng.updateTriangleDaggers(dt); }
    if (owner === 'denrai' || (!owner && reserve !== 'denrai')) { eng.updateBullets(dt); eng.updateTossedCoins(dt); }
    if (owner === 'chind' || (!owner && reserve !== 'chind')) eng.updateSakuraPetals(dt);
    if (owner === 'aether' || (!owner && reserve !== 'aether')) { eng.updateMagicPouches(dt); eng.updateStormStrikes(dt); }
  };
  advance(undefined);
  if (reserve) withReserve(eng, () => advance(reserve));

  // Check wave completion (not in lobby or training)
  if (
    !chronosTimeStopped &&
    eng.phase === 'playing' &&
    !eng.campaignCheckpointRestoring &&
    !eng.coopCombat?.isGuestActive() &&
    eng.mode === 'campaign'
  ) {
    eng.spawnVortex.update(
      dt,
      eng.clock,
      draw,
      (req) => {
        const entry = BESTIARY_CATALOG[req.archetype as keyof typeof BESTIARY_CATALOG];
        if (!entry) return;
        const prevCount = eng.enemies.length;
        const safeX = eng.campaignJourney.active ? eng.campaignJourney.constrainX(req.x, 90) : req.x;
        eng.spawnEnemy(
          entry.titleVi.toUpperCase(),
          safeX,
          entry.palette,
          Math.max(60, Math.round(entry.baseStats.hp * req.hpScale)),
          req.archetype === 'armor_breaker' || req.archetype === 'slag_guard' || req.archetype === 'mutant_cocoon' ? 1.1 : 1.02,
          false,
          entry.baseStats.dodgePct / 100,
          entry.baseStats.blockPct / 100,
          entry.baseStats.guardHp,
          false,
          req.archetype,
          entry.baseStats.armor,
          entry.baseStats.magicArmor
        );
        const spawned = eng.enemies[prevCount];
        if (spawned) {
          spawned.campaignSpawnKey = req.spawnKey;
          spawned.aiCooldown = Math.max(spawned.aiCooldown, SPAWN_VORTEX_RULES.emergeAiCooldownSec);
          spawned.specialCooldown = Math.max(spawned.specialCooldown, SPAWN_VORTEX_RULES.emergeSpecialCooldownSec);
          if (eng.activeExpansionMap) {
            eng.triggerZones.registerEntity(spawned as unknown as { view?: unknown });
            eng.enemyTraits.attachTraits(
              spawned as unknown as EnemyTraitEntity,
              getDefaultTraitsForArchetype(req.archetype, false, eng.activeExpansionMode)
            );
          }
        }
      },
      (vx, vy, text) => eng.vfx.spawnFloatingText(vx, vy, text, 0xc084fc, 18)
    );
  }
  if (eng.relicStormConduitCd > 0) {
    eng.relicStormConduitCd = Math.max(0, eng.relicStormConduitCd - dt);
  }

  if (!chronosTimeStopped && eng.phase === 'playing' && eng.player) {
    eng.hazards.update(dt, {
      playerX: eng.player.x,
      playerY: eng.player.y,
      playerInvincible: eng.player.invincibleTimer > 0,
      playerIntangible: eng.isDenraiStealthed(eng.player),
      playerHead: eng.fighterHead(eng.player),
      playerStormDomeActive: eng.characterId === 'aether' && eng.aetherStormTimer > 0,
      playerDodging: eng.player.state === 'dodge',
      interceptProjectile: (from, to, damage) =>
        eng.stopSonLamShot({ from, to }, damage) ||
        eng.sonLam.strikeSpirits(from, to, 29, damage) ||
        eng.mscapetank.tryBlockEnemyProjectile(to.x, to.y, eng.stats.heroLevel, (n) => {
          eng.energy = Math.min(eng.maxEnergy, eng.energy + n * eng.stats.energyGainMult);
        }),
      groundY: eng.arena.groundY,
      arenaLeft: eng.arena.arenaLeft,
      arenaRight: eng.arena.arenaRight,
      clock: eng.clock,
      damagePlayer: (rawDmg, kbDir, label, sourceId, isCrit = false) => {
        if (eng.player.state === 'death' || (label === 'DUNG NHAM!' && eng.isTakayoRobot(eng.player))) return;
        if ((eng.player.immortalTimer ?? 0) > 0 || eng.teamSupportBuffs.immortalTimer > 0) {
          eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 48, 0xfef08a, 76);
          eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, 'BẤT TỬ!', 0xfef08a, 17);
          return;
        }
        if (eng.tryChindSubstitute()) return;
        const source = eng.enemies.find((enemy) => enemy.id === sourceId);
        if (
          eng.characterId === 'kensei' &&
          eng.kensei.tryParryIncomingHit(
            eng.player.x - kbDir * 80,
            eng.buildKenseiCtx({ x: eng.player.x - kbDir * 160, y: eng.player.y - 48 })
          )
        ) {
          return null;
        }
        const anyBossDebuffed = eng.enemies.some((en) => en.state !== 'death' && en.atkDebuffTimer > 0);
        const anyWeakened = eng.enemies.some((en) => en.state !== 'death' && en.combatWeakenTimer > 0);
        const hcAtkMult = eng.isClassicHardcoreActive() ? HARDCORE_RULES.enemyStatMultiplier : 1;
        const bloodMoonDmgMult = source ? eng.mapPhysics.getEnemyDamageMult(source.id, source.isBoss) : (eng.mapPhysics.isBloodMoonActive() ? MAP_PHYSICS_CONFIG.bloodMoonEnemyDmgMult : 1);
        const sourceBossMult = source?.isBoss ? PVE_BALANCE.bossOverallPowerMult : 1;
        const adjRaw = Math.round(rawDmg * PVE_BALANCE.damage * getMapEnemyPowerMult(eng.activeExpansionMap?.id ?? eng.arenaTheme) * sourceBossMult * hcAtkMult * bloodMoonDmgMult * eng.mapPhysics.getPlayerIncomingDamageMult() * (anyBossDebuffed ? 0.8 : 1.0) * (anyWeakened ? 0.7 : 1.0) *
          (source ? eng.aodawaAttackMultiplier(source) : 1));
        const totalArmor = eng.getEffectivePlayerArmor();
        let dmg = Math.max(1, Math.round(adjRaw * (100 / (100 + totalArmor))));
        if (eng.roninDmgResistTimer > 0) dmg = Math.max(1, Math.round(dmg * 0.8));
        if (eng.characterId === 'kazetsu' && eng.kazetsu.isStormDamageReduced()) dmg = Math.max(1, Math.round(dmg * 0.7));
        if (eng.characterId === 'tfuneon') {
          const swatRes = eng.tfuneon.processIncomingDamage(
            dmg,
            eng.tfuneon.stance === 'melee',
            eng.player.x - kbDir * 90,
            eng.player.x,
            eng.player.y,
            (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
            (ev) => eng.pushEvent('tfuneon', ev)
          );
          dmg = Math.max(1, Math.round(dmg * swatRes.dmgMult));
          if (swatRes.reflectedDmg > 0) {
            const nearestAttacker = eng.findNearestEnemy(eng.player.x);
            if (nearestAttacker) {
              eng.applyNewHeroDirectDamage(nearestAttacker.id, swatRes.reflectedDmg, (nearestAttacker.x >= eng.player.x ? 1 : -1) * 140, -40, 0, false, {
                tag: 'PHẢN 15%!',
              });
            }
          }
        }
        const burstMit = applyPlayerCritAndBurstMitigation({
          damage: dmg,
          maxHp: eng.player.maxHp,
          isCrit,
          critResistPct: eng.stats.critResistPct,
          burstMitigationPct: eng.stats.burstMitigationPct,
        });
        dmg = burstMit.damage;
        let tankNoKb = false;
        if (eng.characterId === 'mscapetank' && eng.mscapetank.isTankModeActive()) {
          const isPhysicalProj = label === 'TIỄN HƯ KHÔNG!' || label === 'MẢNH BĂNG!' || label === 'CHÍ MẠNG ĐIỂM HUYỆT!';
          const tankRes = eng.mscapetank.filterIncomingTankDamage(dmg, isPhysicalProj, isCrit, {
            ownerX: eng.player.x,
            ownerY: eng.player.y,
            spawnFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
            addShake: (a) => {
              eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
            },
          });
          dmg = tankRes.hpDamage;
          tankNoKb = tankRes.blockedStun;
        }
        const hpDmg = dmg > 0 ? eng.absorbPlayerDamageWithShield(dmg) : 0;
        if (hpDmg > 0) eng.player.hp = Math.max(0, eng.player.hp - hpDmg);
        if (hpDmg > 0) eng.reflectGearDamage(hpDmg, source);
        eng.player.flashTimer = 0.14;
        const hzKb = eng.computePlayerEdgeAwareKnockback(eng.player, kbDir * 240, 0);
        if (!tankNoKb && !eng.resistsHitReaction(eng.player)) eng.player.vx = hzKb.vx;
        eng.vfx.spawnImpact(eng.player.x, eng.player.y - 48, kbDir, BOSS_PALETTE, true, 1.0);
        if (dmg > 0) {
          eng.spawnDamageNumber(eng.player.x, eng.player.y - 96, dmg, { kind: 'playerHit', isCrit: isCrit && !tankNoKb, heavy: true });
        }
        if (isCrit && !tankNoKb) {
          eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 126, label, 0xfbbf24, 18);
        }
        eng.shakeIntensity = Math.max(eng.shakeIntensity, 12);
        sound.playHit(true);
        if (eng.player.hp <= 0) {
          eng.player.state = 'knockback';
          if (rescueParty(eng)) return;
          if (eng.mode === 'rescue') {
            resolveRescueRunAndPersist(eng, false);
            eng.slowMoTimer = 0.5;
            sound.stopAllSkillAudio(0.12);
            eng.syncBgmScene();
            return;
          }
          eng.phase = 'gameover';
          eng.slowMoTimer = 0.5;
          sound.stopAllSkillAudio(0.12);
          eng.syncBgmScene();
          eng.persistSave();
          eng.emitHud(true);
        }
      },
      pullPlayer: (dx) => {
        if (!eng.player || eng.player.state === 'death' || eng.isFighterControlImmune(eng.player)) return;
        eng.player.x = Math.max(
          eng.arena.arenaLeft + 48,
          Math.min(eng.arena.arenaRight - 48, eng.player.x + dx)
        );
      },
      slowPlayer: (duration) => {
        if (!eng.player || eng.player.state === 'death' || eng.player.invincibleTimer > 0 ||
            eng.isFighterControlImmune(eng.player)) return;
        eng.player.slowTimer = Math.max(eng.player.slowTimer, duration);
      },
      applyFrostMarkToPlayer: () => {
        if (eng.player) applyPlayerFrostMark(eng, eng.player);
      },
      healEnemiesNear: (hx, radius, healPct) => {
        for (const ally of eng.enemies) {
          if (ally.hp <= 0 || ally.state === 'death' || ally.killed || ally.isDummy) continue;
          if (Math.abs(ally.x - hx) <= radius) {
            const healAmt = Math.max(12, Math.round(ally.maxHp * healPct));
            eng.healFighter(ally, healAmt);
            eng.vfx.spawnFloatingText(ally.x, ally.y - 104, `+${healAmt} HP`, 0x4ade80, 16);
          }
        }
      },
      triggerPerfectDodge: (sx, sy) => {
        eng.slowMoTimer = 0.28;
        eng.energy = Math.min(eng.maxEnergy, eng.energy + 25 * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
        eng.vfx.spawnAuraRing(sx, sy, 0x38bdf8, 110);
        eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 115, 'PERFECT DODGE! +25% NL', 0x7dd3fc, 20);
        eng.pushEvent('dodge', 'PERFECT DODGE!');
        if (eng.mode === 'expedition' && eng.mutationMods?.phantomDodge) {
          eng.skillECooldown = Math.max(0, eng.skillECooldown * 0.6);
          const burstDmg = Math.max(18, Math.round(eng.stats.baseAtk * 1.6));
          eng.vfx.spawnAuraRing(sx, sy, 0x7dd3fc, 190);
          for (const en of eng.enemies) {
            if (en.killed || en.state === 'death' || en.isDummy) continue;
            if (Math.abs(en.x - sx) <= 190) {
              eng.subtractFighterHp(en, burstDmg);
              eng.vfx.spawnFloatingText(en.x, en.y - 102, `TÀN ẢNH -${burstDmg}`, 0x38bdf8, 16);
              if (en.hp <= 0) eng.handleEnemyKilled(eng.player, en, en.x >= sx ? 1 : -1);
            }
          }
        }
      },
      addShake: (a) => {
        eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
      },
      spawnAuraRing: (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
      playBurst: () => sound.playUltimateBlast(),
    });
  }

  return { dt, rawDt, draw, chronosTimeStopped, pvpRemote, pvpRemoteBefore };
}
