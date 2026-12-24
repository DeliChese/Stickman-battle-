import type { StickmanGameEngine } from '../engine';
import type { CharacterId, Vec2 } from '../types';
import { PLAYER_ATTACKS } from '../attacks';
import { CHARACTER_DEFINITIONS } from '../classes';
import { sound } from '../audio';
import {
  applyTeamHaste,
  stepTeamSupportBuffState,
  type SupportSpecMods,
} from './supportTeamBus';
import { MSCAPETANK_CONFIG, type MsCapetankCallbacks } from './mscapetank';
import { type PileraRuntimeCallbacks } from './pilera';
import { type LortenchaCallbacks } from './lortencha';

export function isSupportHeroId(id: CharacterId): id is 'pilera' | 'mscapetank' | 'lortencha' {
  return id === 'pilera' || id === 'mscapetank' || id === 'lortencha';
}

function readSupportSpecMods(eng: StickmanGameEngine): SupportSpecMods {
  return {
    allyHealPowerPct: eng.stats.allyHealPowerPct ?? 0,
    allyShieldPowerPct: eng.stats.allyShieldPowerPct ?? 0,
    auraRadiusPct: eng.stats.auraRadiusPct ?? 0,
    energySharePct: eng.stats.energySharePct ?? 0,
    guardianMitigationPct: eng.stats.guardianMitigationPct ?? 0,
  };
}

function buildAlliesList(eng: StickmanGameEngine) {
  const list: Array<{
    id: string;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    shield: number;
    alive: boolean;
  }> = [];

  if (eng.player && eng.player.hp > 0 && eng.player.state !== 'death') {
    list.push({
      id: 'owner',
      x: eng.player.x,
      y: eng.player.y,
      hp: eng.player.hp,
      maxHp: eng.player.maxHp,
      shield: eng.playerShield,
      alive: true,
    });
  }

  const liveAlly = eng.liveAlly?.fighter;
  if (liveAlly && liveAlly.hp > 0 && liveAlly.state !== 'death') {
    list.push({
      id: 'live_ally',
      x: liveAlly.x,
      y: liveAlly.y,
      hp: liveAlly.hp,
      maxHp: liveAlly.maxHp,
      shield: eng.liveAlly?.shield ?? 0,
      alive: true,
    });
  }

  const coopMate = eng.coopAlly;
  if (coopMate && coopMate.hp > 0 && coopMate.state !== 'death') {
    list.push({
      id: 'coop_ally',
      x: coopMate.x,
      y: coopMate.y,
      hp: coopMate.hp,
      maxHp: coopMate.maxHp,
      shield: eng.coopAllyShield,
      alive: true,
    });
  }

  return list;
}

function applyHealToAllyId(eng: StickmanGameEngine, allyId: string, amount: number): void {
  if (amount <= 0) return;
  if (allyId === 'owner' && eng.player && eng.player.hp > 0) {
    eng.healFighter(eng.player, amount);
    return;
  }
  if (allyId === 'live_ally' && eng.liveAlly?.fighter && eng.liveAlly.fighter.hp > 0) {
    eng.liveAlly.fighter.hp = Math.min(eng.liveAlly.fighter.maxHp, eng.liveAlly.fighter.hp + amount);
    eng.vfx.spawnFloatingText(eng.liveAlly.fighter.x, eng.liveAlly.fighter.y - 102, `+${amount}`, 0x34d399, 15);
    return;
  }
  if (allyId === 'coop_ally' && eng.coopAlly && eng.coopAlly.hp > 0) {
    eng.coopAlly.hp = Math.min(eng.coopAlly.maxHp, eng.coopAlly.hp + amount);
    eng.vfx.spawnFloatingText(eng.coopAlly.x, eng.coopAlly.y - 102, `+${amount}`, 0x34d399, 15);
  }
}

function applyShieldToAllyId(eng: StickmanGameEngine, allyId: string, nextShield: number): void {
  if (allyId === 'owner') {
    eng.playerShield = Math.max(eng.playerShield, nextShield);
    eng.playerMaxShield = Math.max(eng.playerMaxShield, eng.playerShield);
    return;
  }
  if (allyId === 'live_ally' && eng.liveAlly) {
    eng.liveAlly.shield = Math.max(eng.liveAlly.shield, nextShield);
    eng.liveAlly.maxShield = Math.max(eng.liveAlly.maxShield, eng.liveAlly.shield);
    return;
  }
  if (allyId === 'coop_ally' && eng.coopAlly) {
    eng.coopAllyShield = Math.max(eng.coopAllyShield, nextShield);
  }
}

