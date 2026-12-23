import type { StickmanGameEngine } from '../../engine';
import type { Vec2 } from '../../types';
import type { SonLamShotPath } from '../sonLam';
import { sound } from '../../audio';
import { PLAYER_ATTACKS } from '../../attacks';


import type { VeldrisUpdateContext } from '../veldris';
import { w1_applyNewHeroDirectDamage } from './wave1HostFactory';

export function w2_hideHuyiyangAimPreview(eng: StickmanGameEngine) : boolean {

  return eng.mode === 'pvp_local' && eng.secondary;
}

export function w2_buildHuyiyangCtx(eng: StickmanGameEngine, mouseWorld: Vec2) {

  const p = eng.player;
  return {
    hideAimPreview: w2_hideHuyiyangAimPreview(eng),
    playerX: p.x,
    playerY: p.y,
    playerFacing: p.facing,
    handPos: { x: p.joints.handR.x, y: p.joints.handR.y },
    mouseWorld,
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    qReady: eng.phase === 'playing' && eng.energy >= eng.maxEnergy && eng.skillQCooldown <= 0,
    dealFirecrackerDamage: (
      enemyId: number,
      rawDmg: number,
      kbX: number,
      kbY: number,
      stunSec: number,
      heavy: boolean,
      guardBreak: boolean,
      tag?: string
    ) => {
      w1_applyNewHeroDirectDamage(eng, enemyId, rawDmg, kbX, kbY, stunSec, heavy, { guardBreak, tag });
    },
    applyBurnDot: (enemyId: number, durationSec: number, dps: number) => {
      const en = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (!en) return;
      en.burnTimer = Math.max(en.burnTimer, durationSec);
      if (dps >= en.burnDps) en.burnOwner = eng.characterId;
      en.burnDps = Math.max(en.burnDps, dps);
    },
    reduceSkillECooldown: (sec: number) => {
      eng.skillECooldown = Math.max(0, eng.skillECooldown - sec);
    },
    addEnergy: (amt: number) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
    },
    addShake: (a: number) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    spawnAuraRing: (x: number, y: number, c: number, r: number) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label: string) => eng.pushEvent('huyiyang', label),
    playCrackerPop: (big: boolean) => sound.playFirecrackerPop(big),
    playFireworkLaunch: () => sound.playFireworkLaunch(),
    playFireworkBurst: () => sound.playFireworkBurst(),
  };
}

export function w2_buildKenseiCtx(eng: StickmanGameEngine, mouseWorld: Vec2) {

  const p = eng.player;
  return {
    playerX: p.x,
    playerY: p.y,
    playerFacing: p.facing,
    mouseWorld,
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    dealKenseiDamage: (
      enemyId: number,
      rawDmg: number,
      kbX: number,
      kbY: number,
      stunSec: number,
      heavy: boolean,
      guardBreak: boolean,
      tag?: string
    ) => {
      w1_applyNewHeroDirectDamage(eng, enemyId, rawDmg, kbX, kbY, stunSec, heavy, { isPhysical: true, guardBreak, tag });
    },
    slowBoss: (enemyId: number, durationSec: number, _slowFactor: number) => {
      const en = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (en) en.slowTimer = Math.max(en.slowTimer, durationSec);
    },
    resetSkillECooldown: () => {
      eng.skillECooldown = 0;
    },
    addEnergy: (amt: number) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
    },
    triggerSlowMo: (dur: number) => {
      eng.slowMoTimer = Math.max(eng.slowMoTimer, dur);
    },
    triggerCounterSlashState: (facing: 1 | -1) => {
      p.facing = facing;
      p.invincibleTimer = Math.max(p.invincibleTimer, 0.32);
      eng.beginAttack(p, PLAYER_ATTACKS.kenseiCounterSlash);
    },
    addShake: (a: number) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    triggerScreenFlash: (color: number, alpha: number) => {
      eng.screenFlashColor = color;
      eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, alpha);
    },
    spawnAuraRing: (x: number, y: number, c: number, r: number) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label: string) => eng.pushEvent('kensei', label),
    playParryClang: () => sound.playKenseiParry(),
    playVacuumSlash: (heavy: boolean) => sound.playKenseiVacuumSlash(heavy),
    playDomainOpen: () => sound.playKenseiDomain(),
  };
}

