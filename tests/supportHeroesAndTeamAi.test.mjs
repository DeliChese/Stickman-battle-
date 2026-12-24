import assert from 'node:assert/strict';
import test from 'node:test';

import { CHARACTER_DEFINITIONS, CHARACTER_LIST, HERO_ROLE_FILTERS } from '../src/game/classes.ts';
import {
  getHeroDirectBuyPrice,
  getHeroEffectivePullRatePct,
  isHeroDirectBuyAllowed,
} from '../src/game/features/heroTierSystem.ts';
import { buyHeroDirectInEconomy } from '../src/game/features/progressionEconomyService.ts';
import { computeHeroStatsWithLoadout } from '../src/game/features/gearEngine.ts';
import { CIRCUIT_NODES, canUnlockCircuitNode } from '../src/game/features/heroCircuitGrid.ts';
import {
  SUPPORT_BOSS_MARK_SCALE,
  SUPPORT_BOSS_SLOW_PCT,
  SUPPORT_SHIELD_CAP_RATIO,
  clampSupportWeakenMultipliers,
  computeCappedSupportShieldGrant,
  computeScaledEnergyTransfer,
  computeScaledSupportHeal,
  resolveGuardianDamageRedirect,
} from '../src/game/heroes/supportTeamBus.ts';
import { MSCAPETANK_CONFIG, MsCapetankController } from '../src/game/heroes/mscapetank.ts';
import { LORTENCHA_CONFIG, LortenchaController } from '../src/game/heroes/lortencha.ts';
import { PILERA_CONFIG, PileraController } from '../src/game/heroes/pilera.ts';
import { decideMasterAllyIntent } from '../src/game/features/liveAllyAi.ts';
import {
  applyPileraExpansionStageRewardToState,
  resolvePileraExpansionStageReward,
} from '../src/game/features/rewardSystem.ts';
import { computeTeamCombatPower } from '../src/game/features/partyPresets.ts';

test('Support role filter and Pilera, MS-Capetank, Lortencha economy rules hold strictly', () => {
  assert.ok(
    HERO_ROLE_FILTERS.some((f) => f.id === 'support' && f.label === 'Trợ Thủ'),
    'HERO_ROLE_FILTERS must expose Support (Trợ Thủ)'
  );

  for (const id of ['pilera', 'mscapetank', 'lortencha']) {
    const hero = CHARACTER_DEFINITIONS[id];
    assert.ok(hero, `Missing support/hybrid hero ${id}`);
    if (id === 'mscapetank') {
      assert.equal(hero.tier, 'SS');
      assert.equal(hero.role, 'hybrid');
      assert.equal(hero.roleLabelVi, 'Đa Năng');
      assert.ok(hero.secondaryRoles?.includes('support'));
    } else {
      assert.equal(hero.role, 'support');
      assert.equal(hero.roleLabelVi, 'Trợ Thủ');
    }
    assert.equal(hero.directBuyDisabled, true);
    assert.equal(isHeroDirectBuyAllowed(hero.tier, hero), false);
    assert.equal(getHeroDirectBuyPrice(hero.tier, hero), null);
    assert.ok((hero.gachaWeight ?? 1) < 0.5, `${id} should have low relative gacha weight`);

    const bag = {
      souls: 999_999,
      emeralds: 500,
      heroLevels: { kazetsu: 1 },
      heroCopies: { kazetsu: 1 },
      heroShards: {},
    };
    const buyResult = buyHeroDirectInEconomy(bag, id);
    assert.equal(buyResult, false, `Direct buy must be blocked for ${id}`);
  }

  // Low-weight supports/hybrid must pull at strictly lower rate than normal-weight heroes of the same tier
  assert.ok(
    getHeroEffectivePullRatePct(CHARACTER_LIST, 'pilera', 'hero') <
      getHeroEffectivePullRatePct(CHARACTER_LIST, 'veldris', 'hero')
  );
  assert.ok(
    getHeroEffectivePullRatePct(CHARACTER_LIST, 'lortencha', 'hero') <
      getHeroEffectivePullRatePct(CHARACTER_LIST, 'veldris', 'hero')
  );
  assert.ok(
    getHeroEffectivePullRatePct(CHARACTER_LIST, 'mscapetank', 'hero') <
      getHeroEffectivePullRatePct(CHARACTER_LIST, 'mujinkafu', 'hero')
  );
  assert.equal(CHARACTER_DEFINITIONS.mscapetank.hasRevealCinematic, true);
});