function cleanseAllyId(eng: StickmanGameEngine, allyId: string): void {
  eng.teamSupportBuffs.cleanseFlashTimer = 0.8;
  if (allyId === 'owner' && eng.player) {
    eng.player.slowTimer = 0;
    eng.player.burnTimer = 0;
    eng.player.atkDebuffTimer = 0;
    eng.player.defDebuffTimer = 0;
    if (eng.player.state === 'stunned') {
      eng.player.stunTimer = 0;
      eng.player.state = 'idle';
    }
    return;
  }
  if (allyId === 'live_ally' && eng.liveAlly?.fighter) {
    const f = eng.liveAlly.fighter;
    f.slowTimer = 0;
    f.burnTimer = 0;
    f.atkDebuffTimer = 0;
    f.defDebuffTimer = 0;
    if (f.state === 'stunned') {
      f.stunTimer = 0;
      f.state = 'idle';
    }
  }
}

function grantImmortalToAllyId(eng: StickmanGameEngine, allyId: string, durationSec: number): void {
  if (durationSec <= 0) return;
  eng.teamSupportBuffs.immortalTimer = Math.max(eng.teamSupportBuffs.immortalTimer, durationSec);
  if (allyId === 'owner' && eng.player) {
    eng.player.immortalTimer = Math.max(eng.player.immortalTimer ?? 0, durationSec);
    return;
  }
  if (allyId === 'live_ally' && eng.liveAlly?.fighter) {
    eng.liveAlly.fighter.immortalTimer = Math.max(eng.liveAlly.fighter.immortalTimer ?? 0, durationSec);
    return;
  }
  if (allyId === 'coop_ally' && eng.coopAlly) {
    eng.coopAlly.immortalTimer = Math.max(eng.coopAlly.immortalTimer ?? 0, durationSec);
  }
}

function grantEnergyToAllyId(eng: StickmanGameEngine, allyId: string, amount: number): void {
  if (amount <= 0) return;
  if (allyId === 'owner') {
    eng.energy = Math.min(eng.maxEnergy, eng.energy + amount);
    return;
  }
  if (allyId === 'live_ally' && eng.liveAlly) {
    eng.liveAlly.energy = Math.min(100, eng.liveAlly.energy + amount);
  }
}

export function buildPileraCallbacks(eng: StickmanGameEngine): PileraRuntimeCallbacks {
  const p = eng.player;
  return {
    ownerX: p?.x ?? 0,
    ownerY: p?.y ?? eng.arena.groundY,
    heroLevel: eng.stats.heroLevel,
    baseAtk: eng.stats.baseAtk,
    damageMult: eng.getEffectiveDamageMult(),
    mapHealMult: eng.mapPhysics?.getPlayerHealMult() ?? 1,
    supportMods: readSupportSpecMods(eng),
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    allies: buildAlliesList(eng),
    dealMagicDamage: (enemyId, rawDmg, heavy, kbX, slowSec) => {
      const target = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (!target || !eng.player) return;
      eng.applyMagicDamage(eng.player, target, rawDmg, heavy, false, 0, 'pilera');
      if (slowSec > 0 && target.hp > 0) {
        if (target.isBoss) target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, slowSec);
        else target.slowTimer = Math.max(target.slowTimer, slowSec);
      }
      if (kbX !== 0 && !target.isBoss && target.hp > 0) {
        target.vx = kbX;
      }
    },
    healAlly: (allyId, amt) => applyHealToAllyId(eng, allyId, amt),
    shieldAlly: (allyId, nextShield) => applyShieldToAllyId(eng, allyId, nextShield),
    cleanseAlly: (allyId) => cleanseAllyId(eng, allyId),
    grantAllyImmortal: (allyId, durationSec) => grantImmortalToAllyId(eng, allyId, durationSec),
    addOwnerEnergy: (amt) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult);
    },
    spawnAuraRing: (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    playPulseSfx: () => sound.playSignature('pilera', 'skill_e'),
  };
}

