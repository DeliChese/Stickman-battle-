import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_DEFINITIONS } from '../src/game/classes.ts';
import { HeroResolveController, isResolveHero, RESOLVE_CONFIG } from '../src/game/features/heroResolve.ts';
import { projectileHitsFighter } from '../src/game/features/hurtboxes.ts';

test('HeroResolve activates only for Kensei, TFuneon, and Chronos with cooldown and burst reduction', () => {
  assert.equal(isResolveHero('kensei'), true);
  assert.equal(isResolveHero('tfuneon'), true);
  assert.equal(isResolveHero('chronos'), true);
  assert.equal(isResolveHero('kazetsu'), false);

  const ctrl = new HeroResolveController();
  assert.equal(ctrl.tryActivate('kazetsu'), false);
  assert.equal(ctrl.isActive(), false);
  assert.equal(ctrl.getDamageMult(), 1);

  assert.equal(ctrl.tryActivate('kensei'), true);
  assert.equal(ctrl.isActive(), true);
  assert.equal(ctrl.getDamageMult(), RESOLVE_CONFIG.burstDamageMult);
  // Cannot re-activate while on cooldown
  assert.equal(ctrl.tryActivate('kensei'), false);
  // 100% flinch resist while active
  assert.equal(ctrl.shouldResistFlinch('kensei', () => 0.99), true);

  ctrl.update(RESOLVE_CONFIG.duration + 0.1);
  assert.equal(ctrl.isActive(), false);
  assert.equal(ctrl.getDamageMult(), 1);

  // Passive 50% stagger resist for Kensei/TFuneon/Chronos
  assert.equal(ctrl.shouldResistFlinch('tfuneon', () => 0.49), true);
  assert.equal(ctrl.shouldResistFlinch('tfuneon', () => 0.51), false);
  assert.equal(ctrl.shouldResistFlinch('kazetsu', () => 0.01), false);

  ctrl.update(RESOLVE_CONFIG.cooldown);
  assert.equal(ctrl.tryActivate('chronos'), true);
});

test('projectileHitsFighter catches head-height projectiles and high-speed sweeps', () => {
  const feet = { x: 500, y: 560 };
  // Shot sweeping cleanly through the head region (~y = 560 - 102 = 458)
  assert.equal(
    projectileHitsFighter({ x: 420, y: 460 }, { x: 580, y: 460 }, feet, 1, 34, undefined, 10),
    true
  );
  // Shot flying far above the head misses
  assert.equal(
    projectileHitsFighter({ x: 420, y: 390 }, { x: 580, y: 390 }, feet, 1, 34, undefined, 10),
    false
  );
  // High-speed shot starting left of torso and ending right of torso in 1 tick hits
  assert.equal(
    projectileHitsFighter({ x: 300, y: 510 }, { x: 700, y: 510 }, feet, 1, 34, undefined, 10),
    true
  );
});

test('Balance stat updates for Kazetsu and TFuneon match specifications', () => {
  assert.equal(CHARACTER_DEFINITIONS.kazetsu.stats.attackSpeedMult, 0.935);
  assert.equal(CHARACTER_DEFINITIONS.tfuneon.stats.cooldownMult, 0.9);
  assert.equal(CHARACTER_DEFINITIONS.tfuneon.stats.armor, 27);
  assert.equal(CHARACTER_DEFINITIONS.tfuneon.stats.magicArmor, 18);
});