test('Support Specialization Grid nodes (s_1, s_2a, s_2b) unlock and propagate support stat modifiers', () => {
  const s1 = CIRCUIT_NODES.find((n) => n.id === 's_1');
  const s2a = CIRCUIT_NODES.find((n) => n.id === 's_2a');
  const s2b = CIRCUIT_NODES.find((n) => n.id === 's_2b');
  assert.ok(s1 && s2a && s2b, 'Support tactical nodes must exist in CIRCUIT_NODES');
  assert.equal(s1.axis, 'support_oath');
  assert.equal(s1.tactical, true);

  assert.equal(canUnlockCircuitNode(null, 's_1', 100, 100, 100_000).allowed, true);
  assert.equal(canUnlockCircuitNode(null, 's_2a', 100, 100, 100_000).allowed, false);
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['s_1'], resetCount: 0 }, 's_2a', 100, 100, 100_000).allowed,
    true
  );

  const baseStats = computeHeroStatsWithLoadout('pilera', null, 1, null);
  const specStats = computeHeroStatsWithLoadout('pilera', null, 1, {
    unlockedNodes: ['s_1', 's_2a', 's_2b'],
    resetCount: 0,
  });

  assert.ok(specStats.allyHealPowerPct > baseStats.allyHealPowerPct);
  assert.ok(specStats.allyShieldPowerPct > baseStats.allyShieldPowerPct);
  assert.ok(specStats.auraRadiusPct > baseStats.auraRadiusPct);
  assert.ok(specStats.energySharePct > baseStats.energySharePct);
  assert.ok(specStats.guardianMitigationPct > baseStats.guardianMitigationPct);
});

test('Support team math enforces 35% shield cap, weaken caps, Boss 25% slow & 0.7 mark scale, and Tank Mode redirection', () => {
  assert.equal(SUPPORT_SHIELD_CAP_RATIO, 0.35);
  assert.equal(SUPPORT_BOSS_SLOW_PCT, 0.25);
  assert.equal(SUPPORT_BOSS_MARK_SCALE, 0.7);

  // Shield grant never exceeds 35% Max HP
  const shieldGrant = computeCappedSupportShieldGrant(60, 200, 100, 0.2);
  assert.equal(shieldGrant.nextShield, 70);
  assert.equal(shieldGrant.added, 10);

  // Heal and energy share scale cleanly
  assert.ok(computeScaledSupportHeal(20, 0.25) === 25);
  assert.ok(computeScaledEnergyTransfer(16, 0.25) === 20);

  // Weaken multipliers are capped safely
  const clamped = clampSupportWeakenMultipliers(0.4, 0.4);
  assert.ok(clamped.atkMult >= 0.75);
  assert.ok(clamped.defMult >= 0.75);

  // MS-Capetank Q Tank Mode bonuses & damage redirection
  const tank = new MsCapetankController();
  assert.equal(tank.isTankModeActive(), false);
  assert.equal(tank.getTankBonusArmor(), 0);
  const dummyCb = {
    ownerX: 500,
    ownerY: 560,
    ownerMaxHp: 285,
    ownerFacing: 1,
    groundY: 560,
    heroLevel: 5,
    baseAtk: 35,
    damageMult: 1.1,
    enemies: [],
    allies: [{ id: 'lead', x: 540, y: 560, hp: 180, maxHp: 220, shield: 0, alive: true }],
    dealExplosionDamage: () => {},
    shieldAlly: () => {},
    addOwnerEnergy: () => {},
    spawnAuraRing: () => {},
    spawnFloatingText: () => {},
    addShake: () => {},
  };
  tank.reset(285);
  tank.activateTankModeQ(dummyCb);
  assert.equal(tank.isTankModeActive(), true);
  assert.equal(tank.tankModeTimer, MSCAPETANK_CONFIG.tankDurationLv5);
  assert.equal(tank.getTankBonusArmor(), MSCAPETANK_CONFIG.tankBonusArmor);
  assert.equal(tank.getTankBonusMagicArmor(), MSCAPETANK_CONFIG.tankBonusMagicArmor);
  assert.equal(tank.getVisionMult(), 1.6);

  const redirected = resolveGuardianDamageRedirect(
    100,
    tank.isTankModeActive(),
    MSCAPETANK_CONFIG.tankGuardianRedirectRatio,
    tank.getGuardianMitigationPct(5)
  );
  assert.equal(redirected.allyDamage, 70);
  assert.ok(redirected.tankRedirectedDamage > 0 && redirected.tankRedirectedDamage < 30);

  // Pilera & Lortencha controllers reset and respect Boss invariants
  const pilera = new PileraController();
  assert.equal(PILERA_CONFIG.pylonBaseDuration, 8.5);
  pilera.reset();
  const lortencha = new LortenchaController();
  assert.equal(LORTENCHA_CONFIG.lanternCount, 5);
  assert.equal(LORTENCHA_CONFIG.markMaxStacks, 3);
  lortencha.reset();
});