export function w2_buildChronosCtx(eng: StickmanGameEngine, mouseWorld: Vec2) {

  const p = eng.player;
  return {
    playerX: p.x,
    playerY: p.y,
    playerHp: p.hp,
    playerMaxHp: p.maxHp,
    playerFacing: p.facing,
    handPos: { x: p.joints.handR.x, y: p.joints.handR.y },
    mouseWorld,
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    canBlinkTo: (x: number, y: number) => !eng.stoneStopsBlink(p, x, y, true),
    movePlayerTo: (x: number, y: number, facing: 1 | -1) => {
      eng.vfx.spawnAfterimage(p.joints, 0x38bdf8, p.scale);
      p.x = Math.max(eng.arena.arenaLeft + 65, Math.min(eng.arena.arenaRight - 65, x));
      p.y = Math.min(eng.arena.groundY, y);
      p.vx = 0;
      p.vy = 0;
      p.facing = facing;
    },
    healPlayer: (amount: number) => {
      if (amount <= 0) return;
      eng.healFighter(p, amount);
    },
    dealChronoDamage: (
      enemyId: number,
      rawDmg: number,
      kbX: number,
      kbY: number,
      stunSec: number,
      heavy: boolean,
      slowSec: number,
      _slowFactor: number,
      tag?: string,
      bypassTimeStore?: boolean
    ) => {
      const en = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (en && slowSec > 0) {
        en.slowTimer = Math.max(en.slowTimer, slowSec);
      }
      w1_applyNewHeroDirectDamage(eng, enemyId, rawDmg, kbX, kbY, stunSec, heavy, { tag, bypassTimeStore });
    },
    addEnergy: (amt: number) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
    },
    addShake: (a: number) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    triggerScreenFlash: (color: number, alpha: number) => {
      eng.screenFlashColor = color;
      eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, alpha);
    },
    spawnAuraRing: (x: number, y: number, c: number, r: number) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label: string) => eng.pushEvent('chronos', label),
    playSandCast: () => sound.playChronosCast(),
    playRewind: () => sound.playChronosRewind(),
    playTimeStop: () => sound.playChronosTimeStop(),
    playTimeShatter: () => sound.playChronosShatter(),
  };
}

export function w2_buildNagozaeCtx(eng: StickmanGameEngine, mouseWorld: Vec2) {

  const p = eng.player;
  return {
    playerX: p.x,
    playerY: p.y,
    playerFacing: p.facing,
    mouseWorld,
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    canBlinkTo: (x: number, y: number) => !eng.stoneStopsBlink(p, x, y, true),
    limitDashX: (x: number, y: number) => eng.limitAodawaMovement(p.x, x, Math.min(p.y, y)),
    movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => {
      if (spawnGhost) eng.vfx.spawnAfterimage(p.joints, 0x7c3aed, p.scale);
      p.x = Math.max(eng.arena.arenaLeft + 60, Math.min(eng.arena.arenaRight - 60, x));
      p.y = Math.min(eng.arena.groundY, y);
      p.vx = 0;
      p.vy = 0;
      p.facing = facing;
    },
    dealShadowDamage: (
      enemyId: number,
      rawDmg: number,
      kbX: number,
      kbY: number,
      stunSec: number,
      heavy: boolean,
      tag?: string
    ) => {
      w1_applyNewHeroDirectDamage(eng, enemyId, rawDmg, kbX, kbY, stunSec, heavy, { isPhysical: true, tag });
    },
    slowBoss: (enemyId: number, durationSec: number, _slowFactor: number) => {
      const en = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (en) en.slowTimer = Math.max(en.slowTimer, durationSec);
    },
    addEnergy: (amt: number) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
    },
    addShake: (a: number) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    spawnAuraRing: (x: number, y: number, c: number, r: number) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label: string) => eng.pushEvent('nagozae', label),
    playKunai: () => sound.playNagozaeKunai(),
    playShadowSwap: () => sound.playNagozaeSwap(),
    playShadowSlash: (heavy: boolean) => sound.playNagozaeShadowSlash(heavy),
  };
}

