import type { StickmanGameEngine } from '../engine';
import type { Fighter } from '../engineTypes';

export const FROST_MARK_THRESHOLD = 3;
export const FROST_MARK_DECAY_SEC = 4.0;
export const FROST_FREEZE_SEC = 1.1;
export const FROST_IMMUNE_SEC = 5.0;

export const MUTANT_COCOON_LIGHT_MULT = 0.75;
export const MUTANT_COCOON_HEAVY_MULT = 1.15;
export const MUTANT_TRANSFORM_HP_RATIO = 0.55;
export const MUTANT_PREDATOR_SPEED = 335;

export function applyPlayerFrostMark(
  eng: StickmanGameEngine,
  target: Fighter
): 'marked' | 'frozen' | 'immune' {
  if (!target.isPlayer || target.state === 'death' || target.invincibleTimer > 0 || eng.isFighterControlImmune(target)) {
    return 'immune';
  }
  if ((target.freezeImmuneTimer ?? 0) > 0) {
    eng.vfx.spawnFloatingText(target.x, target.y - 116 * target.scale, 'KHÁNG ĐÓNG BĂNG!', 0x67e8f9, 15);
    return 'immune';
  }

  target.frostStacks = (target.frostStacks ?? 0) + 1;
  target.frostStackDecayTimer = FROST_MARK_DECAY_SEC;
  target.slowTimer = Math.max(target.slowTimer, 1.3);

  if (target.frostStacks >= FROST_MARK_THRESHOLD) {
    target.frostStacks = 0;
    target.frostStackDecayTimer = 0;
    target.freezeTimer = FROST_FREEZE_SEC;
    target.freezeImmuneTimer = FROST_IMMUNE_SEC;
    target.currentAttack = null;
    target.vx = 0;
    target.state = 'stunned';
    target.stateTime = 0;
    target.stunTimer = Math.max(target.stunTimer, FROST_FREEZE_SEC);
    eng.vfx.spawnAuraRing(target.x, target.y - 44 * target.scale, 0x38bdf8, 78);
    eng.vfx.spawnFloatingText(target.x, target.y - 124 * target.scale, 'ĐÓNG BĂNG!', 0x7dd3fc, 20);
    return 'frozen';
  }

  eng.vfx.spawnFloatingText(
    target.x,
    target.y - 112 * target.scale,
    `DẤU HÀN ${target.frostStacks}/${FROST_MARK_THRESHOLD}`,
    0x67e8f9,
    15
  );
  return 'marked';
}

export function tryTransformMutantCocoon(eng: StickmanGameEngine, enemy: Fighter): boolean {
  if (
    enemy.archetype !== 'mutant_cocoon' ||
    (enemy.mutantForm ?? 'cocoon') !== 'cocoon' ||
    enemy.killed ||
    enemy.hp <= 0 ||
    enemy.state === 'death'
  ) {
    return false;
  }

  if (enemy.guardHp > 0 && enemy.hp > enemy.maxHp * MUTANT_TRANSFORM_HP_RATIO) {
    return false;
  }

  enemy.mutantForm = 'predator';
  enemy.armor = Math.max(4, Math.round(enemy.armor * 0.45));
  enemy.magicArmor = Math.max(4, Math.round(enemy.magicArmor * 0.5));
  enemy.guardHp = Math.max(40, Math.round(enemy.maxGuardHp * 0.75));
  enemy.staggerTimer = 0;
  enemy.specialCooldown = 0.65;
  eng.vfx.spawnAuraRing(enemy.x, enemy.y - 48 * enemy.scale, 0xe879f9, 108);
  eng.vfx.spawnFloatingText(enemy.x, enemy.y - 122 * enemy.scale, 'PHÁ KÉN — SĂN MỒI!', 0xe879f9, 20);
  return true;
}