export function buildMsCapetankCallbacks(eng: StickmanGameEngine): MsCapetankCallbacks {
  const p = eng.player;
  const mw =
    eng.phase === 'playing' && eng.hasMousePos
      ? eng.getMouseWorldPos()
      : null;
  return {
    ownerX: p?.x ?? 0,
    ownerY: p?.y ?? eng.arena.groundY,
    ownerMaxHp: p?.maxHp ?? 290,
    ownerFacing: p?.facing ?? 1,
    groundY: eng.arena.groundY,
    getGroundYAt: (x) => eng.aodawaFloorY(x),
    mouseWorld: mw,
    heroLevel: eng.stats.heroLevel,
    baseAtk: eng.stats.baseAtk,
    damageMult: eng.getEffectiveDamageMult(),
    supportMods: readSupportSpecMods(eng),
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    allies: buildAlliesList(eng),
    dealExplosionDamage: (enemyId, rawDmg, heavy, kbX, postureMult) => {
      const target = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (!target || !eng.player) return;
      eng.applyDirectDamage(eng.player, target, rawDmg, heavy, false);
      const dir: 1 | -1 = target.x >= eng.player.x ? 1 : -1;
      const shieldBreakBonus = target.state === 'block' || target.archetype === 'shield' || target.archetype === 'aegis_tactician' || target.isBoss ? 1.35 : 1.0;
      eng.applyEnemyPostureDamage(target, Math.round(32 * postureMult * shieldBreakBonus * eng.stats.guardBreakMult), dir);
      if (target.hp > 0) {
        if (target.isBoss) target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, 1.8);
        else if (kbX !== 0) target.vx = kbX;
      }
    },
    dealPistolDamage: (enemyId, rawDmg, heavy, kbX) => {
      const target = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (!target || !eng.player) return;
      eng.applyDirectDamage(eng.player, target, rawDmg, heavy, false);
      const dir: 1 | -1 = target.x >= eng.player.x ? 1 : -1;
      eng.applyEnemyPostureDamage(target, Math.round(12 * (heavy ? 1.45 : 1) * eng.stats.guardBreakMult), dir);
      if (target.hp > 0 && !target.isBoss && kbX !== 0) {
        target.vx = kbX;
      }
    },
    damageOwnerSelf: (amount) => {
      if (!eng.player || eng.player.hp <= 0) return;
      eng.player.hp = Math.max(1, eng.player.hp - amount);
      eng.player.flashTimer = 0.25;
    },
    shieldAlly: (allyId, nextShield) => applyShieldToAllyId(eng, allyId, nextShield),
    addOwnerEnergy: (amt) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult);
    },
    spawnAuraRing: (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    addShake: (a) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    playExplosionSfx: () => sound.playSignature('mscapetank', 'skill_q'),
    playPistolSfx: () => sound.playSignature('mscapetank', 'basic'),
    playEjectSfx: () => sound.playDash(true),
    onTankEjected: (reason) => {
      if (reason === 'exploded') {
        eng.pushEvent('mscapetank', 'XE TĂNG PHÁT NỔ! HỒI CHIÊU PHẠT & KHÓA NẠP GIÁP!');
      } else if (reason === 'manual') {
        eng.pushEvent('mscapetank', 'R: THOÁT XE AN TOÀN — BẢO TOÀN GIÁP & HỒI NHANH!');
      }
      eng.emitHud(true);
    },
  };
}

