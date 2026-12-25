import { DENRAI_Q } from '../heroes/denrai';
import type { StickmanGameEngine } from '../engine';
import { resolveDominoCollisions, resolveWallBounce } from './mapPhysics';
import { renderFlyingEnemyTelegraphs } from './flyingEnemyAi';
import { getCampaignStageDefinition, recordCampaignStageClear } from './campaignMode';
import { PVE_BALANCE } from './pveBalance';
import { computeSpecializationMaterialDrop, isSpecializationMaterialUnlocked } from './heroCircuitGrid';
import { compareStyleGrades } from './styleAndFinisher';
import { BOSS_PHASE_CALLOUT_KEYS, ENEMY_DREAD_CALLOUT_KEYS } from './storyCatalog';
import { ELITE_CONTRACT_BY_ID } from './eliteBattle';
import { resolveEliteBattleVictory } from './eliteBattleRuntime';
import { rollCelestialStoneDrop } from './celestialGate';
import { advanceOrResolveRescueBattle } from './rescueRuntime';
import { rollBossGearDrop } from './rewardSystem';
import { HARDCORE_RULES } from '../../config/balanceRules';
import { ARENA_CENTER_X, CHIND_E_RANGE_PX } from '../engineTypes';
import { sound } from '../audio';
import { EXPEDITION_HAZARD_COMBOS, rollMutationChoices } from './expeditionMutations';
import { rollRelicChoices } from './relicsAndSave';
import { battleRandom } from './duelRandom';
import { resolvePlayerStunResist } from './combatDamageResolver';
import { computeStageTerrainSeed } from './terrainGenerator';
import { RenderableLockOn, RenderableChain, RenderableRadar, RenderableLightningBeam, RenderableSword, RenderableThrownDagger, RenderableTriangleDagger, RenderableBullet, RenderableCoin, RenderableSakuraPetal, RenderableFireWave, RenderableMagicPouch, RenderableStormStrike } from '../vfx';
import type { StepPhaseContext } from './stepTimeAndWorldPhase';

const FIELD_CONTROLLERS = [
  'kazetsu', 'gnyx', 'juraen', 'mujinkafu', 'takayo', 'oceanor', 'huyiyang', 'kensei', 'chronos',
  'nagozae', 'zhiming', 'tfuneon', 'veldris', 'kohano', 'enader', 'takiiro', 'centone',
] as const;