export function w2_buildZhiMingCtx(eng: StickmanGameEngine, mouseWorld: Vec2) {

  const p = eng.player;
  return {
    hideQPath: eng.mode === 'pvp_local' && eng.secondary,
    playerX: p.x,
    playerY: p.y,
    playerFacing: p.facing,
    handPos: { x: p.joints.handR.x, y: p.joints.handR.y },
    mouseWorld,
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    dealZhiMingDamage: (
      enemyId: number,
      rawDmg: number,
      kbX: number,
      kbY: number,
      stunSec: number,
      heavy: boolean,
      guardBreak: boolean,
      tag?: string
    ) => {
      w1_applyNewHeroDirectDamage(eng, enemyId, rawDmg, kbX, kbY, stunSec, heavy, { guardBreak, tag });
    },
    applyBurnDot: (enemyId: number, durationSec: number, dps: number) => {
      const en = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (!en) return;
      en.burnTimer = Math.max(en.burnTimer, durationSec);
      if (dps >= en.burnDps) en.burnOwner = eng.characterId;
      en.burnDps = Math.max(en.burnDps, dps);
    },
    slowBoss: (enemyId: number, durationSec: number, _slowFactor: number) => {
      const en = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (en) en.slowTimer = Math.max(en.slowTimer, durationSec);
    },
    addEnergy: (amt: number) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
    },
    onQDragonLaunched: () => {
      eng.beginAttack(p, PLAYER_ATTACKS.zhimingDragonQ);
    },
    addShake: (a: number) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    triggerScreenFlash: (color: number, alpha: number) => {
      eng.screenFlashColor = color;
      eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, alpha);
    },
    spawnAuraRing: (x: number, y: number, c: number, r: number) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label: string) => eng.pushEvent('zhiming', label),
    playDragonBreath: () => sound.playZhiMingBreath(),
    playWineIgnite: () => sound.playZhiMingIgnite(),
    playDragonRoar: () => sound.playZhiMingDragonRoar(),
  };
}

