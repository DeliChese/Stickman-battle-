import { rescueParty } from './soloParty';
import type { StickmanGameEngine } from '../engine';
import { StageTerrainCallbacks, PillarEffectKind, ExplosiveProp } from './stageTerrain';
import { sound } from '../audio';
import { blockRevival } from './revivalRules';
import { VOID_TOWER_DAMAGE_MULTIPLIER } from './voidTowerHazard';
import { COMBAT_RESOLVE } from './combatResolve';

export function terRt_buildTerrainCallbacks(eng: StickmanGameEngine) : StageTerrainCallbacks {

  const isPvp = eng.mode === 'pvp_local';
  return {
    onWallCrash: (targetId, pillarX, pillarY, bounceVx, bonusDamage, _effectKind, shattered) => {
      if (isPvp) return;
      const target = eng.enemies.find((e) => String(e.id) === targetId && e.state !== 'death');
      if (!target || !eng.player) return;
      const scaledDmg = Math.round(bonusDamage * eng.getEffectiveDamageMult());
      target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - scaledDmg);
      eng.recordPlayerDamageOut(target, scaledDmg, 'wallcrash');
      target.flashTimer = 0.16;
      target.guardHp = Math.max(0, target.guardHp - 75);
      target.vx = bounceVx;
      target.vy = -210;
      if (target.isBoss) {
        // Boss immune to hard stun/pull per project rules — apply slow + guard break instead
        target.slowTimer = Math.max(target.slowTimer, 2.2);
      } else {
        target.state = 'stunned';
        target.stunTimer = Math.max(target.stunTimer, shattered ? 1.25 : 0.78);
      }
      sound.playWallCrash(shattered);
      eng.shakeIntensity = Math.max(eng.shakeIntensity, shattered ? 20 : 13);
      eng.hitstopTimer = Math.max(eng.hitstopTimer, shattered ? 0.085 : 0.05);
      eng.vfx.spawnAuraRing(pillarX, pillarY - 56, shattered ? 0xf97316 : 0xfacc15, shattered ? 155 : 105);
      eng.vfx.spawnFloatingText(
        target.x,
        target.y - 122,
        shattered ? `VỠ TRỤ! +${scaledDmg}` : `WALL CRASH! +${scaledDmg}`,
        shattered ? 0xf97316 : 0xfef08a,
        shattered ? 22 : 19
      );
      eng.styleFinisher.wallCrashes += 1;
      const styleRes = eng.styleFinisher.registerMove(
        shattered ? 'pillar_shatter' : 'wall_crash',
        shattered ? 135 : 95,
        shattered ? 'PHÁ VỠ ĐỊA HÌNH!' : 'WALL CRASH!',
        true
      );
      if (styleRes.promoted) {
        sound.playStyleUp(eng.styleFinisher.getGradeIndex());
      }
      eng.styleFinisher.triggerImpactFrame(
        shattered ? 0.095 : 0.065,
        shattered,
        bounceVx > 0 ? 0.28 : -0.28,
        shattered ? 0xf97316 : 0xfacc15
      );
      eng.pushEvent('wallCrash', shattered ? 'PHÁ VỠ TRỤ ĐẤU TRƯỜNG!' : 'WALL CRASH!');
      if (target.hp <= 0 && !target.isDummy) {
        eng.handleEnemyKilled(eng.player, target, bounceVx >= 0 ? 1 : -1);
      }
    },
    onPillarShatterEffect: (x, y, effectKind: PillarEffectKind) => {
      if (!eng.player || isPvp) return;
      const dmgMult = eng.getEffectiveDamageMult();
      if (effectKind === 'ember_blast') {
        eng.vfx.spawnAuraRing(x, y - 48, 0xf43f5e, 195);
        for (const en of eng.enemies) {
          if (en.state === 'death') continue;
          if (Math.abs(en.x - x) <= 215) {
            const burnDmg = Math.round(42 * dmgMult);
            en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - burnDmg);
            en.burnTimer = Math.max(en.burnTimer, 3.2);
            if (14 >= en.burnDps) en.burnOwner = undefined;
            en.burnDps = Math.max(en.burnDps, 14);
            en.flashTimer = 0.12;
            eng.vfx.spawnFloatingText(en.x, en.y - 96, `BÙNG CHÁY ${burnDmg}`, 0xfb7185, 16);
            if (en.hp <= 0 && !en.isDummy) eng.handleEnemyKilled(eng.player, en, en.x >= x ? 1 : -1);
          }
        }
      } else if (effectKind === 'sakura_updraft') {
        eng.vfx.spawnAuraRing(x, y - 40, 0xf472b6, 170);
        for (const en of eng.enemies) {
          if (en.state === 'death' || en.isBoss) continue;
          if (Math.abs(en.x - x) <= 185) {
            en.vy = -540;
            en.flashTimer = 0.1;
          }
        }
        if (Math.abs(eng.player.x - x) <= 185) {
          eng.player.vy = Math.min(eng.player.vy, -560);
          eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 115, 'LUỒNG GIÓ ANH ĐÀO!', 0xf9a8d4, 17);
        }
      } else if (effectKind === 'thunder_chain') {
        const targets = eng.enemies
          .filter((e) => e.state !== 'death' && Math.abs(e.x - x) <= 340)
          .slice(0, 3);
        let prevX = x;
        let prevY = y - 56;
        for (const en of targets) {
          const arcDmg = Math.round(48 * dmgMult);
          en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - arcDmg);
          en.flashTimer = 0.14;
          en.slowTimer = Math.max(en.slowTimer, 1.8);
          eng.vfx.spawnBlinkBeam(prevX, prevY, en.x, en.y - 48, 0x38bdf8, 0xe0f2fe);
          eng.vfx.spawnFloatingText(en.x, en.y - 98, `LÔI XÍCH ${arcDmg}`, 0x7dd3fc, 17);
          prevX = en.x;
          prevY = en.y - 48;
          if (en.hp <= 0 && !en.isDummy) eng.handleEnemyKilled(eng.player, en, en.x >= x ? 1 : -1);
        }
      } else if (effectKind === 'molten_pool') {
        eng.vfx.spawnAuraRing(x, y - 24, 0xf97316, 185);
        for (const en of eng.enemies) {
          if (en.state === 'death') continue;
          if (Math.abs(en.x - x) <= 175) {
            en.burnTimer = Math.max(en.burnTimer, 4.0);
            if (18 >= en.burnDps) en.burnOwner = undefined;
            en.burnDps = Math.max(en.burnDps, 18);
            en.slowTimer = Math.max(en.slowTimer, 1.6);
          }
        }
      } else if (effectKind === 'void_vortex') {
        eng.vfx.spawnAuraRing(x, y - 56, 0xa855f7, 210);
        for (const en of eng.enemies) {
          if (en.state === 'death') continue;
          const dx = x - en.x;
          if (Math.abs(dx) <= 290) {
            if (!en.isBoss) {
              en.x += Math.sign(dx) * Math.min(Math.abs(dx) * 0.62, 135);
              en.vy = -240;
            } else {
              en.slowTimer = Math.max(en.slowTimer, 2.0);
            }
            const voidDmg = Math.round(36 * dmgMult);
            en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - voidDmg);
            en.flashTimer = 0.12;
            eng.vfx.spawnFloatingText(en.x, en.y - 96, `HƯ KHÔNG ${voidDmg}`, 0xd8b4fe, 16);
            if (en.hp <= 0 && !en.isDummy) eng.handleEnemyKilled(eng.player, en, en.x >= x ? 1 : -1);
          }
        }
      }
    },
    onHazardStrike: (kind, x, width, damage, hitsPlayerToo) => {
      const half = width * 0.5;
      const color = kind === 'lightning' ? 0x38bdf8 : 0xf97316;
      eng.vfx.spawnAuraRing(x, eng.arena.groundY - 40, color, Math.max(90, half * 1.15));
      if (!eng.secondary) eng.shakeIntensity = Math.max(eng.shakeIntensity, kind === 'molten_pool' ? 4 : 11);
      if (!isPvp) for (const en of eng.enemies) {
        if (en.state === 'death') continue;
        if (Math.abs(en.x - x) <= half + 24 && Math.abs(en.y - eng.arena.groundY) <= (kind === 'molten_pool' ? 28 : 190)) {
          const eDmg = Math.round(damage * 1.15);
          en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - eDmg);
          en.flashTimer = 0.1;
          if (kind === 'geyser' && !en.isBoss) en.vy = -420;
          eng.vfx.spawnFloatingText(en.x, en.y - 90, `${eDmg}`, color, 15);
          if (en.hp <= 0 && !en.isDummy && eng.player) {
            eng.handleEnemyKilled(eng.player, en, 1);
          }
        }
      }
      if (
        hitsPlayerToo &&
        eng.player &&
        !(kind === 'molten_pool' && eng.isTakayoRobot(eng.player)) &&
        !eng.isDenraiStealthed(eng.player) &&
        eng.player.hp > 0 &&
        eng.player.invincibleTimer <= 0 &&
        Math.abs(eng.player.x - x) <= half &&
        Math.abs(eng.player.y - eng.arena.groundY) <= (kind === 'molten_pool' ? 24 : 155)
      ) {
        const finalDmg = eng.absorbPlayerDamageWithShield(damage);
        eng.player.hp = Math.max(0, eng.player.hp - finalDmg);
        eng.player.flashTimer = 0.12;
        eng.spawnDamageNumber(eng.player.x, eng.player.y - 96, damage, { kind: 'playerHit' });
        if (finalDmg > 0) {
          eng.styleFinisher.onPlayerHit();
        }
        if (eng.player.hp <= 0) {
          if (isPvp) {
            eng.startLocalPvpKnockout(eng.player);
            eng.pvpSync.notifyLocalPlayerKo();
            return;
          }
          if (rescueParty(eng)) return;
          eng.phase = 'gameover';
          eng.slowMoTimer = 0.45;
          sound.stopAllSkillAudio(0.12);
          eng.syncBgmScene();
          eng.emitHud(true);
        }
      }
    },
    onUpdraftLaunch: (targetId, boostVy) => {
      if (eng.player && String(eng.player.id) === targetId) {
        if (eng.player.vy > boostVy * 0.5) {
          eng.player.vy = boostVy;
        }
      }
    },
    onJumpPadLaunch: (targetId, padX, padY, boostVy, color) => {
      const fighter =
        eng.player && String(eng.player.id) === targetId
          ? eng.player
          : isPvp
          ? undefined
          : eng.enemies.find((e) => String(e.id) === targetId && e.state !== 'death');
      if (!fighter) return;
      fighter.vy = boostVy;
      fighter.y = Math.min(fighter.y, padY - 6);
      fighter.airComboUsed = false;
      fighter.airSkillUsed = false;
      if (!fighter.currentAttack && fighter.state !== 'stunned' && fighter.state !== 'knockback') {
        fighter.state = 'jump';
        fighter.stateTime = 0;
      }
      sound.playJump();
      sound.playDash(true);
      eng.vfx.spawnAuraRing(padX, padY - 8, color, 92);
      eng.vfx.spawnDust(padX, padY, 0, 9);
      if (fighter.isPlayer) {
        eng.vfx.spawnFloatingText(padX, padY - 68, 'BẬT NHẢY!', color, 16);
      }
    },
    onExplosiveDetonate: (prop: ExplosiveProp, triggeredByKnockback: boolean) => {
      if (!eng.player) return;
      const dmgMult = eng.getEffectiveDamageMult();
      const blastRadius = 225;
      const baseBlastDmg = Math.round((triggeredByKnockback ? 74 : 58) * dmgMult);

      sound.playUltimateBlast();
      eng.shakeIntensity = Math.max(eng.shakeIntensity, 21);
      eng.hitstopTimer = Math.max(eng.hitstopTimer, 0.065);
      eng.vfx.spawnAuraRing(prop.x, prop.y - 26, prop.primaryColor, blastRadius);
      eng.vfx.spawnGroundExplosion(prop.x, prop.y, 1, eng.player.palette, true, 1.05);
      eng.vfx.spawnFloatingText(prop.x, prop.y - 108, `${prop.name.toUpperCase()} NỔ!`, prop.glowColor, 21);

      const stRes = eng.styleFinisher.registerMove(
        `explosive_${prop.kind}`,
        triggeredByKnockback ? 125 : 95,
        'KÍCH NỔ ĐỊA HÌNH!',
        true
      );
      if (stRes.promoted) {
        sound.playStyleUp(eng.styleFinisher.getGradeIndex());
      }
      eng.styleFinisher.triggerImpactFrame(0.075, false, 0.24, prop.primaryColor);
      eng.pushEvent('wallCrash', `${prop.name} PHÁT NỔ!`);

      if (prop.kind === 'void_orb') {
        eng.energy = Math.min(eng.maxEnergy, eng.energy + 22);
        eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 122, '+22 NĂNG LƯỢNG Q!', 0xd8b4fe, 18);
      }

      for (const en of (isPvp ? [] : eng.enemies)) {
        if (en.state === 'death' || en.killed) continue;
        const dist = Math.hypot(en.x - prop.x, en.y - 40 - (prop.y - 26));
        if (dist > blastRadius) continue;

        en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - baseBlastDmg);
        en.flashTimer = 0.16;
        en.guardHp = Math.max(0, en.guardHp - 65);
        const dir: 1 | -1 = en.x >= prop.x ? 1 : -1;

        if (prop.kind === 'fire_keg' || prop.kind === 'magma_core') {
          en.burnTimer = Math.max(en.burnTimer, 3.6);
          if (16 >= en.burnDps) en.burnOwner = undefined;
          en.burnDps = Math.max(en.burnDps, 16);
          if (!en.isBoss) {
            en.vx = dir * 320;
            en.vy = -260;
          }
        } else if (prop.kind === 'sakura_lantern') {
          if (!en.isBoss) {
            en.vy = -560;
            en.vx = dir * 160;
          } else {
            en.slowTimer = Math.max(en.slowTimer, 1.8);
          }
        } else if (prop.kind === 'tesla_coil') {
          eng.vfx.spawnBlinkBeam(prop.x, prop.y - 36, en.x, en.y - 48, 0x38bdf8, 0xe0f2fe);
          if (en.isBoss) {
            en.slowTimer = Math.max(en.slowTimer, 2.2);
          } else {
            en.state = 'stunned';
            en.stateTime = 0;
            en.stunTimer = Math.max(en.stunTimer, 1.4);
          }
        } else if (prop.kind === 'void_orb') {
          if (en.isBoss) {
            en.slowTimer = Math.max(en.slowTimer, 2.2);
          } else {
            const pullDx = prop.x - en.x;
            en.x += Math.sign(pullDx) * Math.min(Math.abs(pullDx) * 0.65, 130);
            en.vy = -260;
          }
        }

        eng.spawnDamageNumber(en.x, en.y - 96 * en.scale, baseBlastDmg, { kind: 'burn', heavy: true });
        if (en.hp <= 0 && !en.isDummy) {
          eng.handleEnemyKilled(eng.player, en, dir);
        }
      }
    },
    onVoidTowerTelegraphStart: (towerX, crownY) => {
      sound.playUltimateCharge();
      eng.vfx.spawnAuraRing(towerX, crownY, 0xc084fc, 165);
      eng.screenFlashColor = 0xa855f7;
      eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.14);
      eng.pushEvent('wave', '⚡ THÁP HƯ KHÔNG TỤ SÉT TÍM — DI CHUYỂN TRONG 2 GIÂY!');
    },
    onVoidTowerLightningStrike: (targetX, targetY, radius) => {
      sound.playUltimateBlast();
      eng.shakeIntensity = Math.max(eng.shakeIntensity, 24);
      eng.screenFlashColor = 0xc084fc;
      eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.32);
      eng.vfx.spawnAuraRing(targetX, targetY - 24, 0xe879f9, radius * 1.15);
      eng.vfx.spawnAuraRing(targetX, targetY - 24, 0x9333ea, radius * 0.72);
      eng.vfx.spawnFloatingText(targetX, targetY - 125, '⚡ SÉT TÍM HƯ KHÔNG!', 0xf0abfc, 22);

      // Strikes BOTH living enemies/Boss AND the player if caught in the pinned blast zone!
      if (!isPvp) for (const en of eng.enemies) {
        if (en.state === 'death' || en.killed) continue;
        const distX = Math.abs(en.x - targetX);
        const distY = Math.abs(en.y - targetY);
        if (distX > radius + 24 || distY > 175) continue;

        if (eng.terrain.voidRocks.lightningCover(eng.terrain.voidTower.towerX,
          eng.terrain.voidTower.crownY, en.x, en.y - 48)) continue;
        blockRevival(en);
        const dmg = VOID_TOWER_DAMAGE_MULTIPLIER * (en.isBoss
          ? Math.round(Math.max(115, Math.min(240, en.maxHp * 0.14)))
          : Math.round(Math.max(95, Math.min(210, en.maxHp * 0.28))));
        const dir: 1 | -1 = en.x >= targetX ? 1 : -1;
        en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - dmg);
        en.flashTimer = 0.2;
        en.currentAttack = null;
        en.pendingEnemyAttack = null;
        if (en.isBoss) {
          // Bosses resist hard stun -> apply heavy slow + stagger + knockback
          en.slowTimer = Math.max(en.slowTimer, 2.4);
          en.staggerTimer = Math.max(en.staggerTimer, 0.85);
          en.vx = dir * 220;
          en.vy = -125;
          eng.vfx.spawnFloatingText(en.x, en.y - 118, `CHOÁNG PHÁ THẾ -${dmg}`, 0xe879f9, 18);
        } else {
          en.state = 'stunned';
          en.stateTime = 0;
          en.stunTimer = Math.max(en.stunTimer, 1.6);
          en.vx = dir * 420;
          en.vy = -220;
          eng.vfx.spawnFloatingText(en.x, en.y - 112, `CHOÁNG -${dmg}`, 0xf0abfc, 18);
        }
        if (en.hp <= 0 && !en.isDummy && eng.player) {
          eng.handleEnemyKilled(eng.player, en, dir);
        }
      }

      if (
        eng.player &&
        eng.player.hp > 0 &&
        eng.player.state !== 'death' &&
        eng.player.invincibleTimer <= 0
      ) {
        if (eng.isDenraiStealthed(eng.player)) return;
        const pDistX = Math.abs(eng.player.x - targetX);
        const pDistY = Math.abs(eng.player.y - targetY);
        if (pDistX <= radius + 16 && pDistY <= 165 &&
          !eng.terrain.voidRocks.lightningCover(eng.terrain.voidTower.towerX,
            eng.terrain.voidTower.crownY, eng.player.x, eng.player.y - 48)) {
          if ((eng.player.immortalTimer ?? 0) > 0 || (eng.teamSupportBuffs?.immortalTimer ?? 0) > 0) {
            eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 48, 0xfef08a, 118);
            eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 126, 'BẤT TỬ — CHẶN SÉT HƯ KHÔNG!', 0xfef08a, 20);
            return;
          }
          if (eng.tryChindSubstitute()) return;
          blockRevival(eng.player);
          eng.voidLives = 0;
          eng.pushEvent('wave', 'SÉT HƯ KHÔNG: CẤM HỒI SINH ĐẾN HẾT MAP!');
          const rawDmg = VOID_TOWER_DAMAGE_MULTIPLIER * Math.round(Math.max(48, Math.min(115, eng.player.maxHp * 0.24)));
          const finalDmg = eng.absorbPlayerDamageWithShield(rawDmg);
          const kbDir: 1 | -1 = eng.player.x >= targetX ? 1 : -1;
          const kb = eng.computePlayerEdgeAwareKnockback(eng.player, kbDir * 460, -235);
          eng.player.hp = Math.max(0, eng.player.hp - finalDmg);
          eng.player.flashTimer = 0.22;
          const resistsFlinch = eng.resistsHitReaction(eng.player);
          if (!resistsFlinch) {
            eng.player.vx = kb.vx;
            eng.player.vy = kb.vy;
          }
          eng.spawnDamageNumber(eng.player.x, eng.player.y - 102, rawDmg, {
            kind: 'playerHit',
            heavy: true,
          });
          if (finalDmg > 0) {
            eng.styleFinisher.onPlayerHit();
          }
          if (eng.player.hp <= 0) {
            if (isPvp) {
              eng.startLocalPvpKnockout(eng.player);
              eng.pvpSync.notifyLocalPlayerKo();
              return;
            }
            eng.player.state = 'knockback';
            eng.player.stateTime = 0;
            eng.player.stateDuration = 0.7;
            if (rescueParty(eng)) return;
            eng.phase = 'gameover';
            eng.slowMoTimer = 0.45;
            sound.stopAllSkillAudio(0.12);
            eng.syncBgmScene();
            eng.emitHud(true);
          } else if (!resistsFlinch) {
            eng.player.currentAttack = null;
            eng.player.state = 'stunned';
            eng.player.stateTime = 0;
            eng.player.stunTimer = Math.max(eng.player.stunTimer, 1.35);
            eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 128, '⚡ CHOÁNG SÉT TÍM!', 0xf0abfc, 20);
          }
        }
      }
    },
  };
}