export function runStepTerrainAndVfxRenderPhase(eng: StickmanGameEngine, ctx: StepPhaseContext): void {
  const { dt, rawDt, draw, chronosTimeStopped } = ctx;
  void rawDt; void chronosTimeStopped;
  // Update Interactive Multi-Tier Terrain, Pillars & Dynamic Stage Hazards + Finisher Sigil!
  // In PvP 1v1, copy Campaign geography (zero monsters): each fighter's engine handles only its own player.
  if (eng.phase === 'playing') {
    const isPvp = eng.mode === 'pvp_local';
    const envDraw = draw && !eng.secondary;
    if (eng.terrain.enabled && eng.player) {
      const terrainFighters = [
        {
          id: String(eng.player.id),
          x: eng.player.x,
          y: eng.player.y,
          vx: eng.player.vx,
          vy: eng.player.vy,
          isPlayer: true,
          isBoss: false,
          alive: eng.player.hp > 0,
          knockbackActive: eng.player.state === 'knockback',
        },
        ...(isPvp
          ? []
          : eng.enemies.map((e) => ({
              id: String(e.id),
              x: e.x,
              y: e.y,
              vx: e.vx,
              vy: e.vy,
              isPlayer: false,
              isBoss: e.isBoss,
              alive: e.state !== 'death' && !e.killed,
              knockbackActive: e.state === 'knockback' || e.state === 'thrown',
            }))),
      ];
      const tCb = eng.buildTerrainCallbacks();
      if (!chronosTimeStopped) {
        if (!isPvp) eng.updateNaturalHazards(dt);
        eng.terrain.update(dt, eng.player.x, terrainFighters, tCb, envDraw ? rawDt : 0);
      }
      if (!isPvp) {
        for (const tf of terrainFighters) {
          if (!chronosTimeStopped && !tf.isPlayer && tf.alive && tf.knockbackActive) {
            eng.terrain.checkWallCrash(tf, tCb);
          }
        }
      }
    }

    // Update Stage Entry Gate / Dimensional Portal & Squad Elite Auras (PvE only)
    if (!isPvp && eng.player) {
      let nearestDist = Infinity;
      for (const e of eng.enemies) {
        if (e.killed || e.state === 'death' || e.isDummy) continue;
        const d = Math.abs(e.x - eng.player.x);
        if (d < nearestDist) nearestDist = d;
      }
      if (eng.player.currentAttack) eng.entryPortal?.breakGraceEarly();
      eng.entryPortal?.update(dt, eng.player.x, nearestDist, draw);
    }
    if (!isPvp && draw) eng.squadAi?.render(eng.enemies, eng.clock);

    // Phase 2 Universal Map Physics (Maps 1–12), Domino Knockback & Arena Wall Bounce
    if (!chronosTimeStopped && eng.player && eng.mode !== 'training' && eng.mode !== 'duel') {
      const playerGrounded = eng.isFighterGrounded(eng.player);
      const mapEnemies = isPvp ? [] : eng.enemies;
      const handleHazardPlayerKo = () => {
        if (isPvp) {
          eng.startLocalPvpKnockout(eng.player);
          eng.pvpSync.notifyLocalPlayerKo();
        } else {
          eng.handleCoopOrSoloPlayerDeath();
        }
      };
      eng.mapPhysics.update(
        dt,
        {
          x: eng.player.x,
          y: eng.player.y,
          vx: eng.player.vx,
          vy: eng.player.vy,
          maxHp: eng.player.maxHp,
          grounded: playerGrounded,
          invincible: eng.player.invincibleTimer > 0,
          blocking: eng.player.state === 'block',
          blockTime: eng.player.stateTime,
          facing: eng.player.facing,
        },
        mapEnemies,
        {
          onDamagePlayer: (dmg, launchVy, label, color) => {
            if (!eng.player || eng.player.state === 'death' || eng.player.invincibleTimer > 0) return;
            if ((eng.player.immortalTimer ?? 0) > 0 || eng.teamSupportBuffs.immortalTimer > 0) {
              eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, 'BẤT TỬ!', 0xfef08a, 17);
              return;
            }
            const adj = eng.absorbPlayerDamageWithShield(Math.max(1, Math.round(dmg * eng.mapPhysics.getPlayerIncomingDamageMult())));
            eng.subtractFighterHp(eng.player, adj);
            eng.player.flashTimer = 0.14;
            if (launchVy !== null && !eng.resistsHitReaction(eng.player)) {
              eng.player.vy = launchVy;
            }
            eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, `${label} -${adj}`, color, 17);
            if (eng.player.hp <= 0) {
              handleHazardPlayerKo();
            }
          },
          onDrainPlayerEnergy: (amount) => {
            eng.energy = Math.max(0, eng.energy - amount);
          },
          onGainPlayerEnergy: (amount, label) => {
            eng.energy = Math.min(eng.maxEnergy, eng.energy + amount * eng.stats.energyGainMult);
            eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, label, 0xfacc15, 20);
          },
          onDamageEnemy: (enemyId, dmg, launchVy, guardDmg, label, color, electrifySec) => {
            if (isPvp) return;
            const enemy = eng.enemies.find((en) => en.id === enemyId && !en.killed && en.state !== 'death');
            if (!enemy) return;
            eng.subtractFighterHp(enemy, Math.max(1, Math.round(dmg)));
            enemy.flashTimer = 0.12;
            if (guardDmg > 0) enemy.guardHp = Math.max(0, enemy.guardHp - guardDmg);
            if (launchVy !== null) enemy.vy = launchVy;
            if (electrifySec) enemy.electrifiedTimer = Math.max(enemy.electrifiedTimer, electrifySec);
            eng.vfx.spawnFloatingText(enemy.x, enemy.y - 102, `${label} -${dmg}`, color, 16);
            if (enemy.hp <= 0 && !enemy.isDummy) {
              eng.handleEnemyKilled(eng.player, enemy, enemy.facing);
            }
          },
          onFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
          onCameraShake: (intensity) => {
            if (!eng.secondary) eng.shakeIntensity = Math.max(eng.shakeIntensity, intensity);
          },
        },
        envDraw
      );

      // Player basic/skill attacks on Map 1 can cut down Hanging Oil Lanterns
      if (eng.player.currentAttack && eng.mapPhysics.mapKey === 'crimson_moon') {
        eng.mapPhysics.tryHitHangingLantern(
          eng.player.x + eng.player.facing * 95,
          eng.player.y - 140,
          135,
          (tx, ty, txt, col, sz) => eng.vfx.spawnFloatingText(tx, ty, txt, col, sz)
        );
      }
      // Player attacks can smash visible Trap Setter slow traps! (PvE only)
      if (!isPvp && eng.player.currentAttack) {
        eng.hazards.damageSlowTrapsInRadius(
          eng.player.x + eng.player.facing * 75,
          eng.player.y - 24,
          110,
          (tx, ty) => {
            eng.vfx.spawnAuraRing(tx, ty - 10, 0xa3e635, 58);
            eng.vfx.spawnFloatingText(tx, ty - 86, 'PHÁ BẪY!', 0xbef264, 16);
          }
        );
      }

      // Universal Domino / Bowling Knockback (PvE only)
      if (!isPvp) {
        const dominoEvents = resolveDominoCollisions(
          eng.enemies,
          eng.mapPhysics.getClock(),
          eng.mapPhysics.dominoCooldowns,
          Math.max(18, Math.round(eng.stats.baseAtk * 0.8 * (eng.mode === 'expedition' ? (eng.mutationMods?.dominoDmgMult ?? 1) : 1)))
        );
        for (const ev of dominoEvents) {
          const victim = eng.enemies.find((en) => en.id === ev.victimId && !en.killed && en.state !== 'death');
          if (!victim) continue;
          eng.subtractFighterHp(victim, ev.damage);
          victim.guardHp = Math.max(0, victim.guardHp - ev.guardDamage);
          victim.vx = ev.vx;
          if (!ev.isBoss) {
            victim.vy = ev.vy;
            victim.state = 'knockback';
            victim.stateTime = 0;
          } else {
            victim.slowTimer = Math.max(victim.slowTimer, 1.4);
          }
          victim.flashTimer = 0.12;
          eng.vfx.spawnFloatingText(victim.x, victim.y - 108, `DOMINO! -${ev.damage}`, 0xfef08a, 17);
          if (victim.hp <= 0 && !victim.isDummy) {
            eng.handleEnemyKilled(eng.player, victim, ev.vx >= 0 ? 1 : -1);
          }
        }

        // Universal Arena Wall Bounce for non-boss enemies
        const wallLeft = eng.activeExpansionMap ? 0 : eng.arena.arenaLeft;
        const wallRight = eng.activeExpansionMap ? eng.activeExpansionMap.worldWidth : eng.arena.arenaRight;
        for (const enemy of eng.enemies) {
          const bounce = resolveWallBounce(enemy, wallLeft, wallRight);
          if (!bounce) continue;
          enemy.x = bounce.x;
          enemy.vx = bounce.bounceVx;
          enemy.vy = bounce.bounceVy;
          eng.subtractFighterHp(enemy, bounce.bonusDamage);
          enemy.flashTimer = 0.14;
          eng.shakeIntensity = Math.max(eng.shakeIntensity, 8);
          eng.vfx.spawnFloatingText(enemy.x, enemy.y - 116, `DỘI TƯỜNG! -${bounce.bonusDamage}`, 0xf97316, 17);
          if (enemy.hp <= 0 && !enemy.isDummy) {
            eng.handleEnemyKilled(eng.player, enemy, bounce.bounceVx >= 0 ? 1 : -1);
          }
        }
      }

      // Phase 5 Arena Environment: Mud/Frost-Bog, Roaming Tornadoes, Earthquakes & Visibility Weather
      if (eng.arenaEnv?.isActive() && eng.player) {
        const envScreenW = eng.app?.screen.width ?? 1280;
        const envScreenH = eng.app?.screen.height ?? 720;
        eng.arenaEnv.update(
          dt,
          {
            x: eng.player.x,
            y: eng.player.y,
            vx: eng.player.vx,
            vy: eng.player.vy,
            maxHp: eng.player.maxHp,
            grounded: playerGrounded,
            invincible: eng.player.invincibleTimer > 0,
          },
          mapEnemies,
          {
            onDamagePlayer: (dmg, launchVy, staggerSec, label, color, stunSec) => {
              if (!eng.player || eng.player.state === 'death' || eng.player.invincibleTimer > 0) return;
              const adj = eng.absorbPlayerDamageWithShield(Math.max(1, Math.round(dmg)));
              eng.subtractFighterHp(eng.player, adj);
              eng.player.flashTimer = 0.14;
              if (launchVy !== null && !eng.resistsHitReaction(eng.player)) {
                eng.player.vy = launchVy;
              }
              if (staggerSec > 0 && !eng.resistsHitReaction(eng.player)) {
                eng.player.staggerTimer = Math.max(eng.player.staggerTimer, staggerSec);
              }
              if (stunSec && stunSec > 0 && eng.player.hp > 0 && !eng.isFighterControlImmune(eng.player)) {
                const stunRes = resolvePlayerStunResist(stunSec, eng.stats.stunResistPct, battleRandom);
                if (stunRes.resisted || stunRes.stunSec <= 0) {
                  eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 134, 'KHÁNG CHOÁNG!', 0x34d399, 16);
                } else {
                  eng.player.currentAttack = null;
                  eng.player.state = 'stunned';
                  eng.player.stateTime = 0;
                  eng.player.stunTimer = Math.max(eng.player.stunTimer, stunRes.stunSec);
                  eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 138, 'CHOÁNG ĐỘNG ĐẤT!', 0xfacc15, 18);
                }
              }
              eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, `${label} -${adj}`, color, 17);
              if (eng.player.hp <= 0) {
                handleHazardPlayerKo();
              }
            },
            onDamageEnemy: (enemyId, dmg, launchVy, guardDmg, slowSec, label, color, stunSec) => {
              if (isPvp) return;
              const enemy = eng.enemies.find((en) => en.id === enemyId && !en.killed && en.state !== 'death');
              if (!enemy) return;
              eng.subtractFighterHp(enemy, Math.max(1, Math.round(dmg)));
              enemy.flashTimer = 0.12;
              if (guardDmg > 0) enemy.guardHp = Math.max(0, enemy.guardHp - guardDmg);
              if (enemy.isBoss) {
                if (slowSec > 0) enemy.bossControlSlowTimer = Math.max(enemy.bossControlSlowTimer ?? 0, slowSec);
              } else {
                if (launchVy !== null && !eng.isEnemyHardControlImmune(enemy)) enemy.vy = launchVy;
                if (slowSec > 0) enemy.slowTimer = Math.max(enemy.slowTimer, slowSec);
                if (stunSec && stunSec > 0 && enemy.hp > 0 && !eng.isFighterControlImmune(enemy) && !eng.isEnemyHardControlImmune(enemy)) {
                  enemy.currentAttack = null;
                  enemy.pendingEnemyAttack = null;
                  enemy.telegraphTimer = 0;
                  enemy.state = 'stunned';
                  enemy.stateTime = 0;
                  enemy.stunTimer = Math.max(enemy.stunTimer, stunSec);
                }
              }
              eng.vfx.spawnFloatingText(enemy.x, enemy.y - 102, `${label} -${dmg}`, color, 16);
              if (enemy.hp <= 0 && !enemy.isDummy) {
                eng.handleEnemyKilled(eng.player, enemy, enemy.facing);
              }
            },
            onCameraShake: (intensity) => {
              if (!eng.secondary) eng.shakeIntensity = Math.max(eng.shakeIntensity, intensity);
            },
            onFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
          },
          envScreenW,
          envScreenH,
          envDraw
        );
      }
    }

    // Phase 5 Real-Time Co-op LAN Sync (Host-Authoritative / Guest interpolation)
    if (!isPvp) eng.stepCoopSync(dt, draw);

    // Evaluate & draw Tử Ấn (Cinematic Finisher Execution Sigil)
    if (!isPvp && eng.player && eng.player.hp > 0 && eng.mode !== 'training') {
      eng.renderFinisherSigil(eng.findFinisherCandidate());
    } else {
      eng.finisherSigilGfx.clear();
    }

    // Render Flying Enemy (`sky_stalker`) aerial dive lock-on telegraphs
    if (!isPvp) renderFlyingEnemyTelegraphs(eng.flyingTelegraphGfx, eng.enemies, eng.clock);
    else eng.flyingTelegraphGfx.clear();
  } else {
    eng.flyingTelegraphGfx.clear();
  }

  // Track Elite Battle timer & non-blocking 50% HP Boss/Elite callout banner
  if (eng.phase === 'playing') {
    if (eng.activeBossCallout) {
      eng.activeBossCallout.remainingSec -= rawDt;
      if (eng.activeBossCallout.remainingSec <= 0) {
        eng.activeBossCallout = null;
      }
    }
    if (!eng.paused && !eng.eliteVictory && eng.mode === 'elite_battle') {
      eng.eliteRunTimer += dt;
    }
    if (!eng.paused && !eng.rescueVictory && eng.mode === 'rescue' && eng.activeRescueRun) {
      eng.activeRescueRun.elapsedSeconds += dt;
      if (eng.combo > eng.activeRescueRun.maxCombo) {
        eng.activeRescueRun.maxCombo = eng.combo;
      }
    }
    if (!eng.paused && !eng.campaignVictory && !eng.expansionVictory && !eng.eliteVictory && !eng.rescueVictory) {
      for (const e of eng.enemies) {
        if (e.killed || e.state === 'death' || e.phaseCalloutTriggered) continue;
        if (!e.isBoss && !e.isEliteCommander) continue;
        if (e.hp > 0 && e.hp / Math.max(1, e.maxHp) <= 0.5) {
          e.phaseCalloutTriggered = true;
          const calloutKey = e.eliteContractId
            ? BOSS_PHASE_CALLOUT_KEYS[e.eliteContractId]
            : BOSS_PHASE_CALLOUT_KEYS[e.archetype];
          if (calloutKey) {
            const accentHex = e.eliteContractId
              ? ELITE_CONTRACT_BY_ID[e.eliteContractId].accentHex
              : '#f97316';
            eng.activeBossCallout = {
              id: ++eng.bossCalloutSeq,
              speakerName: e.name,
              textKey: calloutKey,
              accentHex,
              remainingSec: 3.2,
            };
            sound.playAbyssRoar();
          }
          break;
        }
      }
      // Periodic eerie Boss/NPC dread whisper during Boss stages or Elite Battle
      const bossOrElite = eng.enemies.find((en) => !en.killed && en.state !== 'death' && (en.isBoss || en.isEliteCommander));
      if (bossOrElite && !eng.activeBossCallout) {
        eng.bossDreadTimer -= rawDt;
        if (eng.bossDreadTimer <= 0) {
          eng.bossDreadTimer = 7.5 + Math.random() * 5.0;
          const living = eng.enemies.filter((en) => !en.killed && en.state !== 'death');
          const speaker = living.length > 0 ? living[Math.floor(Math.random() * living.length)] : bossOrElite;
          const textKey = ENEMY_DREAD_CALLOUT_KEYS[Math.floor(Math.random() * ENEMY_DREAD_CALLOUT_KEYS.length)];
          eng.activeBossCallout = {
            id: ++eng.bossCalloutSeq,
            speakerName: speaker.name,
            textKey,
            accentHex: speaker.isEliteCommander && speaker.eliteContractId
              ? ELITE_CONTRACT_BY_ID[speaker.eliteContractId].accentHex
              : '#dc2626',
            remainingSec: 3.2,
          };
          if (Math.random() < 0.5) sound.playEnemyWhisper();
          else sound.playBossDread();
        }
      }
    }
  }

  if (eng.phase === 'playing' && !eng.coopCombat?.isGuestActive() && eng.mode !== 'training' && eng.mode !== 'duel' && eng.mode !== 'pvp_local') {
    const alive = eng.enemies.filter((e) => e.state !== 'death' && !e.killed).length;
    if (alive === 0) {
      eng.waveClearDelay += dt;
      if (eng.waveClearDelay >= 1.15) {
        eng.waveClearDelay = 0;

        if (eng.mode === 'elite_battle') {
          resolveEliteBattleVictory(eng);
          return;
        }

        if (eng.mode === 'rescue') {
          advanceOrResolveRescueBattle(eng);
          return;
        }

        if (eng.activeExpansionMap) {
          if (!eng.triggerZones.areAllZonesTriggered() || eng.spawnVortex.hasPendingSpawns()) {
            return;
          }
          eng.resolveExpansionStageVictory(
            eng.activeExpansionMap.id,
            eng.activeExpansionStage,
            eng.activeExpansionMode
          );
          return;
        }

        if (eng.mode === 'campaign') {
          if (eng.spawnVortex.hasPendingSpawns()) {
            return;
          }
          eng.spawnVortex.clear();
          const stageDef = getCampaignStageDefinition(eng.campaignMapId, eng.campaignStage);
          const rec = recordCampaignStageClear(
            eng.campaignProgress,
            eng.campaignMapId,
            eng.campaignStage,
            eng.styleFinisher.peakGrade,
            eng.runDifficulty,
          );
          eng.campaignProgress = rec.nextProgress;
          const styleMult = eng.styleFinisher.getSoulsBonusMult();
          const hcResourceMult = eng.runDifficulty === 'HARDCORE' ? HARDCORE_RULES.resourceMultiplier : 1;
          const baseReward = rec.isFirstClear ? stageDef.firstClearSouls : stageDef.repeatSouls;
          const soulsEarned = Math.round(
            baseReward * styleMult * PVE_BALANCE.stageSoulsMultiplier * eng.getNonPvpSoulsMult() * hcResourceMult
          );
          eng.souls += soulsEarned;
          const isBossClear = eng.campaignStage >= 15;
          const bossGearDrop = isBossClear ? rollBossGearDrop(eng.campaignMapId, eng.runDifficulty) : null;
          if (bossGearDrop) {
            eng.inventory.gear[bossGearDrop.gearId] = (eng.inventory.gear[bossGearDrop.gearId] ?? 0) + 1;
          }
          const campDrop = computeSpecializationMaterialDrop({
            source: 'campaign',
            mapId: eng.campaignMapId,
            stage: eng.campaignStage,
            isBoss: isBossClear,
            isHardcore: eng.runDifficulty === 'HARDCORE',
            materialsUnlocked: isSpecializationMaterialUnlocked(eng.campaignProgress),
          });
          eng.circuitCores += campDrop.cores;
          eng.crimsonRubies += campDrop.rubies;
          eng.runMaterialDrop = {
            cores: eng.runMaterialDrop.cores + campDrop.cores,
            rubies: eng.runMaterialDrop.rubies + campDrop.rubies,
          };
          const campMatNote =
            campDrop.cores > 0 || campDrop.rubies > 0
              ? ` · +${campDrop.cores} Thạch Anh +${campDrop.rubies} Hồng Ngọc`
              : '';
          if (compareStyleGrades(eng.styleFinisher.peakGrade, eng.highestStyleRank) > 0) {
            eng.highestStyleRank = eng.styleFinisher.peakGrade;
          }
          const stoneRoll = rollCelestialStoneDrop(
            eng.campaignMapId,
            eng.campaignStage,
            eng.runDifficulty,
            eng.celestialGate
          );
          if (stoneRoll.drop) {
            eng.celestialGate = stoneRoll.nextState;
            eng.recentCelestialStoneDrop = stoneRoll.drop;
          }
          eng.campaignVictory = {
            difficulty: eng.runDifficulty,
            mapId: eng.campaignMapId,
            stage: eng.campaignStage,
            soulsEarned,
            peakStyle: eng.styleFinisher.peakGrade,
            unlockedNextStage: rec.unlockedNextStage,
            unlockedNextMapId: rec.unlockedNextMapId,
            isFirstClear: rec.isFirstClear,
            gearDrop: bossGearDrop,
            materialDrop: campDrop,
            celestialStoneDrop: stoneRoll.drop,
          };
          eng.paused = true;
          const campCoopEmeralds = eng.tryAwardCoopEmeraldDrop(
            eng.campaignStage >= 15,
            true,
            eng.player?.x ?? ARENA_CENTER_X,
            eng.player?.y ?? eng.arena.groundY
          );
          eng.emitCoopCombatEndIfHost('victory', soulsEarned, `Vượt ải ${eng.campaignStage}`, campCoopEmeralds);
          sound.stopAllSkillAudio(0.1);
          eng.persistSave();
          eng.pushEvent(
            'wave',
            rec.unlockedNextMapId
              ? `VƯỢT BOSS STAGE ${eng.campaignStage} — MỞ KHÓA BẢN ĐỒ MỚI! +${soulsEarned} XU VÀNG${campMatNote}`
              : `VƯỢT STAGE ${eng.campaignStage}! +${soulsEarned} XU VÀNG${campMatNote}`
          );
          eng.emitHud(true);
          return;
        }

        if (eng.mode === 'expedition' && eng.expedition.active) {
          const curNode = eng.expedition.getCurrentNode();
          const isBossNode = curNode?.type === 'boss';
          const isEliteNode = curNode?.type === 'elite';
          const comboMeta = curNode?.hazardComboId ? EXPEDITION_HAZARD_COMBOS[curNode.hazardComboId] : null;
          const styleMult =
            eng.styleFinisher.getSoulsBonusMult() *
            eng.cursedMods.soulsMult *
            (comboMeta ? comboMeta.soulsBonusMult : 1);
          const hcExpMult = eng.runDifficulty === 'HARDCORE' ? HARDCORE_RULES.resourceMultiplier : 1;
          const roomSouls = Math.round(
            ((isBossNode ? 120 : isEliteNode ? 72 : 45) + eng.expedition.act * 18) *
              styleMult *
              eng.getNonPvpSoulsMult() *
              hcExpMult
          );
          eng.souls += roomSouls;
          const expBossGear = isBossNode ? rollBossGearDrop('expedition', eng.runDifficulty) : null;
          if (expBossGear) {
            eng.inventory.gear[expBossGear.gearId] = (eng.inventory.gear[expBossGear.gearId] ?? 0) + 1;
          }
          const matsUnlocked = isSpecializationMaterialUnlocked(eng.campaignProgress);
          const raidDrop = computeSpecializationMaterialDrop({
            source: 'expedition',
            act: eng.expedition.act,
            isBoss: isBossNode,
            isHardcore: eng.runDifficulty === 'HARDCORE',
            materialsUnlocked: matsUnlocked,
          });
          const bonusCores = matsUnlocked ? (comboMeta?.bonusCores ?? 0) : 0;
          const bonusRubies = matsUnlocked
            ? (comboMeta?.bonusRubies ?? 0) +
              (isBossNode && eng.expedition.act >= 2 && eng.expedition.cursedBoons.length > 0 ? 1 : 0)
            : 0;
          const totalRaidCores = raidDrop.cores + bonusCores;
          const totalRaidRubies = raidDrop.rubies + bonusRubies;
          eng.circuitCores += totalRaidCores;
          eng.crimsonRubies += totalRaidRubies;
          eng.runMaterialDrop = {
            cores: eng.runMaterialDrop.cores + totalRaidCores,
            rubies: eng.runMaterialDrop.rubies + totalRaidRubies,
          };
          const healAmt = Math.round((isBossNode ? 65 : 28) * eng.cursedMods.healMult);
          eng.healFighter(eng.player, healAmt);
          eng.updateExpeditionRecord();
          if (compareStyleGrades(eng.styleFinisher.peakGrade, eng.highestStyleRank) > 0) {
            eng.highestStyleRank = eng.styleFinisher.peakGrade;
          }
          const adv = eng.expedition.markCurrentNodeCleared();
          eng.persistSave();
          const matNote =
            raidDrop.cores + bonusCores > 0 || raidDrop.rubies + bonusRubies > 0
              ? ` · +${raidDrop.cores + bonusCores} Thạch Anh +${raidDrop.rubies + bonusRubies} Hồng Ngọc`
              : '';
          if (adv.runVictory) {
            const expRunEmeralds = eng.tryAwardCoopEmeraldDrop(
              true,
              true,
              eng.player?.x ?? ARENA_CENTER_X,
              eng.player?.y ?? eng.arena.groundY
            );
            eng.emitCoopCombatEndIfHost('victory', roomSouls, 'Chinh phục Đột Kích!', expRunEmeralds);
            eng.pushEvent('expedition', `CHINH PHỤC HÀNH TRÌNH ĐỘT KÍCH! +${roomSouls} XU VÀNG${matNote}`);
          } else if (adv.actCleared) {
            eng.pushEvent('expedition', `HOÀN THÀNH CHƯƠNG! MỞ KHÓA CHƯƠNG ${eng.expedition.act}!${matNote}`);
          } else {
            eng.pushEvent('expedition', `VƯỢT TẦNG! +${roomSouls} XU VÀNG${matNote} · CHỌN PHÒNG TIẾP THEO`);
          }
          if (!adv.runVictory) {
            if (isEliteNode || isBossNode || Boolean(comboMeta) || curNode?.type === 'cursed') {
              const muts = rollMutationChoices(eng.expedition.activeMutations, 3);
              if (muts.length > 0) eng.pendingMutationChoices = muts;
            }
            const choices = rollRelicChoices(eng.activeRelics, 3);
            if (choices.length > 0 && (isEliteNode || isBossNode || battleRandom() < 0.6)) {
              eng.pendingRelicChoices = choices;
            }
          }
          eng.emitHud(true);
          return;
        }

        const clearedWave = eng.wave;
        eng.wave++;
        if (eng.mode === 'survival' && eng.wave > eng.bestWave) {
          eng.bestWave = eng.wave;
        }
        if (eng.mode === 'boss_rush') {
          eng.bossRushKillsThisRun++;
          if (eng.bossRushKillsThisRun > eng.bestBossKills) {
            eng.bestBossKills = eng.bossRushKillsThisRun;
          }
        }
        if (compareStyleGrades(eng.styleFinisher.peakGrade, eng.highestStyleRank) > 0) {
          eng.highestStyleRank = eng.styleFinisher.peakGrade;
        }
        const styleMult = eng.styleFinisher.getSoulsBonusMult();
        const hcWaveMult = eng.runDifficulty === 'HARDCORE' ? HARDCORE_RULES.resourceMultiplier : 1;
        const waveBonus = Math.round(
          ((eng.mode === 'boss_rush' ? 68 : 34) + eng.wave * 11) * styleMult * eng.getNonPvpSoulsMult() * hcWaveMult
        );
        eng.souls += waveBonus;
        if (eng.mode === 'boss_rush') {
          const brGear = rollBossGearDrop('boss_rush', eng.runDifficulty);
          eng.inventory.gear[brGear.gearId] = (eng.inventory.gear[brGear.gearId] ?? 0) + 1;
        }
        const matsUnlockedNow = isSpecializationMaterialUnlocked(eng.campaignProgress);
        if (eng.mode === 'boss_rush') {
          const brDrop = computeSpecializationMaterialDrop({
            source: 'boss_rush',
            isBoss: true,
            isHardcore: eng.runDifficulty === 'HARDCORE',
            materialsUnlocked: matsUnlockedNow,
          });
          eng.circuitCores += brDrop.cores;
          eng.crimsonRubies += brDrop.rubies;
          eng.runMaterialDrop = {
            cores: eng.runMaterialDrop.cores + brDrop.cores,
            rubies: eng.runMaterialDrop.rubies + brDrop.rubies,
          };
        } else if (eng.mode === 'survival') {
          const svDrop = computeSpecializationMaterialDrop({
            source: 'survival',
            wave: clearedWave,
            isHardcore: eng.runDifficulty === 'HARDCORE',
            materialsUnlocked: matsUnlockedNow,
          });
          eng.circuitCores += svDrop.cores;
          eng.crimsonRubies += svDrop.rubies;
          eng.runMaterialDrop = {
            cores: eng.runMaterialDrop.cores + svDrop.cores,
            rubies: eng.runMaterialDrop.rubies + svDrop.rubies,
          };
        }
        eng.healFighter(eng.player, 35);
        eng.vfx.spawnFloatingText(
          eng.player.x,
          eng.player.y - 120,
          `+${waveBonus} XU VÀNG`,
          0xfde047,
          22
        );
        eng.persistSave();
        if (eng.terrain.enabled) {
          const nextWaveSeed = computeStageTerrainSeed(eng.arena.getThemeId(), 50 + eng.wave);
          eng.terrain.setupForTheme(
            eng.arena.getThemeId(),
            eng.activeModifier,
            true,
            ARENA_CENTER_X,
            nextWaveSeed
          );
          eng.syncArenaFloorAndVoidState(false);
          eng.snapFighterToVoidRockIfNeeded(eng.player);
        }
        eng.spawnModeWave(eng.wave);

        // Offer Roguelike 1-of-3 Relic Draft after Wave 1, 3, 5, 7... or after EVERY Boss in Boss Rush!
        const shouldOfferRelic =
          eng.mode === 'boss_rush' || clearedWave === 1 || clearedWave % 2 === 1;
        if (shouldOfferRelic) {
          const choices = rollRelicChoices(eng.activeRelics, 3);
          if (choices.length > 0) {
            eng.pendingRelicChoices = choices;
            eng.paused = true;
            eng.emitHud(true);
          }
        }
      }
    }
  }

  // Hitstop can make this the last visible combat pose in a catch-up batch.
  const drawWorld = draw || eng.hitstopTimer > 0;
  // High Noon lock-on reticles during Phase 1 of Denrai Q
  const lockOns: RenderableLockOn[] = [];
  const highNoonPoint = eng.player.denraiHighNoonPoint;
  if (drawWorld && eng.player.state === 'denraiHighNoon' && highNoonPoint) {
    const norm = eng.player.stateTime / Math.max(0.01, eng.player.stateDuration);
    if (norm < DENRAI_Q.recovery) {
      const prog = Math.min(1, norm / DENRAI_Q.fireStart);
      const right = eng.getDenraiHighNoonPath(eng.player, highNoonPoint, true);
      const left = eng.getDenraiHighNoonPath(eng.player, highNoonPoint, false);
      for (const e of eng.enemies) {
        if (e.hp <= 0 || e.killed || e.state === 'death' || eng.isDenraiHiddenFromViewer(e)) continue;
        if (eng.highNoonHits(e, right) || eng.highNoonHits(e, left)) {
          lockOns.push({
            x: e.x, y: e.y - 50 * e.scale, progress: prog,
            shots: eng.player.denraiHighNoonShotsFired, palette: eng.player.palette,
          });
        }
      }
    }
  }

  // Build ChinD active Animated Interlocking Chain-Spears & 10m Conical Radar Sweep
  const chains: RenderableChain[] = [];
  const ab = eng.isChindAberration();
  if (eng.chindFireChainTimer > 0) {
    const ratio = eng.chindFireChainTimer / 0.42;
    chains.push({
      x1: eng.player.joints.handR.x,
      y1: eng.player.joints.handR.y,
      x2: eng.chindFireEndX,
      y2: eng.chindFireEndY,
      fiery: true,
      aberration: ab,
      waveAmp: 15 * ratio,
      wavePhase: eng.clock * 34,
      sag: 5 * (1 - ratio),
      showSpearhead: true,
    });
  } else if (eng.characterId === 'chind' && eng.player.state === 'chindAimE') {
    // Sinuous chain looped behind ChinD's back from left hand to right hand while aiming 10m radar!
    chains.push({
      x1: eng.player.joints.handL.x,
      y1: eng.player.joints.handL.y,
      x2: eng.player.joints.handR.x - eng.player.facing * 42,
      y2: eng.player.joints.handR.y + 14,
      fiery: true,
      aberration: ab,
      waveAmp: 9,
      wavePhase: eng.clock * 14,
      sag: 24,
      showSpearhead: true,
    });
  } else if (
    eng.characterId === 'chind' &&
    eng.player.currentAttack &&
    (eng.player.state === 'chindAttack1' ||
      eng.player.state === 'chindAttack2' ||
      eng.player.state === 'chindAttack3' ||
      eng.player.state === 'chindAirAttack')
  ) {
    const norm = eng.player.stateTime / Math.max(0.01, eng.player.stateDuration);
    const ext = Math.sin(Math.min(1, norm / 0.88) * Math.PI);
    if (ext > 0.06) {
      const reach = 225 * ext * eng.stats.vfxScale;
      const ang =
        eng.player.state === 'chindAttack2'
          ? -0.44 + norm * 0.25
          : eng.player.state === 'chindAttack3'
          ? -0.85 + norm * 1.45
          : eng.player.state === 'chindAirAttack'
          ? 0.45
          : 0.04 + Math.sin(norm * Math.PI * 2) * 0.14;
      chains.push({
        x1: eng.player.joints.handR.x,
        y1: eng.player.joints.handR.y,
        x2: eng.player.joints.handR.x + Math.cos(ang) * reach * eng.player.facing,
        y2: eng.player.joints.handR.y + Math.sin(ang) * reach,
        fiery: false,
        aberration: ab,
        waveAmp: 24 * (1 - ext * 0.45),
        wavePhase: eng.clock * 26,
        sag: 18 * (1 - ext * 0.65),
        showSpearhead: true,
      });
    }
  }

  let radar: RenderableRadar | null = null;
  if (eng.player.state === 'chindAimE') {
    radar = {
      x: eng.player.x + eng.player.facing * 18,
      y: eng.player.y - 52,
      facing: eng.player.facing,
      minAngle: -0.82,
      maxAngle: 0.46,
      currentAngle: eng.getChindRadarAngle(),
      radius: CHIND_E_RANGE_PX, // Exact 10-meter (500px) cone preview!
      remainingRatio: eng.chindAimTimer / (3.0 * eng.getEffectiveDurationMult()),
    };
  }

  // Aether active 180° Sweeping Lightning Beam visual
  let lightningBeam: RenderableLightningBeam | null = null;
  if (eng.characterId === 'aether' && eng.player.state === 'aetherBeamE') {
    const originX = eng.player.joints.handR.x + Math.cos(eng.aetherBeamAngle) * 58;
    const originY = eng.player.joints.handR.y + Math.sin(eng.aetherBeamAngle) * 58;
    lightningBeam = {
      x1: originX,
      y1: originY,
      angle: eng.aetherBeamAngle,
      length: 460,
      facing: eng.player.facing,
      clock: eng.clock,
    };
  }

  // Highlight the safe retreat petal ChinD can fall back to, and show Sakura Target Reticle at mouse cursor!
  const bestPetalId = eng.findSafeSakuraPetal()?.id ?? -1;
  const sakuraCursor =
    eng.phase === 'playing' &&
    eng.characterId === 'chind' &&
    eng.sakuraPetals.length > 0 &&
    eng.hasMousePos
      ? eng.getMouseWorldPos()
      : null;

  // Render VFX & Dynamic World Projectiles
  if (drawWorld) eng.vfx.renderWorldEntities(
    eng.flyingSwords.map(
      (sw): RenderableSword => ({
        x: sw.x,
        y: sw.y,
        angle: sw.angle,
        scale: eng.stats.vfxScale,
        outerColor: eng.player.palette.slashOuter,
        midColor: eng.player.palette.slashMid,
        coreColor: eng.player.palette.slashCore,
        trail: sw.trail,
      })
    ),
    eng.thrownDaggers.map(
      (td): RenderableThrownDagger => ({
        x: td.x,
        y: td.y,
        angle: td.facing === 1 ? 0 : Math.PI,
        trail: td.trail,
      })
    ),
    eng.triangleDaggers.map(
      (d): RenderableTriangleDagger => ({
        x: d.x,
        y: d.y,
        remainingRatio: d.life / d.maxLife,
        pulse: eng.clock,
        index: d.index,
      })
    ),
    eng.bullets.map(
      (b): RenderableBullet => ({
        x: b.x,
        y: b.y,
        vx: b.vx,
        vy: b.vy,
        isCrit: b.isCrit,
        isVenom: b.isVenom,
        trail: b.trail,
      })
    ),
    eng.tossedCoins.map((c): RenderableCoin => {
      const info = eng.getCoinAngleInfo(c);
      return {
        x: c.x,
        y: c.y,
        spinAngle: c.spinAngle,
        zone: info.zone,
        reflectDirX: info.reflectDirX,
        reflectDirY: info.reflectDirY,
        remainingRatio: c.life / c.maxLife,
      };
    }),
    lockOns,
    chains,
    radar,
    eng.sakuraPetals.map(
      (pt): RenderableSakuraPetal => ({
        x: pt.x,
        y: pt.y,
        rot: pt.rot,
        size: pt.size,
        highlighted: pt.id === bestPetalId,
      })
    ),
    eng.fireWaves.map(
      (fw): RenderableFireWave => ({
        x: fw.x,
        y: fw.y,
        facing: fw.facing,
        radius: fw.radius,
        alpha: Math.max(0, fw.life / fw.maxLife),
      })
    ),
    sakuraCursor,
    eng.magicPouches.map(
      (mp): RenderableMagicPouch => ({
        x: mp.x,
        y: mp.y,
        rot: mp.rot,
        trail: mp.trail,
      })
    ),
    lightningBeam,
    eng.stormStrikes.map(
      (st): RenderableStormStrike => ({
        x: st.x,
        groundY: eng.arena.groundY,
        phase: st.phase,
        progress: Math.min(
          1,
          st.timer / Math.max(0.01, st.phase === 'telegraph' ? st.telegraphDuration : st.strikeDuration)
        ),
      })
    ),
    eng.aetherStormCloudAlpha,
    eng.camX
  );

  const reserve = eng.party?.hasSwitched ? eng.party.reserve?.characterId : null;
  for (const id of FIELD_CONTROLLERS) {
    eng[id].container.visible = id === eng.characterId || id === reserve;
  }
  eng.chindMarks.container.visible = eng.characterId === 'chind' || reserve === 'chind';
  eng.duelAi.container.visible = eng.mode === 'duel' && eng.phase === 'playing';

  if (eng.mode === 'duel' && eng.phase === 'playing' && eng.player && !chronosTimeStopped) {
    eng.updateDuelOpponent(dt, rawDt);
  }

}
