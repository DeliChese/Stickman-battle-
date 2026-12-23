import type { StickmanGameEngine } from '../engine';
import { sound } from '../audio';
import { MIN_AIR_Y } from '../engineTypes';
import { computePostureCrackDamage } from '../features/combatFeel';
import { battleRandom } from '../features/duelRandom';
import { TAKIIRO_CONFIG, type TakiiroTargetView } from './takiiro';

export function updateTakiiroRuntime(eng: StickmanGameEngine, dt: number): void {
  if (eng.characterId === 'takiiro' && eng.player) {
    const p = eng.player;
    if (p.hp <= 0 || p.state === 'death') {
      const strip = eng.takiiro.cancelMeteorQOnInterrupt();
      if (strip > 0) eng.playerShield = Math.max(0, eng.playerShield - strip);
    } else {
      const takiiroTargets: TakiiroTargetView[] = eng.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        isDeflecting: e.state === 'block' || e.state === 'kenseiParryE',
        isDashingOrBlinking:
          e.state === 'dodge' ||
          e.state === 'dash' ||
          e.state === 'kohanoBlinkF' ||
          e.state === 'kohanoEscapeR' ||
          e.state === 'nagozaeSkillE',
        state: e.state,
      }));
      const takiiroLv = eng.stats.heroLevel;
      eng.takiiro.update(
        dt,
        p.x,
        p.y,
        takiiroTargets,
        eng.getEffectiveCooldownMult(),
        {
          onBeamHit: (
            targetId,
            dmg,
            isCrit,
            passiveTriggered,
            rootSec,
            bossSlowSec,
            shredPct,
            _shredDuration,
            bonusEnergy,
            hitX,
            hitY
          ) => {
            const en = eng.enemies.find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death');
            if (!en) return;
            const shred = eng.takiiro.getTargetArmorShredPct(en.id);
            eng.applyMagicDamage(p, en, dmg, passiveTriggered, false, shred);
            if (bonusEnergy > 0) {
              eng.energy = Math.min(eng.maxEnergy, eng.energy + bonusEnergy);
            }
            if (isCrit) {
              eng.vfx.spawnImpactFlareAsset(hitX, hitY, 0x4ade80, 0.32 * eng.stats.vfxScale);
            }
            if (passiveTriggered) {
              if (en.isBoss) {
                en.slowTimer = Math.max(en.slowTimer, bossSlowSec);
                eng.vfx.spawnFloatingText(
                  en.x,
                  en.y - 118,
                  `XIỀNG TRỌNG LỰC · CHẬM 25% · -${Math.round(shredPct * 100)}% GIÁP!`,
                  0x4ade80,
                  16
                );
              } else {
                en.stunTimer = Math.max(en.stunTimer, rootSec);
                en.state = 'stunned';
                en.stateTime = 0;
                en.vx = 0;
                eng.vfx.spawnFloatingText(
                  en.x,
                  en.y - 118,
                  `TRÓI ${rootSec.toFixed(1)}s · -${Math.round(shredPct * 100)}% GIÁP!`,
                  0x4ade80,
                  17
                );
              }
              sound.playGuardBreak();
              eng.vfx.spawnAuraRing(en.x, en.y - 44, 0x22c55e, 112);
            }
          },
          onPullMoveTarget: (targetId, nx, ny) => {
            const en =
              eng.targetableEnemies().find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death') ??
              eng.enemies.find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death');
            if (!en || en.isBoss || eng.isFighterControlImmune(en) || eng.isEnemyHardControlImmune(en)) return;
            const clampedX = Math.max(eng.arena.arenaLeft + 52, Math.min(eng.arena.arenaRight - 52, nx));
            const clampedY = Math.min(eng.arena.groundY, Math.max(MIN_AIR_Y + 25, ny));
            if (eng.mode === 'pvp_local') {
              if (en.invincibleTimer > 0) return;
              eng.oceanorCarry = { x: clampedX, y: clampedY };
              en.x = clampedX;
              en.y = clampedY;
              en.vx = 0;
              en.vy = 0;
              return;
            }
            en.x = clampedX;
            en.y = clampedY;
            en.vx = 0;
            en.vy = 0;
            en.currentAttack = null;
            en.pendingEnemyAttack = null;
            en.telegraphTimer = 0;
            en.state = 'impaled';
            en.stateTime = 0;
            en.impaleTimer = 0.28;
            eng.terrain.clearFighterStanding(String(en.id));
          },
          onPullSlam: (
            targetId,
            isBoss,
            slamX,
            slamY,
            _guaranteedCrit,
            critDmgBonus,
            postureMult,
            bossSlowSec,
            cdRefundSec
          ) => {
            eng.oceanorCarry = undefined;
            const en = eng.enemies.find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death');
            if (!en) return;
            const critMult = eng.stats.critDamage + critDmgBonus;
            const raw = Math.round(
              eng.stats.baseAtk * TAKIIRO_CONFIG.eSlamDamageScale * eng.getEffectiveDamageMult() * critMult
            );
            const shred = eng.takiiro.getTargetArmorShredPct(en.id);
            eng.applyMagicDamage(p, en, raw, true, false, shred);
            const dir: 1 | -1 = en.x >= p.x ? 1 : -1;
            eng.applyEnemyPostureDamage(
              en,
              Math.round(
                computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                  eng.stats.guardBreakMult *
                  postureMult
              ),
              dir
            );
            if (isBoss && bossSlowSec > 0) {
              en.slowTimer = Math.max(en.slowTimer, bossSlowSec);
            } else {
              en.vy = -125;
            }
            if (cdRefundSec > 0) {
              eng.skillECooldown = Math.max(0, eng.skillECooldown - cdRefundSec);
              eng.vfx.spawnFloatingText(p.x, p.y - 120, `-${cdRefundSec.toFixed(1)}s CD [E]!`, 0x4ade80, 15);
            }
            eng.shakeIntensity = Math.max(eng.shakeIntensity, 13);
            sound.playHit(true);
            eng.vfx.spawnImpactFlareAsset(slamX, slamY - 46, 0x4ade80, 0.45 * eng.stats.vfxScale);
            eng.vfx.spawnFloatingText(
              en.x,
              en.y - 116,
              isBoss ? 'NÉN TRỌNG LỰC CRIT 100%!' : 'ĐẬP TRỌNG LỰC CRIT 100%!',
              0xfef08a,
              19
            );
          },
          onSphereParried: (_targetId, x, y) => {
            eng.vfx.spawnFloatingText(x, y - 40, 'ĐÃ PARRY QUẢ CẦU ĐÁ!', 0xfacc15, 17);
            sound.playPerfectDeflect(1);
          },
          onSphereMoveTarget: (targetId, nx, ny, floatActive) => {
            const en =
              eng.targetableEnemies().find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death') ??
              eng.enemies.find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death');
            if (!en || en.isBoss || eng.isFighterControlImmune(en) || eng.isEnemyHardControlImmune(en)) return;
            const clampedX = Math.max(eng.arena.arenaLeft + 52, Math.min(eng.arena.arenaRight - 52, nx));
            const clampedY = Math.min(eng.arena.groundY, Math.max(MIN_AIR_Y + 25, ny));
            if (eng.mode === 'pvp_local') {
              if (en.invincibleTimer > 0) return;
              if (floatActive) eng.oceanorCarry = { x: clampedX, y: clampedY };
            }
            en.x = clampedX;
            en.y = clampedY;
            if (floatActive) {
              en.vx = 0;
              en.vy = 0;
              if (eng.mode !== 'pvp_local') {
                en.state = 'impaled';
                en.impaleTimer = Math.max(en.impaleTimer, 0.25);
                eng.terrain.clearFighterStanding(String(en.id));
              }
            }
          },
          onSphereDetonate: (centerX, centerY, radius, primaryId, _isBossPrimary, dmgMult, stunSec, bossSlowSec) => {
            eng.oceanorCarry = undefined;
            const baseRaw = Math.round(
              eng.stats.baseAtk *
                TAKIIRO_CONFIG.rSphereDamageScale *
                eng.getEffectiveDamageMult() *
                dmgMult
            );
            for (const en of eng.targetableEnemies()) {
              if (en.id !== primaryId && Math.hypot(en.x - centerX, en.y - centerY) > radius) continue;
              const shred = eng.takiiro.getTargetArmorShredPct(en.id);
              const isCrit = battleRandom() < eng.stats.critRate;
              const raw = isCrit ? Math.round(baseRaw * eng.stats.critDamage) : baseRaw;
              eng.applyMagicDamage(p, en, raw, true, false, shred);
              const dir: 1 | -1 = en.x >= centerX ? 1 : -1;
              eng.applyEnemyPostureDamage(
                en,
                Math.round(
                  computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                    eng.stats.guardBreakMult *
                    1.35
                ),
                dir
              );
              if (en.isBoss) {
                en.slowTimer = Math.max(en.slowTimer, bossSlowSec > 0 ? bossSlowSec : TAKIIRO_CONFIG.rSphereBossSlowDuration);
              } else if (stunSec > 0) {
                en.stunTimer = Math.max(en.stunTimer, stunSec);
                en.state = 'stunned';
                en.stateTime = 0;
              }
            }
            eng.shakeIntensity = Math.max(eng.shakeIntensity, 16);
            sound.playGuardBreak();
            eng.vfx.spawnAuraRing(centerX, centerY - 22, 0x22c55e, radius);
            eng.vfx.spawnFloatingText(centerX, centerY - 114, 'QUẢ CẦU ĐÁ HẮC DIỆN THẠCH!', 0x4ade80, 19);
          },
          onZeroGZoneTick: (zoneX, zoneY, radius, tickDt) => {
            for (const en of eng.targetableEnemies()) {
              if (en.isBoss) continue;
              // PvP counterplay: dashes/blinks escape the Zero-G Zone cleanly!
              if (
                en.state === 'dodge' ||
                en.state === 'kohanoBlinkF' ||
                en.state === 'kohanoEscapeR' ||
                en.state === 'nagozaeSkillE'
              ) {
                continue;
              }
              const dist = Math.abs(en.x - zoneX);
              if (dist <= radius) {
                const targetLiftY = zoneY - 82;
                if (en.y > targetLiftY) {
                  en.y = Math.max(targetLiftY, en.y - 165 * tickDt);
                }
                en.vy = Math.min(en.vy, 0);
                en.vx *= Math.pow(0.84, tickDt * 60);
                en.slowTimer = Math.max(en.slowTimer, 0.35);
              }
            }
          },
          onMeteorImpact: (zoneX, zoneY, radius, dmgMult, applyFullShred, shredPct, shredDuration) => {
            const baseRaw = Math.round(
              eng.stats.baseAtk *
                TAKIIRO_CONFIG.qMeteorDamageScale *
                eng.getEffectiveDamageMult() *
                dmgMult
            );
            for (const en of eng.targetableEnemies()) {
              if (Math.abs(en.x - zoneX) > radius + 34) continue;
              if (applyFullShred) {
                eng.takiiro.applyPassiveShredDirect(en.id, en.x, en.y, shredPct, shredDuration);
              }
              const shred = eng.takiiro.getTargetArmorShredPct(en.id);
              const isCrit = battleRandom() < eng.stats.critRate;
              const raw = isCrit ? Math.round(baseRaw * eng.stats.critDamage) : baseRaw;
              // Red Unblockable Meteor crashes right through guard!
              en.guardHp = Math.max(0, en.guardHp - Math.round(en.maxGuardHp * 0.48));
              eng.applyMagicDamage(p, en, raw, true, false, shred);
              const dir: 1 | -1 = en.x >= zoneX ? 1 : -1;
              eng.applyEnemyPostureDamage(
                en,
                Math.round(
                  computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                    eng.stats.guardBreakMult *
                    1.65
                ),
                dir
              );
              if (en.isBoss) {
                en.slowTimer = Math.max(en.slowTimer, 2.0);
              } else {
                en.vy = -210;
              }
            }
            eng.shakeIntensity = Math.max(eng.shakeIntensity, 22);
            sound.playGuardBreak();
            eng.vfx.spawnAuraRing(zoneX, zoneY - 22, 0x22c55e, radius * 1.25);
            eng.vfx.spawnAuraRing(zoneX, zoneY - 22, 0xa855f7, radius * 0.9);
            eng.vfx.spawnFloatingText(zoneX, zoneY - 128, 'THIÊN THẠCH VÔ TRỌNG!!', 0x4ade80, 22);
          },
          onQEnded: (stripShieldAmount) => {
            if (stripShieldAmount > 0) {
              eng.playerShield = Math.max(0, eng.playerShield - stripShieldAmount);
            }
            eng.cinematicMotion.setTakiiroUltVision(false, TAKIIRO_CONFIG.qVisionZoomDivisor);
          },
          onRBuffExpired: (cooldownSec) => {
            eng.pushEvent('takiiro', `HẾT LỰC TRƯỜNG [R] — HỒI ${cooldownSec.toFixed(0)}s!`);
          },
        },
        true,
        eng.clock
      );

      // Keep Takii-ro smoothly levitating during [Q] Weightless Meteor (vulnerable; NOT invincible!)
      if (eng.takiiro.meteorQ) {
        p.y = eng.takiiro.meteorQ.levitateY;
        p.vy = 0;
        p.vx *= Math.pow(0.86, dt * 60);
      }
      // Lv.4 passive: +5% Lifesteal while [R] is active applies automatically in applyMagicDamage / applyMeleeHit!
      void takiiroLv;
    }
  }
}