export function terRt_updateNaturalHazards(eng: StickmanGameEngine, dt: number) : void {

  if (eng.mode === 'training' || eng.mode === 'duel' || eng.mode === 'pvp_local') return;
  if (eng.player.hp <= 0 || eng.player.state === 'death') return;
  const tick = eng.terrain.natural.update(dt, eng.player);
  // Two-way hazard: enemies lured or knocked into active natural hazard zones also suffer penalties
  const enemyHits = eng.terrain.natural.collectEnemyZoneHits(eng.enemies);
  if (enemyHits) {
    for (const eid of enemyHits.enemyIds) {
      const enemy = eng.enemies.find((en) => en.id === eid && !en.killed && en.state !== 'death');
      if (!enemy) continue;
      if (enemyHits.kind === 'blight') {
        const dmg = Math.max(8, Math.round(enemy.maxHp * (enemy.isBoss ? 0.03 : 0.09)));
        eng.subtractFighterHp(enemy, dmg);
        eng.vfx.spawnFloatingText(enemy.x, enemy.y - 102, `ĐỘC KHÍ -${dmg}`, 0x4ade80, 15);
        if (enemy.hp <= 0 && !enemy.isDummy) eng.handleEnemyKilled(eng.player, enemy, enemy.facing);
      } else if (enemyHits.kind === 'corrosion') {
        enemy.guardHp = Math.max(0, enemy.guardHp - (enemy.isBoss ? 25 : 40));
        eng.vfx.spawnFloatingText(enemy.x, enemy.y - 102, 'ĂN MÒN!', 0xfbbf24, 15);
      } else {
        enemy.slowTimer = Math.max(enemy.slowTimer, 3.5);
        enemy.combatWeakenTimer = Math.max(enemy.combatWeakenTimer, 3.5);
        eng.vfx.spawnFloatingText(enemy.x, enemy.y - 102, 'SUY YẾU!', 0xc084fc, 15);
      }
    }
  }
  if (eng.isDenraiStealthed(eng.player)) return;
  const drain = tick.energy * (eng.hasTactic('a_2a') ? 0.7 : 1);
  eng.energy = Math.max(0, eng.energy - drain);
  if (eng.characterId === 'mujinkafu') eng.mujinkafu.mana = Math.max(0, eng.mujinkafu.mana - drain);
  if (tick.hpRatio <= 0) return;
  eng.clearChindPetalsOnHit();
  const damage = eng.player.maxHp * tick.hpRatio * eng.hazardDamageMultiplier() *
    ((eng.player.combatResolveTimer ?? 0) > 0 ? COMBAT_RESOLVE.damageMultiplier : 1);
  eng.player.hp = Math.max(0, eng.player.hp - damage);
  if (eng.player.hp <= 0) {
    eng.player.currentAttack = null;
    eng.player.state = 'death';
    eng.player.stateTime = 0;
    if (rescueParty(eng)) return;
    eng.phase = 'gameover';
    eng.slowMoTimer = 0.45;
    sound.stopAllSkillAudio(0.12);
    eng.pushEvent('ko', 'GỤC NGÃ TRONG ĐỘC KHÍ!');
    eng.syncBgmScene();
    eng.emitHud(true);
  }
}