test('Master-playstyle Live AI Ally dodges red telegraphs, deflects gold telegraphs, and coordinates Support skills', () => {
  const dodge = decideMasterAllyIntent({
    heroId: 'pilera',
    role: 'support',
    stance: 'follow',
    allyX: 400,
    allyHpRatio: 0.9,
    allyEnergy: 50,
    skillECooldown: 0,
    skillQCooldown: 0,
    attackCooldown: 0,
    dodgeCooldown: 0,
    tankModeActive: false,
    leadX: 500,
    leadHpRatio: 0.85,
    leadEnergy: 50,
    leadDebuffed: false,
    nearestEnemyDist: 160,
    enemyNearLeadDist: 160,
    incomingTelegraph: 'unblockable',
    incomingTelegraphTimeLeft: 0.25,
  });
  assert.equal(dodge.action, 'dodge');

  const deflect = decideMasterAllyIntent({
    heroId: 'mscapetank',
    role: 'support',
    stance: 'peel',
    allyX: 480,
    allyHpRatio: 0.9,
    allyEnergy: 50,
    skillECooldown: 0,
    skillQCooldown: 0,
    attackCooldown: 0,
    dodgeCooldown: 0,
    tankModeActive: false,
    leadX: 420,
    leadHpRatio: 0.9,
    leadEnergy: 50,
    leadDebuffed: false,
    nearestEnemyDist: 120,
    enemyNearLeadDist: 140,
    incomingTelegraph: 'parryable',
    incomingTelegraphTimeLeft: 0.2,
  });
  assert.equal(deflect.action, 'deflect');

  const pileraUlt = decideMasterAllyIntent({
    heroId: 'pilera',
    role: 'support',
    stance: 'follow',
    allyX: 380,
    allyHpRatio: 0.9,
    allyEnergy: 100,
    skillECooldown: 0,
    skillQCooldown: 0,
    attackCooldown: 0,
    dodgeCooldown: 0,
    tankModeActive: false,
    leadX: 460,
    leadHpRatio: 0.42,
    leadEnergy: 40,
    leadDebuffed: false,
    nearestEnemyDist: 260,
    enemyNearLeadDist: 220,
    incomingTelegraph: 'none',
    incomingTelegraphTimeLeft: 0,
  });
  assert.equal(pileraUlt.action, 'support_q');

  const tankTransform = decideMasterAllyIntent({
    heroId: 'mscapetank',
    role: 'support',
    stance: 'peel',
    allyX: 460,
    allyHpRatio: 0.95,
    allyEnergy: 100,
    skillECooldown: 0,
    skillQCooldown: 0,
    attackCooldown: 0,
    dodgeCooldown: 0,
    tankModeActive: false,
    leadX: 420,
    leadHpRatio: 0.72,
    leadEnergy: 50,
    leadDebuffed: false,
    nearestEnemyDist: 180,
    enemyNearLeadDist: 180,
    incomingTelegraph: 'none',
    incomingTelegraphTimeLeft: 0,
  });
  assert.equal(tankTransform.action, 'support_q');

  const lortenchaBoost = decideMasterAllyIntent({
    heroId: 'lortencha',
    role: 'support',
    stance: 'follow',
    allyX: 360,
    allyHpRatio: 0.95,
    allyEnergy: 45,
    skillECooldown: 0,
    skillQCooldown: 0,
    attackCooldown: 0,
    dodgeCooldown: 0,
    tankModeActive: false,
    leadX: 460,
    leadHpRatio: 0.9,
    leadEnergy: 55,
    leadDebuffed: false,
    nearestEnemyDist: 300,
    enemyNearLeadDist: 240,
    incomingTelegraph: 'none',
    incomingTelegraphTimeLeft: 0,
  });
  assert.equal(lortenchaBoost.action, 'support_e');
});