export function buildLortenchaCallbacks(eng: StickmanGameEngine): LortenchaCallbacks {
  const p = eng.player;
  return {
    ownerX: p?.x ?? 0,
    ownerY: p?.y ?? eng.arena.groundY,
    heroLevel: eng.stats.heroLevel,
    baseAtk: eng.stats.baseAtk,
    damageMult: eng.getEffectiveDamageMult(),
    mapHealMult: eng.mapPhysics?.getPlayerHealMult() ?? 1,
    supportMods: readSupportSpecMods(eng),
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    })),
    allies: buildAlliesList(eng),
    dealMagicDamage: (enemyId, rawDmg, heavy, kbX, slowSec) => {
      const target = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (!target || !eng.player) return;
      const markMult = eng.lortencha.getResonanceBonusMult(enemyId, eng.stats.heroLevel, target.isBoss);
      eng.applyMagicDamage(eng.player, target, Math.max(1, Math.round(rawDmg * markMult)), heavy, false, 0, 'lortencha');
      if (slowSec > 0 && target.hp > 0) {
        if (target.isBoss) target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, slowSec);
        else target.slowTimer = Math.max(target.slowTimer, slowSec);
      }
      if (kbX !== 0 && !target.isBoss && target.hp > 0) target.vx = kbX;
    },
    weakenEnemy: (enemyId, _atkMult, _defMult, durationSec) => {
      const target = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (!target) return;
      target.atkDebuffTimer = Math.max(target.atkDebuffTimer, durationSec);
      target.defDebuffTimer = Math.max(target.defDebuffTimer, durationSec);
    },
    grantAllyHaste: (_allyId, durationSec, atkPct, movePct) => {
      applyTeamHaste(eng.teamSupportBuffs, durationSec, atkPct, movePct);
    },
    grantAllyEnergy: (allyId, amt) => grantEnergyToAllyId(eng, allyId, amt),
    healAlly: (allyId, amt) => applyHealToAllyId(eng, allyId, amt),
    addOwnerEnergy: (amt) => {
      eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult);
    },
    spawnAuraRing: (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    playBellSfx: () => sound.playSignature('lortencha', 'skill_e'),
  };
}

export function dispatchSupportBasicAttack(eng: StickmanGameEngine, clickWorld?: Vec2): boolean {
  const id = eng.characterId;
  if (!isSupportHeroId(id)) return false;
  const p = eng.player;
  if (!p) return true;

  const facing = eng.getPointFacing(p, clickWorld) ?? p.facing;

  const mw =
    clickWorld ?? (eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : null);

  if (id === 'pilera') {
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        const nextSpec = PLAYER_ATTACKS[p.currentAttack.nextCombo];
        eng.beginAttack(p, nextSpec, facing);
        eng.pilera.fireCrystalBolt(p.x, p.y, facing, nextSpec.state === 'pileraCast3', 0, mw);
        sound.playSignature('pilera', 'basic');
      } else {
        p.bufferedAttack = true;
        p.bufferedAttackFacing = facing;
      }
      return true;
    }
    if (eng.attackCooldown > 0 || p.state === 'dodge') return true;
    const air = eng.isAirborne(p);
    if (air && p.airComboUsed) return true;
    if (air) p.airComboUsed = true;
    const spec = air ? PLAYER_ATTACKS.pileraAirCast : PLAYER_ATTACKS.pileraCast1;
    eng.beginAttack(p, spec, facing);
    eng.pilera.fireCrystalBolt(p.x, p.y, facing, false, air ? 85 : 0, mw);
    sound.playSignature('pilera', 'basic');
    return true;
  }

  if (id === 'mscapetank') {
    if (eng.mscapetank.isTankModeActive()) {
      if (eng.attackCooldown > 0 || eng.mscapetank.reloadTimer > 0 || p.currentAttack) return true;
      const reloadDur =
        (MSCAPETANK_CONFIG.cannonReloadBase * eng.mscapetank.getCannonCooldownMult()) /
        Math.max(0.65, eng.stats.attackSpeedMult);
      eng.beginAttack(p, PLAYER_ATTACKS.mscapetankCannon, p.facing);
      eng.attackCooldown = reloadDur;
      eng.attackMaxCooldown = reloadDur;
      eng.mscapetank.fireTankCannon(p.x, p.y, p.facing, eng.arena.groundY, mw, reloadDur);
      eng.shakeIntensity = Math.max(eng.shakeIntensity, 8.5);
      sound.playSignature('mscapetank', 'basic');
      return true;
    }
    // Normal Commander Mode: 3-hit short-range tactical pistol aimed toward cursor!
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        const nextSpec = PLAYER_ATTACKS[p.currentAttack.nextCombo];
        eng.beginAttack(p, nextSpec, facing);
        eng.mscapetank.firePistolBasic(p.x, p.y, facing, nextSpec.state === 'mscapetankHit3', mw);
        sound.playSignature('mscapetank', 'basic');
      } else {
        p.bufferedAttack = true;
        p.bufferedAttackFacing = facing;
      }
      return true;
    }
    if (eng.attackCooldown > 0 || p.state === 'dodge') return true;
    const air = eng.isAirborne(p);
    if (air && p.airComboUsed) return true;
    if (air) p.airComboUsed = true;
    eng.beginAttack(p, air ? PLAYER_ATTACKS.mscapetankAir : PLAYER_ATTACKS.mscapetankHit1, facing);
    eng.mscapetank.firePistolBasic(p.x, p.y, facing, false, mw);
    sound.playSignature('mscapetank', 'basic');
    return true;
  }

  // Lortencha
  if (p.currentAttack && p.currentAttack.nextCombo) {
    const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
    if (p.stateTime >= cancelAt) {
      eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo], facing);
      sound.playSignature('lortencha', 'basic');
    } else {
      p.bufferedAttack = true;
      p.bufferedAttackFacing = facing;
    }
    return true;
  }
  if (eng.attackCooldown > 0 || p.state === 'dodge') return true;
  const air = eng.isAirborne(p);
  if (air && p.airComboUsed) return true;
  if (air) p.airComboUsed = true;
  eng.beginAttack(p, air ? PLAYER_ATTACKS.lortenchaAirSwing : PLAYER_ATTACKS.lortenchaSwing1, facing);
  sound.playSignature('lortencha', 'basic');
  return true;
}