export function w2_buildTFuneonCtx(eng: StickmanGameEngine, mouseWorld: Vec2) {

  const p = eng.player;
  return {
    playerX: p.x,
    playerY: p.y,
    playerFacing: p.facing,
    muzzlePos: { x: p.joints.handR.x + p.facing * 24, y: p.joints.handR.y - 4 },
    mouseWorld,
    enemies: eng.targetableEnemies().map((e) => ({
      head: eng.fighterHead(e),
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      armor: e.armor,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    baseAtk: eng.stats.baseAtk,
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    limitDashX: (x: number, y: number) => eng.limitAodawaMovement(p.x, x, Math.min(p.y, y)),
    movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => {
      if (spawnGhost) eng.vfx.spawnAfterimage(p.joints, 0x3b82f6, p.scale);
      p.x = Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, x));
      p.y = Math.min(eng.arena.groundY, y);
      p.vx = 0;
      p.vy = 0;
      p.facing = facing;
    },
    healPlayerPct: (pct: number) => {
      const heal = Math.max(10, Math.round(p.maxHp * pct));
      eng.healFighter(p, heal);
    },
    dealSwatDamage: (
      enemyId: number,
      rawDmg: number,
      armorPenPct: number,
      kbX: number,
      kbY: number,
      stunSec: number,
      heavy: boolean,
      opts?: { forceCrit?: boolean; guardBreak?: boolean; electrify?: boolean; knockdown?: boolean; tag?: string; shot?: SonLamShotPath }
    ) => {
      const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
      if (!target) return;
      const effArmor = Math.max(0, target.armor * (1 - Math.min(0.85, armorPenPct + eng.stats.armorPenPct)));
      const armorMit = target.armor > 0 ? (100 / (100 + effArmor)) / (100 / (100 + target.armor)) : 1;
      const scaledDmg = Math.max(1, Math.round(rawDmg * armorMit));
      if (opts?.electrify) {
        target.electrifiedTimer = Math.max(target.electrifiedTimer, 1.8);
        if (target.isBoss) target.slowTimer = Math.max(target.slowTimer, 2.0);
      }
      const before = target.hp;
      w1_applyNewHeroDirectDamage(eng, enemyId, scaledDmg, kbX, kbY, stunSec, heavy, {
        isPhysical: true,
        isArmorPen: armorPenPct >= 0.2,
        forceCrit: opts?.forceCrit,
        guardBreak: opts?.guardBreak,
        tag: opts?.tag,
      });
      if (opts?.shot) eng.trackPvpShot(target, before, opts.shot);
      if (opts?.knockdown && !target.isBoss && !target.isDummy && target.hp > 0) {
        target.vy = Math.max(target.vy, 160);
      }
    },
    addEnergy: (amt: number) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
    },
    addShake: (a: number) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    spawnAuraRing: (x: number, y: number, c: number, r: number) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label: string) => eng.pushEvent('tfuneon', label),
    playRifle: (heavy: boolean) => sound.playSwatRifle(heavy),
    playSmgShot: () => sound.playSwatSmg(),
    playTaser: () => sound.playSwatTaser(),
    playShieldSlam: () => sound.playSwatShieldSlam(),
    playReload: () => sound.playSwatReload(),
  };
}

export function w2_buildVeldrisCtx(eng: StickmanGameEngine, _mouseWorld: Vec2, aimAngle: number) : VeldrisUpdateContext {

  const p = eng.player;
  return {
    playerX: p.x,
    playerY: p.y,
    playerFacing: p.facing,
    aimAngle,
    heroLevel: eng.stats.heroLevel,
    passiveProcMult: eng.stats.passiveProcMult,
    skillDmgMult: eng.stats.skillDmgMult,
    enemies: eng.targetableEnemies().map((e) => ({
      head: eng.fighterHead(e),
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
      invincibleTimer: e.invincibleTimer,
    })),
    groundY: eng.arena.groundY,
    arenaLeft: eng.arena.arenaLeft,
    arenaRight: eng.arena.arenaRight,
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    dealVeldrisDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy, guardBreak, tag) => {
      const target = eng.enemies.find((enemy) => enemy.id === enemyId);
      if (target && eng.isTakayoRobot(target) && tag === 'XUYÊN TÂM!') return;
      w1_applyNewHeroDirectDamage(eng, enemyId, Math.max(1, Math.round(rawDmg)), kbX, kbY, stunSec, heavy, {
        isPhysical: true,
        isArmorPen: guardBreak,
        guardBreak,
        tag,
      });
    },
    slowEnemy: (enemyId, durationSec) => {
      const target = eng.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
      if (target) {
        target.slowTimer = Math.max(target.slowTimer, durationSec);
      }
    },
    reduceSkillECooldown: (seconds) => {
      eng.skillECooldown = Math.max(0, eng.skillECooldown - seconds);
    },
    addEnergy: (amt) => {
      eng.energy = Math.min(
        eng.maxEnergy,
        eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult
      );
    },
    addShake: (a) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    triggerScreenFlash: (color, alpha) => {
      eng.screenFlashColor = color;
      eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, alpha);
    },
    spawnAuraRing: (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label) => eng.pushEvent('veldris', label),
    playRailShot: (pierce) => sound.playSwatRifle(pierce),
    playDetonate: () => sound.playUltimateBlast(),
  };
}