test('Map 6-8 High Stage Rewards deterministically unlock Pilera on Boss first-clear and grant shards on milestones/repeats', () => {
  const unownedState = {
    souls: 1000,
    heroLevels: { kazetsu: 1 },
    heroCopies: { kazetsu: 1 },
    heroShards: {},
  };

  // First clear of Map 6 Stage 20 Boss -> unlocks Pilera
  const firstClearReward = resolvePileraExpansionStageReward(20, 'NORMAL', true, unownedState);
  assert.ok(firstClearReward);
  assert.equal(firstClearReward.unlocked, true);
  assert.equal(firstClearReward.shards, 0);
  applyPileraExpansionStageRewardToState(unownedState, firstClearReward);
  assert.equal(unownedState.heroLevels.pilera, 1);
  assert.equal(unownedState.heroCopies.pilera, 0);

  // First clear of Map 7 Stage 20 Boss when Pilera is already owned -> converts to +30 shards + 2500 Gold
  const dupReward = resolvePileraExpansionStageReward(20, 'NORMAL', true, unownedState);
  assert.ok(dupReward);
  assert.equal(dupReward.unlocked, false);
  assert.equal(dupReward.shards, 30);
  assert.equal(dupReward.bonusSouls, 2500);
  applyPileraExpansionStageRewardToState(unownedState, dupReward);
  assert.equal(unownedState.heroShards.pilera, 30);
  assert.equal(unownedState.souls, 3500);

  // Hardcore Stage 10 milestone -> +8 Pilera shards
  const hcMid = resolvePileraExpansionStageReward(10, 'HARDCORE', false, unownedState);
  assert.ok(hcMid);
  assert.equal(hcMid.shards, 8);

  // Repeat Stage 20 Hardcore -> +15 Pilera shards; Normal -> +6 Pilera shards
  assert.equal(resolvePileraExpansionStageReward(20, 'HARDCORE', false, unownedState)?.shards, 15);
  assert.equal(resolvePileraExpansionStageReward(20, 'NORMAL', false, unownedState)?.shards, 6);

  // Party synergy tags highlight Support pairings (including MS-Capetank secondary support role)
  const synergy = computeTeamCombatPower('ronin', 'mscapetank', {}, { ronin: 3, mscapetank: 2 }, {});
  assert.ok(synergy.synergyTags.includes('Trợ Thủ + Chủ Lực'));
  assert.ok(synergy.synergyTags.includes('Hộ Vệ Xe Tăng'));
});