export function dispatchSupportSkillE(eng: StickmanGameEngine): boolean {
  const id = eng.characterId;
  if (!isSupportHeroId(id)) return false;
  const p = eng.player;
  if (!p) return true;

  const baseE =
    id === 'mscapetank' && eng.mscapetank.isTankModeActive()
      ? MSCAPETANK_CONFIG.tankShockwaveECd
      : CHARACTER_DEFINITIONS[id].stats.baseCdE;
  eng.skillECooldown = baseE * eng.getEffectiveCooldownMult();
  eng.applySkillHpCost();

  if (id === 'pilera') {
    const targetX = Math.max(
      eng.arena.arenaLeft + 70,
      Math.min(eng.arena.arenaRight - 70, p.x + p.facing * 120)
    );
    eng.pilera.plantSanctuaryPylonE(targetX, eng.arena.groundY, eng.stats.heroLevel, readSupportSpecMods(eng));
    eng.beginAttack(p, PLAYER_ATTACKS.pileraPylonE);
    sound.playSignature('pilera', 'skill_e');
    eng.pushEvent('pilera', 'E: TRỤ HỘ MỆNH — HỒI MÁU & KHIÊN ĐỒNG ĐỘI!');
    return true;
  }

  if (id === 'mscapetank') {
    const isTank = eng.mscapetank.isTankModeActive();
    eng.mscapetank.activateHexWallE(buildMsCapetankCallbacks(eng));
    eng.beginAttack(p, PLAYER_ATTACKS.mscapetankWallE);
    sound.playSignature('mscapetank', 'skill_e');
    eng.pushEvent(
      'mscapetank',
      isTank ? 'E: XUNG KÍCH PHÁO ĐÀI — ĐẨY LÙI & KHIÊN ĐỘI!' : 'E: KHIÊN LỤC GIÁC — CHẶN ĐẠN & BẢO VỆ ĐỘI!'
    );
    return true;
  }

  // Lortencha
  eng.lortencha.castCadenceTideE(p.x, p.y, p.facing, buildLortenchaCallbacks(eng));
  eng.beginAttack(p, PLAYER_ATTACKS.lortenchaTideE);
  sound.playSignature('lortencha', 'skill_e');
  eng.pushEvent('lortencha', 'E: SÓNG NHỊP ĐIỆU — TĂNG TỐC & TRUYỀN NL Q!');
  return true;
}