test('MS-Capetank SS Military Hybrid enforces armor immunity, heavy damage degradation, overload explosion, R eject, and 360 shield', () => {
  const tank = new MsCapetankController();
  const selfHits = [];
  const ejectReasons = [];
  const cb = {
    ownerX: 400,
    ownerY: 560,
    ownerMaxHp: 300,
    ownerFacing: 1,
    groundY: 560,
    heroLevel: 3,
    baseAtk: 31,
    damageMult: 1.1,
    enemies: [],
    allies: [],
    dealExplosionDamage: () => {},
    damageOwnerSelf: (amt, label) => selfHits.push({ amt, label }),
    shieldAlly: () => {},
    addOwnerEnergy: () => {},
    spawnAuraRing: () => {},
    spawnFloatingText: () => {},
    addShake: () => {},
    onTankEjected: (reason) => ejectReasons.push(reason),
  };

  tank.reset(300);
  assert.equal(tank.getVisionMult(), 1.0);
  assert.equal(tank.activateTankModeQ(cb), true);
  assert.equal(tank.getVisionMult(), 1.6);

  // Rear turret rotation works independently of facing = 1
  tank.updateAimFromCursor(400, 560, 1, { x: 180, y: 460 });
  assert.ok(Math.abs(tank.turretAngle) > Math.PI * 0.5, 'Turret must rotate backwards past 90 degrees');

  // Normal state (>35% armor): 100% physical HP immunity, CRIT immunity, stun immunity
  const hit1 = tank.filterIncomingTankDamage(80, true, true, cb);
  assert.equal(hit1.hpDamage, 0);
  assert.equal(hit1.blockedCrit, true);
  assert.equal(hit1.blockedStun, true);
  assert.equal(hit1.integrity, 'normal');

  // Push armor into heavy-damage state (1%..35%): slowed + HP bleed
  tank.tankArmor = Math.round(tank.tankMaxArmor * 0.25);
  assert.equal(tank.getIntegrityState(), 'damaged');
  assert.ok(tank.getMoveSpeedMult() < MSCAPETANK_CONFIG.tankMoveSpeedNormal);
  assert.ok(tank.getCannonCooldownMult() > 1.0);
  const hit2 = tank.filterIncomingTankDamage(60, true, true, cb);
  assert.ok(hit2.hpDamage > 0, 'Heavy damage state must bleed partial damage to HP');

  // Manual [R] eject preserves armor and grants shorter cooldown than explosion
  tank.ejectTank(cb, 'manual');
  assert.equal(tank.isTankModeActive(), false);
  assert.equal(ejectReasons[0], 'manual');
  const manualCd = tank.tankCooldown;
  assert.ok(manualCd < MSCAPETANK_CONFIG.tankCooldownExploded);

  // Passive armor regeneration ticks upward outside tank once regen delay elapses
  const beforeRegen = tank.tankArmor;
  tank.tankArmorRegenDelay = 0;
  tank.update(1.0, 1.0, cb, false);
  assert.ok(tank.tankArmor > beforeRegen, 'Tank armor must regenerate in normal mode');

  // Deploy again and verify normal -> damaged -> critical (0% armor) -> 2.5s overload explosion
  tank.tankCooldown = 0;
  tank.tankArmor = tank.tankMaxArmor;
  assert.equal(tank.activateTankModeQ(cb), true);
  tank.filterIncomingTankDamage(tank.tankMaxArmor + 50, true, false, cb);
  assert.equal(tank.getIntegrityState(), 'damaged');
  const critHit = tank.filterIncomingTankDamage(tank.tankMaxArmor + 100, true, false, cb);
  assert.equal(critHit.enteredCritical, true);
  assert.equal(tank.getIntegrityState(), 'critical');
  tank.update(MSCAPETANK_CONFIG.tankExplosionCountdown + 0.1, 4.0, cb, false);
  assert.equal(tank.isTankModeActive(), false);
  assert.equal(ejectReasons[1], 'exploded');
  assert.equal(selfHits.length, 1);
  assert.equal(tank.tankCooldown, MSCAPETANK_CONFIG.tankCooldownExploded);

  // Rotatable 360° Hex Shield [E] blocks overhead/angled enemy projectiles
  tank.updateAimFromCursor(400, 560, 1, { x: 400, y: 300 });
  tank.activateHexWallE(cb);
  const blocked = tank.tryBlockEnemyProjectile(tank.wall.x, tank.wall.y, 1, () => {});
  assert.equal(blocked, true);
  assert.equal(tank.wall.blockedShots, 1);
});