export function dispatchSupportSkillQ(eng: StickmanGameEngine): boolean {
  const id = eng.characterId;
  if (!isSupportHeroId(id)) return false;
  const p = eng.player;
  if (!p) return true;

  if (id === 'pilera') {
    eng.ultimateDimAlpha = 0.28;
    eng.beginAttack(p, PLAYER_ATTACKS.pileraObeliskQ);
    eng.pilera.summonGrandObeliskQ(p.x, eng.arena.groundY, buildPileraCallbacks(eng));
    sound.playSignature('pilera', 'skill_q');
    eng.pushEvent('pilera', 'Q: ĐÀI THÁNH TƯỢNG — BẤT TỬ 2s · THANH TẨY & HỒI MÁU +30%!');
    return true;
  }

  if (id === 'mscapetank') {
    const deployed = eng.mscapetank.activateTankModeQ(buildMsCapetankCallbacks(eng), eng.getEffectiveCooldownMult());
    if (!deployed) return true;
    eng.ultimateDimAlpha = 0.32;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.55);
    eng.skillECooldown = 0; // Tank Shockwave ready immediately!
    eng.beginAttack(p, PLAYER_ATTACKS.mscapetankTransformQ);
    sound.playSignature('mscapetank', 'skill_q');
    eng.pushEvent('mscapetank', 'Q: XE TĂNG PHÁO ĐÀI (10s · +20% ST PHÁO · PHÁ KHIÊN · KHÓA NÉ SHIFT)!');
    eng.emitHud(true);
    return true;
  }

  // Lortencha
  eng.ultimateDimAlpha = 0.3;
  const centerX = Math.max(
    eng.arena.arenaLeft + 180,
    Math.min(eng.arena.arenaRight - 180, p.x + p.facing * 170)
  );
  eng.beginAttack(p, PLAYER_ATTACKS.lortenchaLanternQ);
  eng.lortencha.castLanternInversionQ(centerX, eng.arena.groundY, buildLortenchaCallbacks(eng));
  sound.playSignature('lortencha', 'skill_q');
  eng.pushEvent('lortencha', 'Q: ĐẢO NGHỊCH ĐÈN HỒN — 5 LỒNG ĐÈN SUY YẾU & HỒI NL!');
  return true;
}

export function stepSupportHeroesRuntime(eng: StickmanGameEngine, dt: number, draw: boolean): void {
  stepTeamSupportBuffState(eng.teamSupportBuffs, dt);
  if (!eng.player) return;

  // Pilera stays active whenever she's selected OR her Sanctuary Pylon / Obelisk / Bolts are on field (persists on swap!)
  if (
    eng.characterId === 'pilera' ||
    eng.pilera.pylon.active ||
    eng.pilera.obelisk.active ||
    eng.pilera.bolts.length > 0
  ) {
    eng.pilera.update(dt, eng.clock, buildPileraCallbacks(eng), draw);
    if (eng.characterId === 'pilera' || eng.pilera.pylon.active) {
      eng.teamSupportBuffs.pileraAuraTimer = 0.35;
      eng.teamSupportBuffs.pileraAuraMovePct = 0.04;
    }
  }

  // MS-Capetank updates while selected or while Tank Mode / Wall / Shells / Bullets are active
  if (
    eng.characterId === 'mscapetank' ||
    eng.mscapetank.isTankModeActive() ||
    eng.mscapetank.wall.active ||
    eng.mscapetank.shells.length > 0 ||
    eng.mscapetank.pistolBullets.length > 0
  ) {
    eng.mscapetank.update(dt, eng.clock, buildMsCapetankCallbacks(eng), draw);
    if (eng.mscapetank.isTankModeActive()) {
      eng.teamSupportBuffs.guardianLinkTimer = 0.25;
      eng.teamSupportBuffs.guardianRedirectRatio = MSCAPETANK_CONFIG.tankGuardianRedirectRatio;
      eng.teamSupportBuffs.guardianMitigationPct = eng.mscapetank.getGuardianMitigationPct(
        eng.stats.heroLevel,
        readSupportSpecMods(eng)
      );
      eng.teamSupportBuffs.guardianSourceX = eng.player.x;
      eng.teamSupportBuffs.guardianSourceY = eng.player.y;
    }
  }

  // Lortencha updates while selected or while Waves / Lantern Field / Marks exist
  if (
    eng.characterId === 'lortencha' ||
    eng.lortencha.field.active ||
    eng.lortencha.waves.length > 0 ||
    eng.lortencha.marks.size > 0
  ) {
    eng.lortencha.update(dt, eng.clock, buildLortenchaCallbacks(eng), draw);
  }
}