test('Batch 2 rework: clean labels, MS-Capetank direct muzzle cannon/reload/dispersion/zero slash, Takayo S+, Haliyang rename', async () => {
  const { PLAYER_ATTACKS } = await import('../src/game/attacks.ts');
  const { TAKAYO_ROBOT_DMG_MULT, TAKAYO_ROBOT_BONUS_ARMOR } = await import('../src/game/heroes/takayo.ts');

  // 1. Copy cleanup: no 'Quân Sự' on MS-Capetank, no 'Tỉ Lệ Thấp' unlock hints
  const mc = CHARACTER_DEFINITIONS.mscapetank;
  assert.equal(mc.titleVi.includes('Quân Sự'), false);
  assert.equal(mc.roleLabelVi.includes('Quân Sự'), false);
  assert.equal(mc.unlockHintVi, undefined);
  assert.equal(CHARACTER_DEFINITIONS.lortencha.unlockHintVi, undefined);
  assert.equal(CHARACTER_DEFINITIONS.pilera.unlockHintVi, 'Thưởng Ải Map 6–8');

  // 2. Speed contrast: faster commander on foot, heavy slower tank
  assert.ok(mc.stats.moveSpeed >= 390, 'Commander normal speed should feel snappy');
  assert.ok(MSCAPETANK_CONFIG.tankMoveSpeedNormal <= 0.6, 'Heavy tank speed must be noticeably slower');
  assert.ok(MSCAPETANK_CONFIG.cannonBarrelLength >= 120, 'Tank barrel must be elongated');
  assert.ok(MSCAPETANK_CONFIG.cannonDamageScale >= 2.2, 'Cannon blast damage must be high');

  // 3. Zero melee slash arc or melee damage on normal-mode pistol attacks
  for (const key of ['mscapetankHit1', 'mscapetankHit2', 'mscapetankHit3', 'mscapetankAir']) {
    const spec = PLAYER_ATTACKS[key];
    assert.ok(spec, `Missing ${key}`);
    assert.equal(spec.slashRadius, 0, `${key} must not spawn a slash arc`);
    assert.equal(spec.rangeX, 0, `${key} must not have a melee hitbox`);
    assert.equal(spec.damage, 0, `${key} must not deal duplicate melee damage`);
    assert.equal(spec.lungeSpeed, 0, `${key} must not melee-lunge forward`);
  }

  // 4. Straight muzzle-exact cannon trajectory + reload + aim stabilization narrowing dispersion
  const tank = new MsCapetankController();
  tank.reset(285);
  const cb = {
    ownerX: 400,
    ownerY: 560,
    ownerMaxHp: 285,
    ownerFacing: 1,
    groundY: 560,
    heroLevel: 5,
    baseAtk: 35,
    damageMult: 1.1,
    enemies: [],
    allies: [],
    dealExplosionDamage: () => {},
    shieldAlly: () => {},
    addOwnerEnergy: () => {},
    spawnAuraRing: () => {},
    spawnFloatingText: () => {},
    addShake: () => {},
  };
  tank.activateTankModeQ(cb);
  const expectedMuzzle = tank.getMuzzleWorldPos(400, 560, 0);
  tank.fireTankCannon(400, 560, 1, 560, { x: 900, y: 560 - MSCAPETANK_CONFIG.turretPivotOffsetY }, 0.95);
  assert.equal(tank.shells.length, 1);
  const sh = tank.shells[0];
  assert.ok(Math.hypot(sh.startX - expectedMuzzle.x, sh.startY - expectedMuzzle.y) < 1.5, 'Shell must spawn at muzzle tip');
  assert.ok(tank.reloadTimer > 0.8, 'Cannon must enforce reload timer after shot');
  const spreadAfterShot = tank.getAimSpreadRad();
  assert.ok(spreadAfterShot > (MSCAPETANK_CONFIG.cannonSpreadMinDeg * Math.PI) / 180);

  // Straight flight (zero gravity drop) & dispersion narrows while holding aim steadily
  const initialVy = sh.vy;
  tank.update(0.1, 0.1, cb, false);
  if (tank.shells.length > 0) {
    assert.equal(tank.shells[0].vy, initialVy, 'Straight direct-fire shell must not suffer gravity arc');
  }
  tank.update(1.2, 1.3, cb, false);
  assert.ok(tank.getAimSpreadRad() < spreadAfterShot, 'Holding steady aim must reduce dispersion');
  assert.equal(tank.reloadTimer, 0);

  // 5. Takayo S+ upgrade & Haliyang display rename preserving internal id 'huyiyang'
  assert.equal(CHARACTER_DEFINITIONS.takayo.tier, 'S+');
  assert.ok(TAKAYO_ROBOT_DMG_MULT >= 1.7);
  assert.ok(TAKAYO_ROBOT_BONUS_ARMOR >= 100);
  assert.equal(CHARACTER_DEFINITIONS.huyiyang.id, 'huyiyang');
  assert.equal(CHARACTER_DEFINITIONS.huyiyang.name, 'HALIYANG');
});
